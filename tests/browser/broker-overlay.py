"""Actual compiled Integrations route: isolated mocked broker cards, no external IO."""
import os,uuid,re
from pathlib import Path
from datetime import datetime,timedelta,timezone
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

dist=Path(os.environ["TA_STANDARD_DIST"]);origin="https://terminal.invalid"
tenant,user,account,revision=[str(uuid.uuid4()) for _ in range(4)]
expiry=(datetime.now(timezone.utc)+timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
csrf="x"*43
def profile(provider,env,label,access="production-read",oauth=True):
    return dict(provider=provider,environment=env,label=label,mode="READ_ONLY" if access=="production-read" else "SANDBOX",access=access,
        authentication="oauth-code" if oauth else "access-token",markets=["crypto" if access=="testnet" else "NSE"],instruments=[],
        execution=False,synthetic=False,documented=["balances"],enabled=[],restriction="Read-only broker fixture.",connection="disconnected",expiresAt=None)
profiles=[profile("upstox","upstox-read","Upstox"),profile("upstox","upstox-sandbox","Upstox sandbox","sandbox",False),
    profile("angel","angel-read","Angel One",oauth=False),profile("dhan","dhan-read","Dhan",oauth=False),
    profile("binance","binance-spot-testnet","Binance Spot Testnet","testnet",False),profile("binance","binance-usdm-demo","Binance Futures Demo","testnet",False)]
delta=dict(provider="delta-india",environment="india-testnet",mode="TESTNET",state="disconnected",enrolled=False,accountHint=None,lastVerifiedAt=None,lastError=None,
    balances=[],positions=[],orders=[],fills=[],instruments=[],pnl=dict(realized=None,unrealized=None,currency=None))
board=dict(mode="PAPER",profile="broker-selection-v1",instruments=[],strategies=[],frames=[],blocked=[],items=[],brokers=[])
def router(state,writes):
    def route(r):
        u=urlsplit(r.request.url)
        if u.hostname!="terminal.invalid":return r.abort()
        if not u.path.startswith("/api/v1/"):
            path=dist/u.path.lstrip("/");return r.fulfill(path=path if path.is_file() else dist/"index.html")
        key=u.path[len("/api/v1"):]
        if r.request.method!="GET":
            assert r.request.method=="POST" and r.request.headers.get("x-csrf-token")==csrf
            body=r.request.post_data_json
            if key=="/workspace-access":
                assert body["action"]=="save" and body["environment"]=="upstox-read"
                assert body["accountId"]=="fixture-user" and body["clientId"]=="fixture-app" and body["secret"]=="fixture-secret"
                assert body["previous"] is None and body["consent"] is True and body["expires"]>int(datetime.now().timestamp()*1000)
                writes.append(("save","upstox-read"))
                if state["reject"]:return r.fulfill(status=409,json={})
                state["saved"]=[dict(environment="upstox-read",revision=revision)];return r.fulfill(json={})
            if key=="/testnet/broker/enroll":
                assert body==dict(provider="delta-india",environment="india-testnet",apiKey="fixture-identifier",apiSecret="fixture-signing",accountId="123")
                writes.append(("enroll","india-testnet"))
                # A synthetic rejection verifies that the sensitive values clear and the modal retains the error.
                return r.fulfill(status=409,json={})
            raise AssertionError("Unexpected mocked write "+key)
        if key=="/session":return r.fulfill(json=dict(tenantId=tenant,userId=user,sessionRevision="1",expiresAt=expiry,csrfToken=csrf,
            permissions=["account.read","catalog.read","bot.manage","audit.read"]))
        if key=="/tenants":return r.fulfill(json=dict(items=[dict(tenantId=tenant,displayName="Broker fixture",state="active")]))
        if key in ("/modes/PAPER/accounts","/modes/BACKTEST/accounts"):
            mode=key.split("/")[2];return r.fulfill(json=dict(items=[dict(scope=dict(tenantId=tenant,accountId=account,mode=mode),providerId="fixture",
                label="Virtual account",baseCurrency="USD",positionMode="netted",state="ready",version="1",permissions=["account.read"])]))
        if key=="/workspace-access":return r.fulfill(json=dict(role=state["role"],members=[],invitations=[],saved=state["saved"],protectedStorage=state["storage"],invited=False))
        if key=="/continuous":return r.fulfill(json=board)
        if key=="/testnet/broker":return r.fulfill(json=delta)
        if key=="/broker-connections":return r.fulfill(json=dict(items=profiles))
        return r.fulfill(status=503,json={})
    return route

def geometry(page):
    return page.locator(".broker-cards>article").evaluate_all("els=>els.map(e=>[e.offsetTop,e.offsetLeft,e.offsetWidth,e.offsetHeight])")

def verify_overlay(page,trigger,name,width,height):
    trigger.click()
    box=page.get_by_role("dialog",name=name,exact=True);expect(box).to_be_visible()
    expect(box.get_by_role("button",name="Close")).to_be_focused()
    assert box.evaluate("e=>!e.closest('.broker-cards')"),"overlay must be portalled"
    rect=box.bounding_box()
    assert rect and rect["x"]>=0 and rect["y"]>=0 and rect["x"]+rect["width"]<=width+1 and rect["y"]+rect["height"]<=height+1,(width,rect)
    expect(box).to_have_class(re.compile("broker-overlay-mobile" if width<=640 else "broker-overlay-desktop"))
    return box

def fill_up(box,expires):
    for name,value in [("accountId","fixture-user"),("clientId","fixture-app"),("secret","fixture-secret")]:
        box.locator(f"input[name={name}]").fill(value)
    box.locator("input[name=expires]").fill(expires)
    box.get_by_role("checkbox").check()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking"])
    for width,height,theme in [(1920,1080,"dark"),(1440,900,"light"),(1280,800,"dark"),(390,844,"light"),(390,844,"dark")]:
        state=dict(role="owner",storage=True,saved=[],reject=True);writes=[];errors=[]
        page=browser.new_page(viewport=dict(width=width,height=height),service_workers="block")
        page.route("**/*",router(state,writes));page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(origin+"/integrations?mode=testnet")
        expect(page.get_by_role("heading",name="Broker connections")).to_be_visible(timeout=15000)
        if theme=="light":
            if width<=640:page.get_by_role("button",name="Open navigation").click()
            page.get_by_role("button",name="Switch to light theme").click()
            if width<=640:
                page.get_by_role("dialog").get_by_role("link",name="Integrations",exact=True).click()
                expect(page.get_by_role("dialog")).to_have_count(0)
            expect(page.locator("html")).to_have_attribute("data-theme","light")
        expect(page.get_by_role("heading",name="Angel One")).to_be_visible()
        def card(name):return page.locator(".broker-cards>article").filter(has=page.get_by_role("heading",name=name,exact=True))
        up=card("Upstox");angel=card("Angel One");delta_card=card("Delta Exchange India")
        trigger=up.get_by_role("button",name="Set up connection");expect(trigger).to_be_visible()
        baseline=geometry(page)
        if width==390 and theme=="dark":
            page.evaluate("""() => {
                const add=document.addEventListener.bind(document);
                document.addEventListener=(type,listener,options)=>{
                    if(type==="keydown"&&(options===true||options?.capture))return;
                    add(type,listener,options);
                };
            }""")
        box=verify_overlay(page,trigger,"Upstox · upstox-read",width,height)
        assert geometry(page)==baseline
        expect(box.locator("code")).to_have_text(origin+"/api/v1/broker-connections/upstox/callback")
        expect(box.locator("input[name=secret]")).to_have_attribute("type","password")
        expect(box.locator("input[name=secret]")).to_have_attribute("autocomplete","off")
        page.keyboard.press("Shift+Tab")
        assert box.evaluate("""e=>{
            const active=document.activeElement,body=e.querySelector('.broker-overlay-body');
            const a=active.getBoundingClientRect(),b=body.getBoundingClientRect();
            return e.contains(active)&&(!body.contains(active)||(a.top>=b.top-2&&a.bottom<=b.bottom+2));
        }""")
        if os.environ.get("TA_BROKER_OVERLAY_SHOTS"):
            page.screenshot(path=Path(os.environ["TA_BROKER_OVERLAY_SHOTS"])/f"overlay-{width}-{theme}.png",animations="disabled")
        box.locator("input[name=secret]").fill("discard-local")
        page.keyboard.press("Escape")
        expect(box).to_have_count(0);expect(trigger).to_be_focused()
        assert geometry(page)==baseline
        box=verify_overlay(page,trigger,"Upstox · upstox-read",width,height)
        expect(box.locator("input[name=secret]")).to_have_value("")
        if width==1920:
            box.locator("input[name=secret]").fill("discard-on-breakpoint")
            page.set_viewport_size(dict(width=390,height=844))
            expect(box).to_have_count(0)
            expect(page.locator("input[type=password]")).to_have_count(0)
            page.set_viewport_size(dict(width=width,height=height))
            box=verify_overlay(page,trigger,"Upstox · upstox-read",width,height)
            expect(box.locator("input[name=secret]")).to_have_value("")
        box.get_by_role("button",name="Cancel").click();expect(box).to_have_count(0);expect(trigger).to_be_focused()
        assert writes==[]
        # The longest broker form scrolls inside its overlay, not the card grid.
        angel_trigger=angel.get_by_role("button",name="Set up connection")
        box=verify_overlay(page,angel_trigger,"Angel One · angel-read",width,height)
        assert geometry(page)==baseline
        for name in ("clientId","token","feedToken","localIp","publicIp","mac"):expect(box.locator(f'input[name={name}]')).to_have_attribute("type","password")
        if width<=640:
            page.set_viewport_size(dict(width=width,height=600))
            assert box.locator(".broker-overlay-body").evaluate("e=>e.scrollHeight>e.clientHeight")
            box.get_by_role("button",name="Save securely").scroll_into_view_if_needed()
            expect(box.get_by_role("button",name="Save securely")).to_be_visible()
            page.set_viewport_size(dict(width=width,height=height))
        box.locator("input[name=token]").fill("discard-local");box.get_by_role("button",name="Close").click()
        expect(box).to_have_count(0);expect(angel_trigger).to_be_focused()
        guide=up.get_by_role("button",name="Setup guide for Upstox")
        box=verify_overlay(page,guide,"Setup guide for Upstox",width,height)
        expect(box.get_by_text("Developer apps, create",exact=False)).to_be_visible()
        assert geometry(page)==baseline
        box.get_by_role("button",name="Close").click();expect(box).to_have_count(0);expect(guide).to_be_focused()
        # Environment switching after close cannot retain former fields.
        up.get_by_role("button",name="Sandbox",exact=True).click();expect(up.get_by_role("button",name="Set up connection")).to_have_count(0)
        up.get_by_role("button",name="Live · Read only",exact=True).click()
        box=verify_overlay(page,trigger,"Upstox · upstox-read",width,height)
        expect(box.locator("input[name=secret]")).to_have_value("")
        if width==1440:
            invalid=page.evaluate("new Date(Date.now()-86400000).toISOString().slice(0,16)")
            valid=page.evaluate("new Date(Date.now()+86400000).toISOString().slice(0,16)")
            fill_up(box,invalid);box.get_by_role("button",name="Save securely").click()
            expect(box.get_by_text("Choose an expiry",exact=False)).to_be_visible();assert writes==[]
            fill_up(box,valid);box.get_by_role("button",name="Save securely").click()
            expect(box.get_by_role("status")).to_be_visible()
            expect(box.locator("input[name=secret]")).to_have_value("")
            state["reject"]=False;fill_up(box,valid);box.get_by_role("button",name="Save securely").click()
            expect(box).to_have_count(0);expect(up.get_by_role("button",name="Manage saved credentials")).to_be_visible()
            assert writes==[("save","upstox-read"),("save","upstox-read")]
        else:
            box.get_by_role("button",name="Cancel").click();expect(box).to_have_count(0)
        delta_trigger=delta_card.get_by_role("button",name="Connect TESTNET")
        box=verify_overlay(page,delta_trigger,"Delta Exchange India · TESTNET",width,height)
        expect(box.get_by_role("button",name="Verify & connect TESTNET")).to_be_disabled()
        box.get_by_label("TESTNET API Key").fill("fixture-identifier")
        box.get_by_label("TESTNET API Secret").fill("fixture-signing")
        box.get_by_label("Numeric TESTNET user ID",exact=False).fill("invalid")
        expect(box.get_by_role("button",name="Verify & connect TESTNET")).to_be_disabled()
        box.get_by_label("Numeric TESTNET user ID",exact=False).fill("123")
        expect(box.get_by_role("button",name="Verify & connect TESTNET")).to_be_enabled()
        if width==390 and theme=="dark":
            box.get_by_role("button",name="Verify & connect TESTNET").click()
            expect(box.locator("[role=alert]").first).to_be_visible()
            expect(box.get_by_label("TESTNET API Key")).to_have_value("")
            expect(box.get_by_label("TESTNET API Secret")).to_have_value("")
            assert writes==[("enroll","india-testnet")]
        box.get_by_role("button",name="Cancel").click();expect(box).to_have_count(0);expect(delta_trigger).to_be_focused()
        assert page.locator("input[type=password]").count()==0
        assert not page.evaluate("JSON.stringify(localStorage).includes('fixture-secret')||JSON.stringify(sessionStorage).includes('fixture-signing')")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        print("PASS compiled broker modal geometry, scope, cancel/focus, expiry/consent and masked fields",width,height,theme)
        page.close()
    for role,storage in [("viewer",True),("owner",False)]:
        state=dict(role=role,storage=storage,saved=[],reject=True);writes=[]
        page=browser.new_page(viewport=dict(width=390,height=844),service_workers="block")
        page.route("**/*",router(state,writes));page.goto(origin+"/integrations?mode=testnet")
        expect(page.get_by_role("heading",name="Upstox")).to_be_visible(timeout=15000)
        expect(page.get_by_role("button",name="Set up connection")).to_have_count(0)
        expect(page.get_by_text("Viewer access" if role=="viewer" else "Protected storage is unavailable",exact=False).first).to_be_visible()
        assert writes==[];page.close()
    browser.close()
