import {selectedBoard,type Choice} from "./workspace-selection";
import {Activity as Ledger,paperEvents,Drawer} from "./activity";
import {Strategies} from "./insights";
import type {Destination} from "./standard-routes";
import {BotSetup,Wizard,Step,Confirm,Counters,BotSummary,useDesk} from "./desk";
import {Link,useSearchParams} from "wouter";
import {DemoRequestError} from "./workspace";
import {brokerInstruments,instrumentSelection,validBotSelection,contractState} from "./bot-selection";
import {needsBoardRead,paperDisplay} from "./delivery";
import {useSessionFoundation} from "./provider";
import {useEffect,useState,useSyncExternalStore} from "react";
import {Dialog,DialogContent,DialogTitle,DialogDescription,DialogTrigger} from "@/components/ui/dialog";
import {workspaceAccess} from "./runtime-profile";
import {Pause,Play,RefreshCw,Square,Wallet,Plug,ChevronRight,Workflow} from "lucide-react";
import {formatDecimal,formatPaperPnl} from "@/components/terminal/financial";
import {DataState} from "@/components/terminal/states";
import {Button,FuturesData,Header,Metrics,Table,percent,sideLabel,useFuturesAction,useFuturesQuery,type Models} from "./futures/shared";
import "./futures/terminal.css";
import "./bots.css";

type Board=Models["BrokerBotBoard"];
type Bot=Models["BrokerBotReport"];
type Command=Models["BrokerBotCommand"];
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

function Details({bot:b,source}:{bot:Bot;source?:string}){
    const m=b.metrics;
    return <div className="bot-details">
        <p>{b.variant} · {b.frame} · {b.scenario} · {sideLabel(b.lots)} · {Math.abs(b.lots)} lots · Event {b.cursor}</p>
        <div className="bot-line"><div><small>Equity · {source}</small>
            <strong>{value(b.equity)}</strong>
            <span className={tint(m.netPnlUSD)}>Net {formatPaperPnl(m.netPnlUSD,b.valuation)}</span></div><Curve bot={b}/></div>
        <dl className="bot-numbers">{[
            ["Realized",formatPaperPnl(b.realized)],["Unrealized",formatPaperPnl(b.unrealized,b.valuation)],[b.contract.kind==="future"?"Stress exposure":"Gross exposure",value(b.exposure)],
            ["Commissions",value(m.feesUSD)],["Funding",value(m.fundingUSD)],["Drawdown",ratio(m.drawdown)],
            ["Win rate",ratio(m.winRate)],["Profit factor",value(m.profitFactor)],["Fills",b.fillCount]
        ].map(([label,x])=><div key={label}><dt>{label}</dt><dd>{x}</dd></div>)}</dl>
        <p>{contractState(b.contract)} · Current contract {b.contract.revision}</p>
        {b.contract.kind==="future"&&<p>Expiry simulation cut {b.contract.expiry??"Unavailable"} · Settlement model {b.contract.settlement??"Unavailable"} · Successor {b.contract.successor??"None"}</p>}
        <Metrics items={[
            {label:"Worker",value:b.health},{label:"Feed",value:b.feed},{label:"Valuation",value:b.valuation},
            {label:"Collateral",value:value(b.margin)},{label:"Maintenance",value:value(b.maintenance)},
            {label:"Stress headroom",value:value(b.headroom)},{label:"Liquidation",value:b.liquidation},
            {label:"Stop price",value:value(b.stop)},{label:"Funding",value:b.fundingState}
        ]}/>
        <p>Broker: {b.brokerSelection.provider} · Virtual PAPER account: {b.brokerSelection.accountId}</p>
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

function Configure({board:all,busy,submit,fixed}:{fixed?:boolean;board:Board;busy:boolean;submit:(c:Command)=>void}){
    const [params]=useSearchParams();
    const [step,move]=useState(0);
    const [provider,setProvider]=useState(fixed?all.brokers[0].provider:"");
    const [accountId,setAccountId]=useState(fixed?all.brokers[0].accounts[0].id:"");
    const broker=all.brokers.find(b=>b.provider===provider);
    const account=broker?.accounts.find(a=>a.id===accountId);
    const board={...all,instruments:brokerInstruments(all,provider,accountId)};
    const reset=()=>{setMarket("");setSelection(instrumentSelection({...all,instruments:[]},""));};
    const [market,setMarket]=useState("");
    const [selection,setSelection]=useState(()=>instrumentSelection(board,board.instruments[0]?.id??""));
    const spec=board.instruments.find(i=>i.id===selection.instrument);
    const valid=validBotSelection(board,selection)&&(!market||spec?.market===market);
    const update=(key:"variant"|"frame"|"scenario"|"capital",value:string)=>setSelection({...selection,[key]:value});
    return <form className="futures-panel bot-config" onSubmit={e=>{
        e.preventDefault();if(step===5&&valid&&!busy)submit({action:"create",...selection,brokerSelection:{provider,environment:"PAPER",accountId}});
    }}>
        <Wizard step={step} move={move} allowed={[!!account,!!spec,!!spec&&spec.eligibleStrategies.includes(selection.variant)&&spec.frames.includes(selection.frame)&&spec.scenarios.includes(selection.scenario),valid,valid]}>
        <Step n={1} title="Broker · PAPER">{fixed?<p>{broker?.label} · {account?.label} · <Link href="/integrations">Change in Integrations</Link></p>:<><label>Synthetic broker<select value={broker?.provider??""} onChange={e=>{setProvider(e.target.value);setAccountId("");reset();}}>
            <option value="">Select synthetic broker</option>{all.brokers.map(b=><option key={b.provider} value={b.provider}>{b.label} · synthetic PAPER</option>)}
        </select></label>
        <label>Virtual PAPER account<select value={account?.id??""} onChange={e=>{setAccountId(e.target.value);reset();}}>
            <option value="">Select authorized virtual account</option>{broker?.accounts.map(a=><option key={a.id} value={a.id}>{a.label} · {a.id}</option>)}
        </select></label></>}
        </Step><Step n={2} title="Market & instrument"><label>Market<select value={market} onChange={e=>{setMarket(e.target.value);setSelection(instrumentSelection(board,""));}}>
            <option value="">All markets</option>{Array.from(new Set(board.instruments.map(i=>i.market))).map(m=><option key={m}>{m}</option>)}
        </select></label>
        <label>Instrument<select value={spec?.id??""} onChange={e=>{
            const next=instrumentSelection(board,e.target.value);
            const preset=params.get("strategy");
            if(preset)next.variant=board.instruments.find(i=>i.id===next.instrument)?.eligibleStrategies.includes(preset)?preset:"";
            setSelection(next);
        }}>
            <option value="">Select instrument</option>{board.instruments.filter(i=>!market||i.market===market).map(i=><option key={i.id} value={i.id}>{i.label} · {i.kind}</option>)}
        </select></label>
        </Step><Step n={3} title="Strategy"><label>Strategy family<select value={spec?.eligibleStrategies.includes(selection.variant)?selection.variant:""} onChange={e=>update("variant",e.target.value)}>
            <option value="">Select compatible strategy</option>{board.strategies.filter(s=>spec?.eligibleStrategies.includes(s.id)).map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
        </select></label>
        <label>Timeframe<select value={spec?.frames.includes(selection.frame)?selection.frame:""} onChange={e=>update("frame",e.target.value)}>
            <option value="">Select timeframe</option>{spec?.frames.map(x=><option key={x}>{x}</option>)}
        </select></label>
        <label>Scenario<select value={spec?.scenarios.includes(selection.scenario)?selection.scenario:""} onChange={e=>update("scenario",e.target.value)}>
            <option value="">Select scenario</option>{spec?.scenarios.map(x=><option key={x}>{x}</option>)}
        </select></label>
        </Step><Step n={4} title="Wallet"><label>Virtual capital · {spec?.capital.currency??"Unavailable"}<input inputMode="decimal" value={selection.capital} required maxLength={24}
            onChange={e=>update("capital",e.target.value)}/></label>
        <small>{spec?spec.capital.min+"–"+spec.capital.max+" "+spec.capital.currency:"Select instrument for limits"}</small></Step>
        <Step n={5} title="Risk controls">Isolated virtual wallet. Risk limits and sizing are managed by the simulation. No editable overrides.</Step>
        <Step n={6} title="Review & confirm"><strong>{broker?.label} · {account?.label}</strong>
        <p>{spec?.label} · {selection.variant} · {selection.frame} · {selection.scenario}</p>
        <p>{selection.capital} {spec?.capital.currency} · PAPER</p>
        <button type="submit" className="terminal-button futures-primary" disabled={busy||!valid}>Create stopped bot</button></Step>
        </Wizard>
        {!board.instruments.length&&<DataState state="empty">{account?"No eligible instruments advertised.":"Choose a broker and virtual account to discover instruments."}</DataState>}
        {!valid&&<p role="status">Select currently supported parameters within the advertised capital limits.</p>}
        <small>{spec?.source??"Unavailable"} · {spec?spec.capital.min+"–"+spec.capital.max+" "+spec.capital.currency:"Capital unavailable"} · Isolated wallet. Starting requires a separate action.</small>
    </form>;
}

function Dashboard({board,fixed,refresh,stale,eligibilityStale,title="Paper bots",manage=true}:{fixed?:boolean;board:Board;refresh:()=>void;stale:boolean;eligibilityStale:boolean;title?:string;manage?:boolean}){
    const action=useFuturesAction();
    const [params]=useSearchParams();
    const [adding,setAdding]=useState(manage&&(params.has("strategy")||params.has("create")));
    const [opener,setOpener]=useState<HTMLButtonElement>();
    const [open,setOpen]=useState("");
    const busy=Boolean(action.busy)||eligibilityStale;
    const submit=(command:Command)=>action.run(command.action,async(api,signal,key)=>{
        await api.botCommand(command,key(JSON.stringify(command)));
        signal.throwIfAborted();
        if(command.action==="create")setAdding(false);
    });
    const rows=board.items.map(b=>({id:b.id,broker:board.brokers.find(x=>x.provider===b.brokerSelection.provider)?.label??b.brokerSelection.provider,
        instrument:board.instruments.find(x=>x.id===b.instrument)?.label??b.instrument,strategy:family(board,b.variant),frame:b.frame,
        state:b.contract.expiryState==="reconciliation_required"?"Reconciliation Required":b.state}));
    const desk=useDesk(rows);
    const visible=desk.select(board.items);
    return <>
        <Header title={title} description="Scoped PAPER wallets · Simulated executions only. No live market performance.">
            <div className="futures-actions">
                <button className="terminal-button" aria-label="Refresh bots" onClick={refresh}><RefreshCw size={15}/></button>
                {!manage&&title==="Command Center"&&<Link href="/Automation-page" className="terminal-button futures-primary">Automation Studio</Link>}
                {manage&&<BotSetup open={adding} onOpenChange={setAdding}>
                    <Configure fixed={fixed} board={board} submit={submit} busy={busy}/>
                    {action.problem&&<DataState state="error">{action.problem}</DataState>}
                </BotSetup>}
            </div>
        </Header>
        <div role="status" className="desk-strip"><strong>PAPER</strong>
            <span>{Array.from(new Set(rows.map(r=>r.broker))).join(" · ")||"No broker selected"}</span>
            <span>{stale?"Stale snapshot":"Synthetic wallets"}</span>
            <span>Worker · {Array.from(new Set(board.items.map(b=>b.health))).join(" / ")||"Unavailable"}</span>
            <span>Feed · {Array.from(new Set(board.items.map(b=>b.feed))).join(" / ")||"Unavailable"}</span></div>
        <Counters rows={rows} issues={desk.issues}/>
        {eligibilityStale&&<p role="status">Refresh broker eligibility before sending commands.</p>}
        {!adding&&action.problem&&<DataState state="error">{action.problem}</DataState>}
        {board.items.length>0&&desk.filter}
        {!manage&&!desk.compact&&visible.length>0&&<div className="b16-summary" aria-label="Wallet overview">
            {visible.map(b=><div key={b.id} className="terminal-panel">
                <small>{family(board,b.variant)} · {b.id.slice(0,6)} · PAPER</small>
                <h2>{title==="Risk Guardian"?"Drawdown "+ratio(b.metrics.drawdown):title==="Profit Manager"?"Realized USD "+formatPaperPnl(b.realized):"Equity USD "+value(b.equity)}</h2>
                <Curve bot={b}/>
                <small>Equity by event · {b.feed} feed · Stop {value(b.stop)}</small>
            </div>)}
        </div>}
        <div className="futures-section-title"><h2>Wallet comparison · USD</h2>
            <span>{board.items.filter(b=>b.state==="running").length} running / {board.items.length} configured</span></div>
        {!board.items.length&&<DataState state="empty">Create a bot to compare isolated PAPER wallets.</DataState>}
        <div className={"studio-cards"+(desk.compact?" studio-list":"")}>{visible.map(b=>{
            const instrument=board.instruments.find(i=>i.id===b.instrument);
            const expanded=b.id===open;
            const reconcile=b.contract.expiryState==="reconciliation_required";
            const control=(name:"start"|"pause"|"resume"|"stop")=>name==="stop"?<Confirm name="Stop" icon={<Square size={12} aria-hidden="true"/>} disabled={busy||!instrument?.lifecycle.includes("stop")} description={"Stop new entries on "+b.instrument+"? Any remaining position still needs supervision."} run={()=>submit({action:name,id:b.id,revision:b.revision})}/>:<Button disabled={busy||!instrument?.lifecycle.includes(name)||(["start","resume"].includes(name)&&["awaiting_successor","terminal_flat","reconciliation_required"].includes(b.contract.expiryState??""))} primary={name==="start"||name==="resume"}
                onClick={()=>submit({action:name,id:b.id,revision:b.revision})}>{name==="pause"?<Pause size={13} aria-hidden="true"/>:<Play size={13} aria-hidden="true"/>}{name[0].toUpperCase()+name.slice(1)}</Button>;
            return <article className="futures-panel bot-card" key={b.id} aria-label={family(board,b.variant)}>
                <BotSummary id={b.id} instrument={instrument?.label??b.instrument} description={family(board,b.variant)+" · "+b.frame}
                    state={reconcile?"reconciliation_pending":b.state}
                    label={reconcile?"Reconciliation Required":b.state}
                    inventory={b.lots} fills={b.fillCount} realized={formatPaperPnl(b.realized)} unrealized={formatPaperPnl(b.unrealized,b.valuation)}
                    note={`USD · ${b.health} · ${stale?"Stale snapshot":b.feed}`}/>
                {b.lots!==0&&(b.feed!=="fresh"||!b.stop||!["leased","recent"].includes(b.health))&&
                    <p className="loss">Protection degraded. Check the worker, feed and stop.</p>}
                <div className="futures-actions">
                    {manage&&(!instrument||!instrument.lifecycle.length)&&<small>Refresh instrument eligibility to manage this bot.</small>}
                    {manage&&control(b.state==="running"?"pause":b.state==="paused"?"resume":"start")}
                    {manage&&b.state!=="stopped"&&control("stop")}
                    <button className="terminal-button bot-more" aria-expanded={expanded} onClick={e=>{setOpener(e.currentTarget);setOpen(expanded?"":b.id);}}>
                        View details</button>
                </div>
                {expanded&&<Drawer opener={opener} title={b.instrument+" · PAPER"} close={()=>setOpen("")}><Details bot={b} source={instrument?.source}/></Drawer>}
            </article>;
        })}</div>
        <p className="futures-caption">Synthetic PAPER · Eight wallets per anchor. Only qualified successors advertised by the server are supported. Synthetic sessions and settlement terms apply.</p>
        <p className="futures-caption">Equity by event · last 120 observations, independent scales. A dash means unavailable.
            Win rate and profit factor use closed reductions after fees. Net includes funding. Pause and stop block entries.
            A separate worker supervises open positions while observations are available.</p>
        <details className="futures-panel bot-blocks"><summary>Unavailable modes and qualification requirements</summary>
            {board.blocked.map(x=><p key={x.mode}><b>{x.mode}</b> {x.reason}</p>)}
        </details>
    </>;
}

function PortfolioSetup(){
    const {workspace}=useSessionFoundation();
    const permissions=workspace.snapshot().session?.permissions??[];
    const eligible=workspaceAccess(permissions).bots&&permissions.includes("account.read");
    return <Dialog defaultOpen>
        <div className="ws-panel">
            <p>Your portfolio will show the isolated virtual wallets of your configured simulated bots.</p>
            <DialogTrigger className="terminal-button">Set up portfolio</DialogTrigger>
        </div>
        <DialogContent className="astra-guide">
            <DialogTitle>Set up your portfolio</DialogTitle>
            <DialogDescription>{eligible
                ?"No simulated bots are configured in this PAPER account yet. Configure your first stopped bot or choose another setup option."
                :"Ask your workspace administrator for setup access or review your permissions."}</DialogDescription>
            {eligible?<div className="portfolio-setup-options">
                <Link href="/Automation-page?create=1">
                    <Workflow aria-hidden/><span><strong>Create simulated bot</strong>
                    <small>Open the setup form for your selected virtual account. Nothing is created until you confirm. Starting is separate.</small></span><ChevronRight aria-hidden/>
                </Link>
                <Link href="/integrations?setup=paper">
                    <Wallet aria-hidden/><span><strong>Configure Paper Mode</strong>
                    <small>Choose an authorized virtual account. No exchange broker account needed.</small></span><ChevronRight aria-hidden/>
                </Link>
                <Link href="/integrations?setup=delta-testnet">
                    <Plug aria-hidden/><span><strong>Set up a broker</strong>
                    <small>Connect a Delta Exchange India TESTNET demo account.</small></span><ChevronRight aria-hidden/>
                </Link>
            </div>:<Link className="underline" href="/settings">Review workspace access</Link>}
        </DialogContent>
    </Dialog>;
}

function PaperWorkspace({board,route,title}:{board:Board;route:Destination;title:string}){
    const [search,find]=useState(""),[market,choose]=useState("");
    const items=board.items;
    const ledger=paperEvents(items);
    const catalogue=board.instruments.filter(i=>(!market||i.market===market)&&(i.label+" "+i.id).toLowerCase().includes(search.toLowerCase()));
    const wallets=<div className="ws-grid">{items.map(b=><section key={b.id} className="ws-panel">
        <h2>{b.instrument} · {family(board,b.variant)}</h2><small>{b.brokerSelection.provider} · {b.id.slice(-8)}</small>
        <strong>Equity USD · {value(b.equity)}</strong><Curve bot={b}/><p>{b.lots} lots · {b.valuation} · Worker {b.health}</p>
        {route==="/portfolio"&&<p>Collateral {value(b.margin)} · {b.contract.kind==="future"?"Stress":"Gross"} exposure {value(b.exposure)}</p>}
    </section>)}</div>;
    return <div className="ws-route futures-stack">
        <Header title={title} description="Synthetic PAPER · Isolated virtual wallets">
            <Link className="terminal-button" href="/Automation-page">Automation Studio</Link>
        </Header>
        {!items.length&&route!=="/markets"&&route!=="/strategies"&&(route==="/portfolio"?<PortfolioSetup/>:<DataState state="empty">No PAPER wallets configured.</DataState>)}
        {route==="/"&&<><Metrics items={[{label:"Wallets",value:String(items.length)},{label:"Running",value:String(items.filter(b=>b.state==="running").length)},{label:"Reconciliation required",value:String(items.filter(b=>b.contract.expiryState==="reconciliation_required").length)}]}/>
            {wallets}<Ledger items={ledger} recent/></>}
        {route==="/portfolio"&&wallets}
        {route==="/risk"&&<section className="ws-panel"><h2>Wallet risk & protection</h2>
            <Table label="PAPER risk" labels={["Wallet","Maintenance","Headroom","Liquidation","Stop","Feed","Settlement"]}>
                {items.map(b=><tr key={b.id}><td>{b.instrument} · {b.id.slice(-8)}</td><td>{value(b.maintenance)}</td><td>{value(b.headroom)}</td><td>{b.liquidation}</td><td>{value(b.stop)}</td><td>{b.feed}</td><td>{contractState(b.contract)}</td></tr>)}
            </Table></section>}
        {route==="/profit"&&<><section className="ws-panel"><h2>Wallet performance · USD</h2>
            <Table label="PAPER performance" labels={["Wallet","Realized","Unrealized","Net","Fees","Funding","Drawdown","Win rate"]}>
                {items.map(b=><tr key={b.id}><td>{b.instrument} · {b.id.slice(-8)}</td><td>{formatPaperPnl(b.realized)}</td><td>{formatPaperPnl(b.unrealized,b.valuation)}</td><td>{formatPaperPnl(b.metrics.netPnlUSD,b.valuation)}</td><td>{value(b.metrics.feesUSD)}</td><td>{value(b.metrics.fundingUSD)}</td><td>{ratio(b.metrics.drawdown)}</td><td>{ratio(b.metrics.winRate)}</td></tr>)}
            </Table></section><Ledger fees items={ledger.filter(i=>i.category==="Fill")}/></>}
        {route==="/flight-recorder"&&<Ledger items={ledger}/>}
        {route==="/strategies"&&<Strategies ready mode="paper" paper={id=>{
            const wallets=items.filter(b=>b.variant===id);
            return wallets.length?wallets.map(b=><p key={b.id}>{b.instrument} · #{b.id.slice(-6)}<br/>
                Realized {formatPaperPnl(b.realized)} · Unrealized {formatPaperPnl(b.unrealized,b.valuation)} · Net {formatPaperPnl(b.metrics.netPnlUSD,b.valuation)}</p>):<small>No PAPER wallets for this strategy.</small>;
        }} items={board.strategies.map(s=>{
            const eligible=board.instruments.filter(i=>i.eligibleStrategies.includes(s.id)&&board.brokers.some(b=>b.accounts.some(a=>brokerInstruments(board,b.provider,a.id).includes(i))));
            return {...s,instruments:eligible.map(i=>i.label+" · "+i.frames.join("/")),frames:Array.from(new Set(eligible.flatMap(i=>i.frames)))};
        })}/>}
        {route==="/markets"&&<><div className="ws-fields">
            <label>Market category<select value={market} onChange={e=>choose(e.target.value)}><option value="">All categories</option>
                {Array.from(new Set(board.instruments.map(i=>i.market))).map(m=><option key={m}>{m}</option>)}</select></label>
            <label>Instrument search<input value={search} onChange={e=>find(e.target.value)}/></label></div>
            <div className="ws-grid">{catalogue.map(i=><section className="ws-panel" key={i.id}>
                <h2>{i.label}</h2><p>{i.market} · {i.kind} · {i.source}</p><p>{i.frames.join(" / ")} · {i.scenarios.join(" / ")}</p>
                <p>Virtual capital {i.capital.min}–{i.capital.max} {i.capital.currency}</p>
                <p>{board.strategies.filter(s=>i.eligibleStrategies.includes(s.id)).map(s=>s.label).join(" · ")||"No eligible strategies"}</p>
            </section>)}</div>{!catalogue.length&&<p>No matching PAPER instruments.</p>}</>}
    </div>;
}

export default function Bots({choice,route="/Automation-page",title,manage=true}:{choice?:Choice;route?:Destination;title?:string;manage?:boolean}){
    const query=useFuturesQuery("PAPER","bots",api=>api.botBoard());
    const {refetch}=query;
    const {workspace,stream:{delivery}}=useSessionFoundation();
    const {paper}=useSyncExternalStore(delivery.listen,delivery.snapshot);
    useEffect(()=>{
        const session=workspace.snapshot().session;
        if(!["audit.read","bot.manage","stream.read"].every(p=>session?.permissions.includes(p)))return;
        delivery.requestPaper(true);
        return ()=>delivery.requestPaper(false);
    },[workspace,delivery]);
    const [now,setNow]=useState(()=>Date.now());
    useEffect(()=>{
        function refreshVisible(){
            if(document.hidden)return;
            setNow(Date.now());
            if(needsBoardRead(delivery.snapshot().paper,query.dataUpdatedAt,Date.now()))
                void refetch({cancelRefetch:false});
        }
        const id=setInterval(refreshVisible,4000);
        document.addEventListener("visibilitychange",refreshVisible);
        return ()=>{clearInterval(id);document.removeEventListener("visibilitychange",refreshVisible);};
    },[refetch,delivery,query.dataUpdatedAt]);
    const {replacement,stale,eligibilityStale,expiresAt}=paperDisplay(paper,query.dataUpdatedAt,Math.max(now,Date.now()));
    useEffect(()=>{
        if(expiresAt===undefined)return;
        const timer=setTimeout(()=>setNow(Date.now()),Math.max(0,expiresAt-Date.now())+1);
        return ()=>clearTimeout(timer);
    },[expiresAt]);
    if(query.isError&&query.error instanceof DemoRequestError&&[401,403].includes(query.error.status))return <DataState state="unavailable">PAPER bot access is unauthorized. Refresh your session or account grants.</DataState>;
    return <div className="futures-terminal futures-stack bots">
        <small>PAPER · {replacement?"WebSocket":"REST"}</small>
        <FuturesData query={query}>{base=>{
            const source:Board=replacement?{...base,items:replacement.items}:base;
            const data=choice?selectedBoard(source,choice):source;
            if(!data)return <DataState state="unavailable">No authorized virtual broker account. <Link href="/integrations">Review Integrations</Link></DataState>;
            return route!=="/Automation-page"?stale?<DataState state="stale" retry={()=>void refetch()}>Refresh stale PAPER data.</DataState>:<PaperWorkspace board={data} title={title??"Synthetic PAPER"} route={route}/>:<Dashboard fixed={!!choice} title={title} manage={manage} board={data} stale={stale} eligibilityStale={eligibilityStale} refresh={()=>void refetch()}/>;}}</FuturesData>
    </div>;
}
