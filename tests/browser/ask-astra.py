"""Compiled standard client. Only synthetic routes and read-only assistant queries."""
import os, uuid
from email.utils import format_datetime
from pathlib import Path
from datetime import datetime,timedelta,timezone
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

dist=Path(os.environ["TA_STANDARD_DIST"])
origin="https://terminal.invalid"
tenant,user,account=[str(uuid.uuid4()) for _ in range(3)]
expiry=(datetime.now(timezone.utc)+timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
seen=[]
def route(r):
    u=urlsplit(r.request.url)
    if u.hostname!="terminal.invalid":return r.abort()
    if r.request.method!="GET":
        assert r.request.method=="POST" and u.path=="/api/v1/copilot/ask"
        assert r.request.headers["x-csrf-token"]=="x"*43
        body=r.request.post_data_json
        seen.append(body)
        assert body["mode"]=="testnet" and "accountId" not in body and not body["useAI"]
        if body["question"] in ("Analyse BTCUSD on 5m","What about ETHUSD?","Analyse expired BTCUSD","Analyse missing clock BTCUSD","Analyse malformed clock BTCUSD"):
            assert body["research"]
            symbol="BTCUSD"
            if body["question"].startswith("What"):
                assert body["previous"]=="technical" and body["frames"]==["5m"] and body["symbol"]=="BTCUSD"
                symbol="ETHUSD"
            now=datetime.now(timezone.utc)
            headers={} if "missing clock" in body["question"] else {"date":"invalid" if "malformed clock" in body["question"] else format_datetime(now,usegmt=True)}
            cutoff=int(now.timestamp()*1000)+(-1000 if "expired" in body["question"] else 4500)
            return r.fulfill(headers=headers,json=dict(payload,topic="technical",subject=symbol,frames=["5m"],observedAt=None,
                validUntil=cutoff,destination="none",rows=[dict(label=symbol+" · 5m",value="3 bullish, 2 neutral, 0 bearish")]))
        if body["question"]=="check permissions":return r.fulfill(status=403,json={})
        if body["question"]=="scope change":return r.fulfill(json=dict(payload,mode="paper",source="paper"))
        return r.fulfill(json=payload)
    if not u.path.startswith("/api/v1/"):
        path=dist/u.path.lstrip("/")
        return r.fulfill(path=path if path.is_file() else dist/"index.html")
    key=u.path[len("/api/v1"):]
    if key=="/session":
        return r.fulfill(json={"tenantId":tenant,"userId":user,"sessionRevision":"1","expiresAt":expiry,
            "csrfToken":"x"*43,"permissions":["catalog.read","account.read","bot.manage","audit.read"]})
    if key=="/tenants":return r.fulfill(json={"items":[{"tenantId":tenant,"displayName":"Practice workspace","state":"active"}]})
    if key=="/testnet/broker":return r.fulfill(json={
        "provider":"delta-india","environment":"india-testnet","mode":"TESTNET","state":"connected","enrolled":True,
        "accountHint":None,"lastVerifiedAt":datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z"),
        "lastError":None,"balances":[],"positions":[],"orders":[],"fills":[],
        "instruments":[{"id":"27","symbol":"BTCUSD","kind":"perpetual_futures","tick":"0.5","lot":"0.001",
            "settlementCurrency":"USD","markPrice":"95000","maxLeverage":"10"}],
        "pnl":{"realized":None,"unrealized":None,"currency":None}})
    if key=="/broker-connections":return r.fulfill(json={"items":[]})
    return r.fulfill(status=503,json={})

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    for width in [1440,390]:
        page=browser.new_page(viewport={"width":width,"height":850})
        page.route("**/*",route)
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(origin+"/integrations")
        trigger=page.get_by_role("button",name="Ask Astra")
        expect(trigger).to_be_visible(timeout=15000)
        assert page.locator(".atlas-header").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        trigger.click()
        modal=page.get_by_role("dialog",name="Ask Astra")
        expect(modal).to_be_visible()
        field=modal.get_by_role("textbox")
        payload=dict(mode="testnet",source="testnet",observedAt="2021-03-05T10:05:00.000Z",topic="exposure",destination="risk",routing="local",
            summary="Test observation",rows=[{"label":"BTCUSD","value":"-10 contracts"}])
        field.fill("show open positions")
        field.press("Enter")
        expect(modal.get_by_text("-10 contracts")).to_be_visible()
        expect(modal.get_by_text("Earlier snapshot",exact=False)).to_be_visible()
        assert modal.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        page.wait_for_function("""() => {const panel=document.querySelector(".ask-sheet"); if (!panel) return false;
            const rect=panel.getBoundingClientRect(); return rect.left>=-1 && rect.right<=innerWidth+1 && rect.bottom<=innerHeight+1;}""",timeout=3000)
        if os.environ.get("TA_ASTRA_SHOTS"):page.screenshot(path=os.environ["TA_ASTRA_SHOTS"]+"/"+str(width)+".png")
        field.fill("scope change")
        field.press("Enter")
        expect(modal.get_by_role("alert")).to_be_visible()
        assert seen[-1].get("previous")=="exposure"
        expect(modal.get_by_text("-10 contracts")).to_have_count(1)
        field.fill("Analyse BTCUSD on 5m")
        field.press("Enter")
        expect(modal.get_by_text("BTCUSD · Technical research")).to_be_visible()
        field.fill("What about ETHUSD?")
        field.press("Enter")
        expect(modal.get_by_text("ETHUSD · Technical research")).to_be_visible()
        count=len(seen)
        # A backward device-clock jump cannot prolong qualified evidence.
        page.evaluate("""() => { window.__realDateNow=Date.now; Date.now=()=>window.__realDateNow()-3600000; }""")
        expect(modal.get_by_text("3 bullish",exact=False)).to_have_count(0,timeout=8000)
        expect(modal.get_by_text("The research window expired",exact=False)).to_have_count(2)
        assert len(seen)==count
        # A slow clock must not make already-expired/missing/malformed proof current.
        for query in ("Analyse expired BTCUSD","Analyse missing clock BTCUSD","Analyse malformed clock BTCUSD"):
            field.fill(query)
            field.press("Enter")
            expect(modal.get_by_role("alert")).to_be_visible()
            expect(modal.get_by_text("3 bullish",exact=False)).to_have_count(0)
        page.evaluate("""() => { Date.now=window.__realDateNow; delete window.__realDateNow; }""")
        field.fill("check permissions")
        field.press("Enter")
        expect(modal.get_by_text("Workspace access changed",exact=False)).to_be_visible()
        expect(modal.get_by_text("-10 contracts")).to_have_count(0)
        count=len(seen)
        field.fill("my API key")
        field.press("Enter")
        expect(modal.get_by_text("Keep credentials",exact=False)).to_be_visible()
        assert len(seen)==count
        page.keyboard.press("Escape")
        expect(trigger).to_be_focused()
        trigger.click()
        expect(modal.get_by_role("alert")).to_have_count(0)
        field.fill("show open positions")
        field.press("Enter")
        modal.get_by_role("button",name="Review risk").click()
        expect(page).to_have_url(origin+"/risk")
        assert not errors,errors
        page.close()
        print("Ask Astra passed",width)
    browser.close()
