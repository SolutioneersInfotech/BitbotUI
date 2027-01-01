import {Link} from "wouter";
import {useState,type ReactNode} from "react";
import {BacktestControls,StrategyBacktest} from "./strategy-backtests";
import {useStrategyBacktests} from "./strategy-backtests-query";
import type {BacktestState,PeriodId} from "./strategy-backtests-model";
import {formatDecimal as amount,formatUsdBalance} from "@/components/terminal/financial";
import {Metrics,Table,type Models} from "./futures/shared";
import {TestnetProjection} from "./integrations";
import MarketView from "./market-view";
import {Activity,events} from "./activity";
import {BotAttribution,CommandUnrealized,TestnetProfitPerformance} from "./profit-performance";
import {useHistory,HistoryCard} from "./strategy-history";
import {BotPerformanceAmount} from "./automation-performance";
import {botPerformanceAt} from "./profit-performance-model";
import {useTestnetPerformance} from "./testnet-performance-query";
import {openPositionCount} from "./profit-performance-model";
import {reasonText,type Life} from "./retirement-state";
import type {Destination} from "./standard-routes";
import {priority,useLayoutSwitch,type Row} from "./desk";
import {experimentalNote,isPickStrategy,pickStrategies} from "./strategy-registry";

type Board=Models["TestnetBotBoard"];
type Account=Models["TestnetBrokerStatus"];
type Strategy={label:string;id:string;instruments:string[];frames:string[]};
export function CandleStrategyNote({id}:{id:string}){
 const note=experimentalNote(id);
 if(!note)return null;
 return <div className="strategy-note">
  <small>Experimental · {note.family}</small>
  <p>{note.rule}</p>
  <small>{note.risk}</small>
 </div>;
}

type StrategyCatalogueProps={items:Strategy[];mode:"testnet"|"paper";ready:boolean};
export function Strategies({target,paper,...props}:StrategyCatalogueProps&{
 target?:{account:Account|null;bots:Board["items"];rows:Life[]};paper?:(id:string)=>ReactNode;
}){
 const [view,setView]=useState("Historical backtest");
 const [period,selectPeriod]=useState<PeriodId>("1m");
 const lab=view==="Synthetic LAB",forward=view==="Forward performance";
 const {state,retry}=useStrategyBacktests(lab&&props.items.length>0);
 const history=useHistory(!lab&&!forward&&props.items.length>0,props.mode);
 const performance=useTestnetPerformance(target?.account??null,forward&&!!target?.bots.length);
 function observed(id:string){
  const readings=target?.bots.filter(b=>b.strategyId===id).map(b=>{
   const value=botPerformanceAt(performance.evidence,b,target.rows);
   return <p key={b.id}>{b.symbol} · #{b.id.slice(-6)} · {b.frame}<br/>
    Realized <BotPerformanceAmount value={value?.realized} currency={value?.currency}/> · Unrealized <BotPerformanceAmount value={value?.unrealized} currency={value?.currency}/></p>;
  });
  return paper?paper(id):readings?.length?readings:<small>No bots for this strategy in the active list.</small>;
 }
 return <StrategyCatalogue {...props} state={state} period={period} selectPeriod={selectPeriod} retry={retry}
  controls={<><div className="history-options" role="group" aria-label="Strategy evidence">
   {["Historical backtest","Forward performance","Synthetic LAB"].map(v=><button key={v} className="terminal-button" aria-pressed={view===v} onClick={()=>setView(v)}>{v}</button>)}
  </div>{forward?<p>{target?"TESTNET · Current non-archived bots · Net realized and open P&L by bot.":"PAPER · Simulated wallet P&L in USD."} No real-money returns. {!!target?.bots.length&&performance.status}</p>:!lab&&history.controls}</>}
  evidence={lab?undefined:forward?observed:id=><HistoryCard id={id} report={history.report}/>}/>;
}
export function StrategyCatalogue({items,mode,ready,state,period,selectPeriod,retry,controls,evidence}:StrategyCatalogueProps&{
 controls?:ReactNode;evidence?:(id:string)=>ReactNode;
 state:BacktestState;period:PeriodId;selectPeriod:(value:PeriodId)=>void;retry?:()=>void;
}){
 const {list,control}=useLayoutSwitch("strategies");
 return <section className="strategy-catalogue">
  <div className="strategy-toolbar"><h2>Strategy catalogue</h2>{control}</div>
  {items.length>0?<p>{mode==="testnet"?"Configure contracts, exposure cap, daily loss, leverage and stop / target percentages.":"Configure a virtual wallet, scenario and timeframe. Eligibility varies by instrument."}</p>:<p>No authorized strategies available.</p>}
  {controls}
  {!evidence&&items.length>0&&<BacktestControls period={period} select={selectPeriod} state={state} retry={retry}/>}
  <div className={list?"strategy-list":"ws-grid"}>
   {items.map(s=><article key={s.id} className="ws-panel">
    <div className="strategy-summary">
     <h2>{s.label}</h2>
     {mode==="testnet"&&experimentalNote(s.id)?<CandleStrategyNote id={s.id}/>:
      <p>{isPickStrategy(s.id)?(mode==="testnet"?pickStrategies[s.id].testnet:pickStrategies[s.id].rule):"No strategy description supplied."}</p>}
     {evidence?evidence(s.id):<StrategyBacktest state={state} period={period} mode={mode==="testnet"?"TESTNET":"PAPER"} id={s.id}/>}
    </div>
    <details>
     <summary>Eligible instruments {ready&&<span>({s.instruments.length})</span>}</summary>
     <p>{s.instruments.join(" · ")||"None verified"}</p>
    </details>
    <div className="strategy-frames"><strong>Timeframes</strong><p>{s.frames.join(" · ")||"Unavailable"}</p></div>
    {ready&&s.frames.length>0&&s.instruments.length>0?<Link className="terminal-button futures-primary" href={"/Automation-page?strategy="+encodeURIComponent(s.id)}>Configure {s.label}</Link>:<small>Refresh eligibility before configuring.</small>}
   </article>)}
  </div>
 </section>;
}
export function WalletMargins({balances}:{balances:Account["balances"]}){
 const chips=balances.map(b=>{
  const ratio=usage(b.blockedMargin,b.balance);
  if(!ratio)return null;
  return <li key={b.asset} title="Blocked margin / wallet balance, truncated to two decimal places">
   <strong>{b.asset}</strong>
   <span>{amount(b.blockedMargin)} / {amount(b.balance)}</span>
   <b>{ratio}</b>
  </li>;
 }).filter(Boolean);
 if(!chips.length)return null;
 return <div className="portfolio-margin">
  <span>Blocked margin</span>
  <ul aria-label="Blocked margin by wallet">{chips}</ul>
 </div>;
}
function Allocation({account}:{account:Account}){
 const wallets=account.balances.map(b=>({wallet:b,ratio:usage(b.blockedMargin,b.balance)}));
 const calculable=wallets.filter(w=>w.ratio!==null),unavailable=wallets.filter(w=>w.ratio===null);
 return <section className="ws-panel risk-allocation"><h2>Blocked margin by wallet</h2>
  {calculable.map(({wallet:b,ratio})=><div key={b.asset}><p>{b.asset} · {amount(b.blockedMargin)} / {amount(b.balance)} · {ratio}</p>
   <meter aria-label={b.asset+" margin utilization"} max={100} value={parseFloat(ratio!)}/></div>)}
  {unavailable.length>0&&<div role="group" aria-label="Wallet ratios unavailable"><p>Margin utilization unavailable for {unavailable.length} reported wallet{unavailable.length===1?"":"s"}.</p>
   {unavailable.map(({wallet:b})=><p key={b.asset}>{b.asset} · Blocked {amount(b.blockedMargin)} / Balance {amount(b.balance)} · Ratio unavailable</p>)}
  </div>}
  {!wallets.length&&<p>No wallet balances reported.</p>}
  <small>Blocked margin divided by reported balance, truncated to two decimal places. No currency conversion.</small></section>;
}
export function usage(part:string|null,total:string|null){
 if(!part||!total||![part,total].every(x=>/^\d+(\.\d+)?$/.test(x)))return null;
 const precision=Math.max(...[part,total].map(x=>x.split(".")[1]?.length??0));
 const scale=(s:string)=>BigInt(s.split(".")[0]+(s.split(".")[1]??"").padEnd(precision,"0"));
 if(!scale(total))return null;
 const units=scale(part)*BigInt(10000)/scale(total);
 return units/BigInt(100)+"."+String(units%BigInt(100)).padStart(2,"0")+"%";
}
export function Insights({route,board,account,rows,entries,complete,eligible,emergency,performance}:{
 route:Destination;board:Board;account:Account|null;rows:Life[];entries:Row[];complete:boolean;eligible:Board["instruments"];emergency:ReactNode;performance:ReturnType<typeof useTestnetPerformance>;
}){
 const bots=board.items;
 const ledger=events(bots,account,rows);
 const problems=entries.filter(priority).sort((a,b)=>priority(a)-priority(b));
 const archived=rows.filter(r=>r.quarantined&&r.lifecycle==="archived");
 const notices=<>
  {!account&&<Link href="/integrations">Verify account connectivity and refresh the snapshot</Link>}
  {!complete&&<p>Lifecycle evidence incomplete. Refresh before acting.</p>}
  {problems.map(e=><Link key={e.id} href={"/Automation-page?bot="+encodeURIComponent(e.id)}>
   <strong>{e.instrument} · {e.state}</strong>
   <span>{reasonText(rows.find(r=>r.id===e.id)?.reason??"")||"Review the latest operational evidence."}</span>
  </Link>)}
  {archived.map(r=><p key={r.id}>{r.symbol} · Archived, permanent quarantine remains in force.</p>)}
 </>;
 const count=problems.length+archived.length+Number(!account)+Number(!complete);
 const alerts=<section className="ws-panel ws-alerts"><h2>Needs attention</h2>
  {route==="/risk"&&count>0?<div className="risk-notices" role="region" aria-label="Risk alerts"
   tabIndex={count>10?0:undefined} data-scroll={count>10}>{notices}</div>:notices}
  {account&&complete&&!problems.length&&!archived.length&&<p>No reported bot exceptions.</p>}
 </section>;
 switch(route){
  case "/markets":return null;
  case "/strategies":return <Strategies target={{account,bots,rows}} ready={!!account&&complete} mode="testnet" items={board.strategies.map(s=>({...s,frames:board.frames,instruments:account&&complete?eligible.map(i=>i.symbol):[]}))}/>;
  case "/flight-recorder":return <>{!account&&<p>Open orders unavailable until verified. Showing journal evidence only.</p>}<Activity items={ledger}/></>;
  case "/profit":return <><TestnetProfitPerformance account={account} bots={bots} rows={rows} performance={performance}/><Activity fees items={ledger.filter(i=>i.category==="Fill")}/></>;
  case "/portfolio":return <>{account?<TestnetProjection status={account} portfolioHeader={<WalletMargins balances={account.balances}/>}/>:<p>Account balances and positions unavailable until verified.</p>}<BotAttribution bots={bots} rows={rows} performance={performance} showStatus/></>;
  case "/risk":return <>
    {account&&<Allocation account={account}/>}{alerts}
    {account&&<section className="ws-panel"><h2>Exchange exposure</h2>
    {account.positions.length?account.positions.map(p=><p key={p.productId}>{p.symbol} · {p.size} signed contracts · Margin {amount(p.margin)} · Liquidation estimate {amount(p.liquidationPrice)}</p>):<p>No open positions in the verified snapshot.</p>}</section>}
    <section className="ws-panel"><h2>Configured limits</h2><p>Stop and target settings do not verify active protective orders. Coverage is unavailable.</p>
    <Table label="Risk limits" labels={["Instrument","Max contracts","Daily loss limit","SL","TP","Leverage"]}>
     {bots.map(b=><tr key={b.id}><td>{b.symbol} · {b.id.slice(-8)}</td><td>{b.maxPositionSize}</td><td>{b.maxDailyLoss}</td><td>{b.stopLossPct}%</td><td>{b.takeProfitPct}%</td><td>{b.leverage}×</td></tr>)}
    </Table>
    <div className="risk-emergency" role="group" aria-label="Individual emergency stops">
      <h3>Individual emergency stops</h3>
      <p>Request an emergency stop for a specific TESTNET bot. Verify residual positions separately.</p>
      {Array.isArray(emergency)&&emergency.length===0?<p>No current bot is eligible for an individual stop action.</p>:
        <div className="risk-emergency-actions">{emergency}</div>}
    </div></section></>;
  case "/":{
   const usd=account?.balances.filter(b=>b.asset==="USD");
   const wallet=usd?.length===1?usd[0]:null;
   const open=openPositionCount(account);
   return <>
   <div className="command-metrics"><Metrics items={[{label:"USD balance",value:formatUsdBalance(wallet?.balance)},{label:"Available USD",value:formatUsdBalance(wallet?.available)},
    {label:"Open positions",value:open??"Unavailable"},{label:"Running bots",value:String(bots.filter(b=>b.state==="running").length)},
    {label:"Unrealized P&L",value:<CommandUnrealized account={account} open={open} performance={performance}/>}]}/></div>
   <div className="ws-overview command-overview"><aside>{alerts}
    <section className="ws-panel"><h2>Automation health</h2>
    <p>{bots.length} active records · {bots.filter(b=>b.state==="paused").length} paused · {bots.filter(b=>b.state==="stopped").length} stopped</p>
    <div className="ws-fields"><Link className="terminal-button futures-primary" href="/Automation-page">Manage automation</Link>
    <Link className="terminal-button" href="/risk">Review risk</Link></div></section></aside><div className="command-market"><MarketView/></div></div>
   <Activity items={ledger} recent/></>;
  }
  default:return null;
 }
}
