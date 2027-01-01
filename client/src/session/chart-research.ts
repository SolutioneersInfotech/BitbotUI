import { validBars, type Bar } from "./market.ts";
import { calculate, type Study } from "./studies.ts";

export type Signal = { time: number; up: boolean; text: string; setup?: boolean };
export const historyBudget = 11;

// Three smoothing periods for the longest study plus crossover context.
// Keep a fixed seed window so panning farther back cannot rewrite a verdict.
export function researchDepth(studies: Study[]) {
  return Math.max(200, ...studies.map(({name, params: [first, slow, signal]}) =>
    24 + 3 * (name === "MACD" ? slow + signal : name === "ADX" ? first * 2 : first || 0)));
}

export function analyzeChart(bars: Bar[], step: number, studies: Study[], now: number, tick?: string) {
  const required = researchDepth(studies);
  const window = bars.slice(-required);
  const last = window.at(-1);
  if (!last || !validBars(window) || window.some(b => b.time % step || +b.low <= 0))
    return { issue: "Invalid candle data. Check the chart feed." };
  if (last.time + step > now / 1000 || last.time + 2 * step <= now / 1000)
    return { issue: "Waiting for the latest closed candle." };
  if (window.some((b,i) => i && b.time - window[i-1].time !== step))
    return { issue: "A gap interrupts the required history. Try another timeframe." };
  if (required > 160 * (historyBudget + 1))
    return { issue: "These periods exceed the research window. Shorten the indicator periods." };
  if (window.length < required)
    return { need: required, issue: `Need ${required} consecutive candles · ${window.length} available` };

  const lines = new Map(studies.flatMap(s => calculate(window, step, s)).map(l => [l.name, l.values]));
  const at = (key: string, i: number) => lines.get(key)?.at(i) ?? NaN;
  const value = (key: string) => at(key, -1);
  const periods = (name: string) => studies.find(s => s.name === name)!.params;
  if (periods("Fast EMA")[0] >= periods("Slow EMA")[0])
    return {issue: "Set Fast EMA to a shorter period than Slow EMA."};
  if (Array.from(lines.keys()).some(k => k !== "Volume" && !Number.isFinite(value(k))))
    return {issue: "Indicator warm-up incomplete."};

  const signals: Signal[] = [];
  for (let i = -20; i <= -1; i++) {
    for (const [a,b,name] of [["Fast EMA","Slow EMA","EMA"],["MACD","Signal","MACD"]]) {
      const prior = at(a,i-1) - at(b,i-1), current = at(a,i) - at(b,i);
      if ((prior <= 0 && current > 0) || (prior >= 0 && current < 0))
        signals.push({time: window.at(i)!.time, text: name + (current > 0 ? " ↑" : " ↓"), up: current > 0});
    }
  }
  const close = +last.close, atr = value("ATR"), adx = value("ADX"), rsi = value("RSI");
  const ema = Math.sign(value("Fast EMA") - value("Slow EMA"));
  const macd = Math.sign(value("Histogram"));
  const trend = Math.sign(close - value("SMA"));
  const momentum = rsi >= 55 ? 1 : rsi <= 45 ? -1 : 0;
  const aligned = ema !== 0 && ema === macd && ema === trend && ema === momentum;
  const stretched = close > value("BB upper") || close < value("BB lower") || rsi >= 70 || rsi <= 30;
  const recent = signals.some(s => s.time >= last.time - 2 * step && s.up === (ema > 0));
  const reason = !aligned ? "Trend and momentum lack directional agreement."
    : adx < 25 || atr <= 0 ? "Trend strength or volatility is too low."
    : stretched ? "Price or RSI is extended. Wait for consolidation."
    : !recent ? "No confirming crossover in the last three candles." : "";
  const direction = reason ? 0 : ema;
  const volumes = window.slice(-21,-1).map(b => b.volume === null ? NaN : +b.volume);
  const baseline = volumes.reduce((a,b) => a+b,0)/20;
  const ratio = baseline > 0 ? value("Volume")/baseline : NaN;
  const digits = Math.min(12, tick && +tick > 0 ? tick.split(".")[1]?.replace(/0+$/,"").length ?? 0 :
    Math.max(...window.map(b => b.close.split(".")[1]?.length ?? 0), 2));
  const unit = tick && +tick > 0 ? +tick : 10 ** -digits;
  const price = (n: number) => n.toLocaleString("en-US",{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const levels = [-1.5, 1.5, 3].map(m => Math.round((close + direction*m*atr)/unit)*unit);
  const usable = direction && levels.every(x => Number.isFinite(x) && x > 0) &&
    direction*(close-levels[0]) > 0 && direction*(levels[1]-close)>0 && direction*(levels[2]-levels[1])>0;
  const verdict = !usable ? "Wait" : direction > 0 ? "Buy" : "Sell";
  if (usable) signals.push({time:last.time,up:direction>0,text:verdict,setup:true});
  const detail = (n:number) => n.toLocaleString("en-US",{maximumSignificantDigits:5});
  return {report: {
    verdict, signals, required, time:last.time,
    reason: reason || (!usable ? "Price levels cannot be resolved." :
      "A recent crossover agrees with trend and momentum. ADX confirms strength."),
    levels: usable ? [price(close), ...levels.map(price)] : [],
    readings: [
      ["EMA", [...periods("Fast EMA"),...periods("Slow EMA")], detail(value("Fast EMA"))+" / "+detail(value("Slow EMA")), ema],
      ["MACD", periods("MACD"), detail(value("MACD"))+" / "+detail(value("Signal")), macd],
      ["SMA", periods("SMA"), price(value("SMA")), trend],
      ["RSI", periods("RSI"), rsi.toFixed(1), momentum],
      ["ADX", periods("ADX"), adx.toFixed(1)+(adx>=25?" · Strong":" · Weak"), 0],
      ["ATR", periods("ATR"), detail(atr), 0],
      ["Bollinger", periods("Bollinger Bands"), price(value("BB lower"))+" – "+price(value("BB upper")), 0],
      ["Volume", [20], Number.isFinite(ratio)?ratio.toFixed(2)+"× average":"Unavailable", 0],
    ] as [string,number[],string,number][],
  }};
}
