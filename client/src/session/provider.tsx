import {createContext,useContext,useEffect,useState,useSyncExternalStore} from "react";
import {QueryClientProvider,useQuery} from "@tanstack/react-query";
import {Workspace} from "./workspace";
import {RiskStream} from "./risk-stream";
import {TerminalShell} from "@/components/terminal/shell";
import {DataState} from "@/components/terminal/states";
import {useLocation} from "wouter";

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
        <ScopedWorkspace/>
    </QueryClientProvider></Context.Provider>;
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
