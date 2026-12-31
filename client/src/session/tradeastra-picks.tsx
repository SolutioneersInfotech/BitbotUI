import {useEffect,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {TradeAstraSpotPanel} from "./tradeastra-spot";
import {TradeAstraHistory} from "./tradeastra-history";
import {DataState} from "@/components/terminal/states";
import {formatDecimal} from "@/components/terminal/financial";
import {useSessionFoundation} from "./provider";
import {DemoRequestError,WorkspaceAuthError} from "./workspace";
import {PickViewControls,pickReason} from "./pick-presentation";
import {strategyName} from "./strategy-registry";
import {intelligenceNow,currentIntelligence,INTELLIGENCE_READ_TTL_MS,type IntelligencePick,type IntelligenceConfidence} from "./tradeastra-picks-model";
import "./tradeastra-picks.css";

const date=(ms:number)=>new Date(ms).toLocaleString(undefined,{timeZoneName:"short"});
const providerLabel=(p:IntelligencePick)=>p.environment==="india-testnet"?"Delta India TESTNET market data":"Delta India production market data";
const pct=(n:number)=>formatDecimal(n,"%");
function Confidence({value:c}:{value:IntelligenceConfidence}){
    return <section className="intelligence-confidence" aria-label="Prospective observation evidence">
      <strong>Evidence confidence {c.confidencePct===null?"Unavailable":pct(c.confidencePct)}</strong>
      {c.confidencePct!==null&&c.ratePct!==null&&c.intervalPct?
        <><p>Observed net directional success: <b>{pct(c.ratePct)}</b> · {c.successes} of {c.samples} observed outcomes</p>
          <p>95% Wilson interval: {pct(c.intervalPct[0])}–{pct(c.intervalPct[1])}. Evidence confidence is the lower bound, not the predicted probability of a successful trade.</p></>:
        <p>{c.reason==="insufficient_prospective_samples"?"At least 30 prospective observed outcomes are required.":"Observation coverage is insufficient."} {c.samples} observed · {c.successes} net positive.</p>}
      <p>{c.missing} missing observations. The model observes a five-candle directional horizon after publication, net of qualified cost assumptions; it does not measure realized trade returns or target-hit probability.</p>
    </section>;
}
function IntelligenceCard({pick:p}:{pick:IntelligencePick}){
    const votes=p.votes.filter(v=>v.direction===p.direction).length;
    return <article className="terminal-panel pick-card intelligence-pick" aria-label={p.symbol+" "+p.direction+" research pick"}>
      <header><div><p className="pick-eyebrow"><span className="pick-source-pill">TRADEASTRA CONSENSUS</span> · {p.timeframe}</p>
        <h3>{p.symbol} <span className={p.direction==="BUY"?"pick-buy":"pick-sell"}>{p.direction}</span></h3>
        <p className="pick-caption">{providerLabel(p)} · Hypothetical research plan · {votes} of 4 aligned strategy votes</p></div></header>
      <dl className="pick-levels"><div><dt>Hypothetical entry range · USD</dt><dd>{formatDecimal(p.entryRange.low)} – {formatDecimal(p.entryRange.high)}</dd></div>
        <div><dt>Hypothetical stop · USD</dt><dd>{formatDecimal(p.stop)}</dd></div>
        {p.targets.map((t,i)=><div key={i}><dt>Hypothetical target {i+1} · USD</dt><dd>{formatDecimal(t)}</dd></div>)}
        <div><dt>Qualified assumed cost · USD per unit</dt><dd>{formatDecimal(p.costPerUnit)}</dd></div></dl>
      <Confidence value={p.confidence}/>
      <div className="intelligence-availability"><p><strong>Leverage:</strong> Unavailable — a qualified venue margin and liquidation model is required.</p>
        <p><strong>LLM validation:</strong> Not enabled. No external model validation claimed.</p></div>
      <details><summary>Strategy evidence and source</summary>
        <ul className="intelligence-votes">{p.votes.map(v=><li key={v.strategy}>
          <strong>{strategyName(v.strategy)} · {v.direction==="NONE"?"No qualifying vote":v.direction}</strong><span>{pickReason(v.reason)}</span></li>)}</ul>
        <dl className="pick-provenance"><dt>Model</dt><dd>{p.model}</dd><dt>Source</dt><dd>{p.provider} · {p.environment}</dd><dt>Revision</dt><dd>{p.productRevision}</dd>
          <dt>Instrument</dt><dd>{p.instrumentKey}</dd><dt>Evidence ID</dt><dd>{p.id}</dd></dl>
        <p className="pick-caption">No chart frame is supplied by the shared consensus board. No order, sizing or execution authority.</p>
      </details>
      <p className="pick-caption">Finalized cutoff {date(p.cut)} · Published {date(p.publishedAt)} · Expires {date(p.expiresAt)}</p>
    </article>;
}
const unavailable={
    licensed_source_required:"No licensed market-data source is configured for the shared TradeAstra scanner.",
    scanner_disabled:"The shared TradeAstra scanner is disabled by the operator.",
    capacity_configuration_invalid:"Scanner capacity configuration is invalid. The operator must correct it before results can be shown.",
    source_warming:"Waiting for the first qualified finalized scan.",
    source_degraded:"Some sources are unavailable or stale. Only currently qualified evidence can be displayed.",
} as const;
export function TradeAstraPicks({workspaceScanner}:{workspaceScanner:boolean}){
    const {workspace}=useSessionFoundation();
    const [history,setHistory]=useState(false),[symbol,setSymbol]=useState(""),[direction,setDirection]=useState("");
    const [historyRefresh,setHistoryRefresh]=useState(0),[historyBusy,setHistoryBusy]=useState(false);
    const [spotRefresh,setSpotRefresh]=useState(0);
    const [,tick]=useState(0);
    const query=useQuery({queryKey:workspace.viewKey("tradeastra-intelligence-picks"),
        queryFn:async({signal})=>{const monotonicAt=performance.now();return {...await workspace.tradeAstraPicks(signal),monotonicAt};},
        enabled:!history,retry:false,staleTime:0,gcTime:0,refetchOnWindowFocus:false,refetchOnReconnect:false,refetchInterval:false});
    // Never retain/display a previous result after a denial or failed source read.
    const data=query.isSuccess&&!query.isError&&!query.isFetching?query.data:undefined;
    const board=data?.board;
    const code=query.error instanceof DemoRequestError||query.error instanceof WorkspaceAuthError?query.error.status:0;
    useEffect(()=>workspace.onReset(()=>{setHistory(false);setSymbol("");setDirection("");}),[workspace]);
    useEffect(()=>{if(history||!board)return;
        const timer=setInterval(()=>tick(n=>n+1),1000);return ()=>clearInterval(timer);
    },[history,board]);
    const elapsed=data?performance.now()-data.monotonicAt:0;
    const readNow=data?intelligenceNow(data.serverAt,elapsed):null;
    const readStale=elapsed>=INTELLIGENCE_READ_TTL_MS;
    const active=board?currentIntelligence(board,readNow):[];
    const filtered=active.filter(p=>p.symbol.toLowerCase().includes(symbol.trim().toLowerCase())&&(!direction||p.direction===direction));
    const refresh=()=>{if(history)setHistoryRefresh(v=>v+1);else{setSpotRefresh(v=>v+1);void query.refetch({cancelRefetch:false});}};
    return <section className="terminal-page expert-picks tradeastra-intelligence" aria-label="TradeAstra consensus picks">
      <header className="picks-heading"><div><h2>TradeAstra Picks</h2><p>In-house consensus on licensed finalized market data. Research only — no execution or guaranteed returns.</p></div>
        <PickViewControls history={history} toggle={()=>setHistory(v=>!v)} refresh={refresh} pending={history?historyBusy:query.isFetching} historyLabel="History" currentLabel="Current picks" refreshLabel="Refresh TradeAstra Picks"/></header>
      {!history&&<><TradeAstraSpotPanel refreshKey={spotRefresh}/><h3 className="pick-caption">Perpetual market research</h3></>}
      {history?<TradeAstraHistory refreshKey={historyRefresh} busyChange={setHistoryBusy} workspaceScanner={workspaceScanner}/>:query.isPending||query.isFetching?<DataState state="loading">Reading verified TradeAstra research board…</DataState>:
      query.isError||!board?<DataState state={code===403||code===404?"unavailable":"error"} retry={refresh}>
        {code===403?"Current workspace membership could not be verified. Review your access and retry.":code===404?"The shared TradeAstra scanner is not yet available on this deployment.":"TradeAstra Picks could not verify the current market evidence. No plans are displayed."}
      </DataState>:<>
        <section className="terminal-panel intelligence-source" aria-label="Scanner source status">
          <div><strong>{readNow===null?"Previous scanner report — current observation unverified":board.status==="ready"?"Qualified scanner ready":board.status==="warming"?"Scanner warming":board.status==="degraded"?"Partial or degraded coverage":"Scanner unavailable"}</strong>
          <p>{board.healthyCount} of {board.sourceCount} qualified scanner configurations reported healthy{board.asOf!==null?" · Last finalized cutoff "+date(board.asOf):""}</p></div>
          <p className="pick-caption">Last successful read {date(query.dataUpdatedAt)}. Refresh reads stored research — it does not start a scan or request a data provider.</p>
        </section>
        {readStale&&<DataState state="stale" retry={refresh}>The last authorized read is older than 60 seconds. Re-read the board to verify current rights and evidence.</DataState>}
        {!readStale&&data?.serverAt===null&&<DataState state="unavailable" retry={refresh}>The server read clock could not be verified. Current plans are not displayed.</DataState>}
        {board.reason&&<DataState state={board.status==="warming"?"loading":board.status==="degraded"?"stale":"unavailable"}>{unavailable[board.reason]}</DataState>}
        {active.length>0&&<div className="terminal-panel picks-filters" aria-label="Current pick filters">
          <label>Instrument<input type="search" placeholder="Search symbols" value={symbol} onChange={e=>setSymbol(e.target.value)}/></label>
          <label>Direction<select value={direction} onChange={e=>setDirection(e.target.value)}><option value="">Both directions</option><option value="BUY">BUY</option><option value="SELL">SELL</option></select></label>
          <button type="button" className="terminal-button" disabled={!symbol&&!direction} onClick={()=>{setSymbol("");setDirection("");}}>Reset filters</button>
        </div>}
        {filtered.length>0?<><p className="pick-caption" role="status">{filtered.length} of {active.length} current qualified hypothetical plans</p>
          <div className="picks-grid">{filtered.map(p=><IntelligenceCard key={p.id} pick={p}/>)}</div></>:
          active.length?<DataState state="empty">No plans match these filters.</DataState>:
          readNow===null?null:board.items.length?<DataState state="stale" retry={refresh}>Previously received plans have expired. Re-read the latest qualified board.</DataState>:
          board.status==="ready"?<DataState state="empty">The healthy scanners found no qualifying current opportunities at the reported cutoff.</DataState>:
          board.status==="degraded"&&board.healthyCount>0?<DataState state="empty">No qualifying current opportunities from the healthy sources.</DataState>:null}
      </>}

      {history&&<p className="pick-caption">Independent on-chain spot outcome history is not available yet. The historical observations above are from separately qualified perpetual research.</p>}
    </section>;
}
