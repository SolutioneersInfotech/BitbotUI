"""Run from repository root. Mount the real dashboard with deterministic query transitions."""
import json
import os
import subprocess
from playwright.sync_api import sync_playwright

bundle = json.loads(subprocess.check_output(["node", "--input-type=module"], text=True, input=r"""
import {build} from "esbuild";
const result=await build({bundle:true,write:false,outfile:"dashboard.js",jsx:"automatic",
 define:{"import.meta.env":JSON.stringify({VITE_B15_STANDARD:"1",VITE_B04_SESSION_API:"1"}),"process.env.NODE_ENV":'"production"'},
 plugins:[{name:"fixtures",setup(b){
  b.onResolve({filter:/^(?:\.\.?\/provider|@tanstack\/react-query)$/},args=>({path:args.path,namespace:"mock"}));
  b.onLoad({filter:/.*/,namespace:"mock"},()=>({contents:`
    const snapshot={}; const session={workspace:{snapshot:()=>snapshot,viewKey:k=>[k],onReset:()=>()=>{},queries:{refetchQueries(){}}},
      stream:{delivery:{prioritize(){},snapshot:()=>snapshot,listen:()=>()=>{},requestTestnet(){}}}};
    export const useSessionFoundation=()=>session;
    export class QueryClient {}
    export const useQuery=({queryKey})=>window.queries[queryKey[0]]??{isSuccess:false,isFetching:false,isError:false};
  `}));
 }}],
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import {flushSync} from "react-dom";
 import "./client/src/components/terminal/tokens.css";
 import "./client/src/components/terminal/standard.css";
 import "./client/src/components/terminal/desk.css";
 import MarketView from "./client/src/session/market-view";
 import Bots from "./client/src/session/testnet-bots";
 import Integrations from "./client/src/session/integrations";
 const root=createRoot(document.querySelector("main"));
 const start=Date.now()-7000;
 window.refresh=([index,fetching,route])=>{
  const verifiedAt=new Date(start+1000*index).toISOString();
  const query=data=>({data,dataUpdatedAt:Date.now(),isStale:route==="markets"&&fetching,isSuccess:true,isFetchedAfterMount:true,isFetching:fetching,fetchStatus:fetching?"fetching":"idle"});
  const instruments=[{id:"84",symbol:"BTCUSD"}];
  const item={id:"bot-001",revision:"1",instrumentId:"84",symbol:"BTCUSD"};
  const news={state:"available",source:"NewsAPI",observedAt:start,items:[{url:"https://example.invalid/news",title:"Fixture article",source:"Fixture",publishedAt:verifiedAt}]};
  window.queries={
   "delta-public":query({quotes:[{symbol:"BTCUSD",price:"123",at:start,volume:null,change:null}]}),
   "bars:BTCUSD:5m":query({bars:[]}),
   "market-intelligence":query({news,technicalState:"unavailable"}),
   "testnet-execution":query({armed:false}),
   "futures:PAPER:testnet-broker":query({enrolled:true,state:"connected",positions:[],orders:[],fills:[],balances:[],pnl:{},instruments,lastError:null,lastVerifiedAt:verifiedAt}),
   "futures:PAPER:testnet-lifecycle":query({items:[{...item,verifiedAt,snapshotFresh:true,generation:"1",lifecycle:"stopped",
    confirmedLots:"0",reason:"flat",actions:["archive"]}]}),
   "futures:PAPER:testnet-bots":query({brokerState:"connected",instruments,strategies:[],frames:[],
    items:[{...item,state:"stopped",lastSignal:null,lastError:null,strategyId:"Trend Rider",frame:"1h",pnl:{realized:"0",unrealized:"0"},orders:[],fills:[],activity:[]}]})
  };
  flushSync(()=>root.render(route==="markets"?<MarketView screen choice={{mode:"testnet",provider:"delta-india"}}/>:route==="integrations"?<Integrations/>:<Bots/>));
 };
 `}});
console.log(JSON.stringify(Object.fromEntries(result.outputFiles.map(f=>[f.path.split(".").pop(),f.text]))));
"""))

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"))
    for width in (390, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900})
        page.set_default_timeout(2000)
        page.route("**/*", lambda route: route.fulfill(body='<main class="terminal-shell atlas"></main>', content_type="text/html"))
        page.goto("https://terminal.invalid/Automation-page?mode=testnet")
        page.clock.set_fixed_time(1767225600)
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
                    page.evaluate("args=>refresh(args)", [index + int(opened)*3 + int(not fetching), fetching])
                    assert "Delta Exchange India · TESTNET" in page.locator(".broker-context").inner_text()
                    assert "Last verified" not in page.locator(".broker-context").inner_text()
                    assert page.locator(".broker-notice .broker-verified").inner_text() == "Verified"
                    assert node.evaluate("el=>el.isConnected")
                    assert card.locator("details").evaluate("el=>el.open") == opened
                    assert card.get_by_role("button", name="Start", exact=True).is_disabled() == fetching
                    if opened:
                        assert card.get_by_role("button", name="Archive", exact=True).is_enabled()
                        assert card.get_by_role("button", name="Delete", exact=True).is_disabled()
                    assert card.bounding_box() == bounds
        for route, name in [("markets", "Market screener"), ("integrations", "TESTNET instruments")]:
            page.evaluate("route=>refresh([3,false,route])", route)
            if route == "markets":
                page.get_by_label("Search markets").fill("BTC")
                article = page.locator(".ta-intelligence article").element_handle()
            table = page.locator(".ta-scroll") if route == "markets" else page.get_by_role("region", name=name, exact=True)
            original = table.element_handle()
            bounds = table.bounding_box()
            table.evaluate("el=>el.scrollLeft=el.scrollWidth")
            scroll = table.evaluate("el=>el.scrollLeft")
            for index in (3, 4, 5):
                for fetching in (True, False):
                    page.evaluate("args=>refresh(args)", [index + int(not fetching), fetching, route])
                    if route == "markets":
                        assert article.evaluate("el=>el.isConnected")
                    else:
                        assert "Last verified" not in page.locator(".desk-strip").first.inner_text()
                    assert original.evaluate("el=>el.isConnected")
                    assert table.bounding_box() == bounds
                    assert table.evaluate("el=>el.scrollLeft") == scroll
                    if route == "markets":
                        assert page.get_by_label("Search markets").input_value() == "BTC"
        page.close()
    browser.close()
