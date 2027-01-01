import {useState} from "react";
import {Info} from "lucide-react";
import * as Tooltip from "@radix-ui/react-tooltip";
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
            <div className="profit-history"><strong>Verified closed-position realized P&amp;L</strong>{verifiedHistory?<>
                {verifiedHistory.byCurrency.map(row=><span key={row.currency}>
                    <b>{formatDecimal(row.value," "+row.currency)}</b> · {row.closes} closed {row.closes===1?"position":"positions"}
                </span>)}
                <small>Manual and bot trades · <time dateTime={verifiedHistory.from}>{new Date(verifiedHistory.from).toLocaleString()}</time> – <time dateTime={verifiedHistory.observedAt}>{new Date(verifiedHistory.observedAt).toLocaleString()}</time></small>
                <small>Exchange-reported P&amp;L for fully closed positions, not a lifetime total. Open positions and separate wallet adjustments are excluded; fees and funding are not independently reconciled.</small>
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

function AttributionInfo({label,detail}:{label:string;detail:string}){
    const [open,setOpen]=useState(false);
    const [trigger,setTrigger]=useState<HTMLButtonElement|null>(null);
    return <Tooltip.Root open={open} onOpenChange={setOpen}>
        <Tooltip.Trigger ref={setTrigger} type="button" className="attribution-info" aria-label={label}
            onClick={event=>{event.preventDefault();setOpen(true);}}>
            <Info size={16} aria-hidden="true"/>
        </Tooltip.Trigger>
        <Tooltip.Portal container={trigger?.closest("section")}>
            <Tooltip.Content className="attribution-tip" sideOffset={6} collisionPadding={12}>{detail}</Tooltip.Content>
        </Tooltip.Portal>
    </Tooltip.Root>;
}

function MissingAttribution({field,reason}:{field:string;reason:string}){
    return <span className="attribution-missing"><span aria-hidden="true">—</span>
        <AttributionInfo label={field+" unavailable"} detail={reason}/>
    </span>;
}

export function BotAttribution({bots,rows,performance,showStatus=false}:{
    bots:Bot[];rows:Life[];performance:ReturnType<typeof useTestnetPerformance>;showStatus?:boolean;
}){
    const {evidence,allowed,ready,status,query,refresh}=performance;
    return <Tooltip.Provider delayDuration={200}><section className="ws-panel profit-performance" aria-label="Bot attribution">
            <div className="futures-section-title"><h2>Bot attribution <AttributionInfo label="How bot P&L is calculated"
                    detail="Lots come from confirmed bot trades. Realized P&L includes opening and closing commissions. Funding and holding costs are excluded. Figures reflect the last verified snapshot. Do not add them to account P&L."/></h2>
                {showStatus&&allowed&&bots.length>0&&<Button onClick={refresh} disabled={!ready||query.isFetching}>Refresh performance</Button>}
            </div>
            {showStatus&&bots.length>0&&status&&<p role={query.isError?"alert":"status"}>{status}</p>}
            {bots.length?<Table label="Bot trading journal P&L" labels={["Bot","Instrument","Lots","Currency","Realized P&L","Unrealized P&L","Commissions"]}>
                {bots.map(bot=>{
                    const life=rows.find(r=>r.id===bot.id&&r.revision===bot.revision&&r.instrumentId===bot.instrumentId);
                    const perf=botPerformanceAt(evidence,bot,rows);
                    const missing=life?.quarantined||life?.lifecycle==="quarantined"?"This bot is quarantined. Its trades cannot be verified.":
                        life?.disposition||life?.lifecycle==="archived"?"This bot no longer has active trade attribution.":
                        "We couldn’t verify this bot against the latest broker snapshot. Refresh performance to check again.";
                    const amount=(field:string,value?:PerformanceValue)=>{
                        if(value?.reason==="available"&&perf&&validCurrency(perf.currency))
                            return <PerformanceAmount value={value} currency={perf.currency}/>;
                        const reason=!value?missing:value.reason==="available"?"The settlement currency is unverified.":
                            value.reason==="inventory_mismatch"?"We can’t confirm that the entire open position belongs to this bot. Manual trades or other bots may share this instrument.":
                            value.reason==="incomplete_journal"?"Some bot trades are missing or could not be matched to exchange fills.":performanceReason[value.reason];
                        return <MissingAttribution field={field} reason={reason}/>;
                    };
                    return <tr key={bot.id}><td>{bot.id.slice(-8)}</td><td>{bot.symbol}</td>
                        <td>{life?.confirmedLots??<MissingAttribution field="Lots" reason={life?"The bot’s trade history does not confirm its remaining lots.":missing}/>}</td>
                        <td>{perf?.currency??<MissingAttribution field="Currency" reason={perf?"The settlement currency could not be verified.":missing}/>}</td>
                        <td>{amount("Realized P&L",perf?.realized)}</td>
                        <td>{amount("Unrealized P&L",perf?.unrealized)}</td>
                        <td>{amount("Commissions",perf?.fees)}</td>
                    </tr>;
                })}
            </Table>:<p>No active bot reports.</p>}
        </section></Tooltip.Provider>;
}
