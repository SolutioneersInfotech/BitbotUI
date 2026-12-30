import {useEffect,useRef,useState,type FormEvent} from "react";
import {useSessionFoundation} from "./provider";
import {accessError} from "./workspace-team";
import {adapter,unavailableProfile,type Profile} from "./broker-read";
import type {Team} from "./access-model";
import {BrokerOverlay} from "./broker-overlay";

const names={
 clientId:"App ID / API key",secret:"App secret",token:"Access token",feedToken:"Feed token",
 localIp:"Registered local IP",publicIp:"Registered public IP",mac:"Registered MAC address"
};
type Field=keyof typeof names;
export function BrokerCredentials({profile,team,refresh}:{profile:Profile;team:Team;refresh:()=>Promise<unknown>}){
 const {workspace}=useSessionFoundation();
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [open,setOpen]=useState(false),[disabledProfile,setDisabledProfile]=useState(false);
 function changeOpen(next:boolean){setMessage("");setOpen(next);}
 const route=adapter(profile);
 const saved=team.saved.find(entry=>entry.environment===route?.environment);
 const permitted=!disabledProfile&&!!route&&team.role!=="viewer"&&team.protectedStorage&&(!!saved||profile.connection==="unavailable"||!profile.enabled.length);
 // A privilege/storage/connection change immediately unmounts the form and
 // clears the open flag; a later authorization change must not reopen it.
 useEffect(()=>{if(!permitted)setOpen(false);},[permitted]);
 if(!route)return null;
 const environment=route.environment;
 if(team.role==="viewer")return <p>Viewer access · An analyst role is required to link your own account.</p>;
 if(!team.protectedStorage)return <p>Protected storage is unavailable. No keys can be submitted.</p>;
 if(disabledProfile)return <p role="alert">{message}</p>;
 if(!permitted)return null;
 const breeze=environment==="breeze-read",groww=environment==="groww-read";
 const fields:Field[]=breeze?["clientId","secret","token"]:route.oauth?["clientId","secret"]:route.crypto?["token","feedToken"]:
   environment==="angel-read"?["clientId","token","feedToken","localIp","publicIp","mac"]:["token"];
 const idHint=groww?"Groww client code (UCC)":breeze?"ICICI Direct user ID":route.delta?"Delta India user ID":environment==="binance-usdm-demo"?"Account alias":route.crypto?"Account UID":"Broker client ID";
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(busy)return;
  const form=event.currentTarget;
  const data=new FormData(form);
  const value=(name:string)=>String(data.get(name)??"").trim();
  const expires=Date.parse(value("expires"));
  if(!Number.isFinite(expires)||expires<=Date.now()||expires>Date.now()+90*86400000){
    setMessage("Choose an expiry in the next 90 days.");return;
  }
  if(saved&&!window.confirm("Replace the saved credentials and disconnect this session?"))return;
  const credentials=Object.fromEntries(fields.map(k=>[k,value(k)]));
  form.reset();setBusy(true);setMessage("");
  try{
    // Do not retain secrets in React state, mutation variables or the query cache.
    await workspace.changeAccess({action:"save",environment,previous:saved?.revision??null,accountId:value("accountId"),
      expires,credentials,consent:data.has("consent")});
    setOpen(false);await refresh();setMessage("Saved securely. Choose Connect to verify the account.");
  }catch(e){setMessage(accessError(e));if(unavailableProfile(e)){setOpen(false);setDisabledProfile(true);void refresh();}}
  finally{setBusy(false);}
 }
 async function forget(){
   if(!saved||busy||!window.confirm("Delete these saved credentials and disconnect? Revoke the key separately at the broker."))return;
   setBusy(true);setMessage("");
   try{await workspace.changeAccess({action:"forget",environment,previous:saved.revision});setOpen(false);await refresh();setMessage("Credentials removed. Revoke the key at your broker separately.");}
   catch(e){setMessage(accessError(e));}finally{setBusy(false);}
 }
 return <div className="personal-credentials">
  <BrokerOverlay open={open} onOpenChange={changeOpen} disabled={busy}
   trigger={saved?"Manage saved credentials":"Set up connection"} title={profile.label+" · "+environment}
   description={breeze?"Use your Breeze app and today’s API session key. Access ends by midnight IST. Never enter your password, PIN or OTP.":groww?"Generate an access token in Groww Trading APIs. Access ends by 6 AM IST. Never enter your password, PIN or OTP.":route.delta?"Use a dedicated Delta India production key with Trading disabled. Never enter a TESTNET key here.":route.crypto?"Use only read-only HMAC credentials for this test environment.":route.oauth?"Register a read-only app with this redirect URL. Sign in at the broker after saving.":"Enter credentials for this account and environment only."}>
   {open&&<form className="broker-credential-form" onSubmit={submit} autoComplete="off">
    {route.oauth&&<code>{location.origin}/api/v1/broker-connections/{profile.provider}/callback</code>}
    <label>{idHint}<input name="accountId" required autoComplete="off" pattern={route.delta?"[1-9][0-9]{0,19}":undefined} maxLength={route.delta?20:route.crypto?48:32}/></label>
    {fields.map(k=><label key={k}>{breeze?(k==="token"?"API session key":k==="clientId"?"Breeze API key":"Breeze secret key"):route.delta?(k==="token"?"Live API key":"Live API secret"):route.crypto?(k==="token"?"Test API key":"Test API secret"):names[k]}
      <input type="password" name={k} autoComplete="off" spellCheck={false} required maxLength={k==="token"||k==="feedToken"?6000:256}/>
    </label>)}
    <label>{groww||breeze?"Access expires · local time (broker cutoff applies)":"Access expires · local time (up to 90 days)"}<input name="expires" type="datetime-local" required/></label>
    {route.delta&&<label><input type="checkbox" required/> I created a read-only production key with Trading disabled.</label>}
    <label><input type="checkbox" name="consent" required/> I own this account and authorize encrypted storage, read access, display and retention under my broker’s terms.</label>
    {message&&<p role="status">{message}</p>}
    <div className="broker-overlay-actions">
     <button type="button" onClick={()=>changeOpen(false)}>Cancel</button>
     {saved&&<button type="button" onClick={forget} disabled={busy}>Remove credentials</button>}
     <button type="submit" disabled={busy}>{saved?"Replace credentials":"Save securely"}</button>
    </div>
   </form>}
  </BrokerOverlay>
  {!open&&message&&<p role="status">{message}</p>}
 </div>;
}

// Dormant profiles cannot accept credentials. Only the owner's previously saved
// revision can be removed; never infer activation from saved metadata.
export function DormantCredentialRemoval({scope,entry,refresh}:{scope:string;entry:{environment:string;revision:string;label:string};refresh:()=>Promise<unknown>}){
 const {workspace}=useSessionFoundation();
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const pending=useRef(false);
 const current=()=>scope===JSON.stringify(workspace.viewKey("broker-directory"))&&
   ["account.read","catalog.read"].every(permission=>workspace.snapshot().session?.permissions.includes(permission as "account.read"|"catalog.read"));
 async function forget(){
   if(pending.current||!current()||!window.confirm("Remove saved credentials for "+entry.label+"? Revoke the key at the broker separately.")||!current())return;
   pending.current=true;setBusy(true);setNotice("");
   try{
     await workspace.changeAccess({action:"forget",environment:entry.environment,previous:entry.revision});
     if(!current())return;
     setNotice("Credentials removed. Revoke the key at the broker separately.");
     await refresh();
   }catch(e){if(current())setNotice(accessError(e));}
   finally{pending.current=false;if(current())setBusy(false);}
 }
 return <div className="personal-credentials">
   <h3>{entry.label}</h3>
   <p>This connection profile is currently unavailable. Remove its saved local credentials and revoke the key separately at the broker.</p>
   <button type="button" disabled={busy} onClick={forget}>Remove credentials</button>
   {notice&&<p role="status">{notice}</p>}
 </div>;
}
