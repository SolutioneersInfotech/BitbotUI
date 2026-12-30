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
 window.fixture={workspace:{queries,snapshot:()=>snapshot,viewKey:k=>[k],onReset:()=>()=>{},
  futures:async()=>({testnetBrokerStatus:async()=>({state:"disconnected",enrolled:false})}),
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
        for name, expected in hosts.items():
            expect(card(name)).to_have_count(1)
            assert [urlsplit(a.get_attribute("href")).hostname for a in card(name).locator("a").all()] == expected
        for link in page.locator(".broker-setup a").all():
            url = urlsplit(link.get_attribute("href"))
            assert url.scheme == "https" and not url.query and not url.username
            assert link.get_attribute("target") == "_blank" and link.get_attribute("referrerpolicy") == "no-referrer"
            assert set(link.get_attribute("rel").split()) == {"noopener", "noreferrer"}
        expect(card("kite-read").get_by_role("button", name="Connect")).to_be_enabled()
        up = card("upstox-read")
        expect(up.get_by_role("button", name="Connect")).to_have_count(0)
        up.locator("summary").press("Enter")
        expect(up.get_by_text("Ask your workspace administrator", exact=False)).to_be_visible()
        expect(up.get_by_text("personal API key", exact=False)).to_be_visible()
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
        expect(limited.get_by_text("Ask your workspace administrator", exact=False)).to_be_visible()
        assert page.evaluate("window.commands") == []
        print(f"{width}px passed")
        page.close()
    browser.close()
