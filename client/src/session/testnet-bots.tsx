import {Wizard,Problem,Step,Confirm,Counters,useDesk} from "./desk";
import {Insights} from "./insights";
import {Drawer} from "./activity";
import type {Destination} from "./standard-routes";
import {ArchiveCard,LifecycleFilters,RetirementActions,RetirementDialog} from "./retirement";
import {fresh,canActivate,badge,reasonText,LifecycleError,type Filter,type Operation} from "./retirement-state";
import MarketView from "./market-view";
import {useQuery} from "@tanstack/react-query";
import {useEffect,useRef,useState} from "react";
import {Link,useSearchParams} from "wouter";
import {Activity,ChevronDown,ChevronUp,OctagonAlert,Plus,RefreshCw} from "lucide-react";
import {DataState} from "@/components/terminal/states";
import {formatDecimal} from "@/components/terminal/financial";
import {useSessionFoundation} from "./provider";
import {verifiedSnapshot,refreshDelay,deriveTestnetBotDisplay,isCurrentTestnetBrokerQuery,isTestnetStopReconciled,testnetBrokerStaleTime,testnetCommandIntent} from "./testnet-state";
import {Button,FuturesData,Header,Metrics,Table,useFuturesAction,useFuturesQuery,type Models} from "./futures/shared";
import "./futures/terminal.css";
import "./bots.css";

type Board = Models["TestnetBotBoard"];
type Bot = Models["TestnetBotReport"];
type Command = Models["TestnetBotCommand"];
type BrokerStatus = Models["TestnetBrokerStatus"];

const strategyLabel = (board: Board, id: string) => board.strategies.find((s) => s.id === id)?.label ?? id;

function BotDetails({bot, display,current=false,historical=false}: {current?:boolean;historical?:boolean;bot: Bot; display: ReturnType<typeof deriveTestnetBotDisplay>}) {
    return <div className="bot-details space-y-3">
        <Metrics items={[
            {label: "Status", value: historical?"Pre-archive snapshot":display.label},
            {label: "Position size", value: bot.positionSize},
            {label: "Max position", value: bot.maxPositionSize},
            {label: "Max daily loss", value: bot.maxDailyLoss},
            {label: "Stop-loss %", value: bot.stopLossPct + "%"},
            {label: "Take-profit %", value: bot.takeProfitPct + "%"},
            {label: "Leverage", value: bot.leverage + "×"},
            {label: "Realized P&L", value: bot.pnl.realized ? formatDecimal(bot.pnl.realized) : "—"},
            {label: "Unrealized P&L", value: bot.pnl.unrealized ? formatDecimal(bot.pnl.unrealized) : "—"},
        ]}/>
        {!historical&&<MarketView bot={bot} fixed={bot.symbol}/>}
        <p role="status">{current||historical?display.evidenceNote:`${bot.fills.length} journal fills · Open orders unavailable until verified`}</p>
        {!historical&&<p role="status">{display.positionNote}</p>}
        {bot.lastSignal && <p>Last signal: <strong>{bot.lastSignal.action}</strong> — {bot.lastSignal.reason} ({new Date(bot.lastSignal.at).toLocaleTimeString()})</p>}
        {bot.lastError && <Problem message={bot.lastError}/>}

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
        <Step n={1} title="Broker & mode">Delta India · TESTNET</Step>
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
        <p>{positionSize} contracts · TESTNET only. Starting requires a separate action.</p>
        <small>Max {maxPositionSize} contracts · Loss limit {maxDailyLoss} · SL {stopLossPct}% · TP {takeProfitPct}% · {leverage}×</small>
        <button type="submit" className="terminal-button futures-primary" disabled={busy || !valid}>Create stopped TESTNET bot</button>
        {!board.instruments.length && <DataState state="empty">No eligible TESTNET instruments. Refresh the broker snapshot.</DataState>}
        {!valid&&<small>Verify connectivity, whole contract sizes, maximum exposure and positive risk limits.</small>}</Step>
        </Wizard>
        {step<5&&!allowed[step]&&<small role="status">{["Refresh the broker and lifecycle permissions.","Select an eligible instrument.","Select a supported strategy and timeframe.","Use 1–1,000 contracts with a cap up to 10,000.",`Use positive limits. Loss ≤ 1,000,000, stop ≤ 100%, target ≤ 1,000%, leverage 1–${maxLeverage}×.`][step]}</small>}
    </form>;
}

function TestnetDashboard({route,board, brokerStatus, brokerCurrent, refresh, title, manage, refreshBusy,formChange}: {
    route:Destination;
    board: Board;
    brokerStatus?: BrokerStatus;
    brokerCurrent: boolean;
    refresh: () => void;
    refreshBusy?: boolean;
    formChange:(open:boolean)=>void;

    title: string;
    manage: boolean;
}) {
    const {workspace} = useSessionFoundation();
    const action = useFuturesAction();
    const [params]=useSearchParams();
    const [adding,setAdding]=useState(manage&&(!board.items.length||params.has("strategy")||params.has("create")));
    const execution = useQuery({queryKey:workspace.viewKey("testnet-execution"),queryFn:()=>workspace.executionStatus(),refetchInterval:15000,retry:false});
    const armed = execution.isSuccess ? execution.data.armed : undefined;
    useEffect(()=>formChange(adding),[adding,formChange]);
    const [opener,setOpener]=useState<HTMLButtonElement>();
    const [managed,selectManaged]=useState("");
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
        });
    };

    const [filter,setFilter]=useState<Filter>("active");
    const [dialog,setDialog]=useState<{id:string;op:Operation;revision:string;generation:string|null}>();
    const lifecycle=useFuturesQuery("PAPER","testnet-lifecycle",api=>api.testnetLifecycle("all"),true,{refetchOnMount:"always"});
    const connected=board.brokerState==="connected";
    const rows=lifecycle.isSuccess&&lifecycle.isFetchedAfterMount?lifecycle.data.items:[];
    const archived=rows.filter(r=>r.lifecycle==="archived");
    const active=board.items.filter(b=>!archived.some(r=>r.id===b.id));
    const selected=rows.find(r=>r.id===dialog?.id&&r.generation===dialog.generation&&r.revision===dialog.revision&&r.lifecycle!=="archived");
    const historyKey=(id:string,revision:string,generation:string|null)=>workspace.viewKey("retired:"+id+":"+revision+":"+generation);
    const current=connected&&brokerCurrent&&!busy&&!lifecycle.isFetching&&brokerStatus?.lastError===null;
    useEffect(()=>{
        if(!board.items.some(b=>b.state==="running"||b.state==="emergency_stopped"&&!isTestnetStopReconciled(b)))return;
        const t=setInterval(()=>{if(!document.hidden)void lifecycle.refetch();},4000);
        return ()=>clearInterval(t);
    },[board.items,lifecycle.refetch]);

    const eligibleInstruments=board.instruments.filter(i=>brokerStatus?.instruments.some(x=>x.id===i.id&&x.symbol===i.symbol)&&!rows.some(r=>(r.quarantined||r.lifecycle==="quarantined")&&(r.symbol===i.symbol||r.instrumentId===i.id)));
    const entries=active.map(b=>{
        const life=rows.find(r=>r.id===b.id&&r.revision===b.revision&&r.instrumentId===b.instrumentId);
        return {id:b.id,frame:b.frame,broker:"Delta India",instrument:b.symbol,strategy:strategyLabel(board,b.strategyId),
            fault:!!b.lastError,issue:b.state==="emergency_stopped"&&!isTestnetStopReconciled(b),
            state:badge(life,deriveTestnetBotDisplay(b,board.brokerState,{snapshot:brokerStatus,current:brokerCurrent}))};
    });
    const desk=useDesk([...(filter==="archived"?[]:entries),...(filter==="active"?[]:archived.map(r=>({
        id:r.id,frame:"",broker:"Delta India",instrument:r.symbol,strategy:"Unavailable",state:"Archived"
    })))]);
    const visible=filter==="archived"?[]:desk.select(active);
    const account=connected&&brokerCurrent&&brokerStatus?.enrolled&&brokerStatus.state==="connected"&&!brokerStatus.lastError?brokerStatus:null;
    const complete=lifecycle.isSuccess&&lifecycle.isFetchedAfterMount&&active.every(b=>rows.some(r=>fresh(r)&&r.id===b.id&&r.revision===b.revision&&r.instrumentId===b.instrumentId));
    const emergency=active.length>0&&<Confirm name="Emergency stop all" disabled={busy}
        description="Request an emergency stop for all TESTNET bots. Check reconciliation and residual positions before assuming closure." run={()=>submit({action:"emergency_stop"})}/>;
    return <div className={!manage?"futures-terminal futures-stack ws-route":"futures-terminal bots-shell bots futures-stack "+(desk.compact?"desk-compact":"")}>
        <Header title={title} description="Delta Exchange India · TESTNET">
            <div className="bots-toolbar flex flex-wrap gap-2">
                <button type="button" className="terminal-button" aria-label="Refresh TESTNET bots" onClick={refresh} disabled={refreshBusy}><RefreshCw size={15}/></button>
                {manage && connected && <button type="button" className="terminal-button futures-primary" onClick={() => {if(filter==="archived"){setFilter("active");setAdding(true);}else setAdding(x=>!x);}}><Plus size={15}/>{adding && filter!=="archived" ? "Close" : "New TESTNET bot"}</button>}
                {route==="/"&&<Link className="terminal-button futures-primary" href="/Automation-page?mode=testnet&create=1">New TESTNET bot</Link>}
                {(manage||route==="/"||route==="/risk")&&emergency}
            </div>
        </Header>

        <div className="desk-strip" role="status"><strong>TESTNET</strong>
            <span>{board.brokerState}</span><span>{account?"Verified "+new Date(account.lastVerifiedAt!).toLocaleTimeString():"Snapshot unverified"}</span>
            <span>{armed===undefined?"API status unavailable":armed?"API armed":"API disarmed"}</span>
            <Link href="/integrations?mode=testnet">Broker settings</Link>
        </div>
        {!connected&&<p role="status">Exchange unavailable. <Link href="/integrations?mode=testnet">Review TESTNET enrollment and connectivity</Link> before starting bots.</p>}
        {lifecycle.isPending&&<p role="status">Checking lifecycle permissions…</p>}
        {lifecycle.isError&&<p role="alert">{lifecycle.error instanceof LifecycleError?lifecycle.error.message:"Check the deployed TESTNET lifecycle API and retry."} <Button onClick={()=>void lifecycle.refetch()}>Retry</Button></p>}
        {action.problem&&<DataState state="error">{action.problem}</DataState>}
        {!manage?<Insights route={route} board={{...board,items:active}} account={account} rows={rows} entries={entries} complete={complete} eligible={eligibleInstruments}
            emergency={active.filter(b=>rows.some(r=>r.id===b.id&&r.revision===b.revision&&r.instrumentId===b.instrumentId&&!r.quarantined&&!r.disposition&&r.lifecycle!=="quarantined")).map(b=><Confirm key={b.id} name={"Emergency stop "+b.symbol} disabled={busy}
            description={"Request a TESTNET emergency stop for "+b.symbol+" · "+b.id+". Verify residual positions separately."} run={()=>submit({action:"emergency_stop",id:b.id,revision:b.revision})}/>)}/>:<>
        <Counters rows={entries} complete={complete} issues={()=>{setFilter("active");desk.issues();}}/>
        <LifecycleFilters value={filter} change={setFilter}/>
        {dialog&&selected&&manage&&<RetirementDialog row={selected} current={current} onArchive={()=>{
            const report=active.find(b=>b.id===selected.id&&b.revision===selected.revision);
            if(report)workspace.queries.setQueryData(historyKey(report.id,report.revision,selected.generation),report);
        }} op={dialog.op} close={()=>setDialog(undefined)}/>}
        {connected&&!brokerCurrent&&!adding&&<p role="status">Refresh TESTNET to verify snapshot freshness and available actions.</p>}
        {filter!=="archived" && manage && connected && adding && !brokerCurrent && <p role="status">{refreshBusy?"Refreshing Delta snapshot…":"Snapshot stale or unavailable. Refresh before creating a bot."}</p>}

        {filter!=="archived" && manage && connected && adding && <CreateTestnetBot board={{...board,instruments:eligibleInstruments}} busy={busy} eligible={complete&&brokerCurrent && brokerStatus?.state === "connected" && !brokerStatus.lastError && board.instruments.every(i => brokerStatus.instruments.some(j => j.id === i.id))} submit={submit}/>}
        {desk.filter}
        {lifecycle.isSuccess&&!(filter!=="active"&&archived.length)&&!(filter!=="archived"&&active.length)&&
            <DataState state="empty">No {filter==="all"?"":filter} TESTNET bots.</DataState>}
        {desk.compact&&visible.length>0&&<Table label="TESTNET bots" labels={["Instrument","Strategy","State","Size / limit","SL / TP","Inventory · lots","Orders","Fills","Realized","Unrealized","Controls"]}>
            {visible.map(b=><tr key={b.id}><td>{b.symbol} · {b.id.slice(0,6)}</td>
                <td>{strategyLabel(board,b.strategyId)} · {b.frame}</td><td>{entries.find(r=>r.id===b.id)?.state}</td>
                <td>{b.positionSize} / {b.maxPositionSize}</td><td>{b.stopLossPct}% / {b.takeProfitPct}%</td>
                <td>{rows.find(r=>r.id===b.id&&r.revision===b.revision&&r.instrumentId===b.instrumentId)?.confirmedLots??"—"}</td>
                <td>{account?b.orders.length:"—"}</td><td>{b.fills.length}</td><td>{formatDecimal(b.pnl.realized)}</td><td>{formatDecimal(b.pnl.unrealized)}</td>
                <td><Button onClick={()=>selectManaged(managed===b.id?"":b.id)}>{managed===b.id?"Close":"Manage"}</Button></td></tr>)}
        </Table>}
        {visible.filter(b=>!desk.compact||b.id===managed).map((bot) => {
            const row=rows.find(r=>r.id===bot.id&&r.revision===bot.revision&&r.instrumentId===bot.instrumentId);
            const frozen=row?.quarantined||row?.disposition||row?.lifecycle==="quarantined";
            const activate=canActivate(row,bot,current)&&brokerStatus?.instruments.some(i=>i.id===bot.instrumentId&&i.symbol===bot.symbol)&&
                !active.some(b=>b.id!==bot.id&&b.instrumentId===bot.instrumentId&&["running","paused"].includes(b.state))&&
                !rows.some(r=>(r.quarantined||r.lifecycle==="quarantined")&&(r.symbol===bot.symbol||r.instrumentId===bot.instrumentId));
            const expanded = open === bot.id;
            const display = deriveTestnetBotDisplay(bot, board.brokerState, {snapshot:brokerStatus,current:brokerCurrent});
            const dataState =
                display.status === "running" ? "running"
                : display.status === "paused" || display.status === "reconciliation_pending" ? "paused"
                : "stopped";
            return <article className="futures-panel bot-card space-y-2" key={bot.id}>
                <div className="bot-head flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <span className="bot-state" data-alert={badge(row,display)==="Reconciliation Required"} data-state={dataState}>{display.status==="running" && bot.activity.at(-1)?.event==="signal_only"?"Running · Signal only":badge(row,display)}</span>
                        {row&&reasonText(row.reason)&&<p className="futures-caption">{reasonText(row.reason)}</p>}
                        <h2>{bot.symbol} · {strategyLabel(board, bot.strategyId)} · {bot.frame}</h2>
                        <p className="futures-caption">#{bot.id.slice(0,6)} · Size {bot.positionSize}/{bot.maxPositionSize} · SL {bot.stopLossPct}% / TP {bot.takeProfitPct}% · {account?display.evidenceNote:`${bot.fills.length} journal fills · Open orders unavailable until verified`}</p>
                        <p className="futures-caption">Confirmed inventory {row?.confirmedLots??"—"} lots · Realized {formatDecimal(bot.pnl.realized)} · Unrealized {formatDecimal(bot.pnl.unrealized)}</p>
                        {(bot.state !== "running" || display.hasOpenPosition !== false) && <p className="futures-caption">{display.positionNote}</p>}
                    </div>
                    <div className="bot-actions flex flex-wrap items-center gap-2">
                        {manage&&row&&<RetirementActions row={row} current={current} choose={op=>setDialog({id:bot.id,revision:row.revision,generation:row.generation,op})}/>}
                        {manage && activate && bot.state === "stopped" && <Button primary disabled={busy || display.status === "reconciliation_pending"} onClick={() => submit({action: "start", id: bot.id, revision: bot.revision})}>Start</Button>}
                        {manage && bot.state === "running" && <Button disabled={busy} onClick={() => submit({action: "pause", id: bot.id, revision: bot.revision})}>Pause</Button>}
                        {manage && activate && bot.state === "paused" && display.status!=="risk_halted" && <Button primary disabled={busy || display.status === "reconciliation_pending"} onClick={() => submit({action: "resume", id: bot.id, revision: bot.revision})}>Resume</Button>}
                        {manage && (bot.state === "running" || bot.state === "paused") && <Confirm name="Stop" disabled={busy} description={"Stop TESTNET "+bot.symbol+" automation? Check outstanding orders and positions separately."} run={()=>submit({action:"stop",id:bot.id,revision:bot.revision})}/>}
                        {manage && !frozen && <Confirm name="Emergency stop" disabled={busy} description={"Request TESTNET emergency stop for "+bot.symbol+". Closure requires separate verification."} run={()=>submit({action:"emergency_stop",id:bot.id,revision:bot.revision})}/>}
                        <button type="button" className="terminal-button" aria-label={"Details for "+bot.symbol} aria-expanded={expanded} onClick={e=>{setOpener(e.currentTarget);setOpen(expanded ? "" : bot.id);}}>
                            Details {expanded ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                        </button>
                    </div>
                </div>
                {!expanded&&bot.lastError && <Problem message={bot.lastError}/>}
                {expanded&&<Drawer opener={opener} title={bot.symbol+" · TESTNET"} close={()=>setOpen("")}><BotDetails current={!!account} bot={bot} display={display}/></Drawer>}
            </article>;
        })}
        {filter!=="active"&&desk.select(archived).map(row=>{
            const report=workspace.queries.getQueryData<Bot>(historyKey(row.id,row.revision,row.generation));
            return <ArchiveCard key={row.id} row={row}>{report&&<details>
                <summary>Last authorized report before archival · session only</summary>
                <BotDetails historical bot={report} display={deriveTestnetBotDisplay(report,"disconnected")}/>
            </details>}</ArchiveCard>;
        })}
    </>}
    </div>;
}

export default function TestnetBots({route="/Automation-page",title = "Delta TESTNET Automation", manage = true}: {route?:Destination;title?: string; manage?: boolean}) {
    const query = useFuturesQuery("PAPER", "testnet-bots", (api) => api.testnetBotBoard());
    const brokerQuery = useFuturesQuery("PAPER", "testnet-broker", (api) => api.testnetBrokerStatus(), true, {
        staleTime: (query) => testnetBrokerStaleTime(query.state.data,query.state.dataUpdatedAt),
        refetchOnMount: "always",
    });
    const brokerCurrent = isCurrentTestnetBrokerQuery(brokerQuery)&&verifiedSnapshot(brokerQuery.data);
    const {workspace} = useSessionFoundation();
    const refreshAction = useFuturesAction();

    const [creating,setCreating]=useState(false);
    const attempts=useRef(0);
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
    useEffect(() => {
        if (!manage || !creating || !brokerQuery.isFetchedAfterMount || !brokerQuery.isSuccess || brokerQuery.isFetching || manualBusy || refreshAction.problem) return;
        const delay = refreshDelay(brokerQuery.data, Date.now());
        if (delay === null) return;
        if (delay>0) attempts.current=0;
        if (attempts.current>=2) return;
        const timer = setTimeout(()=>{attempts.current++;refreshBroker()}, Math.max(1500,delay));
        return () => clearTimeout(timer);
    }, [manage,creating,brokerQuery.dataUpdatedAt,brokerQuery.isFetchedAfterMount,brokerQuery.isFetching,brokerQuery.isSuccess,manualBusy,refreshAction.problem]);
    const {refetch:refreshBoard}=query;
    const {refetch:refreshSnapshot}=brokerQuery;
    const running = query.data?.items.some((b) => b.state === "running" || (b.state === "emergency_stopped" && !isTestnetStopReconciled(b)));

    useEffect(() => {
        if (!running) return;
        const timer = setInterval(() => {
            if (!document.hidden) {
                void refreshBoard({cancelRefetch:false});
                void refreshSnapshot({cancelRefetch:false});
            }
        }, 4000);
        return () => clearInterval(timer);
    }, [running, refreshBoard, refreshSnapshot]);

    if(query.isError)return <DataState state="error" retry={()=>void query.refetch()}>{query.error instanceof LifecycleError?query.error.message:"Unable to read TESTNET bots. Check your session and broker connection, then retry."}</DataState>;
    return <>{refreshAction.problem && <DataState state="error">{refreshAction.problem}</DataState>}{brokerQuery.data?.lastError && <DataState state="error">{brokerQuery.data.lastError}</DataState>}<FuturesData query={query}>{(board) => <TestnetDashboard route={route} key={JSON.stringify(workspace.viewKey("testnet-dashboard"))} board={board} brokerStatus={brokerQuery.data} brokerCurrent={brokerCurrent && !manualBusy && !refreshAction.problem} formChange={setCreating} refresh={()=>{attempts.current=0;refreshBroker()}} refreshBusy={Boolean(refreshAction.busy)} title={title} manage={manage}/>}</FuturesData></>;
}
