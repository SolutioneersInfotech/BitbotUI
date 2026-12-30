import {Link} from "wouter";
import {useState,type ReactNode} from "react";
import {BacktestControls,StrategyBacktest,type BacktestMarket} from "./strategy-backtests";
import {formatDecimal as amount,formatUsdBalance} from "@/components/terminal/financial";
import {Metrics,Table,type Models} from "./futures/shared";
import {TestnetProjection} from "./integrations";
import MarketView from "./market-view";
import {Activity,events} from "./activity";
import {CommandUnrealized,TestnetProfitPerformance} from "./profit-performance";
import type {useTestnetPerformance} from "./testnet-performance-query";
import {openPositionCount} from "./profit-performance-model";
import {reasonText,type Life} from "./retirement-state";
import type {Destination} from "./standard-routes";
import {priority,useLayoutSwitch,type Row} from "./desk";

type Board=Models["TestnetBotBoard"];
type Account=Models["TestnetBrokerStatus"];
type Strategy={label:string;id:string;instruments:string[];frames:string[]};
const explanations:Record<string,string>={
 "trend rider":"Follows aligned price momentum and trend signals with volatility-aware sizing.",
 "channel breaker":"Looks for a break beyond the prior price channel and monitors the exit channel.",
 "volatility shield":"Adjusts long exposure to measured volatility, reducing toward flat as risk rises.",
 "range master":"Looks for deviations from a range mean and exits on convergence or regime change."
};
const testnetRules:Record<string,string>={
 "TA-001.futures@1":"Trend signal when the close is above or below both the previous close and the five-bar mean.",
 "TA-002.futures@1":"Breakout signal beyond the highest high or lowest low of the four previous candles.",
 "TA-003.futures@1":"Compares the close with its five-bar mean when the candle range is below 3% of the close.",
 "TA-004.futures@1":"Mean reversion signal beyond 0.5% either side of the five-bar closing mean."
};
const candleRules=new Map([
 ["grid.futures@1",{
  style:"Range trading",
  rule:"Buy below or sell above the prior 20-bar mean at 1%, 2% and 3% crossings. Close the basket on a return to the mean.",
  risk:"Each level adds exposure. A sustained trend can compound losses. This grid uses market orders on candle closes, with no resting limits."
 }],
 ["donchian.futures@1",{
  style:"Trend following",
  rule:"Enter on a fresh close above the prior 20 highs or below the prior 20 lows. Exit on a break of the opposite 10-bar boundary.",
  risk:"False breakouts can cause repeated losses in sideways markets."
 }],
 ["bands.futures@1",{
  style:"Mean reversion",
  rule:"Enter when price closes back inside the 20-bar Bollinger Bands (two standard deviations). Exit at the moving average.",
  risk:"A strong trend can resume before price returns to the average."
 }]
]);

export function CandleStrategyNote({id}:{id:string}){
 const note=candleRules.get(id);
 if(!note)return null;
 return <div className="strategy-note">
  <small>Experimental · {note.style}</small>
  <p>{note.rule}</p>
  <small>{note.risk}</small>
 </div>;
}

export function Strategies({items,mode,ready}:{items:Strategy[];mode:"testnet"|"paper";ready:boolean}){
 const {list,control}=useLayoutSwitch("strategies");
 const [market,selectMarket]=useState<BacktestMarket>("Crypto");
 return <section className="strategy-catalogue">
  <div className="strategy-toolbar"><h2>Strategy catalogue</h2>{control}</div>
  {items.length>0?<p>{mode==="testnet"?"Configure contracts, exposure cap, daily loss, leverage and stop / target percentages.":"Configure a virtual wallet, scenario and timeframe. Eligibility varies by instrument."}</p>:<p>No authorized strategies available.</p>}
  {mode==="testnet"&&items.length>0&&<BacktestControls market={market} select={selectMarket}/>}
  <div className={list?"strategy-list":"ws-grid"}>
   {items.map(s=><article key={s.id} className="ws-panel">
    <div className="strategy-summary">
     <h2>{s.label}</h2>
     {mode==="testnet"&&candleRules.has(s.id)?<CandleStrategyNote id={s.id}/>:
      <p>{(mode==="testnet"?testnetRules[s.id]:explanations[s.label.toLowerCase()])??"No strategy description supplied."}</p>}
     {mode==="testnet"&&<StrategyBacktest market={market} id={s.id}/>}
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
 return <section className="ws-panel risk-allocation"><h2>Blocked margin by wallet</h2>
 {account.balances.map(b=>{
  const ratio=usage(b.blockedMargin,b.balance);
  return <div key={b.asset}><p>{b.asset} · {amount(b.blockedMargin)} / {amount(b.balance)} · {ratio??"Ratio unavailable"}</p>
   {ratio&&<meter aria-label={b.asset+" margin utilization"} max={100} value={parseFloat(ratio)}/>}</div>;
 })}
 {!account.balances.length&&<p>No wallet balances reported.</p>}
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
 const alerts=<section className="ws-panel ws-alerts"><h2>Needs attention</h2>
  {!account&&<Link href="/integrations">Verify account connectivity and refresh the snapshot</Link>}
  {!complete&&<p>Lifecycle evidence incomplete. Refresh before acting.</p>}
  {problems.map(e=><Link key={e.id} href={"/Automation-page?bot="+encodeURIComponent(e.id)}>
   <strong>{e.instrument} · {e.state}</strong>
   <span>{reasonText(rows.find(r=>r.id===e.id)?.reason??"")||"Review the latest operational evidence."}</span>
  </Link>)}
  {archived.map(r=><p key={r.id}>{r.symbol} · Archived, permanent quarantine remains in force.</p>)}
  {account&&complete&&!problems.length&&!archived.length&&<p>No reported bot exceptions.</p>}
 </section>;
 const financial=<section className="ws-panel"><h2>Bot attribution</h2><p>Reported separately from exchange totals. Do not add these values to the account.</p>
  {bots.length?<Table label="Bot attribution" labels={["Bot","Instrument","Confirmed inventory · lots","Realized","Unrealized"]}>
   {bots.map(b=><tr key={b.id}><td>{b.id.slice(-8)}</td><td>{b.symbol}</td><td>{rows.find(r=>r.id===b.id&&r.revision===b.revision&&b.instrumentId===r.instrumentId)?.confirmedLots??"Unavailable"}</td><td>{amount(b.pnl.realized)}</td><td>{amount(b.pnl.unrealized)}</td></tr>)}
  </Table>:<p>No active bot reports.</p>}</section>;
 switch(route){
  case "/markets":return null;
  case "/strategies":return <Strategies ready={!!account&&complete} mode="testnet" items={board.strategies.map(s=>({...s,frames:board.frames,instruments:account&&complete?eligible.map(i=>i.symbol):[]}))}/>;
  case "/flight-recorder":return <>{!account&&<p>Open orders unavailable until verified. Showing journal evidence only.</p>}<Activity items={ledger}/></>;
  case "/profit":return <><TestnetProfitPerformance account={account} bots={bots} rows={rows} performance={performance}/><Activity fees items={ledger.filter(i=>i.category==="Fill")}/></>;
  case "/portfolio":return <>{account?<TestnetProjection status={account} portfolioHeader={<WalletMargins balances={account.balances}/>}/>:<p>Account balances and positions unavailable until verified.</p>}{financial}</>;
  case "/risk":return <>
    <div className="ws-grid">{alerts}{account&&<Allocation account={account}/>}</div>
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
