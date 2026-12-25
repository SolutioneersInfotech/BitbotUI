import MarketView from "./market-view";
import {useQuery} from "@tanstack/react-query";
import {useEffect,useRef,useState} from "react";
import {Link} from "wouter";
import {Activity,ChevronDown,ChevronUp,OctagonAlert,Plus,RefreshCw} from "lucide-react";
import {DataState} from "@/components/terminal/states";
import {formatDecimal} from "@/components/terminal/financial";
import {useSessionFoundation} from "./provider";
import {refreshDelay,deriveTestnetBotDisplay,isCurrentTestnetBrokerQuery,isTestnetStopReconciled,testnetBrokerStaleTime,testnetCommandIntent} from "./testnet-state";
import {Button,FuturesData,Header,Metrics,Table,useFuturesAction,useFuturesQuery,type Models} from "./futures/shared";
import "./futures/terminal.css";
import "./bots.css";

type Board = Models["TestnetBotBoard"];
type Bot = Models["TestnetBotReport"];
type Command = Models["TestnetBotCommand"];
type BrokerStatus = Models["TestnetBrokerStatus"];

const strategyLabel = (board: Board, id: string) => board.strategies.find((s) => s.id === id)?.label ?? id;

function BotDetails({bot, display}: {bot: Bot; display: ReturnType<typeof deriveTestnetBotDisplay>}) {
    return <div className="bot-details space-y-3">
        <Metrics items={[
            {label: "Status", value: display.label},
            {label: "Position size", value: bot.positionSize},
            {label: "Max position", value: bot.maxPositionSize},
            {label: "Max daily loss", value: bot.maxDailyLoss},
            {label: "Stop-loss %", value: bot.stopLossPct + "%"},
            {label: "Take-profit %", value: bot.takeProfitPct + "%"},
            {label: "Leverage", value: bot.leverage + "×"},
            {label: "Realized P&L", value: bot.pnl.realized ? formatDecimal(bot.pnl.realized) : "—"},
            {label: "Unrealized P&L", value: bot.pnl.unrealized ? formatDecimal(bot.pnl.unrealized) : "—"},
        ]}/>
        <MarketView fixed={bot.symbol}/>
        <p role="status">{display.evidenceNote}</p>
        <p role="status">{display.positionNote}</p>
        {bot.lastSignal && <p>Last signal: <strong>{bot.lastSignal.action}</strong> — {bot.lastSignal.reason} ({new Date(bot.lastSignal.at).toLocaleTimeString()})</p>}
        {bot.lastError && <DataState state="error">{bot.lastError}</DataState>}

        <Table label="TESTNET exchange orders" labels={["Exchange Order ID", "Side", "Size", "Remaining", "Limit", "State", "Reduce-only"]}>
            {bot.orders.map((o) => <tr key={o.id}>
                <td><code>{o.id}</code></td><td>{o.side ?? "Unavailable"}</td><td>{formatDecimal(o.size)}</td>
                <td>{formatDecimal(o.remaining)}</td><td>{formatDecimal(o.limitPrice)}</td>
                <td>{o.state}</td><td>{o.reduceOnly ? "Yes" : "No"}</td>
            </tr>)}
        </Table>
        {!bot.orders.length && <p>No open TESTNET orders for {bot.symbol}.</p>}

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
    const [instrumentId, setInstrumentId] = useState(board.instruments[0]?.id ?? "");
    const [strategyId, setStrategyId] = useState(board.strategies[0]?.id ?? "");
    const [frame, setFrame] = useState(board.frames[1] ?? board.frames[0] ?? "5m");
    const [positionSize, setPositionSize] = useState("1");
    const [maxPositionSize, setMaxPositionSize] = useState("1");
    const [maxDailyLoss, setMaxDailyLoss] = useState("100");
    const [stopLossPct, setStopLossPct] = useState("2");
    const [takeProfitPct, setTakeProfitPct] = useState("4");
    const [leverage, setLeverage] = useState("1");
    useEffect(() => {
        if (!board.instruments.some(i => i.id === instrumentId)) setInstrumentId(board.instruments[0]?.id ?? "");
    }, [board.instruments, instrumentId]);

    const valid = Boolean(eligible && board.instruments.some(i => i.id === instrumentId) && instrumentId && strategyId && frame && Number.isInteger(Number(positionSize)) && Number(positionSize) >= 1 && Number.isInteger(Number(maxPositionSize)) && Number(maxPositionSize) >= Number(positionSize) && Number(maxDailyLoss) > 0 && Number(stopLossPct) > 0 && Number(takeProfitPct) > 0 && Number(leverage) >= 1);

    return <form className="futures-panel bot-config" onSubmit={(e) => {
        e.preventDefault();
        if (!valid || busy) return;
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
        <label>Delta TESTNET instrument
            <select value={instrumentId} onChange={(e) => setInstrumentId(e.target.value)}>
                <option value="">Select instrument</option>
                {board.instruments.map((i) => <option key={i.id} value={i.id}>{i.symbol} · {i.kind}</option>)}
            </select>
        </label>
        <label>Strategy
            <select value={strategyId} onChange={(e) => setStrategyId(e.target.value)}>
                {board.strategies.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
        </label>
        <label>Timeframe
            <select value={frame} onChange={(e) => setFrame(e.target.value)}>
                {board.frames.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
        </label>
        <label>Position size (integer contracts)
            <input inputMode="numeric" required value={positionSize} onChange={(e) => setPositionSize(e.target.value)}/>
        </label>
        <details className="b16-advanced"><summary>Exposure limits, protection and leverage</summary><div className="bot-config">
        <label>Max position limit (contracts)
            <input inputMode="numeric" required value={maxPositionSize} onChange={(e) => setMaxPositionSize(e.target.value)}/>
        </label>
        <label>Max daily loss
            <input inputMode="decimal" required value={maxDailyLoss} onChange={(e) => setMaxDailyLoss(e.target.value)}/>
        </label>
        <label>Stop-loss %
            <input inputMode="decimal" required value={stopLossPct} onChange={(e) => setStopLossPct(e.target.value)}/>
        </label>
        <label>Take-profit %
            <input inputMode="decimal" required value={takeProfitPct} onChange={(e) => setTakeProfitPct(e.target.value)}/>
        </label>
        <label>Leverage
            <input inputMode="decimal" required value={leverage} onChange={(e) => setLeverage(e.target.value)}/>
        </label>
        </div></details>
        <button type="submit" className="terminal-button futures-primary" disabled={busy || !valid}>Create stopped TESTNET bot</button>
        <small>Max {maxPositionSize} contracts · Loss limit {maxDailyLoss} · SL {stopLossPct}% · TP {takeProfitPct}% · {leverage}×</small>
        {!board.instruments.length && <DataState state="empty">No eligible TESTNET instruments. Refresh the broker snapshot.</DataState>}
    </form>;
}

function TestnetDashboard({board, brokerStatus, brokerCurrent, refresh, title, manage, refreshBusy,formChange}: {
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
    const [adding, setAdding] = useState(manage && !board.items.length);
    const execution = useQuery({queryKey:workspace.viewKey("testnet-execution"),queryFn:()=>workspace.executionStatus(),refetchInterval:15000,retry:false});
    const armed = execution.isSuccess ? execution.data.armed : undefined;
    useEffect(()=>formChange(adding),[adding,formChange]);
    const [open, setOpen] = useState("");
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
            if (cmd.action === "create") setAdding(false);
        });
    };

    if (board.brokerState !== "connected") {
        return <div className="futures-terminal bots-shell">
            <Header title={title} description="Explicit TESTNET mode · Delta Exchange India TESTNET (distinct from synthetic PAPER and disabled LIVE)."/>
            <div className="futures-panel space-y-3">
                {brokerStatus?.enrolled && <Button disabled={!!refreshBusy} onClick={refresh}>Retry snapshot</Button>}
                <DataState state={board.brokerState === "disconnected" ? "unavailable" : "error"}>
                    {board.brokerState === "unauthorized"
                        ? "Delta Exchange India TESTNET credentials were rejected. Re-enroll before starting TESTNET bots."
                        : board.brokerState === "error"
                        ? "Delta Exchange India TESTNET connectivity error. Verify connection in Integrations."
                        : "Delta Exchange India TESTNET is disconnected. Enroll and verify your TESTNET credentials first."}
                </DataState>
                <Link className="terminal-button" href="/integrations">Configure Delta Exchange India TESTNET</Link>
            </div>
        </div>;
    }

    return <div className="futures-terminal bots-shell">
        <Header title={title} description="Explicit TESTNET execution · Delta Exchange India TESTNET · LIVE disabled.">
            <div className="bots-toolbar">
                <button type="button" className="terminal-button" aria-label="Refresh TESTNET bots" onClick={refresh} disabled={refreshBusy}><RefreshCw size={15}/></button>
                {manage && <button type="button" className="terminal-button futures-primary" onClick={() => setAdding((x) => !x)}><Plus size={15}/>{adding ? "Close" : "New TESTNET bot"}</button>}
                {board.items.length > 0 && <button type="button" className="terminal-button" disabled={busy}
                    onClick={() => submit({action: "emergency_stop"})}><OctagonAlert size={15}/>Emergency stop all</button>}
            </div>
        </Header>

        <p role="status">{armed===undefined?"Execution status unavailable":armed?"TESTNET API armed":"TESTNET API disarmed · See worker activity for signal outcomes"} · LIVE disabled</p>
        {manage && adding && !brokerCurrent && <p role="status">{refreshBusy?"Refreshing Delta snapshot…":"Snapshot stale or unavailable. Refresh before creating a bot."}</p>}
        {action.problem && <DataState state="error">{action.problem}</DataState>}
        {manage && adding && <CreateTestnetBot board={board} busy={busy} eligible={brokerCurrent && brokerStatus?.state === "connected" && !brokerStatus.lastError && board.instruments.every(i => brokerStatus.instruments.some(j => j.id === i.id))} submit={submit}/>}
        {!board.items.length && !adding && <DataState state="empty">No TESTNET bots configured yet. Create one to start automated Delta Exchange India TESTNET execution.</DataState>}

        {board.items.map((bot) => {
            const expanded = open === bot.id;
            const display = deriveTestnetBotDisplay(bot, board.brokerState, {snapshot:brokerStatus,current:brokerCurrent});
            const dataState =
                display.status === "running" ? "running"
                : display.status === "paused" || display.status === "reconciliation_pending" ? "paused"
                : "stopped";
            return <article className="futures-panel bot-card" key={bot.id}>
                <div className="bot-head">
                    <div>
                        <span className="bot-state" data-state={dataState}>{display.status==="running" && bot.activity.at(-1)?.event==="signal_only"?"Running · Signal only":display.label}</span>
                        <h2>{bot.symbol} · {strategyLabel(board, bot.strategyId)} · {bot.frame}</h2>
                        <p className="futures-caption">Mode: TESTNET · Size {bot.positionSize}/{bot.maxPositionSize} · SL {bot.stopLossPct}% / TP {bot.takeProfitPct}% · {display.evidenceNote}</p>
                        {(bot.state !== "running" || display.hasOpenPosition !== false) && <p className="futures-caption">{display.positionNote}</p>}
                    </div>
                    <div className="bot-actions">
                        {manage && bot.state === "stopped" && <Button primary disabled={busy || display.status === "reconciliation_pending"} onClick={() => submit({action: "start", id: bot.id, revision: bot.revision})}>Start</Button>}
                        {manage && bot.state === "running" && <Button disabled={busy} onClick={() => submit({action: "pause", id: bot.id, revision: bot.revision})}>Pause</Button>}
                        {manage && bot.state === "paused" && <Button primary disabled={busy || display.status === "reconciliation_pending"} onClick={() => submit({action: "resume", id: bot.id, revision: bot.revision})}>Resume</Button>}
                        {manage && (bot.state === "running" || bot.state === "paused") && <Button disabled={busy} onClick={() => submit({action: "stop", id: bot.id, revision: bot.revision})}>Stop</Button>}
                        {manage && <Button disabled={busy} onClick={() => submit({action: "emergency_stop", id: bot.id, revision: bot.revision})}>Emergency stop</Button>}
                        <button type="button" className="terminal-button" aria-expanded={expanded} onClick={() => setOpen(expanded ? "" : bot.id)}>
                            <Activity size={14}/>{expanded ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                        </button>
                    </div>
                </div>
                {bot.lastError && <DataState state="error">{bot.lastError}</DataState>}
                {expanded && <BotDetails bot={bot} display={display}/>}
            </article>;
        })}
    </div>;
}

export default function TestnetBots({title = "Delta TESTNET Automation", manage = true}: {title?: string; manage?: boolean}) {
    const query = useFuturesQuery("PAPER", "testnet-bots", (api) => api.testnetBotBoard());
    const brokerQuery = useFuturesQuery("PAPER", "testnet-broker", (api) => api.testnetBrokerStatus(), true, {
        staleTime: (query) => testnetBrokerStaleTime(query.state.data,query.state.dataUpdatedAt),
        refetchOnMount: "always",
    });
    const brokerCurrent = isCurrentTestnetBrokerQuery(brokerQuery);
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
            await Promise.all(["testnet-bots","testnet-broker"].map(name=>workspace.queries.invalidateQueries({queryKey:workspace.viewKey("futures:PAPER:"+name)})));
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
    const running = query.data?.items.some((b) => b.state === "running" || (b.state === "emergency_stopped" && !isTestnetStopReconciled(b)));

    useEffect(() => {
        if (!running) return;
        const timer = setInterval(() => {
            if (!document.hidden && !query.isFetching) {
                void query.refetch();
                void brokerQuery.refetch();
            }
        }, 4000);
        return () => clearInterval(timer);
    }, [running, query, brokerQuery]);

    return <>{refreshAction.problem && <DataState state="error">{refreshAction.problem}</DataState>}{brokerQuery.data?.lastError && <DataState state="error">{brokerQuery.data.lastError}</DataState>}<FuturesData query={query}>{(board) => <TestnetDashboard board={board} brokerStatus={brokerQuery.data} brokerCurrent={brokerCurrent && !manualBusy && !refreshAction.problem} formChange={setCreating} refresh={()=>{attempts.current=0;refreshBroker()}} refreshBusy={Boolean(refreshAction.busy)} title={title} manage={manage}/>}</FuturesData></>;
}
