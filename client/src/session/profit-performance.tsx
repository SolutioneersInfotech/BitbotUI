import {formatDecimal} from "@/components/terminal/financial";
import {Button,Table} from "./futures/shared";
import {botPerformanceAt,qualifiedAccountPerformance,performanceReason,validCurrency,type Account,type Bot,type PerformanceValue} from "./profit-performance-model";
import type {Life} from "./retirement-state";
import type {useTestnetPerformance} from "./testnet-performance-query";

export function PerformanceAmount({value,currency,missing="Current evidence is unavailable."}:{value:PerformanceValue|undefined;currency:string|null;missing?:string}){
    if(value?.reason==="available"&&validCurrency(currency))return <span className="profit-value">{formatDecimal(value.value," "+currency)}</span>;
    const reason=value?.reason==="available"?"Settlement currency is unverified.":value?performanceReason[value.reason]:missing;
    return <span className="profit-value"><span>Unavailable</span><small>{reason}</small></span>;
}

// No legacy scalar is independently qualified. The existing scoped read
// opts into proof and owns all current account amounts, including flat zero.
export function CommandUnrealized({account,performance}:{account:Account|null;open:number|null;performance:ReturnType<typeof useTestnetPerformance>}){
    const projection=qualifiedAccountPerformance(account,performance.evidence);
    return <div className="command-unrealized"><ScopedUnrealized projection={projection} performance={performance}/></div>;
}
function ScopedUnrealized({projection,performance}:{projection:ReturnType<typeof qualifiedAccountPerformance>;performance:ReturnType<typeof useTestnetPerformance>}){
    const {allowed,query,status}=performance;
    if(!projection){
        if(allowed&&query.isPending&&query.fetchStatus!=="paused")return <small>Verifying…</small>;
        return <small title={status} aria-label={status}>Unavailable</small>;
    }
    if(projection.state==="unverified_currency")return <small>{performanceReason.unverified_currency}</small>;
    if(projection.state==="flat"){
        const row=projection.byCurrency[0];
        return row?<>{formatDecimal(row.unrealized.value," "+row.currency)} · No open positions</>:<small>No open positions</small>;
    }
    if(projection.state!=="open_positions"||!projection.byCurrency.length)return "Unavailable";
    return <>{projection.byCurrency.map(({currency,unrealized})=>
        <div key={currency}>{unrealized.reason==="available"?formatDecimal(unrealized.value," "+currency):
            <small>{currency} · {performanceReason[unrealized.reason]}</small>}</div>
    )}</>;
}

export function TestnetProfitPerformance({account,bots,rows,performance}:{account:Account|null;bots:Bot[];rows:Life[];performance:ReturnType<typeof useTestnetPerformance>}){
    const {evidence,allowed,ready,status,query,refresh}=performance;
    const accountEvidence=qualifiedAccountPerformance(account,evidence);
    const history=evidence?.closedPositions;
    const verifiedHistory=accountEvidence&&accountEvidence.state!=="unverified_currency"&&history&&
        history.observedAt===evidence?.observedAt&&Date.parse(history.from)<=Date.parse(history.observedAt)&&
        history.byCurrency.length>0&&history.byCurrency.every(row=>validCurrency(row.currency))&&
        new Set(history.byCurrency.map(row=>row.currency)).size===history.byCurrency.length?history:null;
    const flat=accountEvidence?.state==="flat";
    return <>
        <section className="ws-panel profit-performance" aria-label="Account performance">
            <div className="futures-section-title"><h2>Account performance</h2>
                {allowed&&!!account&&<Button onClick={refresh} disabled={query.isFetching||!ready}>Refresh performance</Button>}</div>
            {accountEvidence&&evidence?.observedAt&&<p role="status" className="profit-snapshot">Verified broker snapshot · <time dateTime={evidence.observedAt}>{new Date(evidence.observedAt).toLocaleString()}</time></p>}
            {status&&<p role={query.isError?"alert":"status"}>{status}</p>}
            <div className="profit-history"><strong>Historical account realized P&amp;L</strong>{verifiedHistory?<>
                {verifiedHistory.byCurrency.map(row=><span key={row.currency}>
                    <b>{formatDecimal(row.value," "+row.currency)}</b> · {row.closes} closed {row.closes===1?"position":"positions"}
                </span>)}
                <small>Manual and bot trades · {new Date(verifiedHistory.from).toLocaleString()} – {new Date(verifiedHistory.observedAt).toLocaleString()}</small>
                <small>Includes fully closed positions in verified exchange history. Excludes open positions and separate wallet adjustments.</small>
            </>:<>
                <span>Unavailable</span>
                <small>No complete exchange history with verified closed positions. Refresh the broker to check again.</small>
            </>}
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
