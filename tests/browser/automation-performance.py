"""Compiled TESTNET Automation Studio: synthetic read-only route acceptance."""
import datetime as dt
import os
import re
import time
import uuid
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
expect.set_options(timeout=15000)

dist=Path(os.environ["TA_STANDARD_DIST"])
origin="https://terminal.invalid"
tenant,user,account,*bot_ids=[str(uuid.uuid4()) for _ in range(6)]
def stamp():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")
expiry=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
strategy=dict(id="TA-001.futures@1",label="Trend Rider")
symbols=["BTCUSD","ETHUSD","SOLUSD"]
instruments=[dict(id=str(84+i),symbol=s,kind="perpetual_futures",tick="0.01",lot="0.001",settlementCurrency="USD",
                  markPrice="94670",maxLeverage="10") for i,s in enumerate(symbols)]
def known(value):return dict(value=value,reason="available")
def missing(reason):return dict(value=None,reason=reason)
history=missing("historical_account_evidence_unavailable")
huge="12345678901234567890.123456789012345678"
formatted="12,345,678,901,234,567,890.123456789012345678 INR"
tiny="-0.000000000000000001 USD"

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    for width,height in [(1440,900),(390,844)]:
        page=browser.new_page(viewport=dict(width=width,height=height),service_workers="block")
        page.set_default_timeout(15000)
        errors=[];writes=[];calls=[];perf_times=[];wire_times=[];start_errors=[]
        cdp=page.context.new_cdp_session(page)
        cdp.send("Network.enable")
        cdp.on("Network.requestWillBeSent",lambda e:wire_times.append(e["timestamp"])
            if urlsplit(e["request"]["url"]).path=="/api/v1/testnet/performance" else None)
        page.on("pageerror",lambda e:errors.append(str(e)))
        state=dict(cut=stamp(),hint="Fixture A",revision="4",perf_revision="4",failure=None,flat=False,stale_cut=False,
                   allowed=True,old_cut=None,missing=False,hold_performance=False,held_route=None,allow_start_error=False,start_fixture=False,hold_lifecycle=False,held_lifecycle=None)
        # Keep fixture broker evidence tied to a controlled wall clock;
        # real monotonic browser time still measures request cadence.
        epoch=dt.datetime.now(dt.timezone.utc)
        page.clock.set_fixed_time(epoch)
        cuts=[0]
        def current_cut():
            cuts[0]+=1
            return (epoch-dt.timedelta(milliseconds=1000-cuts[0])).isoformat(timespec="milliseconds").replace("+00:00","Z")
        state["cut"]=current_cut()
        bots=[dict(id=bid,revision="4",symbol=s,instrumentId=str(84+i),state="stopped",strategyId=strategy["id"],frame="5m",
                 positionSize="1",maxPositionSize="4",maxDailyLoss="100",stopLossPct="1",takeProfitPct="2",leverage="1",
                 lastSignal=None,lastError=None,activity=[],orders=[],fills=[],pnl=dict(realized=None,unrealized=None))
              for i,(bid,s) in enumerate(zip(bot_ids,symbols))]
        def fixture(key):
            if key=="/session":
                return dict(userId=user,tenantId=tenant,sessionRevision="1",csrfToken="x"*43,expiresAt=expiry,
                           permissions=["account.read","bot.manage","audit.read"] if state["allowed"] else ["account.read","bot.manage"])
            if key=="/tenants":return dict(items=[dict(tenantId=tenant,displayName="Profit fixture",state="active")])
            if key.startswith("/modes/") and key.endswith("/accounts"):
                mode=key.split("/")[2];return dict(items=[dict(scope=dict(tenantId=tenant,accountId=account,mode=mode),providerId="fixture",
                   label="Synthetic fixture",baseCurrency="USD",positionMode="netted",state="ready",version="1",permissions=["account.read"])])
            if key=="/testnet/execution":return dict(armed=state["start_fixture"]) # Synthetic fixture only; writes are intercepted below.
            if key=="/market":return dict(source="DELTA_INDIA_TESTNET",quotes=[dict(symbol="BTCUSD",price="94670",change="0",volume=None,
                                                                              at=int(dt.datetime.now().timestamp()*1000))])
            if key=="/testnet/broker":
                return dict(provider="delta-india",environment="india-testnet",mode="TESTNET",state="connected",enrolled=True,
                    accountHint=state["hint"],lastVerifiedAt=state["cut"],lastError=None,
                    balances=[dict(asset="USD",balance="1000",available="950",blockedMargin="50")],
                    positions=[] if state["flat"] else [dict(productId="84",symbol="BTCUSD",size="2",entryPrice="95000",markPrice="95100",
                          margin="50",liquidationPrice=None,unrealizedPnl=None)],
                    orders=[],fills=[],instruments=instruments,pnl=dict(realized=None,unrealized="0" if state["flat"] else None,currency="USD" if state["flat"] or state["missing"] else None))
            if key=="/testnet/bots":
                return dict(mode="TESTNET",brokerState="connected",strategies=[strategy],frames=["5m"],instruments=instruments,
                    items=[{**b,"revision":state["revision"] if i==0 else "1" if i==1 and state["start_fixture"] else b["revision"]} for i,b in enumerate(bots)])
            if key=="/testnet/bots/lifecycle":
                return dict(mode="TESTNET",items=[dict(id=b["id"],revision=state["revision"] if i==0 else "1" if i==1 and state["start_fixture"] else b["revision"],symbol=b["symbol"],
                    instrumentId=b["instrumentId"],generation="1",lifecycle="stopped",quarantined=False,archivedAt=None,disposition=None,
                    confirmedLots=["2","0",None][i],reason=["account_not_flat","flat","incomplete_inventory"][i],actions=[],
                    snapshotFresh=True,verifiedAt=state["cut"]) for i,b in enumerate(bots)])
            if key=="/testnet/performance":
                cut=state["old_cut"] or state["cut"]
                if state["stale_cut"]:cut="2000-01-01T00:00:00.000Z"
                values=[dict(currency="USD",realizedOpen=known("0"),unrealized=known("-0.000000000000000001")),
                        dict(currency="INR",realizedOpen=known(huge),unrealized=missing("missing_mark"))]
                if state["flat"]:values=[dict(currency="USD",realizedOpen=known("0"),unrealized=known("0"))]
                if state["missing"]:values=[dict(currency="USD",realizedOpen=missing("missing_evidence"),unrealized=missing("missing_mark"))]
                result=dict(mode="TESTNET",observedAt=cut,account=dict(state="flat" if state["flat"] else "open_positions",byCurrency=values),
                    historicalRealized=history,bots=[
                        dict(id=bot_ids[0],revision=state["perf_revision"],currency="USD",realized=known("-0.05"),
                             unrealized=known("0.2"),fees=known("0.05")),
                        dict(id=bot_ids[1],revision="1" if state["start_fixture"] else "4",currency="USD",realized=known("0"),unrealized=known("0"),fees=known("0")),
                        dict(id=bot_ids[2],revision="4",currency=None,realized=missing("incomplete_journal"),
                             unrealized=missing("incomplete_journal"),fees=missing("missing_evidence"))])
                result["accountPnlEvidence"]=dict(revision="verified-account-pnl.1",observedAt=cut)
                for item in result["bots"][:2]:item["pnlEvidence"]=dict(revision="verified-bot-pnl.1",observedAt=cut)
                return result
            return None
        def route(r):
            u=urlsplit(r.request.url)
            if u.hostname!="terminal.invalid":return r.abort()
            if r.request.method!="GET":
                if state["allow_start_error"] and r.request.method=="POST" and u.path=="/api/v1/testnet/bots":
                    body=r.request.post_data_json
                    assert body.get("action")=="start" and body.get("id")==bot_ids[1] and body.get("revision")=="1"
                    start_errors.append(body)
                    return r.fulfill(status=409,json={"code":"testnet_reconciliation_required","message":"Reconciliation required: peer_inventory_unverified","retryable":False})
                writes.append(r.request.method);return r.abort()
            if not u.path.startswith("/api/v1/"):
                path=dist/u.path.lstrip("/");return r.fulfill(path=path if path.is_file() else dist/"index.html")
            key=u.path[7:];calls.append(key)
            if key=="/testnet/performance":
                perf_times.append(time.monotonic())
                assert u.query=="accountPnlEvidence=v1","Exactly one versioned scoped read, no caller identity"
                if state["failure"]:return r.fulfill(status=state["failure"],json={})
                if state["hold_performance"]:
                    state["held_route"]=r
                    return
            if key=="/testnet/bots/lifecycle" and state["hold_lifecycle"]:
                state["held_lifecycle"]=r
                return
            result=fixture(key)
            return r.fulfill(json=result) if result is not None else r.fulfill(status=503,json={})
        page.route("**/*",route)
        def wait_performance(previous):
            for _ in range(130):
                if len(perf_times)>previous:return
                page.wait_for_timeout(100)
            raise AssertionError("Expected scoped performance request")
        page.emulate_media(reduced_motion="reduce")
        target=origin+"/Automation-page?mode=testnet"
        page.goto(target)
        expect(page.get_by_role("heading",name="Automation Studio",exact=True)).to_be_visible()
        cards=page.locator(".bot-card")
        expect(cards).to_have_count(3)
        def card(symbol):return cards.filter(has=page.get_by_role("heading",name=symbol,exact=True))
        btc,eth,sol=map(card,symbols)
        expect(btc.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        expect(btc.get_by_text("0.2 USD",exact=True)).to_be_visible()
        expect(eth.get_by_text("0 USD",exact=True)).to_have_count(2)
        expect(sol.get_by_text("Journal incomplete",exact=True)).to_have_count(2)
        expect(sol.get_by_text("Unavailable",exact=True)).to_have_count(2)
        # Account totals and legacy board P&L must never appear in bot cards.
        expect(page.get_by_text(formatted,exact=True)).to_have_count(0)
        expect(page.get_by_text(tiny,exact=True)).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        # Exercise actual compact desktop header plus mobile, including
        # the leftmost card beside expanded navigation. No mutations.
        if width==1440:page.set_viewport_size(dict(width=1280,height=800))
        create=page.get_by_role("button",name="New Bot",exact=True)
        create.click()
        wizard=page.get_by_role("dialog",name="New Bot")
        expect(wizard).to_be_visible()
        assert wizard.evaluate("e=>{const r=e.getBoundingClientRect(),m=document.querySelector('#terminal-content').getBoundingClientRect();return r.left>=m.left&&r.right<=m.right&&r.top>=0&&r.bottom<=innerHeight}")
        wizard.get_by_role("button",name="Continue",exact=True).click()
        expect(wizard.get_by_text(re.compile(r"^Step 2 of [0-9]+$"))).to_be_visible()
        page.keyboard.press("Escape");expect(wizard).to_be_hidden();expect(create).to_be_focused()
        # Anchored action menu must be independent of the card/grid, including
        # narrow mobile layouts. Opening, Escape and outside dismissal are read-only.
        more=btc.locator(".bot-secondary summary")
        panel=btc.locator(".bot-secondary-menu")
        more.scroll_into_view_if_needed()
        geometry_js="cards=>cards.map(c=>{const r=c.getBoundingClientRect(),g=c.parentElement.getBoundingClientRect();return [r.width,r.height,r.top-g.top,r.left-g.left].map(v=>Math.round(v*10)/10)})"
        geometry=cards.evaluate_all(geometry_js)
        more.click()
        expect(panel).to_be_visible()
        expect(panel).to_have_attribute("data-side",re.compile("top|bottom"))
        assert panel.evaluate("e=>{const r=e.getBoundingClientRect(),main=e.closest('#terminal-content'),b=main.getBoundingClientRect();return r.left>=Math.max(0,b.left+main.clientLeft)&&r.right<=Math.min(innerWidth,b.left+main.clientLeft+main.clientWidth)&&r.top>=Math.max(0,b.top+main.clientTop)&&r.bottom<=Math.min(innerHeight,b.top+main.clientTop+main.clientHeight)}")
        assert cards.evaluate_all(geometry_js)==geometry
        page.keyboard.press("Escape")
        expect(more).to_be_focused();expect(panel).to_be_hidden()
        more.click();expect(panel).to_be_visible()
        page.get_by_role("heading",name="Automation Studio",exact=True).click()
        expect(panel).to_be_hidden()
        assert cards.evaluate_all(geometry_js)==geometry
        if width==1440:page.set_viewport_size(dict(width=width,height=height))
        details=btc.get_by_role("button",name="Details for BTCUSD")
        details.click()
        dialog=page.get_by_role("dialog")
        expect(dialog.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        expect(dialog.get_by_text("0.2 USD",exact=True)).to_be_visible()
        page.keyboard.press("Escape");expect(details).to_be_focused()
        button=page.get_by_role("button",name="Refresh performance")
        def manual_read():
            count=len(perf_times)
            button.click()
            wait_performance(count)
            expect(button).to_be_enabled()
            assert len(perf_times)==count+1,"A deliberate refresh should issue exactly one read"
        button.focus();expect(button).to_be_focused()
        before=calls.count("/testnet/performance")
        page.keyboard.press("Enter");wait_performance(before);expect(button).to_be_enabled()
        stable=len(perf_times);page.wait_for_timeout(3200)
        assert len(perf_times)==stable,"No journal polling for an unchanged broker cut"
        for failure in (404,503):
            state["failure"]=failure;manual_read()
            print("Automation read-failure case",width,failure,flush=True)
            expect(btc.get_by_text("-0.05 USD",exact=True)).to_have_count(0)
            expect(btc.get_by_text("Unavailable",exact=True)).to_have_count(2)
            expect(eth.get_by_text("0 USD",exact=True)).to_have_count(0)
        state["failure"]=None;manual_read();expect(btc.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        state["stale_cut"]=True;manual_read();expect(btc.get_by_text("-0.05 USD",exact=True)).to_have_count(0)
        state["stale_cut"]=False;manual_read();expect(btc.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        previous=len(perf_times);state.update(old_cut=state["cut"],cut=current_cut(),hint="Fixture B")
        expect(btc.get_by_text("-0.05 USD",exact=True)).to_have_count(0,timeout=12000)
        wait_performance(previous)
        assert len(wire_times)>=previous+1
        assert wire_times[previous]-wire_times[previous-1]>=4.9,(wire_times,perf_times)
        state["old_cut"]=None;manual_read();expect(btc.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        state["revision"]="5";expect(btc.get_by_text("-0.05 USD",exact=True)).to_have_count(0,timeout=12000)
        expect(eth.get_by_text("0 USD",exact=True)).to_have_count(2)
        state["perf_revision"]="5";manual_read();expect(btc.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        # Same owner, same cut: Active -> Archived -> Active must not bypass
        # automatic cadence; archived-only views never start journal reads.
        visibility=page.get_by_role("group",name="TESTNET bot visibility")
        count=len(perf_times)
        visibility.get_by_role("button",name="archived",exact=True).click()
        expect(page.get_by_text("No archived TESTNET bots.",exact=True)).to_be_visible()
        assert len(perf_times)==count
        visibility.get_by_role("button",name="active",exact=True).click()
        expect(cards).to_have_count(3)
        wait_performance(count)
        assert len(wire_times)>=count+1
        assert wire_times[count]-wire_times[count-1]>=4.9,(wire_times,perf_times)
        expect(btc.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        # Same-session navigation shares the timing gate across remounts.
        def navigate(name):
            if width<=620: page.get_by_role("button",name="Open navigation").click()
            page.get_by_role("link",name=name,exact=True).click()
            expect(page.get_by_role("heading",name=name,exact=True)).to_be_visible()
        count=len(perf_times)
        page.evaluate("window.automationSameDocument = true")
        navigate("Portfolio Intelligence")
        wait_performance(count)
        assert len(perf_times)==count+1
        assert wire_times[count]-wire_times[count-1]>=4.9,(wire_times,perf_times)
        journal=page.get_by_role("region",name="Bot trading journal P&L")
        expect(journal.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        expect(journal.get_by_text("0.2 USD",exact=True)).to_be_visible()
        expect(journal.get_by_text("0 USD",exact=True)).to_have_count(3)
        expect(journal.get_by_text(tiny,exact=True)).to_have_count(0)
        expect(page.get_by_role("region",name="TESTNET positions")).to_contain_text("Position P&L not verified")
        count=len(perf_times)
        state["cut"]=current_cut()
        navigate("Automation Studio")
        wait_performance(count)
        assert page.evaluate("window.automationSameDocument === true"),"Navigation should stay in the authenticated document"
        assert len(wire_times)>=count+1
        assert wire_times[count]-wire_times[count-1]>=4.9,(wire_times,perf_times)
        expect(btc.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        count=len(perf_times)
        navigate("Flight Recorder")
        assert len(perf_times)==count
        navigate("Risk Guardian")
        group=page.get_by_role("group",name="Individual emergency stops")
        expect(group).to_contain_text("Verify residual positions separately.")
        stop=group.get_by_role("button",name="Emergency stop BTCUSD",exact=True)
        expect(stop).to_be_enabled()
        assert stop.evaluate("e=>{const p=e.parentElement.getBoundingClientRect(),r=e.getBoundingClientRect();return r.width<p.width&&r.width>0}")
        stop.click()
        confirmation=page.get_by_role("dialog")
        expect(confirmation).to_contain_text("Emergency stop BTCUSD?")
        expect(confirmation).to_contain_text(bot_ids[0])
        expect(confirmation).to_contain_text("TESTNET")
        confirmation.get_by_role("button",name="Cancel").click()
        expect(confirmation).to_be_hidden()
        assert len(perf_times)==count
        state.update(cut="2000-01-01T00:00:00Z")
        page.goto(target)
        page.wait_for_function("document.querySelector('main')?.innerText.includes('Unavailable') || document.querySelector('main')?.innerText.includes('unavailable') || document.querySelector('main')?.innerText.includes('PAPER')")
        expect(page.get_by_text("-0.05 USD",exact=True)).to_have_count(0)
        assert len(perf_times)==count
        state.update(cut=current_cut(),allowed=False)
        page.goto(target);page.wait_for_timeout(500)
        expect(page.get_by_text("-0.05 USD",exact=True)).to_have_count(0)
        assert len(perf_times)==count
        assert not errors and not writes,(errors,writes)
        # Isolate refresh geometry and command rejection from the existing
        # cadence test. A command intentionally invalidates scoped queries,
        # which must not race the preceding independent cut-transition checks.
        state.update(cut=current_cut(),hint="Fixture A",revision="4",perf_revision="4",
                     old_cut=None,allowed=True,start_fixture=True,hold_lifecycle=True,held_lifecycle=None)
        page.goto(target)
        expect(cards).to_have_count(3)
        counts=page.locator(".desk-counts")
        expect(counts.locator("b")).to_have_text(["—"]*5)
        expect(counts.get_by_role("button")).to_be_disabled()
        expect(eth.get_by_text("Stopped · Unverified",exact=True)).to_be_visible()
        expect(eth.get_by_text("Lifecycle unverified",exact=True)).to_be_visible()
        expect(eth.get_by_role("button",name="Start",exact=True)).to_have_count(0)
        assert state["held_lifecycle"] is not None
        held=state["held_lifecycle"];state.update(hold_lifecycle=False,held_lifecycle=None)
        held.fulfill(json=fixture("/testnet/bots/lifecycle"))
        expect(counts.locator("b")).to_have_text(["0","0","2","0","1"])
        expect(counts.get_by_role("button")).to_be_enabled()
        expect(eth.get_by_text("Stopped",exact=True)).to_be_visible()
        expect(eth.get_by_text("Lifecycle unverified",exact=True)).to_have_count(0)
        expect(btc.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        expect(eth.get_by_text("0 USD",exact=True)).to_have_count(2)
        # Hold a real same-cut, read-only refresh: unavailable evidence must
        # replace stale numbers immediately without changing card geometry.
        for hold_ms in (50,300):
            baseline=cards.evaluate_all(geometry_js)
            state.update(hold_performance=True,held_route=None)
            count=len(perf_times);button.click();wait_performance(count)
            assert state["held_route"] is not None
            expect(btc.get_by_text("-0.05 USD",exact=True)).to_have_count(0)
            expect(page.get_by_text("Reading current evidence",exact=True)).to_have_count(0)
            page.wait_for_timeout(hold_ms)
            assert cards.evaluate_all(geometry_js)==baseline,"Pending evidence must not resize bot cards"
            held=state["held_route"];state.update(hold_performance=False,held_route=None)
            held.fulfill(json=fixture("/testnet/performance"))
            expect(button).to_be_enabled()
            expect(btc.get_by_text("-0.05 USD",exact=True)).to_be_visible()
            assert cards.evaluate_all(geometry_js)==baseline,"Restored evidence must not resize bot cards"
        # Deliberately rejected synthetic start: a transient command error belongs
        # to the affected revision's card, not another card or a phantom bot.
        state["allow_start_error"]=True
        start=eth.get_by_role("button",name="Start",exact=True)
        expect(start).to_be_enabled();start.click()
        precise=eth.get_by_role("alert").filter(has_text="Another bot’s inventory")
        expect(precise).to_be_visible()
        expect(btc.get_by_text("Another bot’s inventory",exact=False)).to_have_count(0)
        expect(sol.get_by_text("Another bot’s inventory",exact=False)).to_have_count(0)
        expect(page.get_by_text("Another bot’s inventory",exact=False)).to_have_count(1)
        assert len(start_errors)==1
        state["allow_start_error"]=False
        expect(button).to_be_enabled()
        assert not errors and not writes,(errors,writes)
        page.close()
        print("PASS",width,"Automation journal amounts, zero/missing, drawer, retry, stale/revision/account/permission and route isolation")
    browser.close()
