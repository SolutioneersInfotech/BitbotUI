import {AskAstra} from "./ask-astra";
import {marketNewsScope} from "./market-news-navigation";
import {invitation} from "./access-model";
import {useWorkspaceSelection} from "./use-workspace-selection";
import {NotificationCentre} from "./notification-centre";
import {OnboardingGuide} from "./onboarding-guide";
import {notificationAccess,workspaceAccess} from "./runtime-profile";
import "./terminal-standard.css";
import {ShieldCheck,ShieldAlert,WifiOff,LogIn,ArrowRight,RefreshCw} from "lucide-react";
import {Launch} from "@/components/terminal/launch";
import {Ticker} from "./ticker";
import {recoveryLink} from './standard-routes';
import {allowExplicitSignIn,canAutoRedirect,clearAuthStorage,clearRedirectGuard,consumeReturnTo,isExplicitlySignedOut,INTERACTIVE_LOGIN_PATH,LOGIN_PATH,markExplicitSignOut,readAuthError,recordAutoRedirect,saveReturnTo,SIGNED_OUT_KEY,SIGNED_OUT_PATH} from './auth-guard';
import {createContext,lazy,Suspense,useContext,useEffect,useRef,useState,useSyncExternalStore} from "react";
import {flushSync} from "react-dom";
import {QueryClientProvider,useQuery} from "@tanstack/react-query";
import {demoEnabled,stagingEnabled,standardEnabled,standardRequested} from "./demo-gate";
import {Workspace} from "./workspace";
import {RiskStream} from "./risk-stream";
import {TerminalShell,TradeAstraMark} from "@/components/terminal/shell";
import {DataState} from "@/components/terminal/states";
import {Link,useLocation} from "wouter";

const Landing=lazy(()=>import("./landing"));
const StandardWorkspace=lazy(()=>import("./standard-workspace"));
const DemoWorkspace=lazy(()=>import("./demo/workspace").then(module=>({default:module.DemoWorkspace})));

const Context=createContext<{workspace:Workspace;stream:RiskStream}|null>(null);
export function useSessionFoundation(){
    const context=useContext(Context);
    if(!context)throw Error("Session provider required");
    return context;
}

export default function SessionFoundation(){
    if(standardRequested&&!standardEnabled)return <TerminalShell profile="session"><div className="terminal-page"><DataState state="unavailable">Normal workspace requires HTTPS and separate normal/reviewer configuration.</DataState></div></TerminalShell>;
    return <SessionRuntime/>;
}
function SessionRuntime(){
    const [runtime]=useState(()=>{
        const workspace=new Workspace(location.origin);
        return {workspace,stream:new RiskStream(workspace,location.origin)};
    });
    const [restoring,setRestoring]=useState(false);
    useEffect(()=>{
        const channel=typeof BroadcastChannel==="undefined"?undefined:new BroadcastChannel("tradeastra-session");
        const boundaryKey="ta.auth.sessionBoundary";
        let epoch=0,disposed=false;
        if(channel)channel.onmessage=()=>{void runtime.workspace.refresh(true);};
        const storage=(event:StorageEvent)=>{
            if(standardEnabled&&(event.key===SIGNED_OUT_KEY&&event.newValue==="1"||event.key===boundaryKey&&event.newValue))void runtime.workspace.refresh(true);
        };
        // A cached document may miss cross-tab revocations while frozen. Hide
        // the protected subtree before it is saved; revalidate before revealing.
        const hide=(event:PageTransitionEvent)=>{
            if(!standardEnabled||!event.persisted)return;
            ++epoch;flushSync(()=>setRestoring(true));
        };
        const show=(event:PageTransitionEvent)=>{
            if(!standardEnabled||!event.persisted)return;
            const cut=++epoch;flushSync(()=>setRestoring(true));
            void runtime.workspace.refresh(true).finally(()=>{if(!disposed&&cut===epoch)setRestoring(false);});
        };
        window.addEventListener("storage",storage);
        window.addEventListener("pagehide",hide);
        window.addEventListener("pageshow",show);
        runtime.workspace.notifySessionChanges(()=>{
            if(channel)channel.postMessage("refresh");
            else if(standardEnabled)try{localStorage.setItem(boundaryKey,crypto.randomUUID());}catch{/* Storage may be blocked. */}
        });
        void runtime.workspace.refresh();
        return ()=>{
            disposed=true;window.removeEventListener("storage",storage);window.removeEventListener("pagehide",hide);window.removeEventListener("pageshow",show);
            channel?.close();runtime.workspace.notifySessionChanges();runtime.stream.dispose();runtime.workspace.dispose();
        };
    },[runtime]);
    return <Context.Provider value={runtime}><QueryClientProvider client={runtime.workspace.queries}>
        {stagingEnabled?<ReviewerSession/>:demoEnabled?<DemoSession/>:standardEnabled?<StandardSessionGate restoring={restoring}/>:<ScopedWorkspace/>}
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

function AuthGateFrame({children,title,message,kind}:{children:React.ReactNode;title:string;message:string;kind:"forbidden"|"unavailable"|"anonymous"}){
    const Icon=kind==="forbidden"?ShieldAlert:kind==="unavailable"?WifiOff:LogIn;
    return <main className="terminal-auth astra-auth">
        <div className="astra-auth-brand"><TradeAstraMark/></div>
        <section className="astra-auth-card" aria-labelledby="astra-auth-title">
            <div className="astra-auth-symbol" data-kind={kind}><Icon size={27} aria-hidden/></div>
            <h1 id="astra-auth-title">{title}</h1>
            <p className="astra-auth-message" role="status">{message}</p>
            <div className="astra-auth-actions">{children}</div>
        </section>
        <footer className="astra-auth-footer"><ShieldCheck size={15} aria-hidden/> Secure workspace authentication</footer>
    </main>;
}

function StandardSessionGate({restoring}:{restoring:boolean}){
    const {workspace}=useSessionFoundation();
    const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
    const [,setLocation]=useLocation();
    const [signingOut,setSigningOut]=useState(false);
    const [loopBlocked,setLoopBlocked]=useState(false);
    const [inviteFailed,setInviteFailed]=useState(false);
    const [inviteBusy,setInviteBusy]=useState(false);
    const inviteInFlight=useRef(false);
    const [signOutFailed,setSignOutFailed]=useState(false);
    const authError=readAuthError(typeof window!=="undefined"?window.location.search:"");
    const recovery=recoveryLink(import.meta.env.VITE_OIDC_ISSUER);
    const signedOut=isExplicitlySignedOut(window.location.search);
    const enteredWorkspace=useRef(false);
    const landing=state.phase==="anonymous"&&window.location.pathname==="/"&&!window.location.search&&!invitation()&&!signedOut&&!enteredWorkspace.current;

    useEffect(()=>{
        if(signingOut||signOutFailed||restoring)return;
        if(state.phase==="ready"&&state.session){
            enteredWorkspace.current=true;
            if(signedOut)return;
            clearRedirectGuard();
            const returnTo=consumeReturnTo();
            const current=window.location.pathname+window.location.search+window.location.hash;
            if(returnTo&&returnTo!==current){
                setLocation(returnTo,{replace:true});
            }
            return;
        }
        if(state.phase==="anonymous"){
            if(landing)return;
            if(inviteFailed||authError||isExplicitlySignedOut(window.location.search)){
                setLoopBlocked(true);
                return;
            }
            if(!canAutoRedirect()){
                setLoopBlocked(true);
                return;
            }
            setLoopBlocked(false);
            const token=invitation();
            if(token){void followInvite(token,LOGIN_PATH);return;}
            saveReturnTo(window.location.pathname+window.location.search+window.location.hash);
            recordAutoRedirect();
            window.location.assign(LOGIN_PATH);
        }
    },[state.phase,state.session,signingOut,signOutFailed,restoring,signedOut,authError,inviteFailed,setLocation,landing]);

    async function followInvite(token:string,login:string){
        if(inviteInFlight.current)return;
        inviteInFlight.current=true;setInviteBusy(true);
        try{
            await workspace.stageInvite(token);
            history.replaceState(null,"","/integrations");
            saveReturnTo("/integrations");
            recordAutoRedirect();
            window.location.assign(login);
        }catch{setInviteFailed(true);setLoopBlocked(true);}
        finally{inviteInFlight.current=false;setInviteBusy(false);}
    }
    async function handleSignOut(){
        // Mark before broadcasting the revoked session, so other open tabs do
        // not use the still-active issuer SSO session to recreate it.
        markExplicitSignOut();
        clearAuthStorage();
        setSigningOut(true);
        setSignOutFailed(false);
        try{
            if(!workspace.snapshot().session && await workspace.confirmRevoked()){
                window.location.replace(SIGNED_OUT_PATH);
                return;
            }
            if(workspace.snapshot().phase!=="ready")throw Error("Session revocation unavailable");
            try{await workspace.revoke();}
            catch{
                if(!await workspace.confirmRevoked())throw Error("Session still active or unavailable");
            }
            window.location.replace(SIGNED_OUT_PATH);
        }catch{
            setSignOutFailed(true);
            setSigningOut(false);
        }
    }

    if(signingOut){
        return <Launch message="Signing out…"/>;
    }
    if(signOutFailed||signedOut&&state.phase==="ready"){
        return <AuthGateFrame kind="unavailable" title="Sign-out not confirmed" message="TradeAstra could not confirm session revocation. Retry sign-out before leaving this browser.">
            <button type="button" className="astra-auth-primary" onClick={()=>void handleSignOut()}>Retry sign-out <RefreshCw size={17} aria-hidden/></button>
        </AuthGateFrame>;
    }
    if(state.phase==="pending"){
        return <Launch message="Checking session…"/>;
    }
    if(state.phase==="forbidden"){
        return <AuthGateFrame kind="forbidden" title="Workspace access restricted" message="Your account does not have permission to access this workspace. Sign in with an authorized account or contact your workspace administrator.">
            <a className="astra-auth-primary" href={INTERACTIVE_LOGIN_PATH} onClick={()=>allowExplicitSignIn()}>Sign in with a different account <ArrowRight size={17} aria-hidden/></a>
            <button type="button" className="astra-auth-secondary" onClick={()=>void workspace.refresh()}><RefreshCw size={15} aria-hidden/> Retry access</button>
            {recovery&&<a className="astra-auth-recovery" href={recovery} referrerPolicy="no-referrer" rel="noreferrer">Forgot password?</a>}
        </AuthGateFrame>;
    }
    if(state.phase==="unavailable"){
        return <AuthGateFrame kind="unavailable" title="Connection unavailable" message="The workspace session service is temporarily unavailable. Retry the connection before signing in.">
            <button type="button" className="astra-auth-primary" onClick={()=>void workspace.refresh()}><RefreshCw size={17} aria-hidden/> Retry connection</button>
        </AuthGateFrame>;
    }
    if(state.phase==="anonymous"){
        if(landing)return <Suspense fallback={<Launch message="Opening TradeAstra…"/>}><Landing/></Suspense>;
        if(!loopBlocked&&!authError&&!signedOut){
            return <Launch message="Redirecting to sign in…"/>;
        }
        return <AuthGateFrame kind="anonymous" title="Sign in to TradeAstra" message={inviteFailed?"The workspace invitation could not be prepared. You can retry it or sign in normally.":authError??(signedOut?"You have signed out of TradeAstra. Sign in when you are ready.":"Automatic sign-in did not complete. Sign in to continue to your workspace.")}>
            <a className="astra-auth-primary" href={INTERACTIVE_LOGIN_PATH} aria-disabled={inviteBusy||undefined} onClick={e=>{
                if(inviteBusy){e.preventDefault();return;}
                allowExplicitSignIn();
                const token=invitation();
                if(token&&!inviteFailed){e.preventDefault();void followInvite(token,INTERACTIVE_LOGIN_PATH);return;}
                if(inviteFailed){
                    // Sign in independently of invitation staging. Discard the
                    // fragment before navigation; never persist the invite token.
                    const destination=window.location.pathname+window.location.search;
                    history.replaceState(history.state,"",destination);
                    saveReturnTo(destination);
                }
            }}>{inviteFailed?"Sign in without invitation":"Sign in"} <ArrowRight size={17} aria-hidden/></a>
            {inviteFailed&&invitation()&&<button type="button" className="astra-auth-secondary" disabled={inviteBusy}
                onClick={()=>{const token=invitation();if(token)void followInvite(token,INTERACTIVE_LOGIN_PATH);}}><RefreshCw size={15} aria-hidden/> Retry invitation</button>}
            {!signedOut&&!inviteFailed&&<button type="button" className="astra-auth-secondary" onClick={()=>{clearRedirectGuard();setLoopBlocked(false);void workspace.refresh();}}><RefreshCw size={15} aria-hidden/> Retry</button>}
            {recovery&&<a className="astra-auth-recovery" href={recovery} referrerPolicy="no-referrer" rel="noreferrer">Forgot password?</a>}
        </AuthGateFrame>;
    }
    const checking=state.checking||restoring;
    return <><div data-ta-private-session ref={node=>{if(node)node.inert=!!checking;}} aria-hidden={checking||undefined}
        style={{display:"contents",visibility:checking?"hidden":undefined}}>
        <ScopedWorkspace key={JSON.stringify(workspace.viewKey("standard-session"))} onSignOut={()=>void handleSignOut()} signingOut={signingOut}/>
    </div>{checking&&<Launch message="Verifying your session…" secure/>}</>;
}


function ScopedWorkspace({onSignOut,signingOut=false}:{onSignOut?:()=>void;signingOut?:boolean}={}){
    const {workspace}=useSessionFoundation();
    const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
    const [error,setError]=useState("");

    const ready=state.phase==="ready"&&!!state.session;
    const selection=useWorkspaceSelection(workspace,standardEnabled&&ready);
    const tenants=useQuery({queryKey:workspace.viewKey("directory"),queryFn:()=>workspace.tenants(),enabled:ready});
    const [mode,setMode]=useState<"PAPER"|"BACKTEST">(state.scope?.mode==="BACKTEST"?"BACKTEST":"PAPER");
    const accounts=useQuery({queryKey:workspace.viewKey("directory-wallets:"+mode),queryFn:()=>workspace.accounts(mode),enabled:ready});
    const {stream}=useSessionFoundation();
    // Child bot wallets are also granted accounts. Only the unique broker anchor
    // advertised by discovery may be used when multiple accounts are visible.
    const paperPage=mode==="PAPER"&&accounts.isSuccess&&!accounts.data.nextCursor?accounts.data.items:[];
    const discover=standardEnabled&&ready&&paperPage.length>1&&
        ["stream.read","audit.read","bot.manage","account.read"].every(p=>state.session?.permissions.includes(p));
    const anchors=Array.from(new Set(selection.paperBoard?.brokers.flatMap(b=>b.accounts.map(a=>a.id))));
    const anchor=paperPage.length===1?paperPage[0].scope:
        discover&&anchors.length===1?paperPage.find(a=>a.scope.accountId===anchors[0])?.scope:undefined;
    useEffect(()=>{
        if(standardEnabled&&ready&&anchor?.mode==="PAPER")
            return stream.activate({...anchor,mode:"PAPER"});
    },[stream,ready,state.session,anchor?.mode,anchor?.tenantId,anchor?.accountId]);
    const capabilities=useQuery({queryKey:workspace.viewKey("verified-capabilities"),queryFn:()=>workspace.capabilities(),enabled:!!state.scope});
    const act=(call:Promise<unknown>)=>{setError("");void call.catch(()=>setError("Workspace operation unavailable."));};
    const [path] = useLocation();
    const signOut=ready&&<button className="terminal-button" type="button" disabled={signingOut}
        onClick={()=>onSignOut?onSignOut():act(workspace.revoke())}>Sign out</button>;
    const directory=<div className={standardEnabled&&ready?"b16-directory":"terminal-page space-y-5"}>
            {!standardEnabled&&<header><h1>Workspace</h1><p>Paper account access</p></header>}
            {path !== "/"&&!standardEnabled ? <div className="terminal-panel">
                <DataState state="unavailable">This route requires a capability that is unavailable in the session profile.</DataState>
            </div> : !ready ? <section className="terminal-panel space-y-4">
                <DataState state={state.phase==="pending" ? "loading" : state.phase==="unavailable"?"error":"unavailable"}>
                    {state.phase==="pending" ? "Checking session…" : state.phase==="unavailable"?"Backend or session service unavailable. Retry before signing in.":"Sign in to restore your authorized workspace."}
                </DataState>
                {state.phase!=="pending" && <a className="terminal-button" href="/api/v1/auth/login">Sign in</a>}
                {standardEnabled&&recoveryLink(import.meta.env.VITE_OIDC_ISSUER)&&<a className="terminal-button" href={recoveryLink(import.meta.env.VITE_OIDC_ISSUER)} referrerPolicy="no-referrer" rel="noreferrer">Forgot password? Open secure Auth Service</a>}
                {state.phase==="unavailable"&&<button className="terminal-button" onClick={()=>void workspace.refresh()}>Retry connection</button>}
            </section> : <section className={standardEnabled?"b16-tools":"terminal-panel space-y-4"} aria-label="Account scope">
                <label className="grid max-w-sm gap-2">Organization
                    <select className="terminal-button" value={state.session!.tenantId} onChange={e=>act(workspace.switchTenant(e.target.value))}>
                        {(tenants.data?.items??[]).map(t=><option key={t.tenantId} value={t.tenantId}>{t.displayName}</option>)}
                    </select>
                </label>
                {standardEnabled&&<label className="grid max-w-sm gap-2">Account directory mode<select className="terminal-button" aria-label="Account directory mode" value={mode} onChange={e=>setMode(e.target.value as "PAPER"|"BACKTEST")}><option>PAPER</option><option>BACKTEST</option></select></label>}
                <label className="grid max-w-sm gap-2">Authorized account
                    <select className="terminal-button" value={state.scope?.mode===mode?state.scope.accountId:""} onChange={e=>{
                        const account=accounts.data?.items.find(a=>a.scope.accountId===e.target.value);
                        if(account)act(workspace.select(account.scope));
                    }}>
                        <option value="">Select account</option>
                        {(accounts.data?.items??[]).map(a=><option key={a.scope.accountId} value={a.scope.accountId}>{a.label}</option>)}
                    </select>
                </label>
                {accounts.isPending && <DataState state="loading">Loading accounts…</DataState>}
                {accounts.isSuccess && accounts.data.items.length === 0 && <DataState state="empty">No authorized accounts in this mode.</DataState>}
                {state.scope && (capabilities.isPending ? <DataState state="loading">Loading capabilities…</DataState>
                    : capabilities.isError ? <DataState state="error">Capabilities unavailable.</DataState>
                    : capabilities.data.items.length === 0 ? <DataState state="empty">{standardEnabled?"No scoped spot/data capability grants. Futures availability is discovered separately.":"No enabled capabilities."}</DataState>
                    : <p>{capabilities.data.items.length} available capabilities</p>)}
                {standardEnabled&&<small>Directory only · Workspace selection is in Integrations</small>}
                {(error||tenants.isError||accounts.isError) && <DataState state="error">{error||"Workspace data unavailable."}</DataState>}
            </section>}
        </div>;
    if(!standardEnabled||!ready)return <TerminalShell profile="session" actions={signOut}>{directory}</TerminalShell>;
    const tenant=state.session!.tenantId;
    const name=tenants.data?.items.find(t=>t.tenantId===tenant)?.displayName;
    return <TerminalShell profile="standard" modeLabel={selection.pending?"Discovering…":selection.active.label} actions={signOut}
        marketNewsScope={selection.pending?undefined:marketNewsScope(state,selection.active)}
        account={{name:name&&name!==tenant?name:shortId(tenant),directory:<>{directory}
            <Link className="terminal-button" href="/settings">Profile &amp; workspace settings</Link></>}}
        notifications={<>{standardEnabled&&!selection.pending&&<AskAstra workspace={workspace} choice={selection.active}
            key={JSON.stringify([workspace.viewKey("astra"),selection.active.id,state.session!.permissions])}/>}
            <OnboardingGuide workspace={workspace} key={JSON.stringify([state.session!.userId,tenant])} userId={state.session!.userId} tenantId={tenant} permissions={state.session!.permissions}/>
            {notificationAccess(state.session!.permissions)&&<NotificationCentre key={workspace.viewKey("notifications").join(":")} workspace={workspace} delivery={stream.delivery}/>}</>}
        ticker={selection.active.mode==="read"?<span>{selection.active.label} · Account and market observations only</span>:state.session!.permissions.includes("account.read")?<Ticker key={workspace.viewKey("ticker").join(":")}/>:<span>Market access unavailable</span>}>
        {standardEnabled&&<Suspense fallback={<Launch message="Opening your workspace…" overlay/>}><StandardWorkspace selection={selection} key={workspace.viewKey("normal-workspace").join(":")}/></Suspense>}
    </TerminalShell>;
}

function shortId(value:string){return value.length>16?value.slice(0,6)+"…"+value.slice(-4):value;}
