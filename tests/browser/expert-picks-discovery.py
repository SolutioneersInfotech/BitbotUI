"""Compiled shared Expert Picks fixture reading; no private reads on baseline sessions or provider calls."""
import datetime as dt
import os,uuid,json,hashlib,copy
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect,Error as PlaywrightError
dist=Path(os.environ["TA_STANDARD_DIST"]);origin="https://terminal.invalid"
tenant,member,account,pick_id=[str(uuid.uuid4()) for _ in range(4)]
expiry=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
state=dict(grants=["catalog.read","account.read"],mode="current")
basepick=dict(pickId=pick_id,revision="1",status="ACTIVE",origin="SIMULATED",instrumentId="synthetic.crypto.1",strategyId="TA-001.futures@1",
    direction="BUY",entryRange=dict(low="100",high="102"),stop="95",targets=[dict(id="TP1",price="110",rewardPerRisk="2")],
    effectiveAt="1973-01-02T00:00:00.000Z",expiresAt="1973-01-07T00:00:00.000Z",score=dict(kind="HEURISTIC",points=75,policyVersion="EP.fixture.1"),
    symbol="FIXTURE-ASSET",category="crypto",timeframe="1d",reason="entry",manifestHash="a"*64,featureVersion="TA.std.1",historicalOutcomes=[])
variants=["TA-001.futures@1","TA-002.futures@1","TA-003.futures@1","TA-004.futures@1"]
labels=["Trend Rider","Channel Breaker","Volatility Shield","Range Master"]
widths=[int(x) for x in os.environ.get("TA_DISCOVERY_WIDTHS","1440,390").split(",")]
expect.set_options(timeout=20000)
fixture=json.loads((Path(__file__).parent.parent/"fixtures"/"discovery-replay.json").read_text())
digest=hashlib.sha256(json.dumps(fixture,separators=(",",":"),ensure_ascii=False).encode()).hexdigest()
assert digest=="5579a4514ae530ad924648d12d6ee618691099b0b0c8183cf3fb2072a900f723"
cutoff="1973-05-15T00:00:00.000Z"
categories=["crypto","metals","oil","equity-index","equity"]
def get_board(q):
    f={name:values[0] for name,values in q.items()}
    assert set(f)<=set(["view","strategyId","category","direction","cursor"]),f
    view=f.get("view","current")
    rows=[p for p in fixture if (p["status"]!="ACTIVE" if view=="history" else p["status"]=="ACTIVE" and p["expiresAt"]>cutoff)
          and all(not f.get(k) or f[k]==p[k] for k in ["strategyId","category","direction"])]
    rows.sort(key=lambda p:p["pickId"])
    if view=="history":rows.sort(key=lambda p:p["asOf"],reverse=True)
    else:
        rows.sort(key=lambda p:p["effectiveAt"],reverse=True)
        rows.sort(key=lambda p:p["score"]["points"],reverse=True)
    version=hashlib.sha256(json.dumps([digest,view,f.get("strategyId"),f.get("category"),f.get("direction")],separators=(",",":")).encode()).hexdigest()
    offset=0
    if f.get("cursor"):
        token,pos=f["cursor"].split(":");assert token==version;offset=int(pos)
    return dict(source="synthetic-fixture.1",origin="SIMULATED",environment="LAB",replayCut=230,evaluation="COMPLETE",dataAsOf=cutoff,
       strategies=[dict(id=id,label=label) for id,label in zip(variants,labels)],categories=categories,count=len(rows),items=rows[offset:offset+20],
       nextCursor=version+":"+str(offset+20) if offset+20<len(rows) else None)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    for width in widths:
        height=1080 if width==1920 else 844 if width==390 else 900
        page=browser.new_page(viewport=dict(width=width,height=height),service_workers="block")
        errors=[];calls=[];mutations=[];external=[];held=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        state.update(grants=["catalog.read","account.read"],discovery="ok",holdNext=False,sessionExpired=False)
        def route(r):
            req=r.request;u=urlsplit(req.url)
            if u.hostname!="terminal.invalid":external.append(u.hostname);return r.abort()
            if not u.path.startswith("/api/v1/"):
                f=dist/u.path.lstrip("/");return r.fulfill(path=f if f.is_file() else dist/"index.html")
            key=u.path[7:];q=parse_qs(u.query)
            if req.method!="GET":mutations.append((req.method,key));return r.fulfill(status=403,json={})
            if key.startswith("/expert-picks"):calls.append((key,q))
            if key=="/session":return r.fulfill(status=401,json={}) if state["sessionExpired"] else r.fulfill(json=dict(userId=member,tenantId=tenant,sessionRevision="1",csrfToken="x"*43,expiresAt=expiry,permissions=state["grants"]))
            if key=="/tenants":return r.fulfill(json=dict(items=[dict(tenantId=tenant,displayName="Discovery fixture",state="active")]))
            if key.startswith("/modes/") and key.endswith("/accounts"):
                return r.fulfill(json=dict(items=[dict(scope=dict(tenantId=tenant,accountId=account,mode=key.split("/")[2]),providerId="fixture",
                    label="Virtual fixture",baseCurrency="USD",positionMode="netted",state="ready",version="1",permissions=["account.read"])]))
            if key=="/broker-connections":return r.fulfill(json=dict(items=[]))
            if key=="/expert-picks/discovery":
                assert req.headers.get("x-csrf-token")=="x"*43 and "authorization" not in req.headers
                if state["discovery"] in ("401","403","404","503"):return r.fulfill(status=int(state["discovery"]),json={})
                if state["discovery"]=="changed" and "cursor" in q:
                    state["discovery"]="ok";return r.fulfill(status=410,json={})
                board=get_board(q)
                if state["holdNext"]:
                    state["holdNext"]=False;held.append((r,board));return
                if state["discovery"]=="invalid":
                    board=copy.deepcopy(board);board["items"][0]["previewAuthority"]="EXECUTE"
                return r.fulfill(json=board)
            if key=="/expert-picks":
                assert "picks.read" in state["grants"]
                items=[basepick] if q.get("strategyId",[basepick["strategyId"]])[0]==basepick["strategyId"] else []
                return r.fulfill(json=dict(items=items,count=len(items),notifications=[],subscribed=False,nextCursor=None,origin="SIMULATED",
                    capabilities=dict(preview=False,externalDelivery=False),facets=dict(categories=["crypto"],strategies=variants)))
            if key=="/expert-picks/lab":
                assert "picks.read" in state["grants"]
                data=dt.datetime.fromtimestamp((1000+61)*86400,dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")
                return r.fulfill(json=dict(featureEnabled=True,source="synthetic-fixture.1",origin="SIMULATED",environment="LAB",health="ready",
                    cut=61,dataAsOf=data,lastAttempt=expiry,lastSuccess=expiry,checkedAt=expiry,items=[],count=0,nextCursor=None))
            if key=="/expert-picks/market-data":
                assert "picks.read" in state["grants"]
                return r.fulfill(json=dict(available=False,asOf=int(dt.datetime.now().timestamp()*1000),scans=[],items=[],nextCursor=None,chart=None))
            if key=="/expert-picks/settings":
                assert "picks.read" in state["grants"]
                return r.fulfill(json=dict(featureEnabled=True,reason="no_approved_rights",scans=[]))
            return r.fulfill(status=503,json={})
        page.route("**/*",route)
        page.emulate_media(reduced_motion="reduce")
        def open_start():
            page.goto(origin+"/expert-picks")
            guide=page.get_by_role("dialog",name="Welcome to TradeAstra")
            expect(page.get_by_role("heading",name="Expert Picks",exact=True).or_(guide).first).to_be_visible()
            if guide.count():guide.get_by_role("checkbox",name="Don't show again").check();guide.get_by_role("button",name="Skip tour").click()
            expect(page.get_by_text("1–8 of 8 hypothetical plans",exact=False)).to_be_visible()
        open_start()
        expect(page.get_by_role("link",name="Simulation discovery")).to_have_attribute("aria-current","page")
        expect(page.get_by_role("heading",name="Expert Picks",exact=True)).to_have_count(1)
        for label in labels:expect(page.get_by_role("heading",name=label,exact=True)).to_be_visible()
        expect(page.get_by_text("Additional Automation strategies · not supported by Picks")).to_be_visible()
        page.get_by_text("Additional Automation strategies · not supported by Picks").click()
        for label in ["Grid Bot","Donchian Breakout","Bollinger Re-entry"]:expect(page.get_by_text(label,exact=True)).to_be_visible()
        expect(page.locator(".pick-card")).to_have_count(8)
        expect(page.get_by_text("Fixed synthetic data cutoff",exact=True)).to_be_visible()
        expect(page.get_by_text("1973-05-15 00:00:00 UTC",exact=True)).to_be_visible()
        expect(page.get_by_text("Last successful read (wall clock)",exact=True)).to_be_visible()
        expect(page.get_by_role("button",name="Set Alert")).to_have_count(0)
        expect(page.get_by_role("button",name="PAPER preview")).to_have_count(0)
        expect(page.get_by_role("link",name="View chart")).to_have_count(0)
        h=page.get_by_role("button",name="Discovery history")
        expect(h).to_have_attribute("title","Show historical outcomes")
        h.hover();expect(page.get_by_role("tooltip")).to_have_text("Show historical outcomes")
        h.focus();expect(h).to_be_focused()
        page.keyboard.press("Enter")
        expect(page.get_by_text("1–20 of 40 hypothetical plans",exact=False)).to_be_visible()
        expect(page.locator(".pick-card")).to_have_count(20)
        current=page.get_by_role("button",name="Current at fixed cutoff")
        expect(current).to_be_focused()
        expect(current.locator("xpath=following-sibling::button[1]")).to_have_attribute("aria-label","Re-read discovery snapshot")
        page.get_by_role("button",name="Next page").click()
        expect(page.get_by_text("21–40 of 40 hypothetical plans",exact=False)).to_be_visible()
        expect(page.get_by_role("button",name="Next page")).to_be_disabled()
        state["discovery"]="changed";page.get_by_role("button",name="Re-read discovery snapshot").click()
        expect(page.get_by_text("The replay snapshot changed.",exact=False)).to_be_visible()
        expect(page.get_by_text("1–20 of 40 hypothetical plans",exact=False)).to_be_visible()
        current.click();expect(page.get_by_text("1–8 of 8 hypothetical plans",exact=False)).to_be_visible()
        # Exact known source filters; Volatility Shield has no synthetic shorts.
        state["holdNext"]=True
        with page.expect_request(lambda request:"/expert-picks/discovery" in request.url and "strategyId=" in request.url):
            page.get_by_role("combobox",name="Strategy").select_option(variants[2])
        for _ in range(50):
            if held:break
            page.wait_for_timeout(20)
        assert len(held)==1
        page.get_by_role("combobox",name="Direction").select_option("SELL")
        expect(page.get_by_text("No qualifying hypothetical plans match these filters",exact=False)).to_be_visible()
        old,old_board=held.pop()
        try:old.fulfill(json=old_board)
        except PlaywrightError:pass # cancellation is also a valid old-query fence
        expect(page.get_by_text("No qualifying hypothetical plans match these filters",exact=False)).to_be_visible()
        expect(page.locator(".pick-card")).to_have_count(0)
        page.get_by_role("button",name="Reset filters").click()
        expect(page.get_by_text("1–8 of 8 hypothetical plans",exact=False)).to_be_visible()
        reads_before=len(calls)
        with page.expect_response(lambda response:"/api/v1/expert-picks/discovery" in response.url) as reread:
            page.get_by_role("button",name="Re-read discovery snapshot").click()
        assert reread.value.status==200
        expect(page.get_by_role("button",name="Re-read discovery snapshot")).to_be_enabled()
        assert len(calls)==reads_before+1,calls
        expect(page.locator(".pick-card")).to_have_count(8)
        state["discovery"]="503";page.get_by_role("button",name="Re-read discovery snapshot").click()
        expect(page.get_by_text("The latest check failed.",exact=False)).to_be_visible()
        expect(page.locator(".pick-card")).to_have_count(8)
        state["discovery"]="invalid";page.get_by_role("button",name="Retry",exact=True).click()
        expect(page.get_by_text("Shared discovery snapshot could not be verified.",exact=False)).to_be_visible()
        expect(page.locator(".pick-card")).to_have_count(0)
        state["discovery"]="503";page.get_by_role("button",name="Retry",exact=True).click()
        expect(page.get_by_text("Shared discovery snapshot could not be verified.",exact=False)).to_be_visible()
        expect(page.locator(".pick-card")).to_have_count(0)
        state["discovery"]="ok";page.get_by_role("button",name="Retry",exact=True).click()
        expect(page.locator(".pick-card")).to_have_count(8)
        state["discovery"]="403";page.get_by_role("button",name="Re-read discovery snapshot").click()
        expect(page.get_by_text("This session could not verify membership for discovery.",exact=False)).to_be_visible()
        expect(page.locator(".pick-card")).to_have_count(0)
        state["discovery"]="503";page.get_by_role("button",name="Retry",exact=True).click()
        expect(page.get_by_text("Shared discovery snapshot could not be verified.",exact=False)).to_be_visible()
        expect(page.locator(".pick-card")).to_have_count(0)
        state["discovery"]="ok";page.get_by_role("button",name="Retry",exact=True).click()
        expect(page.locator(".pick-card")).to_have_count(8)
        page.get_by_role("link",name="Delta TESTNET").click()
        expect(page.get_by_text("Market-driven picks require Expert Picks read permission",exact=False)).to_be_visible()
        page.get_by_role("link",name="LAB replay · automatic").click()
        expect(page.get_by_text("Private LAB replay requires Expert Picks read permission",exact=False)).to_be_visible()
        page.goto(origin+"/expert-picks?pickId="+pick_id)
        expect(page.get_by_text("Workspace-specific picks, charts and notifications require Expert Picks read permission",exact=False)).to_be_visible()
        assert calls and all(k=="/expert-picks/discovery" for k,q in calls),calls
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        # Guest snapshot with no feature grants still gets safe educational discovery.
        state["grants"]=[];open_start()
        expect(page.get_by_role("heading",name="Trend Rider",exact=True)).to_be_visible()
        expect(page.get_by_role("link",name="Workspace simulation",exact=True)).to_have_count(0)
        assert calls and all(k=="/expert-picks/discovery" for k,q in calls),calls
        # Existing authorized private workspace routes still use the exact API.
        state["grants"]=["catalog.read","account.read","picks.read"];open_start()
        page.get_by_role("link",name="Workspace simulation",exact=True).click()
        expect(page.get_by_role("heading",name="FIXTURE-ASSET BUY",exact=True)).to_be_visible()
        expect(page.locator(".pick-card").get_by_text("Trend Rider",exact=False).first).to_be_visible()
        selector=page.get_by_role("combobox",name="Strategy")
        for id,label in zip(variants,labels):expect(selector.locator("option[value='"+id+"']")).to_have_text(label)
        assert selector.locator("option[value='grid.futures@1']").evaluate("el=>el.disabled"),"Automation-only option must have native disabled semantics"
        selector.select_option("TA-001.futures@1")
        expect(page.get_by_role("region",name="Selected strategy details")).to_contain_text("Trend following")
        assert any(path=="/expert-picks" and q.get("strategyId")==["TA-001.futures@1"] for path,q in calls),calls
        expect(page.get_by_role("button",name="Run synthetic analysis")).to_be_disabled()
        page.get_by_role("link",name="LAB replay · automatic").click()
        expect(page.get_by_text("No qualifying hypothetical opportunities",exact=False)).to_be_visible()
        history=page.get_by_role("button",name="Replay history")
        expect(history).to_have_attribute("title","Show historical outcomes")
        history.focus()
        expect(page.get_by_role("tooltip")).to_have_text("Show historical outcomes")
        page.keyboard.press("Enter")
        expect(page.get_by_text("No hypothetical historical outcomes",exact=False)).to_be_visible()
        current=page.get_by_role("button",name="Current at replay cut")
        expect(current).to_be_focused()
        expect(current.locator("xpath=following-sibling::button[1]")).to_have_attribute("aria-label","Refresh LAB replay")
        page.keyboard.press("Enter")
        expect(page.get_by_text("No qualifying hypothetical opportunities",exact=False)).to_be_visible()
        page.get_by_role("link",name="Delta TESTNET").click()
        expect(page.get_by_text("No approved market data rights",exact=False)).to_be_visible()
        page.get_by_role("button",name="History",exact=True).click()
        expect(page.get_by_role("button",name="Current picks")).to_be_visible()
        assert any(path=="/expert-picks/market-data" and q.get("view")==["history"] for path,q in calls),calls
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.get_by_role("link",name="Simulation discovery",exact=True).click()
        expect(page.locator(".pick-card")).to_have_count(8)
        state.update(discovery="401",sessionExpired=True)
        page.get_by_role("button",name="Re-read discovery snapshot").click()
        expect(page.locator(".pick-card")).to_have_count(0)
        expect(page.get_by_role("heading",name="Expert Picks",exact=True)).to_have_count(0)
        assert not errors and not mutations and not external,(errors,mutations,external)
        print("PASS",width,"actual immutable 8/40 baseline+guest discovery, pages/filters/stale/denial/cursor/invalid semantics, authorized private routes, no provider or broker writes")
        page.close()
    browser.close()
