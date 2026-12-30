import {useState} from "react";
import type {Mode} from "../workspace";
import {Link} from "wouter";
import {DataState} from "@/components/terminal/states";
import {formatDecimal,formatPaperPnl} from "@/components/terminal/financial";
import {useSessionFoundation} from "../provider";
import {Records} from "./records";
import {FuturesData,Header,Metrics,PortfolioFacts,Table,contractLabel,cutLabel,money,percent,sideLabel,useFuturesQuery,type Models} from "./shared";

function Position({p,contracts}:{p:Models["PortfolioData"];contracts:Models["Contract"][]}) {
    return <section className="futures-panel" aria-label="Confirmed position">
        <div className="futures-section-title"><h2>Confirmed position</h2><span>{p.valuation} marks</span></div>
        {p.signedLots?<Table label="Confirmed futures position" labels={["Contract","Direction","Lots","Marked exposure","Unrealized P&L"]}>
            <tr><td>{contractLabel(p.contractId,contracts)}</td><td>{sideLabel(p.signedLots)}</td><td>{Math.abs(p.signedLots)}</td>
                <td>{money(p.markedGrossUSD)}</td><td>{formatPaperPnl(p.unrealizedUSD,p.valuation," USD")}</td></tr>
        </Table>:<DataState state="empty">The wallet has no open futures position.</DataState>}
        <p className="futures-caption">Synthetic cut {cutLabel(p.cut)}</p>
    </section>;
}

function Margin({p}:{p:Models["PortfolioData"]}) {
    return <section className="futures-panel" aria-label="Margin and liquidation">
        <div className="futures-section-title"><h2>Margin &amp; liquidation</h2>
            {p.liquidationState&&<span className="terminal-mode">{p.liquidationState.replaceAll("_"," ")}</span>}</div>
        {p.valuation!=="fresh"&&<DataState state={p.valuation==="stale"?"stale":"unavailable"}>
            Mark-dependent risk estimates may be unavailable.</DataState>}
        <Metrics items={[
            {label:"Initial margin",value:money(p.initialMarginUSD)},{label:"Maintenance margin",value:money(p.maintenanceUSD)},
            {label:"Available margin",value:money(p.availableUSD)},{label:"Reserved",value:money(p.reservedUSD)},
            {label:"Stressed headroom",value:money(p.stressedHeadroomUSD)},{label:"Margin utilization",value:percent(p.marginUtilization)},
            {label:"Effective leverage",value:formatDecimal(p.effectiveLeverage,"×")},
            {label:"Estimated liquidation price",value:money(p.liquidationEstimateUSD)},
            {label:"Funding status",value:p.fundingStatus?.replaceAll("_"," ")??"Unavailable"},
            {label:"Next funding cut",value:p.nextFundingCut===null?"Unavailable":cutLabel(p.nextFundingCut)},
            ...(p.flatDeficitUSD!==null?[{label:"Confirmed flat deficit",value:money(p.flatDeficitUSD)}]:[]),
        ]}/>
        {p.liquidationEstimateMethod&&<p className="futures-caption">Synthetic, pre-quantization estimate. Broker liquidation prices can differ.</p>}
    </section>;
}

function Protection({value}:{value:Models["Portfolio"]}) {
    return <section className="futures-panel" aria-label="ATR protection">
        <div className="futures-section-title"><h2>ATR protection</h2>
            {value.protection&&<span>{value.protection.triggered?"Triggered":"Stop armed"}</span>}</div>
        {value.protection&&value.projection?.valuation==="stale"&&<DataState state="stale">
            The last armed stop is shown. Protection requires an eligible synthetic observation.</DataState>}
        {value.protection?<Metrics items={[
            {label:"Protected side",value:value.protection.side},
            {label:"Trailing stop",value:money(value.protection.stop)},
            {label:"Tracked extreme",value:money(value.protection.extreme)},
            {label:"ATR",value:formatDecimal(value.protection.atr)},
        ]}/>:value.projection?.signedLots?<DataState state="unavailable">No protection projection is available for the open position.</DataState>:
            <DataState state="empty">No open position requires protection.</DataState>}
        <p className="futures-caption">Protection processes on eligible synthetic observations, including while entries are paused.</p>
    </section>;
}

function Metadata() {
    const query=useFuturesQuery("PAPER","metadata",api=>api.metadata("PAPER"));
    return <section className="futures-panel" aria-label="Provider discovery"><h2>Provider discovery</h2>
        <FuturesData query={query}>{data=>data.items.length?<ul className="futures-provider-list">{data.items.map(i=>
            <li key={i.provider}><strong>{i.provider==="delta-india"?"Delta Exchange India":i.provider}</strong>
                <span>{i.environments.map(v=>v.replaceAll("-"," ")).join(" · ")}</span>
                <small>Discovery metadata only. Prices, redistribution, strategy enrollment and broker execution are unavailable.</small></li>)}</ul>:
            <DataState state="empty">No public provider metadata is granted to this workspace.</DataState>}</FuturesData>
    </section>;
}

function AuditWorkspace() {
    const {workspace}=useSessionFoundation();
    const allowed=workspace.snapshot().session?.permissions.includes("audit.read")===true;
    const [mode,setMode]=useState<Mode>("PAPER"),[selected,setSelected]=useState("");
    const resources=useFuturesQuery(mode,"resources",api=>api.resources(mode),allowed);
    if(!allowed) return <DataState state="unavailable">This session has no audit access.</DataState>;
    return <FuturesData query={resources}>{list=>{
        const id=list.items.some(x=>x.id===selected)?selected:list.items[0]?.id;
        return <><section className="futures-panel futures-form-grid" aria-label="Audit filters">
            <label>Audit mode<select aria-label="Audit mode" value={mode} onChange={e=>{
                setMode(e.target.value==="BACKTEST"?"BACKTEST":"PAPER");setSelected("");
            }}><option value="PAPER">PAPER</option><option value="BACKTEST">BACKTEST</option></select></label>
            {id&&<label>Resource<select aria-label="Audit resource" value={id} onChange={e=>setSelected(e.target.value)}>
                {list.items.map((x,i)=><option key={x.id} value={x.id}>{x.selection.contractId} · {i+1}</option>)}
            </select></label>}
        </section>{id?<Records key={mode+id} mode={mode} id={id} kind="audit"/>:
            <DataState state="empty">No futures resource in this mode.</DataState>}</>;
    }}</FuturesData>;
}

export function Overview({route}:{route:string}) {
    const portfolio=useFuturesQuery("PAPER","paper-portfolio",api=>api.paperPortfolio(),route!=="/flight-recorder");
    const catalogue=useFuturesQuery("PAPER","catalogue",api=>api.catalogue("PAPER"));
    const titles:Record<string,[string,string]>={
        "/":["Command Center","Monitor the synthetic futures wallet and its exposure."],
        "/portfolio":["Portfolio Intelligence","Inspect balances, confirmed positions and execution history."],
        "/risk":["Risk Guardian","Inspect current margin, stressed headroom and liquidation supervision."],
        "/profit":["Profit Manager","Monitor confirmed P&L and protective exits."],
        "/flight-recorder":["Flight Recorder","Review scoped synthetic lifecycle and financial events."],
    };
    const [title,description]=titles[route]??titles["/"]!;
    return <div className="futures-stack"><Header title={title} description={description}>
        <span className="terminal-mode">{route==="/flight-recorder"?"Synthetic":"PAPER · Synthetic"}</span></Header>
        {route==="/flight-recorder"?<AuditWorkspace/>:<FuturesData query={portfolio}>{value=>{
            if(value.state==="empty") return <section className="futures-panel"><PortfolioFacts portfolio={value}/>
                <Link className="terminal-button" href="/Automation-page">Open Automation Studio</Link></section>;
            const p=value.projection;
            if(route==="/risk") return <><Margin p={p}/><Protection value={value}/></>;
            if(route==="/profit") return <><Protection value={value}/><section className="futures-panel"><h2>Confirmed accounting</h2>
                <Metrics items={[{label:"Realized P&L",value:money(p.realizedUSD)},{label:"Unrealized P&L",value:formatPaperPnl(p.unrealizedUSD,p.valuation," USD")},
                    {label:"Fees",value:money(p.feeUSD)},{label:"Funding",value:money(p.fundingUSD)}]}/></section></>;
            return <><section className="futures-panel" aria-label="Wallet summary">
                <div className="futures-section-title"><h2>Wallet summary</h2><span>Synthetic USD</span></div>
                <PortfolioFacts portfolio={value} detail={route==="/portfolio"}/>
            </section><Position p={p} contracts={catalogue.data?.contracts??[]}/>
                {route==="/portfolio"&&<Records key={p.resourceId} mode="PAPER" id={p.resourceId} kind="fills"/>}</>;
        }}</FuturesData>}
        {route==="/"&&<Metadata/>}
    </div>;
}
