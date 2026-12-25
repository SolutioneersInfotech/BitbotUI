import {useState} from "react";
import {Link} from "wouter";
import {DataState} from "@/components/terminal/states";
import {formatDecimal} from "@/components/terminal/financial";
import {useSessionFoundation} from "./provider";
import {standardEnabled} from "./demo-gate";
import {Button,FuturesData,Header,Metrics,Table,useFuturesAction,useFuturesQuery,type Models} from "./futures/shared";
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

function TestnetProjection({status}:{status:Models["TestnetBrokerStatus"]}) {
    return <div className="futures-stack">
        <section className="futures-panel"><h2>Wallet balances</h2>
            {status.balances.length?<Table label="TESTNET wallet balances" labels={["Asset","Balance","Available","Blocked margin"]}>
                {status.balances.map(b=><tr key={b.asset}><td>{b.asset}</td><td>{formatDecimal(b.balance)}</td>
                    <td>{formatDecimal(b.available)}</td><td>{formatDecimal(b.blockedMargin)}</td></tr>)}
            </Table>:<DataState state="empty">No TESTNET wallet balances returned.</DataState>}
        </section>
        <section className="futures-panel"><h2>Positions &amp; open orders</h2>
            <p>{status.positions.length} open positions · {status.orders.length} open orders</p>
            {status.positions.length>0?<Table label="TESTNET positions" labels={["Symbol","Size","Entry","Mark","Margin","Liquidation","Unrealized P&L"]}>
                {status.positions.map(p=><tr key={p.productId}><td>{p.symbol}</td><td>{formatDecimal(p.size)}</td>
                    <td>{formatDecimal(p.entryPrice)}</td><td>{formatDecimal(p.markPrice)}</td><td>{formatDecimal(p.margin)}</td>
                    <td>{formatDecimal(p.liquidationPrice)}</td><td>{formatDecimal(p.unrealizedPnl)}</td></tr>)}
            </Table>:<DataState state="empty">No open TESTNET positions.</DataState>}
            {status.orders.length>0?<Table label="TESTNET open orders" labels={["Order","Symbol","Side","Size","Remaining","Limit","State","Reduce-only"]}>
                {status.orders.map(o=><tr key={o.id}><td>{o.id}</td><td>{o.symbol}</td><td>{o.side??"Unavailable"}</td>
                    <td>{formatDecimal(o.size)}</td><td>{formatDecimal(o.remaining)}</td><td>{formatDecimal(o.limitPrice)}</td>
                    <td>{o.state}</td><td>{o.reduceOnly?"Yes":"No"}</td></tr>)}
            </Table>:<DataState state="empty">No open TESTNET orders.</DataState>}
        </section>
        <section className="futures-panel"><h2>Recent exchange fills</h2>
            {status.fills.length?<Table label="TESTNET recent fills" labels={["Fill","Symbol","Side","Size","Price","Fee"]}>
                {status.fills.map(f=><tr key={f.id}><td>{f.id}</td><td>{f.symbol}</td><td>{f.side??"Unavailable"}</td>
                    <td>{formatDecimal(f.size)}</td><td>{formatDecimal(f.price)}</td><td>{formatDecimal(f.fee)}</td></tr>)}
            </Table>:<DataState state="empty">No recent TESTNET fills.</DataState>}
        </section>
        <section className="futures-panel"><h2>Discovered Delta TESTNET instruments</h2>
            {status.instruments.length?<Table label="TESTNET instruments" labels={["Symbol","Kind","Tick","Lot","Settlement","Mark","Max leverage"]}>
                {status.instruments.map(i=><tr key={i.id}><td>{i.symbol}</td><td>{i.kind}</td><td>{formatDecimal(i.tick)}</td>
                    <td>{formatDecimal(i.lot)}</td><td>{i.settlementCurrency??"—"}</td><td>{formatDecimal(i.markPrice)}</td>
                    <td>{formatDecimal(i.maxLeverage,"×")}</td></tr>)}
            </Table>:<DataState state="empty">No instruments discovered.</DataState>}
        </section>
    </div>;
}

function DeltaTestnetIntegration() {
    const {workspace}=useSessionFoundation();
    const query=useFuturesQuery("PAPER","testnet-broker",api=>api.testnetBrokerStatus());
    const action=useFuturesAction();
    const [apiKey,setApiKey]=useState("");
    const [apiSecret,setApiSecret]=useState("");
    const [accountId,setAccountId]=useState("");

    const key=workspace.viewKey("futures:PAPER:testnet-broker");
    const run=(kind:string,fn:(api:Awaited<ReturnType<typeof workspace.futures>>)=>Promise<Models["TestnetBrokerStatus"]>)=>{
        action.run(kind,async(api,signal)=>{
            const next=await fn(api);
            signal.throwIfAborted();
            workspace.queries.setQueryData(key,next);
            void workspace.queries.invalidateQueries({queryKey:workspace.viewKey("futures:PAPER:testnet-bots")});
        });
    };

    return <div className="futures-terminal futures-stack">
        <Header title="Integrations · Delta Exchange India TESTNET"
            description="Explicit TESTNET execution mode (separate from synthetic PAPER and disabled LIVE). Credentials are verified and encrypted server-side."/>
        <FuturesData query={query}>{status=><>
            <section className="futures-panel space-y-3" aria-label="Delta Exchange India TESTNET enrollment">
                <div className="futures-section-title">
                    <h2>Delta Exchange India · TESTNET</h2>
                    <span>Execution mode: {status.mode} · Status: {status.state}</span>
                </div>
                <Metrics items={[
                    {label:"Connectivity",value:status.state},
                    {label:"Account",value:status.accountHint??"Not enrolled"},
                    {label:"Verified at",value:status.lastVerifiedAt?new Date(status.lastVerifiedAt).toLocaleString():"—"},
                    {label:"Unrealized P&L",value:status.pnl.unrealized?`${formatDecimal(status.pnl.unrealized)} ${status.pnl.currency??""}`:"—"},
                ]}/>
                {status.enrolled&&status.state==="connected"&&<p role="status">Enrollment verified · Account history includes activity outside TradeAstra bots.</p>}
                {status.state==="disconnected"&&<DataState state="unavailable">Broker disconnected. Submit Delta Exchange India TESTNET API credentials to verify connectivity.</DataState>}
                {status.state==="unauthorized"&&<DataState state="error">{status.lastError??"Delta Exchange India TESTNET rejected the credentials."}</DataState>}
                {status.state==="error"&&<DataState state="error">{status.lastError??"Delta Exchange India TESTNET unreachable."}</DataState>}
                {action.problem&&<DataState state="error">{action.problem}</DataState>}

                {status.state!=="connected"?<form className="bot-config" onSubmit={e=>{
                    e.preventDefault();
                    const k=apiKey.trim(), s=apiSecret.trim(), a=accountId.trim();
                    if(!k||!s||action.busy)return;
                    setApiKey("");setApiSecret("");
                    run("enroll",api=>api.testnetEnroll({provider:"delta-india",environment:"india-testnet",apiKey:k,apiSecret:s,...(a?{accountId:a}:{})}));
                }}>
                    <label>TESTNET API Key<input className="terminal-button" type="password" autoComplete="off" required minLength={8} value={apiKey} onChange={e=>setApiKey(e.target.value)}/></label>
                    <label>TESTNET API Secret<input className="terminal-button" type="password" autoComplete="off" required minLength={8} value={apiSecret} onChange={e=>setApiSecret(e.target.value)}/></label>
                    <label>Numeric TESTNET user ID (optional)<input className="terminal-button" type="text" autoComplete="off" value={accountId} onChange={e=>setAccountId(e.target.value)}/></label>
                    <button className="terminal-button futures-primary" type="submit" disabled={Boolean(action.busy)||apiKey.trim().length<8||apiSecret.trim().length<8}>
                        {action.busy==="enroll"?"Verifying…":"Verify & connect TESTNET"}
                    </button>
                </form>:<div className="futures-actions">
                    <Button disabled={Boolean(action.busy)} onClick={()=>run("refresh",api=>api.testnetRefresh())}>Refresh snapshot</Button>
                    <Button disabled={Boolean(action.busy)} onClick={()=>run("disconnect",api=>api.testnetDisconnect())}>Disconnect TESTNET</Button>
                    <Link className="terminal-button" href="/Automation-page">Open TESTNET Automation</Link>
                </div>}
            </section>
            {status.state==="connected"&&<TestnetProjection status={status}/>}
        </>}</FuturesData>
    </div>;
}

export default function Integrations() {
    if(standardEnabled)return <DeltaTestnetIntegration/>;
    const query=useFuturesQuery("PAPER","broker-catalogue",api=>api.brokerCatalogue());
    return <div className="futures-terminal futures-stack">
        <Header title="Integrations" description="Inspect approved testnet connector capabilities and scoped read-only projections."/>
        <FuturesData query={query}>{value=>value.items.length?value.items.map(item=><Connector key={item.provider} provider={item}/>):
            <DataState state="empty">No broker integration profile is available.</DataState>}</FuturesData>
    </div>;
}
