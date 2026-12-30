import {useState} from "react";
import {useMutation} from "@tanstack/react-query";
import {adapter,connected,readError,type Profile} from "./broker-read";
import {useSessionFoundation} from "./provider";
import type {WorkspaceSelection} from "./use-workspace-selection";
import {BrokerSetup} from "./broker-setup";
import Integrations from "./integrations";
import "./brokers.css";

export function BrokerDirectory({selection:s}:{selection:WorkspaceSelection}){
  const {workspace}=useSessionFoundation();
  const [filter,setFilter]=useState("All"),[term,setTerm]=useState("");
  const match=(name:string,category:string)=>(filter==="All"||category===filter)&&name.toLowerCase().includes(term.trim().toLowerCase());
  const scope=JSON.stringify(workspace.viewKey("broker-directory"));
  const command=useMutation({
    mutationFn:({profile,action}:{profile:Profile;action:"connect"|"disconnect"})=>workspace.brokerCommand(profile,action),
    retry:false,
    async onSettled(_data,_error,{profile}){
      if(scope!==JSON.stringify(workspace.viewKey("broker-directory")))return;
      workspace.queries.removeQueries({queryKey:[...workspace.viewKey("broker-observation"),profile.environment]});
      await workspace.queries.invalidateQueries({queryKey:workspace.viewKey("broker-directory")});
    },
  });
  function run(profile:Profile,action:"connect"|"disconnect"){
    if(command.isPending)return;
    if(action==="disconnect"&&!window.confirm("Remove the local session link for "+profile.label+"? This does not revoke upstream credentials."))return;
    command.mutate({profile,action},{
      onSuccess(url){
        if(url){
          s.select(s.active.id);
          window.location.assign(url);
        }
      }
    });
  }
  const delta=match("Delta Exchange India TESTNET","Crypto");
  const choice=match("Choice Broking","India");
  const paper=match("Synthetic PAPER","Simulation");
  const cards=s.profiles?.filter(p=>match([p.label,p.environment,p.provider,...p.markets].join(" "),p.markets.includes("crypto")?"Crypto":"India"));
  const canRead=workspace.snapshot().session?.permissions.includes("account.read");
  return <section className="broker-hub">
    <div className="broker-tools">
      <h1>Broker connections</h1>
      <input type="search" placeholder="Search brokers" aria-label="Search brokers" value={term} onChange={e=>setTerm(e.target.value)}/>
      {["All","India","Crypto","Simulation"].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}
    </div>
    <p>Follow a setup guide to connect for this session. Broker links open in a new tab. Never send secrets by email or chat. LIVE is disabled.</p>
    {!s.discover?<p>Broker discovery requires catalogue access.</p>:s.directory.isPending?<p>Loading authorized profiles…</p>:
      s.directory.isError?<p role="alert">{readError(s.directory.error)}</p>:null}
    {command.isError&&<p role="alert">{command.variables.profile.label} · {readError(command.error)}</p>}
    {command.isSuccess&&!command.data&&<p role="status">{command.variables.profile.label} · {command.variables.action==="disconnect"?"Session disconnected":"Authorization completed"}</p>}
    <div className="broker-cards">
      {paper&&<article className="ws-panel"><h2>Synthetic PAPER</h2><p>Local simulation · Virtual balances</p>
        <span>{s.options.filter(o=>o.mode==="paper").length} authorized account choices</span>
        <p>Select PAPER in the workspace selector. No broker account or API key required.</p></article>}
      {cards?.map(p=>{
        const route=adapter(p),available=!!route&&canRead&&p.connection!=="unavailable"&&p.enabled.length>0;
        const linked=connected(p),expired=p.connection==="connected"&&!linked;
        const sandbox=p.provider==="upstox"&&p.environment==="upstox-sandbox"&&
          p.mode==="SANDBOX"&&p.access==="sandbox"&&!p.synthetic&&!p.execution;
        const setup=route?.environment??(sandbox?"upstox-sandbox":undefined);
        return <article key={p.environment} className="ws-panel">
          <h2>{p.label}</h2>
          <div className="broker-tags"><span>{p.environment}</span><span>Read only</span>
            <strong>{!route?"Qualification pending":!available?"Disabled or unauthorized":linked?"Connected":expired?"Expired":"Disconnected"}</strong></div>
          <p>{p.markets.join(" · ")} {p.restriction}</p>
          {p.enabled.length>0&&<div className="broker-tags">{p.enabled.map(op=><span key={op}>{op}</span>)}</div>}
          {linked&&<small>Verification time unavailable. Portfolio shows the last account observation.</small>}
          {(p.expiresAt!=null||p.connection==="connected")&&<small>Session expiry · {p.expiresAt?new Date(p.expiresAt).toLocaleString():"Unavailable"}</small>}
          {available&&<div className="broker-tools">
            <button disabled={command.isPending} onClick={()=>run(p,"connect")}>{linked||expired?"Reauthorize":"Connect"}{route.oauth?" ↗":""}</button>
            {linked&&<button disabled={command.isPending} onClick={()=>run(p,"disconnect")}>Disconnect</button>}
            {linked&&<button disabled={s.active.profile===p||command.isPending} onClick={()=>s.select("read:"+p.environment)}>
              {s.active.profile===p?"Selected":"Use workspace"}</button>}
          </div>}
          {setup&&<BrokerSetup id={setup} label={p.label} blocked={!!route&&!available}/>}
        </article>;
      })}
      {choice&&<article className="ws-panel"><h2>Choice Broking</h2><p>Unavailable · Identity and data contracts pending qualification.</p>
        <BrokerSetup id="choice" label="Choice Broking"/></article>}
      {delta&&!s.testnet&&<article className="ws-panel">
        <h2>Delta Exchange India · TESTNET</h2>
        <p>Delta India TESTNET requires account, bot and audit access.</p>
        <BrokerSetup id="india-testnet" label="Delta India TESTNET" blocked/>
      </article>}
      {!choice&&!delta&&!paper&&!cards?.length&&s.directory.isSuccess&&<p>No matching profiles.</p>}
    </div>
    {delta&&s.testnet&&<Integrations activeTestnet={s.active.mode==="testnet"}/>}
  </section>;
}
