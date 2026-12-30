"""Compiled standard workspace regression with a fully isolated, mocked API."""
import os, uuid
from pathlib import Path
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

dist=Path(os.environ["TA_STANDARD_DIST"])
origin="https://terminal.invalid"
home,guest,first,second,home_account,guest_account,invite_id=[str(uuid.uuid4()) for _ in range(7)]
expires=(datetime.now(timezone.utc)+timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
token="x"*43
state={"tenant":home,"member":first,"revision":"1","csrf":"a"*43,"invite":False,"fail_team":False,"home_name":"Workspace "+home,"fail_rename":False,"display_name":None,"fail_profile":False}
posts=[]
owner_grants=["catalog.read","account.read","stream.read","bot.manage","audit.read","picks.read","research.read","research.run","strategy.read","notifications.manageOwn"]
def handle(route):
    request=route.request
    u=urlsplit(request.url)
    if u.hostname!="terminal.invalid":return route.abort()
    if not u.path.startswith("/api/v1/"):
        if request.method!="GET":raise AssertionError(request.method)
        path=dist/u.path.lstrip("/")
        return route.fulfill(path=path if path.is_file() else dist/"index.html")
    key=u.path[len("/api/v1"):]
    if request.method=="POST":
        assert request.headers.get("x-csrf-token")==state["csrf"],key
        # A full permission profile can request an ephemeral stream ticket.
        # Keep WebSocket access unavailable in this isolated fixture; this is
        # not a durable profile/workspace mutation.
        if key=="/ws-tickets":
            assert request.post_data_json=={}
            return route.fulfill(status=503,json={})
        posts.append(key)
        if key=="/profile":
            assert list(request.post_data_json)==["displayName"]
            if state["fail_profile"]:return route.fulfill(status=403,json={})
            state["display_name"]=request.post_data_json["displayName"]
            return route.fulfill(json={"displayName":state["display_name"]})
        if key=="/workspace-access":
            assert state["tenant"]==home
            if request.post_data_json["action"]=="rename":
                assert request.post_data_json=={"action":"rename","name":"Research desk"}
                if state["fail_rename"]:return route.fulfill(status=403,json={})
                state["home_name"]="Research desk"
                return route.fulfill(json={})
            assert request.post_data_json=={"action":"invite","role":"viewer"}
            state["invite"]=True
            return route.fulfill(json={"token":token})
        if key=="/session/tenant":
            assert request.post_data_json=={"tenantId":guest}
            state.update(tenant=guest,member=second,revision="2",csrf="b"*43)
            return route.fulfill(json=session())
        raise AssertionError("Unexpected mutation "+key)
    if key=="/session":return route.fulfill(json=session())
    if key=="/profile":return route.fulfill(json={"displayName":state["display_name"]})
    if key=="/tenants":
        return route.fulfill(json={"items":[
            {"tenantId":home,"displayName":state["home_name"],"state":"active"},
            {"tenantId":guest,"displayName":"Guest desk","state":"active"}]})
    if key=="/workspace-access":
        if state["fail_team"]:return route.fulfill(status=503,json={})
        return route.fulfill(json={"role":"owner" if state["tenant"]==home else "viewer",
            "members":[],"invitations":[{"id":invite_id,"role":"viewer","expires":expires}] if state["invite"] and state["tenant"]==home else [],
            "saved":[],"protectedStorage":True,"invited":False,"canRenameWorkspace":state["tenant"]==home})
    if key in ("/modes/PAPER/accounts","/modes/BACKTEST/accounts"):
        mode=key.split("/")[2]
        return route.fulfill(json={"items":[{"scope":{"tenantId":state["tenant"],"accountId":home_account if state["tenant"]==home else guest_account,"mode":mode},
             "providerId":"fixture","label":"Home wallet" if state["tenant"]==home else "Guest wallet",
             "baseCurrency":"USD","positionMode":"netted","state":"ready","version":"1","permissions":["account.read"]}]})
    # A broker discovery outage cannot block access to profile or workspace settings.
    if key=="/broker-connections":return route.fulfill(status=503,json={})
    return route.fulfill(json={"items":[]})
def session():
    return {"tenantId":state["tenant"],"userId":state["member"],"sessionRevision":state["revision"],
            "expiresAt":expires,"csrfToken":state["csrf"],"permissions":owner_grants if state["tenant"]==home else ["catalog.read","account.read"]}

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    context=browser.new_context(viewport={"width":1440,"height":900})
    context.route("**/*",handle)
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(origin+"/settings")
    tour=page.get_by_role("dialog")
    if tour.count():
        expect(tour.get_by_role("heading",name="Welcome to TradeAstra")).to_be_visible()
        tour.get_by_role("checkbox",name="Don't show again").check()
        tour.get_by_role("button",name="Skip tour").click()
    expect(page.get_by_role("heading",name="Profile & Workspace",exact=True)).to_be_visible()
    expect(page.get_by_role("heading",name="Your profile")).to_be_visible()
    expect(page.get_by_text(first,exact=True)).to_be_visible()
    expect(page.get_by_text("Market catalogue")).to_be_visible()
    expect(page.get_by_text("Home wallet",exact=True)).to_be_visible()
    assert state["csrf"] not in page.locator("body").inner_text()
    expect(page.get_by_text("Unnamed workspace",exact=True)).to_be_visible()
    # Real layout with a full permission profile: balanced two-column desktop,
    # stacked narrow mobile, and independent heights. Every raw grant stays
    # visible and wraps within its tile; no disclosure or truncation.
    for width,height in [(1920,1080),(1440,900),(1280,800),(390,844)]:
        page.set_viewport_size({"width":width,"height":height})
        cards=page.locator(".profile-grid > .profile-card")
        expect(cards).to_have_count(4)
        boxes=cards.evaluate_all("els=>els.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,height:r.height, right:r.right}})")
        grants=page.locator(".profile-grants code")
        expect(grants).to_have_text(owner_grants)
        for grant in grants.all():expect(grant).to_be_visible()
        grant_rows=page.locator(".profile-grants li").evaluate_all("els=>els.map(e=>({x:e.offsetLeft,y:e.offsetTop,overflow:e.scrollWidth>e.clientWidth+1}))")
        assert not any(tile["overflow"] for tile in grant_rows), (width,grant_rows)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        if width>=1280:
            assert abs(boxes[0]["y"]-boxes[1]["y"])<1 and abs(boxes[2]["y"]-boxes[3]["y"])<1,(width,boxes)
            assert boxes[0]["x"]<boxes[1]["x"] and boxes[2]["x"]<boxes[3]["x"],(width,boxes)
            assert boxes[2]["y"]>=boxes[0]["y"]+boxes[0]["height"],(width,boxes)
            assert max(abs(boxes[0]["height"]-boxes[1]["height"]),abs(boxes[2]["height"]-boxes[3]["height"]))>10,(width,boxes)
            assert grant_rows[0]["x"]<grant_rows[1]["x"] and grant_rows[0]["y"]==grant_rows[1]["y"],(width,grant_rows)
        else:
            assert all(abs(box["x"]-boxes[0]["x"])<1 for box in boxes),(width,boxes)
            assert all(boxes[i+1]["y"]>=boxes[i]["y"]+boxes[i]["height"] for i in range(3)),(width,boxes)
            assert all(tile["x"]==grant_rows[0]["x"] for tile in grant_rows),(width,grant_rows)
    page.set_viewport_size({"width":1440,"height":900})
    page.get_by_role("button",name="Add display name").click()
    personal=page.get_by_role("textbox",name="Display name",exact=True)
    personal_save=page.get_by_role("button",name="Save display name")
    expect(personal_save).to_be_disabled()
    personal.fill("x"*81)
    expect(personal_save).to_be_disabled()
    personal.fill("Local profile label")
    state["fail_profile"]=True
    personal_save.click()
    expect(page.get_by_text("Your profile access has changed.",exact=False)).to_be_visible()
    state["fail_profile"]=False
    personal_save.click()
    expect(page.get_by_text("Display name saved.")).to_be_visible()
    expect(page.get_by_text("Local profile label",exact=True)).to_be_visible()
    assert "Local profile label" not in page.evaluate("JSON.stringify({...localStorage,...sessionStorage})")
    page.reload()
    expect(page.get_by_text("Local profile label",exact=True)).to_be_visible()
    page.get_by_role("button",name="Name this workspace").click()
    name=page.get_by_role("textbox",name="Workspace name")
    save=page.get_by_role("button",name="Save workspace name")
    expect(save).to_be_disabled()
    name.fill("x"*81)
    expect(save).to_be_disabled()
    name.fill("Research desk")
    state["fail_rename"]=True
    save.click()
    expect(page.get_by_text("Only the current workspace owner may rename it.")).to_be_visible()
    expect(name).to_have_value("Research desk")
    state["fail_rename"]=False
    save.click()
    expect(page.get_by_text("Workspace name saved.")).to_be_visible()
    expect(page.get_by_text("Research desk",exact=True).first).to_be_visible()
    expect(page.get_by_role("button",name="Rename workspace")).to_be_visible()
    page.reload()
    expect(page.get_by_text("Research desk",exact=True).first).to_be_visible()
    page.get_by_role("button",name="Rename workspace").click()
    expect(name).to_have_value("Research desk")
    page.get_by_role("button",name="Cancel",exact=True).click()
    expect(page.get_by_role("button",name="Create invite link")).to_be_visible()
    page.get_by_role("button",name="Create invite link").click()
    expect(page.get_by_role("textbox",name="Private invitation link")).to_have_value(origin+"/integrations#join="+token)
    assert token not in page.evaluate("JSON.stringify({...localStorage,...sessionStorage})")
    page.get_by_role("combobox",name="Profile account directory mode").select_option("BACKTEST")
    expect(page.get_by_role("combobox",name="Profile account directory mode")).to_have_value("BACKTEST")
    page.get_by_role("combobox",name="Switch organization").select_option(guest)
    page.get_by_role("button",name="Switch workspace").click()
    expect(page.get_by_role("heading",name="Profile & Workspace",exact=True)).to_be_visible()
    # A newly authorized scoped session must replace all prior membership data.
    if tour.count():
        tour.get_by_role("button",name="Skip tour").click()
    expect(page.get_by_text(second,exact=True)).to_be_visible()
    expect(page.get_by_text("Guest wallet",exact=True)).to_be_visible()
    expect(page.get_by_role("button",name="Create invite link")).to_have_count(0)
    expect(page.get_by_role("textbox",name="Private invitation link")).to_have_count(0)
    expect(page.get_by_text(first,exact=True)).to_have_count(0)
    expect(page.get_by_role("button",name="Rename workspace")).to_have_count(0)
    expect(page.get_by_role("button",name="Name this workspace")).to_have_count(0)
    expect(page.get_by_text("Local profile label",exact=True)).to_be_visible()
    page.get_by_role("button",name="Edit display name").click()
    expect(personal).to_have_value("Local profile label")
    page.get_by_role("button",name="Remove display name").click()
    expect(page.get_by_text("Display name removed.")).to_be_visible()
    expect(page.get_by_role("button",name="Add display name")).to_be_visible()
    assert posts==["/profile","/profile","/workspace-access","/workspace-access","/workspace-access","/session/tenant","/profile"],posts
    assert token not in page.evaluate("JSON.stringify({...localStorage,...sessionStorage})")
    assert state["csrf"] not in page.locator("body").inner_text()
    # A membership API outage does not suppress the profile. Mobile navigation
    # still reaches settings without requiring a trading-mode selection.
    state["fail_team"]=True
    page.reload()
    expect(page.get_by_text("Workspace membership unavailable.",exact=False)).to_be_visible()
    expect(page.get_by_role("heading",name="Your profile")).to_be_visible()
    page.set_viewport_size({"width":390,"height":844})
    page.get_by_role("button",name="Open navigation").click()
    page.get_by_role("link",name="Profile & Workspace",exact=True).last.click()
    expect(page.get_by_role("heading",name="Profile & Workspace",exact=True)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),"Profile overflows narrow viewport"
    assert not errors,errors
    browser.close()
print("PASS: compiled profile/workspace settings, role-scoped team access, private invite, tenant switch isolation, API outage, mobile navigation")
