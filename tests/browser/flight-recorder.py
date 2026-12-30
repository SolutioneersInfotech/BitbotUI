"""Compiled route: ledger geometry, scoped evidence and keyboard filters, no broker writes."""
import datetime as dt
import os
import uuid
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

dist=Path(os.environ["TA_STANDARD_DIST"])
origin="https://terminal.invalid"
tenant,user,account,bot=[str(uuid.uuid4()) for _ in range(4)]
def stamp():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")
expiry=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
instrument=dict(id="84",symbol="BTCUSD",kind="perpetual_futures",tick="0.01",lot="0.001",settlementCurrency="USD",markPrice="94670",maxLeverage="10")
strategy=dict(id="TA-001.futures@1",label="Trend Rider")
fill=dict(id="f1",productId="84",symbol="BTCUSD",side="buy",size="1",price="94001",fee="0.012",createdAt=stamp())
report=dict(id=bot,revision="4",symbol="BTCUSD",instrumentId="84",state="stopped",strategyId=strategy["id"],frame="5m",
            positionSize="1",maxPositionSize="2",maxDailyLoss="50",stopLossPct="1",takeProfitPct="2",leverage="1",
            lastSignal=None,lastError=None,activity=[dict(at=stamp(),event="fixture_event_"+str(i),detail="Evidence "+str(i)) for i in range(63)],
            orders=[],fills=[fill],pnl=dict(realized=None,unrealized=None))
data={
 "/session":dict(userId=user,tenantId=tenant,sessionRevision="1",csrfToken="x"*43,expiresAt=expiry,permissions=["account.read","bot.manage","audit.read"]),
 "/tenants":dict(items=[dict(tenantId=tenant,displayName="Ledger fixture",state="active")]),
 "/market":dict(source="DELTA_INDIA_TESTNET",quotes=[dict(symbol="BTCUSD",price="94670",change="0",volume=None,at=int(dt.datetime.now().timestamp()*1000))]),
 "/testnet/bots":dict(mode="TESTNET",brokerState="connected",strategies=[strategy],frames=["5m"],instruments=[instrument],items=[report]),
 "/testnet/bots/lifecycle":dict(mode="TESTNET",items=[dict(id=bot,revision="4",symbol="BTCUSD",instrumentId="84",generation="1",lifecycle="stopped",
  quarantined=False,archivedAt=None,disposition=None,confirmedLots="0",reason="flat",actions=["archive"],snapshotFresh=True,verifiedAt=stamp())]),
 "/testnet/broker":dict(provider="delta-india",environment="india-testnet",mode="TESTNET",state="connected",enrolled=True,accountHint="Fixture",
  lastVerifiedAt=stamp(),lastError=None,balances=[],orders=[],positions=[],fills=[fill],instruments=[instrument],pnl=dict(realized=None,unrealized=None,currency="USD")),
}
for mode in ["PAPER","BACKTEST"]:
    data[f"/modes/{mode}/accounts"]=dict(items=[dict(scope=dict(tenantId=tenant,accountId=account,mode=mode),providerId="fixture",label="Isolated fixture",
        baseCurrency="USD",positionMode="netted",state="ready",version="1",permissions=["account.read"])])
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    for width,height in [(1920,1080),(1440,900),(1280,800),(390,844)]:
        page=browser.new_page(viewport={"width":width,"height":height},service_workers="block")
        held={}; writes=[]; errors=[]; broker_state={"holdBoard":False,"stale":False,"failure":False}
        page.on("pageerror",lambda e:errors.append(str(e)))
        def route(r):
            u=urlsplit(r.request.url)
            if u.hostname!="terminal.invalid":return r.abort()
            if r.request.method!="GET":writes.append(r.request.method);return r.abort()
            if not u.path.startswith("/api/v1/"):
                path=dist/u.path.lstrip("/");return r.fulfill(path=path if path.is_file() else dist/"index.html")
            key=u.path[7:]
            if key=="/testnet/broker":
                if broker_state["failure"]:return r.fulfill(status=503,json={})
                return r.fulfill(json={**data[key],"lastVerifiedAt":"2000-01-01T00:00:00Z" if broker_state["stale"] else stamp()})
            if key=="/testnet/bots" and broker_state["holdBoard"] and key not in held:held[key]=r;return
            if key not in data:return r.fulfill(status=503,json={})
            return r.fulfill(json=data[key])
        page.route("**/*",route)
        if width==1920:
            broker_state["holdBoard"]=True
            page.goto(origin+"/flight-recorder?mode=testnet")
        else:
            page.goto(origin+"/markets?mode=testnet")
            expect(page.get_by_text("Market screener",exact=True)).to_be_visible(timeout=15000)
            broker_state["holdBoard"]=True
            if width<=620:page.get_by_role("button",name="Open navigation").click()
            page.get_by_role("link",name="Flight Recorder",exact=True).click()
        ledger=page.locator(".flight-ledger");table=ledger.get_by_role("region",name="Activity evidence")
        footer=ledger.locator(".flight-ledger-footer")
        expect(page.get_by_role("heading",name="Flight Recorder",exact=True)).to_be_visible(timeout=15000)
        expect(ledger.get_by_role("heading",name="Event ledger",exact=True)).to_be_visible()
        header=page.locator(".futures-heading")
        expect(header.get_by_role("heading",name="Flight Recorder")).to_be_visible()
        expect(header).to_contain_text("Delta Exchange India · TESTNET")
        expect(header.get_by_role("button",name="Refresh broker")).to_be_visible()
        expect(header.get_by_role("link",name="Broker settings")).to_have_attribute("href","/integrations")
        expect(page.get_by_text("API armed",exact=True)).to_have_count(0)
        expect(page.get_by_text("API disarmed",exact=True)).to_have_count(0)
        expect(footer).to_contain_text("Showing available journal evidence only")
        page.wait_for_function("document.querySelector('.flight-ledger .futures-table-scroll')?.clientHeight>0")
        before=table.bounding_box()
        assert before and before["height"]>=190,(width,before)
        assert "/testnet/bots" in held
        broker_state["holdBoard"]=False;held.pop("/testnet/bots").fulfill(json=data["/testnet/bots"])
        expect(footer).to_contain_text("Last verified")
        expect(footer.locator(".flight-ledger-verification time")).to_have_count(1)
        expect(footer.locator(".flight-ledger-verification time")).to_contain_text("UTC")
        expect(footer).to_contain_text("Verified account and journal evidence.")
        after=table.bounding_box()
        assert abs(before["y"]-after["y"])<=1,(width,before,after)
        if width>620:
            assert ledger.bounding_box()["y"]+ledger.bounding_box()["height"]<=height+1,(width,ledger.bounding_box())
            assert after["height"]>=height*0.44,(width,after)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        if os.environ.get("TA_LEDGER_SCREENSHOTS"):
            page.screenshot(path=Path(os.environ["TA_LEDGER_SCREENSHOTS"])/f"ledger-{width}.png",animations="disabled")
        expect(ledger.get_by_role("button",name="Load more events")).to_have_count(0)
        expect(footer).not_to_contain_text("REST fallback")
        # Automatically fill tall viewports until keyboard scrolling is possible.
        if width==1920:
            page.set_viewport_size({"width":1920,"height":2000})
            expect(table.locator("tbody tr")).to_have_count(50)
            assert table.evaluate("el=>el.scrollHeight>el.clientHeight")
            page.set_viewport_size({"width":width,"height":height})
            ledger.get_by_role("searchbox",name="Search events").fill("fixture event")
            ledger.get_by_role("button",name="Clear").click()
        # Windowed rows: table scrolls without losing its sticky header and can be focused by keyboard.
        expect(table.locator("tbody tr")).to_have_count(25)
        table.focus();expect(table).to_be_focused()
        table.evaluate("el=>el.scrollTop=el.scrollHeight")
        expect(table.locator("tbody tr")).to_have_count(50)
        header=table.get_by_role("columnheader",name="Time · UTC")
        assert abs(header.bounding_box()["y"]-table.bounding_box()["y"])<=3,(width,header.bounding_box(),table.bounding_box())
        ledger.get_by_role("combobox",name="Event category").select_option("Fill")
        expect(table.locator("tbody tr")).to_have_count(1)
        item=table.get_by_role("button",name="buy 1 @",exact=False)
        if width==390:
            # Simulate the missing document capture callback that could leave a
            # newly opened modal stuck even with keyboard focus inside it.
            page.evaluate("""() => {
                const add=document.addEventListener.bind(document);
                document.addEventListener=(type,listener,options)=>{
                    if(type==="keydown"&&(options===true||options?.capture))return;
                    add(type,listener,options);
                };
            }""")
        item.focus();page.keyboard.press("Enter")
        dialog=page.get_by_role("dialog",name="Fill · BTCUSD")
        expect(dialog).to_contain_text("0.012")
        expect(dialog.get_by_role("button",name="Close")).to_be_focused()
        page.keyboard.press("Escape");expect(dialog).to_have_count(0);expect(item).to_be_focused()
        ledger.get_by_role("searchbox",name="Search events").fill("no such item")
        expect(table).to_contain_text("No matching observations in this window.")
        ledger.get_by_role("button",name="Clear").click()
        expect(table.locator("tbody tr")).to_have_count(25)
        # Refresh is a real broker action, deliberately not clicked; stale/error states are driven by mocked reads.
        broker_state["stale"]=True
        expect(footer).to_contain_text("Stale",timeout=12000)
        expect(footer).to_contain_text("Showing journal evidence only")
        assert abs(before["y"]-table.bounding_box()["y"])<=1
        broker_state["failure"]=True
        expect(footer).to_contain_text("Broker read failed",timeout=12000)
        expect(table.get_by_role("columnheader",name="Time · UTC")).to_be_visible()
        assert abs(before["y"]-table.bounding_box()["y"])<=1
        broker_state.update(stale=False,failure=False)
        expect(footer.locator(".flight-ledger-verification")).to_contain_text("Verified · Last verified",timeout=12000)
        expect(footer).to_contain_text("Verified account and journal evidence.")
        assert not writes and not errors,(writes,errors)
        print("PASS Flight Recorder viewport, stable ledger, sticky table, keyboard/filter, stale and error",width,height)
        page.close()
    browser.close()
