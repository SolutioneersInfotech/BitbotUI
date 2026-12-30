import {FeatureProfilePanel} from "./feature-profile-panel";
import {Building2,ShieldCheck,UserRound} from "lucide-react";
import {useState,useSyncExternalStore} from "react";
import {useQuery} from "@tanstack/react-query";
import {Link} from "wouter";
import {useSessionFoundation} from "./provider";
import {TeamPanel,useTeam} from "./workspace-team";
import {validWorkspaceName} from "./access-model";
import {DemoRequestError} from "./workspace";
import {recoveryLink} from "./standard-routes";
import type {Mode} from "./workspace";
import type {WorkspaceSelection} from "./use-workspace-selection";
import "./brokers.css";
import "./profile-workspace.css";

const labels:Record<string,string>={
  "catalog.read":"Market catalogue","account.read":"Account information","stream.read":"Real-time updates",
  "bot.manage":"Bot management","audit.read":"Audit history","picks.read":"Expert Picks",
  "research.read":"Research access","research.run":"Run research","strategy.read":"Strategy catalogue",
  "notifications.manageOwn":"Manage own notifications","operation.read":"Operation status",
};
const roleLabel={owner:"Owner",admin:"Administrator",analyst:"Analyst",viewer:"Viewer"} as const;

export default function ProfileWorkspace({selection}:{selection:WorkspaceSelection}){
  const {workspace}=useSessionFoundation();
  const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
  const session=state.session;
  const tenants=useQuery({queryKey:workspace.viewKey("directory"),queryFn:()=>workspace.tenants(),enabled:!!session});
  const team=useTeam();
  const [target,setTarget]=useState("");
  const [mode,setMode]=useState<Mode>("PAPER");
  const [switching,setSwitching]=useState(false);
  const [notice,setNotice]=useState("");
  const accounts=useQuery({queryKey:workspace.viewKey("directory-wallets:"+mode),queryFn:()=>workspace.accounts(mode),
    enabled:!!session?.permissions.includes("account.read")});
  const scope=JSON.stringify(workspace.viewKey("profile-settings"));
  const current=tenants.isSuccess?tenants.data.items.find(t=>t.tenantId===session?.tenantId):undefined;
  const next=tenants.isSuccess?tenants.data.items.find(t=>t.tenantId===target&&t.state==="active"):undefined;
  const recovery=recoveryLink(import.meta.env.VITE_OIDC_ISSUER);
  async function switchWorkspace(){
    if(switching||!session||!next||next.tenantId===session.tenantId)return;
    setNotice("");setSwitching(true);
    try{await workspace.switchTenant(next.tenantId);}
    catch{setNotice("Workspace switch was not confirmed. Check your available workspaces and try again.");}
    finally{setSwitching(false);}
  }
  async function refresh(){
    if(scope!==JSON.stringify(workspace.viewKey("profile-settings")))return;
    workspace.queries.removeQueries({queryKey:workspace.viewKey("broker-observation")});
    await Promise.all([team.refetch(),workspace.queries.invalidateQueries({queryKey:workspace.viewKey("broker-directory")})]);
  }
  if(!session||state.phase!=="ready")return null;
  return <section className="terminal-page profile-workspace broker-hub" aria-label="Profile and workspace">
    <header className="profile-heading">
      <h1>Profile &amp; Workspace</h1>
      <p>Review your signed-in membership and manage the workspace you are authorized to access.</p>
    </header>
    <div className="profile-grid">
      <article className="ws-panel profile-card" aria-labelledby="profile-title">
        <div className="profile-card-title"><UserRound aria-hidden size={20}/><h2 id="profile-title">Your profile</h2></div>
        <p>Your TradeAstra membership is linked to your central identity. Sign-in details are managed by the identity provider.</p>
        <PersonalNameEditor key={scope}/>
        <dl className="profile-facts">
          <div><dt>Membership ID</dt><dd className="profile-id">{session.userId}</dd></div>
          <div><dt>Workspace role</dt><dd>{team.isSuccess?roleLabel[team.data.role]:team.isPending?"Loading role…":"Role unavailable"}</dd></div>
          <div><dt>Session expires</dt><dd><time dateTime={session.expiresAt}>{new Date(session.expiresAt).toLocaleString()}</time></dd></div>
        </dl>
        <div className="profile-security">
          <ShieldCheck aria-hidden size={18}/>
          <div><strong>Account security</strong><p>TradeAstra never stores your sign-in password. Account recovery is handled by the central identity provider.</p>
            {recovery&&<a className="ws-link" href={recovery} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Open secure password recovery ↗</a>}
          </div>
        </div>
      </article>
      <article className="ws-panel profile-card" aria-labelledby="workspace-title">
        <div className="profile-card-title"><Building2 aria-hidden size={20}/><h2 id="workspace-title">Current workspace</h2></div>
        <dl className="profile-facts">
          <div><dt>Workspace</dt><dd>{current?.displayName===`Workspace ${session.tenantId}`?"Unnamed workspace":current?.displayName??"Current workspace"}</dd></div>
          <div><dt>Workspace ID</dt><dd className="profile-id">{session.tenantId}</dd></div>
          <div><dt>Active view</dt><dd>{selection.pending?"Discovering authorized brokers…":selection.active.label}</dd></div>
        </dl>
        {team.isSuccess&&team.data.role==="owner"&&team.data.canRenameWorkspace===true&&current&&<WorkspaceNameEditor key={scope} tenantId={session.tenantId} name={current.displayName} refresh={async()=>{await Promise.all([tenants.refetch(),team.refetch()]);}}/>}
        {tenants.isPending?<p role="status">Loading your authorized workspaces…</p>:
          tenants.isError?<div role="alert"><p>Workspace directory unavailable.</p><button type="button" onClick={()=>void tenants.refetch()}>Retry workspace directory</button></div>:
          <form className="profile-switch" onSubmit={e=>{e.preventDefault();void switchWorkspace();}}>
            <label>Switch organization
              <select aria-label="Switch organization" value={next?.tenantId??""} disabled={switching}
                onChange={e=>{setTarget(e.target.value);setNotice("");}}>
                <option value="">Choose a workspace</option>
                {tenants.data.items.map(t=><option value={t.tenantId} key={t.tenantId} disabled={t.tenantId===session.tenantId||t.state!=="active"}>
                  {t.displayName===`Workspace ${t.tenantId}`?`Unnamed workspace · ${t.tenantId.slice(0,8)}`:t.displayName}{t.tenantId===session.tenantId?" · current":t.state==="active"?"":" · "+t.state}</option>)}
              </select>
            </label>
            <button type="submit" disabled={!next||next.tenantId===session.tenantId||switching}>{switching?"Switching…":"Switch workspace"}</button>
          </form>}
        {notice&&<p role="alert">{notice}</p>}
        <Link href="/integrations" className="ws-link">Manage broker and PAPER connections →</Link>
      </article>
      <article className="ws-panel profile-card" aria-labelledby="permissions-title">
        <h2 id="permissions-title">Current permissions</h2>
        <p>These grants are reported by the server for this session. Ask your workspace administrator to review any access you need.</p>
        {session.permissions.length?<ul className="profile-grants">
          {Array.from(new Set(session.permissions)).map(permission=><li key={permission}><span>{Object.hasOwn(labels,permission)?labels[permission]:permission}</span><code>{permission}</code></li>)}
        </ul>:<p>No permission grants were reported.</p>}
      </article>
      <article className="ws-panel profile-card" aria-labelledby="accounts-title">
        <h2 id="accounts-title">Authorized trading accounts</h2>
        <p>Inspect the simulation accounts in this workspace. Broker mode and connection changes remain in Integrations.</p>
        <label>Account directory
          <select aria-label="Profile account directory mode" value={mode} disabled={!session.permissions.includes("account.read")} onChange={e=>setMode(e.target.value==="BACKTEST"?"BACKTEST":"PAPER")}>
            <option value="PAPER">PAPER</option><option value="BACKTEST">BACKTEST</option>
          </select>
        </label>
        {!session.permissions.includes("account.read")?<p>Account read access is unavailable.</p>:
          accounts.isPending?<p role="status">Loading authorized accounts…</p>:
          accounts.isError?<div role="alert"><p>Account directory unavailable.</p><button onClick={()=>void accounts.refetch()}>Retry account directory</button></div>:
          !accounts.data.items.length?<p>No authorized accounts in this mode.</p>:
          <ul className="profile-accounts">
            {accounts.data.items.map(a=><li key={a.scope.accountId}>
              <strong>{a.label}</strong><small>{a.baseCurrency} · {a.state} · {a.scope.mode}</small>
            </li>)}
          </ul>}
        {accounts.isSuccess&&accounts.data.nextCursor&&<p>More authorized accounts exist beyond this directory page.</p>}
      </article>
    </div>
    <FeatureProfilePanel key={scope}/>
    <section aria-labelledby="team-title">
      <h2 id="team-title">Team access</h2>
      {team.isPending?<p role="status">Loading workspace membership…</p>:
        team.isError?<div className="ws-panel" role="alert"><p>Workspace membership unavailable. Your other authorized features remain available.</p><button onClick={()=>void team.refetch()}>Retry membership</button></div>:
        <TeamPanel key={scope} team={team.data} refresh={refresh} expanded/>}
    </section>
  </section>;
}

function WorkspaceNameEditor({tenantId,name,refresh}:{tenantId:string;name:string;refresh:()=>Promise<unknown>}){
  const {workspace}=useSessionFoundation();
  const [editing,setEditing]=useState(false),[draft,setDraft]=useState(""),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  const scope=JSON.stringify(workspace.viewKey("workspace-name"));
  const unnamed=name===`Workspace ${tenantId}`;
  async function save(){
    if(busy||!validWorkspaceName(draft)||draft===name)return;
    setBusy(true);setNotice("");
    try{
      await workspace.changeAccess({action:"rename",name:draft});
      if(scope!==JSON.stringify(workspace.viewKey("workspace-name")))return;
      setEditing(false);setNotice("Workspace name saved.");
      await refresh();
    }catch(error){
      if(scope!==JSON.stringify(workspace.viewKey("workspace-name")))return;
      setNotice(error instanceof DemoRequestError&&error.status===403?"Only the current workspace owner may rename it.":"Workspace name could not be saved. Check the name and try again.");
    }finally{setBusy(false);}
  }
  return <div className="profile-name-editor">
    {!editing?<button type="button" disabled={busy} onClick={()=>{setDraft(unnamed?"":name);setNotice("");setEditing(true);}}>{unnamed?"Name this workspace":"Rename workspace"}</button>:
      <form onSubmit={e=>{e.preventDefault();void save();}}>
        <label>Workspace name<input type="text" value={draft} onChange={e=>setDraft(e.target.value)} autoFocus disabled={busy} placeholder="e.g. Research desk" aria-describedby="workspace-name-help"/></label>
        <p id="workspace-name-help">Visible to members of this workspace. Use 1–80 characters and avoid personal or sensitive information.</p>
        <div className="broker-tools"><button type="submit" disabled={busy||!validWorkspaceName(draft)||draft===name}>{busy?"Saving…":"Save workspace name"}</button>
        <button type="button" disabled={busy} onClick={()=>{setEditing(false);setNotice("");}}>Cancel</button></div>
      </form>}
    {notice&&<p role="status">{notice}</p>}
  </div>;
}

function PersonalNameEditor(){
  const {workspace}=useSessionFoundation();
  const queryKey=workspace.viewKey("personal-profile");
  const scope=JSON.stringify(queryKey);
  const profile=useQuery({queryKey,queryFn:()=>workspace.profile(),retry:false});
  const [editing,setEditing]=useState(false),[draft,setDraft]=useState(""),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  const displayName=profile.data?.displayName;
  const unsupported=profile.isError&&profile.error instanceof DemoRequestError&&profile.error.status===404;
  async function save(name:string|null){
    if(busy||name===displayName||name!==null&&!validWorkspaceName(name))return;
    setBusy(true);setNotice("");
    try{
      const result=await workspace.setDisplayName(name);
      if(scope!==JSON.stringify(workspace.viewKey("personal-profile")))return;
      workspace.queries.setQueryData(queryKey,result);
      setEditing(false);setNotice(name===null?"Display name removed.":"Display name saved.");
    }catch(error){
      if(scope!==JSON.stringify(workspace.viewKey("personal-profile")))return;
      setNotice(error instanceof DemoRequestError&&error.status===403?"Your profile access has changed. Refresh and try again.":"Display name could not be saved. Try again.");
    }finally{setBusy(false);}
  }
  if(unsupported)return null;
  return <div className="profile-name-editor personal-name-editor">
    <strong>TradeAstra display name (optional)</strong>
    <p>This name is shown only to you, across your authorized workspaces. It does not change your verified sign-in identity.</p>
    {profile.isPending?<p role="status">Loading display name…</p>:profile.isError?<div role="alert"><p>Display name unavailable.</p><button type="button" onClick={()=>void profile.refetch()}>Retry display name</button></div>:
      !editing?<div className="broker-tools"><span className="personal-display-value">{displayName??"Not set"}</span>
        <button type="button" disabled={busy} onClick={()=>{setDraft(displayName??"");setNotice("");setEditing(true);}}>{displayName?"Edit display name":"Add display name"}</button></div>:
      <form onSubmit={e=>{e.preventDefault();void save(draft);}}>
        <label>Display name<input type="text" maxLength={160} value={draft} onChange={e=>setDraft(e.target.value)} disabled={busy} autoFocus placeholder="e.g. Sam" aria-describedby="personal-name-help"/></label>
        <p id="personal-name-help">Use 1–80 characters. You can leave your display name unset.</p>
        <div className="broker-tools"><button type="submit" disabled={busy||!validWorkspaceName(draft)||draft===displayName}>{busy?"Saving…":"Save display name"}</button>
          {displayName&&<button type="button" disabled={busy} onClick={()=>void save(null)}>Remove display name</button>}
          <button type="button" disabled={busy} onClick={()=>{setEditing(false);setNotice("");}}>Cancel edit</button></div>
      </form>}
    {notice&&<p role="status">{notice}</p>}
  </div>;
}
