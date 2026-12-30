import {formatDecimal} from "@/components/terminal/financial";
import {Button,Table} from "./futures/shared";
import {botPerformanceAt,compatibleFlatAccount,currentPerformance,flatAccountPnl,performanceReason,validCurrency,type Account,type Bot,type PerformanceValue} from "./profit-performance-model";
import type {Life} from "./retirement-state";
import type {useTestnetPerformance} from "./testnet-performance-query";

export function PerformanceAmount({value,currency,missing="Current evidence is unavailable."}:{value:PerformanceValue|undefined;currency:string|null;missing?:string}){
    if(value?.reason==="available"&&currency)return <span className="profit-value">{formatDecimal(value.value," "+currency)}</span>;
    const reason=value?.reason==="available"?"Settlement currency is unverified.":value?performanceReason[value.reason]:missing;
    return <span className="profit-value"><span>Unavailable</span><small>{reason}</small></span>;
}

// A verified display position list alone does not prove flat account P&L.
// Prefer an explicitly qualified venue zero; otherwise use the same-cut
// account performance projection, with no denomination inferred.
export function CommandUnrealized({account,open,performance}:{account:Account|null;open:number|null;performance:ReturnType<typeof useTestnetPerformance>}){
    if(!account||open===null)return "Unavailable";
    const {currency,unrealized}=account.pnl;
    if(open===0){
        if(flatAccountPnl(account,open))return `${formatDecimal(unrealized," "+currency)} · No open positions`;
        if(!compatibleFlatAccount(account,open))return "Unavailable";
        return <div className="command-unrealized"><ScopedUnrealized performance={performance}/></div>;
    }
    if(validCurrency(currency)&&unrealized!==null)return formatDecimal(unrealized," "+currency);
    return <div className="command-unrealized"><ScopedUnrealized performance={performance}/></div>;
}

// Only read the richer projection when the broker summary cannot express a
// total. Never add different currencies or infer P&L from wallet balances.
function ScopedUnrealized({performance}:{performance:ReturnType<typeof useTestnetPerformance>}){
    const {allowed,query,evidence,status}=performance;
    if(!evidence){
        if(allowed&&query.isPending&&query.fetchStatus!=="paused")return <small>Verifying…</small>;
        return <small title={status} aria-label={status}>Unavailable</small>;
    }
    if(evidence.account.state==="unverified_currency")return <small>{performanceReason.unverified_currency}</small>;
    if(evidence.account.state==="flat"){
        const row=evidence.account.byCurrency[0];
        return row?<>{formatDecimal(row.unrealized.value," "+row.currency)} · No open positions</>:<small>Verified flat · Settlement denomination unavailable</small>;
    }
    if(evidence.account.state!=="open_positions"||!evidence.account.byCurrency.length)return "Unavailable";
    return <>{evidence.account.byCurrency.map(({currency,unrealized})=>
        <div key={currency}>{unrealized.reason==="available"?formatDecimal(unrealized.value," "+currency):
            <small>{currency} · {performanceReason[unrealized.reason]}</small>}</div>
    )}</>;
}

export function TestnetProfitPerformance({account,bots,rows,performance}:{account:Account|null;bots:Bot[];rows:Life[];performance:ReturnType<typeof useTestnetPerformance>}){
    const {evidence,allowed,ready,status,query,refresh}=performance;
    const flat=evidence?.account.state==="flat"&&!!currentPerformance(account,evidence);
    const accountEvidence=evidence?.account.state==="flat"&&!flat?undefined:evidence?.account;
    return <>
        <section className="ws-panel profit-performance" aria-label="Account performance">
            <div className="futures-section-title"><h2>Account performance</h2>
                {allowed&&!!account&&<Button onClick={refresh} disabled={query.isFetching||!ready}>Refresh performance</Button>}</div>
            {evidence?.observedAt&&<p role="status" className="profit-snapshot">Verified broker snapshot · <time dateTime={evidence.observedAt}>{new Date(evidence.observedAt).toLocaleString()}</time></p>}
            {status&&<p role={query.isError?"alert":"status"}>{status}</p>}
            <div className="profit-history"><strong>Historical account realized P&amp;L</strong><span>Unavailable</span>
                <small>Complete historical account settlement and funding evidence is not available. Open-position realized below is not a lifetime total.</small>
            </div>
            <h3>Open positions · by settlement currency</h3>
            {flat&&!!accountEvidence?.byCurrency.length&&<p>No open positions in the verified broker snapshot.</p>}
            {accountEvidence?.state==="unverified_currency"&&<p>Settlement currency or position evidence is incomplete; no partial account total is shown.</p>}
            {accountEvidence?.byCurrency.length?
                <Table label="Open-position performance by currency" labels={["Currency","Open-position realized P&L","Open-position unrealized P&L"]}>
                    {accountEvidence.byCurrency.map(row=><tr key={row.currency}><td>{row.currency}</td>
                        <td><PerformanceAmount value={row.realizedOpen} currency={row.currency}/></td><td><PerformanceAmount value={row.unrealized} currency={row.currency}/></td></tr>)}
                </Table>:flat?<p>Verified flat · No open positions. Settlement denomination unavailable; no currency amount is shown.</p>:<p>Open-position realized and unrealized P&amp;L: Unavailable.</p>}
            <p>Venue-reported open P&amp;L or verified linear position marks. No currency conversion or period-return estimate.</p>
        </section>
        <BotAttribution bots={bots} rows={rows} performance={performance}/>
    </>;
}

export function BotAttribution({bots,rows,performance,showStatus=false}:{
    bots:Bot[];rows:Life[];performance:ReturnType<typeof useTestnetPerformance>;showStatus?:boolean;
}){
    const {evidence,allowed,ready,status,query,refresh}=performance;
    return <section className="ws-panel profit-performance" aria-label="Bot attribution">
            <div className="futures-section-title"><h2>Bot attribution</h2>
                {showStatus&&allowed&&bots.length>0&&<Button onClick={refresh} disabled={!ready||query.isFetching}>Refresh performance</Button>}
            </div>
            {showStatus&&bots.length>0&&status&&<p role={query.isError?"alert":"status"}>{status}</p>}
            <p>Confirmed bot trading journal only. Realized is net of evidenced commissions, including opening fees; funding and holding costs are excluded. Do not add bot amounts to account P&amp;L.</p>
            {bots.length?<Table label="Bot trading journal P&L" labels={["Bot","Instrument","Confirmed journal inventory · lots","Settlement currency","Realized · net commissions","Unrealized · remaining lots","Confirmed commissions"]}>
                {bots.map(bot=>{
                    const life=rows.find(r=>r.id===bot.id&&r.revision===bot.revision&&r.instrumentId===bot.instrumentId);
                    const perf=botPerformanceAt(evidence,bot,rows);
                    const missing="Current bot revision and complete scoped attribution are required.";
                    return <tr key={bot.id}><td>{bot.id.slice(-8)}</td><td>{bot.symbol}</td><td>{life?.confirmedLots??"Unavailable"}</td>
                        <td>{perf?.currency??"Unavailable"}</td>
                        <td><PerformanceAmount value={perf?.realized} currency={perf?.currency??null} missing={missing}/></td>
                        <td><PerformanceAmount value={perf?.unrealized} currency={perf?.currency??null} missing={missing}/></td>
                        <td><PerformanceAmount value={perf?.fees} currency={perf?.currency??null} missing={missing}/></td>
                    </tr>;
                })}
            </Table>:<p>No active bot reports.</p>}
            <small>Amounts reflect the displayed bot revision and verified snapshot, not a guaranteed exchange settlement or a real-time position cut.</small>
        </section>;
}
