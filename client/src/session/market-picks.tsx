import {Link} from "wouter";
import {useMarketPickSettings} from "./picks-settings";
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
        refetchInterval:15000,refetchIntervalInBackground:false,refetchOnWindowFocus:true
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
        <header><div><p className="pick-eyebrow">{rank&&"#"+rank+" · "}{strategies[p.strategy]} · {p.timeframe}</p>
            <h2>{p.symbol} <span className={p.direction==="BUY"?"pick-buy":"pick-sell"}>{p.direction}</span></h2>
            <p className="pick-caption">Hypothetical · {outcome(p)}</p></div>
            <div className="pick-score"><strong>{p.score.points}</strong><span>Heuristic</span></div>
        </header>
        <dl className="pick-levels">
            <div><dt>Entry zone</dt><dd>{p.entryRange.low} – {p.entryRange.high}</dd></div>
            <div><dt>Stop</dt><dd>{p.stop}</dd></div>
            <div className="pick-entry"><dt>Targets</dt><dd>{p.targets.join(" · ")}</dd></div>
        </dl>
        <div className="pick-caption">
            <p>{rank?"Fresh · Published ":"Outcome recorded "}{when(rank?p.publishedAt:p.at)}</p>
            <p>Expiry {when(p.expiresAt)} · Revision {p.revision}</p>
        </div>
        <details><summary>Signal evidence</summary>
            <p>{p.reason} · Regime eligible {p.score.eligible?"yes":"no"} · Normal volatility {p.score.normalVolatility?"yes":"no"}</p>
            <p>Entry observed {p.entered?"yes":"no"} · Targets observed {p.targetsSeen}</p>
            <p>{p.strategy} · {p.featureVersion} · Manifest {p.manifestHash}</p>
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

export function MarketPicks(){
    const [history,setHistory]=useState(false),[cursor,setCursor]=useState<string>();
    const [symbol,search]=useState(""),[strategy,choose]=useState(""),[direction,side]=useState("");
    const query=useMarketBoard(history?{view:"history",...(cursor?{cursor}:{})}:{view:"current"});
    const board=query.data;
    const settings=useMarketPickSettings();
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
    const ranked=board?opportunities(board,history,now):[];
    const filtered=ranked.filter(p=>p.symbol.toLowerCase().includes(symbol.trim().toLowerCase())&&
        (!strategy||p.strategy===strategy)&&(!direction||p.direction===direction));
    const retry=()=>void query.refetch({cancelRefetch:false});
    const next=board?.nextCursor;
    return <section className="terminal-page expert-picks market-picks">
        <header className="picks-heading"><div><h1>Expert Picks</h1>
            <p>Delta India TESTNET · Hypothetical opportunities and outcomes. Heuristic scores are not probabilities.</p></div>
            <button className="terminal-button" disabled={query.isFetching} onClick={retry}>Refresh</button>
        </header>
        <div className="pick-actions">
            <button className="terminal-button" aria-pressed={!history} onClick={()=>{setHistory(false);setCursor(undefined);}}>Current</button>
            <button className="terminal-button" aria-pressed={history} onClick={()=>{setHistory(true);setCursor(undefined);}}>History</button>
        </div>
        {query.isPending?<DataState state="loading">Reading authorized scanners…</DataState>:
        query.isError||!board?<DataState state="error" retry={retry}>Market picks request failed. {cursor&&<button className="terminal-button" onClick={()=>setCursor(undefined)}>First page</button>}</DataState>:
        !available?<DataState state="unavailable">{settings.data?.reason==="no_approved_rights"?"No approved market data rights have been issued for this workspace.":settings.data?.reason==="scanner_disabled"?"Market scanning is disabled by the operator.":"No enabled, currently authorized market scanners are available."} Review <Link href="/expert-picks?view=settings">Scanner settings</Link> or use <Link href="/expert-picks?view=simulation">Simulation</Link>.</DataState>:
        <>
            <details className="terminal-panel scan-health">
                <summary>Scanners · {Array.from(new Set(statuses)).map(s=>s+" "+statuses.filter(x=>x===s).length).join(" · ")}</summary>
                {board.scans.map(s=><p key={s.scanId}>{strategies[s.strategy]} · {s.timeframe} · {health(s,now)} · {s.cut===null?"No finalized cut":when(s.cut)} · {s.instrumentKey.slice(0,8)}</p>)}
            </details>
            <div className="terminal-panel picks-filters">
                <label>Instrument<input type="search" value={symbol} onChange={e=>search(e.target.value)} placeholder="Search symbols"/></label>
                <label>Strategy<select value={strategy} onChange={e=>choose(e.target.value)}><option value="">All strategies</option>
                    {Object.entries(strategies).map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label>
                <label>Direction<select value={direction} onChange={e=>side(e.target.value)}><option value="">Both directions</option><option>BUY</option><option>SELL</option></select></label>
                <button type="button" className="terminal-button" disabled={!symbol&&!strategy&&!direction} onClick={()=>{search("");choose("");side("");}}>Reset filters</button>
            </div>
            <p className="pick-caption">{history?"Newest outcomes first · Filters apply to this page":"Ranked by heuristic score"} · Checked {when(board.asOf)}</p>
            {filtered.length?<div className="picks-grid">{filtered.map(p=><Card key={p.pickId+":"+p.revision} pick={p} now={now}
                rank={history?undefined:ranked.indexOf(p)+1}/>)}</div>:
            ranked.length?<DataState state="empty">No matches for these filters.</DataState>:
            history?<DataState state="empty">No historical outcomes on this page.</DataState>:
            statuses.includes("Fresh")?<DataState state="empty">No current opportunities from fresh scanners.</DataState>:
            statuses.includes("Degraded")?<DataState state="error" retry={retry}>Degraded scanner coverage. Waiting for verified observations.</DataState>:
            statuses.includes("Stale")?<DataState state="stale">Waiting for a fresh finalized candle.</DataState>:
            <DataState state="loading">Warming scanners. Waiting for the first qualified window.</DataState>}
            {history&&<div className="pick-actions">
                <button className="terminal-button" disabled={!cursor} onClick={()=>setCursor(undefined)}>First page</button>
                <button className="terminal-button" disabled={!next||next===cursor||query.isFetching} onClick={()=>setCursor(next??undefined)}>Next page</button>
            </div>}
        </>}
    </section>;
}
