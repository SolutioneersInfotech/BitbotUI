"""Compiled standard public Markets in a newly enrolled PAPER workspace.
No broker credentials, actual data-provider requests or user/financial mutations.
"""
import datetime as dt
import os
import uuid
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect

dist=Path(os.environ["TA_STANDARD_DIST"])
origin="https://terminal.invalid"
tenant,member,wallet=[str(uuid.uuid4()) for _ in range(3)]
def stamp():return dt.datetime.now(dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")
expiry=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
base_grants=["catalog.read","account.read","stream.read","bot.manage","audit.read"]
spec=dict(id="fixture.paper.1",label="Legacy synthetic coin fixture",scenarios=["synthetic"],source="Synthetic PAPER",
    market="crypto",kind="perpetual",eligibleStrategies=["trend"],frames=["5m"],
    capital=dict(min="100",max="10000",currency="USD"),lifecycle=["start","pause","resume","stop"])
board=dict(mode="PAPER",profile="broker-selection-v1",instruments=[spec],strategies=[dict(id="trend",label="Trend Rider")],
    frames=["5m"],blocked=[],items=[],brokers=[dict(provider="synthetic-primary",label="Synthetic",environment="PAPER",
    mode="PAPER",synthetic=True,execution=True,markets=["crypto"],instruments=[spec["id"]],
    accounts=[dict(id=wallet,label="Practice wallet",virtual=True)])])
disconnected=dict(provider="delta-india",environment="india-testnet",mode="TESTNET",state="disconnected",enrolled=False,
    accountHint=None,lastVerifiedAt=None,lastError=None,balances=[],positions=[],orders=[],fills=[],instruments=[],
    pnl=dict(realized=None,unrealized=None,currency=None))
symbols=["XRPUSD","ETHUSD"];prices={"XRPUSD":"0.75","ETHUSD":"2350"}
widths=[int(w) for w in os.environ.get("TA_PAPER_MARKET_WIDTHS","1440,390").split(",")]
expect.set_options(timeout=20000)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    for width in widths:
        height=1080 if width==1920 else 844 if width==390 else 900
        page=browser.new_page(viewport=dict(width=width,height=height))
        page.emulate_media(reduced_motion="reduce")
        page.clock.install()
        errors=[];writes=[];reads=[];searches=[];unexpected=[];state=dict(grants=base_grants[:],rights=False,empty=False,outage=False)
        page.on("pageerror",lambda error:errors.append(str(error)))
        def route(r):
            req=r.request;u=urlsplit(req.url)
            if u.hostname!="terminal.invalid":unexpected.append(u.hostname);return r.abort()
            if not u.path.startswith("/api/v1/"):
                file=dist/u.path.lstrip("/");return r.fulfill(path=file if file.is_file() else dist/"index.html")
            key=u.path[7:];query=parse_qs(u.query)
            if req.method!="GET":
                # A read-only stream ticket may be attempted for the base
                # profile. The fixture provides no socket or execution authority.
                if key=="/ws-tickets" and req.method=="POST":return r.fulfill(status=503,json={})
                writes.append((req.method,key));return r.fulfill(status=403,json={})
            if key=="/session":return r.fulfill(json=dict(tenantId=tenant,userId=member,sessionRevision="1",expiresAt=expiry,
                csrfToken="x"*43,permissions=state["grants"]))
            if key=="/tenants":return r.fulfill(json=dict(items=[dict(tenantId=tenant,displayName="New PAPER fixture",state="active")]))
            if key.startswith("/modes/") and key.endswith("/accounts"):
                mode=key.split("/")[2]
                return r.fulfill(json=dict(items=[dict(scope=dict(tenantId=tenant,accountId=wallet,mode=mode),providerId="fixture",
                    label="Practice wallet",baseCurrency="USD",positionMode="netted",state="ready",version="1",permissions=["account.read"])]))
            if key=="/continuous":return r.fulfill(json=board)
            if key=="/testnet/broker":return r.fulfill(json=disconnected)
            if key=="/testnet/execution":return r.fulfill(json=dict(armed=False))
            if key=="/broker-connections":return r.fulfill(json=dict(items=[]))
            if key=="/market":
                assert "account.read" in state["grants"],"No public market call without account.read"
                if state["outage"]:return r.fulfill(status=503,json={})
                if "symbol" not in query:
                    return r.fulfill(json=dict(source="DELTA_INDIA_TESTNET",quotes=[] if state["empty"] else [
                        dict(symbol=s,price=prices[s],change="1.4",volume="500",at=int(dt.datetime.now().timestamp()*1000)) for s in symbols]))
                symbol=query["symbol"][0];frame=query["frame"][0]
                step={"5m":300,"1h":3600,"15m":900,"1m":60,"30m":1800,"1d":86400}[frame]
                cut=int(dt.datetime.now().timestamp())//step*step
                return r.fulfill(json=dict(source="DELTA_INDIA_TESTNET",symbol=symbol,frame=frame,bars=[] if "before" in query else
                    [dict(time=cut-step*i,open=prices[symbol],high=prices[symbol],low=prices[symbol],close=prices[symbol],volume="1") for i in range(100,0,-1)]))
            if key=="/market/intelligence":
                header=req.headers.get("x-news-display")
                assert "account.read" in state["grants"]
                assert query["provider"]==["delta-india"] and query["environment"]==["india-testnet"] and query["availability"]==["v2"],query
                assert set(query)=={"provider","environment","symbol","frame","availability"},query
                symbol=query["symbol"][0];frame=query["frame"][0]
                if header:searches.append((symbol,header))
                else:reads.append((symbol,frame))
                if not state["rights"] or symbol!="XRPUSD":
                    assert not header,"Denied market rights must not initiate Google Search"
                    return r.fulfill(status=403,json={})
                now=int(dt.datetime.now().timestamp()*1000)
                news=dict(state="available",source="NewsAPI",observedAt=now,analysis=None,overallSentiment="neutral",keyThemes=[],
                    items=[dict(title="XRP fixture headline",source="Fixture publisher",publishedAt=stamp(),summary="Licensed synthetic fixture article.",
                        impact="medium",sentiment="neutral",category="market",theme=None,analyzedBy=None,url="https://publisher.invalid/story",score=50)])
                if header:
                    assert header=="google-search-v2"
                    text="XRP fixture grounded coverage."
                    news=dict(state="available",source="gemini",observedAt=now,analysis=None,overallSentiment=None,keyThemes=[],items=[],
                        grounding=dict(mode="native",text=text,suggestionsHtml='<a href="https://www.google.com/search?q=XRP">Search XRP</a>',
                            citations=[dict(title="Grounded fixture source",publisher="publisher.invalid",url="https://publisher.invalid/grounded",publishedAt=None)],
                            supports=[dict(start=0,end=len(text),indices=[0])]))
                return r.fulfill(json=dict(provider="delta-india",environment="india-testnet",symbol=symbol,frame=frame,revision="1",
                    underlying="XRP",asOf=now,algorithm="TA.std.1",technicalState="fresh",
                    technical=dict(observedAt=now,votes=dict(ema10vs40=1,closeVsEma40=1,momentum20=1,change1=-1,channel20=0),
                        bullish=3,bearish=1,neutral=1,classification="Bullish"),news=news,availability=dict(technical=None,news=None,ai=None)))
            return r.fulfill(status=503,json={})
        page.route("**/*",route)
        def open_markets():
            page.goto(origin+"/markets?symbol=XRPUSD")
            guide=page.get_by_role("dialog",name="Welcome to TradeAstra")
            # Guide is intentionally optional and independent from market access.
            expect(page.locator(".ta-market,.ws-restricted").or_(guide).first).to_be_visible()
            if guide.count():
                guide.get_by_role("checkbox",name="Don't show again").check();guide.get_by_role("button",name="Skip tour").click()
        open_markets()
        expect(page.locator(".atlas-mode")).to_contain_text("PAPER")
        expect(page.get_by_role("heading",name="Markets",exact=True)).to_have_count(1)
        expect(page.locator(".ta-market")).to_have_count(1)
        expect(page.get_by_text("Market screener",exact=True)).to_be_visible()
        expect(page.get_by_text("No broker connection required.",exact=False)).to_be_visible()
        expect(page.get_by_text("PAPER simulations use separate virtual instruments.",exact=False)).to_be_visible()
        expect(page.get_by_text(spec["label"],exact=True)).to_have_count(0)
        expect(page.get_by_text("Market category",exact=True)).to_have_count(0)
        expect(page.get_by_role("heading",name="Technical sentiment",exact=True)).to_be_visible()
        expect(page.get_by_role("heading",name="Market news",exact=True)).to_be_visible()
        expect(page.get_by_text("Approved market intelligence rights are not available",exact=False).first).to_be_visible()
        expect(page.get_by_role("button",name="Search news")).to_have_count(0)
        expect(page.get_by_role("button",name="Market settings")).to_have_count(0)
        assert reads==[("XRPUSD","5m")] and not searches,(reads,searches)
        # Explicit navigation consent cannot initiate search in an unentitled
        # workspace. Nor may the ordinary 60-second query refresh retry a 403.
        if width==390:page.get_by_role("button",name="Open navigation").click()
        page.get_by_role("link",name="Markets",exact=True).click()
        expect(page.get_by_text("Approved market intelligence rights are not available",exact=False).first).to_be_visible()
        denied_reads=len(reads)
        page.clock.fast_forward(61000)
        assert len(reads)==denied_reads and not searches,(reads,searches)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        # The same allowed public data source works when the operator has
        # actually approved rights; no account enrollment or broker switch.
        state["rights"]=True
        page.get_by_role("button",name="Retry intelligence").click()
        expect(page.get_by_text("XRP fixture headline",exact=True)).to_be_visible()
        expect(page.get_by_role("meter",name="Technical sentiment")).to_have_attribute("aria-valuetext","Bullish")
        assert not searches
        page.get_by_role("button",name="Search news").click()
        expect(page.get_by_text("XRP fixture grounded coverage.",exact=False)).to_be_visible()
        assert searches==[("XRPUSD","google-search-v2")],searches
        # A different symbol's entitlement fails independently and clears prior
        # evidence; the public quote remains available.
        page.locator(".ta-screen").get_by_role("button",name="ETHUSD",exact=True).click()
        expect(page.get_by_text("Approved market intelligence rights are not available",exact=False).first).to_be_visible()
        expect(page.get_by_text("XRP fixture grounded coverage.",exact=False)).to_have_count(0)
        expect(page.get_by_role("button",name="Search news")).to_have_count(0)
        assert searches==[("XRPUSD","google-search-v2")]
        # Navigate without reload between the two separate chart preference
        # namespaces. Persist distinct timeframes and indicator parameters,
        # then edit one while ensuring the other is never inherited/overwritten.
        timeframe=page.get_by_label("Timeframe",exact=True)
        legend=page.locator(".ta-legend")
        def set_sma(value):
            page.get_by_role("button",name="Indicators").click()
            sma=page.get_by_role("checkbox",name="SMA",exact=True)
            sma.check()
            page.get_by_label("SMA Period",exact=True).fill(str(value))
            page.locator(".ta-settings .ta-row").filter(has=sma).get_by_role("button",name="Apply").click()
            page.get_by_role("button",name="Close indicators").click()
            expect(legend).to_contain_text("SMA "+str(value))
        def show_analysis():
            page.get_by_role("link",name="Full chart").click()
            expect(page.get_by_role("heading",name="Technical Analysis",exact=True)).to_be_visible()
        def show_markets():
            if width==390:page.get_by_role("button",name="Open navigation").click()
            page.get_by_role("link",name="Markets",exact=True).click()
            expect(page.get_by_role("heading",name="Markets",exact=True)).to_have_count(1)
            expect(page.get_by_text("Market screener",exact=True)).to_be_visible()
            expect(page.get_by_text("Approved market intelligence rights are not available",exact=False).first).to_be_visible()
        timeframe.select_option("15m")
        expect(page.get_by_text("Approved market intelligence rights are not available",exact=False).first).to_be_visible()
        set_sma(31)
        before=len(reads)
        show_analysis()
        expect(timeframe).to_have_value("5m")
        expect(legend).not_to_contain_text("SMA 31")
        expect(page.get_by_role("button",name="Add to watchlist")).to_be_visible()
        expect(page.get_by_text("No broker connection required.",exact=False)).to_be_visible()
        timeframe.select_option("1h")
        set_sma(47)
        assert len(reads)==before,"Technical chart must not start extra intelligence calls"
        show_markets()
        expect(timeframe).to_have_value("15m")
        expect(legend).to_contain_text("SMA 31")
        expect(legend).not_to_contain_text("SMA 47")
        set_sma(32)
        before=len(reads)
        show_analysis()
        expect(timeframe).to_have_value("1h")
        expect(legend).to_contain_text("SMA 47")
        expect(legend).not_to_contain_text("SMA 32")
        assert len(reads)==before,"Technical chart must not start extra intelligence calls"
        show_markets()
        expect(timeframe).to_have_value("15m")
        expect(legend).to_contain_text("SMA 32")
        assert searches==[("XRPUSD","google-search-v2")],searches
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        # account.read alone is sufficient for the public chart; no bot grants.
        state["grants"]=["catalog.read","account.read"];state["rights"]=False
        open_markets()
        expect(page.get_by_text("Market screener",exact=True)).to_be_visible()
        expect(page.get_by_text("Approved market intelligence rights are not available",exact=False).first).to_be_visible()
        assert len(searches)==1
        # Explicit missing public data state (not synthetic fallback).
        state["empty"]=True;open_markets()
        expect(page.get_by_text("No public TESTNET quotes returned in this snapshot.",exact=True)).to_be_visible()
        expect(page.get_by_text(spec["label"],exact=True)).to_have_count(0)
        state["empty"]=False;state["outage"]=True;open_markets()
        expect(page.get_by_text("Public TESTNET quote unavailable.",exact=True)).to_be_visible()
        state["outage"]=False;state["grants"]=["catalog.read"];before=len(reads);open_markets()
        expect(page.get_by_text("Public chart access requires account read permission.",exact=False)).to_be_visible()
        expect(page.get_by_text("Market screener",exact=True)).to_have_count(0)
        assert len(reads)==before and len(searches)==1
        assert not errors and not writes and not unexpected,(errors,writes,unexpected)
        print("PASS",width,"PAPER public Markets single surface, exact Delta source, rights denial/no paid search, authorized news/sentiment and scope, full chart, account.read-only/empty/error/denied")
        page.close()
    browser.close()
