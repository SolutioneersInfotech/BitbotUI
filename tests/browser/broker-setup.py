"""Exercise the real Integrations cards with local discovery and no external requests."""
import json
import os
import re
import subprocess
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

bundle = json.loads(subprocess.check_output(["node", "--input-type=module"], text=True, input=r"""
import {build} from "esbuild";
const result=await build({bundle:true,write:false,outfile:"hub.js",jsx:"automatic",
 define:{"import.meta.env":JSON.stringify({VITE_B15_STANDARD:"1",VITE_B04_SESSION_API:"1"}),"process.env.NODE_ENV":'"production"'},
 plugins:[{name:"fixtures",setup(b){
  b.onResolve({filter:/^\.\.?\/provider$/},()=>({path:"provider",namespace:"mock"}));
  b.onLoad({filter:/.*/,namespace:"mock"},()=>({contents:"export const useSessionFoundation=()=>window.fixture"}));
 }}],
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import {QueryClientProvider,QueryClient} from "@tanstack/react-query";
 import "./client/src/components/terminal/tokens.css";
 import "./client/src/components/terminal/standard.css";
 import "./client/src/components/terminal/desk.css";
 import "./client/src/session/workspaces.css";
 import {BrokerDirectory} from "./client/src/session/broker-directory";
 const queries=new QueryClient({defaultOptions:{queries:{retry:false}}});
 const snapshot={session:{permissions:["account.read","catalog.read"]}};
 window.commands=[];
 window.changes=[];window.forgets=[];let scope="initial";let dormant=false;let directoryError=false;
 const team={role:"owner",members:[],invitations:[],saved:[],protectedStorage:true,invited:false};
 window.reveals=0;
 const id=crypto.randomUUID();
 const status=()=>({state:"connected",enrolled:true,lastVerifiedAt:new Date().toISOString(),lastError:null,
   instruments:[],positions:[],orders:[],fills:[],balances:[],accountHint:"****"+id.slice(-4)});
 let linked=false;
 window.fixture={workspace:{queries,snapshot:()=>snapshot,viewKey:k=>[scope,k],onReset:()=>()=>{},
  futures:async()=>({
   testnetBrokerStatus:async()=>linked?status():{state:"disconnected",enrolled:false},
   testnetEnroll:async()=>{linked=true;return status()},
   testnetRevealKey:async()=>{window.reveals++;if(window.delay)await new Promise(r=>window.finish=r);return {apiKey:id}}
  }),
  team:async()=>({...team}),
  changeAccess:async body=>{
   changes.push(body.action);
   if(body.action==="invite")return {token:crypto.randomUUID().replaceAll("-","")+"a".repeat(11)};
   if(body.action==="save"){
    if(body.environment!=="upstox-read"||!body.credentials.secret||!body.consent)throw Error();
    team.saved=[{environment:body.environment,revision:crypto.randomUUID()}];
   }
   if(body.action==="forget"){
    if(Object.keys(body).sort().join(",")!=="action,environment,previous"||
      !team.saved.some(s=>s.environment===body.environment&&s.revision===body.previous))throw Error("Unscoped removal");
    window.forgets.push(body);team.saved=team.saved.filter(s=>s.environment!==body.environment);
   }
   return {};
  },
  brokerCommand:()=>window.commands.push("connect")},
  stream:{delivery:{snapshot:()=>snapshot,listen:()=>()=>{},requestTestnet(){}}}};
 const profiles=["upstox-read","upstox-sandbox","kite-read","dhan-read","dhan-sandbox","angel-read","fyers-read","groww-read","breeze-read",
  "bybit-testnet","binance-spot-testnet","binance-usdm-demo","unknown-read"].map(environment=>{
  const read=environment.endsWith("-read"),crypto=!read&&!environment.endsWith("-sandbox");
  return {label:environment,environment,provider:environment.split("-")[0],markets:[crypto?"crypto":"NSE"],
   execution:false,synthetic:false,mode:read?"READ_ONLY":"SANDBOX",access:read?"production-read":crypto?"testnet":"sandbox",
   enabled:environment==="kite-read"?["balances"]:[],connection:"disconnected"};
 });
 profiles.push({label:"Delta Exchange India",provider:"delta-india",environment:"india-production",markets:["crypto"],
   execution:false,synthetic:false,mode:"READ_ONLY",access:"production-read",enabled:[],connection:"unavailable"});
 const selection={profiles,active:{mode:"paper"},testnet:true,discover:true,directory:{isSuccess:true},options:[{mode:"paper",label:"Demo wallet",id:"paper-1"}],select:id=>window.selected=id};
 const root=createRoot(document.querySelector("main"));
 window.draw=(testnet,id="read:fixture",guide)=>root.render(<QueryClientProvider client={queries}><BrokerDirectory guidedSetup={guide} selection={{...selection,
   profiles:dormant?profiles.filter(p=>!["groww-read","breeze-read","india-production"].includes(p.environment)):profiles,
   directory:directoryError?{isError:true,isSuccess:false,error:{status:403}}:selection.directory,
   discover:snapshot.session?.permissions.includes("catalog.read"),testnet,active:{mode:id==="paper-1"?"paper":"read",id}}}/></QueryClientProvider>);
 window.dormantFixture=(next,saved,permissions=["account.read","catalog.read"],error=false,includeGuarded=false)=>{
   scope=next;dormant=!includeGuarded;directoryError=error;team.role="viewer";team.protectedStorage=false;
   team.saved=saved.map(environment=>({environment,revision:crypto.randomUUID()}));
   snapshot.session={permissions};draw(false);
 };
 window.draw(true);
 `}});
console.log(JSON.stringify(Object.fromEntries(result.outputFiles.map(f=>[f.path.split(".").pop(),f.text]))));
"""))

hosts = {
    "upstox-read": ["upstox.com", "account.upstox.com"],
    "upstox-sandbox": ["upstox.com", "account.upstox.com"],
    "kite-read": ["signup.zerodha.com", "developers.kite.trade"],
    "dhan-read": ["dhan.co", "web.dhan.co"],
    "dhan-sandbox": ["cloud.dhanhq.co"],
    "angel-read": ["www.angelone.in", "smartapi.angelone.in"],
    "groww-read": ["groww.in", "groww.in"],
    "breeze-read": ["www.icicidirect.com", "api.icicidirect.com"],
    "fyers-read": ["fyers.in", "fyers.in"],
    "bybit-testnet": ["testnet.bybit.com"] * 2,
    "binance-spot-testnet": ["testnet.binance.vision"],
    "binance-usdm-demo": ["demo.binance.com"],
    "unknown-read": [],
    "Synthetic PAPER": [],
}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"), args=["--no-sandbox"])
    for width in (1440, 390):
        page = browser.new_page(viewport={"width": width, "height": 920})
        page.set_default_timeout(5000)
        page.on("pageerror", lambda e: print(e))
        page.route("**/*", lambda r: r.fulfill(content_type="text/html", body='<div class="terminal-shell atlas" style="display:block"><main></main></div>'))
        page.goto("https://terminal.invalid/integrations?scope=private")
        page.add_style_tag(content=bundle["css"])
        page.evaluate(bundle["js"])
        def card(name):
            return page.locator("article").filter(has=page.get_by_role("heading", name=name, exact=True))
        delta = page.get_by_role("region", name="Delta Exchange India TESTNET enrollment")
        expect(delta.locator(".broker-setup a")).to_have_count(2)
        assert all(urlsplit(a.get_attribute("href")).hostname == "demo.delta.exchange" for a in delta.locator(".broker-setup a").all())
        def profile(name):
            return page.locator("article").filter(has=page.locator(".broker-tags span", has_text=name))
        panels = {"upstox-sandbox": ("upstox-read", "Sandbox"), "dhan-sandbox": ("dhan-read", "Sandbox"),
                  "binance-usdm-demo": ("binance-spot-testnet", "Futures demo")}
        expect(card("Choice Broking")).to_have_count(0)
        page.get_by_role("button", name="India", exact=True).click()
        expect(profile("upstox-read")).to_be_visible()
        expect(card("Choice Broking")).to_have_count(0)
        for name, fields in [("groww-read", ["token"]), ("breeze-read", ["clientId", "secret", "token"])]:
            item = profile(name)
            expect(item).to_contain_text("Live · Read only")
            expect(item.get_by_role("button", name="Sandbox")).to_have_count(0)
            item.get_by_role("button", name="Set up connection").click()
            dialog = page.get_by_role("dialog")
            expect(dialog).to_contain_text("IST")
            inputs = dialog.locator('input[type="password"]')
            assert inputs.evaluate_all("els=>els.map(e=>e.name)") == fields
            inputs.last.fill("discard-on-close")
            page.keyboard.press("Escape")
            expect(dialog).to_have_count(0)
            item.get_by_role("button", name="Set up connection").click()
            expect(inputs.last).to_have_value("")
            dialog.get_by_role("button", name="Cancel").click()
        search = page.get_by_role("searchbox", name="Search brokers")
        search.fill("Choice")
        expect(page.get_by_text("No matching profiles.", exact=True)).to_be_visible()
        search.clear()
        page.get_by_role("button", name="All", exact=True).click()
        for name, expected in hosts.items():
            if name in panels:
                initial, tab = panels[name]
                profile(initial).get_by_role("button", name=tab, exact=True).click()
                expect(profile(initial)).to_have_count(0)
            item = card(name) if name == "Synthetic PAPER" else profile(name)
            expect(item).to_have_count(1)
            assert [urlsplit(a.get_attribute("href")).hostname for a in item.locator("a").all()] == expected
            if expected:
                expect(item.locator("img")).to_have_count(1)
            if name in panels:
                item.get_by_role("button", name="Spot testnet" if name.startswith("binance") else "Live · Read only").click()
        for link in page.locator(".broker-setup a").all():
            url = urlsplit(link.get_attribute("href"))
            assert url.scheme == "https" and not url.query and not url.username
            assert link.get_attribute("target") == "_blank" and link.get_attribute("referrerpolicy") == "no-referrer"
            assert set(link.get_attribute("rel").split()) == {"noopener", "noreferrer"}
        expect(card("kite-read").get_by_role("button", name="Connect")).to_be_enabled()
        up = card("upstox-read")
        expect(up.get_by_role("button", name=re.compile(r"^Connect(?: ↗)?$"))).to_have_count(0)
        guide_trigger=up.get_by_role("button",name="Setup guide for upstox-read")
        guide_trigger.press("Enter")
        overlay=page.get_by_role("dialog")
        expect(overlay.get_by_text("Developer apps, create", exact=False)).to_be_visible()
        overlay.get_by_role("button",name="Close").click()
        expect(overlay).to_have_count(0)
        expect(guide_trigger).to_be_focused()
        trigger=up.get_by_role("button",name="Set up connection")
        trigger.press("Enter")
        expect(overlay.locator("code")).to_have_text("https://terminal.invalid/api/v1/broker-connections/upstox/callback")
        overlay.locator("input[name=secret]").fill("discard-this")
        overlay.get_by_role("button",name="Cancel").click()
        expect(overlay).to_have_count(0)
        expect(trigger).to_be_focused()
        up.get_by_role("button", name="Sandbox").click()
        expect(up.locator(".personal-credentials")).to_have_count(0)
        up.get_by_role("button", name="Live · Read only").click()
        trigger.click()
        expect(overlay.locator("input[name=secret]")).to_have_value("")
        for field in ("accountId", "clientId", "secret"):
            overlay.locator(f"input[name={field}]").fill("SAMPLE12345")
        overlay.locator("input[name=expires]").fill(page.evaluate("new Date(Date.now()+86400000).toISOString().slice(0,16)"))
        overlay.get_by_role("checkbox").check()
        overlay.get_by_role("button", name="Save securely").click()
        expect(up.get_by_text("Manage saved credentials")).to_be_visible()
        expect(page.locator("input[name=secret]")).to_have_count(0)
        page.locator(".team-access summary").click()
        page.get_by_role("button", name="Create invite link").click()
        expect(page.get_by_role("link", name="Share by email")).to_be_visible()
        assert page.get_by_label("Private invitation link").input_value().startswith("https://terminal.invalid/integrations#join=")
        assert page.evaluate("window.changes") == ["save","invite"]
        assert page.evaluate("localStorage.length + sessionStorage.length") == 0
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.get_by_role("button", name="Crypto", exact=True).click()
        expect(up).to_have_count(0)
        delta.get_by_role("button",name="Setup guide for Delta India TESTNET").press("Space")
        expect(overlay.get_by_text("Never enter production keys", exact=False)).to_be_visible()
        overlay.get_by_role("button",name="Close").click()
        expect(overlay).to_have_count(0)
        assert delta.evaluate("e=>e.closest('article').parentNode.classList.contains('broker-cards')")
        def environment(label):
            page.get_by_role("group",name="Delta India environments").get_by_role("button",name=label,exact=True).click()
        page.evaluate("draw(true,undefined,'delta-testnet')")
        guide = page.get_by_role("region",name="Guided setup")
        expect(guide).to_be_visible()
        environment("Live · Read only")
        expect(guide).to_have_count(0)
        expect(delta).to_have_count(0)
        live = profile("india-production")
        expect(live).to_have_count(1)
        expect(live.get_by_role("link",name=re.compile("Create read-only key"))).to_have_attribute("href","https://www.delta.exchange/app/account/manageapikeys")
        live.get_by_role("button", name="Set up connection").click()
        expect(overlay.get_by_text("Trading disabled",exact=False).first).to_be_visible()
        expect(overlay.get_by_label("Delta India user ID")).to_be_visible()
        expect(overlay.get_by_label("Live API key")).to_have_attribute("type","password")
        overlay.get_by_label("Live API secret").fill("discard-on-close")
        overlay.get_by_role("button",name="Close").click()
        environment("Testnet")
        expect(guide).to_be_visible()
        page.evaluate("draw(true)")
        expect(guide).to_have_count(0)
        expect(live).to_have_count(0)
        delta.get_by_role("button", name="Connect TESTNET",exact=True).click()
        expect(overlay.get_by_label("TESTNET API Secret")).to_have_value("")
        expect(overlay.get_by_role("button", name="Verify & connect TESTNET")).to_be_disabled()
        overlay.get_by_label("TESTNET API Key").fill("fixture-identifier")
        overlay.get_by_label("TESTNET API Secret").fill("fixture-signing")
        overlay.get_by_role("button", name="Verify & connect TESTNET").click()
        show = delta.get_by_role("button", name="Show API key", exact=False)
        expect(show).to_be_visible()
        expect(page.locator('input[type="password"]')).to_have_count(0)
        assert page.evaluate("window.reveals") == 0
        key = delta.locator(".broker-key code:visible")
        expect(key).to_contain_text("••••")
        show.click()
        expect(delta.get_by_role("button", name="Hide API key")).to_be_visible()
        assert len(key.inner_text()) == 36
        assert page.evaluate("window.reveals") == 1
        page.keyboard.press("Escape")
        expect(key).to_contain_text("••••")
        assert page.evaluate("localStorage.length + sessionStorage.length") == 0
        page.get_by_role("button", name="All", exact=True).click()
        paper = card("Synthetic PAPER")
        expect(paper.locator("svg.paper-icon")).to_be_visible()
        paper.get_by_role("button",name="Use workspace").click()
        assert page.evaluate("window.selected") == "paper-1"
        switch = page.get_by_role("group", name="Broker layout")
        switch.get_by_role("button", name="List").click()
        expect(page.locator(".broker-list")).to_have_count(1)
        assert page.evaluate('localStorage.getItem("tradeastra.brokers.view")') == "list"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert paper.bounding_box()["y"] > delta.bounding_box()["y"]
        expect(page.locator(".broker-list > article").last).to_contain_text("Synthetic PAPER")
        switch.get_by_role("button", name="Grid").click()
        expect(page.locator(".broker-cards > article").last).to_contain_text("Synthetic PAPER")
        # Check the exposure deadline without waiting on the wall clock.
        page.clock.install()
        show.click()
        expect(delta.get_by_role("button", name="Hide API key")).to_be_visible()
        page.clock.fast_forward(15001)
        expect(key).to_contain_text("••••")
        show.click()
        expect(delta.get_by_role("button", name="Hide API key")).to_be_visible()
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        expect(key).to_contain_text("••••")
        page.evaluate("window.delay=true")
        show.click()
        page.wait_for_function("window.reveals===4")
        page.evaluate("draw(true,'paper-1')")
        expect(paper.get_by_role("button",name="Selected")).to_be_disabled()
        page.evaluate("window.finish()")
        expect(show).to_be_visible()
        expect(key).to_contain_text("••••")
        page.evaluate("draw(false)")
        expect(delta).to_have_count(0)
        expect(page.locator(".broker-key")).to_have_count(0)
        expect(page.locator('input[type="password"]')).to_have_count(0)
        limited = card("Delta Exchange India · TESTNET")
        expect(limited.locator(".broker-setup a")).to_have_count(2)
        limited.get_by_role("button",name="Setup guide for Delta India TESTNET").press("Enter")
        expect(overlay.get_by_text("This session cannot link", exact=False)).to_be_visible()
        overlay.get_by_role("button",name="Close").click()
        assert page.evaluate("window.commands") == []
        # Gated profiles omitted: no signup fields or activation, only explicit removal for
        # own pre-existing saved records even when viewer/protected storage has been disabled.
        page.evaluate("dormantFixture('owner-one',['groww-read','breeze-read','india-production'])")
        dormant = page.get_by_role("region", name="Unavailable saved broker connections")
        expect(dormant).to_be_visible()
        expect(dormant.get_by_role("button", name="Remove credentials")).to_have_count(3)
        expect(dormant.locator("input,form")).to_have_count(0)
        expect(page.get_by_role("group", name="Delta India environments")).to_have_count(0)
        expect(profile("groww-read")).to_have_count(0)
        expect(profile("breeze-read")).to_have_count(0)
        expect(profile("india-production")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        dormant.get_by_role("button",name="Remove credentials").first.click() # native default-dismiss
        assert page.evaluate("window.forgets.length") == 0
        page.once("dialog", lambda d: d.accept())
        dormant.locator(".personal-credentials").filter(has=page.get_by_role("heading",name="Groww",exact=True)).get_by_role("button",name="Remove credentials").click()
        expect(dormant.get_by_role("button",name="Remove credentials")).to_have_count(2)
        assert page.evaluate("window.forgets.map(f=>f.environment)") == ["groww-read"]
        page.evaluate("dormantFixture('owner-two',[])")
        expect(dormant).to_have_count(0)
        page.evaluate("dormantFixture('unknown-directory',['groww-read'],undefined,true,true)")
        expect(dormant).to_have_count(0)
        expect(profile("groww-read")).to_have_count(0)
        page.evaluate("dormantFixture('no-account',['groww-read'],['catalog.read'])")
        expect(dormant).to_have_count(0)
        page.evaluate("dormantFixture('no-catalog',['groww-read'],['account.read'],false,true)")
        expect(dormant).to_have_count(0)
        expect(profile("groww-read")).to_have_count(0)
        expect(page.get_by_role("group", name="Delta India environments")).to_have_count(0)
        page.evaluate("dormantFixture('logout',['groww-read'],[])")
        expect(dormant).to_have_count(0)
        assert page.evaluate("window.forgets.length") == 1
        print(f"{width}px passed")
        page.close()
    browser.close()
