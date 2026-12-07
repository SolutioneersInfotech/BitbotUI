import {lazy,Suspense,useEffect,useSyncExternalStore} from "react";
import {useLocation} from "wouter";
import {DataState} from "@/components/terminal/states";
import {useSessionFoundation} from "../provider";
import {AutomationStudio,FlightRecorder,PortfolioView,RiskView} from "./paper";
import {QueryView,useAction,useDemoQuery} from "./common";
import type {DemoProfile,Models} from "../demo-api";

const AlphaLab=lazy(()=>import("./alpha"));

export function DemoWorkspace(){
  const [route]=useLocation(),{workspace}=useSessionFoundation();
  const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
  const api=workspace.demo(),session=state.session!;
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
