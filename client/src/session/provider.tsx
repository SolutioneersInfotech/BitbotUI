import {createContext,useContext,useEffect,useState,useSyncExternalStore} from "react";
import {QueryClientProvider,useQuery} from "@tanstack/react-query";
import {Workspace} from "./workspace";
import {RiskStream} from "./risk-stream";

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
    if(!ready)return <main><h1>Workspace</h1><p role="status">{state.phase==="pending"?"Checking session…":"Session unavailable."}</p>
        {state.phase!=="pending"&&<a href="/api/v1/auth/login">Sign in</a>}</main>;
    return <main><h1>Workspace</h1>
        <label>Organization <select value={state.session!.tenantId} onChange={e=>act(workspace.switchTenant(e.target.value))}>
            {(tenants.data?.items??[]).map(t=><option key={t.tenantId} value={t.tenantId}>{t.displayName}</option>)}</select></label>
        <label>Paper account <select value={state.scope?.accountId??""} onChange={e=>{
            const account=accounts.data?.items.find(a=>a.scope.accountId===e.target.value);
            if(account)act(workspace.select(account.scope));
        }}><option value="">Select account</option>{(accounts.data?.items??[]).map(a=><option key={a.scope.accountId} value={a.scope.accountId}>{a.label}</option>)}</select></label>
        {state.scope&&<p>{capabilities.isPending?"Loading capabilities…":capabilities.isError?"Capabilities unavailable.":capabilities.data?.items.length+" available capabilities"}</p>}
        <p>Legacy private screens are unavailable in this session profile.</p>
        <button onClick={()=>act(workspace.revoke())}>Sign out</button>
        {(error||tenants.isError||accounts.isError)&&<p role="alert">{error||"Workspace data unavailable."}</p>}
    </main>;
}
