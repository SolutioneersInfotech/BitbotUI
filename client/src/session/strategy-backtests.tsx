import {CalendarDays,FlaskConical,RefreshCw,Info} from "lucide-react";
import {formatDecimal} from "@/components/terminal/financial";
import {lookbacks,isPeriodId,labelForPeriod,selectedEvidence,strategyEvidence,decimalSign,reasonLabels,
 type BacktestState,type PeriodId,type StrategyMode} from "./strategy-backtests-model";
import "./strategy-backtests.css";

function date(value:string){return new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(value));}
function stamp(value:string){return date(value)+" · "+new Date(value).toISOString().slice(11,16)+" UTC";}
function percent(value:string,signed=false){
 const sign=decimalSign(value);
 return (signed&&sign===1?"+":"")+formatDecimal(sign===0?value.replace(/^-/,""):value,"%");
}
function stateMessage(state:BacktestState){
 if(state.kind!=="board")return ({
  loading:{label:"Loading",body:"Reading the published daily simulation…"},
  denied:{label:"Access restricted",body:"Strategy simulation results require catalogue read access."},
  unavailable:{label:"Unavailable",body:"Daily strategy simulation is not available on this deployment."},
  error:{label:"Could not refresh",body:"Simulation evidence could not be read. Retry the read-only request."},
 })[state.kind];
 if(state.refreshFailed)return {label:"Refresh delayed",body:"Showing the last validated synthetic snapshot while the connection recovers."};
 const {status,cut}=state.board;
 return ({
  ready:{label:"Updated",body:"Latest published synthetic run."},
  stale:{label:"Stale",body:cut?"Daily refresh is overdue. Showing the last published synthetic scenario.":"No current scenario has been published."},
  degraded:{label:"Refresh delayed",body:cut?"Refresh failed. Showing the last published synthetic scenario.":"No verified daily simulation is currently available."},
  warming:{label:"Preparing",body:"The scheduler is preparing the first complete daily snapshot."},
  disabled:{label:"Disabled",body:"Daily strategy simulation is disabled for this deployment."},
 })[status];
}

export function BacktestControls({period,select,state,retry}:{period:PeriodId;select:(period:PeriodId)=>void;state:BacktestState;retry?:()=>void}){
 const board=state.kind==="board"?state.board:null;
 const evidence=selectedEvidence(state,period);
 const message=stateMessage(state);
 const kind=state.kind==="board"?state.board.status:state.kind;
 return <section className="strategy-backtest-panel" aria-label="Strategy backtest comparison">
  <header className="strategy-backtest-heading">
   <div className="strategy-backtest-intro">
    <span className="strategy-backtest-icon"><FlaskConical size={18} aria-hidden/></span>
    <div><h2>Daily strategy simulation</h2><p>Synthetic LAB only · Not market history or trade performance</p></div>
   </div>
   <div className="strategy-backtest-actions">
    <label>Lookback period<div className="strategy-lookback-select"><CalendarDays size={16} aria-hidden/><select
      value={period} onChange={e=>{if(isPeriodId(e.target.value))select(e.target.value);}}
      aria-label="Backtest lookback period" aria-describedby="strategy-period-summary">
     {lookbacks.map(p=><option value={p.id} key={p.id}>{p.label}</option>)}
    </select></div></label>
    {retry&&state.kind!=="denied"&&<button className="terminal-button strategy-refresh" type="button"
      disabled={state.kind==="loading"||state.refreshing} onClick={retry}>
      <RefreshCw size={15} aria-hidden/>{state.kind==="board"?"Refresh results":"Retry"}
    </button>}
   </div>
  </header>
  <div className="strategy-backtest-facts">
   <div><span>Scenario</span><strong>{board?board.source.instrument+" · Daily UTC":"Synthetic LAB"}</strong></div>
   <div id="strategy-period-summary"><span>Scenario window · {labelForPeriod(period)}</span>
    <strong className="strategy-date-range">{evidence?<><time dateTime={evidence.start}>{date(evidence.start)}</time> – <time dateTime={evidence.end}>{date(evidence.end)}</time></>:"Awaiting published scenario"}</strong>
    {evidence&&<small>End exclusive · {evidence.bars.toLocaleString("en")} evaluation days · {evidence.warmupBars} warm-up days</small>}</div>
   <div><span>Last published</span><strong>{board?.lastSuccess?stamp(board.lastSuccess):"Not yet published"}</strong>
    {board?.nextRefresh&&<small>Next daily cut: {stamp(board.nextRefresh)}</small>}</div>
   <div><span>Model costs</span><strong>{board?board.source.feeBpsPerSide+" bps per side":"Pending"}</strong>
    {board&&<small>Fee + slippage · {board.source.positionUnits} equal units maximum</small>}</div>
  </div>
  <div className="strategy-backtest-status" data-state={kind} role={state.kind==="error"?"alert":"status"}>
   <span className="strategy-backtest-status-label">{message.label}</span><span>{message.body}</span>
   {state.kind==="board"&&state.refreshing&&<span>Reading latest snapshot…</span>}
  </div>
  <div className="strategy-backtest-disclosure">
   <p><Info size={15} aria-hidden/> Real-market historical comparisons are unavailable until source rights are established. Period selection does not change broker or execution eligibility.</p>
   <details><summary>How to read results</summary>
    <p>Each lookback ends at a synthetic UTC scenario cut (exclusive). Dates represent the scenario calendar, not observations of an exchange. Daily closed bars are used; warm-up bars precede the window and do not count as trades.</p>
    <p>Model uses next-open fills, close marks and final-close exit, up to three equal units, sampled-close stop and target checks, with combined model fee and slippage of 8 bps per side. Funding, borrowing, margin, liquidation, rolls and intraday moves are not included.</p>
    <p>Net return and maximum drawdown are computed for that complete window. Fills count individual simulated buys and sells. Zero fills are not missing evidence. Results do not predict future returns.</p>
    {board?.modelHash&&evidence&&<p className="strategy-backtest-hashes">Model <code>{board.modelHash}</code><br/>Scenario data {evidence.dataHash?<code>{evidence.dataHash}</code>:"Unavailable"}</p>}
   </details>
  </div>
 </section>;
}

export function StrategyBacktest({state,period,mode,id}:{state:BacktestState;period:PeriodId;mode:StrategyMode;id:string}){
 const selected=selectedEvidence(state,period),result=strategyEvidence(selected,mode,id);
 const ready=result?.status==="ready"&&result.netPct!==null&&result.drawdownPct!==null&&result.fills!==null;
 const label=labelForPeriod(period)+" synthetic return";
 const deferred=state.kind==="loading"||state.kind==="board"&&state.board.status==="warming";
 const reason=result?.reason?reasonLabels[result.reason]:
  selected?"No compatible simulation for this strategy and execution mode yet.":deferred?"Waiting for published daily evidence.":
  state.kind==="denied"?"Catalogue read access required.":"No complete published scenario.";
 return <section className="strategy-returns daily-strategy-returns" aria-label={label}>
  <div className="daily-return-heading"><span>{label}</span>{state.kind==="board"&&(state.refreshFailed||state.board.status==="stale"||state.board.status==="degraded")&&selected&&<span className="daily-return-stale">Prior run</span>}</div>
  {ready?<dl className="daily-return-metrics">
   <div className="daily-return-primary"><dt>Net return</dt><dd data-testid="strategy-net-return" data-sign={decimalSign(result.netPct!)}>{percent(result.netPct!,true)}</dd></div>
   <div><dt>Max drawdown</dt><dd>{percent(result.drawdownPct!)}</dd></div>
   <div><dt>Fills</dt><dd>{result.fills!.toLocaleString("en")}</dd></div>
  </dl>:<div className="daily-return-missing" data-state={deferred?"loading":"unavailable"}>
   <strong>{deferred?"Pending":"Unavailable"}</strong><small>{reason}</small>
  </div>}
 </section>;
}
