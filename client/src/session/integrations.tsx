import {openPositionCount,positionSettlementCurrency,qualifiedPositionPnl} from "./profit-performance-model";
import {TestnetSync,useTestnetBroker} from "./testnet-sync";
import {DeltaKey} from "./delta-key";
import {BrokerSetup} from "./broker-setup";
import {BrokerOverlay} from "./broker-overlay";
import {Confirm} from "./desk";
import {useEffect,useState, type ReactNode} from "react";
import {ArrowLeftRight, ChartNoAxesCombined, ListFilter, Wallet} from "lucide-react";
import {Link} from "wouter";
import {DataState} from "@/components/terminal/states";
import {formatDecimal,formatLeverage} from "@/components/terminal/financial";
import {useSessionFoundation} from "./provider";
import {standardEnabled} from "./demo-gate";
import {Button,FuturesData,Header,Table,useTableWindow,useFuturesAction,useFuturesQuery,type Models} from "./futures/shared";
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

function ExchangeFills({fills}:{fills:Models["TestnetBrokerStatus"]["fills"]}) {
    const {shown,onScroll}=useTableWindow(fills.length);
    return <section className="futures-panel portfolio-fills windowed-table">
        <div className="futures-section-title">
            <h2><ArrowLeftRight size={16} aria-hidden="true"/>Recent exchange fills</h2>
            {fills.length>0&&<span role="status">{shown} of {fills.length} in this snapshot</span>}
        </div>
        {fills.length?<Table label="TESTNET recent fills" labels={["Fill","Symbol","Side","Size","Price","Fee"]}
            onScroll={onScroll}>
            {fills.slice(0,shown).map(f=><tr key={f.id}><td>{f.id}</td><td>{f.symbol}</td><td>{f.side??"Unavailable"}</td>
                <td>{formatDecimal(f.size)}</td><td>{formatDecimal(f.price)}</td><td>{formatDecimal(f.fee)}</td></tr>)}
        </Table>:<DataState state="empty">No matching fills in this snapshot.</DataState>}
    </section>;
}

export function TestnetProjection({status,portfolioHeader}:{portfolioHeader?:ReactNode;status:Models["TestnetBrokerStatus"]}) {
    const [instrument,choose]=useState("");
    const symbols=Array.from(new Set([...status.positions,...status.orders,...status.fills].map(x=>x.symbol)));
    const visible=(x:{symbol:string})=>!instrument||x.symbol===instrument;
    const positions=status.positions.filter(p=>visible(p)&&!/^-?0+(?:\.0+)?$/.test(p.size)),orders=status.orders.filter(visible),fills=status.fills.filter(visible);
    return <div className="futures-stack">
        {portfolioHeader&&<>
        <header className="portfolio-toolbar">
        {portfolioHeader}
        <label><ListFilter size={15} aria-hidden="true"/>Account activity <select className="terminal-button" aria-label="Activity instrument" value={instrument} onChange={e=>choose(e.target.value)}>
            <option value="">All instruments</option>{Array.from(new Set([...symbols,instrument].filter(Boolean))).map(x=><option key={x}>{x}</option>)}
        </select></label>
        </header>
        <div className="portfolio-accounts">
            <section className="futures-panel"><h2><Wallet size={16} aria-hidden="true"/>Wallet balances</h2>
                {status.balances.length?<Table label="TESTNET wallet balances" labels={["Asset","Balance","Available","Blocked margin"]}>
                    {status.balances.map(b=><tr key={b.asset}><td>{b.asset}</td><td>{formatDecimal(b.balance)}</td>
                        <td>{formatDecimal(b.available)}</td><td>{formatDecimal(b.blockedMargin)}</td></tr>)}
                </Table>:<DataState state="empty">No TESTNET wallet balances returned.</DataState>}
            </section>
            <section className="futures-panel"><h2><ChartNoAxesCombined size={16} aria-hidden="true"/>Positions &amp; open orders</h2>
                {!positions.length&&!orders.length?<div className="portfolio-empty" role="status">
                    <ChartNoAxesCombined size={24} aria-hidden="true"/>
                    <span>No open positions or orders{instrument?" for "+instrument:""} in this snapshot.</span>
                </div>:<>
                <p className="futures-caption">{positions.length} open {positions.length===1?"position":"positions"} · {orders.length} open {orders.length===1?"order":"orders"}</p>
                {positions.length>0?<Table label="TESTNET positions" labels={["Symbol","Size","Unrealized P&L","Entry","Mark","Margin","Liquidation"]}>
                    {positions.map(p=>{
                        const currency=positionSettlementCurrency(status,p), pnl=qualifiedPositionPnl(status,p);
                        return <tr key={p.productId}><td>{p.symbol}</td><td>{formatDecimal(p.size)}</td>
                        <td>{pnl?<><span>{formatDecimal(pnl.value," "+pnl.currency)}</span><small className="position-pnl-source">{pnl.method==="venue_reported"?"Venue-reported":"Verified linear mark"}</small></>:!currency?<small>Settlement currency unverified</small>:
                            <small>{p.markPrice===null&&p.unrealizedPnl===null?"Current mark missing":"Position P&L not verified"}</small>}</td>
                        <td>{formatDecimal(p.entryPrice)}</td><td>{formatDecimal(p.markPrice)}</td><td>{formatDecimal(p.margin)}</td>
                        <td>{formatDecimal(p.liquidationPrice)}</td></tr>;
                    })}
                </Table>:null}
                {orders.length>0?<Table label="TESTNET open orders" labels={["Order","Symbol","Side","Size","Remaining","Limit","State","Reduce-only"]}>
                    {orders.map(o=><tr key={o.id}><td>{o.id}</td><td>{o.symbol}</td><td>{o.side??"Unavailable"}</td>
                        <td>{formatDecimal(o.size)}</td><td>{formatDecimal(o.remaining)}</td><td>{formatDecimal(o.limitPrice)}</td>
                        <td>{o.state}</td><td>{o.reduceOnly?"Yes":"No"}</td></tr>)}
                </Table>:null}
                </>}
            </section>
        </div>
        <ExchangeFills key={instrument} fills={fills}/>
        </>}
        {!portfolioHeader&&<section className="futures-panel"><h2>Discovered Delta TESTNET instruments</h2>
            {status.instruments.length?<Table label="TESTNET instruments" labels={["Symbol","Kind","Tick","Lot","Settlement","Mark","Max leverage"]}>
                {status.instruments.map(i=><tr key={i.id}><td>{i.symbol}</td><td>{i.kind}</td><td>{formatDecimal(i.tick)}</td>
                    <td>{formatDecimal(i.lot)}</td><td>{i.settlementCurrency??"—"}</td><td>{formatDecimal(i.markPrice)}</td>
                    <td>{formatLeverage(i.maxLeverage)}</td></tr>)}
            </Table>:<DataState state="empty">No instruments discovered.</DataState>}
        </section>}
    </div>;
}

function DeltaTestnetIntegration({active,selectDelta,environments}:{environments?:ReactNode;active:boolean;selectDelta?:()=>void}) {
    const {workspace}=useSessionFoundation();
    const {query,status:verifiedStatus,displayCurrent}=useTestnetBroker();
    const action=useFuturesAction();
    const [editing,setEditing]=useState(false);
    const [validKey,setValidKey]=useState(false),[validSecret,setValidSecret]=useState(false),[validId,setValidId]=useState(true);
    function changeEditing(next:boolean){
        setValidKey(false);setValidSecret(false);setValidId(true);setEditing(next);
    }
    useEffect(()=>{if(query.isError||verifiedStatus?.enrolled&&verifiedStatus.state==="connected")changeEditing(false);},[query.isError,verifiedStatus?.enrolled,verifiedStatus?.state]);

    const key=workspace.viewKey("futures:PAPER:testnet-broker");
    const run=(kind:string,fn:(api:Awaited<ReturnType<typeof workspace.futures>>)=>Promise<Models["TestnetBrokerStatus"]>)=>{
        action.run(kind,async(api,signal)=>{
            const next=await fn(api);
            signal.throwIfAborted();
            if(next.enrolled&&next.state==="connected")changeEditing(false);
            workspace.queries.setQueryData(key,next);
            void workspace.queries.invalidateQueries({queryKey:workspace.viewKey("futures:PAPER:testnet-bots")});
        });
    };

    return <>
        <article className="ws-panel delta-card">
            <h2 className="broker-brand"><img src="/brokers/delta.png" alt="" width={32} height={32}/>Delta Exchange India</h2>
            {environments}
            <section className="delta-body" aria-label="Delta Exchange India TESTNET enrollment">
                <div className="broker-tags">
                    <span>TESTNET</span><span>Crypto futures</span>
                    <strong>{query.isError?"Status unavailable":!verifiedStatus?"Checking…":!verifiedStatus.enrolled?"Not enrolled":
                        displayCurrent?"Connected":"Enrolled · Check connection"}</strong>
                </div>
                <TestnetSync status={verifiedStatus} current={displayCurrent}/>
                <FuturesData query={query}>{status=><>
                {!editing&&action.problem&&<DataState state="error">{action.problem}</DataState>}
                {!status.enrolled&&<p>Connect your Delta India demo account. Credentials are verified and encrypted on the server.</p>}
                {!status.enrolled&&status.lastError&&<p role="alert">{status.lastError}</p>}
                {status.enrolled&&<>
                    {!action.busy&&<DeltaKey key={status.accountHint} hint={status.accountHint}/>}
                    {displayCurrent?<p>{status.instruments.length} instruments · {openPositionCount(status)??"Unverified"} positions · {status.orders.length} open orders</p>:
                        <p>Refresh the snapshot to verify current positions and balances.</p>}
                    <div className="broker-tools">
                        {selectDelta&&!active&&displayCurrent&&<button onClick={selectDelta}>Use workspace</button>}
                        <Button disabled={Boolean(action.busy)} onClick={()=>run("refresh",api=>api.testnetRefresh())}>Refresh snapshot</Button>
                        <Confirm name="Disconnect TESTNET" disabled={Boolean(action.busy)} description="Verify open orders and positions first. Disconnecting does not prove an account is flat." run={()=>run("disconnect",api=>api.testnetDisconnect())}/>
                    </div>
                    {active&&displayCurrent&&<div className="broker-resources">
                        <Link href="/portfolio">Portfolio</Link><Link href="/Automation-page">Automation Studio</Link>
                    </div>}
                </>}
                {(!status.enrolled||status.state!=="connected")&&<BrokerOverlay open={editing} onOpenChange={changeEditing}
                    disabled={!!action.busy} triggerClassName="delta-connect"
                    trigger={status.enrolled?"Update TESTNET credentials":"Connect TESTNET"} title="Delta Exchange India · TESTNET"
                    description="Use only India TESTNET keys. Credentials are verified and encrypted on the server.">
                {editing&&<form className="delta-enroll" autoComplete="off" onSubmit={e=>{
                    e.preventDefault();
                    const form=e.currentTarget,data=new FormData(form);
                    const value=(name:string)=>String(data.get(name)??"").trim();
                    const k=value("apiKey"),s=value("apiSecret"),a=value("accountId");
                    if(k.length<8||s.length<8||action.busy||(a&&!/^\d+$/.test(a)))return;
                    form.reset();setValidKey(false);setValidSecret(false);setValidId(true);
                    run("enroll",api=>api.testnetEnroll({provider:"delta-india",environment:"india-testnet",apiKey:k,apiSecret:s,...(a?{accountId:a}:{})}));
                }}>
                    <label>TESTNET API Key<input name="apiKey" type="password" autoComplete="off" required minLength={8} spellCheck={false} onChange={e=>setValidKey(e.target.value.trim().length>=8)}/></label>
                    <label>TESTNET API Secret<input name="apiSecret" type="password" autoComplete="off" required minLength={8} spellCheck={false} onChange={e=>setValidSecret(e.target.value.trim().length>=8)}/></label>
                    <label>Numeric TESTNET user ID (optional)<input name="accountId" type="text" inputMode="numeric" pattern="[0-9]+" title="Digits only" autoComplete="off" onChange={e=>setValidId(!e.target.value.trim()||/^\d+$/.test(e.target.value.trim()))}/></label>
                    <small>Sensitive fields clear on submission or close.</small>
                    {!validId&&<p role="alert">Use digits only for the optional user ID.</p>}
                    {action.problem&&<DataState state="error">{action.problem}</DataState>}
                    <div className="broker-overlay-actions"><button type="button" onClick={()=>changeEditing(false)}>Cancel</button>
                    <button type="submit" disabled={Boolean(action.busy)||!validKey||!validSecret||!validId}>
                        {action.busy==="enroll"?"Verifying…":"Verify & connect TESTNET"}
                    </button></div>
                </form>}
                </BrokerOverlay>}
                </>}</FuturesData>
                <BrokerSetup id="india-testnet" label="Delta India TESTNET"/>
            </section>
        </article>
        {verifiedStatus&&displayCurrent&&<div className="futures-terminal broker-catalogue">
            <TestnetProjection status={verifiedStatus}/>
        </div>}
    </>;
}

export default function Integrations({activeTestnet=false,selectDelta,environments}:{environments?:ReactNode;activeTestnet?:boolean;selectDelta?:()=>void}={}) {
    if(standardEnabled)return <DeltaTestnetIntegration environments={environments} active={activeTestnet} selectDelta={selectDelta}/>;
    const query=useFuturesQuery("PAPER","broker-catalogue",api=>api.brokerCatalogue());
    return <div className="futures-terminal futures-stack">
        <Header title="Integrations" description="Inspect approved testnet connector capabilities and scoped read-only projections."/>
        <FuturesData query={query}>{value=>value.items.length?value.items.map(item=><Connector key={item.provider} provider={item}/>):
            <DataState state="empty">No broker integration profile is available.</DataState>}</FuturesData>
    </div>;
}
