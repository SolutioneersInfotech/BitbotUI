import {useQuery} from "@tanstack/react-query";
import {useEffect,useState} from "react";
import {useSessionFoundation} from "./provider";
import {connected,readError,supports,unavailableProfile,type Profile,type Read,type Observation} from "./broker-read";
import type {components} from "../api/futures.generated";

export type Models=components["schemas"];
export function useObservation(profile:Profile,query?:Read){
  const {workspace}=useSessionFoundation();
  const enabled=!!query&&connected(profile)&&supports(profile,query.resource);
  // Two requests per observation. Keep a full day in one Breeze tab below its daily cap.
  const poll=query?.resource==="account"?(profile.environment==="breeze-read"?60000:12000):query?.resource==="quote"?10000:60000;
  const result=useQuery<Observation>({
    queryKey:[...workspace.viewKey("broker-observation"),profile.environment,profile.expiresAt,query],
    queryFn:({signal})=>workspace.brokerRead(profile,query!,signal),
    enabled:q=>enabled&&(q.state.error as {status?:number}|null)?.status!==403,
    gcTime:0,staleTime:poll/2,retry:false,refetchOnWindowFocus:false,
    refetchInterval:q=>q.state.error||!connected(profile)?false:poll,
  });
  const denied=(result.error as {status?:number}|null)?.status===403;
  useEffect(()=>{
    if(denied)void workspace.queries.invalidateQueries({queryKey:workspace.viewKey("broker-directory")});
  },[denied,workspace]);
  const value=enabled&&!denied?result.data:undefined;
  return {value,error:result.error,retry:()=>void result.refetch(),enabled};
}

export function Evidence({result}:{result:ReturnType<typeof useObservation>}){
  const {value,error,enabled}=result;
  const [,tick]=useState(0);
  const time=value?.resource==="quote"&&"at" in value.data?value.data.at:value?.observedAt;
  const age=Date.now()-(time??0);
  useEffect(()=>{
    if(time===undefined||value?.freshness!=="fresh"||age<0||age>=15000)return;
    const timer=setTimeout(()=>tick(n=>n+1),15001-age);
    return ()=>clearTimeout(timer);
  },[time,value?.freshness,age]);
  if(!enabled)return null;
  const label=error?"Last known":value?.freshness==="historical"?"Historical":
    value?.freshness==="fresh"&&age>=0&&age<15000?"Fresh":"Stale";
  return <small className="broker-summary">
    {value&&time!==undefined&&<span>{label} · {new Date(time).toLocaleString()} · REST{value.stream?" · Stream hints":""} </span>}
    {error?<span role="alert">{readError(error)} {!unavailableProfile(error)&&<button onClick={result.retry}>Retry</button>}</span>:!value?"Loading observations…":null}
  </small>;
}
