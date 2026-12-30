"""Run from the BitbotUI root. Real dashboard and QueryClient, isolated TESTNET fixtures."""
import json
import subprocess
from playwright.sync_api import sync_playwright, expect

bundle = json.loads(subprocess.check_output(["node", "--input-type=module"], text=True, input=r"""
import {build} from "esbuild";
const result=await build({bundle:true,write:false,outfile:"dashboard.js",jsx:"automatic",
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
 import Bots from "./client/src/session/testnet-bots";
 const queries=new QueryClient({defaultOptions:{queries:{retry:false}}});
 const item={id:"bot-001",revision:"2",instrumentId:"92",symbol:"DOGEUSD"};
 const instruments=[{id:"92",symbol:"DOGEUSD"}];
 let archived=false,stamp=new Date().toISOString();
 window.events=[];
 const status=()=>({enrolled:true,state:"connected",positions:window.positions||[],orders:window.orders||[],fills:[],balances:[],pnl:{},instruments,lastError:null,lastVerifiedAt:stamp});
 const api={
  testnetRefresh:async()=>{events.push("refresh");stamp=new Date().toISOString();return status()},
  testnetBrokerStatus:async()=>status(),
  testnetBotBoard:async()=>({brokerState:"connected",instruments,strategies:[],frames:[],items:archived?[]:[
   {...item,state:"stopped",strategyId:"Trend Rider",frame:"1h",pnl:{realized:"0",unrealized:"0"},orders:[],activity:[],
    fills:Array.from({length:15},(_,i)=>({id:"fixture-"+i,price:"1",size:"1",fee:"0"}))}]}),
  testnetLifecycle:async()=>({items:[{...item,verifiedAt:stamp,snapshotFresh:true,generation:"1",quarantined:true,confirmedLots:null,
   disposition:"owner_flat_attribution_unknown",lifecycle:archived?"archived":"quarantined",archivedAt:archived?stamp:null,
   reason:archived?"archived":window.block||"quarantined",actions:archived||window.block?[]:["archive"]}]}),
  testnetArchive:async(body,key)=>{events.push(body);archived=true;return {id:item.id,disposition:"archive"}}
 };
 const snapshot={};
 window.fixture={workspace:{queries,snapshot:()=>snapshot,viewKey:k=>[k],onReset:()=>()=>{},futures:async()=>api,
  executionStatus:async()=>({armed:false})},stream:{delivery:{snapshot:()=>snapshot,listen:()=>()=>{},requestTestnet(){}}}};
 window.refresh=()=>{stamp=new Date().toISOString();return queries.invalidateQueries()};
 createRoot(document.querySelector("main")).render(<QueryClientProvider client={queries}><Bots/></QueryClientProvider>);
 `}});
console.log(JSON.stringify(Object.fromEntries(result.outputFiles.map(f=>[f.path.split(".").pop(),f.text]))));
"""))

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    for width in (390, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900})
        page.set_default_timeout(4000)
        page.on("pageerror", lambda error: print(error))
        page.route("**/*", lambda r: r.fulfill(body='<main class="terminal-shell atlas"></main>', content_type="text/html"))
        page.goto("https://terminal.invalid/Automation-page")
        page.add_style_tag(content=bundle["css"])
        page.evaluate(bundle["js"])
        def button(name):
            return page.get_by_role("button", name=name, exact=True)
        archive = button("Archive bot")
        expect(archive).to_be_enabled()
        expect(page.locator(".desk-counts")).to_contain_text("1 quarantined")
        for name in ("Start", "Resume", "Delete", "Reconcile"):
            expect(button(name)).to_have_count(0)
        for layout in ("Grid", "List"):
            button(layout).click()
            card = page.locator(".bot-card").element_handle()
            bounds = card.bounding_box()
            for _ in range(3):
                page.evaluate("refresh()")
                expect(archive).to_be_enabled()
                assert card.evaluate("el=>el.isConnected") and card.bounding_box() == bounds
        page.evaluate("block='invalid_disposition';refresh()")
        expect(page.get_by_text("Ask an administrator", exact=False)).to_be_visible()
        expect(archive).to_have_count(0)
        page.evaluate("block='';refresh()")
        archive.click()
        expect(page.get_by_role("dialog")).to_contain_text("Historical fill attribution remains unresolved")
        expect(page.get_by_role("dialog")).to_contain_text("verified flat")
        expect(page.get_by_role("dialog").locator("input")).to_have_count(0)
        assert page.evaluate("events") == ["refresh"]
        for field, fact, message in [("positions", {"size": "-1"}, "remaining positions"), ("orders", {"id": "other"}, "open orders across")]:
            page.evaluate("([key, value])=>{window[key]=[value];return refresh()}", [field, fact])
            expect(button("Confirm archive")).to_be_disabled()
            expect(page.get_by_role("dialog")).to_contain_text(message)
            page.evaluate("key=>{window[key]=[];return refresh()}", field)
            expect(button("Confirm archive")).to_be_enabled()
        button("Confirm archive").click()
        expect(page.get_by_text("Archived · Quarantined", exact=True)).to_be_visible()
        expect(button("List")).to_have_attribute("aria-pressed", "true")
        page.locator(".bot-card summary").click()
        expect(page.get_by_text("fixture-14", exact=True)).to_be_visible()
        assert page.evaluate("events") == ["refresh",dict(id="bot-001",revision="2",generation="1",confirmation="archive")]
        print(width, "passed")
        page.close()
    browser.close()
