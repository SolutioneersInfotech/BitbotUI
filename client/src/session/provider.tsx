import {createContext,lazy,Suspense,useContext,useEffect,useState,useSyncExternalStore} from "react";
import {QueryClientProvider,useQuery} from "@tanstack/react-query";
import {demoEnabled,stagingEnabled} from "./demo-gate";
import {Workspace} from "./workspace";
import {RiskStream} from "./risk-stream";
import {TerminalShell} from "@/components/terminal/shell";
import {DataState} from "@/components/terminal/states";
import {useLocation} from "wouter";

const DemoWorkspace=lazy(()=>import("./demo/workspace").then(module=>({default:module.DemoWorkspace})));

const Context=createContext<{workspace:Workspace;stream:RiskStream}|null>(null);
export function useSessionFoundation(){
    const context=useContext(Context);
    if(!context)throw Error("Session provider required");
    return context;
}

export default function SessionFoundation(){
    const [runtime]=useState(()=>{
        const workspace=new Workspace(location.origin);
        return {workspace,stream:new RiskStream(workspace,location.origin)};
    });
    useEffect(()=>{
        const channel=typeof BroadcastChannel==="undefined"?undefined:new BroadcastChannel("tradeastra-session");
        if(channel)channel.onmessage=()=>{void runtime.workspace.refresh();};
        runtime.workspace.notifySessionChanges(()=>channel?.postMessage("refresh"));
        void runtime.workspace.refresh();
        return ()=>{channel?.close();runtime.workspace.notifySessionChanges();runtime.stream.dispose();runtime.workspace.dispose();};
    },[runtime]);
    return <Context.Provider value={runtime}><QueryClientProvider client={runtime.workspace.queries}>
        {stagingEnabled?<ReviewerSession/>:demoEnabled?<DemoSession/>:<ScopedWorkspace/>}
    </QueryClientProvider></Context.Provider>;
}

const ReviewerPicks=lazy(()=>import("./expert-picks"));
const ReviewerChart=lazy(()=>import("./expert-picks").then(module=>({default:module.PickChartHandoff})));
const ReviewerBots=lazy(()=>import("./bots"));
function ReviewerSession(){
    const [route]=useLocation();
    const {workspace}=useSessionFoundation();
    const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
    const [error,setError]=useState(false);
    async function signIn(){
        try{
            setError(false);
            const response=await fetch("/api/v1/staging/session",{method:"POST",credentials:"same-origin",redirect:"error",
                headers:{"X-TradeAstra-Staging":"1"}});
            if(!response.ok)throw Error();
            await workspace.refresh();
        }catch{setError(true);}
    }
    return <TerminalShell profile="demo"><div className="terminal-page"><h1>TradeAstra · Synthetic PAPER</h1>
        {state.session?<Suspense fallback={<DataState state="loading">Loading bots…</DataState>}>
            {route==="/expert-picks"?<ReviewerPicks key={workspace.viewKey("picks-reviewer").join(":")}/>:route==="/analysis"&&new URLSearchParams(location.search).has("pickId")?<ReviewerChart/>:<ReviewerBots key={workspace.viewKey("reviewer").join(":")}/>}</Suspense>:
        <button className="terminal-button" disabled={state.phase==="pending"} onClick={()=>void signIn()}>Open reviewer workspace</button>}
        {error&&<DataState state="error">Reviewer authorization unavailable.</DataState>}
    </div></TerminalShell>;
}

function DemoSession(){
    const {workspace}=useSessionFoundation();
    const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
    const [error,setError]=useState("");
    const ready=state.phase==="ready"&&state.session?.permissions.includes("research.read");
    const act=(work:()=>Promise<unknown>)=>{setError("");void work().catch(()=>setError("Fixture session unavailable."));};
    return <TerminalShell profile="demo" actions={ready&&<button type="button" className="terminal-button"
        onClick={()=>act(()=>workspace.revoke())}>Sign out</button>}>
        <div className="terminal-page terminal-demo-identity">
            <section aria-label="Synthetic fixture identity" className="terminal-panel flex flex-wrap items-center gap-2">
                <p>Synthetic demo{ready?" · "+(state.session?.userId.endsWith("0002")?"Fixture 1":"Fixture 2"):""}</p>
                <button type="button" className="terminal-button" disabled={state.phase==="pending"}
                  onClick={()=>act(()=>workspace.signInFixture("first"))}>Use fixture 1</button>
                <button type="button" className="terminal-button" disabled={state.phase==="pending"}
                  onClick={()=>act(()=>workspace.signInFixture("second"))}>Use fixture 2</button>
            </section>
            {error&&<DataState state="error">{error}</DataState>}
        </div>
        {ready?<Suspense fallback={<DataState state="loading">Loading demo workspace…</DataState>}>
            <DemoWorkspace key={workspace.viewKey("demo-root").join(":")}/>
        </Suspense>:<div className="terminal-page"><DataState state={state.phase==="pending"?"loading":"unavailable"}>
            {state.phase==="pending"?"Checking authorized scope…":"Select a synthetic fixture to sign in."}
        </DataState></div>}
    </TerminalShell>;
}

function ScopedWorkspace(){
    const {workspace}=useSessionFoundation();
    const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
    const [error,setError]=useState("");
    const ready=state.phase==="ready"&&!!state.session;
    const tenants=useQuery({queryKey:workspace.viewKey("directory"),queryFn:()=>workspace.tenants(),enabled:ready});
    const accounts=useQuery({queryKey:workspace.viewKey("paper-wallets"),queryFn:()=>workspace.accounts("PAPER"),enabled:ready});
    const capabilities=useQuery({queryKey:workspace.viewKey("verified-capabilities"),queryFn:()=>workspace.capabilities(),enabled:!!state.scope});
    const act=(call:Promise<unknown>)=>{setError("");void call.catch(()=>setError("Workspace operation unavailable."));};
    const [path] = useLocation();
    return <TerminalShell profile="session" actions={ready && (
        <button className="terminal-button" type="button" onClick={()=>act(workspace.revoke())}>Sign out</button>
    )}>
        <div className="terminal-page space-y-5">
            <header><h1>Workspace</h1><p>Paper account access</p></header>
            {path !== "/" ? <div className="terminal-panel">
                <DataState state="unavailable">This route requires a capability that is unavailable in the session profile.</DataState>
            </div> : !ready ? <section className="terminal-panel space-y-4">
                <DataState state={state.phase==="pending" ? "loading" : "unavailable"}>
                    {state.phase==="pending" ? "Checking session…" : "Session unavailable."}
                </DataState>
                {state.phase!=="pending" && <a className="terminal-button" href="/api/v1/auth/login">Sign in</a>}
            </section> : <section className="terminal-panel space-y-4" aria-label="Account scope">
                <label className="grid max-w-sm gap-2">Organization
                    <select className="terminal-button" value={state.session!.tenantId} onChange={e=>act(workspace.switchTenant(e.target.value))}>
                        {(tenants.data?.items??[]).map(t=><option key={t.tenantId} value={t.tenantId}>{t.displayName}</option>)}
                    </select>
                </label>
                <label className="grid max-w-sm gap-2">Paper account
                    <select className="terminal-button" value={state.scope?.accountId??""} onChange={e=>{
                        const account=accounts.data?.items.find(a=>a.scope.accountId===e.target.value);
                        if(account)act(workspace.select(account.scope));
                    }}>
                        <option value="">Select account</option>
                        {(accounts.data?.items??[]).map(a=><option key={a.scope.accountId} value={a.scope.accountId}>{a.label}</option>)}
                    </select>
                </label>
                {accounts.isPending && <DataState state="loading">Loading paper accounts…</DataState>}
                {accounts.isSuccess && accounts.data.items.length === 0 && <DataState state="empty">No authorized paper accounts.</DataState>}
                {state.scope && (capabilities.isPending ? <DataState state="loading">Loading capabilities…</DataState>
                    : capabilities.isError ? <DataState state="error">Capabilities unavailable.</DataState>
                    : capabilities.data.items.length === 0 ? <DataState state="empty">No enabled capabilities.</DataState>
                    : <p>{capabilities.data.items.length} available capabilities</p>)}
                {(error||tenants.isError||accounts.isError) && <DataState state="error">{error||"Workspace data unavailable."}</DataState>}
            </section>}
        </div>
    </TerminalShell>;
}
