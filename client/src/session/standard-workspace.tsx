import {lazy,Suspense,useSyncExternalStore} from 'react';import {useLocation,useSearchParams,Link} from 'wouter';
import {useSessionFoundation,type ExecutionView} from './provider';import {standardRoute,destinations,isDestination} from './standard-routes';
import {DataState} from '@/components/terminal/states';import './workspaces.css';
const Bots=lazy(()=>import('./bots'));const TestnetBots=lazy(()=>import('./testnet-bots'));const Integrations=lazy(()=>import('./integrations'));const Picks=lazy(()=>import('./expert-picks'));
const PickChart=lazy(()=>import('./expert-picks').then(m=>({default:m.PickChartHandoff})));
const Research=lazy(()=>import('./demo/workspace').then(m=>({default:m.DemoWorkspace})));
const MarketView=lazy(()=>import("./market-view"));
import {Launch} from "@/components/terminal/launch";

export default function StandardWorkspace(){

 const [route,navigate]=useLocation(),{workspace}=useSessionFoundation();const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);

 const [params]=useSearchParams();
 const surface=standardRoute(route,state.session?.permissions??[],params.has('pickId'));
 const hasResearch=Boolean(state.session?.permissions.includes('research.read'));
 const hasTestnetAccess=Boolean(state.session?.permissions.includes('bot.manage')&&state.session?.permissions.includes('account.read')&&state.session?.permissions.includes('audit.read'));
 const choice=isDestination(surface);
 const mode=params.get("mode");
 const profileView=mode==="testnet"||mode==="research"||mode==="paper"?mode:"paper";
 const setProfileView=(view:ExecutionView)=>{
  navigate(route+"?mode="+view);
 };
 return <>{choice&&<div className="terminal-page desk-modes" aria-label="Execution mode">
  <button className="terminal-button" aria-pressed={profileView==='paper'} onClick={()=>setProfileView('paper')}>PAPER (Synthetic)</button>
  {hasTestnetAccess&&<button className="terminal-button" aria-pressed={profileView==='testnet'} onClick={()=>setProfileView('testnet')}>TESTNET (Delta India)</button>}
  {hasResearch&&<button className="terminal-button" aria-pressed={profileView==='research'} onClick={()=>setProfileView('research')}>BACKTEST / PAPER research</button>}

 </div>}<Suspense fallback={<Launch message="Loading view…"/>}>
 {surface==="/markets"&&state.session?.permissions.includes("account.read")&&<div className="terminal-page"><MarketView screen/></div>}
 {choice?<div key={surface+profileView+params.get("strategy")} className="workspace-route">
   {profileView==="research"?(hasResearch?<Research/>:<Restricted feature="Research"/>):
    profileView==="testnet"?!hasTestnetAccess?<Restricted feature="Delta India TESTNET"/>:
      <div className="terminal-page"><TestnetBots route={surface} title={destinations[surface]} manage={surface==="/Automation-page"}/></div>:
      <div className="terminal-page"><Bots route={surface} title={destinations[surface]} manage={surface==="/Automation-page"}/></div>}
 </div>:
 surface==='integrations'?(hasTestnetAccess?<div className="terminal-page"><Integrations/></div>:<section className="terminal-page"><h1>Integrations</h1><DataState state="error">Unauthorized: TESTNET broker integrations require bot, account, and audit permissions.</DataState></section>):
 surface==='research'?<Research/>:surface==='picks'?<Picks/>:surface==='pick-chart'?<PickChart/>:
 surface==='analysis'&&state.session?.permissions.includes("account.read")?<section className="terminal-page"><h1>Technical Analysis</h1><MarketView large/></section>:
 <Restricted feature={surface==="picks-denied"?"Expert Picks":surface==="research-denied"?"Alpha Lab":route==="/analysis"?"Technical Analysis":isDestination(route)?destinations[route]:"Page unavailable"}/>}
 </Suspense></>;
}

function Restricted({feature}:{feature:string}){
 const description=feature==="Expert Picks"?"Explore simulated signals and historical chart evidence. Access requires Expert Picks and audit read grants.":
  feature==="Alpha Lab"?"Replay historical scenarios and inspect strategy results. Access requires research read and run grants.":
  feature==="Delta India TESTNET"?"Broker access requires account read, audit read and bot management grants.":
  "This view is unavailable for the current workspace.";
 return <section className="terminal-page"><div className="terminal-panel ws-restricted">
  <small>Access restricted</small><h1>{feature}</h1><p>{description}</p>
  <p>Check your organization in Workspace settings or request access from its administrator.</p>
  <Link href="/" className="terminal-button">Command Center</Link>
 </div></section>;
}
