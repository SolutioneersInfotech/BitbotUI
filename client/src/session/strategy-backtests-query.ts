import {useSyncExternalStore} from "react";
import {useQuery} from "@tanstack/react-query";
import {useSessionFoundation} from "./provider";
import {DemoRequestError,WorkspaceAuthError,isTransientWorkspaceError} from "./workspace";
import {boardRefreshInterval,validDailyBoard,type BacktestState,type BacktestBoard} from "./strategy-backtests-model";

/** One read-only, mode-independent catalogue snapshot per current workspace.
 * Choosing a period or strategy never starts a backend computation or fetch. */
export function useStrategyBacktests(enabled:boolean):{state:BacktestState;retry?:()=>void}{
 const {workspace}=useSessionFoundation();
 const session=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
 const allowed=enabled&&session.phase==="ready"&&!!session.session?.permissions.includes("catalog.read");
 const query=useQuery<BacktestBoard>({
  queryKey:workspace.viewKey("strategy-backtests"),
  queryFn:async({signal})=>{
   const value=await workspace.strategyBacktests(signal);
   if(!validDailyBoard(value))throw Error("Invalid daily backtest evidence");
   return value;
  },
  enabled:allowed,staleTime:60_000,gcTime:0,refetchOnMount:"always",refetchOnWindowFocus:true,
  refetchOnReconnect:true,retry:false,refetchIntervalInBackground:false,
  refetchInterval:({state})=>state.status==="error"?false:boardRefreshInterval(state.data),
 });
 if(!allowed)return {state:{kind:"denied"}};
 const retry=()=>{if(!query.isFetching)void query.refetch();};
 if(query.isError){
  if(isTransientWorkspaceError(query.error)&&query.data&&query.isFetchedAfterMount&&!query.isPlaceholderData)
   return {state:{kind:"board",board:query.data,refreshing:query.isFetching,refreshFailed:true},retry};
  const status=query.error instanceof DemoRequestError||query.error instanceof WorkspaceAuthError?query.error.status:undefined;
  if(status===403)return {state:{kind:"denied"}};
  return {state:{kind:status===404?"unavailable":"error"},retry};
 }
 if(query.fetchStatus==="paused")return {state:query.data&&query.isFetchedAfterMount&&!query.isPlaceholderData?{kind:"board",board:query.data,refreshing:false,refreshFailed:true}:{kind:"error"},retry};
 if(query.isSuccess&&query.isFetchedAfterMount&&!query.isPlaceholderData)
  return {state:{kind:"board",board:query.data,refreshing:query.isFetching},retry};
 return {state:{kind:"loading"},retry};
}
