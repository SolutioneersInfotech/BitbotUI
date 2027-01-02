"""Compiled shared read-only licensed TradeAstra board: mocked contract evidence, never real data/provider calls."""
import datetime as dt
import os,uuid
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect

dist=Path(os.environ["TA_STANDARD_DIST"]);origin="https://terminal.invalid"
tenant,member,account=[str(uuid.uuid4()) for _ in range(3)]
fixture_now=dt.datetime.now(dt.timezone.utc).replace(hour=12,minute=30,second=0,microsecond=0)
# Keep the synthetic response clock and browser wall clock coherent, away from
# hour/day expiry boundaries; independent monotonic TTL tests still use real timers.
expiry=(fixture_now+dt.timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
variants=["TA-001.futures@1","TA-002.futures@1","TA-003.futures@1","TA-004.futures@1"]
widths=[int(x) for x in os.environ.get("TA_INTELLIGENCE_PICK_WIDTHS","1920,1440,1280,390").split(",")]
expect.set_options(timeout=20000)

def board(mode):
    step=86400000;ms=int(fixture_now.timestamp()*1000)
    cut=(ms//step)*step-(step if mode=="expired" else 0)
    conf=dict(kind="prospective_net_directional_frequency",samples=30,successes=20,missing=2,ratePct=67,confidencePct=48,intervalPct=[48,81],reason=None)
    def pick(symbol,direction,identifier):
        return dict(id=identifier*64,model="tradeastra-consensus.1",provider="delta-india",environment="india-testnet",instrumentKey=("b" if identifier=="a" else "e")*64,
          productRevision="c"*64,symbol=symbol,quoteCurrency="USD",timeframe="1d",cut=cut,publishedAt=cut+2500,expiresAt=cut+step,direction=direction,
          votes=[dict(strategy=v,direction=direction if i<2 else "NONE",reason="entry") for i,v in enumerate(variants)],
          entryRange=dict(low="99.000000000000000001",high="101.000000000000000001"),stop="95" if direction=="BUY" else "105",
          targets=["105","110","115"] if direction=="BUY" else ["95","90","85"],costPerUnit="0.000000000000000001",confidence=conf.copy() if direction=="BUY" else
            dict(kind=conf["kind"],samples=29,successes=20,missing=0,ratePct=None,confidencePct=None,intervalPct=None,reason="insufficient_prospective_samples"),
          leverageSuggestion=None,leverageReason="venue_margin_and_liquidation_model_required",llmValidation="disabled",hypothetical=True,executionAuthority="NONE")
    b=dict(source="tradeastra",status="ready",reason=None,sourceCount=2,healthyCount=2,asOf=cut,items=[pick("BTCUSD","BUY","a"),pick("ETHUSD","SELL","d")])
    if mode in ("unavailable","disabled","capacity"):
        b.update(status="unavailable",reason={"unavailable":"licensed_source_required","disabled":"scanner_disabled","capacity":"capacity_configuration_invalid"}[mode],
                 sourceCount=1 if mode=="disabled" else 0,healthyCount=0,asOf=None,items=[])
    if mode=="warming":b.update(status="warming",reason="source_warming",healthyCount=0,asOf=None,items=[])
    if mode=="degraded":b.update(status="degraded",reason="source_degraded",healthyCount=1,items=b["items"][:1])
    if mode=="empty":b.update(items=[])
    if mode=="malformed":b["items"][0]["confidence"]["confidencePct"]=99
    return b

def spot_board(mode):
    ms=int(fixture_now.timestamp()*1000)
    cut=ms//3600000*3600000
    b=dict(source="tradeastra-spot",status="ready",reason=None,sourceCount=1,
      instrument=dict(chainId=8453,pool="0xd0b53d9277642d899df5c87a3966a349a798f224",identity="917ffcbec0424fe891c81c0430dbf13d0b264bf6ce506256f205ebe6453102f0",base="WETH",quote="USDC",basis="finalized_pool_swap_average",timeframe="1h",evidence="finalized-hour-range-sampled-hashes"),
      coverage=dict(completeHours=192,missingHours=0,unscannedHours=0,qualifiedHours=192,requiredHours=192,lastSealedCut=cut,lastIngestionAt=ms),
      observation=dict(model="tradeastra-spot-consensus.1",cut=cut,asOf=ms,market="on-chain-spot",base="WETH",quote="USDC",direction="bullish",
        votes=dict(trend=1,momentum=1,channel=0),referencePrice="1638.123456789012345678",confidencePct=None,confidenceReason="prospective_calibration_required",
        takeProfit=None,stopLoss=None,levelsReason="reviewed_spot_cost_and_liquidity_model_required",leverageSuggestion=None,executionAuthority="NONE",hypothetical=True),
      historyAvailable=False,validUntil=cut+3600000)
    if mode in ("disabled","unconfigured"):
        b.update(status=mode,reason="feature_disabled" if mode=="disabled" else "source_unconfigured",sourceCount=0,instrument=None,observation=None,validUntil=None,
            coverage=dict(completeHours=0,missingHours=0,unscannedHours=192,qualifiedHours=None,requiredHours=192,lastSealedCut=None,lastIngestionAt=None))
    elif mode in ("warming","all_events_warming"):
        b.update(status="warming",reason="waiting_for_complete_hours",observation=None,validUntil=None)
        b["coverage"].update(completeHours=42,missingHours=3,unscannedHours=147,qualifiedHours=None)
        if mode=="all_events_warming":b["instrument"]["evidence"]="finalized-hour-range-all-events"
    elif mode=="all_events_ready":b["instrument"]["evidence"]="finalized-hour-range-all-events"
    elif mode=="neutral":
        b.update(status="healthy-empty");b["observation"].update(direction="neutral",votes=dict(trend=1,momentum=-1,channel=0))
    elif mode=="degraded":
        b.update(status="degraded",reason="minimum_chunk_budget_insufficient",observation=None,validUntil=None)
    elif mode=="capacity":
        b.update(status="degraded",reason="source_capacity_insufficient",observation=None,validUntil=None)
        b["instrument"]["evidence"]="finalized-per-swap-block-headers"
    elif mode=="expired":
        b["observation"]["asOf"]=cut;b["validUntil"]=cut+1
    elif mode=="malformed":b["observation"]["confidencePct"]=90
    return b

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    for width in widths:
        page=browser.new_page(viewport=dict(width=width,height=1080 if width==1920 else 844 if width==390 else 900),service_workers="block")
        page.clock.set_fixed_time(fixture_now)
        calls=[];external=[];mutations=[];errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        state=dict(grants=[],mode="unavailable",spot="unconfigured",sessionExpired=False)
        def route(r):
            req=r.request;u=urlsplit(req.url);q=parse_qs(u.query)
            if u.hostname!="terminal.invalid":external.append(u.hostname);return r.abort()
            if not u.path.startswith("/api/v1/"):
                p=dist/u.path.lstrip("/");return r.fulfill(path=p if p.is_file() else dist/"index.html")
            key=u.path[7:]
            if req.method!="GET":mutations.append((req.method,key));return r.fulfill(status=403,json={})
            if key.startswith("/expert-picks"):calls.append((key,q))
            if key=="/session":return r.fulfill(status=401,json={}) if state["sessionExpired"] else r.fulfill(json=dict(userId=member,tenantId=tenant,sessionRevision="1",csrfToken="x"*43,expiresAt=expiry,permissions=state["grants"]))
            if key=="/tenants":return r.fulfill(json=dict(items=[dict(tenantId=tenant,displayName="Read-only research fixture",state="active")]))
            if key.startswith("/modes/") and key.endswith("/accounts"):
                return r.fulfill(json=dict(items=[]))
            if key=="/broker-connections":return r.fulfill(json=dict(items=[]))
            if key=="/expert-picks/intelligence":
                assert q=={} and req.headers.get("x-csrf-token")=="x"*43 and "authorization" not in req.headers
                if state["mode"] in ("403","404","503","401"):return r.fulfill(status=int(state["mode"]),json={})
                return r.fulfill(json=board("ready" if state["mode"]=="no_clock" else state["mode"]),headers={"Date":"invalid" if state["mode"]=="no_clock" else fixture_now.strftime("%a, %d %b %Y %H:%M:%S GMT")})
            if key=="/expert-picks/intelligence/spot":
                assert q=={} and req.headers.get("x-csrf-token")=="x"*43 and "authorization" not in req.headers
                if state["spot"] in ("403","404","503","401"):return r.fulfill(status=int(state["spot"]),json={})
                if state["spot"]=="busy":return r.fulfill(status=503,json={"code":"spot_research_busy","retryable":True},headers={"Retry-After":"1"})
                return r.fulfill(json=spot_board(state["spot"]),headers={"Date":"invalid" if state["spot"]=="no_clock" else fixture_now.strftime("%a, %d %b %Y %H:%M:%S GMT"),"Cache-Control":"private, no-store"})
            if key=="/expert-picks/intelligence/history":
                assert q=={"period":["7d"],"page":["0"]} and req.headers.get("x-csrf-token")=="x"*43
                now=fixture_now;ms=int(now.timestamp()*1000);day=86400000
                return r.fulfill(json=dict(source="tradeastra",status="unavailable",reason="licensed_source_required",period="7d",page=0,asOf=ms,windowStart=(ms//day-6)*day,windowEnd=ms+1,nextPage=None,scopeToken=None,sourceCount=0,series=[]),headers={"Date":now.strftime("%a, %d %b %Y %H:%M:%S GMT")})
            if key in ("/expert-picks/lab","/expert-picks/discovery"):raise AssertionError("Retired synthetic source called: "+key)
            if key=="/expert-picks/market-data":
                assert "picks.read" in state["grants"] and q.get("view")==["history"],q
                return r.fulfill(json=dict(available=False,asOf=int(fixture_now.timestamp()*1000),scans=[],items=[],nextCursor=None,chart=None))
            if key=="/expert-picks/settings":
                assert "picks.read" in state["grants"]
                return r.fulfill(json=dict(featureEnabled=True,reason="no_approved_rights",scans=[]))
            if key=="/expert-picks":
                assert "picks.read" in state["grants"]
                return r.fulfill(json=dict(items=[],count=0,notifications=[],subscribed=False,nextCursor=None,origin="SIMULATED",capabilities=dict(preview=False,externalDelivery=False)))
            return r.fulfill(status=503,json={})
        page.route("**/*",route);page.emulate_media(reduced_motion="reduce")
        def start(path="/expert-picks"):
            page.goto(origin+path)
            tour=page.get_by_role("dialog",name="Welcome to TradeAstra")
            expect(page.get_by_role("heading",name="Expert Picks",exact=True).or_(tour).first).to_be_visible()
            if tour.count():tour.get_by_role("checkbox",name="Don't show again").check();tour.get_by_role("button",name="Skip tour").click()
            nav=page.get_by_role("navigation",name="Expert Picks source")
            expect(nav.get_by_role("link")).to_have_count(1)
            expect(nav.get_by_role("link",name="TradeAstra Picks",exact=True)).to_have_attribute("aria-current","page")
        # Both active guest and baseline primary can read the shared licensed
        # store without picks.read, broker connections or a PAPER account.
        for grants in ([],["catalog.read","account.read"]):
            state["grants"]=grants
            for path in ("/expert-picks","/expert-picks?view=lab","/expert-picks?view=discovery"):
                start(path)
                expect(page.get_by_text("No licensed market-data source is configured",exact=False)).to_be_visible()
                expect(page.locator(".intelligence-pick")).to_have_count(0)
                expect(page.get_by_role("link",name="Workspace scanner",exact=True)).to_have_count(0)
            assert calls and all(k in ("/expert-picks/intelligence","/expert-picks/intelligence/spot") for k,q in calls),calls
        refresh=page.get_by_role("button",name="Refresh TradeAstra Picks")
        def update(mode,text):
            state["mode"]=mode;refresh.click();expect(page.get_by_text(text,exact=False).first).to_be_visible()
        update("disabled","shared TradeAstra scanner is disabled");expect(page.locator(".intelligence-pick")).to_have_count(0)
        update("capacity","Scanner capacity configuration is invalid");expect(page.locator(".intelligence-pick")).to_have_count(0)
        update("warming","Waiting for the first qualified finalized scan");expect(page.locator(".intelligence-pick")).to_have_count(0)
        update("empty","The healthy scanners found no qualifying current opportunities");expect(page.locator(".intelligence-pick")).to_have_count(0)
        update("degraded","Some sources are unavailable or stale");expect(page.locator(".intelligence-pick")).to_have_count(1)
        update("ready","2 of 2 current qualified hypothetical plans");expect(page.locator(".intelligence-pick")).to_have_count(2)
        expect(page.get_by_text("Evidence confidence 48%",exact=True)).to_be_visible()
        expect(page.get_by_text("Observed net directional success:",exact=False)).to_be_visible()
        expect(page.get_by_text("95% Wilson interval: 48%–81%.",exact=False)).to_be_visible()
        expect(page.get_by_text("Evidence confidence Unavailable",exact=True)).to_be_visible()
        expect(page.get_by_text("At least 30 prospective observed outcomes are required.",exact=False)).to_be_visible()
        expect(page.get_by_text("Leverage:",exact=True).first).to_be_visible()
        expect(page.get_by_text("LLM validation:",exact=True).first).to_be_visible()
        expect(page.get_by_text("No external model validation claimed.",exact=False).first).to_be_visible()
        expect(page.get_by_text("Delta India TESTNET market data",exact=False).first).to_be_visible()
        expect(page.get_by_text("99.000000000000000001 – 101.000000000000000001",exact=True).first).to_be_visible()
        expect(page.get_by_role("link",name="View chart",exact=False)).to_have_count(0)
        expect(page.get_by_role("button",name="Set Alert")).to_have_count(0)
        expect(page.get_by_role("button",name="PAPER preview")).to_have_count(0)
        page.locator(".intelligence-pick").first.get_by_text("Strategy evidence and source",exact=True).click()
        expect(page.get_by_text("Trend Rider · BUY",exact=True)).to_be_visible()
        page.get_by_role("searchbox",name="Instrument").fill("BTC")
        expect(page.locator(".intelligence-pick")).to_have_count(1)
        page.get_by_role("combobox",name="Direction").select_option("SELL")
        expect(page.get_by_text("No plans match these filters.")).to_be_visible()
        page.get_by_role("button",name="Reset filters").click();expect(page.locator(".intelligence-pick")).to_have_count(2)
        history=page.get_by_role("button",name="History",exact=True);history.hover()
        expect(page.get_by_role("tooltip")).to_have_text("Show historical outcomes")
        before=len(calls);history.focus();page.keyboard.press("Enter")
        expect(page.get_by_text("No licensed market-data source is configured for shared historical observations.",exact=False)).to_be_visible()
        expect(page.locator(".intelligence-pick")).to_have_count(0);expect(refresh).to_be_enabled()
        assert calls[before:]==[("/expert-picks/intelligence/history",{"period":["7d"],"page":["0"]})],calls[before:]
        current=page.get_by_role("button",name="Current picks");expect(current).to_be_focused()
        expect(current.locator("xpath=following-sibling::button[1]")).to_have_attribute("aria-label","Refresh TradeAstra Picks")
        page.keyboard.press("Enter");expect(page.locator(".intelligence-pick")).to_have_count(2)
        update("expired","Previously received plans have expired");expect(page.locator(".intelligence-pick")).to_have_count(0)
        update("ready","2 of 2 current qualified hypothetical plans")
        update("no_clock","The server read clock could not be verified");expect(page.locator(".intelligence-pick")).to_have_count(0)
        update("ready","2 of 2 current qualified hypothetical plans")
        update("malformed","could not verify the current market evidence");expect(page.locator(".intelligence-pick")).to_have_count(0)
        update("403","Current workspace membership could not be verified");expect(page.locator(".intelligence-pick")).to_have_count(0)
        update("503","could not verify the current market evidence");expect(page.locator(".intelligence-pick")).to_have_count(0)
        update("404","shared TradeAstra scanner is not yet available");expect(page.locator(".intelligence-pick")).to_have_count(0)
        update("ready","2 of 2 current qualified hypothetical plans")
        before=len(calls)
        page.evaluate("""() => { window.__fixturePerfNow = performance.now.bind(performance); Object.defineProperty(performance,'now',{configurable:true,value:()=>window.__fixturePerfNow()+61000}); }""")
        expect(page.get_by_text("The last authorized read is older than 60 seconds.",exact=False)).to_be_visible()
        expect(page.locator(".intelligence-pick")).to_have_count(0)
        assert len(calls)==before,"Freshness expiry must not request a provider or automatically fetch"
        page.evaluate("() => { Object.defineProperty(performance,'now',{configurable:true,value:window.__fixturePerfNow}); delete window.__fixturePerfNow; }")
        update("ready","2 of 2 current qualified hypothetical plans")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        # Independent spot source has separate data and failure states;
        # a read-only active guest does not need a broker, grants or account.
        spot=page.get_by_role("region",name="Independent on-chain spot")
        def update_spot(mode,text):
            state["spot"]=mode;refresh.click();expect(spot.get_by_text(text,exact=False).first).to_be_visible()
        update_spot("disabled","independent spot scanner is not enabled")
        update_spot("warming","42 / 192")
        expect(spot.get_by_text("Not assessed",exact=True)).to_be_visible()
        expect(spot.get_by_text("147",exact=True)).to_be_visible()
        expect(spot.locator("progress")).to_have_attribute("value","42")
        update_spot("ready","1638.123456789012345678")
        expect(spot.get_by_text("Finalized hour ranges with sampled canonical block hashes.",exact=False)).to_be_visible()
        expect(spot.get_by_text("no per-swap timestamps.",exact=False)).to_be_visible()
        expect(spot.get_by_text("No-trade hours",exact=True)).to_be_visible()
        update_spot("all_events_warming","42 / 192")
        expect(spot.get_by_text("No traded-price hours",exact=True)).to_be_visible()
        expect(spot.get_by_text("including non-price events",exact=False)).to_be_visible()
        expect(spot.locator(".spot-observation")).to_have_count(0)
        expect(spot.get_by_text("Finalized per-swap block-header checks.",exact=False)).to_have_count(0)
        update_spot("all_events_ready","1638.123456789012345678")
        expect(spot.get_by_text("only priced trades contribute to the reference price",exact=False)).to_be_visible()
        expect(spot.get_by_text("Individual logs are not independently verified; no per-swap timestamps.",exact=False)).to_be_visible()
        expect(spot.get_by_text("Finalized per-swap block-header checks.",exact=False)).to_have_count(0)
        expect(spot.get_by_text("USDC per WETH")).to_be_visible()
        expect(spot.get_by_text("Confidence requires prospective calibration",exact=False)).to_be_visible()
        expect(spot.get_by_text("Take profit, stop loss and leverage are not available",exact=False)).to_be_visible()
        expect(spot.get_by_text("BUY",exact=True)).to_have_count(0)
        expect(spot.get_by_text("90%",exact=False)).to_have_count(0)
        expect(page.locator(".intelligence-pick")).to_have_count(2)
        update_spot("neutral","No qualified directional signal")
        update_spot("capacity","cannot sustainably scan")
        expect(spot.get_by_text("Finalized per-swap block-header checks.",exact=False)).to_be_visible()
        expect(spot.locator(".spot-observation")).to_have_count(0)
        update_spot("degraded","smallest scan")
        expect(spot.locator(".spot-observation")).to_have_count(0)
        for mode,label in (("malformed","could not be verified"),("no_clock","server read clock"),("expired","expired"),("403","workspace membership"),("404","not yet available"),("busy","service is busy")):
            update_spot(mode,label);expect(spot.locator(".spot-observation")).to_have_count(0)
            expect(page.locator(".intelligence-pick")).to_have_count(2)
        update_spot("ready","1638.123456789012345678")
        before=len(calls)
        page.evaluate("""() => { window.__spotPerfNow = performance.now.bind(performance); Object.defineProperty(performance,'now',{configurable:true,value:()=>window.__spotPerfNow()+61000}); document.dispatchEvent(new Event('visibilitychange')); }""")
        expect(spot.get_by_text("authorized spot read or observation expired",exact=False)).to_be_visible()
        expect(spot.locator(".spot-observation")).to_have_count(0)
        assert len(calls)==before,"Spot freshness must not trigger an API/provider read"
        page.evaluate("() => { Object.defineProperty(performance,'now',{configurable:true,value:window.__spotPerfNow}); delete window.__spotPerfNow; }")
        update_spot("ready","1638.123456789012345678")
        before=len(calls)
        page.get_by_role("button",name="History",exact=True).click()
        expect(page.get_by_text("Independent on-chain spot outcome history is not available yet.",exact=False)).to_be_visible()
        expect(spot).to_have_count(0)
        assert all(k=="/expert-picks/intelligence/history" for k,q in calls[before:]),calls[before:]
        page.get_by_role("button",name="Current picks").click()
        expect(spot.get_by_text("1638.123456789012345678",exact=False)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        state["spot"]="unconfigured"
        # Separately authorized history link only when granted; never fetched
        # automatically from shared current/history views.
        state["grants"]=["account.read","catalog.read","picks.read"];start()
        expect(page.locator(".intelligence-pick")).to_have_count(2)
        page.get_by_role("button",name="History",exact=True).click()
        page.get_by_role("link",name="View separately authorized workspace scanner history").click()
        expect(page.get_by_role("heading",name="Workspace scanner",exact=True)).to_be_visible()
        expect(page.get_by_text("No approved market data rights",exact=False)).to_be_visible()
        assert any(k=="/expert-picks/market-data" and q.get("view")==["history"] for k,q in calls),calls
        page.get_by_role("link",name="TradeAstra Picks",exact=True).click()
        expect(page.locator(".intelligence-pick")).to_have_count(2)
        state.update(mode="401",sessionExpired=True)
        refresh.click();expect(page.locator(".intelligence-pick")).to_have_count(0)
        expect(page.get_by_role("heading",name="Expert Picks",exact=True)).to_have_count(0)
        assert not mutations and not external and not errors,(mutations,external,errors)
        assert not any(k in ("/expert-picks/lab","/expert-picks/discovery") for k,q in calls)
        print("PASS",width,"shared active membership, licensed status, exact USD and Wilson evidence, history limitation, separate authorized history, expiry/invalid/denial/401, no real writes")
        page.close()
    browser.close()
