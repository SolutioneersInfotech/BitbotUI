import {useEffect,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {useSessionFoundation} from "./provider";
import {invitation,type Change,type Role,type Team} from "./access-model";
import {standardEnabled} from "./demo-gate";
import {DemoRequestError} from "./workspace";
import {unavailableProfile,readError} from "./broker-read";

export function useTeam(){
 const {workspace}=useSessionFoundation();
 return useQuery({queryKey:workspace.viewKey("workspace-access"),queryFn:()=>workspace.team(),
   enabled:standardEnabled&&typeof workspace.team==="function",retry:false,refetchOnWindowFocus:true});
}
export function accessError(e:unknown){
 const code=e instanceof DemoRequestError?e.status:0;
 if(unavailableProfile(e))return readError(e);
 return code===403?"Access denied. Check your role or request a new invitation.":code===409?
  "A record changed or is already in use. Refresh and check your selection.":code===422?
  "Check the account ID, credential format and expiry.":"Workspace changes are unavailable. Refresh and try again.";
}
export function TeamPanel({team,refresh,expanded=false}:{team:Team;refresh:()=>Promise<unknown>;expanded?:boolean}){
 const {workspace}=useSessionFoundation();
 const [pending,setPending]=useState(invitation),[link,setLink]=useState(""),[role,setRole]=useState<"analyst"|"viewer">("viewer");
 const [issuedAs,setIssuedAs]=useState("");
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const owner=team.role==="owner",manage=owner||team.role==="admin";
 const invited=pending||team.invited;
 useEffect(()=>{if(owner&&pending)history.replaceState(history.state,"","/integrations");},[owner,pending]);
 async function run(change:Change){
   setBusy(true);setNotice("");setLink("");
   try{
     const result=await workspace.changeAccess(change);
     if(result.token&&change.action==="invite"){setIssuedAs(change.role);setLink(location.origin+"/integrations#join="+result.token);}
     if(result.tenantId){await workspace.switchTenant(result.tenantId);return;}
     if(change.action==="dismiss"){history.replaceState(history.state,"",location.pathname+location.search);setPending(undefined);}
     await refresh();
   }catch(e){setNotice(accessError(e));}
   finally{setBusy(false);}
 }
 return <section className="ws-panel team-access">
  {invited&&<div className="broker-tools">
   <strong>Workspace invitation</strong>
   <p>Join only if you trust the sender. Your existing account and broker keys stay private.</p>
   <button disabled={busy||!owner} onClick={()=>run({action:"join",token:pending??null})}>Join workspace</button>
   <button disabled={busy} onClick={()=>run({action:"dismiss"})}>Dismiss</button>
   {!owner&&<p>Switch to your personal workspace to join.</p>}
  </div>}
  <details open={expanded||undefined}><summary>Workspace members · {owner?"Owner (admin)":team.role}</summary>
   <p>Viewers have read access. Analysts can also link their own read-only brokers. Admins can invite and manage members. Only the owner can appoint admins. Invitations never grant trading access.</p>
   {manage&&<>
    <div className="broker-tools">
     <label>Invite as <select disabled={busy} value={role} onChange={e=>{setRole(e.target.value==="viewer"?"viewer":"analyst");setLink("")}}>
       <option value="viewer">Viewer</option><option value="analyst">Analyst</option>
     </select></label>
     <button disabled={busy} onClick={()=>run({action:"invite",role})}>Create invite link</button>
    </div>
    {link&&<div className="invite-result">
      <p>Single use · Expires in 24 hours. Anyone with this link can accept it after signing in. Share it privately.</p>
      <input aria-label="Private invitation link" readOnly value={link} onFocus={e=>e.currentTarget.select()}/>
      <div className="broker-tools"><button onClick={async()=>{try{await navigator.clipboard.writeText(link);setNotice("Link copied.")}catch{setNotice("Select and copy the invitation link.")}}}>Copy link</button>
      <a href={"mailto:?subject=Join%20my%20TradeAstra%20workspace&body="+encodeURIComponent("Sign in to TradeAstra to join as "+issuedAs+". This private link expires in 24 hours.\n"+link)}>Share by email</a></div>
    </div>}
    {team.invitations.map(i=><div key={i.id} className="broker-tools"><span>Pending · {i.role} · expires {new Date(i.expires).toLocaleString()}</span>
      <button disabled={busy} onClick={()=>run({action:"cancel",id:i.id})}>Revoke link</button></div>)}
    {team.members.map(m=><div key={m.id} className="broker-tools">
      <span title={m.id}>Member {m.id.slice(0,8)}</span>
      <select aria-label={"Role for "+m.id} disabled={busy||!owner&&m.role==="admin"} value={m.role} onChange={e=>{
        const next=e.target.value as Exclude<Role,"owner">;
        if(window.confirm("Change this member to "+next+"? Downgrading to viewer removes their saved broker credentials."))void run({action:"role",id:m.id,role:next});
      }}>
       <option value="viewer">Viewer</option><option value="analyst">Analyst</option>
       {(owner||m.role==="admin")&&<option value="admin">Admin</option>}
      </select>
      <button disabled={busy||!owner&&m.role==="admin"} onClick={()=>window.confirm("Revoke workspace access and remove this member’s saved broker credentials?")&&run({action:"remove",id:m.id})}>Remove</button>
    </div>)}
   </>}
  </details>
  {notice&&<p role="status">{notice}</p>}
 </section>;
}
