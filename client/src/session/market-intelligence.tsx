import { markOpened, newsPreference, requestedNews, type NewsOpening, type NewsPreference } from "./market-news-navigation";
import { NewsCards } from "./news-cards";
import * as Tooltip from "@radix-ui/react-tooltip";
import { ChevronDown, Clock3, RefreshCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { components } from "../api/futures.generated";
import { useSessionFoundation } from "./provider";
import type { Choice } from "./workspace-selection";
import { canDisplaySearch, GroundedAnswer } from "./grounded-answer";
import { useEffect, useMemo, useRef, useState } from "react";
import { frames, type Frame } from "./studies";

type Evidence = components["schemas"]["MarketIntelligence"];
const zones = ["Strong Bearish", "Bearish", "Neutral", "Bullish", "Strong Bullish"] as const;
const utc = (value: string | number) => !Number.isFinite(new Date(value).getTime()) ? "Time unavailable" : new Date(value).toISOString().slice(0, 19).replace("T", " ") + " UTC";

function localObservation(value: number) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleString(undefined, { timeZoneName: "short" })
    : "Time unavailable";
}

export function intelligenceRequest(choice: Choice, symbol: string | undefined, frame: Frame) {
  if (choice.mode !== "testnet" || choice.provider !== "delta-india" || !symbol) return;
  return { provider: choice.provider, environment: "india-testnet", symbol, frame } as const;
}

type Reason = NonNullable<Evidence["availability"]>["technical"] | NonNullable<Evidence["availability"]>["news"];
function explanation(reason: Reason | undefined, panel: "Technical analysis" | "News" | "AI analysis") {
  switch (reason) {
    case "grounding_display_required": return "Google Search display is not enabled for this workspace.";
    case "grounding_evidence_missing": return "Google Search returned insufficient verifiable sources or attribution evidence.";
    case "permission_denied": return panel + " is outside the approved data rights.";
    case "missing_configuration": return panel + " is not configured for this source.";
    case "insufficient_candles": return "More consecutive closed candles are required for this timeframe.";
    case "unsupported_instrument": return panel + " is unavailable for this type of instrument.";
    case "budget_exhausted": return "AI request budget unavailable. Headlines may still be available.";
    case "upstream_failure": return panel + " provider temporarily unavailable.";
    case "no_evidence": return "No verified " + panel.toLowerCase() + " evidence.";
  }
}

export function accessDenied(error: unknown) {
  return (error as {status?: number})?.status === 403;
}

function failure(error: unknown) {
  switch ((error as {status?: number})?.status) {
    case 403: return "Access denied. Check this workspace’s data permissions for the instrument and timeframe.";
    case 422: return "Unsupported selection. Choose another instrument or timeframe.";
    case 429: return "Request limit reached. Please wait before retrying.";
    case 503: return "Market data provider or service temporarily unavailable.";
    default: return "Could not verify market intelligence.";
  }
}

function RetryControl({ pending, onClick, newsLabel }: { pending: boolean; onClick: () => void; newsLabel?: string }) {
  const label = newsLabel ?? "Retry intelligence";
  return <Tooltip.Provider delayDuration={250}>
  <Tooltip.Root>
    <Tooltip.Trigger asChild>
      <button className={newsLabel ? "ta-search-news" : undefined} type="button" aria-label={label} disabled={pending}
        onClick={onClick}>
        <RefreshCw size={16} aria-hidden="true" />{newsLabel}
      </button>
    </Tooltip.Trigger>
    <Tooltip.Content className="ta-retry-tip" align="end" sideOffset={6}>
      {label}
    </Tooltip.Content>
  </Tooltip.Root>
</Tooltip.Provider>;
}

type NewsEvidence = Pick<Evidence, "availability" | "news" | "asOf" | "revision">;
type Search = (signal: AbortSignal) => Promise<NewsEvidence>;

function NewsPanel({ data, message, search, opening }: { data?: Evidence; message?: string; search?: Search; opening?: NewsOpening }) {
  // This is transient display state. Never give the search answer to QueryClient.
  const active = useRef<AbortController>();
  const panel = useRef<HTMLElement>(null);
  const enabledHere = useRef(false);
  const preferenceKey = opening?.preferenceKey;
  const [automatic, setAutomatic] = useState(() => preferenceKey ? newsPreference(preferenceKey) : undefined);
  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    if (!preferenceKey) return;
    const sync = (event: StorageEvent) => {
      if (event.key === preferenceKey || event.key === null) {
        enabledHere.current = false;
        setAutomatic(newsPreference(preferenceKey));
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [preferenceKey]);

  function choosePreference(value: NewsPreference) {
    if (!preferenceKey) return;
    try {
      localStorage.setItem(preferenceKey, value);
      enabledHere.current = value === "on";
      setAutomatic(value);
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }
  const [result, show] = useState<NewsEvidence>();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  useEffect(() => {
    const cancel = () => { active.current?.abort(); active.current = undefined; };
    const clear = () => { cancel(); show(undefined); setError(undefined); setPending(false); };
    window.addEventListener("pagehide", clear);
    return () => { cancel(); window.removeEventListener("pagehide", clear); };
  }, []);

  async function requestNews() {
    if (!search || active.current) return;
    if (!canDisplaySearch()) {
      setError("This browser cannot safely display Google Search Suggestions.");
      return;
    }
    const task = new AbortController();
    active.current = task;
    setPending(true);
    try {
      const { news, availability, asOf, revision } = await search(task.signal);
      if (task.signal.aborted) return;
      if (revision !== data?.revision) {
        show(undefined);
        setError("Instrument revision changed. Wait for the latest market data and retry.");
        return;
      }
      show({ news, availability, asOf, revision });
      setError(undefined);
    } catch (cause) {
      if (!task.signal.aborted) { show(undefined); setError(failure(cause)); }
    } finally {
      if (active.current === task) { active.current = undefined; setPending(false); }
    }
  }
  useEffect(() => {
    if (!opening || !requestedNews(opening, enabledHere.current)) return;
    const start = () => {
      if (document.visibilityState !== "visible" || !panel.current?.getClientRects().length ||
          !requestedNews(opening, enabledHere.current)) return;
      markOpened(opening.scope);
      if (data?.availability?.news === "grounding_display_required" && data.news.state === "unavailable" && search) {
        void requestNews();
      }
    };
    // Defer until mounted so development StrictMode cleanup can cancel the first pass.
    const timer = window.setTimeout(start, 0);
    document.addEventListener("visibilitychange", start);
    document.addEventListener("fullscreenchange", start);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", start);
      document.removeEventListener("fullscreenchange", start);
    };
  }, [opening, data, search, automatic]);

  const newerFeed = data && result && data.asOf > result.asOf && data.news.state !== "unavailable";
  const evidence = !result?.news.grounding && newerFeed ? data : result ?? data;
  const news = evidence?.news;
  return <section ref={panel} className="ws-panel" aria-busy={pending}>
    <div className="ta-intelligence-heading">
      <h2>Market news</h2>
      {search && <RetryControl pending={pending} onClick={() => {
        if (opening) markOpened(opening.scope);
        void requestNews();
      }}
        newsLabel={pending ? "Searching…" : error || result?.news.state === "unavailable" ? "Retry news" : "Search news"}/>}
    </div>
    {preferenceKey && <div className="ta-news-preference">
      <label>
        Automatically load market news
        <select value={automatic} onChange={event => choosePreference(event.target.value as NewsPreference)}>
          <option value="on">Every visit and reload</option>
          <option value="navigation">Markets &amp; news navigation</option>
          <option value="off">Manual only</option>
        </select>
      </label>
      <small>{automatic === "on" ? "Includes fresh links and future sign-ins on this browser." :
        automatic === "off" ? "Only Search news starts a Google search." :
        "Search when opening Markets & news, choosing an instrument or reloading a requested view."} Google Search uses the workspace AI budget.</small>
      {saveFailed && <small role="status">Couldn’t save this preference. Check browser storage settings.</small>}
    </div>}
    {error && <p role="status">{error}</p>}
    {pending && news?.state === "unavailable" ? <p role="status">Searching for recent news…</p> : news?.grounding ? <>
      <small>Gemini · Google Search · Observed {news.observedAt === null ? "time unavailable" : utc(news.observedAt)}</small>
      <GroundedAnswer answer={news.grounding}/>
    </> : news && news.state !== "unavailable" ? <>
        <small>{news.source} · {news.observedAt === null ? "Observation time unavailable" : "Observed " + utc(news.observedAt)}</small>
        <strong>News sentiment · {news.overallSentiment ?? "Unclassified"}</strong>
        {news.items.length > 0 && !news.overallSentiment && evidence?.availability?.ai &&
          <small>{explanation(evidence.availability.ai, "AI analysis")}</small>}
        {news.state === "empty" ? <p>No matching recent articles.</p> :
          <NewsCards stories={news.items}/>}
      </> : !result && search && !message && data?.availability?.news === "grounding_display_required" ?
        <p>Choose Search news for recent coverage from Google Search.</p> :
        <p>{message ?? explanation(evidence?.availability?.news, "News") ?? "Verified news unavailable for this instrument."}</p>}
  </section>;
}

type Timeframe = Frame | "chart";
type FrameControl = { chart: Frame; value: Timeframe; change: (value: Timeframe) => void };

function SentimentGauge({ technical, stale }: { technical: NonNullable<Evidence["technical"]>; stale: boolean }) {
  const { classification, bearish, neutral, bullish } = technical;
  const position = zones.indexOf(classification);
  return <div className="ta-sentiment-reading">
    <div className="ta-dial">
      <svg viewBox="0 0 220 118" role="meter" aria-label="Technical sentiment" aria-valuemin={1}
        aria-valuemax={zones.length} aria-valuenow={position + 1} aria-valuetext={classification}>
        <g transform="translate(110 108)">
          {zones.map((zone, index) => <path key={zone} data-selected={index === position}
            transform={`rotate(${(index - 2) * 36})`} d="M -26.46 -92.28 A 96 96 0 0 1 26.46 -92.28"
            fill="none" strokeWidth={index === position ? 16 : 12} />)}
          <g fill="var(--astra-ink)" transform={`rotate(${(position - 2) * 36})`}>
            <path d="M -4 0 L 0 -83 L 4 0 Z"/>
            <circle r="8"/><circle r="3" fill="var(--astra-panel)"/>
          </g>
        </g>
      </svg>
      <strong>{classification}{stale && " · Stale"}</strong>
      <small>Observed {localObservation(technical.observedAt)}</small>
    </div>
    <div className="ta-votes">
      <span>{bearish} bearish</span><span>{neutral} neutral</span><span>{bullish} bullish</span>
    </div>
  </div>;
}

export function IntelligencePanels({ data, message, frame, scope, search, control, opening }: {
  data?: Evidence; message?: string; frame: Frame; scope?: string; search?: Search; control?: FrameControl; opening?: NewsOpening;
}) {
  const tech = data?.technicalState !== "unavailable" && data?.technical;
  const deadline = tech ? tech.observedAt + frames[frame] * 1000 + 2000 : 0;
  const [, tick] = useState(0);
  useEffect(() => {
    const remaining = deadline - Date.now();
    if (remaining <= 0 || remaining > 86402000) return;
    const timer = setTimeout(() => tick(n => n + 1), remaining + 1);
    return () => clearTimeout(timer);
  }, [deadline]);
  return <div className="ws-grid ta-intelligence">
    <section className="ws-panel ta-sentiment">
      <div className="ta-sentiment-heading">
        <h2>Technical sentiment</h2>
        {control && <label className="ta-sentiment-frame">
          <Clock3 size={14} aria-hidden="true"/>
          <select aria-label="Sentiment timeframe" value={control.value}
            onChange={event => control.change(event.target.value as Timeframe)}>
            <optgroup label="Auto">
              <option value="chart">{control.chart}</option>
            </optgroup>
            <optgroup label="Fixed">
              {Object.keys(frames).map(f => <option key={f}>{f}</option>)}
            </optgroup>
          </select>
          <ChevronDown size={14} aria-hidden="true"/>
        </label>}
      </div>
      {tech ? <SentimentGauge technical={tech} stale={data?.technicalState === "stale" || Date.now() >= deadline}/> : <p>{message ?? explanation(data?.availability?.technical, "Technical analysis") ?? "Insufficient qualified technical evidence."}</p>}
    </section>
    <NewsPanel key={scope} data={data} message={message} search={search} opening={opening}/>
  </div>;
}

// Reuse only short-lived, independently licensed articles on a return visit.
// Never extend the server's 15-minute observation or 48-hour publication window.
const returnWindow = 30_000;
export function reusableFeed(data: Evidence | undefined, updated: number, now = Date.now()) {
  const news = data?.news;
  return now >= updated && now - updated < returnWindow && news?.state === "available" &&
    !news.grounding && news.observedAt !== null && now >= news.observedAt &&
    now - news.observedAt < 900_000 && news.items.length > 0 && news.items.every(item => {
      const age = now - Date.parse(item.publishedAt);
      return age >= 0 && age < 48 * 3600_000;
    });
}

export function MarketIntelligence({ choice, symbol, frame: chart, newsOpening }: { choice: Choice; symbol?: string; frame: Frame; newsOpening?: NewsOpening }) {
  const { workspace } = useSessionFoundation();
  const [value, change] = useState<Timeframe>("chart");
  const frame = value === "chart" ? chart : value;
  const request = intelligenceRequest(choice, symbol, frame);
  const queryKey = [...workspace.viewKey("market-intelligence"), choice.mode, choice.id, choice.accountId, request];
  const query = useQuery<Evidence>({
    queryKey,
    enabled: q => !!request && !accessDenied(q.state.error),
    queryFn: ({signal}) => workspace.getMarketIntelligence({...request!, availability:"v2"}, signal),
    gcTime: returnWindow,
    staleTime: q => reusableFeed(q.state.data, q.state.dataUpdatedAt) ? returnWindow : 0,
    refetchOnWindowFocus: q => Date.now() - q.state.dataUpdatedAt >= returnWindow,
    refetchInterval: q => accessDenied(q.state.error) ? false : 60000, retry: false,
  });
  // Evaluate reuse on arrival only. Aging past the return window must not
  // clear a mounted view while the normal refresh schedule is running.
  const rechecking = useMemo(() => query.isFetchedAfterMount === false && !reusableFeed(query.data, query.dataUpdatedAt),
    [query.isFetchedAfterMount, query.data, query.dataUpdatedAt]);
  if (!request) return <p className="ta-intelligence">Select a supported Delta India TESTNET instrument for intelligence.</p>;
  const data = query.isError || rechecking ? undefined : query.data;
  const blocked = query.isError || data?.availability?.news === "permission_denied" ||
    data?.availability?.ai === "permission_denied";
  const opening = data || query.isError ? newsOpening : undefined;
  return <section className="ta-intelligence">
    <div className="ta-intelligence-heading">
      <h2>{symbol} · Delta India TESTNET</h2>
      {query.isError && <RetryControl pending={query.isFetching} onClick={() => void query.refetch()}/>}
    </div>
    <IntelligencePanels control={{ chart, value, change }} scope={JSON.stringify([queryKey, data?.revision, blocked, opening?.scope])} opening={opening}
      search={!blocked && data ? signal => workspace.getMarketIntelligence(request, signal, "google-search-v2") : undefined}
      frame={frame} data={data}
      message={query.isError ? failure(query.error) : query.isPending || rechecking ? "Loading evidence…" : undefined}/>
  </section>;
}
