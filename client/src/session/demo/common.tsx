import {useRef,useState,type ReactNode} from "react";
import {useQuery,type UseQueryResult} from "@tanstack/react-query";
import {DataState} from "@/components/terminal/states";
import {formatDecimal} from "@/components/terminal/financial";
import {useSessionFoundation} from "../provider";
import {DemoRequestError} from "../workspace";
import type {Models} from "../demo-api";

export const time=(value:string)=>new Date(value).toISOString().replace("T"," ").replace("Z"," UTC");
export const money=(value:Models["Money"])=>formatDecimal(value.amount," "+value.currency);
export function measured(value:Models["MeasuredMoney"]) {
  return "value" in value?money(value.value)+(value.state==="stale"?" (stale)":""):value.reason;
}

export function useDemoQuery<T>(resource:string,read:()=>Promise<T>,enabled=true){
  const {workspace}=useSessionFoundation();
  return useQuery({queryKey:workspace.viewKey("demo:"+resource),queryFn:read,enabled,
    retry:false,refetchOnWindowFocus:true});
}

export function QueryView<T>({query,children}:{
  query:UseQueryResult<T>;children:(data:T)=>ReactNode
}){
  if(query.isPending) return <DataState state="loading">Reading scoped simulation data…</DataState>;
  if(query.isError) return <DataState state="error" retry={()=>{void query.refetch();}}>{failure(query.error)}</DataState>;
  return children(query.data);
}
export function failure(error:unknown){
  if(error instanceof DemoRequestError){
    if(error.status===404) return "Resource or account access unavailable.";
    if(error.status===412||error.status===428) return "The version changed. Refresh and request a fresh preview or command.";
    if(error.status===429) return "A bounded worker is busy. Try again after this batch finishes.";
    if(error.status===409) return "The operation is pending, conflicting, or fenced. Check status and retry.";
    if(error.status===410) return "This page expired. Return to the first page.";
  }
  return "Operation unavailable. Check status before retrying.";
}

export function useAction(){
  const active=useRef(false);
  const [busy,setBusy]=useState(false),[problem,setProblem]=useState("");
  const execute=(work:()=>Promise<unknown>)=>{
    if(active.current) return;
    active.current=true;setBusy(true);setProblem("");
    void Promise.resolve().then(work).catch(error=>setProblem(failure(error))).finally(()=>{
      active.current=false;setBusy(false);
    });
  };
  return {busy,problem,execute};
}

export function stored(key:string){
  try{return sessionStorage.getItem(key)??"";}catch{return "";}
}
export function remember(key:string,value:string){
  try{sessionStorage.setItem(key,value);}catch{/* The current tab can still complete the command. */}
}
const volatileKeys=new Map<string,string>();
export function commandKey(name:string){
  const key=stored(name)||volatileKeys.get(name)||crypto.randomUUID();
  volatileKeys.set(name,key);remember(name,key);return key;
}
export function identity(session:Models["Session"]){
  return "astra.demo."+session.userId+"."+session.tenantId;
}

export function Fills({rows,instrument}:{rows:Models["Fill"][];instrument?:Models["Instrument"]}){
  if(!rows.length)return <DataState state="empty">No confirmed simulated fills.</DataState>;
  return <div className="overflow-x-auto" tabIndex={0} aria-label="Confirmed simulated fills">
    <table className="demo-table"><caption>Confirmed simulated fills</caption><thead><tr>
      <th scope="col">Time (UTC)</th><th scope="col">Side</th><th scope="col">Lots</th><th scope="col">Price</th><th scope="col">Fees</th>
    </tr></thead><tbody>{rows.map(row=><tr key={row.fillId}><td>{time(row.occurredAt)}</td><td>{row.side}</td>
      <td>{formatDecimal(row.lots)}</td><td>{formatDecimal(row.price)+(instrument?.specId===row.specId?" "+instrument.settlementCurrency:" · currency unavailable")}</td>
      <td>{row.feeStatus!=="complete"?"Incomplete":row.fees.map(money).join(", ")||"Unavailable"}</td></tr>)}</tbody></table>
  </div>;
}
