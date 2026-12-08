import {DataState} from "@/components/terminal/states";
import {formatDecimal} from "@/components/terminal/financial";
import {useSessionFoundation} from "./provider";
import {Button,FuturesData,Header,Table,useFuturesAction,useFuturesQuery,type Models} from "./futures/shared";
import "./futures/terminal.css";

function ReadOnlyProjection({data}:{data:Models["BrokerSnapshot"]}) {
    return <div className="futures-stack">
        <section className="futures-panel"><h2>Wallet balances</h2>
            {data.balances.length?<Table label="Wallet balances" labels={["Asset","Balance","Available","Blocked margin"]}>
                {data.balances.map(b=><tr key={b.asset}><td>{b.asset}</td><td>{formatDecimal(b.balance)}</td>
                    <td>{formatDecimal(b.available)}</td><td>{formatDecimal(b.blockedMargin)}</td></tr>)}
            </Table>:<DataState state="empty">No balances in this snapshot.</DataState>}
        </section>
        <section className="futures-panel"><h2>Positions &amp; open orders</h2>
            <p>{data.positions.length} positions · {data.orders.length} open or pending orders</p>
            {data.positions.length>0&&<Table label="Broker positions" labels={["Product","Signed contracts","Entry","Margin","Liquidation estimate"]}>
                {data.positions.map(p=><tr key={p.productId}><td>{p.productId}</td><td>{formatDecimal(p.size)}</td>
                    <td>{formatDecimal(p.entryPrice)}</td><td>{formatDecimal(p.margin)}</td><td>{formatDecimal(p.liquidationPrice)}</td></tr>)}
            </Table>}
            {data.orders.length>0&&<Table label="Broker orders" labels={["Order","Product","Side","State","Remaining"]}>
                {data.orders.map(o=><tr key={o.id}><td>{o.id}</td><td>{o.productId}</td><td>{o.side??"Unavailable"}</td>
                    <td>{o.state}</td><td>{formatDecimal(o.remaining)}</td></tr>)}
            </Table>}
            {data.unknownOrderIds.length>0&&<DataState state="unavailable">{data.unknownOrderIds.length} orders await reconciliation.</DataState>}
        </section>
        <section className="futures-panel"><h2>Recent fills</h2>
            {data.fills.length?<Table label="Recent broker fills" labels={["Fill","Product","Side","Contracts","Price","Fee"]}>
                {data.fills.map(f=><tr key={f.id}><td>{f.id}</td><td>{f.productId}</td><td>{f.side??"Unavailable"}</td>
                    <td>{formatDecimal(f.size)}</td><td>{formatDecimal(f.price)}</td><td>{formatDecimal(f.fee)}</td></tr>)}
            </Table>:<DataState state="empty">No fills in the bounded history window.</DataState>}
        </section>
        <section className="futures-panel"><h2>Discovered terms</h2>
            <p>Margin mode {data.preferences.marginMode??"Unavailable"} · Auto top-up {data.preferences.autoTopup===null?
                "Unavailable":data.preferences.autoTopup?"On":"Off"}</p>
            {data.terms.length?<Table label="Provider contract terms" labels={["Product","Payoff","Settlement","Tick","Lot","Observed leverage"]}>
                {data.terms.map(t=><tr key={t.productId}><td>{t.symbol}</td><td>{t.payoff??"Unavailable"}</td>
                    <td>{t.settlementCurrency??"Unavailable"}</td><td>{formatDecimal(t.tick)}</td><td>{formatDecimal(t.lot)}</td>
                    <td>{formatDecimal(t.observedLeverage,"×")}</td></tr>)}
            </Table>:<DataState state="empty">No terms verified in this window.</DataState>}
        </section>
    </div>;
}

function Connector({provider}:{provider:Models["BrokerCatalogue"]["items"][number]}) {
    const {workspace}=useSessionFoundation();
    const query=useFuturesQuery("PAPER","broker:"+provider.provider,api=>api.brokerStatus(provider.provider));
    const action=useFuturesAction();
    const command=(kind:"connect"|"refresh"|"disconnect")=>{
        const key=workspace.viewKey("futures:PAPER:broker:"+provider.provider);
        action.run(kind,async(api,signal)=>{
            const next=await api.brokerCommand(provider.provider,provider.environment,kind);
            signal.throwIfAborted();
            workspace.queries.setQueryData(key,next);
        });
    };
    return <section className="futures-stack" aria-label={provider.label}>
        <div className="futures-panel">
            <div className="futures-section-title"><h2>{provider.label}</h2><span>India testnet profile · Synthetic fixture</span></div>
            <p>Read-only account discovery. Owner testnet credentials are handled in the separate local smoke harness.</p>
            {action.problem&&<DataState state="error">{action.problem}</DataState>}
            <FuturesData query={query}>{status=><>
                <p role="status">Snapshot {status.state} · Private stream {status.streamState==="connected"?"authenticated":status.streamState}</p>
                <div className="futures-actions">
                    {status.state==="disconnected"?<Button primary disabled={Boolean(action.busy)} onClick={()=>command("connect")}>Connect fixture</Button>:
                        <><Button disabled={Boolean(action.busy)} onClick={()=>command("refresh")}>Refresh snapshot</Button>
                        <Button disabled={Boolean(action.busy)} onClick={()=>command("disconnect")}>Disconnect</Button></>}
                </div>
                {status.state==="unknown"&&<DataState state="unavailable">The current account picture requires reconciliation.</DataState>}
                {status.state==="stale"&&<DataState state="stale">Showing the last REST snapshot. Refresh before relying on it.</DataState>}
            </>}</FuturesData>
        </div>
        {query.data?.projection&&<ReadOnlyProjection data={query.data.projection}/>}
    </section>;
}

export default function Integrations() {
    const query=useFuturesQuery("PAPER","broker-catalogue",api=>api.brokerCatalogue());
    return <div className="futures-terminal futures-stack">
        <Header title="Integrations" description="Inspect approved testnet connector capabilities and scoped read-only projections."/>
        <FuturesData query={query}>{value=>value.items.length?value.items.map(item=><Connector key={item.provider} provider={item}/>):
            <DataState state="empty">No broker integration profile is available.</DataState>}</FuturesData>
    </div>;
}
