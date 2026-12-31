import {useEffect,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {DataState} from "@/components/terminal/states";
import {useSessionFoundation} from "./provider";
import {SpotReadError,WorkspaceAuthError} from "./workspace";
import {spotCurrent,spotReadNow,type SpotBoard,type SpotObservation} from "./tradeastra-spot-model";
import "./tradeastra-spot.css";

const timestamp=(n:number|null)=>n===null?"Not yet available":new Date(n).toLocaleString(undefined,{timeZoneName:"short"});
const reason:Record<NonNullable<SpotBoard["reason"]>,string>={
    feature_disabled:"The independent spot scanner is not enabled on this deployment.",
    source_unconfigured:"No qualified independent market-data source is configured. No spot observations are available.",
    source_degraded:"The scanner cannot verify current finalized data. No stale observation is shown.",
    minimum_chunk_budget_insufficient:"The reviewed request budget cannot complete even the smallest scan. Operator review is required.",
    source_capacity_insufficient:"The reviewed request budget cannot sustainably scan this source with the selected verification method. Operator review is required; no spot observation is shown.",
    waiting_for_complete_hours:"Collecting finalized, traded hours. At least 192 continuous qualifying hours are needed; gaps extend warm-up.",
    quality_policy_required:"Traded-hour coverage is available, but the required data-quality review is not active.",
    insufficient_quality:"Some traded hours did not meet the reviewed quality thresholds. No directional observation is shown.",
    awaiting_evaluation:"The required coverage is qualified. Waiting for the next stored research evaluation.",
    finalized_data_stale:"The finalized data is no longer current for this hourly observation.",
    evaluation_failed:"The current research evaluation could not be verified. No directional observation is shown.",
};
const label:Record<SpotBoard["status"],string>={
    disabled:"Scanner disabled",unconfigured:"Source not configured",warming:"Warming up",ready:"Qualified observation",
    "healthy-empty":"No qualified directional signal",degraded:"Scanner degraded",stale:"Finalized data stale",
};
const evidenceLabel:Record<NonNullable<SpotBoard["instrument"]>["evidence"],string>={
    "finalized-hour-range-sampled-hashes":"Finalized hour ranges with sampled canonical block hashes. Individual logs are not independently verified; no per-swap timestamps.",
    "finalized-hour-range-all-events":"Finalized hour ranges with sampled canonical block hashes. The transient ingestion receipt accounts for all normalized events returned by the reviewed source, including non-price events; only priced trades contribute to the reference price. Individual logs are not independently verified; no per-swap timestamps.",
    "finalized-per-swap-block-headers":"Finalized per-swap block-header checks.",
};
const voteLabel=(v:number)=>v>0?"Bullish":v<0?"Bearish":"Neutral";
const voteNames={trend:"Trend",momentum:"Momentum",channel:"Channel breakout"} as const;
function Observation({value:o}:{value:SpotObservation}){
    return <article className="spot-observation" aria-label="Current on-chain spot directional observation">
      <header><div><p className="pick-eyebrow">Finalized hourly pool swaps</p>
        <h4>WETH/USDC <span className={o.direction==="bullish"?"pick-buy":o.direction==="bearish"?"pick-sell":""}>{voteLabel(o.direction==="bullish"?1:o.direction==="bearish"?-1:0)}</span></h4></div>
        <dl><dt>Observed reference price</dt><dd>{o.referencePrice} <small>USDC per WETH</small></dd></dl></header>
      <p className="pick-caption">{o.direction==="neutral"?"Strategies did not agree on a qualifying direction.":"Descriptive strategy consensus, not a buy or sell instruction."} Reference is from finalized pool swap averages, not a current executable quote.</p>
      <div className="spot-votes" aria-label="Strategy votes">{(Object.entries(o.votes) as [keyof typeof voteNames,number][]).map(([k,v])=><div key={k}><span>{voteNames[k]}</span><strong>{voteLabel(v)}</strong></div>)}</div>
      <p className="pick-caption">Confidence requires prospective calibration. Take profit, stop loss and leverage are not available for this spot research.</p>
      <p className="pick-caption">Finalized cutoff {timestamp(o.cut)} · Evaluated {timestamp(o.asOf)} · No execution authority.</p>
    </article>;
}
export function TradeAstraSpotPanel({refreshKey}:{refreshKey:number}){
    const {workspace}=useSessionFoundation();
    const [,tick]=useState(0);
    const query=useQuery({queryKey:[...workspace.viewKey("tradeastra-spot-board"),refreshKey],
        queryFn:({signal})=>workspace.tradeAstraSpot(signal),retry:false,staleTime:0,gcTime:0,
        refetchOnWindowFocus:false,refetchOnReconnect:false,refetchInterval:false});
    const data=query.isSuccess&&!query.isFetching&&!query.isError?query.data:undefined;
    useEffect(()=>{
        if(!data)return;
        const update=()=>tick(n=>n+1);
        const timer=setInterval(update,1000);
        document.addEventListener("visibilitychange",update);window.addEventListener("focus",update);
        return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",update);window.removeEventListener("focus",update);};
    },[data]);
    const now=data?spotReadNow(data.serverAt,performance.now()-data.monotonicAt):null;
    const board=data?spotCurrent(data.board,now):null;
    const retry=()=>void query.refetch({cancelRefetch:false});
    const error=query.error,status=error instanceof SpotReadError||error instanceof WorkspaceAuthError?error.status:0;
    return <section className="terminal-panel spot-board" aria-labelledby="spot-board-title">
      <header className="spot-heading"><div><h3 id="spot-board-title">Independent on-chain spot</h3><p className="pick-caption">Base · Uniswap v3 · WETH/USDC · Finalized hourly research, independent of broker accounts.</p></div></header>
      {query.isPending||query.isFetching?<DataState state="loading">Reading stored spot research…</DataState>:
        query.isError||!data?<DataState state={status===403||status===404?"unavailable":"error"} retry={retry}>
          {status===403?"Current workspace membership could not be verified.":status===404?"The independent spot scanner is not yet available on this deployment.":
            error instanceof SpotReadError&&error.busy?"Spot research service is busy. Wait briefly before refreshing.":"Stored spot research could not be verified."}</DataState>:
        !board?<DataState state={data.serverAt===null?"unavailable":"stale"} retry={retry}>{data.serverAt===null?"The server read clock could not be verified.":"The authorized spot read or observation expired. Refresh to verify current data rights and evidence."}</DataState>:
        <><div className="spot-status"><strong>{label[board.status]}</strong><span className="pick-caption">Stored research only · Refresh does not start a scan</span></div>
          {board.instrument&&<p className="spot-evidence"><strong>Source evidence: </strong>{evidenceLabel[board.instrument.evidence]}</p>}
          {board.sourceCount===1&&<div className="spot-coverage" aria-label="Finalized spot coverage">
            <div className="spot-progress-label"><strong>{board.coverage.completeHours} / {board.coverage.requiredHours}</strong><span>Traded hours in latest sealed window</span></div>
            <progress value={board.coverage.completeHours} max={board.coverage.requiredHours} aria-label="Traded hour coverage"/>
            <dl><div><dt>Quality-qualified</dt><dd>{board.coverage.qualifiedHours===null?"Not assessed":board.coverage.qualifiedHours}</dd></div>
              <div><dt>{board.instrument?.evidence==="finalized-hour-range-all-events"?"No traded-price hours":"No-trade hours"}</dt><dd>{board.coverage.missingHours}</dd></div>
              <div><dt>Not scanned</dt><dd>{board.coverage.unscannedHours}</dd></div></dl>
            <p className="pick-caption">Last sealed cutoff: {timestamp(board.coverage.lastSealedCut)} · Last ingestion: {timestamp(board.coverage.lastIngestionAt)}. Finalized data can be delayed.</p>
          </div>}
          {board.reason&&(board.status==="warming"?<p className="pick-caption" role="status">{reason[board.reason]}</p>:<DataState state={board.status==="degraded"||board.status==="stale"?"stale":"unavailable"} retry={retry}>{reason[board.reason]}</DataState>)}
          {board.observation&&<Observation value={board.observation}/>}
        </>}
    </section>;
}
