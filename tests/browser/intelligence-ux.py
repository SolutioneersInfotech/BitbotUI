"""Compiled Expert Picks UX: isolated mock authorization, no real mutations."""
import datetime as dt
import os
import uuid
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect

dist=Path(os.environ["TA_STANDARD_DIST"])
origin="https://terminal.invalid"
tenant,user,account,scan=[str(uuid.uuid4()) for _ in range(4)]
def iso(value):return value.isoformat(timespec="milliseconds").replace("+00:00","Z")
now=dt.datetime.now(dt.timezone.utc);stamp=iso(now);expiry=iso(now+dt.timedelta(hours=1))
permissions=["catalog.read","account.read","bot.manage","audit.read","research.read","research.run","picks.read","notifications.manageOwn"]
picks=[dict(pickId=str(uuid.uuid4()),revision="1",status="ACTIVE",origin="SIMULATED",instrumentId="synthetic.crypto.1",strategyId="TA-001.futures@1",
    direction="BUY" if i%2==0 else "SELL",entryRange=dict(low="100",high="102"),stop="95",
    targets=[dict(id="TP1",price="110",rewardPerRisk="2")],effectiveAt=stamp,expiresAt=expiry,
    score=dict(kind="HEURISTIC",points=75,policyVersion="EP.fixture.1"),symbol="FIXTURE-"+str(i+1),
    category="crypto",timeframe="1d",reason="Synthetic UX fixture only.",manifestHash="a"*64,featureVersion="TA.std.1",historicalOutcomes=[])
    for i in range(8)]
notice=dict(id="fixture-notice",read=False,pickId=picks[0]["pickId"],reasons=["PICK_NEW"],occurredAt=stamp)
expect.set_options(timeout=20000)
widths=[int(v) for v in os.environ.get("TA_INTELLIGENCE_WIDTHS","1440,390").split(",")]

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    for width in widths:
        height=1080 if width==1920 else 800 if width==1280 else 844 if width==390 else 900
        page=browser.new_page(viewport=dict(width=width,height=height),service_workers="block")
        errors=[];mutations=[];calls=[];held=[];heldPreview=[];state=dict(allowed=True,write=True,preview="ok",lab=False,market=False,subscribed=False,hold=False,holdPreview=False,holdNextRead=False)
        page.on("pageerror",lambda e:errors.append(str(e)))
        def board(query={}):
            selected=[p for p in picks if all(p.get(k)==query[k][0] for k in ["category","strategyId","direction"] if k in query)]
            if "id" in query:selected=[p for p in selected if p["pickId"]==query["id"][0]]
            return dict(items=selected,count=len(selected),notifications=[notice],subscribed=state["subscribed"],nextCursor=None,
                origin="SIMULATED",capabilities=dict(preview=True,externalDelivery=False),facets=dict(categories=["crypto"],strategies=["TA-001.futures@1"]))
        def route(r):
            req=r.request;u=urlsplit(req.url)
            if u.hostname!="terminal.invalid":return r.abort()
            if not u.path.startswith("/api/v1/"):
                file=dist/u.path.lstrip("/");return r.fulfill(path=file if file.is_file() else dist/"index.html")
            key=u.path[7:];calls.append(key)
            if req.method!="GET":
                body=req.post_data_json
                # Historical preferences remain writable with authorization, but
                # retired synthetic generation/preview must never be dispatched.
                assert req.method=="POST" and key=="/expert-picks" and body.get("action")=="subscribe",(key,body)
                assert req.headers.get("x-csrf-token")=="x"*43 and req.headers.get("idempotency-key")
                mutations.append(body)
                assert body==({"action":"subscribe","enabled":True,"filters":{}} if body["enabled"] else {"action":"subscribe","enabled":False}),body
                if state["hold"]:
                    held.append(r);return
                state["subscribed"]=body["enabled"]
                return r.fulfill(json=board())
            if key=="/notifications":
                return r.fulfill(json=dict(items=[dict(id="a"*64,source="synthetic",category="picks",severity="info",type="PICK_NEW",occurredAt=stamp,
                    read=notice["read"],resourceId=notice["pickId"],revision=1,hypothetical=True,environment="PAPER",provider="simulation")],
                    nextCursor=None,unreadCount=0 if notice["read"] else 1,muted=[]))
            if key=="/session":
                grants=[p for p in permissions if (p not in ["picks.read","research.run"] or state["allowed"]) and
                                                        (p!="notifications.manageOwn" or state["write"])]
                return r.fulfill(json=dict(userId=user,tenantId=tenant,sessionRevision="1",csrfToken="x"*43,expiresAt=expiry,permissions=grants))
            if key=="/tenants":return r.fulfill(json=dict(items=[dict(tenantId=tenant,displayName="Intelligence UX fixture",state="active")]))
            if key.startswith("/modes/") and key.endswith("/accounts"):
                mode=key.split("/")[2];return r.fulfill(json=dict(items=[dict(scope=dict(tenantId=tenant,accountId=account,mode=mode),providerId="fixture",
                   label="Synthetic wallet",baseCurrency="USD",positionMode="netted",state="ready",version="1",permissions=["account.read"])]))
            if key=="/expert-picks/intelligence":
                return r.fulfill(json=dict(source="tradeastra",status="unavailable",reason="licensed_source_required",sourceCount=0,healthyCount=0,asOf=None,items=[]))
            if key=="/expert-picks/discovery":
                raise AssertionError("Retired discovery called")
            if key=="/expert-picks":
                if state["holdNextRead"]:
                    state["holdNextRead"]=False;heldPreview.append(r);return
                return r.fulfill(json=board(parse_qs(u.query)))
            if key=="/expert-picks/lab":
                cut=61 if state["lab"] else None
                data=iso(dt.datetime.fromtimestamp((1000+cut)*86400,dt.timezone.utc)) if cut else None
                return r.fulfill(json=dict(featureEnabled=state["lab"],source="synthetic-fixture.1",origin="SIMULATED",environment="LAB",
                     health="ready" if state["lab"] else "disabled",cut=cut,dataAsOf=data,lastAttempt=stamp if cut else None,
                     lastSuccess=stamp if cut else None,checkedAt=stamp,count=0,items=[],nextCursor=None))
            if key=="/expert-picks/settings":
                return r.fulfill(json=dict(featureEnabled=state["market"],reason=None if state["market"] else "no_approved_rights",scans=[]))
            if key=="/expert-picks/market-data":
                ms=int(dt.datetime.now().timestamp()*1000)
                scans=[dict(scanId=scan,instrumentKey="a"*64,strategy="TA-001.futures@1",timeframe="5m",health="ready",fresh=True,cut=ms-1000,until=expiry)] if state["market"] else []
                return r.fulfill(json=dict(available=state["market"],asOf=ms,scans=scans,items=[],chart=None,nextCursor=None))
            return r.fulfill(status=503,json={})
        page.route("**/*",route)
        page.emulate_media(reduced_motion="reduce")
        def capture(name):
            if os.environ.get("TA_INTELLIGENCE_SHOTS"):
                path=Path(os.environ["TA_INTELLIGENCE_SHOTS"]);path.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=path/f"{name}-{width}.png",animations="disabled")
        # Old public synthetic bookmark is now archive-only, even for a writer.
        page.goto(origin+"/expert-picks?view=simulation")
        tour=page.get_by_role("dialog",name="Welcome to TradeAstra")
        expect(page.get_by_role("heading",name="Expert Picks",exact=True).or_(tour).first).to_be_visible()
        if tour.count():
            tour.get_by_role("checkbox",name="Don't show again").check();tour.get_by_role("button",name="Skip tour").click()
        inbox=page.get_by_role("region",name="In-app notifications");expect(inbox).to_be_visible()
        cards=page.locator(".pick-card");expect(cards).to_have_count(0)
        expect(page.get_by_role("button",name="Run synthetic analysis")).to_have_count(0)
        expect(page.get_by_role("button",name="PAPER preview")).to_have_count(0)
        expect(page.get_by_role("button",name="Set Alert")).to_have_count(0)
        capture("archive-inbox")

        # A specific historical notification preserves the exact record, not a
        # synthetic ideas feed or write/preview controls.
        inbox.get_by_role("link",name="Synthetic pick update").click()
        expect(cards).to_have_count(1)
        expect(cards.first.get_by_role("heading",name="FIXTURE-1 BUY")).to_be_visible()
        expect(cards.first.get_by_text("Unavailable: suggested leverage, expected ROE and calibrated probability.",exact=True)).to_be_visible()
        expect(cards.first.get_by_role("link",name="View chart")).to_be_visible()
        expect(page.get_by_role("button",name="Run synthetic analysis")).to_have_count(0)
        expect(page.get_by_role("button",name="Set Alert")).to_have_count(0)
        expect(page.get_by_role("button",name="PAPER preview")).to_have_count(0)
        page.evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('fixture denied'))}})")
        cards.first.get_by_role("button",name="Copy Parameters").click()
        text=cards.first.get_by_role("textbox");expect(text).to_be_focused()
        assert text.evaluate("el=>el.selectionEnd-el.selectionStart===el.value.length")
        assert "PARAMETERS_ONLY" in text.input_value()
        capture("historical-pick")
        opener=page.get_by_role("button",name="Notification preferences")
        opener.focus();page.keyboard.press("Enter")
        dialog=page.get_by_role("dialog",name="Alert subscription")
        expect(dialog).to_be_visible();box=dialog.bounding_box()
        assert box and box["y"]>=0 and box["y"]+box["height"]<=height+1,(width,box)
        assert dialog.evaluate("(el)=>el.contains(document.activeElement)")
        checkbox=dialog.get_by_role("checkbox")
        expect(dialog.get_by_role("button",name="Enable in-app alerts")).to_be_disabled()
        checkbox.check();expect(dialog.get_by_role("button",name="Enable in-app alerts")).to_be_enabled()
        page.keyboard.press("Escape");expect(dialog).to_have_count(0);expect(opener).to_be_focused()
        opener.click();expect(checkbox).not_to_be_checked()
        dialog.get_by_role("button",name="Close preferences").click();expect(dialog).to_have_count(0);expect(opener).to_be_focused()
        assert mutations==[]
        # Pending authorized subscription cannot close a different reopened
        # preferences dialog. This POST is fully intercepted in the fixture.
        state["hold"]=True
        opener.click();dialog.get_by_role("checkbox").check()
        dialog.get_by_role("button",name="Enable in-app alerts").click()
        for _ in range(50):
            if held:break
            page.wait_for_timeout(100)
        assert len(held)==1
        dialog.get_by_role("button",name="Close preferences").click();expect(dialog).to_have_count(0)
        pref=page.get_by_role("button",name="Notification preferences")
        expect(pref).to_be_disabled();expect(opener).to_be_disabled()
        state.update(hold=False,subscribed=True);held.pop().fulfill(json=board())
        expect(pref).to_be_enabled()
        pref.click();expect(dialog).to_be_visible();expect(dialog.get_by_role("checkbox")).not_to_be_checked()
        dialog.get_by_role("button",name="Unsubscribe").click()
        expect(dialog).to_have_count(0)
        expect(page.get_by_text("Pick notifications are off",exact=False)).to_be_visible()

        # Bell's inbox link must land on the Simulation inbox rather than LAB,
        # even when the current page contains many cards.
        bell=page.get_by_role("button",name="Notifications, 1 unread")
        bell.click()
        nd=page.get_by_role("dialog",name="Notifications");expect(nd).to_be_visible()
        page.keyboard.press("Escape");expect(nd).to_have_count(0);expect(bell).to_be_focused()
        bell.click();expect(nd).to_be_visible()
        link=nd.get_by_role("link",name="Historical pick inbox & alerts")
        expect(link).to_have_attribute("href","/expert-picks?view=archive&section=inbox")
        link.click()
        inbox=page.get_by_role("region",name="In-app notifications")
        expect(inbox).to_be_focused();expect(page.get_by_role("link",name="Historical inbox & preferences",exact=True)).to_have_attribute("aria-current","page")
        expect(cards).to_have_count(0)
        box=inbox.bounding_box();assert box and box["y"]<height and box["y"]+box["height"]>0,(width,box)
        capture("inbox")
        pref=inbox.get_by_role("button",name="Notification preferences");pref.click();expect(dialog).to_be_visible()
        expect(dialog.get_by_role("checkbox")).not_to_be_checked()
        dialog.get_by_role("button",name="Close preferences").click();expect(pref).to_be_focused()

        # No synthetic public source tabs. Existing qualified in-house scanner remains separate from legacy inbox.
        prior=len(calls);page.goto(origin+"/expert-picks?view=lab")
        expect(page.get_by_role("link",name="TradeAstra Picks",exact=True)).to_have_attribute("aria-current","page")
        assert not any(k in ("/expert-picks/lab","/expert-picks/discovery") for k in calls[prior:])
        expect(page.get_by_text("No licensed market-data source is configured",exact=False)).to_be_visible()
        page.get_by_role("link",name="Workspace scanner",exact=True).click()
        expect(page.get_by_text("No approved market data rights",exact=False)).to_be_visible()
        state["market"]=True;page.get_by_role("button",name="Refresh",exact=True).click()
        expect(page.get_by_text("No current opportunities from fresh scanners.")).to_be_visible()
        marketFilter=page.get_by_role("searchbox",name="Instrument")
        marketFilter.fill("BTC");marketDir=page.get_by_role("combobox",name="Direction");marketDir.select_option("SELL")
        reset=page.get_by_role("button",name="Reset filters");reset.click();expect(marketFilter).to_have_value("");expect(marketDir).to_have_value("")
        expect(reset).to_be_disabled()
        page.get_by_role("link",name="Workspace scanner settings",exact=True).first.click()
        expect(page.get_by_role("heading",name="Scanner settings")).to_be_visible()

        state["write"]=False;page.goto(origin+"/expert-picks?view=simulation")
        expect(page.get_by_role("button",name="Run synthetic analysis")).to_have_count(0)
        expect(page.get_by_role("button",name="Notification preferences")).to_be_disabled()
        expect(cards).to_have_count(0)
        state["allowed"]=False;start_calls=len(calls);page.goto(origin+"/expert-picks")
        expect(page.get_by_text("No licensed market-data source is configured",exact=False)).to_be_visible()
        expect(page.get_by_role("link",name="Workspace scanner",exact=True)).to_have_count(0)
        assert "/expert-picks/intelligence" in calls[start_calls:]
        assert not any(k.startswith("/expert-picks") and k not in ("/expert-picks/intelligence","/expert-picks/intelligence/spot") for k in calls[start_calls:])
        page.goto(origin+"/alpha-lab");expect(page.locator(".ws-restricted")).to_contain_text("research read and run grants")
        assert not errors,errors
        assert [m["action"] for m in mutations]==["subscribe","subscribe"]
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print("PASS",width,"Expert Picks archive-only historical record and clipboard fallback, scoped notification focus/consent, no synthetic generation/preview, real source/permission/empty states")
        page.close()
    browser.close()

# Both independent acceptance suites use the same compiled fixture.
import subprocess,sys
subprocess.run([sys.executable,str(Path(__file__).with_name("paper-public-markets.py"))],check=True)
subprocess.run([sys.executable,str(Path(__file__).with_name("expert-picks-discovery.py"))],check=True)
