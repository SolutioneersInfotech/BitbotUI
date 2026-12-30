"""Real compiled UI: permission-independent Picks read, explicit configuration and scoped profile preview."""
import os, uuid
from pathlib import Path
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

dist=Path(os.environ["TA_STANDARD_DIST"])
origin="https://terminal.invalid"
tenant,member,target,account,scan=[str(uuid.uuid4()) for _ in range(5)]
expiry=(datetime.now(timezone.utc)+timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
csrf="x"*43
state={"feature":False,"rights":False,"scan_state":"disabled","assigned":False,"expired":False}
posts=[]
profile_id="research-picks-v1"
permissions=["picks.read","research.read","research.run","strategy.read","notifications.manageOwn"]
board={"items":[],"notifications":[],"subscribed":False,"nextCursor":None,"origin":"SIMULATED","capabilities":{"preview":False,"externalDelivery":False},"count":0}

def scanner():
    return {"featureEnabled":state["feature"],"reason":"no_approved_rights" if not state["rights"] else None if state["feature"] else "scanner_disabled",
       "scans":[] if not state["rights"] else [{"scanId":scan,"instrumentKey":"a"*64,"revision":"b"*64,"strategy":"TA-001.futures@1","timeframe":"5m",
       "validUntil":expiry,"state":state["scan_state"],"health":"warming","lastAttempt":None,"lastSuccess":None,
       "reason":"rights_expired" if state["expired"] else "awaiting_scan" if state["scan_state"]=="enabled" else state["scan_state"]}]}

def handle(route):
    request=route.request; u=urlsplit(request.url)
    if u.hostname!="terminal.invalid":return route.abort()
    if not u.path.startswith("/api/v1/"):
        path=dist/u.path.lstrip("/"); return route.fulfill(path=path if path.is_file() else dist/"index.html")
    key=u.path[len("/api/v1"):]
    if request.method=="POST":
        assert request.headers.get("x-csrf-token")==csrf
        b=request.post_data_json; posts.append((key,b))
        if key=="/expert-picks/settings":
            assert b=={"action":b["action"],"scanIds":[scan]}
            assert state["rights"] and not state["expired"]
            if b["action"]=="enable":assert state["feature"]
            state["scan_state"]={"enable":"enabled","pause":"paused","disable":"disabled"}[b["action"]]
            return route.fulfill(json=scanner())
        if key=="/expert-picks/permissions":
            assert b=={"action":b["action"],"memberId":target,"profileId":profile_id}
            action=b["action"]
            if action=="assign":state["assigned"]=True
            if action=="revoke":state["assigned"]=False
            return route.fulfill(json={"tenantId":tenant,"memberId":target,"profileId":profile_id,"permissions":permissions,"assigned":state["assigned"],"changed":action!="preview","dryRun":action=="preview"})
        raise AssertionError("Unexpected mutation "+key)
    if key=="/session":return route.fulfill(json={"tenantId":tenant,"userId":member,"sessionRevision":"1","expiresAt":expiry,"csrfToken":csrf,"permissions":["catalog.read","account.read","picks.read"]})
    if key=="/expert-picks":return route.fulfill(json=board)
    if key=="/expert-picks/market-data":return route.fulfill(json={"available":False,"asOf":int(datetime.now().timestamp()*1000),"scans":[],"items":[],"nextCursor":None,"chart":None})
    if key=="/expert-picks/settings":return route.fulfill(json=scanner())
    if key=="/expert-picks/permissions":return route.fulfill(json={"profiles":[{"id":profile_id,"permissions":permissions,"enabled":True}]})
    if key=="/tenants":return route.fulfill(json={"items":[{"tenantId":tenant,"displayName":"Research desk","state":"active"}]})
    if key=="/workspace-access":return route.fulfill(json={"role":"owner","members":[],"invitations":[],"saved":[],"protectedStorage":True,"invited":False,"canRenameWorkspace":True})
    if key=="/profile":return route.fulfill(json={"displayName":None})
    if key in ("/modes/PAPER/accounts","/modes/BACKTEST/accounts"):
        mode=key.split("/")[2];return route.fulfill(json={"items":[{"scope":{"tenantId":tenant,"mode":mode,"accountId":account},"providerId":"fixture","label":"Virtual account","baseCurrency":"USD","positionMode":"netted","state":"ready","version":"1","permissions":["account.read"]}]})
    if key=="/broker-connections":return route.fulfill(status=503,json={})
    return route.fulfill(json={"items":[]})

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    context=browser.new_context(viewport={"width":1440,"height":900});context.route("**/*",handle)
    page=context.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(origin+"/expert-picks?view=simulation")
    tour=page.get_by_role("dialog")
    if tour.count():
        tour.get_by_role("checkbox",name="Don't show again").check();tour.get_by_role("button",name="Skip tour").click()
    expect(page.get_by_role("heading",name="Expert Picks",exact=True)).to_be_visible()
    expect(page.get_by_role("button",name="Run synthetic analysis")).to_be_disabled()
    expect(page.get_by_text("No synthetic picks match this authorized view.",exact=False)).to_be_visible()
    page.get_by_role("link",name="Delta TESTNET",exact=True).click()
    expect(page.get_by_text("No approved market data rights",exact=False)).to_be_visible()
    page.get_by_role("link",name="Scanner settings",exact=True).first.click()
    expect(page.get_by_text("No approved data rights have been issued",exact=False)).to_be_visible()
    state["rights"]=True;page.get_by_role("button",name="Refresh scanner settings").click()
    expect(page.get_by_text("Market scanning is disabled by the operator",exact=False)).to_be_visible()
    expect(page.get_by_role("button",name="Enable scanner")).to_be_disabled()
    state["feature"]=True;page.get_by_role("button",name="Refresh scanner settings").click()
    page.get_by_role("button",name="Enable scanner").click();expect(page.get_by_text("Scanner enabled. Waiting for verified data.")).to_be_visible()
    page.get_by_role("button",name="Pause scanner").click();expect(page.get_by_role("button",name="Resume scanner")).to_be_visible()
    page.get_by_role("button",name="Disable scanner").click();expect(page.get_by_text("Scanner disabled.")).to_be_visible()
    state["expired"]=True;page.get_by_role("button",name="Refresh scanner settings").click()
    expect(page.get_by_text("Data rights expired",exact=True)).to_be_visible();expect(page.get_by_role("button",name="Enable scanner")).to_be_disabled()
    page.goto(origin+"/settings");panel=page.get_by_role("region",name="Approved feature profiles")
    expect(panel).to_be_visible();panel.get_by_role("combobox",name="Feature profile").select_option(profile_id)
    target_input=panel.get_by_role("textbox",name="Verified target member ID");target_input.fill(member)
    expect(panel.get_by_text("You cannot assign or revoke your own feature profile.")).to_be_visible();expect(panel.get_by_role("button",name="Preview exact assignment")).to_be_disabled()
    target_input.fill(target);panel.get_by_role("button",name="Preview exact assignment").click()
    expect(panel.get_by_text("Verified preview · Not assigned")).to_be_visible()
    expect(panel.get_by_text("Member: "+target)).to_be_visible();panel.get_by_role("button",name="Assign this approved profile").click()
    expect(panel.get_by_text("Approved profile assigned.",exact=False)).to_be_visible()
    panel.get_by_role("button",name="Preview exact assignment").click();panel.get_by_role("button",name="Revoke this profile").click();expect(panel.get_by_text("Profile revoked.")).to_be_visible()
    assert [b["action"] for _,b in posts]==["enable","pause","disable","preview","assign","preview","revoke"],posts
    page.set_viewport_size({"width":390,"height":844});expect(panel).to_be_visible();assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors;browser.close()
print("PASS B23-C picks-only access, manual read-only empty, no-rights/disabled/qualified scanner controls, exact primary profile preview, self-grant blocked, mobile")
