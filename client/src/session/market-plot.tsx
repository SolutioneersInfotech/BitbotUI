import { volumeLabel } from "./screener";
import type { Signal } from "./chart-research";
import { fillMarkers } from "./market-fills";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  AreaSeries,
  createSeriesMarkers,
  CrosshairMode,
  type UTCTimestamp,
  type IChartApi,
  type MouseEventParams,
} from "lightweight-charts";
import { useTerminalTheme } from "@/components/terminal/theme";
import { calculate, type Study } from "./studies";
import { anchoredRange, nearHistoryEdge, type Bar } from "./market";
import type { Models } from "./futures/shared";

export type Style = "Candles" | "Line" | "Area";
export type Report = Models["TestnetBotReport"];
const green = "#12b39a",
  red = "#f05c73";
const time = (b: Bar) => b.time as UTCTimestamp;
type IndicatorHit = {
  label: string; color: string; value?: number; missing?: string[];
  x: number; y: number; top: number; width: number; height: number;
};

export default function Plot({
  bars,
  onOlder,
  signals,
  expanded,
  studies,
  style,
  step,
  bot,
  large,
  height,
}: {
  bars: Bar[];
  signals?: Signal[];
  expanded?: boolean;
  onOlder?: () => void;
  studies: Study[];
  style: Style;
  step: number;
  bot?: Report;
  large: boolean;
  height?: number;
}) {
  const host = useRef<HTMLDivElement>(null),
    api = useRef<IChartApi | null>(null);
  const { theme } = useTerminalTheme();
  const [hover, setHover] = useState<number>();
  const [hit, setHit] = useState<IndicatorHit>();
  const [showValues, setShowValues] = useState(false);
  const valuesId = useId();
  const model = useMemo(
    () => studies.filter((s) => s.on).map((s) => ({ ...s, lines: calculate(bars, step, s) })),
    [bars, studies, step],
  );
  const paneCount = model.filter(s => s.pane).length;
  // The main pane owns 3.5 shares. Grow the canvas for each oscillator
  // instead of squeezing the price chart into the available remainder.
  const priceHeight = height ? height + "px" : "clamp(320px, 100dvh - 405px, 880px)";
  const update = useRef<(bars: Bar[], data: typeof model, bot?: Report, signals?: Signal[]) => void>();
  const older = useRef(onOlder);
  useLayoutEffect(() => { older.current = onOlder; }, [onOlder]);
  const range = useRef<ReturnType<ReturnType<IChartApi["timeScale"]>["getVisibleRange"]>>(null);
  useEffect(() => {
    const chart = createChart(host.current!, {
      autoSize: true,
      crosshair: { mode: CrosshairMode.Normal },
      timeScale: { timeVisible: true, shiftVisibleRangeOnNewBar: false },
      grid: { vertLines: { color: "#8090aa17" }, horzLines: { color: "#8090aa17" } },
    });
    api.current = chart;
    const settings = { priceLineVisible: true, lastValueVisible: true };
    const price =
      style === "Candles"
        ? chart.addSeries(CandlestickSeries, {
            ...settings,
            upColor: green,
            downColor: red,
            wickUpColor: green,
            wickDownColor: red,
            borderVisible: false,
          })
        : style === "Area"
          ? chart.addSeries(AreaSeries, {
              ...settings,
              lineColor: "#508bff",
              topColor: "#508bff55",
              bottomColor: "#508bff03",
            })
          : chart.addSeries(LineSeries, { ...settings, color: "#508bff", lineWidth: 2 });
    const pins = createSeriesMarkers(price, []);
    let pane = 0;
    const layers = studies
      .filter((s) => s.on)
      .map((s) => {
        const index = s.pane ? ++pane : 0;
        return calculate([], step, s).map((l) => {
          const options = {
            color: l.color,
            title: s.pane ? l.name : "",
            priceLineVisible: false,
            lastValueVisible: s.pane,
          };
          const series = l.histogram
            ? chart.addSeries(HistogramSeries, options, index)
            : chart.addSeries(LineSeries, { ...options, lineWidth: 1, crosshairMarkerVisible: false }, index);
          const name = s.name === "MACD" && l.name !== s.name ? "MACD " + l.name : l.name;
          return { series, index, label: [name, s.params.join("/")].join(" ").trim(), color: l.color, missingLabel: s.name === "Volume" ? "Unavailable" : "Warm-up" };
        });
      });
    chart.panes()[0].setStretchFactor(3.5);
    const scale = chart.timeScale();
    let rendered: Bar[] = [];
    let timer: ReturnType<typeof setTimeout>;
    function checkEdge() {
      clearTimeout(timer);
      if (!older.current) return;
      timer = setTimeout(() => {
        const r = scale.getVisibleLogicalRange();
        if (r && nearHistoryEdge(r.from, r.to, rendered.length)) older.current?.();
      }, 140);
    }
    scale.subscribeVisibleLogicalRangeChange(checkEdge);
    update.current = (data, models, report, events) => {
      const logical = scale.getVisibleLogicalRange();
      const anchor = logical && anchoredRange(rendered, data, logical);
      rendered = data;
      const previous = scale.getVisibleRange() ?? range.current;
      const precision = Math.min(
        12,
        Math.max(
          ...data.flatMap((b) => [b.open, b.high, b.low, b.close].map((v) => v.split(".")[1]?.length ?? 0)),
        ),
      );
      const priceFormat = { type: "price" as const, precision, minMove: 10 ** -precision };
      price.applyOptions({ priceFormat });
      price.setData(
        data.map((b) => ({
          time: time(b),
          open: +b.open,
          high: +b.high,
          low: +b.low,
          close: +b.close,
          value: +b.close,
        })),
      );
      pins.setMarkers(report || !events ? fillMarkers(report, data, step) : events.map(event => ({
        time:event.time as UTCTimestamp, color:event.up ? green : red,
        position:event.up ? "belowBar" : "aboveBar",
        shape:event.setup ? "square" : event.up ? "arrowUp" : "arrowDown",
        size:event.setup ? 1 : 0.65,
      })));
      models.forEach((s, i) =>
        s.lines.forEach((l, j) => {
          const layer = layers[i][j].series;
          if (!["ADX", "RSI", "Volume"].includes(s.name)) {
            const digits = s.pane ? Math.min(12, precision + 2) : precision;
            layer.applyOptions({ priceFormat: { ...priceFormat, precision: digits, minMove: 10 ** -digits } });
          }
          layer.setData(
            data.map((b, k) => {
              const value = l.values[k];
              return value === null
                ? { time: time(b) }
                : {
                    time: time(b),
                    value,
                    color: l.histogram && (s.name === "Volume" ? +b.close < +b.open : value < 0) ? red : l.color,
                  };
            }),
          );
        }),
      );
      if (anchor) scale.setVisibleLogicalRange(anchor);
      else if (
        previous &&
        Number(previous.from) < Number(previous.to) &&
        Number(previous.to) > data[0].time &&
        Number(previous.from) < data[data.length - 1].time
      )
        scale.setVisibleRange(previous);
      else scale.fitContent();
      checkEdge();
    };
    const indicators = layers.flat();
    type Layer = typeof indicators[number]["series"];
    let highlighted: Layer | undefined;
    function highlight(next?: Layer) {
      if (highlighted === next) return;
      const previous = highlighted;
      highlighted = next;
      if (previous?.seriesType() === "Line") previous.applyOptions({ lineWidth: 1 });
      if (next?.seriesType() === "Line") next.applyOptions({ lineWidth: 3 });
    }
    function move({ time: t, point, paneIndex, seriesData }: MouseEventParams) {
      setHover(typeof t === "number" ? t : undefined);
      const pane = paneIndex === undefined ? undefined : chart.panes()[paneIndex];
      const element = pane?.getHTMLElement();
      const x = typeof t === "number" ? scale.timeToCoordinate(t) : null;
      if (!point || !pane || !element || x === null || !host.current) {
        highlight();
        return setHit(undefined);
      }

      // Price overlays share the candle pane. Only pick a nearby line there.
      // Oscillator panes report the closest component at the cursor's bar.
      let distance = paneIndex === 0 ? 10 : Infinity;
      let selected: Layer | undefined;
      let nearest: IndicatorHit | undefined;
      const missing: string[] = [];
      for (const { series, index, label, color, missingLabel } of indicators) {
        if (index !== paneIndex) continue;
        const datum = seriesData.get(series);
        if (!datum || !("value" in datum) || typeof datum.value !== "number" || !Number.isFinite(datum.value)) {
          missing.push(`${label} · ${missingLabel}`);
          continue;
        }
        const y = series.priceToCoordinate(datum.value);
        if (y === null || y < 0 || y > pane.getHeight() || Math.abs(y - point.y) >= distance) continue;
        distance = Math.abs(y - point.y);
        selected = series;
        nearest = {
          label, value: datum.value, color: typeof datum.color === "string" ? datum.color : color,
          x, y, width: chart.paneSize(index).width, height: pane.getHeight(),
          top: element.getBoundingClientRect().top - host.current.getBoundingClientRect().top,
        };
      }
      // Keep visible absence evidence at the hovered candle; a partially
      // initialized multi-line pane retains its numeric hit plus missing states.
      if (missing.length) {
        if (nearest) nearest.missing = missing;
        else nearest = { label: "Indicator status", color: "var(--astra-muted)", missing,
          x, y: Math.max(0, Math.min(pane.getHeight(), point.y)), width: chart.paneSize(paneIndex!).width,
          height: pane.getHeight(), top: element.getBoundingClientRect().top - host.current.getBoundingClientRect().top };
      }
      highlight(selected);
      setHit(nearest);
    }
    chart.subscribeCrosshairMove(move);
    return () => {
      clearTimeout(timer);
      scale.unsubscribeVisibleLogicalRangeChange(checkEdge);
      range.current = scale.getVisibleRange();
      chart.unsubscribeCrosshairMove(move);
      setHit(undefined);
      setHover(undefined);
      pins.detach();
      chart.remove();
      api.current = null;
    };
  }, [style, studies, step]);
  useEffect(() => {
    const dark = theme === "dark";
    api.current?.applyOptions({
      layout: { background: { color: dark ? "#101722" : "#ffffff" }, textColor: dark ? "#adbed4" : "#40516b" },
    });
  }, [theme, style, studies, step]);
  useEffect(() => update.current?.(bars, model, bot, signals), [bars, model, bot, signals, style]);
  const idx = bars.findIndex((b) => b.time === hover),
    i = idx < 0 ? bars.length - 1 : idx,
    b = bars[i];
  function zoom(factor: number) {
    const scale = api.current?.timeScale(),
      r = scale?.getVisibleLogicalRange();
    if (scale && r) scale.setVisibleLogicalRange({ from: r.to - Math.max(4, (r.to - r.from) * factor), to: r.to });
  }
  return (
    <div className="ta-plot">
      <div className="ta-row ta-bar">
        <div className="ta-ohlc">
          <span>
            {idx < 0 ? "Closed" : "Cursor"} · {new Date(b.time * 1000).toISOString().slice(0, 16).replace("T", " ")}{" "}
            UTC
          </span>
          <b>
            O {b.open}　H {b.high}　L {b.low}　C {b.close}　V <span title={b.volume ?? undefined}>{volumeLabel(b.volume)}</span>
          </b>
        </div>
        <div className="ta-row ta-end">
          <button aria-label="Zoom in" onClick={() => zoom(0.7)}>
            +
          </button>
          <button aria-label="Zoom out" onClick={() => zoom(1.4)}>
            −
          </button>
          <button onClick={() => api.current?.timeScale().fitContent()}>Fit</button>
          <button
            onClick={() => {
              api.current?.panes().forEach((p) => p.priceScale("right").applyOptions({ autoScale: true }));
              api.current?.timeScale().resetTimeScale();
            }}
          >
            Reset
          </button>
        </div>
      </div>
      {(signals || model.length > 0) && <div className="ta-row ta-indicator-access">
        {signals && <div className="ta-signal-readout">{signals.filter(event => event.time === b.time).map(event => event.text).join(" · ") || "No signal"}</div>}
        {model.length > 0 && <button type="button" aria-controls={valuesId} aria-expanded={showValues} onClick={() => setShowValues(v => !v)}>Indicator values</button>}
      </div>}
      <div id={valuesId} className={`ta-legend ${showValues && model.length ? "ta-indicator-values" : "sr-only"}`}>
        {model.map((s) => (
          <span key={s.name} style={{ borderLeft: "3px solid " + s.color }}>
            {s.name} {s.params.join("/")} ·{" "}
            {s.lines
              .map((l) => {
                const v = l.values[i];
                return v === null ? (s.name === "Volume" ? "Unavailable" : "Warm-up") : Number(v.toPrecision(8));
              })
              .join(" / ")}
          </span>
        ))}
      </div>
      <div
        ref={host}
        className="ta-canvas"
        style={{
          height: height ?? (large ? "var(--ta-analysis-height, calc(100dvh - 354px))" : "var(--ta-chart-height, 340px)"),
          minHeight: expanded ? `calc(36px + ${priceHeight} * ${1 + paneCount / 3.5})`
            : 200 + paneCount * 92,
        }}
      >
        {hit && !showValues && <div className="ta-indicator-focus" style={{ top: hit.top, width: hit.width, height: hit.height, color: hit.color }}>
          {hit.value !== undefined && <i style={{ left: hit.x, top: hit.y }} />}
          <div role="tooltip" style={{
            left: hit.x > hit.width / 2 ? undefined : hit.x + 12,
            right: hit.x > hit.width / 2 ? hit.width - hit.x + 12 : undefined,
            top: Math.max(2, Math.min(hit.height - 48, hit.y - 22)),
            borderColor: hit.color,
          }}>
            {hit.label}{hit.value !== undefined && <b>{Number(hit.value.toPrecision(8))}</b>}
            {hit.missing?.map(message => <span className="ta-indicator-missing" key={message}>{message}</span>)}
          </div>
        </div>}
      </div>
    </div>
  );
}
