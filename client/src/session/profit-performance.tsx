import {useEffect,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {formatDecimal} from "@/components/terminal/financial";
import {Button,Table} from "./futures/shared";
import {useSessionFoundation} from "./provider";
import {DemoRequestError} from "./workspace";
import {botPerformanceAt,currentPerformance,performanceReason,type Account,type Bot,type PerformanceValue} from "./profit-performance-model";
import type {Life} from "./retirement-state";

function Amount({value,currency,missing="Current evidence is unavailable."}:{value:PerformanceValue|undefined;currency:string|null;missing?:string}){
    if(value?.reason==="available"&&currency)return <span className="profit-value">{formatDecimal(value.value," "+currency)}</span>;
    const reason=value?.reason==="available"?"Settlement currency is unverified.":value?performanceReason[value.reason]:missing;
    return <span className="profit-value"><span>Unavailable</span><small>{reason}</small></span>;
}

function usePerformance(account:Account|null){
    const {workspace}=useSessionFoundation();
    // Read the server projection for fresh broker observations only.
    // Never poll the journal on the 3s sync loop or initiate a broker refresh.
    const allowed=(["bot.manage","account.read","audit.read"] as const).every(p=>workspace.snapshot().session?.permissions.includes(p));
    const key=workspace.viewKey("futures:PAPER:testnet-performance");
    const cut=JSON.stringify([account?.accountHint,account?.lastVerifiedAt]);
    const lastRead=useRef<{cut:string;started:number}>();
    const [,tick]=useState(0);
    // Bursty invalidations can advance the broker cut faster than journal
    // reads should run. Coalesce automatic requests to the newest verified
    // cut at most once per five seconds; a superseded cut is never shown.
    const delay=lastRead.current&&lastRead.current.cut!==cut?Math.max(0,lastRead.current.started+5000-Date.now()):0;
    const ready=allowed&&!!account&&delay===0;
    useEffect(()=>{
        if(!allowed||!account||delay<=0)return;
        const timer=setTimeout(()=>tick(n=>n+1),delay+1);
        return ()=>clearTimeout(timer);
    },[allowed,cut,delay,!!account]);
    const query=useQuery({
        queryKey:[...key,account?.accountHint??null,account?.lastVerifiedAt??null],
        queryFn:async({signal})=>{
            lastRead.current={cut,started:Date.now()};
            return (await workspace.futures(signal)).testnetPerformance();
        },
        enabled:ready,staleTime:Infinity,gcTime:0,refetchOnMount:"always",refetchOnWindowFocus:false,refetchOnReconnect:false,retry:false,
    });
    const evidence=allowed&&query.isSuccess&&query.isFetchedAfterMount&&!query.isPlaceholderData&&query.fetchStatus!=="paused"?
        currentPerformance(account,query.data):null;
    const oldApi=query.error instanceof DemoRequestError&&query.error.status===404;
    const status=!allowed?"The current session lacks permission to read TESTNET performance.":!account?"Verify the TESTNET broker snapshot to read performance.":query.isError?
        oldApi?"The deployed API does not support scoped performance yet.":"Performance could not be read. Retry the read-only request.":
        query.isFetching&&!evidence?"Reading the current verified snapshot…":!evidence?"Current performance evidence is unavailable or has changed.":"";
    return {allowed,ready,query,evidence,status};
}

// The caller supplies only current, verified broker snapshots. A flat account
// has no open P&L, even when there is no single settlement currency.
export function CommandUnrealized({account,open}:{account:Account|null;open:number|null}){
    if(!account||open===null)return "Unavailable";
    const {currency,unrealized}=account.pnl;
    if(open===0)return unrealized===null||/^-?0+(?:\.0+)?$/.test(unrealized)?"0.00 · No open positions":"Unavailable";
    if(currency&&unrealized!==null)return formatDecimal(unrealized," "+currency);
    return <div className="command-unrealized"><ScopedUnrealized account={account}/></div>;
}

// Only read the richer projection when the broker summary cannot express a
// total. Never add different currencies or infer P&L from wallet balances.
function ScopedUnrealized({account}:{account:Account}){
    const {allowed,query,evidence,status}=usePerformance(account);
    if(!evidence){
        if(allowed&&query.isPending&&query.fetchStatus!=="paused")return <small>Verifying…</small>;
        return <small title={status} aria-label={status}>Unavailable</small>;
    }
    if(evidence.account.state==="unverified_currency")return <small>{performanceReason.unverified_currency}</small>;
    if(evidence.account.state!=="open_positions"||!evidence.account.byCurrency.length)return "Unavailable";
    return <>{evidence.account.byCurrency.map(({currency,unrealized})=>
        <div key={currency}>{unrealized.reason==="available"?formatDecimal(unrealized.value," "+currency):
            <small>{currency} · {performanceReason[unrealized.reason]}</small>}</div>
    )}</>;
}

export function TestnetProfitPerformance({account,bots,rows}:{account:Account|null;bots:Bot[];rows:Life[]}){
    const {allowed,ready,query,evidence,status}=usePerformance(account);
    return <>
        <section className="ws-panel profit-performance" aria-label="Account performance">
            <div className="futures-section-title"><h2>Account performance</h2>
                {allowed&&!!account&&<Button onClick={()=>void query.refetch()} disabled={query.isFetching||!ready}>Refresh performance</Button>}</div>
            {evidence?.observedAt&&<p role="status" className="profit-snapshot">Verified broker snapshot · <time dateTime={evidence.observedAt}>{new Date(evidence.observedAt).toLocaleString()}</time></p>}
            {status&&<p role={query.isError?"alert":"status"}>{status}</p>}
            <div className="profit-history"><strong>Historical account realized P&amp;L</strong><span>Unavailable</span>
                <small>Complete historical account settlement and funding evidence is not available. Open-position realized below is not a lifetime total.</small>
            </div>
            <h3>Open positions · by settlement currency</h3>
            {evidence?.account.state==="flat"&&<p>No open positions in the verified broker snapshot.</p>}
            {evidence?.account.state==="unverified_currency"&&<p>Settlement currency or position evidence is incomplete; no partial account total is shown.</p>}
            {evidence?.account.byCurrency.length?
                <Table label="Open-position performance by currency" labels={["Currency","Open-position realized P&L","Open-position unrealized P&L"]}>
                    {evidence.account.byCurrency.map(row=><tr key={row.currency}><td>{row.currency}</td>
                        <td><Amount value={row.realizedOpen} currency={row.currency}/></td><td><Amount value={row.unrealized} currency={row.currency}/></td></tr>)}
                </Table>:<p>Open-position realized and unrealized P&amp;L: Unavailable{evidence?.account.state==="flat"?" (settlement currency not supplied).":"."}</p>}
            <p>Venue-reported open P&amp;L or verified linear position marks. No currency conversion or period-return estimate.</p>
        </section>
        <section className="ws-panel profit-performance" aria-label="Bot attribution">
            <h2>Bot attribution</h2><p>Confirmed bot trading journal only. Realized is net of evidenced commissions, including opening fees; funding and holding costs are excluded. Do not add bot amounts to account P&amp;L.</p>
            {bots.length?<Table label="Bot trading journal P&L" labels={["Bot","Instrument","Confirmed journal inventory · lots","Settlement currency","Realized · net commissions","Unrealized · remaining lots","Confirmed commissions"]}>
                {bots.map(bot=>{
                    const life=rows.find(r=>r.id===bot.id&&r.revision===bot.revision&&r.instrumentId===bot.instrumentId);
                    const perf=botPerformanceAt(evidence,bot,rows);
                    const missing="Current bot revision and complete scoped attribution are required.";
                    return <tr key={bot.id}><td>{bot.id.slice(-8)}</td><td>{bot.symbol}</td><td>{life?.confirmedLots??"Unavailable"}</td>
                        <td>{perf?.currency??"Unavailable"}</td>
                        <td><Amount value={perf?.realized} currency={perf?.currency??null} missing={missing}/></td>
                        <td><Amount value={perf?.unrealized} currency={perf?.currency??null} missing={missing}/></td>
                        <td><Amount value={perf?.fees} currency={perf?.currency??null} missing={missing}/></td>
                    </tr>;
                })}
            </Table>:<p>No active bot reports.</p>}
            <small>Amounts reflect the displayed bot revision and verified snapshot, not a guaranteed exchange settlement or a real-time position cut.</small>
        </section>
    </>;
}
