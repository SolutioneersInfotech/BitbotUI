import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import type {components} from "../api/futures.generated";
import {useSessionFoundation} from "./provider";
import {DemoRequestError} from "./workspace";
import {standardEnabled} from "./demo-gate";

type Preview=components["schemas"]["WorkspaceProfileResult"];
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function FeatureProfilePanel(){
 const {workspace}=useSessionFoundation();
 const session=workspace.snapshot().session;
 const query=useQuery({queryKey:workspace.viewKey("feature-profiles"),queryFn:()=>workspace.workspaceProfileSettings(),enabled:standardEnabled&&!!session,retry:false});
 const [member,setMember]=useState(""),[profile,setProfile]=useState(""),[preview,setPreview]=useState<Preview>(),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const scope=JSON.stringify(workspace.viewKey("feature-profiles"));
 const selected=query.data?.profiles.find(p=>p.id===profile);
 const exact=uuid.test(member)&&!!session&&member.toLowerCase()!==session.userId.toLowerCase()&&!!selected;
 async function run(action:"preview"|"assign"|"revoke"){
   if(busy||!exact||!session||!selected)return;
   if(action!=="preview"&&(!preview||!preview.dryRun||preview.tenantId!==session.tenantId||preview.memberId.toLowerCase()!==member.toLowerCase()||preview.profileId!==profile||
      (action==="assign"&&(preview.assigned||!selected.enabled))||(action==="revoke"&&!preview.assigned)))return;
   setBusy(true);setNotice("");
   try{
     const result=await workspace.workspaceProfileCommand({action,memberId:member.toLowerCase(),profileId:profile});
     if(scope!==JSON.stringify(workspace.viewKey("feature-profiles")))return;
     if(result.tenantId!==session.tenantId||result.memberId.toLowerCase()!==member.toLowerCase()||result.profileId!==profile||result.dryRun!==(action==="preview"))throw Error("Unexpected target");
     if(action==="preview")setPreview(result);else{setPreview(undefined);setNotice(action==="assign"?"Approved profile assigned. The member can refresh their session to see the grants.":"Profile revoked.");}
   }catch(error){
     if(scope!==JSON.stringify(workspace.viewKey("feature-profiles")))return;
     setPreview(undefined);setNotice(error instanceof DemoRequestError&&error.status===403?"This exact target or profile is not authorized for your appointment.":"Profile action could not be verified. Refresh and preview again.");
   }finally{setBusy(false);}
 }
 if(!session||query.isPending)return null;
 if(query.isError){
   if(query.error instanceof DemoRequestError&&[403,404].includes(query.error.status))return null;
   return <section className="ws-panel profile-card" aria-label="Approved feature profiles" role="alert"><h2>Approved feature profiles</h2><p>Could not check your profile-administration appointment.</p><button type="button" onClick={()=>void query.refetch()}>Retry feature profiles</button></section>;
 }
 if(!query.data.profiles.length)return null;
 return <section className="ws-panel profile-card" aria-label="Approved feature profiles">
   <h2>Approved feature profiles</h2><p>Only explicitly appointed administrators can manage these profiles. Self-grants, guest grants and unrelated workspace members are not eligible. Use the exact verified primary member ID.</p>
   <label>Feature profile<select value={profile} disabled={busy} onChange={e=>{setProfile(e.target.value);setPreview(undefined);setNotice("");}}><option value="">Choose approved profile</option>
      {query.data.profiles.map(p=><option key={p.id} value={p.id}>{p.id}{p.enabled?"":" · disabled"}</option>)}</select></label>
   <label>Verified target member ID<input value={member} disabled={busy} maxLength={36} placeholder="Primary membership UUID" onChange={e=>{setMember(e.target.value);setPreview(undefined);setNotice("");}}/></label>
   {member.toLowerCase()===session.userId.toLowerCase()&&<p role="alert">You cannot assign or revoke your own feature profile.</p>}
   {selected&&<p>Approved grants: {selected.permissions.join(", ")}</p>}
   <button type="button" className="terminal-button" disabled={busy||!exact} onClick={()=>void run("preview")}>Preview exact assignment</button>
   {preview&&<div className="profile-security"><div><strong>Verified preview · {preview.assigned?"Currently assigned":"Not assigned"}</strong><p>Workspace: {preview.tenantId}</p><p>Member: {preview.memberId}</p><p>Profile: {preview.profileId}</p><p>{preview.permissions.join(", ")}</p>
      <button type="button" className="terminal-button" disabled={busy||!exact||(!preview.assigned&&!selected?.enabled)} onClick={()=>void run(preview.assigned?"revoke":"assign")}>{preview.assigned?"Revoke this profile":"Assign this approved profile"}</button></div></div>}
   {notice&&<p role="status">{notice}</p>}
 </section>;
}
