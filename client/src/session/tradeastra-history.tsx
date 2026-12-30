import {useEffect,useRef,useState} from "react";
import {Link} from "wouter";
import {DataState} from "@/components/terminal/states";
import {useSessionFoundation} from "./provider";
import {HistoryReadError,WorkspaceAuthError} from "./workspace";
import {historyFresh,historyKey,historySeries,historyTotals,joinHistory,type HistoryBoard,type HistorySnapshot,type HistoryRequest,type HistorySeries,type Period} from "./tradeastra-history-model";
import "./tradeastra-history.css";

type Direction="both"|"buy"|"sell";
const reasons:Record<NonNullable<HistoryBoard["reason"]>,string>={
    licensed_source_required:"No licensed market-data source is configured for shared historical observations.",
    scanner_disabled:"The shared TradeAstra scanner is disabled by the operator.",
    history_scope_changed:"Historical rights or observation counts changed. Refresh to begin a new verified snapshot.",
    history_capacity_exceeded:"Historical observations exceed the safe aggregate capacity. No partial counts are displayed.",
    capacity_configuration_invalid:"Scanner capacity configuration is invalid. The operator must correct it before results can be shown.",
};
function label(s:HistorySeries){
    const provider=s.provider==="delta-india"?"Delta India":s.provider;
    const environment=s.environment==="india-testnet"?"TESTNET":s.environment==="india-production"?"Production":s.environment;
    return `${provider} · ${environment} · ${s.timeframe} · Instrument ${s.instrumentKey.slice(0,8)} · Revision ${s.productRevision.slice(0,8)}`;
}
function Series({series,direction}:{series:HistorySeries;direction:Direction}){
    const totals=historyTotals([series],direction);
    const max=Math.max(1,...series.days.map(d=>{const t=historyTotals([{...series,days:[d]}],direction);return t.success+t.failure+t.missing;}));
    return <section className="terminal-panel history-series" aria-label={label(series)}>
      <header><h3>{label(series)}</h3><p className="pick-caption">{series.model} · Five-bar horizon · Instrument symbol is not provided by the history source.</p></header>
      <div className="history-chart" aria-hidden="true">{series.days.map(d=>{
          const c=historyTotals([{...series,days:[d]}],direction);
          return <div className="history-column" key={d.dateUtc} title={`${d.dateUtc}${d.partial?' (partial)':''}: ${c.success} successes, ${c.failure} failures, ${c.missing} missing`}>
            <div className="history-bar"><span className="history-missing" style={{height:`${100*c.missing/max}%`}}/><span className="history-failure" style={{height:`${100*c.failure/max}%`}}/><span className="history-success" style={{height:`${100*c.success/max}%`}}/></div>
            <small>{d.partial?"*":""}</small></div>;})}</div>
      <div className="history-axis"><span>{series.days[0]?.dateUtc} UTC</span><span>{series.days.at(-1)?.dateUtc} UTC{series.days.at(-1)?.partial?" (partial)":""}</span></div>
      <p className="pick-caption">{totals.success+totals.failure+totals.missing===0?"No durable evaluated observations in these loaded days.":"Bars represent observation counts, not financial returns."}</p>
      <details><summary>Daily observation counts table</summary><div className="history-table-scroll" tabIndex={0} role="region" aria-label="Daily counts table scroll area"><table>
        <caption>Daily UTC prospective directional outcomes by BUY/SELL, including missing outcomes.</caption><thead><tr><th scope="col">UTC day</th><th scope="col">BUY success</th><th scope="col">BUY failure</th><th scope="col">BUY missing</th><th scope="col">SELL success</th><th scope="col">SELL failure</th><th scope="col">SELL missing</th></tr></thead>
        <tbody>{[...series.days].reverse().map(d=><tr key={d.dateUtc}><th scope="row">{d.dateUtc}{d.partial?" (partial)":""}</th><td>{d.buy.success}</td><td>{d.buy.failure}</td><td>{d.buy.missing}</td><td>{d.sell.success}</td><td>{d.sell.failure}</td><td>{d.sell.missing}</td></tr>)}</tbody></table></div></details>
      <details><summary>Exact research source</summary><dl className="pick-provenance"><dt>Provider / environment</dt><dd>{series.provider} · {series.environment}</dd><dt>Instrument key</dt><dd>{series.instrumentKey}</dd><dt>Product revision</dt><dd>{series.productRevision}</dd><dt>Timeframe</dt><dd>{series.timeframe}</dd></dl></details>
    </section>;
}
export function TradeAstraHistory({refreshKey,busyChange,workspaceScanner}:{refreshKey:number;busyChange:(busy:boolean)=>void;workspaceScanner:boolean}){
    const {workspace}=useSessionFoundation();
    const [period,setPeriod]=useState<Period>("7d"),[direction,setDirection]=useState<Direction>("both"),[source,setSource]=useState("");
    const [snapshot,setSnapshot]=useState<HistorySnapshot>(),[pending,setPending]=useState(true),[message,setMessage]=useState(""),[state,setState]=useState<"unavailable"|"error"|"stale">("unavailable");
    const [retryUntil,setRetryUntil]=useState(0),[clockTick,tick]=useState(0);
    const flight=useRef<AbortController>(),loadedRefresh=useRef<number>(-1);
    const busy=pending||retryUntil>performance.now();
    useEffect(()=>{busyChange(busy);},[busy,busyChange]);
    useEffect(()=>()=>{flight.current?.abort();busyChange(false);},[busyChange]);
    useEffect(()=>{
        const check=()=>tick(n=>n+1);const timer=setInterval(check,1000);
        document.addEventListener("visibilitychange",check);window.addEventListener("focus",check);
        return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",check);window.removeEventListener("focus",check);};
    },[]);
    useEffect(()=>{if(snapshot&&!historyFresh(snapshot.latest)){setSnapshot(undefined);setState("stale");setMessage("The verified history snapshot expired. Refresh to check current data rights and counts.");}},[snapshot,clockTick]);
    const visible=snapshot&&snapshot.latest.board.period===period&&loadedRefresh.current===refreshKey&&historyFresh(snapshot.latest)?snapshot:undefined;
    async function load(request:HistoryRequest,previous?:HistorySnapshot){
        flight.current?.abort();const controller=flight.current=new AbortController();
        setSnapshot(undefined);setMessage("");setPending(true);setRetryUntil(0);
        try{
            const read=await workspace.tradeAstraHistory(request,controller.signal);
            if(controller.signal.aborted||flight.current!==controller)return;
            if(read.board.status==="unavailable"){
                setState("unavailable");setMessage(reasons[read.board.reason!]);return;
            }
            const joined=joinHistory(previous,read);
            if(!joined)throw Error("History scope changed");
            loadedRefresh.current=refreshKey;setSnapshot(joined);
        }catch(error){
            if(controller.signal.aborted||flight.current!==controller)return;
            const status=error instanceof WorkspaceAuthError||error instanceof HistoryReadError?error.status:0;
            const blocked=error instanceof HistoryReadError&&error.busy;
            if(blocked)setRetryUntil(performance.now()+1000);
            setState(status===403||status===404?"unavailable":status===422?"stale":"error");
            setMessage(blocked?"History service is busy. Wait briefly before refreshing.":status===403?"Current workspace membership could not be verified.":status===404?"Shared historical observations are not available on this deployment.":status===422?"History snapshot no longer matches the source. Refresh to start again.":"Could not verify historical evidence. Refresh to start a new snapshot.");
        }finally{if(!controller.signal.aborted&&flight.current===controller){flight.current=undefined;setPending(false);}}
    }
    useEffect(()=>{setSource("");void load({period,page:0});return()=>flight.current?.abort();},[workspace,period,refreshKey]);
    useEffect(()=>workspace.onReset(()=>{flight.current?.abort();setSnapshot(undefined);setPending(false);setMessage("Workspace access changed. Refresh to verify current membership.");}),[workspace]);
    const all=visible?historySeries(visible):[],selected=source?all.filter(s=>historyKey(s)===source):all;
    const counts=historyTotals(selected,direction),loadedDays=all[0]?.days.length??0;
    const next=visible?.latest.board.nextPage;
    const loadOlder=()=>{if(busy||!visible||(next!==1&&next!==2))return;const first=visible.pages[0].board;
        void load({period,page:next,asOf:first.asOf,scopeToken:first.scopeToken!},visible);};
    return <div className="tradeastra-history" aria-label="Prospective directional outcome history">
      <section className="terminal-panel history-intro"><h3>Prospective directional outcomes</h3><p>Licensed stored observations, measured at five finalized candles after a plan and modeled costs. Success is net-positive directional evidence; failure is nonpositive; missing means no qualified observation. These are not realized returns, trade fills, target/stop hit rates or future probability.</p>
        <div className="history-controls"><div role="group" aria-label="History period">{(["7d","30d","90d"] as const).map(p=><button className="terminal-button" key={p} aria-pressed={period===p} disabled={busy} onClick={()=>setPeriod(p)}>{p.slice(0,-1)} days</button>)}</div>
          <label>Direction<select value={direction} onChange={e=>setDirection(e.target.value as Direction)}><option value="both">BUY + SELL</option><option value="buy">BUY</option><option value="sell">SELL</option></select></label>
          {all.length>1&&<label>Research source<select value={source} onChange={e=>setSource(e.target.value)}><option value="">All qualified sources</option>{all.map(s=><option key={historyKey(s)} value={historyKey(s)}>{label(s)}</option>)}</select></label>}</div></section>
      {pending?<DataState state="loading">Reading verified historical observations…</DataState>:!visible?<DataState state={state}>{message||"Historical evidence has expired. Refresh to verify current rights."}</DataState>:<>
        <section className="terminal-panel history-counts" aria-label="Loaded outcome totals"><div><strong>{counts.success}</strong><span>Successful observations</span></div><div><strong>{counts.failure}</strong><span>Failed observations</span></div><div><strong>{counts.missing}</strong><span>Missing observations</span></div></section>
        <p className="pick-caption" role="status">{loadedDays} of {period.slice(0,-1)} UTC days loaded · {selected.length} of {all.length} licensed source configurations · Snapshot {new Date(visible.latest.board.asOf).toISOString()}. Today is partial; zero means no durable evaluated observations, not continuous scanner coverage.</p>
        {selected.map(s=><Series key={historyKey(s)} series={s} direction={direction}/>)}
        {next!==null&&next!==undefined&&<button className="terminal-button" disabled={busy} onClick={loadOlder}>Load older 30 days</button>}
      </>}
      {workspaceScanner&&<p className="pick-caption"><Link href="/expert-picks?view=workspace-scanner&section=history">View separately authorized workspace scanner history</Link> — a different strategy-scanner source.</p>}
    </div>;
}
