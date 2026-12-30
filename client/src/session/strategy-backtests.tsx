import {dailyComparisons} from "./strategy-backtests.generated";

export type BacktestMarket = keyof typeof dailyComparisons;
const markets=Object.keys(dailyComparisons) as BacktestMarket[];

export function BacktestControls({market,select}:{market:BacktestMarket;select:(market:BacktestMarket)=>void}){
 const sample=dailyComparisons[market];
 return <div className="strategy-sample">
  <div className="ws-fields">
   <label>Backtest market
    <select value={market} onChange={event=>select(event.target.value as BacktestMarket)}>
     {markets.map(name=><option key={name}>{name}</option>)}
    </select>
   </label>
   <span>31 Oct – 29 Dec 2026 · Daily UTC · {sample[0].source} prices</span>
   <details>
    <summary>How to read results</summary>
    <p>Historical simulations for {sample.map(s=>s.symbol).join(" and ")}. This comparison does not change your broker or eligible instruments.</p>
    <p>Returns use starting capital equal to three units at the first open. Donchian and Bollinger trade one unit at a time. Other strategies can hold up to three. All simulate long and short positions, even with spot prices.</p>
    <p>Signals fill at the next open. Costs are 0.08% per side. The simulation checks a 2% stop and 4% target at daily closes and closes any remaining position at the end.</p>
    <p>Drawdown measures the largest decline from a peak at candle closes. Fills count individual buys and sells. Funding, borrowing, margin, liquidation and intraday moves are excluded. Results can differ substantially from TESTNET fills and future returns.</p>
   </details>
  </div>
 </div>;
}

function percent(value:number){
 return (value>0?"+":value<0?"−":"")+Math.abs(value).toFixed(2)+"%";
}

export function StrategyBacktest({market,id}:{market:BacktestMarket;id:string}){
 const instruments=dailyComparisons[market];
 // A missing strategy revision must never inherit a similarly named result.
 if(!Object.hasOwn(instruments[0].results,id))return <small>Backtest unavailable for this version.</small>;
 return <section className="strategy-returns" aria-label="Simulated returns">
  <div>60-day simulated return</div>
  <dl>
   {instruments.map(({symbol,label,results})=>{
    const result:{net:number;drawdown:number;fills:number}=results[id as keyof typeof results];
    return <div key={symbol}>
     <dt title={symbol}>{label}</dt>
     <dd data-sign={Math.sign(result.net)}>{result.fills===0?"No fills":percent(result.net)}</dd>
     {result.fills>0&&<dd>{result.drawdown.toFixed(2)}% drawdown · <span>{result.fills} fills</span></dd>}
    </div>;
   })}
  </dl>
 </section>;
}
