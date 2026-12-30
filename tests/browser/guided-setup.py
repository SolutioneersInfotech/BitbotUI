"""Compiled onboarding journeys. All backend responses synthetic; only explicit mock profile saves are permitted."""
import os, uuid
from pathlib import Path
from datetime import datetime,timedelta,timezone
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

dist=Path(os.environ["TA_STANDARD_DIST"])
origin="https://terminal.invalid"
tenant,user,first,second=[str(uuid.uuid4()) for _ in range(4)]
expiry=(datetime.now(timezone.utc)+timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
spec={"id":"fixture.btc.paper.1","label":"Synthetic coin","scenarios":["synthetic"],"source":"Synthetic PAPER","market":"crypto","kind":"perpetual",
       "eligibleStrategies":["trend"],"frames":["5m"],"capital":{"min":"100","max":"10000","currency":"USD"},"lifecycle":["start","pause","resume","stop"]}
board={"mode":"PAPER","profile":"broker-selection-v1","instruments":[spec],"strategies":[{"id":"trend","label":"Trend Rider"}],
       "frames":["5m"],"blocked":[],"items":[],"brokers":[{"provider":"synthetic-primary","label":"Synthetic","environment":"PAPER","mode":"PAPER",
       "synthetic":True,"execution":True,"markets":["crypto"],"instruments":[spec["id"]],"accounts":[
           {"id":first,"label":"First wallet","virtual":True},{"id":second,"label":"Second wallet","virtual":True}]}]}
delta={"provider":"delta-india","environment":"india-testnet","mode":"TESTNET","state":"disconnected","enrolled":False,
       "accountHint":None,"lastVerifiedAt":None,"lastError":None,"balances":[],"positions":[],"orders":[],"fills":[],"instruments":[],
       "pnl":{"realized":None,"unrealized":None,"currency":None}}
posts=[]
profile_posts=[]
def router(full,profile):

    def route(r):
        u=urlsplit(r.request.url)
        if u.hostname!="terminal.invalid":return r.abort()
        if r.request.method!="GET":
            if u.path=="/api/v1/profile" and r.request.method=="POST":
                assert r.request.headers.get("x-csrf-token")=="x"*43
                value=r.request.post_data_json
                assert list(value)==["displayName"]
                profile_posts.append(value["displayName"])
                if profile["fail_save"]:return r.fulfill(status=503,json={})
                profile["name"]=value["displayName"]
                return r.fulfill(json={"displayName":profile["name"]})
            posts.append(u.path);return r.fulfill(status=403,json={})
        if not u.path.startswith("/api/v1/"):
            path=dist/u.path.lstrip("/")
            return r.fulfill(path=path if path.is_file() else dist/"index.html")
        key=u.path[len("/api/v1"):]
        if key=="/session":
            return r.fulfill(json={"tenantId":tenant,"userId":profile.get("user",user),"sessionRevision":"1","expiresAt":expiry,
                "csrfToken":"x"*43,"permissions":["catalog.read","account.read"]+(["bot.manage","audit.read"] if full else [])})
        if key=="/profile":
            return r.fulfill(status=503,json={}) if profile["fail_read"] else r.fulfill(json={"displayName":profile["name"]})
        if key=="/tenants":return r.fulfill(json={"items":[{"tenantId":tenant,"displayName":"Practice workspace","state":"active"}]})
        if key in ("/modes/PAPER/accounts","/modes/BACKTEST/accounts"):
            mode=key.split("/")[2]
            return r.fulfill(json={"items":[{"scope":{"tenantId":tenant,"accountId":account,"mode":mode},"providerId":"fixture",
                    "label":label,"baseCurrency":"USD","positionMode":"netted","state":"ready","version":"1","permissions":["account.read"]}
                    for account,label in [(first,"First wallet"),(second,"Second wallet")]]})
        if key=="/workspace-access":return r.fulfill(json={"role":"owner" if full else "viewer","members":[],"invitations":[],"saved":[],"protectedStorage":True,"invited":False})
        if key=="/continuous":return r.fulfill(json=board if full else {"items":[]})
        if key=="/testnet/broker":return r.fulfill(json=delta if full else {})
        if key=="/broker-connections":return r.fulfill(json={"items":[]})
        return r.fulfill(status=503,json={})
    return route

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    context=browser.new_context(viewport={"width":1440,"height":900})
    profile={"name":None,"fail_read":True,"fail_save":True}
    context.route("**/*",router(True,profile))
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(origin)
    guide=page.get_by_role("dialog")
    expect(guide.get_by_role("heading",name="Welcome to TradeAstra")).to_be_visible()
    # Profile read failure is optional and never prevents going forward.
    expect(guide.get_by_text("We couldn't load your display name.",exact=False)).to_be_visible()
    expect(guide.get_by_role("button",name="Next",exact=True)).to_be_enabled()
    profile["fail_read"]=False
    guide.get_by_role("button",name="Retry display name").click()
    field=guide.get_by_role("textbox",name="Display name (optional)")
    save=guide.get_by_role("button",name="Save name",exact=True)
    expect(field).to_have_value("")
    expect(save).to_be_disabled()
    field.fill("x"*81)
    expect(save).to_be_disabled()
    field.fill(" Sam ")
    expect(save).to_be_disabled()
    fixture_name="Sam <demo>"
    field.fill(fixture_name)
    assert profile_posts==[]
    for width,height in [(1920,1080),(1440,900),(1280,800),(390,844)]:
        page.set_viewport_size({"width":width,"height":height})
        # Wait for the responsive viewport layout to paint (not a timer or
        # retry); the actual modal and its contents must fit the new viewport.
        page.wait_for_function("()=>{const e=document.querySelector('.astra-guide');const r=e.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;}")
        box=guide.bounding_box()
        assert box and box["x"]>=0 and box["y"]>=0 and box["x"]+box["width"]<=width+1 and box["y"]+box["height"]<=height+1,(width,box)
        assert guide.evaluate("e=>e.scrollWidth<=e.clientWidth+1"),width
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
    page.set_viewport_size({"width":1440,"height":900})
    save.click()
    expect(guide.get_by_text("We couldn't save your display name.",exact=False)).to_be_visible()
    expect(field).to_have_value(fixture_name)
    expect(guide.get_by_role("button",name="Next",exact=True)).to_be_enabled()
    profile["fail_save"]=False
    save.click()
    expect(guide.get_by_text("Display name saved.")).to_be_visible()
    expect(guide.get_by_text("Glad you're here, Sam <demo>.",exact=True)).to_be_visible()
    expect(guide.locator(".astra-guide-name-greeting demo")).to_have_count(0)
    expect(save).to_be_disabled()
    assert profile_posts==[fixture_name,fixture_name]
    assert fixture_name not in page.evaluate("JSON.stringify({...localStorage,...sessionStorage})")
    guide.get_by_role("button",name="Profile & Workspace",exact=True).click()
    expect(page).to_have_url(origin+"/settings")
    expect(page.get_by_role("heading",name="Your profile")).to_be_visible()
    expect(page.get_by_text(fixture_name,exact=True)).to_be_visible()
    expect(guide).to_have_count(0)
    page.get_by_role("button",name="Open welcome guide").click()
    expect(guide.get_by_role("heading",name="Welcome to TradeAstra")).to_be_visible()
    expect(guide.get_by_role("textbox",name="Display name (optional)")).to_have_value(fixture_name)
    # Prefill is editable, but moving on is never an implicit save.
    guide.get_by_role("textbox",name="Display name (optional)").fill("Unsaved alternate")
    guide.get_by_role("button",name="Next",exact=True).click()
    assert profile_posts==[fixture_name,fixture_name]
    expect(guide.get_by_role("heading",name="Choose your starting workspace")).to_be_visible()
    guide.get_by_role("button",name="Start with PAPER").click()
    expect(page).to_have_url(origin+"/integrations?setup=paper")
    expect(page.get_by_role("heading",name="Guided setup · PAPER")).to_be_visible()
    expect(page.get_by_role("button",name="Simulation",exact=True)).to_have_attribute("aria-pressed","true")
    expect(page.get_by_role("heading",name="Synthetic PAPER")).to_be_visible()
    expect(page.get_by_role("heading",name="Delta Exchange India",exact=True)).to_have_count(0)
    selector=page.get_by_role("combobox",name="PAPER account",exact=True)
    expect(selector).to_be_visible()
    active_before=page.locator(".atlas-mode").inner_text()
    # Choosing a guide route does not select or connect anything. A PAPER
    # choice remains an explicit local workspace action.
    selector.select_option(label="PAPER · Synthetic · Second wallet")
    expect(page.get_by_role("button",name="Use workspace",exact=True)).to_be_enabled()
    assert page.locator(".atlas-mode").inner_text()==active_before
    page.get_by_role("button",name="Use workspace",exact=True).click()
    expect(page.locator(".atlas-mode")).to_contain_text("Second wallet")
    page.set_viewport_size({"width":390,"height":844})
    page.get_by_role("button",name="Open welcome guide").click()
    expect(guide.get_by_role("heading",name="Choose your starting workspace")).to_be_visible()
    assert guide.bounding_box()["width"]<=390
    guide.get_by_role("button",name="Set up Delta TESTNET").click()
    expect(page).to_have_url(origin+"/integrations?setup=delta-testnet")
    expect(page.get_by_role("heading",name="Guided setup · Delta TESTNET")).to_be_visible()
    expect(page.get_by_role("searchbox",name="Search brokers")).to_have_value("Delta")
    expect(page.get_by_role("heading",name="Delta Exchange India",exact=True)).to_be_visible()
    expect(page.get_by_role("heading",name="Synthetic PAPER")).to_have_count(0)
    expect(page.locator(".atlas-mode")).to_contain_text("Second wallet")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),"Delta guided setup overflows narrow viewport"
    # The private form stays closed until the user intentionally opens it;
    # this test never enters or submits any credentials.
    expect(page.get_by_label("TESTNET API Key",exact=True)).to_have_count(0)
    expect(page.get_by_role("button",name="Connect TESTNET",exact=True)).to_be_visible()
    page.get_by_role("button",name="Connect TESTNET",exact=True).click()
    expect(page.get_by_label("TESTNET API Key",exact=True)).to_be_visible()
    page.get_by_role("button",name="Cancel",exact=True).click()
    page.set_viewport_size({"width":1440,"height":900})
    page.get_by_role("button",name="Open welcome guide").click()
    expect(guide.get_by_role("heading",name="Choose your starting workspace")).to_be_visible()
    guide.get_by_role("checkbox",name="Don't show again").check()
    guide.get_by_role("button",name="Skip tour").click()
    page.goto(origin)
    expect(page.get_by_role("button",name="Open welcome guide")).to_be_visible()
    expect(guide).to_have_count(0)
    page.reload()
    expect(page.get_by_role("button",name="Open welcome guide")).to_be_visible()
    expect(guide).to_have_count(0)
    page.get_by_role("button",name="Open welcome guide").click()
    expect(guide.get_by_role("heading",name="Welcome to TradeAstra")).to_be_visible()
    expect(guide.get_by_role("textbox",name="Display name (optional)")).to_have_value(fixture_name)
    assert "Unsaved alternate" not in page.evaluate("JSON.stringify({...localStorage,...sessionStorage})")
    guide.get_by_role("button",name="Skip tour").click()
    # A different identity in the same browser must not reuse the previous
    # display name or permanent guide dismissal from local storage.
    profile.update(name=None,user=str(uuid.uuid4()))
    page.reload()
    expect(guide.get_by_role("heading",name="Welcome to TradeAstra")).to_be_visible()
    expect(guide.get_by_role("textbox",name="Display name (optional)")).to_have_value("")
    expect(guide.get_by_text(fixture_name,exact=False)).to_have_count(0)
    guide.get_by_role("button",name="Skip tour").click()
    # The preceding name fixture switched to a different identity. Select
    # its second authorized virtual account intentionally; never rely on a
    # previous identity's preference or change it through the setup modal.
    page.goto(origin+"/integrations?setup=paper")
    expect(page.get_by_role("heading",name="Guided setup · PAPER")).to_be_visible()
    selector=page.get_by_role("combobox",name="PAPER account",exact=True)
    expect(selector).to_be_visible()
    selector.select_option(label="PAPER · Synthetic · Second wallet")
    if "Second wallet" not in page.locator(".atlas-mode").inner_text():
        page.get_by_role("button",name="Use workspace",exact=True).click()
    expect(page.locator(".atlas-mode")).to_contain_text("Second wallet")
    assert posts==[],posts
    page.emulate_media(reduced_motion="reduce")
    for width,action,setup in [(1440,"Configure Paper Mode","paper"),(390,"Set up a broker","delta-testnet")]:
        page.set_viewport_size({"width":width,"height":844})
        page.goto(origin+"/portfolio?mode=paper")
        dialog=page.get_by_role("dialog",name="Set up your portfolio")
        expect(dialog).to_be_visible()
        expect(dialog).to_contain_text("No simulated bots are configured in this PAPER account yet.")
        expect(dialog).not_to_contain_text("don’t have a Paper wallet")
        expect(page.locator(".atlas-mode")).to_contain_text("Second wallet")
        page.keyboard.press("Escape")
        trigger=page.get_by_role("button",name="Set up portfolio",exact=True)
        expect(trigger).to_be_focused()
        trigger.click()
        expect(dialog).to_be_visible()
        box=dialog.bounding_box()
        assert box["width"]<width and abs(box["x"]+box["width"]/2-width/2)<2
        assert abs(box["y"]+box["height"]/2-422)<2
        dialog.get_by_role("link",name=action).click()
        expect(page).to_have_url(origin+"/integrations?setup="+setup)
        expect(page.get_by_role("region",name="Guided setup")).to_be_visible()
        expect(page.locator(".atlas-mode")).to_contain_text("Second wallet")
        assert posts==[],posts
    for width in (1440,390):
        page.set_viewport_size({"width":width,"height":844})
        page.goto(origin+"/portfolio?mode=paper")
        dialog=page.get_by_role("dialog",name="Set up your portfolio")
        expect(dialog).to_be_visible()
        dialog.get_by_role("link",name="Create simulated bot").click()
        expect(page).to_have_url(origin+"/Automation-page?create=1")
        wizard=page.locator(".bot-setup-popover")
        expect(wizard).to_be_visible()
        expect(wizard).to_contain_text("Step 1 of 6")
        expect(wizard).to_contain_text("Second wallet")
        expect(page.locator(".atlas-mode")).to_contain_text("Second wallet")
        # Traverse the existing draft only; never submit or start a bot.
        for _ in range(3):wizard.get_by_role("button",name="Continue",exact=True).click()
        # Existing PAPER validator requires at least four whole digits even
        # when the synthetic fixture advertises a lower floor.
        wizard.get_by_label("Virtual capital · USD",exact=True).fill("1000")
        for _ in range(2):wizard.get_by_role("button",name="Continue",exact=True).click()
        expect(wizard.get_by_role("button",name="Create stopped bot",exact=True)).to_be_enabled()
        expect(wizard).to_contain_text("Second wallet")
        assert posts==[],posts
        wizard.get_by_role("button",name="Close bot setup").click()
        expect(wizard).to_have_count(0)
        assert posts==[],posts
    assert not errors,errors
    context.close()

    # Narrow viewport and a separate new limited-permission browser: no
    # execution setup is advertised, including when a URL hint is supplied.
    limited=browser.new_context(viewport={"width":390,"height":844})
    limited.route("**/*",router(False,{"name":None,"fail_read":False,"fail_save":False}))
    page=limited.new_page()
    page.goto(origin)
    guide=page.get_by_role("dialog")
    expect(guide.get_by_role("heading",name="Welcome to TradeAstra")).to_be_visible()
    expect(guide.get_by_role("textbox",name="Display name (optional)")).to_have_value("")
    expect(guide.get_by_text(fixture_name,exact=False)).to_have_count(0)
    guide.get_by_role("button",name="Next",exact=True).click()
    expect(guide.get_by_role("heading",name="Choose your starting workspace")).to_be_visible()
    expect(guide.get_by_role("button",name="Start with PAPER")).to_have_count(0)
    expect(guide.get_by_role("button",name="Set up Delta TESTNET")).to_have_count(0)
    expect(guide.get_by_role("button",name="Integrations",exact=True)).to_be_visible()
    assert guide.bounding_box()["width"]<=390
    guide.get_by_role("button",name="Skip tour").click()
    page.goto(origin+"/integrations?setup=delta-testnet")
    expect(page.get_by_role("heading",name="Guided setup · Delta TESTNET")).to_be_visible()
    expect(page.get_by_role("button",name="Connect TESTNET",exact=True)).to_have_count(0)
    expect(page.get_by_text("Delta India TESTNET requires account, bot and audit access.",exact=True)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),"Guided setup overflows narrow viewport"
    page.goto(origin+"/portfolio?mode=paper")
    expect(page.get_by_role("heading",name="Portfolio Intelligence",exact=True)).to_be_visible()
    expect(page.get_by_role("dialog",name="Set up your portfolio")).to_have_count(0)
    expect(page.get_by_role("link",name="Create simulated bot")).to_have_count(0)
    assert posts==[],posts
    assert profile_posts==[fixture_name,fixture_name],profile_posts
    limited.close()
    browser.close()
print("PASS: guided browser profile, resumable PAPER/Delta setup, explicit local wallet selection, persistent opt-out, mobile restricted setup, explicit optional name save, retry, prefill, escaping and no other mutations")
