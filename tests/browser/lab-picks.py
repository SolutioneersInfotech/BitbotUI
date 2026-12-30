"""Compiled standard UI: source separation and honest finite LAB scanner progress."""
import os,uuid,subprocess,sys
from pathlib import Path
from datetime import datetime,timedelta,timezone
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect

dist=Path(os.environ["TA_STANDARD_DIST"]);origin="https://terminal.invalid"
tenant,member,account,pickid=[str(uuid.uuid4()) for _ in range(4)]
now=datetime.now(timezone.utc);iso=lambda v:v.isoformat(timespec="milliseconds").replace("+00:00","Z")
expiry=iso(now+timedelta(hours=1));csrf="a"*43
state={"health":"disabled","cut":None,"feature":False,"denied":False,"item":False,"bad_origin":False}
posts=[]
def cut_at(n):return iso(datetime.fromtimestamp((1000+n)*86400,timezone.utc))
def sample(terminal=False):
    return {"pickId":pickid,"revision":"1","status":"COMPLETED" if terminal else "ACTIVE","origin":"SIMULATED","previewAuthority":"NONE","basis":"finalized-synthetic-close","instrumentId":"lab.fixture.1","symbol":"LAB-ASSET","strategyId":"TA-001.futures@1","direction":"BUY","timeframe":"1d","entryRange":{"low":"100","high":"102"},"stop":"95","targets":[{"id":"TP1","price":"110","rewardPerRisk":"2"}],"effectiveAt":cut_at(90),"availableAt":cut_at(90),"asOf":cut_at(91),"expiresAt":cut_at(235 if state["cut"]==230 else 95),"score":{"kind":"HEURISTIC","points":75,"policyVersion":"EP1.synthetic.1"},"reason":"Synthetic fixture test","manifestHash":"a"*64,"featureVersion":"TA.std.1","historicalOutcomes":[]}
def board(history):
    cut=state["cut"];items=[sample(history)] if state["item"] else []
    return {"featureEnabled":state["feature"],"source":"synthetic-fixture.1","origin":"DELTA_INDIA_TESTNET" if state["bad_origin"] else "SIMULATED","environment":"LAB","health":state["health"],"cut":cut,"dataAsOf":cut_at(cut) if cut else None,"lastAttempt":iso(now) if cut else None,"lastSuccess":iso(now) if cut else None,"checkedAt":iso(now),"count":len(items),"items":items,"nextCursor":None}
def handle(route):
    r=route.request;u=urlsplit(r.url)
    if u.hostname!="terminal.invalid":return route.abort()
    if r.method!="GET":posts.append(u.path);raise AssertionError("LAB UI unexpectedly mutated "+u.path)
    if not u.path.startswith("/api/v1/"):
        path=dist/u.path.lstrip("/");return route.fulfill(path=path if path.is_file() else dist/"index.html")
    key=u.path[len("/api/v1"):]
    if key=="/session":return route.fulfill(json={"tenantId":tenant,"userId":member,"sessionRevision":"1","expiresAt":expiry,"csrfToken":csrf,"permissions":["catalog.read","account.read","picks.read"]})
    if key=="/expert-picks/lab":
        assert r.headers.get("x-csrf-token")==csrf
        if state["denied"]:return route.fulfill(status=403,json={"code":"lab_primary_workspace_required"})
        return route.fulfill(json=board(parse_qs(u.query).get("view",["current"])[0]=="history"))
    if key=="/expert-picks":return route.fulfill(json={"items":[],"notifications":[],"subscribed":False,"nextCursor":None,"origin":"SIMULATED","capabilities":{"preview":False,"externalDelivery":False},"count":0})
    if key=="/tenants":return route.fulfill(json={"items":[{"tenantId":tenant,"displayName":"LAB workspace","state":"active"}]})
    if key in ("/modes/PAPER/accounts","/modes/BACKTEST/accounts"):
        mode=key.split("/")[2];return route.fulfill(json={"items":[{"scope":{"tenantId":tenant,"mode":mode,"accountId":account},"providerId":"fixture","label":"Virtual account","baseCurrency":"USD","positionMode":"netted","state":"ready","version":"1","permissions":["account.read"]}]})
    if key=="/broker-connections":return route.fulfill(status=503,json={})
    return route.fulfill(json={"items":[]})

expect.set_options(timeout=20000)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    context=browser.new_context(viewport={"width":1440,"height":900});context.route("**/*",handle)
    page=context.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(origin+"/expert-picks?view=lab")
    tour=page.get_by_role("dialog")
    if tour.count():tour.get_by_role("checkbox",name="Don't show again").check();tour.get_by_role("button",name="Skip tour").click()
    expect(page.get_by_role("link",name="LAB replay · automatic")).to_have_attribute("aria-current","page")
    expect(page.get_by_text("LAB replay is disabled by the operator",exact=False)).to_be_visible()
    refresh=page.get_by_role("button",name="Refresh LAB replay")
    state.update(feature=True,health="warming");refresh.click();expect(page.get_by_text("Waiting for the first successful synthetic checkpoint",exact=False)).to_be_visible()
    state.update(health="ready",cut=61);refresh.click();expect(page.get_by_text("No qualifying hypothetical opportunities",exact=False)).to_be_visible();expect(page.get_by_text("1 of 9 checkpoints",exact=False)).to_be_visible()
    state.update(health="ready",cut=91,item=True);refresh.click();expect(page.get_by_role("heading",name="LAB-ASSET BUY",exact=True)).to_be_visible();expect(page.get_by_text("SIMULATED · LAB · 1d",exact=True)).to_be_visible();expect(page.get_by_text("2 of 9 checkpoints",exact=False)).to_be_visible()
    expect(page.get_by_text("Synthetic data cutoff",exact=True)).to_be_visible();expect(page.get_by_text("Last successful processing",exact=True)).to_be_visible()
    expect(page.get_by_role("button",name="Set Alert")).to_have_count(0);expect(page.get_by_role("button",name="PAPER preview")).to_have_count(0);expect(page.get_by_role("link",name="View chart")).to_have_count(0)
    page.get_by_role("button",name="Replay history").click();expect(page.get_by_text("COMPLETED",exact=False).first).to_be_visible()
    state.update(health="complete",cut=230);page.get_by_role("button",name="Current at replay cut").click();expect(page.get_by_text("9 of 9 checkpoints",exact=False)).to_be_visible();expect(page.get_by_text("The finite replay is complete",exact=False)).to_be_visible()
    page.set_viewport_size({"width":390,"height":844});assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    state["denied"]=True;refresh.click();expect(page.get_by_text("LAB replay requires picks.read",exact=False)).to_be_visible();expect(page.get_by_role("heading",name="LAB-ASSET BUY",exact=True)).to_have_count(0)
    state.update(denied=False,bad_origin=True);refresh.click();expect(page.get_by_text("Could not verify the LAB replay checkpoint",exact=False)).to_be_visible();expect(page.get_by_role("heading",name="LAB-ASSET BUY",exact=True)).to_have_count(0)
    assert not posts,posts;assert not errors,errors;browser.close()
print("PASS LAB distinct source, disabled/warming/healthy-empty, finite progress/history/COMPLETE, scoped denial and invalid real origin, no mutations or trading controls, mobile")

# Extend the existing hosted LAB acceptance with isolated intelligence UX and Strategies regressions.
# Failures propagate; each script independently starts a fresh mocked Chromium.
subprocess.run([sys.executable,str(Path(__file__).with_name("intelligence-ux.py"))],check=True)
subprocess.run([sys.executable,str(Path(__file__).with_name("strategy-backtests.py"))],check=True)
