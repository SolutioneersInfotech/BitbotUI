import type { analyzeChart } from "./chart-research";

type Report = NonNullable<ReturnType<typeof analyzeChart>["report"]>;
const stamp = (time:number) => new Date(time*1000).toISOString().slice(0,16).replace("T"," ");

export function ResearchPanel({ report, symbol, frame, step }: {
  report: Report; symbol: string; frame: string; step:number;
}) {
  const {verdict, reason, levels, readings, signals} = report;
  return <section className="ta-research" aria-label="Technical analysis results">
    <header>
      <div><small>{symbol} · {frame} · {report.required} closed candles</small>
        <h2 data-move={verdict==="Buy"?1:verdict==="Sell"?-1:0}>{verdict} <span>Hypothetical setup</span></h2>
        <p>{reason}</p>
      </div>
      <small>Candle closed {stamp(report.time+step)} UTC</small>
    </header>
    {levels.length>0 && <div className="ta-levels">{levels.map((v,i)=>
      <div key={i}><small>{["Reference close","Stop · 1.5 ATR","Target 1 · 1.5 ATR","Target 2 · 3 ATR"][i]}</small>
        <strong data-move={i===1?-1:i?1:0}>{v}</strong></div>)}</div>}
    <h3>Indicator evidence</h3>
    <div className="ta-readings">{readings.map(([name, periods, reading, bias])=>
      <div key={name}><small>{name} · {periods.join("/")} {name==="MACD" && " · Line / signal"}</small>
        <strong>{reading}</strong>
        {bias!==0 && <span data-move={bias}>{bias>0?"Bullish":"Bearish"}</span>}</div>)}</div>
    <h3>Crossovers · last 20 candles</h3>
    <div className="ta-crosses">{signals.filter(s=>!s.setup).reverse().map(s=>
      <span key={s.time+s.text}>{s.text} <small>{stamp(s.time)} UTC</small></span>)}
      {!signals.length && "No EMA or MACD crossings."}</div>
    <small>Arrows mark crossovers. Squares mark setups. Times refer to candle starts. A setup requires an EMA or MACD cross within three bars, agreement with SMA and RSI (55/45),
      ADX ≥ 25, RSI between 30 and 70 and a close inside the bands. Volume is context only. Illustrative levels exclude fees and slippage.</small>
  </section>;
}
