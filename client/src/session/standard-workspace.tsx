import {lazy,Suspense,useSyncExternalStore} from 'react';import {useLocation,useSearchParams,Link} from 'wouter';
import {useSessionFoundation} from './provider';import {standardRoute,destinations,isDestination} from './standard-routes';
import './workspaces.css';
const Bots=lazy(()=>import('./bots'));const TestnetBots=lazy(()=>import('./testnet-bots'));const BrokerDirectory=lazy(()=>import('./broker-directory').then(m=>({default:m.BrokerDirectory})));
const BrokerWorkspace=lazy(()=>import('./broker-workspace'));const Picks=lazy(()=>import('./expert-picks'));
const PickChart=lazy(()=>import('./expert-picks').then(m=>({default:m.PickChartHandoff})));
const Research=lazy(()=>import('./demo/workspace').then(m=>({default:m.DemoWorkspace})));
const MarketView=lazy(()=>import("./market-view"));
const ProfileWorkspace=lazy(()=>import("./profile-workspace"));
import {Launch} from "@/components/terminal/launch";

import type {WorkspaceSelection} from "./use-workspace-selection";
import {parseGuideSetup} from "./onboarding-guide-model";

export default function StandardWorkspace({selection}:{selection:WorkspaceSelection}){

 const [route]=useLocation(),{workspace}=useSessionFoundation();const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);

 const [params]=useSearchParams();
 const read=selection.active.mode==="read";
 const surface=read&&isDestination(route)?route:standardRoute(route,state.session?.permissions??[],params.has('pickId'));
 const hasResearch=Boolean(state.session?.permissions.includes('research.read'));
 const hasTestnetAccess=selection.testnet;
 const choice=isDestination(surface);
 if(surface==="settings")return <Suspense fallback={<Launch message="Loading profile…" overlay/>}><ProfileWorkspace selection={selection}/></Suspense>;
 if(selection.pending)return <Launch message="Discovering authorized brokers…" overlay/>;
 const profileView=selection.active.mode;
 return <><Suspense fallback={<Launch message="Loading view…" overlay/>}>
 {read&&(choice||surface==="analysis")?
  <BrokerWorkspace key={JSON.stringify([selection.active.id,selection.active.profile?.expiresAt])} active={selection.active} route={surface}/>:
 surface==="/markets"?(state.session?.permissions.includes("account.read")?
   <section key="public-markets" className="terminal-page"><h1 className="sr-only">Markets</h1>
     <MarketView screen instruments={selection.instruments} choice={selection.active}/></section>:
   <Restricted feature="Markets"/>):
 choice?<div key={JSON.stringify([surface,selection.active.id,params.get("strategy")])} className="workspace-route">
   {profileView==="research"?(hasResearch?<Research/>:<Restricted feature="Research"/>):
    profileView==="testnet"?!hasTestnetAccess?<Restricted feature="Delta India TESTNET"/>:
      <div className="terminal-page"><TestnetBots route={surface} title={destinations[surface]} manage={surface==="/Automation-page"}/></div>:
      <div className="terminal-page"><Bots choice={selection.active} route={surface} title={destinations[surface]} manage={surface==="/Automation-page"}/></div>}
 </div>:
 surface==='integrations'?<div className="terminal-page">
   <section className="terminal-panel desk-modes" aria-label="Workspace selection">
    <label>Workspace and broker <select className="terminal-button" value={selection.active.id} onChange={e=>selection.select(e.target.value)}>
      {!selection.options.some(o=>o.id===selection.active.id)&&<option disabled value={selection.active.id}>{selection.active.label} · unavailable</option>}
      {selection.options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
    </select></label>
    {selection.failed&&<button className="terminal-button" onClick={selection.retry}>Retry broker discovery</button>}
   </section>
   <BrokerDirectory selection={selection} guidedSetup={parseGuideSetup(params.get("setup"))}/>
 </div>:
 surface==='research'?<Research/>:surface==='picks'?<Picks/>:surface==='pick-chart'?<PickChart/>:
 surface==='analysis'&&state.session?.permissions.includes("account.read")?<section key="technical-analysis" className="terminal-page ta-analysis-page"><h1>Technical Analysis</h1><MarketView analysis choice={selection.active} instruments={selection.instruments}/></section>:
 <Restricted feature={surface==="picks-denied"?"Expert Picks":surface==="research-denied"?"Alpha Lab":route==="/analysis"?"Technical Analysis":isDestination(route)?destinations[route]:"Page unavailable"}/>}
 </Suspense></>;
}

function Restricted({feature}:{feature:string}){
 const description=feature==="Expert Picks"?"Explore simulated signals and historical chart evidence. Access requires Expert Picks read permission. Managing alerts requires separate notification management permission.":
  feature==="Alpha Lab"?"Replay historical scenarios and inspect strategy results. Access requires research read and run grants.":
  feature==="Delta India TESTNET"?"Broker access requires account read, audit read and bot management grants.":
  feature==="Technical Analysis"||feature==="Markets"?"Public chart access requires account read permission. No broker connection is needed.":
  "This view is unavailable for the current workspace.";
 return <section className="terminal-page"><div className="terminal-panel ws-restricted">
  <small>Access restricted</small><h1>{feature}</h1><p>{description}</p>
  <p>Check your organization in Workspace settings or request access from its administrator.</p>
  <div className="flex flex-wrap gap-2"><Link href="/settings" className="terminal-button">Workspace settings</Link>
    <Link href="/" className="terminal-button">Command Center</Link></div>
 </div></section>;
}
