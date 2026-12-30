import {Link} from "wouter";
import {useMarketPickSettings} from "./picks-settings";
import {PickStrategyGuide,PickStrategySelect,PickViewControls,pickReason} from "./pick-presentation";
import {strategyName} from "./strategy-registry";
import {useEffect,useMemo,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogTrigger} from "@/components/ui/dialog";
import {DataState} from "@/components/terminal/states";
import {useSessionFoundation} from "./provider";
import {evidenceTime,health,marketFrame,matchingScan,opportunities,outcome,strategies,type MarketFilters,type Pick} from "./market-picks-state";
import PickChart from "./pick-chart-comparison";

const when=(ms:number)=>new Date(ms).toLocaleString(undefined,{timeZoneName:"short"});
function useMarketBoard(filters:MarketFilters){
    const {workspace}=useSessionFoundation();
    return useQuery({
        queryKey:[...workspace.viewKey("market-picks"),filters],
        queryFn:()=>workspace.marketPicks(filters),gcTime:0,retry:false,
        enabled:q=>(q.state.error as {status?:number}|null)?.status!==403,
        refetchInterval:q=>(q.state.error as {status?:number}|null)?.status===403||q.state.data?.available===false?false:15000,refetchIntervalInBackground:false,refetchOnWindowFocus:true
    });
}

function Evidence({pick,now}:{pick:Pick;now:number}){
    const query=useMarketBoard({id:pick.pickId,revision:pick.revision});
    const allowed=query.data&&matchingScan(query.data,pick,Math.max(now,evidenceTime(query.data.asOf,query.dataUpdatedAt)));
    const frame=useMemo(()=>allowed&&query.data?marketFrame(query.data,pick,query.data.asOf):undefined,
        [allowed,query.data,pick]);
    if(query.isPending)return <DataState state="loading">Checking chart access…</DataState>;
    if(query.isError)return <DataState state="error" retry={()=>void query.refetch()}>Cannot verify chart evidence.</DataState>;
    if(!frame)return <DataState state="unavailable">No authorized matching HLC evidence for this revision.</DataState>;
    return <><p>Publication window ending {when(pick.cut)} · {frame.featureVersion}</p>
        <PickChart frame={frame}/></>;
}

function Card({pick:p,rank,now}:{pick:Pick;rank?:number;now:number}){
    return <article className="terminal-panel pick-card">
        <header><div><p className="pick-eyebrow"><span className="pick-source-pill">WORKSPACE SCANNER · DELTA TESTNET DATA</span> {rank&&"#"+rank+" · "}{strategyName(p.strategy)} · {p.timeframe}</p>
            <h3>{p.symbol} <span className={p.direction==="BUY"?"pick-buy":"pick-sell"}>{p.direction}</span></h3>
            <p className="pick-caption">Hypothetical · {outcome(p)}</p></div>
            <div className="pick-score"><strong>{p.score.points}/100</strong><span>Heuristic, not probability</span></div>
        </header>
        <dl className="pick-levels">
            <div><dt>Hypothetical entry zone</dt><dd>{p.entryRange.low} – {p.entryRange.high}</dd></div>
            <div><dt>Hypothetical stop</dt><dd>{p.stop}</dd></div>
            <div className="pick-entry"><dt>Hypothetical targets</dt><dd>{p.targets.join(" · ")}</dd></div>
        </dl>
        <div className="pick-caption">
            <p>{rank?"Fresh · Published ":"Outcome recorded "}{when(rank?p.publishedAt:p.at)}</p>
            <p>Expiry {when(p.expiresAt)} · Revision {p.revision}</p>
        </div>
        <details><summary>Signal evidence</summary>
            <p>{pickReason(p.reason)} · Regime eligible {p.score.eligible?"yes":"no"} · Normal volatility {p.score.normalVolatility?"yes":"no"}</p>
            <p>Entry observed {p.entered?"yes":"no"} · Targets observed {p.targetsSeen}</p>
            <p>Strategy version {p.strategy} · {p.featureVersion} · Manifest {p.manifestHash}</p>
        </details>
        <Dialog>
            <DialogTrigger className="terminal-button">View {p.symbol} HLC chart</DialogTrigger>
            <DialogContent className="ws-drawer pick-chart-page">
                <DialogTitle>{p.symbol} · {p.timeframe} · Revision {p.revision}</DialogTitle>
                <DialogDescription>Delta India TESTNET · Hypothetical levels on finalized high, low and close data</DialogDescription>
                <Evidence pick={p} now={now}/>
            </DialogContent>
        </Dialog>
    </article>;
}

export function MarketPicks({initialHistory=false}:{initialHistory?:boolean}={}){
    const [history,setHistory]=useState(initialHistory),[cursor,setCursor]=useState<string>();
    const [symbol,search]=useState(""),[strategy,choose]=useState(""),[direction,side]=useState("");
    const query=useMarketBoard(history?{view:"history",...(cursor?{cursor}:{})}:{view:"current"});
    const board=query.data;
    const settings=useMarketPickSettings({enabled:!!board&&!board.available,poll:false});
    const [,tick]=useState(0);
    useEffect(()=>{
        const update=()=>{if(!document.hidden)tick(n=>n+1);};
        const timer=setInterval(update,1000);
        document.addEventListener("visibilitychange",update);
        return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",update);};
    },[]);
    const now=board?evidenceTime(board.asOf,query.dataUpdatedAt):Date.now();
    const statuses=board?.scans.map(scan=>health(scan,now))??[];
    const available=board?.available&&statuses.some(s=>s!=="Unavailable");
    const unavailableReason=board&&!board.available&&settings.isSuccess&&!settings.isFetching?settings.data?.reason:undefined;
    const ranked=board?opportunities(board,history,now):[];
    const filtered=ranked.filter(p=>p.symbol.toLowerCase().includes(symbol.trim().toLowerCase())&&
        (!strategy||p.strategy===strategy)&&(!direction||p.direction===direction));
    const retry=()=>{void query.refetch({cancelRefetch:false});if(board&&!board.available)void settings.refetch({cancelRefetch:false});};
    const next=board?.nextCursor;
    return <section className="terminal-page expert-picks market-picks">
        <header className="picks-heading"><div><h2>Workspace scanner</h2>
            <p>Separate workspace-authorized strategy scanner · Delta India TESTNET data when approved. Hypothetical plans and observed outcomes; heuristic scores are not probabilities.</p></div>
            <PickViewControls history={history} toggle={()=>{setHistory(v=>!v);setCursor(undefined);}} refresh={retry} pending={query.isFetching}/>
        </header>
        {query.isPending?<DataState state="loading">Reading authorized scanners…</DataState>:
        query.isError||!board?<DataState state="error" retry={retry}>{(query.error as {status?:number}|null)?.status===403?"Workspace scanner access is not available for this workspace. Review workspace permissions and approved data rights.":"Workspace scanner could not verify current market evidence."} {cursor&&<button className="terminal-button" onClick={()=>setCursor(undefined)}>First page</button>}</DataState>:
        !available?<DataState state="unavailable"><span className="pick-state-copy">{unavailableReason==="no_approved_rights"?"No approved market data rights have been issued for this workspace.":unavailableReason==="scanner_disabled"?"Market scanning is disabled by the operator.":"The workspace scanner has no enabled, currently authorized market scanners."}</span>
            <span className="pick-state-copy">A broker connection does not grant market-data publication rights. No market signals are displayed without verified coverage.</span>
            <span className="pick-actions"><button className="terminal-button" onClick={retry} disabled={query.isFetching}>Check scanner availability</button><Link href="/expert-picks?view=settings">Workspace scanner settings</Link></span></DataState>:
        <>
            <details className="terminal-panel scan-health">
                <summary>Data source: Delta India TESTNET · Scanners · {Array.from(new Set(statuses)).map(s=>s+" "+statuses.filter(x=>x===s).length).join(" · ")}</summary>
                {board.scans.map(s=><p key={s.scanId}>{strategies[s.strategy]} · {s.timeframe} · {health(s,now)} · {s.cut===null?"No finalized cut":when(s.cut)} · {s.instrumentKey.slice(0,8)}</p>)}
            </details>
            <div className="terminal-panel picks-filters">
                <label>Instrument<input type="search" value={symbol} onChange={e=>search(e.target.value)} placeholder="Search symbols"/></label>
                <PickStrategySelect selected={strategy} advertised={board.scans.map(s=>s.strategy)} change={choose}/>
                <label>Direction<select value={direction} onChange={e=>side(e.target.value)}><option value="">Both directions</option><option>BUY</option><option>SELL</option></select></label>
                <button type="button" className="terminal-button" disabled={!symbol&&!strategy&&!direction} onClick={()=>{search("");choose("");side("");}}>Reset filters</button>
            </div>
            {strategy&&<PickStrategyGuide selected={strategy} advertised={board.scans.map(s=>s.strategy)} source="market"/>}
            <p className="pick-caption">{history?"Newest outcomes first · Filters apply to this page":"Ranked by heuristic score"} · Checked {when(board.asOf)}</p>
            {filtered.length?<div className="picks-grid">{filtered.map(p=><Card key={p.pickId+":"+p.revision} pick={p} now={now}
                rank={history?undefined:ranked.indexOf(p)+1}/>)}</div>:
            ranked.length?<DataState state="empty">No matches for these filters.</DataState>:
            history?<DataState state="empty">No historical outcomes on this page.</DataState>:
            statuses.includes("Fresh")?<DataState state="empty">No current opportunities from fresh scanners.</DataState>:
            statuses.includes("Degraded")?<DataState state="error" retry={retry}>Degraded scanner coverage. Waiting for verified observations.</DataState>:
            statuses.includes("Stale")?<DataState state="stale">Waiting for a fresh finalized candle.</DataState>:
            <DataState state="loading">Warming scanners. Waiting for the first qualified window.</DataState>}
            {!strategy&&<PickStrategyGuide selected="" advertised={board.scans.map(s=>s.strategy)} source="market"/>}
            {history&&<div className="pick-actions">
                <button className="terminal-button" disabled={!cursor} onClick={()=>setCursor(undefined)}>First page</button>
                <button className="terminal-button" disabled={!next||next===cursor||query.isFetching} onClick={()=>setCursor(next??undefined)}>Next page</button>
            </div>}
        </>}
    </section>;
}
