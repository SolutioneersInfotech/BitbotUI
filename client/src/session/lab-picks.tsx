import {useEffect,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Link} from "wouter";
import type {components} from "../api/futures.generated";
import {useSessionFoundation} from "./provider";
import {DemoRequestError} from "./workspace";
import {DataState} from "@/components/terminal/states";
import {formatDecimal} from "@/components/terminal/financial";
import {strategies} from "./market-picks-state";
import "./expert-picks.css";

type Board=components["schemas"]["LabReplayBoard"];
type Pick=Board["items"][number];
const cuts=[61,91,110,151,191,218,219,220,230];
const labels:Record<Board["health"],string>={disabled:"Disabled",warming:"Warming",running:"Evaluating",ready:"Checkpoint ready",degraded:"Evaluation delayed",complete:"Replay complete"};
const when=(value:string|null)=>value&&Number.isFinite(Date.parse(value))?new Date(value).toLocaleString(undefined,{timeZoneName:"short"}):"Not yet recorded";
function coherent(board:Board,history:boolean){
 if(!board.featureEnabled)return board.health==="disabled"&&board.items.length===0&&board.cut===null&&board.dataAsOf===null;
 if(board.health==="disabled")return false;
 if(board.cut===null)return board.dataAsOf===null&&board.items.length===0&&board.health!=="complete";
 if(!cuts.includes(board.cut)||board.dataAsOf===null||Date.parse(board.dataAsOf)!==(1000+board.cut)*86400000||(board.health==="complete")!==(board.cut===230))return false;
 const cutoff=Date.parse(board.dataAsOf);
 return board.items.every(p=>p.origin==="SIMULATED"&&p.previewAuthority==="NONE"&&Date.parse(p.effectiveAt)<=cutoff&&
   (typeof p.asOf==="string"&&Date.parse(p.asOf)<=cutoff)&&
   (history?p.status!=="ACTIVE":p.status==="ACTIVE"&&Date.parse(p.expiresAt)>cutoff));
}
function LabCard({pick:p}:{pick:Pick}){
 const strategy=Object.hasOwn(strategies,p.strategyId)?strategies[p.strategyId as keyof typeof strategies]:p.strategyId;
 return <article className="terminal-panel pick-card" aria-label={"LAB simulated pick "+p.pickId}>
    <header><div><p className="pick-eyebrow">SIMULATED · LAB · {p.timeframe??"1d"}</p><h2>{p.symbol??p.instrumentId} <span className={p.direction==="BUY"?"pick-buy":"pick-sell"}>{p.direction}</span></h2><p>{strategy} · {p.status} · Revision {p.revision}</p></div><div className="pick-score"><strong>{p.score.points}/100</strong><span>Heuristic, not probability</span></div></header>
    <p className="pick-caption">Historical synthetic signal {when(p.effectiveAt)} · Hypothetical values only, not today's market prices.</p>
    <dl className="pick-levels"><div><dt>Hypothetical entry zone</dt><dd>{formatDecimal(p.entryRange.low)} – {formatDecimal(p.entryRange.high)}</dd></div><div><dt>Hypothetical stop</dt><dd>{formatDecimal(p.stop)}</dd></div>
      {p.targets.map(t=><div key={t.id}><dt>Hypothetical {t.id}</dt><dd>{formatDecimal(t.price)}</dd></div>)}</dl>
    <p>{p.reason??"Synthetic strategy observation"}</p><p className="pick-caption">Replay validity until {when(p.expiresAt)} · No execution, alert or order authority.</p>
    <details><summary>Provenance and simulated observations</summary><p>{p.instrumentId} · {p.featureVersion??"Unavailable"} · {p.manifestHash??"Unavailable"}</p>
      {p.historicalOutcomes?.length?<ul>{p.historicalOutcomes.map((o,i)=><li key={i}>{o.kind} · {o.quality} · {when(o.observedAt)}</li>)}</ul>:<p>No hypothetical observations recorded yet.</p>}</details>
 </article>;
}
export function LabPicks(){
 const {workspace}=useSessionFoundation();
 const [history,setHistory]=useState(false),[cursor,setCursor]=useState<string>(),[notice,setNotice]=useState("");
 const filters={view:history?"history" as const:"current" as const,...(cursor?{cursor}:{})};
 const query=useQuery({queryKey:[...workspace.viewKey("lab-replay"),filters],queryFn:()=>workspace.labPicks(filters),gcTime:0,retry:false,
    refetchOnWindowFocus:true,refetchIntervalInBackground:false,refetchInterval:q=>["disabled","complete"].includes(q.state.data?.health??"")?false:10000});
 const code=query.error instanceof DemoRequestError?query.error.status:0;
 useEffect(()=>{if(code===410&&cursor){setCursor(undefined);setNotice("Replay advanced. Returned to the first page.");}},[code,cursor]);
 const board=query.data;
 const valid=!!board&&coherent(board,history);
 const progress=board?.cut===null||board?.cut===undefined?0:Math.max(0,cuts.indexOf(board.cut)+1);
 const switchView=(v:boolean)=>{setHistory(v);setCursor(undefined);setNotice("");};
 return <section className="terminal-page expert-picks market-picks" aria-label="Automatic synthetic LAB replay">
   <header className="picks-heading"><div><h1>Expert Picks</h1><p>LAB replay · SIMULATED only · Automatic finite strategy evaluation on a fixed synthetic dataset. No broker connection or real market data required.</p></div><button className="terminal-button" disabled={query.isFetching} onClick={()=>void query.refetch()}>Refresh LAB replay</button></header>
   <div className="terminal-panel scan-health"><strong>Not live or tradable</strong><p>These are hypothetical synthetic observations, not market recommendations, calibrated probabilities, execution instructions or alerts. Real-market access remains subject to separately approved data rights.</p></div>
   <div className="pick-actions"><button className="terminal-button" aria-pressed={!history} onClick={()=>switchView(false)}>Current at replay cut</button><button className="terminal-button" aria-pressed={history} onClick={()=>switchView(true)}>Replay history</button></div>
   {notice&&<p role="status">{notice}</p>}
   {query.isPending?<DataState state="loading">Reading authorized LAB replay…</DataState>:query.isError||!valid||!board?<DataState state="error" retry={()=>void query.refetch()}>{code===403?"LAB replay requires picks.read and an authorized primary PAPER workspace.":"Could not verify the LAB replay checkpoint. Refresh to try again."}</DataState>:
   <>
     <section className="terminal-panel scan-health lab-progress" aria-label="LAB scanner health">
       <h2>{labels[board.health]}</h2><p>{progress} of 9 checkpoints · {board.cut===null?"No synthetic bars evaluated":board.cut+" of 230 synthetic bars"}</p>
       <progress aria-label="LAB checkpoint progress" value={progress} max={cuts.length}/>
       <dl className="pick-levels"><div><dt>Synthetic data cutoff</dt><dd>{when(board.dataAsOf)}</dd></div><div><dt>Last wall-clock scan attempt</dt><dd>{when(board.lastAttempt)}</dd></div><div><dt>Last successful processing</dt><dd>{when(board.lastSuccess)}</dd></div><div><dt>Status checked (wall clock)</dt><dd>{when(board.checkedAt)}</dd></div></dl>
       {board.health==="complete"&&<p>The finite replay is complete. The final synthetic snapshot does not represent ongoing market monitoring.</p>}
       {board.health==="running"&&<p>Evaluating the next checkpoint. Any shown opportunities are from the previous successful cutoff.</p>}
       {board.health==="degraded"&&<p role="alert">The latest evaluation is delayed. Any shown opportunities use only the last successful synthetic cutoff.</p>}
     </section>
     {!board.featureEnabled?<DataState state="unavailable">LAB replay is disabled by the operator. You can still explore the <Link href="/expert-picks?view=simulation">manual Simulation</Link>.</DataState>:
      board.items.length?<><p className="pick-caption">{board.count} hypothetical {history?"historical outcomes":"plans at the replay cutoff"}</p><div className="picks-grid">{board.items.map(p=><LabCard key={p.pickId+":"+p.revision} pick={p}/>)}</div></>:
      board.cut===null?<DataState state={board.health==="degraded"?"error":"loading"}>Waiting for the first successful synthetic checkpoint.</DataState>:
      <DataState state="empty">{history?"No hypothetical historical outcomes at this replay cutoff.":"No qualifying hypothetical opportunities at this replay cutoff."}</DataState>}
     {board.featureEnabled&&<div className="pick-actions"><button className="terminal-button" disabled={!cursor} onClick={()=>setCursor(undefined)}>First page</button><button className="terminal-button" disabled={!board.nextCursor||query.isFetching} onClick={()=>setCursor(board.nextCursor??undefined)}>Next page</button></div>}
   </>}
 </section>;
}
