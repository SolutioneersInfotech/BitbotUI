"""Run from repository root. Mount the real dashboard with deterministic query transitions."""
import json
import subprocess
from playwright.sync_api import sync_playwright

bundle = json.loads(subprocess.check_output(["node", "--input-type=module"], text=True, input=r"""
import {build} from "esbuild";
const result=await build({bundle:true,write:false,outfile:"dashboard.js",jsx:"automatic",
 define:{"import.meta.env":"{}","process.env.NODE_ENV":'"production"'},
 plugins:[{name:"fixtures",setup(b){
  b.onResolve({filter:/^(?:\.\.?\/provider|@tanstack\/react-query)$/},args=>({path:args.path,namespace:"mock"}));
  b.onLoad({filter:/.*/,namespace:"mock"},()=>({contents:`
    const session={workspace:{viewKey:k=>[k],onReset:()=>()=>{},queries:{refetchQueries(){}}},
      stream:{delivery:{snapshot:()=>({}),listen:()=>()=>{},requestTestnet(){}}}};
    export const useSessionFoundation=()=>session;
    export class QueryClient {}
    export const useQuery=({queryKey})=>window.queries[queryKey[0]];
  `}));
 }}],
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import {flushSync} from "react-dom";
 import "./client/src/components/terminal/tokens.css";
 import "./client/src/components/terminal/standard.css";
 import "./client/src/components/terminal/desk.css";
 import Bots from "./client/src/session/testnet-bots";
 const root=createRoot(document.querySelector("main"));
 const start=Date.now()-7000;
 window.refresh=([index,fetching])=>{
  const verifiedAt=new Date(start+1000*index).toISOString();
  const query=data=>({data,isSuccess:true,isFetchedAfterMount:true,isFetching:fetching,fetchStatus:fetching?"fetching":"idle"});
  const instruments=[{id:"84",symbol:"BTCUSD"}];
  const item={id:"bot-001",revision:String(index),instrumentId:"84",symbol:"BTCUSD"};
  window.queries={
   "testnet-execution":query({armed:false}),
   "futures:PAPER:testnet-broker":query({enrolled:true,state:"connected",positions:[],instruments,lastError:null,lastVerifiedAt:verifiedAt}),
   "futures:PAPER:testnet-lifecycle":query({items:[{...item,verifiedAt,snapshotFresh:true,generation:"1",lifecycle:"stopped",
    confirmedLots:"0",reason:"flat",actions:["archive"]}]}),
   "futures:PAPER:testnet-bots":query({brokerState:"connected",instruments,strategies:[],frames:[],
    items:[{...item,state:"stopped",strategyId:"Trend Rider",frame:"1h",pnl:{realized:"0",unrealized:"0"},orders:[],fills:[],activity:[]}]})
  };
  flushSync(()=>root.render(<Bots/>));
  return new Date(verifiedAt).toTimeString().slice(0,8);
 };
 `}});
console.log(JSON.stringify(Object.fromEntries(result.outputFiles.map(f=>[f.path.split(".").pop(),f.text]))));
"""))

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium")
    for width in (390, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900})
        page.set_default_timeout(2000)
        page.route("**/*", lambda route: route.fulfill(body='<main class="terminal-shell atlas"></main>', content_type="text/html"))
        page.goto("https://terminal.invalid/Automation-page?mode=testnet")
        page.add_style_tag(content=bundle["css"])
        page.evaluate(bundle["js"])
        page.evaluate("refresh([0,false])")
        card = page.locator(".bot-card")
        node = card.element_handle(timeout=2000)
        for opened in (False, True):
            if opened:
                card.locator("summary").click()
            bounds = card.bounding_box()
            for index in range(3):
                for fetching in (True, False):
                    stamp = page.evaluate("args=>refresh(args)", [index + int(opened)*3 + int(not fetching), fetching])
                    assert "Verified · Last verified " + stamp in page.locator(".broker-sync-strip").inner_text()
                    assert node.evaluate("el=>el.isConnected")
                    assert card.locator("details").evaluate("el=>el.open") == opened
                    assert card.get_by_role("button", name="Start", exact=True).is_disabled() == fetching
                    if opened:
                        assert card.get_by_role("button", name="Archive", exact=True).is_enabled()
                        assert card.get_by_role("button", name="Delete", exact=True).is_disabled()
                    assert card.bounding_box() == bounds
        page.close()
    browser.close()
