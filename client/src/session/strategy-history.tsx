import {useEffect,useState,useSyncExternalStore} from "react";
import {useQuery} from "@tanstack/react-query";
import type {Models} from "./futures/shared";
import {useSessionFoundation} from "./provider";

type Report=Models["HistoryReport"];
const day=86400000;
const periods=[7,15,30,90,180,365];
const pct=(n:string|null)=>n===null?"—":(Number(n)>0?"+":"")+n+"%";

export function useHistory(enabled:boolean,mode:string){
 const {workspace}=useSessionFoundation();
 const session=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
 const allowed=enabled&&mode==="testnet"&&session.phase==="ready"&&
  !!session.session?.permissions.includes("catalog.read")&&session.session.permissions.includes("research.read");
 const canRun=allowed&&!!session.session?.permissions.includes("research.run");
 const scope=workspace.viewKey("strategy-history");
 const [selection,select]=useState("");
 const [period,setPeriod]=useState(30);
 const [custom,apply]=useState<{key:string;start:string;end:string}>();
 const catalogue=useQuery({queryKey:scope,queryFn:({signal})=>workspace.strategyHistory(signal),
  enabled:allowed,retry:false,gcTime:0,refetchInterval:300_000,refetchIntervalInBackground:false});
 const datasets=allowed&&catalogue.isSuccess?catalogue.data.datasets.filter(d=>Date.parse(d.expiresAt)>Date.now()):[];
 const d=datasets.find(x=>x.id===selection)??datasets[0];
 const [tick,refresh]=useState(0);
 useEffect(()=>{
  if(!d)return;
  const timer=setTimeout(()=>refresh(x=>x+1),Math.min(86400000,Date.parse(d.expiresAt)-Date.now()+1));
  return ()=>clearTimeout(timer);
 },[d,tick]);
 const key=JSON.stringify([scope,d]);
 const days=d?(Date.parse(d.end)-Date.parse(d.start))/day:0;
 const range=period>days?periods.filter(p=>p<=days).at(-1)??0:period;
 const interval=d&&range?{start:new Date(Date.parse(d.end)-range*day).toISOString().slice(0,10),end:d.end}:custom?.key===key?custom:undefined;
 const length=interval?(Date.parse(interval.end)-Date.parse(interval.start))/day:0;
 const body=d&&interval&&length>=7&&length<=366?{id:d.id,sha256:d.sha256,start:interval.start,end:interval.end}:undefined;
 const [attempt,retry]=useState(0);
 const queryKey=[...scope,d,body,attempt,canRun];
 const query=useQuery({queryKey,enabled:canRun&&!!body,gcTime:0,retry:false,staleTime:60000,
  queryFn:async({signal})=>{
   if(!canRun||!body)throw Error("Historical replay unavailable");
   const value=await workspace.replayHistory(body,signal);
   if(value.status==="ready"){
    const r=value.report;
    const provenance=r.provenance;
    if(!d||r.id!==body.id||r.sha256!==body.sha256||r.start!==body.start||r.end!==body.end||
       provenance.datasetId!==d.id||provenance.archive.sha256!==d.sha256||provenance.archive.end!==d.end||
       provenance.provider!==d.provider||provenance.instrument!==d.instrument||provenance.quote!==d.quote||provenance.frame!==d.frame||
       provenance.feeBps!==d.feeBps||provenance.slippageBps!==d.slippageBps||provenance.model!==r.model||
       new Set(r.results.map(x=>x.strategyId)).size!==r.results.length||r.results.some(x=>x.metrics&&x.metrics.strategyId!==x.strategyId))
      throw Error("Historical scope mismatch");
   }
   return value;
  },
  refetchInterval:q=>q.state.status==="success"&&q.state.data?.status==="pending"&&q.state.dataUpdateCount<40?5000:false,
  refetchIntervalInBackground:false});
 // Observe the update clock even when identical pending bodies share data.
 const readCount=query.dataUpdatedAt>0?(workspace.queries.getQueryState(queryKey)?.dataUpdateCount??0):0;
 const result=canRun&&body&&query.isSuccess?query.data:undefined;
 const report=result?.status==="ready"?result.report:undefined;
 const reason=mode!=="testnet"?"PAPER uses different strategy rules. Historical comparisons cover TESTNET candle rules only.":
  !allowed?"Catalogue and research read access required.":catalogue.isError?"Cannot verify historical data access.":
  catalogue.isPending?"Checking data coverage…":!d?"No approved historical data for this workspace. Ask the workspace owner to connect a licensed archive.":null;
 if(reason||!d)return {controls:<p role="status">{reason} {allowed&&catalogue.isError&&<button onClick={()=>void catalogue.refetch()}>Retry</button>}</p>};
 const issue=query.isError?"Could not verify results. Check access and retry.":result?.status==="failed"?"Archive validation or replay failed. Contact the workspace owner.":
  result?.status==="busy"?"Research queue full. Retry later.":result?.status==="pending"&&readCount>=40?"Replay still pending. Check again later.":null;
 return {report,controls:<section aria-label="Historical market research" className="history-panel">
  <div className="history-options">
   <label>Market and interval<select value={d.id} onChange={e=>select(e.target.value)}>
    {datasets.map(x=><option key={x.id} value={x.id}>{x.instrument} · {x.frame} · {x.provider} · {x.quote}</option>)}
   </select></label>
   {canRun&&<label>Lookback<select value={range} onChange={e=>setPeriod(Number(e.target.value))}>
    {periods.map(p=><option key={p} disabled={p>days} value={p}>{p} days</option>)}<option value={0}>Custom</option>
   </select></label>}
   {canRun&&!range&&<form className="history-options" key={key} onSubmit={e=>{
    e.preventDefault();const form=new FormData(e.currentTarget);
    apply({key,start:String(form.get("start")),end:String(form.get("end"))});
   }}>
    <label>From<input name="start" type="date" min={d.start} max={d.end} defaultValue={interval?.start??d.start} required/></label>
    <label>Until (exclusive)<input name="end" type="date" min={d.start} max={d.end} defaultValue={interval?.end??d.end} required/></label>
    <button className="terminal-button">Run backtest</button>
   </form>}
  </div>
  <p role="status">{!canRun?"Historical data coverage is visible. Running or retrieving a replay requires research run access.":!body?"Choose 7–366 complete UTC days.":issue?<>{issue} <button onClick={()=>retry(n=>n+1)}>Check again</button></>:report?
   <>{report.start} → {report.end} (exclusive) · {report.bars} candles · Buy &amp; hold {pct(report.benchmark)} · Calculated {report.generatedAt.slice(0,16).replace("T"," ")} UTC</>:"Preparing historical comparison…"}</p>
  <details><summary>Hypothetical · {d.feeBps} bps fees + {d.slippageBps} bps slippage per side</summary>
   <p>Closed signals fill at the next open. Up to three units, fixed 2% stop and 4% target at close, exit at the final close. No funding, margin or liquidity model. These are research estimates, not account returns.</p>
   <p>Available {d.start} → {d.end} UTC (exclusive). Archive SHA-256 {d.sha256} · {report?.model}</p>
  </details>
 </section>};
}

export function HistoryCard({id,report}:{id:string;report?:Report}){
 if(!report)return null;
 const m=report.results.find(x=>x.strategyId===id)?.metrics;
 if(!m)return <small>No valid replay for this strategy.</small>;
 const values=[0,...m.curve.map(p=>Number(p.netPct))];
 const low=Math.min(...values),high=Math.max(...values);
 const y=(v:number)=>high===low?30:56-52*(v-low)/(high-low);
 const from=Date.parse(report.start),duration=Date.parse(report.end)-from;
 return <section className="history-card" aria-label="Historical results">
  <strong>Net return <span data-sign={Math.sign(Number(m.netPct))}>{pct(m.netPct)}</span></strong>
  <svg viewBox="0 0 260 60" role="img" aria-label={"Cumulative net return ending at "+pct(m.netPct)}>
   <path d={"M0 "+y(0)+"h260"} stroke="currentColor" strokeDasharray="3 4" opacity=".45"/>
   <polyline stroke="var(--astra-accent)" strokeWidth="2" fill="none" points={"0,"+y(0)+" "+m.curve.map(p=>260*(p.time*1000-from)/duration+","+y(Number(p.netPct))).join(" ")}/>
  </svg>
  <dl>{[["Max drawdown",m.drawdownPct+"%"],["Round trips",m.trades],["Win rate",m.winRate===null?"—":m.winRate+"%"],["Profit factor",m.profitFactor],["Sharpe",m.sharpe],["Sortino",m.sortino]].map(([label,v])=><div key={label}><dt>{label}</dt><dd>{v??"—"}</dd></div>)}</dl>
  <details><summary>Holdout {pct(m.holdout)} · Regimes</summary>
   <p>Final quarter replayed from flat. A missing holdout means insufficient data or an invalid fresh-capital replay, not a zero return. Annualized ratios require 30 bars and a nonzero denominator.</p>
   <p>Contribution by prior 20-bar return (bull above 2%, bear below −2%).</p>
   {m.regimes.map(r=><p key={r.name}>{r.name} · {r.bars} bars · {pct(r.contribution)}</p>)}
  </details>
 </section>;
}
