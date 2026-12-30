import {useEffect,useState} from "react";
import {Link} from "wouter";
import type {GuideSetup} from "./onboarding-guide-model";
import {WalletCards} from "lucide-react";
import {useLayoutSwitch} from "./desk";
import {delta as deltaChoice} from "./workspace-selection";
import {useMutation} from "@tanstack/react-query";
import {adapter,connected,dormantSavedCredentials,readError,type Profile} from "./broker-read";
import {useSessionFoundation} from "./provider";
import type {WorkspaceSelection} from "./use-workspace-selection";
import {BrokerSetup,SetupGuide} from "./broker-setup";
import {BrokerCredentials,DormantCredentialRemoval} from "./broker-credentials";
import {TeamPanel,useTeam} from "./workspace-team";
import Integrations from "./integrations";
import "./brokers.css";

const logos:Record<string,string>={groww:"groww.ico",breeze:"breeze.png",upstox:"upstox.png",kite:"kite.png",dhan:"dhan.png",angel:"angel.ico",fyers:"fyers.png",bybit:"bybit.ico",binance:"binance.ico",delta:"delta.png","delta-india":"delta.png"};
function Brand({provider,name}:{provider:string;name:string}){
  return <h2 className="broker-brand">{Object.hasOwn(logos,provider)&&<img alt="" width={32} height={32} src={"/brokers/"+logos[provider]}/>}{name}</h2>;
}
function environmentName(p:Profile){
  if(p.access==="production-read")return "Live · Read only";
  if(p.environment==="binance-spot-testnet")return "Spot testnet";
  if(p.environment==="binance-usdm-demo")return "Futures demo";
  return p.access==="testnet"?"Testnet":"Sandbox";
}
function PaperCard({selection:s}:{selection:WorkspaceSelection}){
  const wallets=s.options.filter(o=>o.mode==="paper");
  const [wallet,setWallet]=useState("");
  const selectedWallet=wallets.find(o=>o.id===wallet)??wallets.find(o=>o.id===s.active.id)??wallets[0];
  return <article className="ws-panel">
        <h2 className="broker-brand"><WalletCards className="paper-icon" aria-hidden="true"/>Synthetic PAPER</h2>
        <div className="broker-tags"><span>Simulation</span><span>Virtual balances</span>
          <strong>{!wallets.length?"No eligible account":selectedWallet?.id===s.active.id?"Selected":"Available"}</strong></div>
        <p>Practice with a virtual wallet. No broker account, API key or exchange orders.</p>
        {selectedWallet&&<>
          <label className="broker-wallet">PAPER account
            <select value={selectedWallet.id} onChange={e=>setWallet(e.target.value)}>
              {wallets.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
          <div className="broker-tools"><button disabled={selectedWallet.id===s.active.id||s.pending}
            onClick={()=>s.select(selectedWallet.id)}>{selectedWallet.id===s.active.id?"Selected":"Use workspace"}</button></div>
        </>}
        <div className="broker-setup"><SetupGuide label="Synthetic PAPER">
          <p>Choose an authorized PAPER account here and select Use workspace. Open Automation Studio to configure a simulated bot.</p>
        </SetupGuide></div>
  </article>;
}
const initialFilter=(setup?:GuideSetup)=>setup==="paper"?"Simulation":setup==="delta-testnet"?"Crypto":"All";
const initialSearch=(setup?:GuideSetup)=>setup==="delta-testnet"?"Delta":"";
export function BrokerDirectory({selection:s,guidedSetup}:{selection:WorkspaceSelection;guidedSetup?:GuideSetup}){
  const {workspace}=useSessionFoundation();
  const {list,control}=useLayoutSwitch("brokers");
  const [filter,setFilter]=useState(()=>initialFilter(guidedSetup)),[term,setTerm]=useState(()=>initialSearch(guidedSetup));
  useEffect(()=>{setFilter(initialFilter(guidedSetup));setTerm(initialSearch(guidedSetup));},[guidedSetup]);
  const guided=guidedSetup&&filter===initialFilter(guidedSetup)&&term===initialSearch(guidedSetup);
  const match=(name:string,category:string)=>(filter==="All"||category===filter)&&name.toLowerCase().includes(term.trim().toLowerCase());
  const scope=JSON.stringify(workspace.viewKey("broker-directory"));
  const connectionScope=JSON.stringify([scope,s.active.id]);
  const team=useTeam();
  const [selected,choose]=useState<Record<string,string>>({});
  async function refresh(){
    if(scope!==JSON.stringify(workspace.viewKey("broker-directory")))return;
    workspace.queries.removeQueries({queryKey:workspace.viewKey("broker-observation")});
    await Promise.all([team.refetch(),workspace.queries.invalidateQueries({queryKey:workspace.viewKey("broker-directory")})]);
  }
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
  // Discovery permission or a failed directory refresh must not leave cached
  // profile cards/credential forms exposed.
  const authorizedProfiles=s.discover&&s.directory.isSuccess&&!s.directory.isError?s.profiles:undefined;
  const liveDelta=authorizedProfiles?.find(p=>adapter(p)?.delta);
  const delta=match("Delta Exchange India TESTNET"+(liveDelta?" Live Read only india-production":""),"Crypto");
  const [liveScope,setLiveScope]=useState<{scope:string;live:boolean}>();
  const live=!!liveDelta&&(liveScope?.scope===connectionScope?liveScope.live:
    !guided&&s.active.profile?.environment===liveDelta.environment);
  const showCommand=command.variables?.profile.environment!=="india-production"||live&&delta;
  const environments=liveDelta&&<div className="broker-tools" role="group" aria-label="Delta India environments">
    <button type="button" aria-pressed={!live} onClick={()=>setLiveScope({scope:connectionScope,live:false})}>Testnet</button>
    <button type="button" aria-pressed={live} onClick={()=>setLiveScope({scope:connectionScope,live:true})}>Live · Read only</button>
  </div>;
  const paper=match("Synthetic PAPER","Simulation");
  const cards=authorizedProfiles?.filter(p=>match([p.label,p.environment,p.provider,...p.markets].join(" "),p.markets.includes("crypto")?"Crypto":"India"));
  const groups=new Map<string,Profile[]>();
  if(delta&&live&&liveDelta)groups.set(liveDelta.provider,[liveDelta]);
  for(const card of cards??[]){
    if(card.provider==="delta-india")continue;
    const group=groups.get(card.provider)??[];
    group.push(card);groups.set(card.provider,group);
  }
  const canRead=workspace.snapshot().session?.permissions.includes("account.read");
  const dormant=canRead&&workspace.snapshot().session?.permissions.includes("catalog.read")&&authorizedProfiles&&
    team.isSuccess&&!team.isError&&team.data?dormantSavedCredentials(authorizedProfiles,team.data.saved):[];
  return <section className="broker-hub">
    <div className="broker-tools">
      <h1>Broker connections</h1>
      <input type="search" placeholder="Search brokers" aria-label="Search brokers" value={term} onChange={e=>setTerm(e.target.value)}/>
      {["All","India","Crypto","Simulation"].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}
      {control}
    </div>
    <p>Follow a setup guide to connect for this session. Broker links open in a new tab. Never send secrets by email or chat. LIVE trading is disabled; authorized production profiles are read only.</p>
    {guided&&!(guidedSetup==="delta-testnet"&&live)&&<section className="ws-panel broker-guided-setup" aria-label="Guided setup">
      <h2>{guidedSetup==="paper"?"Guided setup · PAPER":"Guided setup · Delta TESTNET"}</h2>
      {guidedSetup==="paper"?<p>Choose an eligible virtual wallet below, or explore other integrations. No exchange account or API key is required for PAPER.</p>:
        <p>{s.testnet?"Follow the Delta India TESTNET setup guide below. Open the credential form only if you want to connect a demo account.":"Delta TESTNET requires account, bot and audit permissions. You can review your access in Profile & Workspace or choose another setup."}</p>}
      <p>Nothing has been connected or changed by opening this guide. Resume the welcome guide from the header whenever you are ready.</p>
      <div className="broker-tools"><button type="button" onClick={()=>{setFilter("All");setTerm("");}}>Show all brokers</button>
        <Link className="ws-link" href="/settings">Review workspace access</Link></div>
    </section>}
    {team.isError?<p role="alert">Workspace settings unavailable. <button onClick={()=>void team.refetch()}>Retry</button></p>:
      team.data&&<TeamPanel key={scope} team={team.data} refresh={refresh}/>}
    {!s.discover?<p>Broker discovery requires catalogue access.</p>:s.directory.isPending?<p>Loading authorized profiles…</p>:
      s.directory.isError?<p role="alert">{readError(s.directory.error)}</p>:null}
    {showCommand&&command.isError&&<p role="alert">{command.variables.profile.label} · {readError(command.error)}</p>}
    {showCommand&&command.isSuccess&&!command.data&&<p role="status">{command.variables.profile.label} · {command.variables.action==="disconnect"?"Session disconnected":"Authorization completed"}</p>}
    {!!dormant.length&&<section className="ws-panel" aria-label="Unavailable saved broker connections">
      <h2>Unavailable saved broker connections</h2>
      {dormant.map(entry=><DormantCredentialRemoval key={JSON.stringify([scope,entry.environment,entry.revision])} scope={scope} entry={entry} refresh={refresh}/>)}
    </section>}
    <div className={list?"broker-cards broker-list":"broker-cards"}>
      {delta&&!live&&s.testnet&&<Integrations environments={environments} key={connectionScope} activeTestnet={s.active.mode==="testnet"}
        selectDelta={s.options.some(o=>o.id===deltaChoice.id)?()=>s.select(deltaChoice.id):undefined}/>}
      {delta&&!live&&!s.testnet&&<article className="ws-panel">
        <Brand provider="delta" name="Delta Exchange India · TESTNET"/>
        {environments}
        <p>Delta India TESTNET requires account, bot and audit access.</p>
        <BrokerSetup id="india-testnet" label="Delta India TESTNET" blocked/>
      </article>}
      {Array.from(groups,([provider,items])=>{
        const p=items.find(i=>i.environment===selected[provider])??items.find(i=>s.active.profile?.environment===i.environment)??items[0];
        const route=adapter(p),available=!!route&&canRead&&p.connection!=="unavailable"&&p.enabled.length>0;
        const linked=connected(p),expired=p.connection==="connected"&&!linked;
        const sandbox=p.provider==="upstox"&&p.environment==="upstox-sandbox"&&
          p.mode==="SANDBOX"&&p.access==="sandbox"&&!p.synthetic&&!p.execution;
        const setup=route?.environment??(sandbox?"upstox-sandbox":undefined);
        return <article key={provider} className="ws-panel">
          <Brand provider={provider} name={provider==="binance"?"Binance":items[0].label}/>
          {route?.delta?environments:<div className="broker-tools" role="group" aria-label={provider+" environments"}>
            {items.map(item=>items.length>1?<button key={item.environment} type="button" aria-pressed={item===p}
              onClick={()=>choose({...selected,[provider]:item.environment})}>{environmentName(item)}</button>:
              <span key={item.environment}>{environmentName(item)}</span>)}
          </div>}
          <div className="broker-tags"><span>{p.environment}</span><span>Read only</span>
            <strong>{!route?"Qualification pending":!available?team.data?.saved.some(i=>i.environment===p.environment)?"Check credentials or expiry":team.data?.protectedStorage&&team.data.role!=="viewer"?"Not configured":"Unavailable":linked?"Connected":expired?"Expired":"Disconnected"}</strong></div>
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
          {canRead&&route&&team.data&&!team.isError&&<BrokerCredentials key={scope+p.environment} profile={p} team={team.data} refresh={refresh}/>}
          {setup&&<BrokerSetup key={p.environment} id={setup} label={p.label}/>}
        </article>;
      })}
      {paper&&<PaperCard key={"paper:"+connectionScope} selection={s}/>}
      {!delta&&!paper&&!groups.size&&s.directory.isSuccess&&<p>No matching profiles.</p>}
    </div>
  </section>;
}
