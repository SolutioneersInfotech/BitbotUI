"""Compiled TESTNET Profit Manager: synthetic read-only route acceptance."""
import datetime as dt
import os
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
        errors=[];writes=[];calls=[];perf_times=[];wire_times=[]
        cdp=page.context.new_cdp_session(page)
        cdp.send("Network.enable")
        cdp.on("Network.requestWillBeSent",lambda e:wire_times.append(e["timestamp"])
            if urlsplit(e["request"]["url"]).path=="/api/v1/testnet/performance" else None)
        page.on("pageerror",lambda e:errors.append(str(e)))
        state=dict(cut=stamp(),hint="Fixture A",revision="4",perf_revision="4",failure=None,flat=False,stale_cut=False,
                   allowed=True,old_cut=None,missing=False,position_proof_mode=None,flat_mode="single",pnl_marker="valid",closed_history=False)
        # Time-controlled synthetic evidence avoids fixture expiry while testing
        # long UI sequences; CDP still measures real monotonic wire cadence.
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
            if key=="/testnet/execution":return dict(armed=False)
            if key=="/market":return dict(source="DELTA_INDIA_TESTNET",quotes=[dict(symbol="BTCUSD",price="94670",change="0",volume=None,
                                                                              at=int(dt.datetime.now().timestamp()*1000))])
            if key=="/testnet/broker":
                positions=[] if state["flat"] else [dict(productId="84",symbol="BTCUSD",size="2",entryPrice="95000",markPrice="95100",
                          margin="50",liquidationPrice=None,unrealizedPnl=None)]
                mode=state["position_proof_mode"]
                if mode:
                    positions=[dict(productId="84",symbol="BTCUSD",size="2",entryPrice="95000",markPrice="95100",
                       margin="50",liquidationPrice=None,unrealizedPnl="0.11"),
                       dict(productId="85",symbol="ETHUSD",size="-1",entryPrice="3400",markPrice="3400",
                       margin="50",liquidationPrice=None,unrealizedPnl="0")]
                    if mode!="legacy":
                        for pos,method in zip(positions,["linear_mark","venue_reported"]):
                            pos["unrealizedPnlEvidence"]=dict(revision="verified-position-pnl.1",productId=pos["productId"],size=pos["size"],
                                amount=pos["unrealizedPnl"],currency="USD",method=method,observedAt=state["cut"])
                    if mode=="mismatch":
                        positions[0]["unrealizedPnlEvidence"]["observedAt"]="2000-01-01T00:00:00.000Z"
                    if mode=="foreign":
                        positions[0]["unrealizedPnlEvidence"]["productId"]="85"
                return dict(provider="delta-india",environment="india-testnet",mode="TESTNET",state="connected",enrolled=True,
                    accountHint=state["hint"],lastVerifiedAt=state["cut"],lastError=None,
                    balances=[dict(asset="USD",balance="1000",available="950",blockedMargin="50")],
                    positions=positions,orders=[],fills=[],instruments=instruments,pnl=dict(realized=None,
                    unrealized="0.11" if mode else "0.01" if state["flat"] and state["flat_mode"]=="contradictory" else "0" if state["flat"] and state["flat_mode"] in ("single","explicit") else None,
                    currency="USD" if mode or state["flat"] and state["flat_mode"] in ("single","explicit","contradictory") or state["missing"] else None))
            if key=="/testnet/bots":
                return dict(mode="TESTNET",brokerState="connected",strategies=[strategy],frames=["5m"],instruments=instruments,
                    items=[{**b,"revision":state["revision"] if i==0 else "4"} for i,b in enumerate(bots)])
            if key=="/testnet/bots/lifecycle":
                return dict(mode="TESTNET",items=[dict(id=b["id"],revision=state["revision"] if i==0 else "4",symbol=b["symbol"],
                    instrumentId=b["instrumentId"],generation="1",lifecycle="stopped",quarantined=False,archivedAt=None,disposition=None,
                    confirmedLots=["2","0",None][i],reason=["account_not_flat","flat","incomplete_inventory"][i],actions=[],
                    snapshotFresh=True,verifiedAt=state["cut"]) for i,b in enumerate(bots)])
            if key=="/testnet/performance":
                cut=state["old_cut"] or state["cut"]
                if state["stale_cut"]:cut="2000-01-01T00:00:00.000Z"
                values=[dict(currency="USD",realizedOpen=known("0"),unrealized=known("-0.000000000000000001")),
                        dict(currency="INR",realizedOpen=known(huge),unrealized=missing("missing_mark"))]
                if state["flat"]:values=[] if state["flat_mode"] in ("multi","unknown") else [dict(currency="USD",realizedOpen=known("0"),unrealized=known("0"))]
                if state["missing"]:values=[dict(currency="USD",realizedOpen=missing("missing_evidence"),unrealized=missing("missing_mark"))]
                result=dict(mode="TESTNET",observedAt=cut,account=dict(state="unverified_currency" if state["flat"] and state["flat_mode"]=="unknown" else "flat" if state["flat"] else "open_positions",byCurrency=values),
                    historicalRealized=history,bots=[
                        dict(id=bot_ids[0],revision=state["perf_revision"],currency="USD",realized=known("-0.05"),
                             unrealized=known("0.2"),fees=known("0.05")),
                        dict(id=bot_ids[1],revision="4",currency="USD",realized=known("0"),unrealized=known("0"),fees=known("0")),
                        dict(id=bot_ids[2],revision="4",currency=None,realized=missing("incomplete_journal"),
                             unrealized=missing("incomplete_journal"),fees=missing("missing_evidence"))])
                if state["closed_history"]:
                    result["closedPositions"]={"from":cut,"observedAt":cut,"byCurrency":[dict(currency="USD",value="-8.25",closes=2)]}
                if state["pnl_marker"] not in ("legacy","bot_only"):
                    result["accountPnlEvidence"]=dict(revision="verified-account-pnl.1",observedAt="2000-01-01T00:00:00.000Z" if state["pnl_marker"]=="wrong_account_cut" else cut)
                if state["pnl_marker"] not in ("legacy","account_only"):
                    for item in result["bots"][:2]:item["pnlEvidence"]=dict(revision="verified-bot-pnl.1",observedAt="2000-01-01T00:00:00.000Z" if state["pnl_marker"]=="wrong_bot_cut" else cut)
                return result
            return None
        def route(r):
            u=urlsplit(r.request.url)
            if u.hostname!="terminal.invalid":return r.abort()
            if r.request.method!="GET":writes.append(r.request.method);return r.abort()
            if not u.path.startswith("/api/v1/"):
                path=dist/u.path.lstrip("/");return r.fulfill(path=path if path.is_file() else dist/"index.html")
            key=u.path[7:];calls.append(key)
            if key=="/testnet/broker":
                assert u.query=="positionPnlEvidence=v1","existing scoped read opts in; no additional request"
                if not state["allowed"]:return r.fulfill(status=403,json={})
            if key=="/testnet/performance":
                perf_times.append(time.monotonic())
                assert u.query=="accountPnlEvidence=v1","Exactly one versioned scoped read, no caller identity"
                if state["failure"]:return r.fulfill(status=state["failure"],json={})
            result=fixture(key)
            return r.fulfill(json=result) if result is not None else r.fulfill(status=503,json={})
        page.route("**/*",route)
        def wait_performance(previous):
            for _ in range(130):
                if len(perf_times)>previous:return
                page.wait_for_timeout(100)
            raise AssertionError("Expected scoped performance request")
        page.emulate_media(reduced_motion="reduce")
        page.goto(origin+"/profit?mode=testnet")
        expect(page.get_by_role("heading",name="Profit Manager",exact=True)).to_be_visible()
        panel=page.get_by_role("region",name="Account performance")
        table=panel.get_by_role("region",name="Open-position performance by currency")
        journal=page.get_by_role("region",name="Bot trading journal P&L")
        expect(table.get_by_text(formatted,exact=True)).to_be_visible()
        expect(table.get_by_text(tiny,exact=True)).to_be_visible()
        expect(table.get_by_text("A verified current position mark is missing.",exact=True)).to_be_visible()
        # Keep the unavailable reason visually attached to the value, with
        # full explanation preserved and no horizontal page overflow.
        reason=table.get_by_text("A verified current position mark is missing.",exact=True)
        assert reason.evaluate("""e=>{const value=e.parentElement.getBoundingClientRect(),r=e.getBoundingClientRect();
            return getComputedStyle(e).textAlign==='right'&&Math.abs(value.right-r.right)<2}""")
        expect(panel.get_by_text("Verified closed-position realized P&L",exact=True)).to_be_visible()
        expect(panel.locator(".profit-history")).to_contain_text("Unavailable")
        expect(journal.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        expect(journal.get_by_text("0.2 USD",exact=True)).to_be_visible()
        expect(journal.get_by_text("0.05 USD",exact=True)).to_be_visible()
        expect(journal.get_by_text("0 USD",exact=True)).to_have_count(3)
        info=journal.get_by_role("button",name="Unrealized P&L unavailable",exact=True).first
        info.hover()
        expect(page.get_by_role("tooltip")).to_contain_text("could not be matched")
        page.keyboard.press("Escape")
        expect(page.get_by_role("tooltip")).to_have_count(0)
        help_button=page.get_by_role("button",name="How bot P&L is calculated")
        help_button.focus()
        expect(page.get_by_role("tooltip")).to_contain_text("Funding and holding costs are excluded")
        page.keyboard.press("Escape")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        button=panel.get_by_role("button",name="Refresh performance")
        def manual_read():
            count=len(perf_times)
            button.click()
            wait_performance(count)
            expect(button).to_be_enabled()
            assert len(perf_times)==count+1,"A deliberate refresh should issue exactly one read"
        button.focus();expect(button).to_be_focused()
        before=calls.count("/testnet/performance")
        page.keyboard.press("Enter")
        wait_performance(before)
        expect(button).to_be_enabled()
        # Broker poll and WS-invalidated reads of this same verified cut must
        # not cause additional expensive journal reads.
        stable=calls.count("/testnet/performance")
        page.wait_for_timeout(3200)
        assert calls.count("/testnet/performance")==stable

        state["closed_history"]=True;manual_read()
        expect(panel.locator(".profit-history")).to_contain_text("-8.25 USD")
        expect(panel.locator(".profit-history")).to_contain_text("not a lifetime total")
        # Legacy API / transient failure: retain route and inventory, hide all
        # prior performance amounts rather than falling back to legacy totals.
        state["failure"]=404;manual_read()
        expect(panel.locator(".profit-history")).not_to_contain_text("-8.25 USD")
        state["closed_history"]=False
        expect(panel).to_contain_text("does not support qualified performance evidence")
        expect(page.get_by_text(formatted,exact=True)).to_have_count(0)
        expect(journal.get_by_text("-0.05 USD",exact=True)).to_have_count(0)
        expect(journal.get_by_text("2",exact=True)).to_be_visible()
        state["failure"]=503;manual_read();expect(panel).to_contain_text("Performance could not be read")
        state["failure"]=422;manual_read();expect(panel).to_contain_text("does not support qualified performance evidence")
        state["failure"]=None;state["pnl_marker"]="legacy";manual_read()
        expect(panel).to_contain_text("Current qualified performance evidence is unavailable")
        expect(table).to_have_count(0);expect(journal.get_by_text("-0.05 USD",exact=True)).to_have_count(0)
        state["pnl_marker"]="bot_only";manual_read();expect(table).to_have_count(0);expect(journal.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        state["pnl_marker"]="account_only";manual_read();expect(table.get_by_text(formatted,exact=True)).to_be_visible();expect(journal.get_by_text("-0.05 USD",exact=True)).to_have_count(0)
        state["pnl_marker"]="wrong_account_cut";manual_read();expect(table).to_have_count(0);expect(journal.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        state["pnl_marker"]="wrong_bot_cut";manual_read();expect(table.get_by_text(formatted,exact=True)).to_be_visible();expect(journal.get_by_text("-0.05 USD",exact=True)).to_have_count(0)
        state["pnl_marker"]="valid";manual_read();expect(table.get_by_text(formatted,exact=True)).to_be_visible()

        # A mismatched observation never qualifies a fresh-looking HTTP response.
        state["stale_cut"]=True;manual_read();expect(panel).to_contain_text("Current performance evidence is unavailable or has changed")
        expect(page.get_by_text(formatted,exact=True)).to_have_count(0)
        state["stale_cut"]=False;manual_read();expect(table.get_by_text(formatted,exact=True)).to_be_visible()
        # Rotated account snapshot, old result is rejected while the new read
        # is in flight. No browser mutation or broker request is sent.
        previous=len(perf_times)
        state.update(old_cut=state["cut"],cut=current_cut(),hint="Fixture B")
        expect(panel).to_contain_text("Current performance evidence is unavailable or has changed",timeout=12000)
        expect(page.get_by_text(formatted,exact=True)).to_have_count(0)
        wait_performance(previous)
        assert len(wire_times)>=previous+1
        assert wire_times[previous]-wire_times[previous-1]>=4.9,(wire_times,perf_times)
        state["old_cut"]=None;manual_read();expect(table.get_by_text(formatted,exact=True)).to_be_visible()

        # Board revision advances independently from the performance reply.
        state["revision"]="5";expect(journal.get_by_text("-0.05 USD",exact=True)).to_have_count(0,timeout=12000)
        expect(journal.get_by_text("0 USD",exact=True)).to_have_count(3)
        state["perf_revision"]="5";manual_read();expect(journal.get_by_text("-0.05 USD",exact=True)).to_be_visible()

        state["flat"]=True;state["cut"]=current_cut()
        expect(panel).to_contain_text("No open positions in the verified broker snapshot.",timeout=12000)
        expect(table.get_by_text("0 USD",exact=True)).to_have_count(2)
        expect(panel.locator(".profit-history")).to_contain_text("Unavailable")
        state.update(flat_mode="multi",cut=current_cut())
        expect(panel).to_contain_text("Verified flat · No open positions. Settlement denomination unavailable",timeout=12000)
        expect(table).to_have_count(0)
        state.update(flat_mode="unknown",cut=current_cut())
        expect(panel).to_contain_text("Settlement currency or position evidence is incomplete",timeout=12000)
        expect(panel).not_to_contain_text("Verified flat")
        state.update(flat_mode="contradictory",cut=current_cut())
        expect(panel).to_contain_text("Account evidence is unavailable; independently qualified bot journal values are separate.",timeout=12000)
        expect(journal.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        expect(panel).not_to_contain_text("Verified flat")
        # Command Center must verify flatness via the same scoped read, rather
        # than infer zero from the display-only empty inventory.
        metric=lambda:page.locator('.futures-metrics').get_by_text('Unrealized P&L',exact=True).locator('../dd')
        state.update(flat_mode="multi",cut=current_cut());page.goto(origin+"/?mode=testnet")
        expect(metric()).to_have_text("No open positions",timeout=15000)
        state.update(flat_mode="unknown",cut=current_cut());page.goto(origin+"/?mode=testnet")
        expect(metric()).to_contain_text("Settlement currency or contract terms are unverified",timeout=15000)
        state.update(flat_mode="multi",failure=404,cut=current_cut());page.goto(origin+"/?mode=testnet")
        expect(metric()).to_have_text("Unavailable",timeout=15000)
        state.update(flat_mode="explicit",failure=None,pnl_marker="legacy",cut=current_cut());before=len(perf_times);page.goto(origin+"/?mode=testnet")
        wait_performance(before);expect(metric()).to_have_text("Unavailable",timeout=15000)
        state.update(flat_mode="multi",pnl_marker="legacy",cut=current_cut());before=len(perf_times);page.goto(origin+"/?mode=testnet")
        wait_performance(before);expect(metric()).to_have_text("Unavailable",timeout=15000)
        state.update(flat_mode="explicit",pnl_marker="valid",cut=current_cut());before=len(perf_times);page.goto(origin+"/?mode=testnet")
        expect(metric()).to_have_text("0 USD · No open positions",timeout=15000);assert len(perf_times)>before
        state.update(flat=False,missing=True,cut=current_cut());page.goto(origin+"/profit?mode=testnet")
        expect(table.get_by_text("A verified current position mark is missing.",exact=True)).to_be_visible(timeout=12000)
        expect(table.get_by_text("0 USD",exact=True)).to_have_count(0)

        # Portfolio uses the scoped journal. Reject a cut mismatch and never
        # substitute a venue position for the missing bot amount.
        state.update(old_cut=state["cut"],cut=current_cut())
        page.goto(origin+"/portfolio?mode=testnet")
        expect(page.get_by_role("heading",name="Portfolio Intelligence")).to_be_visible()
        expect(page.get_by_role("region",name="Bot attribution")).to_contain_text("Current performance evidence is unavailable or has changed")
        expect(journal.get_by_text("-0.05 USD",exact=True)).to_have_count(0)
        state["old_cut"]=None
        page.get_by_role("button",name="Refresh performance").click()
        expect(journal.get_by_text("-0.05 USD",exact=True)).to_be_visible()
        expect(journal.get_by_text("0.2 USD",exact=True)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        # Explicit row proof: multiple positions qualify independently,
        # zero is distinct from unavailable, and legacy aggregate cannot substitute.
        state.update(position_proof_mode="valid",cut=current_cut())
        position_table=page.get_by_role("region",name="TESTNET positions")
        btc=position_table.get_by_role("row").filter(has_text="BTCUSD")
        eth=position_table.get_by_role("row").filter(has_text="ETHUSD")
        expect(btc).to_contain_text("0.11 USD",timeout=12000)
        expect(btc).to_contain_text("Verified linear mark")
        expect(eth.get_by_text("0 USD",exact=True)).to_be_visible()
        expect(eth).to_contain_text("Venue-reported")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        # Row proof is not bot-attribution evidence.
        expect(journal.get_by_text("0.2 USD",exact=True)).to_be_visible()
        for mode in ["mismatch","foreign","legacy"]:
            state.update(position_proof_mode=mode,cut=current_cut())
            # A repeated unavailable label alone is not evidence that this
            # different observation was received. Await the same scoped read.
            with page.expect_response(lambda r:urlsplit(r.url).path=="/api/v1/testnet/broker"):
                page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
            expect(btc).to_contain_text("Position P&L not verified",timeout=12000)
            expect(btc.get_by_text("0.11 USD",exact=True)).to_have_count(0)
            if mode=="legacy":expect(eth).to_contain_text("Position P&L not verified")
            else:expect(eth.get_by_text("0 USD",exact=True)).to_be_visible()
        state.update(position_proof_mode="valid",cut=current_cut())
        expect(btc.get_by_text("0.11 USD",exact=True)).to_be_visible(timeout=12000)
        # Stored selection and per-row proof must not qualify a stale account.
        state["position_proof_mode"]=None
        # Flight Recorder and Markets never mount the journal read.
        count=calls.count("/testnet/performance")
        page.goto(origin+"/flight-recorder?mode=testnet");expect(page.get_by_role("heading",name="Flight Recorder")).to_be_visible()
        page.goto(origin+"/markets?mode=testnet");expect(page.get_by_text("Market screener",exact=True)).to_be_visible()
        assert calls.count("/testnet/performance")==count
        # Old/stale broker observation cannot trigger a financial read.
        state.update(cut="2000-01-01T00:00:00Z",missing=False)
        page.goto(origin+"/profit?mode=testnet")
        # A stale broker can fail TESTNET selection on mount and fall back to
        # PAPER instead of retaining an unauthenticated private display.
        page.wait_for_function("document.querySelector('main')?.innerText.includes('Unavailable') || document.querySelector('main')?.innerText.includes('unavailable') || document.querySelector('main')?.innerText.includes('PAPER')")
        expect(page.get_by_text(formatted,exact=True)).to_have_count(0)
        assert calls.count("/testnet/performance")==count
        state["position_proof_mode"]="valid"
        page.goto(origin+"/portfolio?mode=testnet")
        expect(page.get_by_text("0.11 USD",exact=True)).to_have_count(0)
        assert calls.count("/testnet/performance")==count
        state.update(cut=current_cut(),allowed=False)
        page.goto(origin+"/profit?mode=testnet")
        # The existing workspace/authorization guard may replace the route,
        # but must never expose amounts or read this privileged endpoint.
        expect(page.get_by_text(formatted,exact=True)).to_have_count(0)
        page.wait_for_timeout(500)
        assert calls.count("/testnet/performance")==count
        state["position_proof_mode"]="valid"
        page.goto(origin+"/portfolio?mode=testnet")
        page.wait_for_timeout(500)
        expect(page.get_by_text("-0.05 USD",exact=True)).to_have_count(0)
        expect(page.get_by_text("0.11 USD",exact=True)).to_have_count(0)
        assert calls.count("/testnet/performance")==count
        assert not errors and not writes,(errors,writes)
        page.close()
        print("PASS",width,"scoped TESTNET profit; precise amounts, zero/missing, old API, stale/revision/account changes, permission and route isolation")
    browser.close()

# The same compiled standard bundle and GET-only fixture also cover the
# Automation entry point; keep both surfaces in the established CI check.
import runpy
runpy.run_path(str(Path(__file__).with_name("automation-performance.py")),run_name="__main__")

# Keep the scoped lifecycle preview regression in the existing hosted entry.
import runpy
runpy.run_path(str(Path(__file__).with_name("testnet-resume-preview.py")),run_name="__main__")
