import * as Tooltip from "@radix-ui/react-tooltip";
import { Info } from "lucide-react";
import { useState } from "react";
import type { analyzeChart } from "./chart-research";

type Report = NonNullable<ReturnType<typeof analyzeChart>["report"]>;
const stamp = (time:number) => new Date(time*1000).toISOString().slice(0,16).replace("T"," ");

const guides: Record<string,string> = {
  EMA: "Exponential moving averages weight recent closes more heavily. Fast above slow is bullish. A crossing marks a change in direction.",
  MACD: "The MACD line subtracts the slow EMA from the fast EMA. Above its smoothed signal line is bullish, below is bearish.",
  SMA: "The simple moving average weights each close equally. A close above the average supports an uptrend and below it supports a downtrend.",
  RSI: "Relative strength compares smoothed gains and losses. Momentum is bullish at 55 or higher and bearish at 45 or lower. Readings of 70 or more or 30 or less block entry.",
  ADX: "The average directional index measures trend strength, regardless of direction. This setup needs at least 25.",
  ATR: "Average true range measures typical price movement, including gaps from the prior close. The stop is 1.5 ATR away and targets are 1.5 and 3 ATR away.",
  Bollinger: "The bands sit a multiple of standard deviation above and below the moving average. A close outside either band blocks the setup.",
  Volume: "The latest closed bar’s volume divided by the mean of the previous 20 bars. Above 1× means higher activity. It does not decide direction.",
};

function Help({ label, text }: { label:string; text:string }) {
  const [open, setOpen] = useState(false);
  return <Tooltip.Root open={open} onOpenChange={setOpen}>
    <Tooltip.Trigger asChild>
      <button className="ta-help" type="button" aria-label={"About " + label}
        onClick={() => setOpen(true)}><Info size={15} aria-hidden="true"/></button>
    </Tooltip.Trigger>
    <Tooltip.Portal container={document.fullscreenElement as HTMLElement | null}>
      <Tooltip.Content className="ta-help-text" sideOffset={5} collisionPadding={12}>
        {text}
      </Tooltip.Content>
    </Tooltip.Portal>
  </Tooltip.Root>;
}

export function ResearchPanel({ report, symbol, frame, step }: {
  report: Report; symbol: string; frame: string; step:number;
}) {
  const {verdict, reason, levels, readings, signals} = report;
  return <Tooltip.Provider delayDuration={180}><section className="ta-research" aria-label="Technical analysis results">
    <header>
      <div><small>{symbol} · {frame} · {report.required} closed candles</small>
        <div className="ta-verdict"><h2 data-verdict={verdict}>{verdict}</h2>
          <strong>{report.context}</strong>
          <Help label="setup rules" text="An EMA or MACD cross in the last three candles must agree with EMA, MACD, price versus SMA and RSI (55/45). ADX must be at least 25, ATR positive, RSI strictly between 30 and 70 and the close inside the bands. Volume is context only. Illustrative levels exclude fees and slippage."/>
        </div>
        <p>{reason}</p>
      </div>
      <small>Candle closed {stamp(report.time+step)} UTC</small>
    </header>
    {levels.length>0 && <div className="ta-levels">{levels.map((v,i)=>
      <div key={i}><small>{["Reference close","Illustrative stop · 1.5 ATR","Target 1 · 1.5 ATR","Target 2 · 3 ATR"][i]}</small>
        <strong data-move={i===1?-1:i?1:0}>{v}</strong></div>)}</div>}
    <h3>Indicator evidence</h3>
    <div className="ta-readings">{readings.map(([name, periods, reading, bias])=>
      <div key={name}><div className="ta-reading-title"><small>{name} · {periods.join("/")} {name==="MACD" && " · Line / signal"}</small>
        <Help label={name} text={guides[name]}/></div>
        <strong>{reading}</strong>
        {bias!==0 && <span data-move={bias}>{bias>0?"Bullish":"Bearish"}</span>}</div>)}</div>
    <h3>Crossovers · last 20 candles</h3>
    <div className="ta-crosses">{signals.filter(s=>!s.setup).reverse().map(s=>
      <span key={s.time+s.text} data-direction={s.up?"bullish":"bearish"}>{s.text} <small>{stamp(s.time)} UTC</small></span>)}
      {!signals.length && "No EMA or MACD crossings."}</div>
    <small>Arrows mark crossovers. Squares mark setups. Times refer to candle starts.</small>
  </section></Tooltip.Provider>;
}
