import {useEffect,useRef,useState} from "react";
import {hashKey,useQuery} from "@tanstack/react-query";
import {Link} from "wouter";
import {DataState} from "@/components/terminal/states";
import {formatDecimal} from "@/components/terminal/financial";
import {useSessionFoundation} from "./provider";
import {DemoRequestError} from "./workspace";
import {categoryName,PickStrategyGuide,PickStrategySelect,PickViewControls,pickReason} from "./pick-presentation";
import {DISCOVERY_CATEGORIES,DISCOVERY_STRATEGIES,discoveryPageLabel,type DiscoveryFilters,type DiscoveryPick} from "./discovery-picks-model";
import {experimentalStrategies,pickStrategies,strategyName} from "./strategy-registry";

const syntheticDate=(value:string)=>new Date(value).toISOString().replace("T"," ").replace(".000Z"," UTC");
function DiscoveryCard({pick:p}:{pick:DiscoveryPick}){
    return <article className="terminal-panel pick-card" aria-label={"Synthetic discovery plan "+p.pickId}>
      <header><div><p className="pick-eyebrow"><span className="pick-source-pill">SIMULATED · LAB</span> · {categoryName(p.category)} · 1d</p>
        <h3>{p.symbol} <span className={p.direction==="BUY"?"pick-buy":"pick-sell"}>{p.direction}</span></h3>
        <p>{strategyName(p.strategyId)} · {p.status} · Revision {p.revision}</p></div>
        <div className="pick-score"><strong>{p.score.points}/100</strong><span>Heuristic, not probability</span></div></header>
      <p className="pick-caption">Synthetic observation: {syntheticDate(p.effectiveAt)}. Not today's market prices.</p>
      <dl className="pick-levels"><div><dt>Hypothetical entry zone</dt><dd>{formatDecimal(p.entryRange.low)} – {formatDecimal(p.entryRange.high)}</dd></div>
        <div><dt>Hypothetical stop</dt><dd>{formatDecimal(p.stop)}</dd></div>
        {p.targets.map(t=><div key={t.id}><dt>Hypothetical {t.id.toUpperCase()}</dt><dd>{formatDecimal(t.price)}</dd></div>)}</dl>
      <p>{pickReason(p.reason)}</p><p className="pick-caption">Synthetic observation window ends {syntheticDate(p.expiresAt)}. No execution or order authority.</p>
      <details><summary>Provenance and hypothetical observations</summary>
        <p className="pick-caption">Instrument {p.instrumentId} · {p.featureVersion??"Unavailable"} · {p.manifestHash??"Unavailable"}</p>
        {p.historicalOutcomes?.length?<ul>{p.historicalOutcomes.map((o,i)=><li key={i}>{o.kind} · {o.quality} · {syntheticDate(o.observedAt)}</li>)}</ul>:
          <p>No hypothetical observations recorded for this plan.</p>}
        <p className="pick-caption">Chart and execution preview are not available in this shared replay.</p></details>
    </article>;
}
export function DiscoveryPicks({workspacePicks}:{workspacePicks:boolean}){
    const {workspace}=useSessionFoundation();
    const [filters,setFilters]=useState<DiscoveryFilters>({view:"current"}),[notice,setNotice]=useState("");
    const history=filters.view==="history";
    const key=[...workspace.viewKey("expert-discovery"),filters];
    const verified=useRef(new Set<string>());
    const cacheKey=hashKey(key);
    const query=useQuery({queryKey:key,
        queryFn:async({signal,queryKey})=>{
            const id=hashKey(queryKey);
            try{
                const board=await workspace.discoverExpertPicks(filters,signal);
                if(!signal.aborted)verified.current.add(id);
                return board;
            }catch(error){
                const status=error instanceof DemoRequestError?error.status:0;
                if(status<500||status>=600)verified.current.delete(id);
                throw error;
            }
        },retry:false,gcTime:0,
        staleTime:Infinity,refetchOnWindowFocus:false,refetchOnReconnect:false,refetchInterval:false});
    const code=query.error instanceof DemoRequestError?query.error.status:0;
    // A service failure may preserve a previously verified immutable page. A
    // denial, changed cursor, malformed payload or revoked session never does.
    const stale=query.isError&&code>=500&&code<600&&!!query.data&&verified.current.has(cacheKey);
    const board=!query.isError||stale?query.data:undefined;
    useEffect(()=>workspace.onReset(()=>{verified.current.clear();setFilters({view:"current"});setNotice("");}),[workspace]);
    useEffect(()=>{if(code===410&&filters.cursor){setFilters(f=>({...f,cursor:undefined}));setNotice("The replay snapshot changed. Returned to the first page.");}},[code,filters.cursor]);
    const filter=(patch:Partial<DiscoveryFilters>)=>{setFilters(f=>({...f,...patch,cursor:undefined}));setNotice("");};
    return <section className="terminal-page expert-picks discovery-picks" aria-label="Strategy discovery">
      <header className="picks-heading"><div><h2>Simulation discovery</h2>
        <p>Explore completed strategy research on a fixed synthetic dataset. No broker or wallet needed.</p></div>
        <PickViewControls history={history} toggle={()=>filter({view:history?"current":"history"})}
          refresh={()=>void query.refetch()} pending={query.isFetching} historyLabel="Discovery history" currentLabel="Current at fixed cutoff" refreshLabel="Re-read discovery snapshot"/></header>
      <div className="terminal-panel pick-source-summary">
        <div><span className="pick-source-pill">SIMULATED · RESEARCH</span><strong>Immutable synthetic replay · not live</strong>
          <p>Refresh re-reads the published snapshot, never runs a scanner or generates new opportunities. Historical observations are hypothetical, not realized returns.</p>
          {workspacePicks&&<div className="pick-actions"><Link href="/expert-picks?view=simulation" className="terminal-button">Explore workspace simulation</Link>
            <Link href="/expert-picks?view=lab" className="terminal-button">Open LAB replay</Link></div>}</div>
        <p>Not investment recommendations, current market prices, calibrated probabilities or execution instructions.</p>
      </div>
      <div className="terminal-panel picks-filters" aria-label="Discovery filters">
        <PickStrategySelect selected={filters.strategyId??""} advertised={DISCOVERY_STRATEGIES} change={v=>filter({strategyId:v as DiscoveryFilters["strategyId"]||undefined})}/>
        <label>Category<select value={filters.category??""} onChange={e=>filter({category:e.target.value as DiscoveryFilters["category"]||undefined})}>
          <option value="">All categories</option>{DISCOVERY_CATEGORIES.map(c=><option key={c} value={c}>{categoryName(c)}</option>)}</select></label>
        <label>Direction<select value={filters.direction??""} onChange={e=>filter({direction:e.target.value as DiscoveryFilters["direction"]||undefined})}>
          <option value="">All directions</option><option value="BUY">Buy</option><option value="SELL">Sell</option></select></label>
        <button className="terminal-button" onClick={()=>{setFilters({view:filters.view});setNotice("");}}>Reset filters</button>
      </div>
      {filters.strategyId&&<PickStrategyGuide selected={filters.strategyId} advertised={DISCOVERY_STRATEGIES} source="synthetic"/>}
      {notice&&<p role="status">{notice}</p>}
      {query.isPending?<DataState state="loading">Reading the shared synthetic snapshot…</DataState>:!board?
        <DataState state={code===403||code===404?"unavailable":"error"} retry={()=>void query.refetch()}>
          {code===403?"This session could not verify membership for discovery. Refresh or sign in again.":code===404?"Shared discovery snapshot unavailable on this deployment.":"Shared discovery snapshot could not be verified. No opportunities are shown."}
        </DataState>:<>
          {stale&&<DataState state="stale" retry={()=>void query.refetch()}>The latest check failed. Showing only the previously verified immutable synthetic snapshot.</DataState>}
          <section className="terminal-panel scan-health" aria-label="Discovery source status">
            <strong>Replay complete · 230 of 230 synthetic bars</strong>
            <dl className="pick-levels">
              <div><dt>Fixed synthetic data cutoff</dt><dd>{syntheticDate(board.dataAsOf)}</dd></div>
              <div><dt>Last successful read (wall clock)</dt><dd>{new Date(query.dataUpdatedAt).toLocaleString(undefined,{timeZoneName:"short"})}</dd></div>
            </dl>
            <p>This fixed date belongs to the simulator clock. It does not advance with refresh.</p>
          </section>
          {board.items.length?<><p className="pick-caption" role="status">{discoveryPageLabel(board,filters.cursor)} · {history?"Historical observations":"Active at the fixed cutoff"}</p>
            <div className="picks-grid">{board.items.map(p=><DiscoveryCard key={p.pickId+":"+p.revision} pick={p}/>)}</div></>:
            <DataState state="empty">{history?"No hypothetical historical plans match these filters.":"No qualifying hypothetical plans match these filters at the fixed cutoff."}</DataState>}
          <div className="pick-actions"><button className="terminal-button" disabled={!filters.cursor||query.isFetching} onClick={()=>filter({})}>First page</button>
            <button className="terminal-button" disabled={!board.nextCursor||query.isFetching||stale}
              onClick={()=>{setNotice("");setFilters(f=>({...f,cursor:board.nextCursor??undefined}));}}>Next page</button></div>
        </>}
      <section className="pick-discovery-strategies" aria-label="Strategy catalogue">
        <div className="picks-heading"><div><h2>How the strategies work</h2><p>Implemented engine rules, not promised performance.</p></div></div>
        <div className="picks-grid">{Object.values(pickStrategies).map(info=><article className="terminal-panel pick-strategy-tile" key={info.name}>
          <span className="pick-source-pill">Synthetic scanner engine</span><h3>{info.name}</h3><p className="pick-caption">{info.family} · Synthetic replay 1d</p>
          <p>{info.rule}</p><small>Availability of hypothetical plans depends on the source and filters.</small>
        </article>)}</div>
        <details className="terminal-panel pick-strategy-directory"><summary>Additional Automation strategies · not supported by Picks</summary>
          <div className="pick-strategy-grid">{Object.values(experimentalStrategies).map(info=><div className="pick-strategy-summary" key={info.name}>
            <strong>{info.name}</strong><small>{info.family} · Experimental TESTNET Automation only</small><p>{info.rule}</p>
          </div>)}</div>
        </details>
      </section>
    </section>;
}
