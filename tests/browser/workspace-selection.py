"""Exercise the standard selection hook with React Query and delayed local discovery."""
import subprocess
from playwright.sync_api import sync_playwright, expect

script = subprocess.check_output(["node", "--input-type=module"], text=True, input=r"""
import {build} from "esbuild";
const bundle=await build({write:false,bundle:true,jsx:"automatic",stdin:{loader:"jsx",resolveDir:process.cwd(),contents:`
 import {createRoot} from "react-dom/client";
 import {QueryClient,QueryClientProvider} from "@tanstack/react-query";
 import {useWorkspaceSelection} from "./client/src/session/use-workspace-selection";
 const cache=new QueryClient({defaultOptions:{queries:{retry:false}}});
 const root=createRoot(document.querySelector("main"));
 const board={instruments:[{id:"coin",market:"crypto"}],brokers:[{provider:"mock",environment:"PAPER",mode:"PAPER",
    execution:true,synthetic:true,accounts:[{id:"wallet",virtual:true,label:"Wallet"}],label:"Mock",markets:["crypto"],instruments:["coin"]}]};
 function Session({tenant}){
    const state=useWorkspaceSelection({
      snapshot:()=>({session:{permissions:["bot.manage","account.read","audit.read"],tenantId:tenant,userId:"u"}}),
      viewKey:k=>[tenant,k],
      futures:async()=>({botBoard:async()=>board,testnetBrokerStatus:()=>new Promise(resolve=>window.reply=resolve)})
    },true);
    if(state.pending)return <p>Discovering</p>;
    return <section><b>{state.active.mode}</b>{state.options.map(o=><button key={o.id} onClick={()=>state.select(o.id)}>{o.mode}</button>)}</section>
 }
 window.mount=tenant=>{
    window.reply=null;
    root.render(<QueryClientProvider client={cache}><Session key={tenant} tenant={tenant}/></QueryClientProvider>);
 };
 window.update=(tenant,state)=>cache.setQueryData([tenant,"futures:PAPER:testnet-broker"],statusOf(state));
 function statusOf(state){return {mode:"TESTNET",provider:"delta-india",environment:"india-testnet",state,
    enrolled:state!=="disconnected",lastVerifiedAt:new Date().toISOString(),lastError:null};}
 window.finish=()=>window.reply(statusOf("connected"));
 `}});
console.log(bundle.outputFiles[0].text);
""")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page()
    page.route("**/*", lambda r: r.fulfill(content_type="text/html", body="<main></main>"))
    page.goto("https://terminal.invalid/portfolio?mode=paper")
    page.evaluate(script)
    active = page.locator("b")

    def discover(tenant, expected):
        page.evaluate("tenant=>mount(tenant)", tenant)
        page.wait_for_function("!!window.reply")
        expect(page.locator("main")).to_have_text("Discovering")
        page.evaluate("finish()")
        expect(active).to_have_text(expected)

    discover("one", "testnet")
    node = active.element_handle()
    page.evaluate("update('one','error')")
    expect(page.get_by_role("button", name="testnet")).to_have_count(0)
    expect(active).to_have_text("testnet")
    assert node.evaluate("node=>node.isConnected")
    page.evaluate("update('one','connected')")
    page.get_by_role("button", name="paper").click()
    page.evaluate("history.pushState({},'', '/risk?mode=testnet')")
    expect(active).to_have_text("paper")
    discover("two", "testnet")
    page.evaluate("update('two','disconnected')")
    expect(active).to_have_text("paper")
    discover("one", "paper")
    browser.close()
