import {workspaceAccess} from "../runtime-profile";
import {useFuturesQuery} from "../futures/shared";
import {lazy,Suspense,useEffect,useState,useSyncExternalStore} from "react";
import {useLocation} from "wouter";
import {DataState} from "@/components/terminal/states";
import {DemoRequestError} from "../workspace";
import {useSessionFoundation} from "../provider";
import {AutomationStudio,FlightRecorder,PortfolioView,RiskView} from "./paper";
import {QueryView,useAction,useDemoQuery} from "./common";
import type {DemoProfile,Models} from "../demo-api";

const Picks=lazy(()=>import("../expert-picks"));
const PickChart=lazy(()=>import("../expert-picks").then(module=>({default:module.PickChartHandoff})));
const Bots=lazy(()=>import("../bots"));
const Integrations=lazy(()=>import("../integrations"));
const FuturesWorkspace=lazy(()=>import("../futures"));
const futuresRoutes=new Set(["/","/alpha-lab","/Automation-page","/portfolio","/risk","/profit","/flight-recorder"]);
const Marketplace=lazy(()=>import("../futures/marketplace"));
const AlphaLab=lazy(()=>import("./alpha"));

export function DemoWorkspace(){
  const [route]=useLocation(),{workspace}=useSessionFoundation();
  const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
  const [surface,setSurface]=useState<"futures"|"spot"|"bots">("futures");
  const enabled=futuresRoutes.has(route),access=workspaceAccess(state.session?.permissions);
  const capability=useFuturesQuery("PAPER","catalogue",api=>api.catalogue("PAPER"),access.research);
  const automation=route==="/Automation-page";
  const paper=useDemoQuery("continuous-capability",async()=>workspace.futures().then(api=>api.botBoard()),automation&&access.bots);
  const bots=automation&&access.bots&&(surface==="bots"||!access.research);
  const showFutures=enabled&&capability.isSuccess&&surface!=="spot"&&!bots;
  const extensionMissing=capability.error instanceof DemoRequestError&&capability.error.status===404;
  const failure=capability.isError&&!extensionMissing;
  const switcher=enabled&&(capability.isSuccess||failure||automation&&paper.isSuccess)&&<div className="futures-mode-switch flex flex-wrap gap-2" aria-label="Trading workspace">
    {access.research&&!extensionMissing&&<button type="button" className="terminal-button" aria-pressed={!bots&&surface!=="spot"} onClick={()=>setSurface("futures")}>Futures terminal</button>}
    {access.research&&<button type="button" className="terminal-button" aria-pressed={surface==="spot"} onClick={()=>setSurface("spot")}>CR-01 spot</button>}
    {automation&&paper.isSuccess&&<button type="button" className="terminal-button" aria-pressed={bots} onClick={()=>setSurface("bots")}>Paper bots</button>}
  </div>;
  if((route==="/expert-picks"||route==="/analysis"&&new URLSearchParams(location.search).has("pickId"))&&!access.picks)return <DataState state="unavailable">Expert Picks permission is unavailable.</DataState>;
  if(route==="/expert-picks"||route==="/analysis"&&new URLSearchParams(location.search).has("pickId"))return <Suspense fallback={<DataState state="loading">Loading pick workspace…</DataState>}>
    {route==="/expert-picks"?<Picks key={workspace.viewKey("picks-route").join(":")}/>:<PickChart/>}
  </Suspense>;
  if(!access.research&&!bots)return <DataState state="unavailable">This workspace requires an additional capability.</DataState>;
  if(route==="/markets"||route==="/strategies") return <Suspense fallback={<DataState state="loading">Loading catalogue…</DataState>}><Marketplace route={route}/></Suspense>;
  if(route==="/integrations") return <div className="terminal-page">
    <Suspense fallback={<DataState state="loading">Loading integrations…</DataState>}><Integrations/></Suspense>
  </div>;
  if(enabled&&access.research&&capability.isPending) return <div className="terminal-page"><DataState state="loading">Checking workspace capabilities…</DataState></div>;
  return <>{switcher&&<div className="terminal-page futures-switch-page">{switcher}</div>}{bots?
    <div className="terminal-page futures-body-page"><Suspense fallback={<DataState state="loading">Loading bots…</DataState>}>
      <Bots key={state.session?.tenantId}/>
    </Suspense></div>:enabled&&failure&&surface!=="spot"?
    <div className="terminal-page"><DataState state="error" retry={()=>void capability.refetch()}>
      Futures capability discovery failed.</DataState></div>:showFutures?
    <div className="terminal-page futures-body-page"><Suspense fallback={<DataState state="loading">Loading futures terminal…</DataState>}>
      <FuturesWorkspace route={route}/>
    </Suspense></div>:<SpotWorkspace route={route} session={state.session!}/>}</>;
}

function SpotWorkspace({route,session}:{route:string;session:Models["Session"]}){
  const {workspace}=useSessionFoundation();
  const api=workspace.demo();
  const profile=useDemoQuery("profile",api.profile);
  return <div className="terminal-page space-y-5"><QueryView query={profile}>{value=><>
    {route==="/alpha-lab"?<Suspense fallback={<DataState state="loading">Loading Alpha Lab…</DataState>}>
      <AlphaLab profile={value} session={session}/>
    </Suspense>:<PaperRoutes route={route} profile={value} session={session}/>}
  </>}</QueryView></div>;
}

function PaperRoutes({route,profile,session}:{route:string;profile:DemoProfile;session:Models["Session"]}){
  const {workspace}=useSessionFoundation();
  const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
  const accounts=useDemoQuery("paper-accounts",()=>workspace.accounts("PAPER"));
  const verified=accounts.isSuccess&&accounts.data.items.some(a=>a.scope.accountId===profile.paperAccountId);
  const scoped=verified&&state.scope?.accountId===profile.paperAccountId;
  const action=useAction();
  const value=accounts.data?.items.find(a=>a.scope.accountId===profile.paperAccountId);
  // The fixed demo profile supplies an account ID. Install it only after the
  // authoritative grant appears, through the regular generation barrier.
  useEffect(()=>{
    if(verified&&value&&!scoped&&!state.accountDenied) void workspace.select(value.scope).catch(()=>{});
  },[workspace,verified,scoped,value,state.accountDenied]);
  if(!["/","/portfolio","/risk","/profit","/flight-recorder","/Automation-page"].includes(route))
    return <DataState state="unavailable">This route has no authorized feed or service in the synthetic demo.</DataState>;
  if(!scoped) return <QueryView query={accounts}>{()=>verified&&!state.accountDenied?
    <DataState state="loading">Selecting authorized PAPER wallet…</DataState>:
    <DataState state="unavailable" retry={()=>{void workspace.refresh();}}>PAPER wallet access unavailable.</DataState>}</QueryView>;
  return <>
    <div className="flex flex-wrap gap-2 items-center"><span className="terminal-mode">PAPER · Virtual wallet</span>
      <button className="terminal-button" disabled={action.busy} onClick={()=>action.execute(async()=>{
        await accounts.refetch();await workspace.queries.invalidateQueries();
      })}>Refresh workspace</button>
    </div>
    {action.problem&&<DataState state="error">{action.problem}</DataState>}
    {route==="/Automation-page"?<AutomationStudio profile={profile} session={session}/>:
      route==="/risk"||route==="/profit"?<RiskView key={route} profit={route==="/profit"}/>:
      route==="/flight-recorder"?<FlightRecorder/>:
      <PortfolioView key={route} heading={route==="/"?"Command Center":"Portfolio Intelligence"} showFills={route!=="/"}/>}
  </>;
}
