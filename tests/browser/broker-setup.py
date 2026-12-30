"""Exercise the real Integrations cards with local discovery and no external requests."""
import json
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
 window.changes=[];
 const team={role:"owner",members:[],invitations:[],saved:[],protectedStorage:true,invited:false};
 window.fixture={workspace:{queries,snapshot:()=>snapshot,viewKey:k=>[k],onReset:()=>()=>{},
  futures:async()=>({testnetBrokerStatus:async()=>({state:"disconnected",enrolled:false})}),
  team:async()=>({...team}),
  changeAccess:async body=>{
   changes.push(body.action);
   if(body.action==="invite")return {token:crypto.randomUUID().replaceAll("-","")+"a".repeat(11)};
   if(body.action==="save"){
    if(body.environment!=="upstox-read"||!body.credentials.secret||!body.consent)throw Error();
    team.saved=[{environment:body.environment,revision:crypto.randomUUID()}];
   }
   return {};
  },
  brokerCommand:()=>window.commands.push("connect")},
  stream:{delivery:{snapshot:()=>snapshot,listen:()=>()=>{},requestTestnet(){}}}};
 const profiles=["upstox-read","upstox-sandbox","kite-read","dhan-read","dhan-sandbox","angel-read","fyers-read",
  "bybit-testnet","binance-spot-testnet","binance-usdm-demo","unknown-read"].map(environment=>{
  const read=environment.endsWith("-read"),crypto=!read&&!environment.endsWith("-sandbox");
  return {label:environment,environment,provider:environment.split("-")[0],markets:[crypto?"crypto":"NSE"],
   execution:false,synthetic:false,mode:read?"READ_ONLY":"SANDBOX",access:read?"production-read":crypto?"testnet":"sandbox",
   enabled:environment==="kite-read"?["balances"]:[],connection:"disconnected"};
 });
 const selection={profiles,active:{mode:"paper"},testnet:true,discover:true,directory:{isSuccess:true},options:[]};
 const root=createRoot(document.querySelector("main"));
 window.draw=testnet=>root.render(<QueryClientProvider client={queries}><BrokerDirectory selection={{...selection,testnet}}/></QueryClientProvider>);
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
    "fyers-read": ["fyers.in", "fyers.in"],
    "bybit-testnet": ["testnet.bybit.com"] * 2,
    "binance-spot-testnet": ["testnet.binance.vision"],
    "binance-usdm-demo": ["demo.binance.com"],
    "Choice Broking": ["choiceindia.com", "finx.choiceindia.com"],
    "unknown-read": [],
    "Synthetic PAPER": [],
}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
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
        for name, expected in hosts.items():
            if name in panels:
                initial, tab = panels[name]
                profile(initial).get_by_role("button", name=tab, exact=True).click()
                expect(profile(initial)).to_have_count(0)
            item = card(name) if name in ["Choice Broking", "Synthetic PAPER"] else profile(name)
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
        expect(up.get_by_role("button", name="Connect")).to_have_count(0)
        up.locator(".broker-setup summary").press("Enter")
        expect(up.get_by_text("Developer apps, create", exact=False)).to_be_visible()
        up.locator(".personal-credentials summary").press("Enter")
        expect(up.locator("code")).to_have_text("https://terminal.invalid/api/v1/broker-connections/upstox/callback")
        up.locator("input[name=secret]").fill("discard-this")
        up.get_by_role("button", name="Sandbox").click()
        expect(up.locator(".personal-credentials")).to_have_count(0)
        up.get_by_role("button", name="Live · Read only").click()
        up.locator(".personal-credentials summary").click()
        expect(up.locator("input[name=secret]")).to_have_value("")
        for field in ("accountId", "clientId", "secret"):
            up.locator(f"input[name={field}]").fill("SAMPLE12345")
        up.locator("input[name=expires]").fill(page.evaluate("new Date(Date.now()+86400000).toISOString().slice(0,16)"))
        up.get_by_role("checkbox").check()
        up.get_by_role("button", name="Save securely").click()
        expect(up.get_by_text("Manage saved credentials")).to_be_visible()
        expect(up.locator("input[name=secret]")).to_have_count(0)
        page.locator(".team-access summary").click()
        page.get_by_role("button", name="Create invite link").click()
        expect(page.get_by_role("link", name="Share by email")).to_be_visible()
        assert page.get_by_label("Private invitation link").input_value().startswith("https://terminal.invalid/integrations#join=")
        assert page.evaluate("window.changes") == ["save","invite"]
        assert page.evaluate("localStorage.length + sessionStorage.length") == 0
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.get_by_role("button", name="Crypto", exact=True).click()
        expect(up).to_have_count(0)
        delta.locator("summary").press("Space")
        expect(delta.get_by_text("Never enter production keys", exact=False)).to_be_visible()
        expect(delta.get_by_role("button", name="Verify & connect TESTNET")).to_be_disabled()
        page.evaluate("draw(false)")
        expect(delta).to_have_count(0)
        expect(page.locator('input[type="password"]')).to_have_count(0)
        limited = card("Delta Exchange India · TESTNET")
        expect(limited.locator(".broker-setup a")).to_have_count(2)
        limited.locator("summary").press("Enter")
        expect(limited.get_by_text("This session cannot link", exact=False)).to_be_visible()
        assert page.evaluate("window.commands") == []
        print(f"{width}px passed")
        page.close()
    browser.close()
