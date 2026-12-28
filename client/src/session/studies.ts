import { INDICATOR_CONFIG } from "../types/chart-types.ts";
import type { Bar } from "./market";

export const frames = { "1m": 60, "5m": 300, "15m": 900, "30m": 1800, "1h": 3600, "1d": 86400 };
export type Frame = keyof typeof frames;
export type Study = { name: string; on: boolean; params: number[]; color: string; pane: boolean };
export function defaults(frame: Frame): Study[] {
  const c = INDICATOR_CONFIG[frame] ?? INDICATOR_CONFIG["1h"];
  function make(name: string, color: string, params: number[], pane = false) {
    return { name, color, params, pane, on: name === "Volume" };
  }
  return [
    make("Bollinger Bands", "#599bff", [20, 2]),
    make("SMA", "#e58552", [c.emaSlow]),
    make("Fast EMA", "#eeb526", [c.emaFast]),
    make("Slow EMA", "#e45bab", [c.emaSlow]),
    make("RSI", "#a981fa", [c.rsiPeriod], true),
    make("MACD", "#25bda4", [c.macdFast, c.macdSlow, c.macdSignal], true),
    make("ATR", "#d88126", [c.atrPeriod], true),
    make("ADX", "#488aff", [c.adxPeriod], true),
    make("Volume", "#5398cb", [], true),
  ];
}
export function validStudy(s: Study) {
  return (
    s.params.every(
      (v, i) =>
        Number.isFinite(v) &&
        (s.name === "Bollinger Bands" && i === 1
          ? v >= 0.1 && v <= 10
          : Number.isInteger(v) && v >= 2 && v <= 500),
    ) &&
    (s.name !== "MACD" || s.params[0] < s.params[1])
  );
}
type Value = number | null;
export type Line = { name: string; color: string; values: Value[]; histogram: boolean };
// Arithmetic seed, followed by exponential or Wilder smoothing.
function smooth(values: number[], n: number, wilder = false) {
  const out: number[] = [];
  const alpha = wilder ? 1 / n : 2 / (n + 1);
  if (values.length >= n) {
    let value = values.slice(0, n).reduce((a, b) => a + b, 0) / n;
    out.push(value);
    for (const x of values.slice(n)) {
      value += alpha * (x - value);
      out.push(value);
    }
  }
  return out;
}
function segment(bars: Bar[], s: Study): Line[] {
  const close = bars.map((b) => +b.close);
  const [n, k, signal] = s.params;
  function line(values: Value[], name = s.name, color = s.color, histogram = false): Line {
    return {
      name,
      color,
      histogram,
      values: [
        ...Array(bars.length - values.length).fill(null),
        ...values.map((v) => (Number.isFinite(v) ? v : null)),
      ],
    };
  }
  if (s.name === "Volume")
    return [
      line(
        bars.map((b) => (b.volume === null ? null : +b.volume)),
        s.name,
        s.color,
        true,
      ),
    ];
  if (s.name.endsWith("EMA")) return [line(smooth(close, n))];
  if (s.name === "SMA" || s.name === "Bollinger Bands") {
    const means: number[] = [],
      upper: number[] = [],
      lower: number[] = [];
    for (let i = n; i <= close.length; i++) {
      const window = close.slice(i - n, i),
        mean = window.reduce((a, b) => a + b, 0) / n;
      means.push(mean);
      if (k) {
        const band = k * Math.sqrt(window.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
        upper.push(mean + band);
        lower.push(mean - band);
      }
    }
    return k ? [line(upper, "BB upper"), line(means, "BB middle"), line(lower, "BB lower")] : [line(means)];
  }
  if (s.name === "MACD") {
    const fast = smooth(close, n).slice(k - n);
    const diff = smooth(close, k).map((v, i) => fast[i] - v);
    const avg = smooth(diff, signal);
    return [
      line(diff),
      line(avg, "Signal", "#ef9955"),
      line(
        avg.map((v, i) => diff[i + signal - 1] - v),
        "Histogram",
        s.color,
        true,
      ),
    ];
  }
  const delta = close.slice(1).map((v, i) => v - close[i]);
  if (s.name === "RSI") {
    const gain = smooth(
        delta.map((x) => Math.max(x, 0)),
        n,
        true,
      ),
      loss = smooth(
        delta.map((x) => Math.max(-x, 0)),
        n,
        true,
      );
    return [line(gain.map((v, i) => (v + loss[i] === 0 ? 50 : (100 * v) / (v + loss[i]))))];
  }
  const plus: number[] = [],
    minus: number[] = [],
    tr: number[] = [];
  bars.slice(1).forEach((b, i) => {
    const up = +b.high - +bars[i].high,
      down = +bars[i].low - +b.low;
    plus.push(up > down && up > 0 ? up : 0);
    minus.push(down > up && down > 0 ? down : 0);
    tr.push(Math.max(+b.high, close[i]) - Math.min(+b.low, close[i]));
  });
  if (s.name === "ATR") return [line(smooth(tr, n, true))];
  // TA-Lib TA_ADX, default unstable period. Seed with n-1 directional
  // movements, then smooth the nth movement before computing the first DX.
  let pos = 0,
    neg = 0,
    range = 0,
    sum = 0,
    adx = 0;
  const values: number[] = [];
  for (let i = 0; i < tr.length; i++) {
    if (i >= n - 1) {
      pos -= pos / n;
      neg -= neg / n;
      range -= range / n;
    }
    pos += plus[i];
    neg += minus[i];
    range += tr[i];
    if (i < n - 1) continue;
    const p = range > 0 ? 100 * (pos / range) : 0;
    const m = range > 0 ? 100 * (neg / range) : 0;
    const dx = p + m >= 1e-14 ? (100 * Math.abs(p - m)) / (p + m) : null;
    if (i <= 2 * n - 2) {
      sum += dx ?? 0;
      if (i < 2 * n - 2) continue;
      adx = sum / n;
    } else if (dx !== null) adx += (dx - adx) / n;
    values.push(adx);
  }
  return [line(values)];
}
export function calculate(bars: Bar[], step: number, s: Study) {
  const lines = segment([], s);
  let start = 0;
  for (let i = 1; i <= bars.length; i++) {
    if (i < bars.length && bars[i].time - bars[i - 1].time === step) continue;
    segment(bars.slice(start, i), s).forEach((l, j) => lines[j].values.push(...l.values));
    start = i;
  }
  return lines;
}
