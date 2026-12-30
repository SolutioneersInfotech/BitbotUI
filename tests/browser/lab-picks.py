"""No public LAB/Simulation Discovery route after real-only Picks navigation; preserve other hosted suites."""
import os, uuid, subprocess, sys
from pathlib import Path
from datetime import datetime,timedelta,timezone
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

dist=Path(os.environ["TA_STANDARD_DIST"]);origin="https://terminal.invalid"
tenant,member,account=[str(uuid.uuid4()) for _ in range(3)]
expiry=(datetime.now(timezone.utc)+timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
calls=[];posts=[];external=[]
def handle(route):
    req=route.request;u=urlsplit(req.url)
    if u.hostname!="terminal.invalid":external.append(u.hostname);return route.abort()
    if req.method!="GET":posts.append(u.path);return route.fulfill(status=403,json={})
    if not u.path.startswith("/api/v1/"):
        path=dist/u.path.lstrip("/");return route.fulfill(path=path if path.is_file() else dist/"index.html")
    key=u.path[len("/api/v1"):];calls.append(key)
    if key=="/session":return route.fulfill(json=dict(tenantId=tenant,userId=member,sessionRevision="1",expiresAt=expiry,csrfToken="a"*43,permissions=["catalog.read","account.read","picks.read"]))
    if key in ("/expert-picks/lab","/expert-picks/discovery"):
        raise AssertionError("Retired user-facing source was read: "+key)
    if key=="/expert-picks/intelligence":return route.fulfill(json=dict(source="tradeastra",status="unavailable",reason="licensed_source_required",sourceCount=0,healthyCount=0,asOf=None,items=[]))
    if key=="/expert-picks/market-data":raise AssertionError("Workspace scanner called from shared default")
    if key=="/expert-picks/settings":return route.fulfill(json=dict(featureEnabled=True,reason="no_approved_rights",scans=[]))
    if key=="/expert-picks":return route.fulfill(json=dict(items=[],notifications=[],subscribed=False,nextCursor=None,origin="SIMULATED",capabilities=dict(preview=False,externalDelivery=False),count=0))
    if key=="/tenants":return route.fulfill(json=dict(items=[dict(tenantId=tenant,displayName="Market workspace",state="active")]))
    if key in ("/modes/PAPER/accounts","/modes/BACKTEST/accounts"):
        mode=key.split("/")[2];return route.fulfill(json=dict(items=[dict(scope=dict(tenantId=tenant,mode=mode,accountId=account),providerId="fixture",label="Virtual account",baseCurrency="USD",positionMode="netted",state="ready",version="1",permissions=["account.read"])]))
    if key=="/broker-connections":return route.fulfill(status=503,json={})
    return route.fulfill(json=dict(items=[]))
expect.set_options(timeout=20000)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    context=browser.new_context(viewport={"width":1440,"height":900});context.route("**/*",handle)
    page=context.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
    for path in ["/expert-picks?view=lab","/expert-picks?view=discovery","/expert-picks"]:
        page.goto(origin+path)
        tour=page.get_by_role("dialog",name="Welcome to TradeAstra")
        expect(page.get_by_role("heading",name="Expert Picks",exact=True).or_(tour).first).to_be_visible()
        if tour.count():tour.get_by_role("checkbox",name="Don't show again").check();tour.get_by_role("button",name="Skip tour").click()
        expect(page.get_by_role("link",name="TradeAstra Picks",exact=True)).to_have_attribute("aria-current","page")
        expect(page.get_by_text("No licensed market-data source is configured",exact=False)).to_be_visible()
        assert page.get_by_role("navigation",name="Expert Picks source").get_by_role("link").count()==1
        expect(page.get_by_role("link",name="LAB replay",exact=False)).to_have_count(0)
        expect(page.get_by_role("link",name="Simulation discovery",exact=False)).to_have_count(0)
        expect(page.locator(".pick-card")).to_have_count(0)
    page.set_viewport_size({"width":390,"height":844});assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert "/expert-picks/intelligence" in calls and not any(k in ("/expert-picks/lab","/expert-picks/discovery","/expert-picks/market-data") for k in calls),calls
    assert not posts and not errors and not external,(posts,errors,external);browser.close()
print("PASS retired LAB/discovery aliases resolve to real in-house Picks, no synthetic source calls or fabricated broker tab, no rights state")

# Existing hosted entry keeps all independent intelligence/Strategies regressions.
subprocess.run([sys.executable,str(Path(__file__).with_name("intelligence-ux.py"))],check=True)
subprocess.run([sys.executable,str(Path(__file__).with_name("tradeastra-intelligence.py"))],check=True)
subprocess.run([sys.executable,str(Path(__file__).with_name("tradeastra-history.py"))],check=True)
subprocess.run([sys.executable,str(Path(__file__).with_name("strategy-backtests.py"))],check=True)
