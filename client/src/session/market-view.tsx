import { marketNewsScope, marketNewsPreferenceKey, newsPreference } from "./market-news-navigation";
import { MarketIntelligence } from "./market-intelligence";
import type { Choice } from "./workspace-selection";
import { type ComponentProps, useMemo, useEffect, useState, useRef, lazy, Suspense } from "react";
import { Link, useSearchParams } from "wouter";
import { analyzeChart, historyBudget } from "./chart-research";
import { ResearchPanel } from "./chart-research-panel";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useQuotes, useQuoteTime } from "./ticker";
import { useSessionFoundation } from "./provider";
import { isTransientWorkspaceError } from "./workspace";
import { DataState } from "@/components/terminal/states";
import * as Popover from "@radix-ui/react-popover";
import { ArrowUpRight, Search, X, Maximize, Minimize, Star, List, ChartNoAxesCombined } from "lucide-react";
import { assetNames, assetInfo, changeLabel, compareAmounts, priceLabel, volumeLabel } from "./screener";
import { mergeBars, validPage, type Bar, quoteDelayed, type Quote } from "./market";
import { defaults, frames, validStudy, type Frame, type Study } from "./studies";
import type { Style, Report } from "./market-plot";
import "./market-view.css";

const Plot = lazy(() => import("./market-plot"));
// Keyed by scope, symbol and resolution. Live polling only refreshes the head.
function HistoryPlot({ symbol, frame, bars: head, research, failed, tick, ...props }: ComponentProps<typeof Plot> & {symbol:string; frame:Frame; research:boolean; failed:boolean; tick?:string}) {
  const { workspace } = useSessionFoundation();
  const [retained, retain] = useState<Bar[]>([]);
  const [before, request] = useState<number>();
  const [ended, end] = useState(false);
  const bars = useMemo(() => mergeBars(retained, head), [retained, head]);
  const page = useQuery({
    queryKey: workspace.viewKey("older:" + symbol + ":" + frame + ":" + before),
    enabled: before !== undefined,
    queryFn: async () => {
      const result = await workspace.marketBars(symbol, frame, before);
      if (before === undefined || !validPage(result.bars, before, frames[frame]))
        throw Error("Invalid history window");
      return result.bars;
    },
    gcTime: 0, retry: false, refetchOnWindowFocus: false,
  });
  useEffect(() => {
    if (before !== undefined && page.data) {
      if (!page.data.length) end(true);
      else retain(mergeBars(page.data, bars));
      request(undefined);
    } else if (retained.length && retained !== bars) retain(bars);
  }, [page.data, before, retained, bars]);
  const [pages, count] = useState(0);
  const [elapsed, expire] = useState(0);
  const deadline = (head[head.length-1].time + 2*props.step)*1000;
  useEffect(() => {
    if (!research || deadline <= Date.now()) return;
    const timer = setTimeout(() => expire(deadline), deadline - Date.now() + 1);
    return () => clearTimeout(timer);
  }, [research, deadline]);
  const stale = Math.max(elapsed, Date.now()) >= deadline;
  const result = useMemo(() => research && !failed ?
    analyzeChart(bars, props.step, props.studies, stale ? deadline : Date.now(), tick) : undefined,
    [research, failed, bars, props.step, props.studies, stale, deadline, tick]);
  const needsHistory = result?.need && !ended && pages < historyBudget;
  useEffect(() => {
    if (needsHistory && before === undefined) {
      count(n => n+1);
      request(bars[0].time);
    }
  }, [needsHistory, before, bars]);
  const report = result?.report;
  return <>
    {research && <div className="ta-signal-strip" role="status">
      {report ? <><strong data-verdict={report.verdict}>{symbol} · {frame} · {report.verdict} · Closed candle</strong>
        <button onClick={()=>document.getElementById("ta-evidence")?.scrollIntoView({block:"nearest"})}>View evidence ↓</button></>
        : failed ? "Refresh failed. Waiting for verified candles." :
        result?.need && (needsHistory || before !== undefined) && !page.isError ?
          `Loading closed candles · ${bars.length} / ${result.need}` : result?.issue}
    </div>}
    <Plot expanded={research} signals={report?.signals} {...props} bars={bars} onOlder={ended || before !== undefined ? undefined : () => request(bars[0].time)} />
    {report && <div id="ta-evidence"><ResearchPanel {...{report, symbol, frame, step:props.step}} /></div>}
    {bars.some((b, i) => i && b.time - bars[i - 1].time !== frames[frame]) &&
      <small>Gaps in history · studies restart after gaps</small>}
    {page.isError && <small>Earlier candles unavailable. <button onClick={() => void page.refetch()}>Retry</button></small>}
  </>;
}

const styles: Style[] = ["Candles", "Line", "Area"];
type Pref = { symbol: string; stars: string[]; frame: Frame; style: Style };
function read<T>(key: string, fallback: T, check: (v: T) => boolean): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    if (v && check(v)) return v;
  } catch {}
  return fallback;
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Session-only controls still work. */
  }
}
function settings(key: string, frame: Frame) {
  const base = defaults(frame);
  return read(
    key,
    base,
    (v) =>
      Array.isArray(v) &&
      v.length === base.length &&
      base.every((d, i) => {
        const s = v[i];
        return (
          s.name === d.name &&
          s.pane === d.pane &&
          typeof s.on === "boolean" &&
          /^#[0-9a-f]{6}$/i.test(s.color) &&
          Array.isArray(s.params) &&
          s.params.length === d.params.length &&
          validStudy(s)
        );
      }),
  );
}
function Editor({
  item,
  save,
  reset,
  draft,
  edit,
}: {
  item: Study;
  save: (s: Study) => void;
  reset: () => void;
  draft?: string[];
  edit: (values?: string[]) => void;
}) {
  const values = draft ?? item.params.map(String);
  const next = { ...item, params: values.map(Number) };
  const fields = item.name === "MACD" ? ["Fast", "Slow", "Signal"] : ["Period", "Multiplier"];
  return (
    <div className="ta-row">
      <label>
        <input type="checkbox" checked={item.on} onChange={() => save({ ...item, on: !item.on })} /> {item.name}
      </label>
      {values.map((value, i) => (
        <label key={i}>
          {fields[i]}{" "}
          <input
            type="number"
            value={value}
            step={i === 1 && item.name === "Bollinger Bands" ? 0.1 : 1}
            aria-label={item.name + " " + fields[i]}
            onChange={(e) => edit(values.map((v, j) => (i === j ? e.target.value : v)))}
          />
        </label>
      ))}
      <input
        type="color"
        aria-label={item.name + " color"}
        value={item.color}
        onChange={(e) => save({ ...item, color: e.target.value })}
      />
      {!!values.length && (
        <button
          disabled={!validStudy(next)}
          onClick={() => {
            save(next);
            edit();
          }}
        >
          Apply
        </button>
      )}
      <button
        onClick={() => {
          edit();
          reset();
        }}
      >
        Reset
      </button>
      {item.on && (
        <button aria-label={"Remove " + item.name} onClick={() => save({ ...item, on: false })}>
          Remove
        </button>
      )}
      {!validStudy(next) && <span role="alert">Periods 2–500, fast below slow, multiplier 0.1–10.</span>}
    </div>
  );
}
type Field = "symbol" | "price" | "change" | "volume";
function Screener({
  rows,
  now,
  stars,
  star,
  select,
  href,
  ticks,
  symbol,
}: {
  rows: Quote[];
  ticks: Map<string, string>;
  now: number;
  stars: string[];
  star: (s: string) => void;
  select: (s: string) => void;
  href: (s: string) => string;
  symbol: string;
}) {
  const [search, find] = useState(""),
    [group, set] = useState("All"),
    [asset, filterAsset] = useState("all"),
    [sort, order] = useState<Field>("symbol"),
    [dir, reverse] = useState(1);
  const input = useRef<HTMLInputElement>(null);
  const available = new Set(rows.map(q => assetInfo(q.classification).type));
  const filtered = rows.filter(
    (q) =>
      (asset === "all" || asset === assetInfo(q.classification).type) &&
      q.symbol.toLowerCase().includes(search.trim().toLowerCase()) &&
      (group === "All" ||
        (group === "Favorites"
          ? stars.includes(q.symbol)
          : !quoteDelayed(q.at, now) &&
            q.change !== null &&
            (group === "Gainers" ? +q.change > 0 : +q.change < 0))),
  );
  filtered.sort((a, b) => {
    const x = a[sort],
      y = b[sort];
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return dir * (sort === "symbol" ? x.localeCompare(y) : compareAmounts(x, y));
  });
  return (
    <div className="ta-screen">
      <div className="ta-row ta-screen-title">
        <strong>Market screener</strong>
        <span aria-live="polite">{filtered.length} of {rows.length}</span>
        <button className="ta-end" disabled={!search && group === "All" && asset === "all"}
          onClick={() => { find(""); set("All"); filterAsset("all"); }}>Clear filters</button>
      </div>
      <div className="ta-search">
        <Search size={16} aria-hidden="true" />
        <input ref={input} type="search" aria-label="Search markets" placeholder="Search instruments"
          value={search} onChange={(e) => find(e.target.value)} />
        <button aria-label="Clear search" disabled={!search} onClick={() => {find(""); input.current?.focus();}}>
          <X size={15} aria-hidden="true" />
        </button>
      </div>
      <div className="ta-filters">
        <div role="group" aria-label="Market group">
          {["All", "Favorites", "Gainers", "Losers"].map((g) => (
            <button key={g} aria-pressed={group === g} onClick={() => set(g)}>{g}</button>
          ))}
        </div>
        <select aria-label="Instrument type" value={asset} onChange={e => filterAsset(e.target.value)}>
          <option value="all">All types</option>
          {Object.entries(assetNames).map(([id,label]) =>
            (available.has(id as keyof typeof assetNames) || asset === id) && <option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      <div className="ta-scroll" tabIndex={0} role="region" aria-label="Market results">
        <table>
          <colgroup><col/><col/><col/><col/><col/><col/></colgroup>
          <thead>
            <tr>
              <th>★</th>
              {(["symbol", "price", "change", "volume"] as const).map((key, i) => (
                <th key={key} aria-sort={sort === key ? (dir === 1 ? "ascending" : "descending") : "none"}>
                  <button
                    onClick={() => {
                      order(key);
                      reverse(sort === key ? -dir : key === "symbol" ? 1 : -1);
                    }}
                  >
                    {["Instrument", "Last price", "24h %", "Volume"][i]}{" "}
                    <span aria-hidden="true">{sort === key ? (dir === 1 ? "↑" : "↓") : "↕"}</span>
                  </button>
                </th>
              ))}
              <th>View</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((q) => {
              const { label } = assetInfo(q.classification);
              return <tr key={q.symbol} data-active={symbol === q.symbol}>
                <td>
                  <button
                    aria-label={"Favorite " + q.symbol}
                    aria-pressed={stars.includes(q.symbol)}
                    onClick={() => star(q.symbol)}
                  >
                    ★
                  </button>
                </td>
                <td>
                  <button onClick={() => select(q.symbol)} title={"View chart and news for " + q.symbol}>{q.symbol}</button>
                  <small title={label}>{label}</small>
                </td>
                <td title={q.price}>
                  {priceLabel(q.price,ticks.get(q.symbol))}
                  <small>{quoteDelayed(q.at, now) ? "Delayed" : "Current"}</small>
                </td>
                <td title={q.change === null ? undefined : q.change + "%"}
                    data-move={q.change === null ? 0 : Math.sign(+q.change)}>{changeLabel(q.change)}</td>
                <td title={q.volume ?? undefined}>{volumeLabel(q.volume)}</td>
                <td>
                  <Link href={href(q.symbol)} aria-label={"Chart " + q.symbol}><ArrowUpRight aria-hidden="true" size={16}/></Link>
                </td>
              </tr>;
            })}
          </tbody>
        </table>
        {!filtered.length && <p>No matching markets.</p>}
      </div>
    </div>
  );
}
function ChartResize({ resize }: { resize: (height?: number) => void }) {
  const drag = useRef<{ id: number; start: number; height: number }>();
  const help = "Drag or use arrow keys to resize chart height. Double-click or press Enter to fit.";
  return (
    <button type="button" className="ta-resize" aria-label="Resize chart height" title={help}
      aria-description={help}
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return;
        const canvas = e.currentTarget.parentElement?.querySelector(".ta-canvas");
        if (!canvas) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, start: e.clientY, height: canvas.getBoundingClientRect().height };
      }}
      onPointerMove={e => {
        const start = drag.current;
        if (start?.id === e.pointerId && e.clientY !== start.start)
          resize(start.height + e.clientY - start.start);
      }}
      onLostPointerCapture={() => { drag.current = undefined; }}
      onKeyDown={e => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        const canvas = e.currentTarget.parentElement?.querySelector(".ta-canvas");
        if (canvas) resize(canvas.getBoundingClientRect().height + (e.key === "ArrowUp" ? -24 : 24));
      }}
      onDoubleClick={() => resize()}
      onClick={e => { if (e.detail === 0) resize(); }}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2 14 14 2M7 14l7-7m-2 7 2-2" fill="none" stroke="currentColor" strokeWidth="1.6"/>
      </svg>
    </button>
  );
}

export default function MarketView({
  fixed,
  bot,
  analysis = false,
  screen = false,
  choice,
  instruments,
}: {
  fixed?: string;
  bot?: Report;
  analysis?: boolean;
  screen?: boolean;
  choice?: Choice;
  instruments?: {symbol: string; tick: string}[];
}) {
  const { workspace } = useSessionFoundation(),
    q = useQuotes();
  const now = useQuoteTime(q.data);
  const { session, scope } = workspace.snapshot();
  // Only explicit Market navigation or an instrument selection requests
  // a search. Keep the request on reload, without putting it into shareable URLs.
  const newsScope = screen ? marketNewsScope(workspace.snapshot(), choice) : undefined;
  const prefix = analysis ? "ta.analysis.chart.1." : "ta.chart.1.";
  const key = prefix + JSON.stringify([session?.tenantId, session?.userId, scope?.accountId, scope?.mode]);
  const [prefs, set] = useState(() =>
    read<Pref>(
      key,
      { symbol: "", frame: "5m", stars: [], style: "Candles" },
      (v) =>
        typeof v.symbol === "string" &&
        Array.isArray(v.stars) &&
        v.stars.every((x) => typeof x === "string") &&
        typeof v.frame === "string" &&
        Object.hasOwn(frames, v.frame) &&
        styles.includes(v.style),
    ),
  );
  const { stars, frame, style } = prefs;
  const configKey = key + "." + frame;
  const [drafts, setDrafts] = useState<Record<string, string[] | undefined>>({});
  const [savedStudies, change] = useState(() => settings(configKey, frame));
  const [params, setParams] = useSearchParams();
  const [search, find] = useState(""),
    [filter, query] = useState("");
  const panel = useRef<HTMLElement>(null);
  const analysisSearch = useRef<HTMLInputElement>(null);
  const [full, fullscreen] = useState(false);
  const [chartHeight, setChartHeight] = useState<number>();
  useEffect(() => {
    const sync = () => fullscreen(document.fullscreenElement === panel.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const ticks = useMemo(()=>new Map(instruments?.map(i => [i.symbol, i.tick])),[instruments]);
  const quoteFailure=q.isError&&!(isTransientWorkspaceError(q.error));
  const rows = quoteFailure?[]:q.data?.quotes ?? [],
    selected = params.get("symbol");
  // Shared public feed selection. Fixed bot charts never publish their symbol.
  const cache = useQueryClient();
  const selectionKey = workspace.viewKey("public-chart-symbol");
  const { data: shared } = useQuery<string>({
    queryKey: selectionKey, enabled: false, gcTime: Infinity,
  });
  const symbol = fixed || selected || rows.find(r => r.symbol === shared)?.symbol || rows.find((r) => r.symbol === prefs.symbol)?.symbol || rows[0]?.symbol || "";
  // Snapshot consent before quotes arrive. A quote outage can temporarily
  // unmount the news panel without starting a new visit.
  const preferenceKey = newsScope && choice && marketNewsPreferenceKey(workspace.snapshot(), choice);
  const newsOpening = useMemo(() => newsScope && preferenceKey ?
    {scope: newsScope, preferenceKey, modeAtArrival: newsPreference(preferenceKey)} : undefined,
    [newsScope, preferenceKey, selected]);
  const researchKey = JSON.stringify([selectionKey, symbol, frame]);
  const [requested, analyze] = useState<string>();
  const activeResearch = requested === researchKey;
  // An automatic reveal is temporary until the user explicitly edits visibility.
  const [reveal, setReveal] = useState(false);
  const studies = useMemo(() => activeResearch && reveal
    ? savedStudies.map(s => ({ ...s, on:true })) : savedStudies, [activeResearch, reveal, savedStudies]);
  const allShown = studies.every(s => s.on);
  useEffect(() => {
    if (requested && !activeResearch) analyze(undefined);
  }, [requested, activeResearch]);
  const current = rows.find((x) => x.symbol === symbol);
  const { stream: { delivery } } = useSessionFoundation();
  useEffect(() => {
    delivery.prioritize([symbol, ...stars]);
    return () => delivery.prioritize([]);
  }, [delivery, symbol, stars]);
  function patch(p: Partial<Pref>) {
    const next = { ...prefs, ...p };
    set(next);
    write(key, next);
  }
  function save(items: Study[]) {
    setReveal(false);
    change(items);
    write(configKey, items);
  }
  function star(s: string) {
    patch({ stars: stars.includes(s) ? stars.filter((x) => x !== s) : [...stars, s] });
  }
  function select(next: string) {
    find("");
    if (fixed || next === selected) return;
    const updated = new URLSearchParams(params);
    updated.set("symbol", next);
    setParams(updated, newsScope ? {state: {marketNews: newsScope}} : undefined);
  }
  useEffect(() => {
    if (fixed || !current || !q.isSuccess) return;
    if (shared !== symbol) cache.setQueryData(selectionKey, symbol);
    if (symbol !== prefs.symbol) {
      const next = { ...prefs, symbol };
      set(next);
      write(key, next);
    }
    if (!selected) {
      const updated = new URLSearchParams(params);
      updated.set("symbol", symbol);
      setParams(updated, { replace: true, state: window.history.state });
    }
  }, [fixed, current, selected, symbol, q.isSuccess, params, setParams, prefs, key, shared, cache, selectionKey]);
  const history = useQuery({
    queryKey: workspace.viewKey("bars:" + symbol + ":" + frame),
    queryFn: () => workspace.marketBars(symbol, frame),
    enabled: !!current && !quoteFailure,
    staleTime: 15000,
    retry: 1,
    refetchInterval: 30000,
  });
  const bars = history.isError&&!(isTransientWorkspaceError(history.error))?[]:history.data?.bars ?? [],
    last = bars.at(-1);
  const href = (s: string) =>
    "/analysis?symbol=" + encodeURIComponent(s);
  if (q.isPending || quoteFailure || !rows.length) {
    const state = q.isPending ? "loading" : q.isError ? "error" : "empty";
    return <section className="terminal-panel b16-market ta-market ta-market-state" aria-label="Public TESTNET market" aria-busy={q.isPending}>
      <DataState state={state} retry={!q.isPending ? () => void q.refetch() : undefined}>
        {q.isPending ? "Loading TESTNET market…" : q.isError ? "Public TESTNET quote unavailable." : "No public TESTNET quotes returned in this snapshot."}
      </DataState>
    </section>;
  }
  const favorite = stars.includes(symbol);
  const favoriteLabel = favorite ? "Remove from watchlist" : "Add to watchlist";
  const fullscreenLabel = full ? "Exit fullscreen" : "Fullscreen";
  const matches = rows.filter((x) => x.symbol.toLowerCase().includes(search.trim().toLowerCase()));
  const chartFilters = (
    <div className="ta-row ta-chart-filters">
      <select aria-label="Timeframe" value={frame} onChange={e => {
        const f = e.target.value as Frame;
        setDrafts({});
        patch({ frame: f });
        change(settings(key + "." + f, f));
      }}>
        {Object.keys(frames).map(f => <option key={f}>{f}</option>)}
      </select>
      <select
        aria-label="Chart type"
        value={style}
        onChange={(e) => patch({ style: e.target.value as Style })}
      >
        {styles.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <Popover.Root>
        <Popover.Trigger className="ta-indicators">
          <ChartNoAxesCombined aria-hidden="true" size={15}/> Indicators
        </Popover.Trigger>
        <Popover.Content aria-label="Indicators" className="ta-settings" align={screen ? "center" : "start"}
          sideOffset={6} collisionPadding={12}>
          <div className="ta-row">
            <strong>Indicators · {frame}</strong>
            {analysis && <button type="button" onClick={() => save(studies.map(s => ({...s, on:!allShown})))}>
              {allShown ? "Hide All" : "Show All"}
            </button>}
            <Popover.Close className="ta-end" aria-label="Close indicators"><X size={16}/></Popover.Close>
          </div>
          <div className="ta-row">
            <input
              aria-label="Search indicators"
              placeholder="Search indicators"
              value={filter}
              onChange={(e) => query(e.target.value)}
            />
            <button
              onClick={() => {
                setDrafts({});
                save(defaults(frame));
                query("");
              }}
            >
              Restore defaults
            </button>
          </div>
          {studies.map(
            (s, i) =>
              s.name.toLowerCase().includes(filter.toLowerCase()) && (
                <Editor
                  key={s.name}
                  draft={drafts[s.name]}
                  edit={(values) => setDrafts((old) => ({ ...old, [s.name]: values }))}
                  item={s}
                  save={(v) => save(studies.map((x) => (x === s ? v : x)))}
                  reset={() => save(studies.map((x) => (x === s ? defaults(frame)[i] : x)))}
                />
              ),
          )}
          {!studies.some(s => s.name.toLowerCase().includes(filter.toLowerCase())) &&
            <p role="status">No matching indicators.</p>}
        </Popover.Content>
      </Popover.Root>
    </div>
  );
  const watchActions = !fixed && (
    <div className="ta-row ta-end">
      {analysis && <button className="ta-analyze" aria-pressed={activeResearch} disabled={!last}
        onClick={() => {
          setReveal(!activeResearch);
          analyze(activeResearch ? undefined : researchKey);
          if (!activeResearch && (history.isError || history.isStale)) void history.refetch({cancelRefetch:false});
        }}><ChartNoAxesCombined size={15} aria-hidden="true"/>{activeResearch ? "Hide analysis" : "Analyze"}</button>}
      <button aria-label={favoriteLabel} title={favoriteLabel} aria-pressed={favorite} onClick={() => star(symbol)}>
        <Star size={16} fill={favorite ? "currentColor" : "none"}/>
      </button>
      <Popover.Root>
        <Popover.Trigger aria-label="Watchlist" title="Watchlist"><List size={16}/></Popover.Trigger>
        <Popover.Content className="ta-settings ta-watch" aria-label="Watchlist" align="end"
          sideOffset={6} collisionPadding={12}>
          <div className="ta-row">
            <strong>Watchlist ({stars.length})</strong>
            <Popover.Close className="ta-end" aria-label="Close watchlist"><X size={16}/></Popover.Close>
          </div>
          {!stars.length && <p>Star an instrument to add it here.</p>}
          {stars.map(s => {
            const row = rows.find(x => x.symbol === s);
            return <Popover.Close key={s} onClick={() => select(s)}>
              {s}　{row ? priceLabel(row.price,ticks.get(s)) : "—"}
              {quoteDelayed(row?.at ?? 0, now) ? " · Delayed" : ""}
            </Popover.Close>;
          })}
        </Popover.Content>
      </Popover.Root>
    </div>
  );
  return (
    <section ref={panel} className={"terminal-panel b16-market ta-market" + (screen ? " ta-split" : "")}
      data-sized={!full && chartHeight !== undefined || undefined}>
      {screen && <Screener {...{ rows, now, stars, star, select, href, symbol, ticks }} />}
      <div className="ta-inner">
        <div className={analysis ? "ta-chart-head ta-analysis-head" : "ta-chart-head"}>
          <div className="ta-row">
            <strong>Delta India · Public TESTNET</strong>
            {!fixed && !screen && (
              <>
                <div className={analysis ? "ta-analysis-search" : undefined}>
                  <input
                    ref={analysis ? analysisSearch : undefined}
                    type="search"
                    aria-label="Search instruments"
                    aria-describedby={analysis && search.trim() && !matches.length ? "ta-analysis-no-match" : undefined}
                    placeholder="Find instrument"
                    value={search}
                    onChange={(e) => find(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && matches.length) select(matches[0].symbol);
                    }}
                  />
                  {analysis && search.trim() && <button type="button" aria-label="Clear instrument search" onClick={() => {find("");analysisSearch.current?.focus();}}><X size={14} aria-hidden="true"/></button>}
                </div>
                <select aria-label="Chart instrument" value={symbol} onChange={(e) => select(e.target.value)}>
                  {(!current || !matches.includes(current)) && <option value={symbol}>{symbol}</option>}
                  {matches.map((x) => (
                    <option key={x.symbol}>{x.symbol}</option>
                  ))}
                </select>
                {analysis && search.trim() && !matches.length && <small id="ta-analysis-no-match" role="status" className="ta-analysis-search-status">No matching instruments. The current chart remains unchanged.</small>}
              </>
            )}
            {analysis && current && chartFilters}
          </div>
          {analysis && current && watchActions}
          {!analysis && !fixed && <Link href={href(symbol)}>Full chart <ArrowUpRight aria-hidden="true" size={14}/></Link>}
          {document.fullscreenEnabled && (
            <button title={fullscreenLabel} aria-label={fullscreenLabel}
              onClick={() => void (full ? document.exitFullscreen() : panel.current!.requestFullscreen()).catch(() => {})}>
              {full ? <Minimize size={16}/> : <Maximize size={16}/>}
            </button>
          )}
        </div>
        {(screen || analysis) && <p className="ta-market-source-note">Public reference data · Display only · No broker connection required.{choice?.mode==="paper" && " PAPER simulations use separate virtual instruments."}</p>}
        {!current ? (
          <p role="alert">{symbol} unavailable in the authorized feed.</p>
        ) : (
          <>
            <div className="ta-row ta-summary">
              <h2 title={current.price}>
                {symbol}　{priceLabel(current.price,ticks.get(symbol))}
              </h2>
              <p className="ta-quote">
                <span>{current.transport === "websocket" ? "WS" : "REST"} · {new Date(current.at).toISOString().slice(11, 19)} UTC</span>
                <span>24h <span data-move={current.change === null ? 0 : Math.sign(+current.change)} title={current.change ?? undefined}>{changeLabel(current.change)}</span></span>
                <span>Vol <span title={current.volume ?? undefined}>{volumeLabel(current.volume)}</span></span>
                <span className="ta-age" data-delayed={q.isError||quoteDelayed(current.at, now)}>{q.isError?"Refresh failed":quoteDelayed(current.at, now) ? "Stale quote" : "Current"}</span>
              </p>
            </div>
            {!analysis && <div className="ta-row ta-tools">{chartFilters}{watchActions}</div>}
            {history.isPending ? (
              <div className="ta-chart-placeholder" role="status">Loading candles…</div>
            ) : history.isError && !last ? (
              <div className="ta-chart-placeholder" role="alert">History unavailable. Retrying automatically.</div>
            ) : !last ? (
              <div className="ta-chart-placeholder">No closed candles</div>
            ) : (
              <>
                <Suspense fallback={<div className="ta-chart-placeholder" role="status">Loading chart…</div>}>
                  <HistoryPlot
                    key={JSON.stringify([key, symbol, frame, bot?.id, bot?.instrumentId])}
                    {...{ symbol, frame, bars, studies, style, large: analysis }}
                    research={analysis && activeResearch} failed={history.isError} tick={ticks.get(symbol)}
                    height={full ? undefined : chartHeight}
                    bot={fixed === symbol && bot?.symbol === symbol ? bot : undefined}
                    step={frames[frame]}
                  />
                </Suspense>
                {analysis ? (history.isError || Math.max(Date.now(), now)/1000 - last.time >= frames[frame]*2) &&
                  <small role="status">{history.isError ? "Refresh failed · Last known history" : "Stale history"}</small>
                  : <small>
                  {history.isError && "Refresh failed · Last known · "}Last closed · O {last.open}　H {last.high}　L {last.low}　C {last.close}　V <span title={last.volume ?? undefined}>{volumeLabel(last.volume)}</span>{" "}
                  {Math.max(Date.now(), now) / 1000 - last.time > frames[frame] * 2 ? " · Stale history" : ""}{" "}
                </small>}
              </>
            )}
            {bot && (
              <p>
                Only timed journal fills matching this contract and candle window are marked. Stop and target
                settings do not confirm active prices.
              </p>
            )}
          </>
        )}
      </div>
      {analysis && current && last && !full && <ChartResize resize={height =>
        setChartHeight(height === undefined ? undefined : Math.max(200, Math.round(height)))} />}
      {screen && choice && <MarketIntelligence newsOpening={newsOpening} choice={choice} symbol={current?.symbol} frame={frame} />}
    </section>
  );
}
