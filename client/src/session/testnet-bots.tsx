import {useTestnetBroker,verificationTime,TestnetHeader,BrokerVerification,useTestnetSync} from "./testnet-sync";
import {BotSetup,Wizard,Problem,Step,Confirm,Counters,BotSummary,useDesk} from "./desk";
import {CandleStrategyNote,Insights} from "./insights";
import {Drawer} from "./activity";
import {FlightRecorder} from "./flight-recorder";
import type {Destination} from "./standard-routes";
import {ArchiveCard,LifecycleFilters,RetirementActions,RetirementDialog} from "./retirement";
import {exposureBlock,verifiedArchive,type Life,fresh,canActivate,badge,reasonText,LifecycleError,type Filter,type Operation,type CommandProblemTarget,commandProblemTarget,matchesCommandProblem} from "./retirement-state";
import MarketView from "./market-view";
import {ResumeDialog} from "./resume-dialog";
import {pristineStart,resumeCandidate,selectionStillMatches,type ResumeSelection} from "./resume-model";
import {useQuery} from "@tanstack/react-query";
import {useEffect,useState} from "react";
import {Link,useSearchParams} from "wouter";
import {Eye,OctagonAlert,Pause,Play,Square} from "lucide-react";
import {DataState} from "@/components/terminal/states";
import {formatDecimal} from "@/components/terminal/financial";
import {useSessionFoundation} from "./provider";
import {useTestnetPerformance} from "./testnet-performance-query";
import {botPerformanceAt,commandNeedsPerformance} from "./profit-performance-model";
import {BotPerformanceAmount,type ScopedBotPerformance} from "./automation-performance";
import "./automation-performance.css";
import {verifiedSnapshot,refreshDelay,deriveTestnetBotDisplay,isTestnetStopReconciled,testnetCommandIntent} from "./testnet-state";
import {Button,FuturesData,Metrics,Table,useFuturesAction,useFuturesQuery,type Models} from "./futures/shared";
import "./futures/terminal.css";
import "./bots.css";

type Board = Models["TestnetBotBoard"];
type Bot = Models["TestnetBotReport"];
type Command = Models["TestnetBotCommand"];
type BrokerStatus = Models["TestnetBrokerStatus"];

const strategyLabel = (board: Board, id: string) => board.strategies.find((s) => s.id === id)?.label ?? id;

function BotProblem({message}:{message:string}){
    return message.startsWith("Entry rejected by Delta TESTNET (insufficient_margin)") ?
        <p className="ws-problem">{message}</p> : <Problem message={message}/>;
}

function BotDetails({bot, display,current=false,historical=false,performance,missing}: {current?:boolean;historical?:boolean;bot: Bot; display: ReturnType<typeof deriveTestnetBotDisplay>;performance?:ScopedBotPerformance;missing?:string}) {
    return <div className="bot-details space-y-3">
        <Metrics items={[
            {label: "Status", value: historical?"Pre-archive snapshot":display.label},
            {label: "Position size", value: bot.positionSize},
            {label: "Max position", value: bot.maxPositionSize},
            {label: "Max daily loss", value: bot.maxDailyLoss},
            {label: "Stop-loss %", value: bot.stopLossPct + "%"},
            {label: "Take-profit %", value: bot.takeProfitPct + "%"},
            {label: "Leverage", value: bot.leverage + "×"},
            {label: "Realized P&L · net commissions", value: <BotPerformanceAmount value={performance?.realized} currency={performance?.currency} missing={historical?"Historical scope unavailable":missing}/>},
            {label: "Unrealized P&L · remaining lots", value: <BotPerformanceAmount value={performance?.unrealized} currency={performance?.currency} missing={historical?"Historical scope unavailable":missing}/>},
        ]}/>
        {!historical&&<MarketView bot={bot} fixed={bot.symbol}/>}
        <p role="status">{current||historical?display.evidenceNote:`${bot.fills.length} journal fills · Open orders unavailable until verified`}</p>
        {!historical&&<p role="status">{display.positionNote}</p>}
        {bot.lastSignal && <p>Last signal: <strong>{bot.lastSignal.action}</strong> — {bot.lastSignal.reason} ({new Date(bot.lastSignal.at).toLocaleTimeString()})</p>}
        {bot.lastError && <BotProblem message={bot.lastError}/>}

        {(current||historical)&&<><Table label="TESTNET exchange orders" labels={["Exchange Order ID", "Side", "Size", "Remaining", "Limit", "State", "Reduce-only"]}>
            {bot.orders.map((o) => <tr key={o.id}>
                <td><code>{o.id}</code></td><td>{o.side ?? "Unavailable"}</td><td>{formatDecimal(o.size)}</td>
                <td>{formatDecimal(o.remaining)}</td><td>{formatDecimal(o.limitPrice)}</td>
                <td>{o.state}</td><td>{o.reduceOnly ? "Yes" : "No"}</td>
            </tr>)}
        </Table>
        {!bot.orders.length && <p>No open TESTNET orders for {bot.symbol}.</p>}</>}

        <Table label="Journal-attributed TESTNET fills" labels={["Exchange Fill ID", "Side", "Size", "Price", "Fee", "Time"]}>
            {bot.fills.map((f) => <tr key={f.id}>
                <td><code>{f.id}</code></td><td>{f.side ?? "Unavailable"}</td><td>{formatDecimal(f.size)}</td>
                <td>{formatDecimal(f.price)}</td><td>{formatDecimal(f.fee)}</td>
                <td>{f.createdAt ? new Date(f.createdAt).toLocaleTimeString() : "—"}</td>
            </tr>)}
        </Table>
        {!bot.fills.length && <p>No journal-attributed fills for {bot.symbol}.</p>}

        <Table label="Bot activity" labels={["Time", "Event", "Detail"]}>
            {bot.activity.map((a, idx) => <tr key={a.at + ":" + idx}>
                <td>{new Date(a.at).toLocaleTimeString()}</td><td>{a.event}</td><td>{a.detail}</td>
            </tr>)}
        </Table>
    </div>;
}

function CreateTestnetBot({board, busy, submit, eligible}: {board: Board; busy: boolean; submit: (c: Command) => void; eligible: boolean}) {
    const [params]=useSearchParams();
    const [step,move]=useState(0);
    const [instrumentId, setInstrumentId] = useState(board.instruments[0]?.id ?? "");
    const [strategyId, setStrategyId] = useState(params.get("strategy")??board.strategies[0]?.id??"");
    const [frame, setFrame] = useState(board.frames[1] ?? board.frames[0] ?? "5m");
    const [positionSize, setPositionSize] = useState("1");
    const [maxPositionSize, setMaxPositionSize] = useState("1");
    const [maxDailyLoss, setMaxDailyLoss] = useState("100");
    const [stopLossPct, setStopLossPct] = useState("2");
    const [takeProfitPct, setTakeProfitPct] = useState("4");
    const [leverage, setLeverage] = useState("1");
    useEffect(() => {
        if (!board.instruments.some(i => i.id === instrumentId)) setInstrumentId("");
    }, [board.instruments, instrumentId]);

    const integer=(v:string)=>/^[1-9]\d*$/.test(v)&&Number.isSafeInteger(Number(v));
    const positive=(v:string)=>/^(0|[1-9]\d*)(\.\d+)?$/.test(v)&&Number.isFinite(Number(v))&&Number(v)>0;
    const maxLeverage=Math.min(100,Number(board.instruments.find(i=>i.id===instrumentId)?.maxLeverage??100));
    const allowed=[eligible,board.instruments.some(i=>i.id===instrumentId),
        board.strategies.some(s=>s.id===strategyId)&&board.frames.includes(frame),
        integer(positionSize)&&Number(positionSize)<=1000&&integer(maxPositionSize)&&Number(maxPositionSize)<=10000&&Number(maxPositionSize)>=Number(positionSize),
        [maxDailyLoss,stopLossPct,takeProfitPct,leverage].every(positive)&&Number(leverage)>=1&&Number(leverage)<=maxLeverage&&Number(stopLossPct)<=100&&Number(takeProfitPct)<=1000&&Number(maxDailyLoss)<=1000000];
    const configurationValid=allowed.slice(1).every(Boolean);
    const grid=strategyId==="grid.futures@1"&&board.strategies.some(s=>s.id===strategyId);
    const valid=allowed.every(Boolean);

    return <form className="futures-panel bot-config" onSubmit={(e) => {
        e.preventDefault();
        if (step!==5 || !valid || busy) return;
        submit({
            action: "create",
            instrumentId,
            strategyId,
            frame,
            positionSize: positionSize.trim(),
            maxPositionSize: maxPositionSize.trim(),
            maxDailyLoss: maxDailyLoss.trim(),
            stopLossPct: stopLossPct.trim(),
            takeProfitPct: takeProfitPct.trim(),
            leverage: leverage.trim(),
        });
    }}>
        <Wizard step={step} move={move} allowed={allowed}>
        <Step n={1} title="Broker & mode">Delta India · TESTNET. Requires current broker verification and lifecycle permissions.</Step>
        <Step n={2} title="Market & instrument"><label>Delta TESTNET instrument
            <select value={instrumentId} onChange={(e) => setInstrumentId(e.target.value)}>
                <option value="">Select instrument</option>
                {board.instruments.map((i) => <option key={i.id} value={i.id}>{i.symbol} · {i.kind}</option>)}
            </select>
        </label>
        </Step><Step n={3} title="Strategy"><label>Strategy
            <select value={board.strategies.some(s=>s.id===strategyId)?strategyId:""} onChange={(e) => setStrategyId(e.target.value)}>
                <option value="">Choose a verified strategy</option>{board.strategies.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
        </label>
        {board.strategies.some(s=>s.id===strategyId)&&<CandleStrategyNote id={strategyId}/>}
        <label>Timeframe
            <select value={board.frames.includes(frame)?frame:""} onChange={(e) => setFrame(e.target.value)}>
                <option value="">Select a supported timeframe</option>
                {board.frames.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
        </label>
        </Step><Step n={4} title="Sizing"><label>Position size (integer contracts)
            <input inputMode="numeric" required value={positionSize} onChange={(e) => setPositionSize(e.target.value)}/>
        </label>

        <label>Max position limit (contracts)
            <input inputMode="numeric" required value={maxPositionSize} onChange={(e) => setMaxPositionSize(e.target.value)}/>
        </label>
        {grid&&<small>Position size applies per level. Up to three levels can fill within the max position limit. A limit equal to one order allows one level.</small>}
        </Step><Step n={5} title="Risk controls">
        <label>Max daily loss
            <input inputMode="decimal" required value={maxDailyLoss} onChange={(e) => setMaxDailyLoss(e.target.value)}/>
        </label>
        <label>Leverage
            <input inputMode="decimal" required value={leverage} onChange={(e) => setLeverage(e.target.value)}/>
        </label>
        <label>Stop-loss %
            <input inputMode="decimal" required value={stopLossPct} onChange={(e) => setStopLossPct(e.target.value)}/>
        </label>
        <label>Take-profit %
            <input inputMode="decimal" required value={takeProfitPct} onChange={(e) => setTakeProfitPct(e.target.value)}/>
        </label>
        </Step><Step n={6} title="Review & confirm">
        <strong>{board.instruments.find(i=>i.id===instrumentId)?.symbol} · {strategyLabel(board,strategyId)} · {frame}</strong>
        <p>{positionSize} contracts{grid?" per grid level":""} · TESTNET only. Starting requires a separate action.</p>
        <small>Max {maxPositionSize} contracts · Loss limit {maxDailyLoss} · SL {stopLossPct}% · TP {takeProfitPct}% · {leverage}×</small>
        <button type="submit" className="terminal-button futures-primary" disabled={busy || !valid}>Create stopped bot</button>
        {!board.instruments.length && <DataState state="empty">No eligible TESTNET instruments. Refresh the broker snapshot.</DataState>}
        {!configurationValid&&<small>Verify connectivity, whole contract sizes, maximum exposure and positive risk limits.</small>}</Step>
        </Wizard>
        {step>0&&step<5&&!allowed[step]&&<small role="status">{[null,"Select an eligible instrument.","Select a supported strategy and timeframe.","Use 1–1,000 contracts with a cap up to 10,000.",`Use positive limits. Loss ≤ 1,000,000, stop ≤ 100%, target ≤ 1,000%, leverage 1–${maxLeverage}×.`][step]}</small>}
    </form>;
}

function TestnetDashboard({streaming,refreshing,failed,route,board, brokerStatus, displayCurrent, retirementVerified, brokerCurrent, refresh, title, manage, refreshBusy}: {
    streaming:boolean;refreshing:boolean;failed:boolean;
    route:Destination;
    board: Board;
    brokerStatus?: BrokerStatus;
    displayCurrent: boolean;
    retirementVerified: boolean;
    brokerCurrent: boolean;
    refresh: () => void;
    refreshBusy?: boolean;


    title: string;
    manage: boolean;
}) {
    const {workspace} = useSessionFoundation();
    const action = useFuturesAction();
    const [problemTarget,setProblemTarget]=useState<CommandProblemTarget>();
    const [params]=useSearchParams();
    const [adding,setAdding]=useState(manage&&(params.has("strategy")||params.has("create")));
    const execution = useQuery({queryKey:workspace.viewKey("testnet-execution"),queryFn:()=>workspace.executionStatus(),refetchInterval:15000,retry:false});
    const armed = execution.isSuccess ? execution.data.armed : undefined;

    const [opener,setOpener]=useState<HTMLButtonElement>();
    const [open, setOpen] = useState(params.get("bot")??"");
    const busy = Boolean(action.busy);

    const key = workspace.viewKey("futures:PAPER:testnet-bots");
    const submit = (cmd: Command) => {
        if (busy || (cmd.action==="create" && !refreshDelay(brokerStatus,Date.now()))) return;
        const dedupeKey = testnetCommandIntent(cmd);
        action.run(cmd.action, async (api, signal, idempKey) => {
            const reply = await api.testnetBotCommand(cmd, idempKey(dedupeKey));
            signal.throwIfAborted();
            workspace.queries.setQueryData(key, reply.board);
            void workspace.queries.invalidateQueries({queryKey: workspace.viewKey("futures:PAPER:testnet-broker")});
            void workspace.queries.invalidateQueries({queryKey: workspace.viewKey("futures:PAPER:testnet-lifecycle")});
            if (cmd.action === "create") setAdding(false);
        },()=>setProblemTarget(commandProblemTarget(cmd,cmd.action==="create"?board.instruments.find(i=>i.id===cmd.instrumentId)?.symbol:undefined)));
    };

    const [filter,setFilter]=useState<Filter>("active");
    const [dialog,setDialog]=useState<Pick<Life,"id"|"revision"|"generation"|"instrumentId"|"quarantined"|"disposition">&{op:Operation}>();
    const [resume,setResume]=useState<ResumeSelection>();
    const [resumeOpener,setResumeOpener]=useState<HTMLButtonElement>();
    const lifecycle=useFuturesQuery("PAPER","testnet-lifecycle",api=>api.testnetLifecycle("all"),true,{refetchOnMount:"always"});
    const connected=board.brokerState==="connected";
    const rows=lifecycle.isSuccess&&lifecycle.isFetchedAfterMount?lifecycle.data.items:[];
    const archived=rows.filter(r=>r.lifecycle==="archived");
    const active=board.items.filter(b=>!archived.some(r=>r.id===b.id));
    const selected=rows.find(r=>r.id===dialog?.id&&r.generation===dialog.generation&&r.revision===dialog.revision&&
        r.instrumentId===dialog.instrumentId&&r.quarantined===dialog.quarantined&&r.disposition===dialog.disposition&&r.lifecycle!=="archived");
    const historyKey=(id:string,revision:string,generation:string|null)=>workspace.viewKey("retired:"+id+":"+revision+":"+generation);
    const [clock,tick]=useState(Date.now);
    useEffect(()=>{
        const deadline=Math.min(...rows.map(r=>Date.parse(r.verifiedAt??"")+15000).filter(t=>t>clock));
        if(!Number.isFinite(deadline))return;
        const timer=setTimeout(()=>tick(Date.now()),Math.max(0,deadline-Date.now())+1);
        return ()=>clearTimeout(timer);
    },[clock,rows]);
    const current=connected&&brokerCurrent&&verifiedSnapshot(brokerStatus)&&!busy&&!lifecycle.isFetching&&brokerStatus?.lastError===null;
    const eligibleInstruments=board.instruments.filter(i=>brokerStatus?.instruments.some(x=>x.id===i.id&&x.symbol===i.symbol)&&!rows.some(r=>(r.quarantined||r.lifecycle==="quarantined")&&(r.symbol===i.symbol||r.instrumentId===i.id)));
    const entries=active.map(b=>{
        const life=rows.find(r=>r.id===b.id&&r.revision===b.revision&&r.instrumentId===b.instrumentId);
        return {id:b.id,frame:b.frame,broker:"Delta India",instrument:b.symbol,strategy:strategyLabel(board,b.strategyId),
            fault:!!b.lastError,issue:b.state==="emergency_stopped"&&!isTestnetStopReconciled(b),
            state:badge(life,deriveTestnetBotDisplay(b,board.brokerState,{snapshot:brokerStatus,current:displayCurrent}))};
    });
    const desk=useDesk([...(filter==="archived"?[]:entries),...(filter==="active"?[]:archived.map(r=>({
        id:r.id,frame:"",broker:"Delta India",instrument:r.symbol,strategy:"Unavailable",state:"Archived"
    })))]);
    const visible=filter==="archived"?[]:desk.select(active);
    const account=connected&&displayCurrent&&verifiedSnapshot(brokerStatus)&&brokerStatus?.enrolled&&brokerStatus.state==="connected"&&!brokerStatus.lastError?brokerStatus:null;
    const performance=useTestnetPerformance(account,route==="/profit"||(active.length>0&&(route==="/portfolio"||(manage&&filter!=="archived")))||(route==="/"&&commandNeedsPerformance(account)));
    const missingPerformance=!performance.allowed?"Permission required":!account?"Verify broker snapshot":performance.query.isError?
        "Performance read unavailable":"Current scoped evidence required";

    // Retirement revalidates at the server. A background read alone does not
    // revoke fresh lifecycle evidence. Keep execution on the stricter idle gate.
    const retirementCurrent=retirementVerified&&!!account&&!busy&&!refreshBusy&&lifecycle.isSuccess&&
        lifecycle.isFetchedAfterMount&&!lifecycle.isPlaceholderData&&lifecycle.fetchStatus!=="paused";
    const exposure=account?exposureBlock(account):"";
    const allowedResume=(bot:Bot,row:Life|undefined)=>{
        const display=deriveTestnetBotDisplay(bot,board.brokerState,{snapshot:brokerStatus,current:displayCurrent});
        return manage&&!!account&&armed===true&&!busy&&!!row&&fresh(row)&&
            (display.status==="stopped"||display.status==="paused")&&display.hasOpenPosition!==null&&
            !!brokerStatus?.instruments.some(i=>i.id===bot.instrumentId&&i.symbol===bot.symbol)&&
            !brokerStatus?.orders.some(o=>o.productId===bot.instrumentId)&&
            !active.some(b=>b.id!==bot.id&&b.instrumentId===bot.instrumentId&&["running","paused"].includes(b.state))&&
            !rows.some(r=>(r.quarantined||r.lifecycle==="quarantined")&&(r.symbol===bot.symbol||r.instrumentId===bot.instrumentId));
    };
    const resumeBot=active.find(b=>b.id===resume?.id);
    const resumeRow=rows.find(r=>r.id===resume?.id);
    const resumeCurrent=!!resume&&!!resumeBot&&!!resumeCandidate(resumeBot,resumeRow,allowedResume(resumeBot,resumeRow))&&
        selectionStillMatches(resume,resumeBot,resumeRow,true);
    const chooseRetirement=(row:Life,op:Operation)=>{
        const selection={id:row.id,revision:row.revision,generation:row.generation,op,
            instrumentId:row.instrumentId,quarantined:row.quarantined,disposition:row.disposition};
        if(op!=="archive"||!row.quarantined){setDialog(selection);return;}
        if(!retirementCurrent||exposure||!fresh(row))return;
        action.run("verify-archive",async(api,signal)=>{
            const status=await api.testnetRefresh();
            signal.throwIfAborted();
            workspace.queries.setQueryData(workspace.viewKey("futures:PAPER:testnet-broker"),status);
            const checked=await lifecycle.refetch();
            signal.throwIfAborted();
            if(!verifiedSnapshot(status))throw new LifecycleError(reasonText("refresh_required"));
            const block=exposureBlock(status);
            if(block)throw new LifecycleError(block);
            if(!checked.isSuccess)throw new LifecycleError("Refresh lifecycle permissions before archiving.");
            verifiedArchive(row,checked.data.items.find(r=>r.id===row.id));
            setDialog(selection);
        },()=>setProblemTarget(undefined));
    };
    const complete=lifecycle.isSuccess&&lifecycle.isFetchedAfterMount&&active.every(b=>rows.some(r=>fresh(r)&&r.id===b.id&&r.revision===b.revision&&r.instrumentId===b.instrumentId));
    const emergency=active.length>0&&<Confirm name="Emergency stop all" disabled={busy}
        description="Request an emergency stop for all TESTNET bots. Check reconciliation and residual positions before assuming closure." run={()=>submit({action:"emergency_stop"})}/>;
    const portfolio=route==="/portfolio";
    const createProblem=!!action.problem&&problemTarget?.kind==="create"&&adding&&manage&&connected;
    const cardProblem=!!action.problem&&manage&&visible.some(b=>matchesCommandProblem(problemTarget,b));
    const problemPrefix=problemTarget?.kind==="create"?`Create request for ${problemTarget.symbol}: `:
        problemTarget?.kind==="bot"?`${problemTarget.action.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase())} request: `:"";
    return <div className={!manage?"futures-terminal futures-stack ws-route":"futures-terminal bots-shell bots futures-stack "+(desk.compact?"desk-compact":"")}>
        <TestnetHeader title={title} refresh={refresh} busy={refreshBusy} streaming={streaming} notice={
            <span role="status" className="broker-notice">
                <BrokerVerification status={brokerStatus} connected={connected} current={displayCurrent} refreshing={refreshing} failed={failed}/>
                {!portfolio&&lifecycle.isPending&&<span>Checking permissions…</span>}
                {!portfolio&&armed!==true&&<span>{armed===undefined?"API status unavailable":"API disarmed"}</span>}
            </span>
        }>
            {manage && connected && <BotSetup open={adding} onOpenChange={next => {
                if (next && filter==="archived") setFilter("active");
                setAdding(next);
            }}>
                <CreateTestnetBot board={{...board,instruments:eligibleInstruments}} busy={busy} eligible={complete&&brokerCurrent && brokerStatus?.state === "connected" && !brokerStatus.lastError && board.instruments.every(i => brokerStatus.instruments.some(j => j.id === i.id))} submit={submit}/>
                {createProblem&&<DataState state="error">{problemPrefix}{action.problem}</DataState>}
            </BotSetup>}
            {route==="/"&&<Link className="terminal-button futures-primary" href="/Automation-page?create=1">New Bot</Link>}
            {(manage||route==="/"||route==="/risk")&&emergency}
        </TestnetHeader>
        {lifecycle.isError&&<p role="alert">{lifecycle.error instanceof LifecycleError?lifecycle.error.message:"Check the deployed TESTNET lifecycle API and retry."} <Button onClick={()=>void lifecycle.refetch()}>Retry</Button></p>}
        {!createProblem&&!cardProblem&&action.problem&&<DataState state="error">{problemPrefix}{action.problem}</DataState>}
        {!manage?<Insights route={route} board={{...board,items:active}} account={account} rows={rows} entries={entries} complete={complete} eligible={eligibleInstruments} performance={performance}
            emergency={active.filter(b=>rows.some(r=>r.id===b.id&&r.revision===b.revision&&r.instrumentId===b.instrumentId&&!r.quarantined&&!r.disposition&&r.lifecycle!=="quarantined")).map(b=><Confirm key={b.id} name={"Emergency stop "+b.symbol} disabled={busy}
            description={"Request a TESTNET emergency stop for "+b.symbol+" · "+b.id+". Verify residual positions separately."} run={()=>submit({action:"emergency_stop",id:b.id,revision:b.revision})}/>)}/>:<>
        {active.length>0&&filter!=="archived"&&<div className="automation-pnl-status"><div className="automation-pnl-status-copy"><span>Bot journal P&amp;L · Realized net of evidenced commissions; funding and holding costs excluded.</span>
            <span className="automation-pnl-status-message" role="status" aria-busy={performance.query.isFetching}>{performance.status||"See each bot’s qualified evidence."}</span></div>
            <div className="automation-pnl-status-actions">{performance.allowed&&!!account&&<Button onClick={performance.refresh} disabled={!performance.ready||performance.query.isFetching}>Refresh performance</Button>}</div>
        </div>}
        <Counters rows={entries} quarantined={rows.filter(r=>r.lifecycle==="quarantined").length} complete={complete} issues={()=>{setFilter("active");desk.issues();}}/>
        <LifecycleFilters value={filter} change={setFilter}/>
        {dialog&&selected&&manage&&<RetirementDialog exposure={exposure} row={selected} current={retirementCurrent} onArchive={()=>{
            const report=active.find(b=>b.id===selected.id&&b.revision===selected.revision);
            desk.clearFilters();
            setFilter("archived");
            if(report)workspace.queries.setQueryData(historyKey(report.id,report.revision,selected.generation),report);
        }} op={dialog.op} close={()=>setDialog(undefined)}/>}

        {manage&&resume&&<ResumeDialog key={JSON.stringify(resume)} selection={resume} current={resumeCurrent}
            latestObservation={brokerStatus?.lastVerifiedAt} latestRecordedLots={resumeRow?.confirmedLots} opener={resumeOpener} close={()=>setResume(undefined)}
            onBoard={updated=>workspace.queries.setQueryData(key,updated)}/>}
        {desk.filter}
        {lifecycle.isSuccess&&!(filter!=="active"&&archived.length)&&!(filter!=="archived"&&active.length)&&
            <DataState state="empty">No {filter==="all"?"":filter} TESTNET bots.</DataState>}
        <div className={"studio-cards"+(desk.compact?" studio-list":"")}>
        {visible.map((bot) => {
            const row=rows.find(r=>r.id===bot.id&&r.revision===bot.revision&&r.instrumentId===bot.instrumentId);
            const frozen=row?.quarantined||row?.disposition||row?.lifecycle==="quarantined";
            const activate=canActivate(row,bot,!!account)&&brokerStatus?.instruments.some(i=>i.id===bot.instrumentId&&i.symbol===bot.symbol)&&
                !active.some(b=>b.id!==bot.id&&b.instrumentId===bot.instrumentId&&["running","paused"].includes(b.state))&&
                !rows.some(r=>(r.quarantined||r.lifecycle==="quarantined")&&(r.symbol===bot.symbol||r.instrumentId===bot.instrumentId));
            const perf=botPerformanceAt(performance.evidence,bot,rows);
            const expanded = open === bot.id;
            const display = deriveTestnetBotDisplay(bot, board.brokerState, {snapshot:brokerStatus,current:displayCurrent});
            const status = badge(row,display);
            const review=resumeCandidate(bot,row,allowedResume(bot,row));
            const state = status==="Reconciliation Required" ? "reconciliation_pending"
                : status==="Quarantined" ? "quarantined" : status==="Stopped · Reconciled" ? "reconciled" : display.status;
            const signalOnly = status==="Running" && bot.activity.at(-1)?.event==="signal_only";
            const lifecycleFresh=!!row&&fresh(row);
            // Board state can arrive before the lifecycle response; never imply it is reconciled.
            const reportedOnly=!lifecycleFresh&&["Running","Paused","Stopped"].includes(status);
            const statusLabel=(signalOnly?"Running · Signal only":status)+(reportedOnly?" · Unverified":"");
            return <article className="futures-panel bot-card testnet-bot-card" key={bot.id}>
                <BotSummary id={bot.id} instrument={bot.symbol} description={strategyLabel(board,bot.strategyId)+" · "+bot.frame}
                    state={state} label={statusLabel}
                    inventory={row?.confirmedLots??"—"} fills={bot.fills.length}
                    realized={<BotPerformanceAmount value={perf?.realized} currency={perf?.currency} missing={missingPerformance}/>}
                    unrealized={<BotPerformanceAmount value={perf?.unrealized} currency={perf?.currency} missing={missingPerformance}/>}
                    note={!lifecycleFresh?"Lifecycle unverified":account?"Verified "+verificationTime(Date.parse(row.verifiedAt!)):"Snapshot unverified"}/>
                <p className="futures-caption bot-position-note">{display.positionNote}</p>
                <div className="futures-actions bot-toolbar">
                    <div className="bot-commands">
                        {manage && activate && pristineStart(bot) && <Button primary title="Start" disabled={!current || display.status === "reconciliation_pending"} onClick={() => submit({action: "start", id: bot.id, revision: bot.revision})}><Play size={13} aria-hidden="true"/>Start</Button>}
                        {manage && bot.state === "running" && <Button title="Pause" disabled={busy} onClick={() => submit({action: "pause", id: bot.id, revision: bot.revision})}><Pause size={13} aria-hidden="true"/>Pause</Button>}
                        {review&&<button type="button" className="terminal-button futures-primary" aria-label={"Review Resume for "+bot.symbol}
                            title="Review current reconciliation evidence before resuming" disabled={!retirementCurrent}
                            onClick={e=>{setResumeOpener(e.currentTarget);setResume(review);}}><Play size={13} aria-hidden="true"/>Resume</button>}
                        {manage && (bot.state === "running" || bot.state === "paused") && <Confirm name="Stop" icon={<Square size={12} aria-hidden="true"/>} disabled={busy} description={"Stop TESTNET "+bot.symbol+" automation? Check outstanding orders and positions separately."} run={()=>submit({action:"stop",id:bot.id,revision:bot.revision})}/>}
                        {manage && !frozen && <Confirm name="Emergency stop" icon={<OctagonAlert className="bot-emergency" size={14} aria-hidden="true"/>} disabled={busy} description={"Request TESTNET emergency stop for "+bot.symbol+". Closure requires separate verification."} run={()=>submit({action:"emergency_stop",id:bot.id,revision:bot.revision})}/>}
                    </div>
                        <button type="button" className="terminal-button" title="View details" aria-label={"Details for "+bot.symbol} aria-expanded={expanded} onClick={e=>{setOpener(e.currentTarget);setOpen(expanded ? "" : bot.id);}}>
                            <Eye size={16} aria-hidden="true"/>View details
                        </button>
                        {manage&&<RetirementActions exposure={exposure} row={row} current={retirementCurrent} displayCurrent={!!account} refresh={refresh} refreshBusy={refreshBusy||busy}
                            choose={op=>{if(row)chooseRetirement(row,op);}}/>}
                </div>
                {action.problem&&matchesCommandProblem(problemTarget,bot)&&<p role="alert" className="ws-problem">{problemPrefix}{action.problem}</p>}
                {!expanded&&bot.lastError && <BotProblem message={bot.lastError}/>}
                {expanded&&<Drawer opener={opener} title={bot.symbol+" · TESTNET"} close={()=>setOpen("")}>{row&&<p>{reasonText(row.reason)} · Confirmed inventory {row.confirmedLots??"—"} lots · Revision {row.revision}</p>}<BotDetails current={!!account} bot={bot} display={display} performance={perf} missing={missingPerformance}/></Drawer>}
            </article>;
        })}
        {filter!=="active"&&desk.select(archived).map(row=>{
            const report=workspace.queries.getQueryData<Bot>(historyKey(row.id,row.revision,row.generation));
            return <ArchiveCard key={row.id} row={row}>{report&&<details>
                <summary>Last authorized report before archival · session only</summary>
                <BotDetails historical bot={report} display={deriveTestnetBotDisplay(report,"disconnected")}/>
            </details>}</ArchiveCard>;
        })}
        </div>
    </>}
    </div>;
}

export default function TestnetBots({route="/Automation-page",title = "Delta TESTNET Automation", manage = true}: {route?:Destination;title?: string; manage?: boolean}) {
    const query = useFuturesQuery("PAPER", "testnet-bots", (api) => api.testnetBotBoard());
    const {query:brokerQuery,status,displayCurrent,retirementCurrent,actionCurrent}=useTestnetBroker();
    const {workspace} = useSessionFoundation();
    const refreshAction = useFuturesAction();
    const manualBusy = Boolean(refreshAction.busy);
    const refreshBroker = () => {
        if (manualBusy || brokerQuery.isFetching) return;
        refreshAction.run("refresh", async (api, signal) => {
            const status = await api.testnetRefresh();
            signal.throwIfAborted();
            workspace.queries.setQueryData(workspace.viewKey("futures:PAPER:testnet-broker"), status);
            await Promise.all(["testnet-bots","testnet-broker","testnet-lifecycle"].map(name=>workspace.queries.invalidateQueries({queryKey:workspace.viewKey("futures:PAPER:"+name)})));
        });
    };
    const streaming=useTestnetSync(brokerQuery.isSuccess&&!!brokerQuery.data);
    if(route==="/flight-recorder")return <FlightRecorder key={JSON.stringify(workspace.viewKey("flight-recorder"))} query={query} status={status} displayCurrent={displayCurrent}
        streaming={streaming} refreshing={brokerQuery.isFetching||manualBusy} failed={brokerQuery.isError}
        refresh={refreshBroker} refreshProblem={refreshAction.problem}/>;
    if(query.isError)return <DataState state="error" retry={()=>void query.refetch()}>{query.error instanceof LifecycleError?query.error.message:"Unable to read TESTNET bots. Check your session and broker connection, then retry."}</DataState>;
    return <>{refreshAction.problem && <DataState state="error">{refreshAction.problem}</DataState>}<FuturesData query={query}>{(board) => <TestnetDashboard streaming={streaming} refreshing={brokerQuery.isFetching||manualBusy} failed={brokerQuery.isError} route={route} key={JSON.stringify(workspace.viewKey("testnet-dashboard"))} board={board} brokerStatus={status} displayCurrent={displayCurrent} retirementVerified={retirementCurrent} brokerCurrent={actionCurrent && !manualBusy} refresh={refreshBroker} refreshBusy={Boolean(refreshAction.busy)} title={title} manage={manage}/>}</FuturesData></>;
}
