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
                # Preview invokes only the existing explicitly requested
                # hypothetical preview path, simulated in this local fixture.
                body=req.post_data_json
                assert req.method=="POST" and key=="/expert-picks" and body.get("action") in ("preview","subscribe"),(key,body)
                assert req.headers.get("x-csrf-token")=="x"*43 and req.headers.get("idempotency-key")
                mutations.append(body)
                if body.get("action")=="subscribe":
                    assert body==({"action":"subscribe","enabled":True,"filters":{"pickId":picks[0]["pickId"]}} if body["enabled"] else {"action":"subscribe","enabled":False}),body
                    if state["hold"]:
                        held.append(r);return
                    state["subscribed"]=body["enabled"]
                    return r.fulfill(json=board())
                if state["preview"]=="error":return r.fulfill(status=503,json={})
                result=board()
                if state["preview"]=="ok":
                    result["preview"]=dict(authority="NONE",eligible=False,reason="Synthetic test preview only")
                    if state["holdPreview"]:state.update(holdPreview=False,holdNextRead=True)
                return r.fulfill(json=result)
            if key=="/session":
                grants=[p for p in permissions if (p not in ["picks.read","research.run"] or state["allowed"]) and
                                                        (p!="notifications.manageOwn" or state["write"])]
                return r.fulfill(json=dict(userId=user,tenantId=tenant,sessionRevision="1",csrfToken="x"*43,expiresAt=expiry,permissions=grants))
            if key=="/tenants":return r.fulfill(json=dict(items=[dict(tenantId=tenant,displayName="Intelligence UX fixture",state="active")]))
            if key.startswith("/modes/") and key.endswith("/accounts"):
                mode=key.split("/")[2];return r.fulfill(json=dict(items=[dict(scope=dict(tenantId=tenant,accountId=account,mode=mode),providerId="fixture",
                   label="Synthetic wallet",baseCurrency="USD",positionMode="netted",state="ready",version="1",permissions=["account.read"])]))
            if key=="/expert-picks/discovery":
                return r.fulfill(status=404,json={})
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
        page.goto(origin+"/expert-picks?view=simulation")
        tour=page.get_by_role("dialog",name="Welcome to TradeAstra")
        if tour.count():
            tour.get_by_role("checkbox",name="Don't show again").check();tour.get_by_role("button",name="Skip tour").click()
        cards=page.locator(".pick-card");expect(cards).to_have_count(8)
        expect(cards.first.get_by_text("Unavailable: suggested leverage, expected ROE and calibrated probability.",exact=True)).to_be_visible()
        direction=page.get_by_role("combobox",name="Direction")
        direction.select_option("BUY");expect(cards).to_have_count(4)
        page.get_by_role("button",name="Reset filters").click();expect(cards).to_have_count(8)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        capture("picks")

        # Off-screen subscription is now an immediate accessible modal. No
        # consent is applied and no request is made when opening or closing.
        opener=cards.first.get_by_role("button",name="Set Alert")
        opener.focus();page.keyboard.press("Enter")
        dialog=page.get_by_role("dialog",name="Alert subscription")
        expect(dialog).to_be_visible()
        box=dialog.bounding_box();assert box and box["y"]>=0 and box["y"]+box["height"]<=height+1,(width,box)
        assert dialog.evaluate("(el)=>el.contains(document.activeElement)")
        capture("alert")
        checkbox=dialog.get_by_role("checkbox")
        expect(dialog.get_by_role("button",name="Enable in-app alerts")).to_be_disabled()
        checkbox.check();expect(dialog.get_by_role("button",name="Enable in-app alerts")).to_be_enabled()
        page.keyboard.press("Escape");expect(dialog).to_have_count(0);expect(opener).to_be_focused()
        opener.click();expect(checkbox).not_to_be_checked()
        dialog.get_by_role("button",name="Close preferences").click();expect(dialog).to_have_count(0);expect(opener).to_be_focused()
        assert mutations==[]

        # Simulated clipboard denied fallback must focus/select the parameters.
        page.evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('fixture denied'))}})")
        cards.first.get_by_role("button",name="Copy Parameters").click()
        text=cards.first.get_by_role("textbox")
        expect(text).to_be_focused();assert text.evaluate("el=>el.selectionEnd-el.selectionStart===el.value.length")
        assert "PARAMETERS_ONLY" in text.input_value()
        preview=cards.first.get_by_role("button",name="PAPER preview")
        pd=page.get_by_role("dialog",name="PAPER parameter preview")
        def close_before_preview_refresh():
            state.update(preview="ok",holdPreview=True)
            preview.click()
            expect(pd).to_contain_text("Synthetic test preview only")
            expect(pd).to_contain_text("no execution authority")
            # Force actual overlap: the result is visible while its scoped
            # follow-up read has not completed and the opener is disabled.
            for _ in range(50):
                if heldPreview:break
                page.wait_for_timeout(100)
            assert len(heldPreview)==1
            page.keyboard.press("Escape");expect(pd).to_have_count(0)
            expect(preview).to_be_disabled()
            expect(page.locator("#terminal-content")).to_be_focused()
        close_before_preview_refresh()
        heldPreview.pop().fulfill(json=board())
        expect(preview).to_be_enabled();expect(preview).to_be_focused()
        close_before_preview_refresh()
        reset=page.get_by_role("button",name="Reset filters")
        reset.focus();expect(reset).to_be_focused()
        heldPreview.pop().fulfill(json=board())
        expect(preview).to_be_enabled();expect(reset).to_be_focused()
        state["preview"]="missing";preview.click();expect(pd).to_contain_text("No authorized preview was returned")
        pd.get_by_role("button",name="Close preview").click();expect(pd).to_have_count(0)
        state["preview"]="error";preview.click();expect(pd).to_contain_text("The operation is unavailable")
        page.keyboard.press("Escape");expect(pd).to_have_count(0);expect(preview).to_be_focused()
        assert [m["action"] for m in mutations]==["preview","preview","preview","preview"]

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
        bell=page.get_by_role("button",name="Notifications, unread on this page")
        bell.click()
        nd=page.get_by_role("dialog",name="Notifications");expect(nd).to_be_visible()
        page.keyboard.press("Escape");expect(nd).to_have_count(0);expect(bell).to_be_focused()
        bell.click();expect(nd).to_be_visible()
        link=nd.get_by_role("link",name="Expert Picks inbox & preferences")
        expect(link).to_have_attribute("href","/expert-picks?view=simulation&section=inbox")
        link.click()
        inbox=page.get_by_role("region",name="In-app notifications")
        expect(inbox).to_be_focused();expect(page.get_by_role("link",name="Workspace simulation")).to_have_attribute("aria-current","page")
        box=inbox.bounding_box();assert box and box["y"]<height and box["y"]+box["height"]>0,(width,box)
        capture("inbox")
        pref=inbox.get_by_role("button",name="Notification preferences");pref.click();expect(dialog).to_be_visible()
        expect(dialog.get_by_role("checkbox")).not_to_be_checked()
        dialog.get_by_role("button",name="Close preferences").click();expect(pref).to_be_focused()

        # Maintain separation of LAB, rights-gated Delta and synthetic inbox.
        page.get_by_role("link",name="LAB replay · automatic").click()
        expect(page.get_by_text("LAB replay is disabled by the operator",exact=False)).to_be_visible()
        state["lab"]=True;page.get_by_role("button",name="Refresh LAB replay").click()
        expect(page.get_by_text("No qualifying hypothetical opportunities",exact=False)).to_be_visible()
        page.get_by_role("button",name="Replay history").click()
        expect(page.get_by_text("No hypothetical historical outcomes",exact=False)).to_be_visible()
        page.get_by_role("link",name="Delta TESTNET").click()
        expect(page.get_by_text("No approved market data rights",exact=False)).to_be_visible()
        state["market"]=True;page.get_by_role("button",name="Refresh",exact=True).click()
        expect(page.get_by_text("No current opportunities from fresh scanners.")).to_be_visible()
        marketFilter=page.get_by_role("searchbox",name="Instrument")
        marketFilter.fill("BTC");marketDir=page.get_by_role("combobox",name="Direction");marketDir.select_option("SELL")
        reset=page.get_by_role("button",name="Reset filters");reset.click();expect(marketFilter).to_have_value("");expect(marketDir).to_have_value("")
        expect(reset).to_be_disabled()
        page.get_by_role("link",name="Scanner settings",exact=True).first.click()
        expect(page.get_by_role("heading",name="Scanner settings")).to_be_visible()

        state["write"]=False;page.goto(origin+"/expert-picks?view=simulation")
        expect(page.get_by_role("button",name="Run synthetic analysis")).to_be_disabled()
        expect(cards.first.get_by_role("button",name="Set Alert")).to_be_disabled()
        expect(cards.first.get_by_role("button",name="PAPER preview")).to_be_disabled()
        state["allowed"]=False;start_calls=len(calls);page.goto(origin+"/expert-picks")
        expect(page.get_by_text("Shared discovery snapshot unavailable on this deployment.")).to_be_visible()
        expect(page.get_by_role("link",name="Workspace simulation")).to_have_count(0)
        page.get_by_role("link",name="Delta TESTNET").click()
        expect(page.get_by_text("Market-driven picks require Expert Picks read permission",exact=False)).to_be_visible()
        assert not any(k.startswith("/expert-picks") and k!="/expert-picks/discovery" for k in calls[start_calls:])
        page.goto(origin+"/alpha-lab");expect(page.locator(".ws-restricted")).to_contain_text("research read and run grants")
        assert not errors,errors
        assert [m["action"] for m in mutations]==["preview","preview","preview","preview","subscribe","subscribe"]
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print("PASS",width,"Expert Picks focused drawers, clipboard fallback, scoped simulation preview, actual inbox handoff, source/permission/empty states")
        page.close()
    browser.close()

# Both independent acceptance suites use the same compiled fixture.
import subprocess,sys
subprocess.run([sys.executable,str(Path(__file__).with_name("paper-public-markets.py"))],check=True)
subprocess.run([sys.executable,str(Path(__file__).with_name("expert-picks-discovery.py"))],check=True)
