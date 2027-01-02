"""Actual compiled Strategies route. All traffic mocked; only read-only catalogue evidence."""
import os, uuid, calendar
from pathlib import Path
from urllib.parse import urlsplit
from datetime import datetime,timedelta,timezone
from playwright.sync_api import sync_playwright,expect
expect.set_options(timeout=30000)

dist=Path(os.environ["TA_STANDARD_DIST"])
origin="https://terminal.invalid"
iso=lambda v:v.isoformat(timespec="milliseconds").replace("+00:00","Z")
now=lambda:datetime.now(timezone.utc)
cut=datetime(2026,12,30,tzinfo=timezone.utc)
periods=[("15d",None),("1m",1),("3m",3),("6m",6),("1y",12),("3y",36),("5y",60)]
labels=["Trend Rider","Channel Breaker","Volatility Shield","Range Master","Grid Bot","Donchian Breakout","Bollinger Re-entry"]
ids=[f"TA-00{i}.futures@1" for i in range(1,5)]+[f"{s}.futures@1" for s in ["grid","donchian","bands"]]
strategies=[dict(id=s,label=l) for s,l in zip(ids,labels)]
instruments=[dict(id="84",symbol="BTCUSD",kind="perpetual_futures",tick="0.01",lot="0.001",settlementCurrency="USD",markPrice="94670",maxLeverage="10")]
def start(months):
    if months is None:return cut-timedelta(days=15)
    year,month0=divmod(cut.year*12+cut.month-1-months,12)
    month=month0+1
    return cut.replace(year=year,month=month,day=min(cut.day,calendar.monthrange(year,month)[1]))
def ready_board():
    board=dict(source=dict(kind="synthetic-lab",label="Synthetic LAB scenario",instrument="LAB-USD",frame="1d",version="strategy-lab.1",feeBpsPerSide=8,positionUnits=3),
        status="ready",cut=iso(cut),lastSuccess=iso(cut+timedelta(minutes=1)),nextRefresh=iso(cut+timedelta(days=1)),modelHash="a"*64,
        marketHistory=dict(available=False,reason="historical_source_rights_required"),periods=[])
    for i,(period,months) in enumerate(periods):
        began=start(months)
        results=[dict(mode="TESTNET",strategyId=s,status="ready",netPct="0.00" if i==0 and j==0 else f"{(-1 if j%2 else 1)*(i+1)}.25",
                      drawdownPct="0.00" if i==0 and j==0 else "2.50",fills=0 if i==0 and j==0 else 3+j,reason=None) for j,s in enumerate(ids)]
        results.extend(dict(mode="PAPER",strategyId=s,status="unavailable",netPct=None,drawdownPct=None,fills=None,reason="unsupported_strategy_mode") for s in ids[:4])
        board["periods"].append(dict(id=period,start=iso(began),end=iso(cut),bars=(cut-began).days,warmupBars=22,dataHash="b"*64,results=results))
    return board
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    for width,height in [(1920,1080),(1440,900),(1280,800),(390,844)]:
        tenant,user,account=[str(uuid.uuid4()) for _ in range(3)]
        state=dict(board=ready_board(),failure=None,allowed=True,mode="TESTNET",revision="1",history_pending=False,can_run=True)
        calls=[];writes=[];errors=[];strategy_calls=[];history_reads=[]
        page=browser.new_page(viewport=dict(width=width,height=height),service_workers="block",reduced_motion="reduce")
        page.on("pageerror",lambda error:errors.append(str(error)))
        def fixture(key):
            if key=="/session":return dict(userId=user,tenantId=tenant,sessionRevision=state["revision"],csrfToken="x"*43,expiresAt=iso(now()+timedelta(hours=1)),
                permissions=["account.read","bot.manage","audit.read"]+(["catalog.read","research.read"]+(["research.run"] if state["can_run"] else []) if state["allowed"] else []))
            if key=="/tenants":return dict(items=[dict(tenantId=tenant,displayName="Isolated strategies fixture",state="active")])
            if key=="/broker-connections":return dict(items=[])
            if key.startswith("/modes/") and key.endswith("/accounts"):
                return dict(items=[dict(scope=dict(tenantId=tenant,accountId=account,mode=key.split("/")[2]),providerId="fixture",label="Virtual account",
                             baseCurrency="USD",positionMode="netted",state="ready",version="1",permissions=["account.read"])])
            if key=="/testnet/execution":return dict(armed=False)
            if key=="/market":return dict(source="DELTA_INDIA_TESTNET",quotes=[dict(symbol="BTCUSD",price="94670",change="0",volume=None,at=int(now().timestamp()*1000))])
            if key=="/testnet/broker":
                connected=state["mode"]=="TESTNET"
                return dict(provider="delta-india",environment="india-testnet",mode="TESTNET",state="connected" if connected else "disconnected",enrolled=connected,
                    accountHint="Fixture" if connected else None,lastVerifiedAt=iso(now()) if connected else None,lastError=None,balances=[],positions=[],orders=[],fills=[],
                    instruments=instruments if connected else [],pnl=dict(realized=None,unrealized=None,currency=None))
            if key=="/testnet/bots":return dict(mode="TESTNET",brokerState="connected",strategies=strategies,frames=["1d","5m"],instruments=instruments,items=[])
            if key=="/testnet/bots/lifecycle":return dict(mode="TESTNET",items=[])
            if key=="/continuous":return dict(mode="PAPER",profile="broker-selection-v1",items=[],blocked=[],
                strategies=strategies[:4],frames=["1d","5m"],instruments=[
                dict(id="synthetic.crypto.1",label="Synthetic crypto",scenarios=["up"],source="fixture",market="crypto",kind="perpetual",eligibleStrategies=ids[:4],
                     frames=["1d","5m"],capital=dict(min="1000",max="100000",currency="USD"),lifecycle=["start","stop","pause","resume"])],
                brokers=[dict(provider="fixture",label="Synthetic PAPER",environment="PAPER",mode="PAPER",synthetic=True,execution=True,markets=["crypto"],
                              instruments=["synthetic.crypto.1"],accounts=[dict(id=account,label="Virtual account",virtual=True)])])
            if key=="/strategy-backtests":return state["board"]
            return None
        def route(r):
            u=urlsplit(r.request.url)
            if u.hostname!="terminal.invalid":return r.abort()
            if u.path=="/api/v1/strategy-backtests/history":
                assert state["allowed"] and state["mode"]=="TESTNET"
                if r.request.method=="GET":
                    return r.fulfill(json=dict(datasets=[dict(id="archive",provider="Fixture",instrument="BTCUSD",quote="USD",frame="1d",
                        start="2024-01-01",end="2024-05-01",sha256="c"*64,feeBps=5,slippageBps=2,expiresAt=iso(now()+timedelta(days=1)))]))
                assert state["can_run"] and r.request.method=="POST" and r.request.headers["x-csrf-token"]=="x"*43
                body=r.request.post_data_json
                assert body["id"]=="archive" and body["sha256"]=="c"*64
                history_reads.append(body)
                if state["history_pending"]:return r.fulfill(json={"status":"pending"})
                bars=(datetime.fromisoformat(body["end"])-datetime.fromisoformat(body["start"])).days
                metrics=dict(strategyId=ids[0],netPct=str(bars),drawdownPct="1",trades=3,winRate="33.33",profitFactor="2",
                    sharpe=None,sortino=None,holdout="-1",curve=[dict(time=1714435200,netPct="0"),dict(time=1714521600,netPct=str(bars))],
                    regimes=[dict(name=n,bars=bars if n=="bull" else 0,contribution=str(bars) if n=="bull" else None) for n in ["bull","bear","sideways"]])
                provenance=dict(model="close-replay.2",artifactKind="compiled-js",nodeVersion="v24.22.3",simulatorHash="e"*64,codeHash="f"*64,
                    files=[dict(path=name+".js",sha256="e"*64) for name in ["strategyDaily/model","strategy/candleSignals","quantitative/decimal","derivatives/futuresProfiles","strategy/research/features","quantitative/trendFeatures","strategyDaily/history","strategyDaily/compute","strategyDaily/schedule"]],
                    datasetId="archive",provider="Fixture",instrument="BTCUSD",quote="USD",frame="1d",tick="0.01",feeBps=5,slippageBps=2,
                    archive=dict(first="2023-12-01",end="2024-05-01",sha256="c"*64),warmupBars=22,initialUnits=3,positionUnits=3)
                return r.fulfill(json=dict(status="ready",report=dict(**body,bars=bars,model="close-replay.2",provenance=provenance,benchmark="2",generatedAt=iso(now()),
                    results=[dict(strategyId=i,metrics=metrics if i==ids[0] else None) for i in ids])))
            if r.request.method!="GET":writes.append(r.request.method);return r.abort()
            if not u.path.startswith("/api/v1/"):
                path=dist/u.path.lstrip("/");return r.fulfill(path=path if path.is_file() else dist/"index.html")
            key=u.path[7:];calls.append(key)
            if key=="/strategy-backtests":
                strategy_calls.append(key)
                assert state["allowed"],"Denied scope must not request catalogue evidence"
                assert not u.query,"Daily catalogue GET must not send caller identity or period"
                if state["failure"]=="invalid_json":return r.fulfill(status=200,content_type="application/json",body="{")
                if state["failure"]:return r.fulfill(status=state["failure"],json={})
            result=fixture(key)
            # The replay page advances a virtual clock. A host timestamp can be
            # in its future, causing broker selection to fall back to PAPER.
            if key=="/testnet/broker" and result["enrolled"]:
                result["lastVerifiedAt"]=r.request.frame.evaluate("new Date().toISOString()")
            return r.fulfill(json=result) if result is not None else r.fulfill(status=503,json={})
        page.route("**/*",route)
        page.goto(origin+"/strategies?mode=testnet")
        expect(page.get_by_role("heading",name="Strategies",exact=True)).to_be_visible(timeout=20000)
        lab=page.get_by_role("button",name="Synthetic LAB",exact=True)
        expect(page.get_by_text("Net return +30%",exact=True)).to_be_visible()
        if width==1920:
            # Analysts can inspect licensed coverage without triggering any POST.
            state["can_run"]=False;prior=len(history_reads)
            read_only=browser.new_page(viewport=dict(width=width,height=height),service_workers="block",reduced_motion="reduce")
            read_only.route("**/*",route);read_only.goto(origin+"/strategies?mode=testnet")
            expect(read_only.get_by_text("Historical data coverage is visible.",exact=False)).to_be_visible()
            expect(read_only.get_by_role("combobox",name="Market and interval")).to_be_visible()
            expect(read_only.get_by_role("combobox",name="Lookback")).to_have_count(0)
            expect(read_only.get_by_text("Net return +30%",exact=True)).to_have_count(0)
            assert len(history_reads)==prior
            read_only.close();state["can_run"]=True
            # A separate fresh page keeps fake-clock polling isolated from the normal fixture.
            state["history_pending"]=True;history_reads.clear()
            pending_page=browser.new_page(viewport=dict(width=width,height=height),service_workers="block",reduced_motion="reduce")
            pending_page.on("pageerror",lambda error:errors.append(str(error)))
            pending_page.route("**/*",route);pending_page.clock.install(time=now())
            is_replay=lambda res:urlsplit(res.url).path=="/api/v1/strategy-backtests/history" and res.request.method=="POST"
            with pending_page.expect_response(is_replay) as initial_pending:
                pending_page.goto(origin+"/strategies?mode=testnet")
            assert initial_pending.value.ok;pending_page.clock.run_for(50)
            historical=pending_page.get_by_role("region",name="Historical market research")
            assert len(history_reads)==1
            initial_body=history_reads[0]
            for count in range(2,41):
                expect(historical.get_by_text("Preparing historical comparison…")).to_be_visible()
                with pending_page.expect_response(is_replay) as next_read:
                    pending_page.clock.fast_forward(5001)
                assert next_read.value.ok;pending_page.clock.run_for(50)
                assert len(history_reads)==count,history_reads
                assert history_reads[-1]==initial_body
            expect(historical.get_by_text("Replay still pending. Check again later.",exact=False)).to_be_visible()
            expect(historical.get_by_role("button",name="Check again")).to_be_visible()
            pending_page.clock.fast_forward(10001);assert len(history_reads)==40
            state["history_pending"]=False
            with pending_page.expect_response(is_replay) as requested:
                historical.get_by_role("button",name="Check again").click()
            assert requested.value.ok;pending_page.clock.run_for(50)
            expect(pending_page.get_by_text("Net return +30%",exact=True)).to_be_visible()
            pending_page.clock.fast_forward(10001);assert len(history_reads)==41
            pending_page.close()
            print("PASS 40 identical pending results, visible retry, bounded polling and manual recovery",flush=True)

        page.get_by_role("combobox",name="Lookback",exact=True).select_option("7")
        expect(page.get_by_text("Net return +7%",exact=True)).to_be_visible()
        page.get_by_role("combobox",name="Lookback",exact=True).select_option("0")
        page.locator('input[name="start"]').fill("2024-04-19")
        page.get_by_role("button",name="Run backtest",exact=True).click()
        expect(page.get_by_text("Net return +12%",exact=True)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.get_by_role("button",name="Forward performance").click()
        expect(page.get_by_text("No bots for this strategy in the active list",exact=False).first).to_be_visible()
        assert not strategy_calls
        lab.click()
        panel=page.get_by_role("region",name="Strategy backtest comparison")
        picker=panel.get_by_role("combobox",name="Backtest lookback period")
        first=page.get_by_role("article").filter(has=page.get_by_role("heading",name="Trend Rider",exact=True))
        second=page.get_by_role("article").filter(has=page.get_by_role("heading",name="Channel Breaker",exact=True))
        expect(first.get_by_test_id("strategy-net-return")).to_have_text("+2.25%")
        initial=len(strategy_calls);assert initial==1,strategy_calls
        assert picker.locator("option").all_text_contents()==["15 days","1 month","3 months","6 months","1 year","3 years","5 years"]
        picker.focus();picker.press("Home");picker.press("Enter")
        expect(picker).to_have_value("15d");expect(picker).to_be_focused()
        for i,(period,_) in enumerate(periods):
            picker.select_option(period)
            expect(first.get_by_test_id("strategy-net-return")).to_have_text("0.00%" if i==0 else f"+{i+1}.25%")
            expect(second.get_by_test_id("strategy-net-return")).to_have_text(f"-{i+1}.25%")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert len(strategy_calls)==initial,"Period selection must not make API calls"
        # Retry and source status are read-only, unavailable never falls back to static real-market numbers.
        refresh=panel.get_by_role("button",name="Refresh results")
        state["board"]["status"]="stale";refresh.click()
        expect(panel.get_by_text("Daily refresh is overdue",exact=False)).to_be_visible()
        expect(first.get_by_text("Prior run")).to_be_visible()
        missing=ready_board()
        missing["periods"][-1]["results"][0].update(status="unavailable",reason="invalid_simulation",netPct=None,drawdownPct=None,fills=None)
        state["board"]=missing
        refresh.click()
        expect(first.get_by_text("No valid simulation result within the model’s limits.")).to_be_visible()
        expect(first.locator("dd[data-sign]")).to_have_count(0)
        expect(second.get_by_test_id("strategy-net-return")).to_have_text("-7.25%")
        # Explicit resource denial cannot retain an earlier number or reset the whole shell.
        state["failure"]=503;refresh.click()
        expect(panel.get_by_text("Showing the last validated synthetic snapshot",exact=False)).to_be_visible()
        expect(second.get_by_text("Prior run")).to_be_visible()
        expect(first.locator("dd[data-sign]")).to_have_count(0)
        expect(second.get_by_test_id("strategy-net-return")).to_have_text("-7.25%")
        state["failure"]=404;panel.get_by_role("button",name="Refresh results").click()
        expect(panel.get_by_text("not available on this deployment",exact=False)).to_be_visible()
        state["failure"]=403;panel.get_by_role("button",name="Retry").click()
        expect(panel.get_by_text("require catalogue read access",exact=False)).to_be_visible()
        expect(page.get_by_role("heading",name="Strategies",exact=True)).to_be_visible(timeout=20000)
        assert panel.get_by_role("button",name="Retry").count()==0
        state["failure"]=None;state["board"]=ready_board()
        page.reload();lab.click()
        expect(first.get_by_test_id("strategy-net-return")).to_have_text("+2.25%")
        # Malformed JSON cannot be treated as recoverable transport failure.
        state["failure"]="invalid_json"
        panel.get_by_role("button",name="Refresh results").click()
        expect(panel.get_by_text("Simulation evidence could not be read",exact=False)).to_be_visible()
        expect(page.locator("dd[data-sign]")).to_have_count(0)
        state["failure"]=None
        panel.get_by_role("button",name="Retry").click()
        expect(first.get_by_test_id("strategy-net-return")).to_have_text("+2.25%")
        # Invalid origin/duplicate/cross-window payload fails closed.
        bad=ready_board();bad["periods"][0]["end"]=bad["periods"][0]["start"]
        state["board"]=bad
        panel.get_by_role("button",name="Refresh results").click()
        expect(panel.get_by_text("Simulation evidence could not be read",exact=False)).to_be_visible()
        expect(page.locator("dd[data-sign]")).to_have_count(0)
        state["board"]=ready_board()
        panel.get_by_role("button",name="Retry").click()
        expect(first.get_by_test_id("strategy-net-return")).to_have_text("+2.25%")
        # New session with no catalogue grant: no endpoint request and no old results.
        state.update(allowed=False,revision="2");prior=len(strategy_calls);page.reload();lab.click()
        expect(panel.get_by_text("require catalogue read access",exact=False)).to_be_visible()
        expect(page.locator("dd[data-sign]")).to_have_count(0)
        assert len(strategy_calls)==prior
        # Same strategy ID in PAPER must NOT inherit TESTNET evidence.
        state.update(allowed=True,mode="PAPER",revision="3");page.reload();lab.click()
        expect(page.get_by_role("heading",name="Strategies",exact=True)).to_be_visible(timeout=20000)
        expect(panel.get_by_text("LAB-USD · Daily UTC")).to_be_visible()
        expect(first.get_by_text("No compatible simulation for this strategy and execution mode yet.")).to_be_visible()
        expect(page.locator("dd[data-sign]")).to_have_count(0)
        expect(first.get_by_role("link",name="Configure Trend Rider")).to_be_visible()
        assert not writes,writes
        assert not errors,errors
        print(f"Compiled Strategies {width}×{height}: seven windows, errors, stale, grant/mode scope, no writes passed")
        page.close()
    browser.close()
