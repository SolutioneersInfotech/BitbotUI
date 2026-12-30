"""Compiled separately authorized workspace market scanner, no synthetic feed or broker-produced tab."""
import datetime as dt
import os,uuid
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect

dist=Path(os.environ["TA_STANDARD_DIST"]);origin="https://terminal.invalid"
tenant,member,account,scan_id=[str(uuid.uuid4()) for _ in range(4)]
expiry=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
variants=["TA-001.futures@1","TA-002.futures@1","TA-003.futures@1","TA-004.futures@1"]
widths=[int(x) for x in os.environ.get("TA_DISCOVERY_WIDTHS","1440,390").split(",")]
expect.set_options(timeout=20000)
state=dict(grants=["catalog.read","account.read"],market="no_rights")

def verified_board(q):
    ms=int(dt.datetime.now().timestamp()*1000);cut=ms-3000
    if state["market"]=="no_rights":return dict(available=False,asOf=ms,scans=[],items=[],nextCursor=None,chart=None)
    common=dict(scanId=scan_id,instrumentKey="a"*64,strategy=variants[1],timeframe="5m")
    scan=dict(**common,cut=cut,health="ready",fresh=True,until=expiry)
    if state["market"]=="expired":scan["until"]="2000-01-01T00:00:00.000Z"
    if state["market"]=="stale":scan.update(fresh=False,cut=ms-600000)
    if state["market"]=="warming":scan.update(fresh=False,cut=None,health="warming")
    item=dict(**common,pickId="b"*64,revision=1,origin="DELTA_INDIA_TESTNET",hypothetical=True,symbol="BTCUSD",
      productRevision="c"*64,featureVersion="TA.std.1",manifestHash="d"*64,cut=cut,publishedAt=ms-1000,at=ms-1000,
      expiresAt=ms+120000,direction="BUY",entryRange=dict(low="99",high="101"),stop="95",targets=["105","110","115"],
      score=dict(kind="HEURISTIC",points=75,eligible=True,normalVolatility=False),event="PICK_NEW",status="ACTIVE",reason="entry",
      entered=False,targetsSeen=0,observationHash=None)
    if q.get("view")==["history"]:item.update(revision=2,status="AMBIGUOUS",event="AMBIGUOUS",reason="crossed_unconfirmed")
    if state["market"]=="malformed":item["origin"]="SIMULATED"
    items=[] if state["market"] in ("empty","warming") else [item]
    return dict(available=True,asOf=ms,scans=[scan],items=items,nextCursor=None,chart=None)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    for width in widths:
        page=browser.new_page(viewport=dict(width=width,height=1080 if width==1920 else 844 if width==390 else 900),service_workers="block")
        calls=[];errors=[];mutations=[];external=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        state.update(grants=["catalog.read","account.read"],market="no_rights")
        def route(r):
            req=r.request;u=urlsplit(req.url)
            if u.hostname!="terminal.invalid":external.append(u.hostname);return r.abort()
            if not u.path.startswith("/api/v1/"):
                f=dist/u.path.lstrip("/");return r.fulfill(path=f if f.is_file() else dist/"index.html")
            key=u.path[7:];q=parse_qs(u.query)
            if req.method!="GET":mutations.append((req.method,key));return r.fulfill(status=403,json={})
            if key.startswith("/expert-picks"):calls.append((key,q))
            if key=="/session":return r.fulfill(json=dict(userId=member,tenantId=tenant,sessionRevision="1",csrfToken="x"*43,expiresAt=expiry,permissions=state["grants"]))
            if key=="/tenants":return r.fulfill(json=dict(items=[dict(tenantId=tenant,displayName="Market fixture",state="active")]))
            if key.startswith("/modes/") and key.endswith("/accounts"):
                return r.fulfill(json=dict(items=[dict(scope=dict(tenantId=tenant,accountId=account,mode=key.split("/")[2]),providerId="fixture",label="Virtual fixture",baseCurrency="USD",positionMode="netted",state="ready",version="1",permissions=["account.read"])]))
            if key=="/broker-connections":return r.fulfill(json=dict(items=[]))
            if key in ("/expert-picks/discovery","/expert-picks/lab","/expert-picks/intelligence"):raise AssertionError("Unrelated source called: "+key)
            if key=="/expert-picks":
                assert "picks.read" in state["grants"],"No legacy notification reads for ungranted sessions"
                return r.fulfill(json=dict(items=[],count=0,notifications=[],subscribed=False,nextCursor=None,origin="SIMULATED",capabilities=dict(preview=False,externalDelivery=False)))
            if key=="/expert-picks/market-data":
                assert "picks.read" in state["grants"] and req.headers.get("x-csrf-token")=="x"*43
                if state["market"]=="denied":return r.fulfill(status=403,json={})
                return r.fulfill(json=verified_board(q))
            if key=="/expert-picks/settings":
                assert "picks.read" in state["grants"]
                return r.fulfill(json=dict(featureEnabled=True,reason="no_approved_rights" if state["market"]=="no_rights" else None,scans=[]))
            return r.fulfill(status=503,json={})
        page.route("**/*",route);page.emulate_media(reduced_motion="reduce")
        def start(path="/expert-picks?view=workspace-scanner"):
            page.goto(origin+path)
            guide=page.get_by_role("dialog",name="Welcome to TradeAstra")
            expect(page.get_by_role("heading",name="Expert Picks",exact=True).or_(guide).first).to_be_visible()
            if guide.count():guide.get_by_role("checkbox",name="Don't show again").check();guide.get_by_role("button",name="Skip tour").click()
            nav=page.get_by_role("navigation",name="Expert Picks source")
            expect(nav.get_by_role("link")).to_have_count(1)
            expect(nav.get_by_role("link",name="TradeAstra Picks",exact=True)).to_be_visible()
            expect(nav.get_by_role("link",name="Simulation discovery",exact=False)).to_have_count(0)
            expect(nav.get_by_role("link",name="LAB replay",exact=False)).to_have_count(0)
            expect(nav.get_by_role("link",name="Delta",exact=False)).to_have_count(0)
        for grants in (["catalog.read","account.read"],[]):
            state["grants"]=grants
            for path in ("/expert-picks?view=workspace-scanner","/expert-picks?view=market"):
                start(path)
                expect(page.get_by_text("Workspace scanner not authorized for this workspace")).to_be_visible()
                expect(page.locator(".pick-card")).to_have_count(0)
                expect(page.get_by_role("link",name="Workspace scanner settings")).to_have_count(0)
            assert not calls,calls
        state["grants"]=["catalog.read","account.read","picks.read"];start()
        expect(page.get_by_text("No approved market data rights",exact=False)).to_be_visible()
        expect(page.locator(".pick-card")).to_have_count(0)
        state["market"]="valid"
        page.get_by_role("button",name="Check scanner availability").click()
        expect(page.get_by_role("heading",name="BTCUSD BUY")).to_be_visible()
        expect(page.get_by_text("WORKSPACE SCANNER · DELTA TESTNET DATA",exact=True)).to_be_visible()
        expect(page.get_by_text("Heuristic, not probability",exact=True)).to_be_visible()
        assert page.get_by_role("navigation",name="Expert Picks source").get_by_role("link").count()==1
        selector=page.get_by_role("combobox",name="Strategy")
        expect(selector.locator("option[value='"+variants[1]+"']")).to_have_text("Channel Breaker")
        assert selector.locator("option[value='grid.futures@1']").evaluate("e=>e.disabled")
        selector.select_option(variants[1]);expect(page.get_by_role("region",name="Selected strategy details")).to_contain_text("Breakout")
        page.get_by_role("searchbox",name="Instrument").fill("does-not-match")
        expect(page.get_by_text("No matches for these filters.")).to_be_visible()
        page.get_by_role("button",name="Reset filters").click();expect(page.get_by_role("heading",name="BTCUSD BUY")).to_be_visible()
        history=page.get_by_role("button",name="History",exact=True);history.hover()
        expect(page.get_by_role("tooltip")).to_have_text("Show historical outcomes")
        history.focus();expect(history).to_be_focused();page.keyboard.press("Enter")
        expect(page.get_by_text("Crossed unconfirmed",exact=False).first).to_be_visible()
        current=page.get_by_role("button",name="Current picks");expect(current).to_be_focused()
        expect(current.locator("xpath=following-sibling::button[1]")).to_have_attribute("aria-label","Refresh")
        page.keyboard.press("Enter");expect(page.get_by_role("heading",name="BTCUSD BUY")).to_be_visible()
        for mode,copy in [("empty","No current opportunities from fresh scanners."),("warming","Warming scanners"),("stale","Waiting for a fresh finalized candle"),("expired","no enabled, currently authorized market scanners")]:
            state["market"]=mode;page.get_by_role("button",name="Refresh",exact=True).click()
            expect(page.get_by_text(copy,exact=False)).to_be_visible()
            expect(page.locator(".pick-card")).to_have_count(0)
        state["market"]="valid";page.get_by_role("button",name="Refresh",exact=True).click();expect(page.locator(".pick-card")).to_have_count(1)
        state["market"]="malformed";page.get_by_role("button",name="Refresh",exact=True).click()
        expect(page.get_by_text("Workspace scanner could not verify current market evidence.",exact=False)).to_be_visible()
        expect(page.locator(".pick-card")).to_have_count(0)
        state["market"]="denied";page.get_by_role("button",name="Retry",exact=True).click()
        expect(page.get_by_text("Workspace scanner access is not available for this workspace.",exact=False)).to_be_visible()
        expect(page.locator(".pick-card")).to_have_count(0)
        assert not any(k in ("/expert-picks/lab","/expert-picks/discovery") for k,q in calls),calls
        assert not errors and not mutations and not external,(errors,mutations,external)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print("PASS",width,"separately authorized workspace scanner, no broker tab or synthetic API, baseline/guest denial, qualified data/filter/history/stale/expired/malformed/denied, no writes")
        page.close()
    browser.close()
