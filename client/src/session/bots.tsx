import {useEffect,useState} from "react";
import {Activity,ChevronDown,ChevronUp,Plus,RefreshCw} from "lucide-react";
import {formatDecimal} from "@/components/terminal/financial";
import {DataState} from "@/components/terminal/states";
import {Button,FuturesData,Header,Metrics,Table,percent,sideLabel,useFuturesAction,useFuturesQuery,type Models} from "./futures/shared";
import "./futures/terminal.css";
import "./bots.css";

type Board=Models["BotBoard"];
type Bot=Models["BotReport"];
type Command=Models["BotCommand"];
const value=(x:string|null)=>x===null?"—":formatDecimal(x);
const ratio=(x:string|null)=>x===null?"—":percent(x);
const tint=(x:string|null)=>!x||x==="0"?"":x.startsWith("-")?"loss":"gain";
const family=(board:Board,id:string)=>board.strategies.find(s=>s.id===id)?.label??id;

// Integer scaling keeps sub-cent changes visible even on large balances.
// Preserve breaks when valuation is unavailable.
function Curve({bot}:{bot:Bot}){
    const points=bot.curve.map(x=>{
        if(x===null)return null;
        const [whole,frac=""]=x.replace(/^-/,"").split(".");
        return (x.startsWith("-")?-BigInt(1):BigInt(1))*BigInt(whole+frac.padEnd(18,"0"));
    });
    const known=points.filter((x):x is bigint=>x!==null);
    if(known.length<2)return <span className="curve-empty">Awaiting equity history</span>;
    const low=known.reduce((a,b)=>a<b?a:b), high=known.reduce((a,b)=>a>b?a:b);
    const path=points.map((x,i)=>x===null?"":(i&&points[i-1]!==null?"L":"M")+
        (i*300/(points.length-1))+" "+(high===low?BigInt(23):BigInt(42)-(x-low)*BigInt(38)/(high-low))).join(" ");
    return <svg className={"bot-curve "+tint(bot.metrics.netPnlUSD)} viewBox="0 0 300 46" preserveAspectRatio="none"
        role="img" aria-label={"Equity USD by event, "+known.length+" observations. Latest "+value(bot.equity)}>
        <path d="M0 23H300" stroke="var(--astra-line)" strokeDasharray="3 4"/>
        <path d={path} stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none"/>
    </svg>;
}

function Details({bot:b}:{bot:Bot}){
    return <div className="bot-details">
        <Metrics items={[
            {label:"Worker",value:b.health},{label:"Feed",value:b.feed},{label:"Valuation",value:b.valuation},
            {label:"Collateral",value:value(b.margin)},{label:"Maintenance",value:value(b.maintenance)},
            {label:"Stress headroom",value:value(b.headroom)},{label:"Liquidation",value:b.liquidation},
            {label:"Stop price",value:value(b.stop)},{label:"Funding",value:b.fundingState}
        ]}/>
        <p className="futures-caption">Latest 20 per list · simulated cuts in milliseconds · {b.id}</p>
        <Table label="Strategy signals" labels={["Decision cut","Reason","Target lots"]}>
            {b.signals.map(s=><tr key={s.cut}><td>{s.cut}</td><td>{s.reason}</td><td>{s.lots??"—"}</td></tr>)}
        </Table>
        {!b.signals.length&&<p>No strategy cuts recorded.</p>}
        <Table label="Orders" labels={["Order","Side","Reason","Filled","State"]}>
            {b.orders.map(o=><tr key={o.id}><td>{o.id.slice(0,8)}</td><td>{o.side>0?"Buy":"Sell"}</td>
                <td>{o.reason}</td><td>{o.filled}/{o.lots}</td><td>{o.state}</td></tr>)}
        </Table>
        {!b.orders.length&&<p>No orders recorded.</p>}
        <Table label="Simulated fills" labels={["Order","Fill cut","Lots","Price","Fee"]}>
            {b.fills.map(f=><tr key={f.cut}><td>{f.orderId.slice(0,8)}</td><td>{f.cut}</td>
                <td>{f.lots}</td><td>{value(f.price)}</td><td>{value(f.fee)}</td></tr>)}
        </Table>
        {!b.fills.length&&<p>No confirmed simulated fills.</p>}
    </div>;
}

function Configure({board,busy,submit}:{board:Board;busy:boolean;submit:(c:Command)=>void}){
    const [instrument,setInstrument]=useState(board.instruments[0].id);
    const spec=board.instruments.find(i=>i.id===instrument)!;
    const [variant,setVariant]=useState(board.strategies[0].id);
    const [scenario,setScenario]=useState(spec.scenarios[0]);
    const [frame,setFrame]=useState(board.frames[0]);
    const [capital,setCapital]=useState("3200");
    return <form className="futures-panel bot-config" onSubmit={e=>{
        e.preventDefault();submit({action:"create",instrument,variant,scenario,frame,capital});
    }}>
        <label>Instrument<select value={instrument} onChange={e=>{
            const next=board.instruments.find(i=>i.id===e.target.value)!;
            setInstrument(next.id);setScenario(next.scenarios[0]);
        }}>{board.instruments.map(i=><option key={i.id} value={i.id}>{i.label}</option>)}</select></label>
        <label>Strategy family<select value={variant} onChange={e=>setVariant(e.target.value)}>
            {board.strategies.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label>Timeframe<select value={frame} onChange={e=>setFrame(e.target.value)}>
            {board.frames.map(x=><option key={x}>{x}</option>)}</select></label>
        <label>Mock scenario<select value={scenario} onChange={e=>setScenario(e.target.value)}>
            {spec.scenarios.map(x=><option key={x}>{x}</option>)}</select></label>
        <label>Virtual capital · USD<input inputMode="decimal" value={capital} required maxLength={9}
            pattern="[1-9][0-9]{3,5}([.][0-9]{1,2})?" onChange={e=>setCapital(e.target.value)}/></label>
        <button type="submit" className="terminal-button futures-primary" disabled={busy}>Create stopped bot</button>
        <small>{spec.source} · 3,200–100,000 USD · Each bot has an isolated wallet. Starting requires a separate action.</small>
    </form>;
}

function Dashboard({board,refresh}:{board:Board;refresh:()=>void}){
    const action=useFuturesAction();
    const [adding,setAdding]=useState(!board.items.length);
    const [open,setOpen]=useState("");
    const busy=Boolean(action.busy);
    const submit=(command:Command)=>action.run(command.action,async(api,signal,key)=>{
        await api.botCommand(command,key(JSON.stringify(command)));
        signal.throwIfAborted();
        if(command.action==="create")setAdding(false);
    });
    return <>
        <Header title="Paper bots" description="Automation Studio · Simulated executions only. No live market performance.">
            <div className="futures-actions">
                <button className="terminal-button" aria-label="Refresh bots" onClick={refresh}><RefreshCw size={15}/></button>
                <Button primary onClick={()=>setAdding(!adding)}>{adding?"Close setup":<><Plus size={15}/>New bot</>}</Button>
            </div>
        </Header>
        {action.problem&&<DataState state="error">{action.problem}</DataState>}
        {adding&&<Configure board={board} submit={submit} busy={busy}/>}
        <div className="futures-section-title"><h2>Wallet comparison · USD</h2>
            <span>{board.items.filter(b=>b.state==="running").length} running / {board.items.length} configured</span></div>
        {!board.items.length&&<DataState state="empty">Create a bot to compare isolated PAPER wallets.</DataState>}
        <div className="bot-grid">{board.items.map(b=>{
            const instrument=board.instruments.find(i=>i.id===b.instrument);
            const m=b.metrics,expanded=b.id===open;
            const control=(name:"start"|"pause"|"resume"|"stop")=><Button disabled={busy} primary={name==="start"||name==="resume"}
                onClick={()=>submit({action:name,id:b.id,revision:b.revision})}>{name[0].toUpperCase()+name.slice(1)}</Button>;
            return <article className={"futures-panel bot-card"+(expanded?" expanded":"")} key={b.id} aria-label={family(board,b.variant)}>
                <div className="futures-section-title"><div>
                    <h3>{family(board,b.variant)} <small>· {b.frame}</small></h3>
                    <small>{instrument?.label} · {b.scenario} · {b.id.slice(0,6)}</small>
                </div><span className="bot-state" data-state={b.state}><Activity size={13}/>{b.state}</span></div>
                <div className="bot-line"><div><small>Equity · {instrument?.source}</small>
                    <strong>{value(b.equity)}</strong>
                    <span className={tint(m.netPnlUSD)}>Net {value(m.netPnlUSD)}</span></div><Curve bot={b}/></div>
                <dl className="bot-numbers">{[
                    ["Realized",value(b.realized)],["Unrealized",value(b.unrealized)],["Exposure",value(b.exposure)],
                    ["Commissions",value(m.feesUSD)],["Funding",value(m.fundingUSD)],["Drawdown",ratio(m.drawdown)],
                    ["Win rate",ratio(m.winRate)],["Profit factor",value(m.profitFactor)],["Fills",b.fillCount]
                ].map(([label,x])=><div key={label}><dt>{label}</dt><dd>{x}</dd></div>)}</dl>
                <small>{sideLabel(b.lots)} · {Math.abs(b.lots)} lots · Event {b.cursor} · Worker {b.health} · Feed {b.feed}</small>
                {b.lots!==0&&(b.feed!=="fresh"||!b.stop||!["leased","recent"].includes(b.health))&&
                    <p className="loss">Protection degraded. Check the worker, feed and stop.</p>}
                <div className="futures-actions">
                    {control(b.state==="running"?"pause":b.state==="paused"?"resume":"start")}
                    {b.state!=="stopped"&&control("stop")}
                    <button className="terminal-button bot-more" aria-expanded={expanded} onClick={()=>setOpen(expanded?"":b.id)}>
                        Details {expanded?<ChevronUp size={14}/>:<ChevronDown size={14}/>}</button>
                </div>
                {expanded&&<Details bot={b}/>}
            </article>;
        })}</div>
        <p className="futures-caption">Equity by event · last 120 observations, independent scales. A dash means unavailable.
            Win rate and profit factor use closed reductions after fees. Net includes funding. Pause and stop block entries.
            A separate worker supervises open positions while observations are available.</p>
        <section className="futures-panel bot-blocks"><h2>Unavailable modes</h2>
            {board.blocked.map(x=><p key={x.mode}><b>{x.mode}</b> {x.reason}</p>)}
        </section>
    </>;
}

export default function Bots(){
    const query=useFuturesQuery("PAPER","bots",api=>api.botBoard());
    const {refetch}=query;
    useEffect(()=>{
        const id=setInterval(()=>{if(!document.hidden)void refetch({cancelRefetch:false});},2000);
        return ()=>clearInterval(id);
    },[refetch]);
    return <div className="futures-terminal futures-stack bots">
        <FuturesData query={query}>{data=><Dashboard board={data} refresh={()=>void refetch()}/>}</FuturesData>
    </div>;
}
