import { SentimentGauges } from "./sentiment-gauges";
import { MarketSettings } from "./market-settings";
import { markOpened, publicMarketSource, requestedNews, sentimentFrameKey, type NewsOpening } from "./market-news-navigation";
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
const utc = (value: string | number) => !Number.isFinite(new Date(value).getTime()) ? "Time unavailable" : new Date(value).toISOString().slice(0, 19).replace("T", " ") + " UTC";

function localObservation(value: number) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleString(undefined, { timeZoneName: "short" })
    : "Time unavailable";
}

export function intelligenceRequest(choice: Choice, symbol: string | undefined, frame: Frame) {
  const source = publicMarketSource(choice);
  if (!source || !symbol) return;
  return { ...source, symbol, frame } as const;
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
    case 403: return "Access denied. Approved market intelligence rights are not available for this workspace, instrument or timeframe. The public chart is still available. Ask your workspace administrator about coverage.";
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
type PanelOpening = NewsOpening & { enabledHere: boolean };
type Search = (signal: AbortSignal) => Promise<NewsEvidence>;

type NewsProps = { data?: Evidence; message?: string; search?: Search; opening?: PanelOpening };

// A frame change temporarily clears the technical query. Keep the current
// display mounted within its authorized scope, including its search attribution.
function ScopedNews({ updatedAt, ...props }: NewsProps & { updatedAt?: number; frame: Frame }) {
  const { data } = props;
  const [previous, setPrevious] = useState<{ revision: Evidence["revision"]; feed?: Evidence; received: number }>();
  useEffect(() => {
    if (!data) return;
    setPrevious({
      revision: data.revision,
      received: updatedAt ?? 0,
      feed: data.news.state === "available" && !data.news.grounding ? data : undefined,
    });
  }, [data, updatedAt]);
  const feed = previous?.feed;
  const retained = !data && feed && reusableFeed(feed, previous.received) ? feed : undefined;
  useEffect(() => {
    if (data || !previous?.feed) return;
    return watchFeedExpiry(previous.feed, previous.received,
      () => setPrevious(current => current === previous ? {...current, feed: undefined} : current));
  }, [data, previous]);
  return <NewsPanel key={data?.revision ?? previous?.revision} {...props} data={data ?? retained} bridging={!data}/>;
}

function NewsPanel({ data, message, search, opening, bridging, frame }: NewsProps & { bridging: boolean; frame: Frame }) {
  // This is transient display state. Never give the search answer to QueryClient.
  const active = useRef<AbortController>();
  const panel = useRef<HTMLElement>(null);
  const [result, show] = useState<NewsEvidence & { received: number; frame: Frame }>();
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
      show({ news, availability, asOf, revision, received: Date.now(), frame });
      setError(undefined);
    } catch (cause) {
      if (!task.signal.aborted) { show(undefined); setError(failure(cause)); }
    } finally {
      if (active.current === task) { active.current = undefined; setPending(false); }
    }
  }
  useEffect(() => {
    if (!opening || !requestedNews(opening, opening.enabledHere)) return;
    const start = () => {
      if (document.visibilityState !== "visible" || !panel.current?.getClientRects().length ||
          !requestedNews(opening, opening.enabledHere)) return;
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
  }, [opening, data, search]);

  // Explicit search may return independently licensed article cards instead
  // of grounding. Apply the same time limits to those during a frame bridge,
  // without clearing a transient grounded answer or its required attribution.
  const bridgingArticle = (bridging || result?.frame !== frame) && result?.news.state === "available" && !result.news.grounding;
  useEffect(() => {
    if (!bridgingArticle || !result) return;
    return watchFeedExpiry(result, result.received, () => show(current => current === result ? undefined : current));
  }, [bridgingArticle, result]);
  const displayed = bridgingArticle && result && !reusableFeed(result, result.received) ? undefined : result;
  const newerFeed = data && displayed && data.asOf > displayed.asOf && data.news.state !== "unavailable";
  const evidence = !displayed?.news.grounding && newerFeed ? data : displayed ?? data;
  const news = evidence?.news;
  return <section ref={panel} className="ws-panel ta-news-panel" aria-busy={pending}>
    <div className="ta-intelligence-heading">
      <h2>Market news</h2>
      {search && <RetryControl pending={pending} onClick={() => {
        if (opening) markOpened(opening.scope);
        void requestNews();
      }}
        newsLabel={pending ? "Searching…" : error || displayed?.news.state === "unavailable" ? "Retry news" : "Search news"}/>}
    </div>
    {error && <p role="status">{error}</p>}
    {pending && news?.state === "unavailable" ? <p role="status">Searching for recent news…</p> : news?.grounding ? (
      <>
        <small className="ta-news-observation">AI overview · Google Search · {news.observedAt === null ? "Observation time unavailable" : "Observed " + utc(news.observedAt)}</small>
        <GroundedAnswer answer={news.grounding}/>
      </>
    ) : news && news.state !== "unavailable" ? <>
        <small>{news.source} · {news.observedAt === null ? "Observation time unavailable" : "Observed " + utc(news.observedAt)}</small>
        <strong>News sentiment · {news.overallSentiment ?? "Unclassified"}</strong>
        {news.items.length > 0 && !news.overallSentiment && evidence?.availability?.ai &&
          <small>{explanation(evidence.availability.ai, "AI analysis")}</small>}
        {news.state === "empty" ? <p>No matching recent articles.</p> :
          <NewsCards stories={news.items}/>}
      </> : !displayed && search && !message && data?.availability?.news === "grounding_display_required" ?
        <p>Choose Search news for recent coverage from Google Search.</p> :
        <p>{message ?? explanation(evidence?.availability?.news, "News") ?? "Verified news unavailable for this instrument."}</p>}
  </section>;
}

type Timeframe = Frame | "chart";
type FrameControl = { chart: Frame; value: Timeframe; change: (value: Timeframe) => void; unsaved: boolean };

function savedFrame(key?: string): Timeframe {
  try {
    const value = key && localStorage.getItem(key);
    if (value && Object.hasOwn(frames, value)) return value as Frame;
  } catch { /* Storage may be disabled. */ }
  return "chart";
}

export function IntelligencePanels({ data, updatedAt, message, frame, scope, search, control, opening }: {
  data?: Evidence; updatedAt?: number; message?: string; frame: Frame; scope?: string; search?: Search; control?: FrameControl; opening?: PanelOpening;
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
            <option value="chart" aria-label={`Follow chart · ${control.chart}`}>↻ {control.chart}</option>
            {Object.keys(frames).map(f => <option key={f}>{f}</option>)}
          </select>
          <ChevronDown size={14} aria-hidden="true"/>
        </label>}
      </div>
      {control?.unsaved && <small role="status">Timeframe changed for this view only. Browser storage is unavailable.</small>}
      {tech ? <SentimentGauges technical={tech} observed={localObservation(tech.observedAt)} stale={data?.technicalState === "stale" || Date.now() >= deadline}/> : <p>{message ?? explanation(data?.availability?.technical, "Technical analysis") ?? "Insufficient qualified technical evidence."}</p>}
    </section>
    <ScopedNews key={scope} frame={frame} updatedAt={updatedAt} data={data} message={message} search={search} opening={opening}/>
  </div>;
}

// Reuse only short-lived, independently licensed articles on a return visit.
// Never extend the server's 15-minute observation or 48-hour publication window.
const returnWindow = 30_000;
const observationWindow = 900_000;
const publicationWindow = 48 * 3600_000;
function feedExpiry(data: Pick<Evidence, "news">, updated: number) {
  const observedExpiry = data.news.observedAt === null ? 0 : data.news.observedAt + observationWindow;
  return data.news.items.reduce((earliest, item) => Math.min(earliest, Date.parse(item.publishedAt) + publicationWindow),
    Math.min(updated + returnWindow, observedExpiry));
}
export function reusableFeed(data: Pick<Evidence, "news"> | undefined, updated: number, now = Date.now()) {
  if (!data) return false;
  const news = data.news;
  return now >= updated && news.state === "available" && !news.grounding &&
    news.observedAt !== null && now >= news.observedAt && news.items.length > 0 &&
    news.items.every(item => now >= Date.parse(item.publishedAt)) &&
    now < feedExpiry(data, updated);
}

function watchFeedExpiry(feed: Pick<Evidence, "news">, received: number, onExpire: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const expire = () => {
    clearTimeout(timer);
    // Recheck the clock on wake, including after background throttling.
    const now = Date.now();
    if (!reusableFeed(feed, received, now)) {
      onExpire();
      return;
    }
    timer = setTimeout(expire, feedExpiry(feed, received) - now);
  };
  expire();
  document.addEventListener("visibilitychange", expire);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", expire);
  };
}

type IntelligenceProps = { choice: Choice; symbol?: string; frame: Frame; newsOpening?: NewsOpening };

export function MarketIntelligence(props: IntelligenceProps) {
  const { workspace } = useSessionFoundation();
  const key = sentimentFrameKey(workspace.snapshot(), props.choice);
  return <ScopedIntelligence key={key} {...props} frameKey={key}/>;
}

function ScopedIntelligence({ choice, symbol, frame: chart, newsOpening, frameKey }: IntelligenceProps & { frameKey?: string }) {
  const { workspace } = useSessionFoundation();
  const [settingsFor, setSettingsFor] = useState<NewsOpening>();
  const [enabledFor, setEnabledFor] = useState<NewsOpening>();
  const [value, setValue] = useState<Timeframe>(() => savedFrame(frameKey));
  const [unsaved, setUnsaved] = useState(false);
  function change(next: Timeframe) {
    setValue(next);
    if (!frameKey) return;
    try {
      localStorage.setItem(frameKey, next);
      setUnsaved(false);
    } catch {
      setUnsaved(true);
    }
  }
  const frame = value === "chart" ? chart : value;
  const request = intelligenceRequest(choice, symbol, frame);
  const accountScope = [...workspace.viewKey("market-intelligence"), choice.mode, choice.id, choice.accountId];
  const queryKey = [...accountScope, request];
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
  if (!request) return <p className="ta-intelligence">Select an instrument from the public Delta India TESTNET feed for intelligence.</p>;
  const data = query.isError || rechecking ? undefined : query.data;
  const blocked = query.isError || data?.availability?.news === "permission_denied" ||
    data?.availability?.ai === "permission_denied";
  const settingsOpen = !!newsOpening && settingsFor === newsOpening;
  const opening = newsOpening && (data || query.isError) ? {...newsOpening, enabledHere: enabledFor === newsOpening} : undefined;
  return <section className="ta-intelligence">
    <div className="ta-intelligence-heading">
      <h2>{symbol} · Delta India TESTNET</h2>
      <div className="ta-intelligence-actions">
        {query.isError && <RetryControl pending={query.isFetching} onClick={() => void query.refetch()}/>}
        {newsOpening && !accessDenied(query.error) && <MarketSettings key={newsOpening.scope} preferenceKey={newsOpening.preferenceKey}
          open={settingsOpen} setOpen={open => setSettingsFor(open ? newsOpening : undefined)}
          onEnable={enabled => setEnabledFor(enabled ? newsOpening : undefined)}/>}
      </div>
    </div>
    <IntelligencePanels control={{ chart, value, change, unsaved }} scope={JSON.stringify([accountScope, request.provider, request.environment, symbol, blocked, newsOpening?.scope])} opening={settingsOpen ? undefined : opening}
      search={!blocked && data ? signal => workspace.getMarketIntelligence(request, signal, "google-search-v2") : undefined}
      frame={frame} data={data} updatedAt={query.dataUpdatedAt}
      message={query.isError ? failure(query.error) : query.isPending || rechecking ? "Loading evidence…" : undefined}/>
  </section>;
}
