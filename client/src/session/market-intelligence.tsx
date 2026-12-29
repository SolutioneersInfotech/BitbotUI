import * as Tooltip from "@radix-ui/react-tooltip";
import { RefreshCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { components } from "../api/futures.generated";
import { useSessionFoundation } from "./provider";
import type { Choice } from "./workspace-selection";
import { useEffect, useState } from "react";
import { frames, type Frame } from "./studies";

type Evidence = components["schemas"]["MarketIntelligence"];
const zones = ["Strong Bearish", "Bearish", "Neutral", "Bullish", "Strong Bullish"] as const;
const utc = (value: string | number) => !Number.isFinite(new Date(value).getTime()) ? "Time unavailable" : new Date(value).toISOString().slice(0, 19).replace("T", " ") + " UTC";

export function intelligenceRequest(choice: Choice, symbol: string | undefined, frame: Frame) {
  if (choice.mode !== "testnet" || choice.provider !== "delta-india" || !symbol) return;
  return { provider: choice.provider, environment: "india-testnet", symbol, frame } as const;
}

type Reason = NonNullable<Evidence["availability"]>["technical"];
function explanation(reason: Reason | undefined, panel: "Technical analysis" | "News" | "AI analysis") {
  switch (reason) {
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

export function IntelligencePanels({ data, message, frame }: { data?: Evidence; message?: string; frame: Frame }) {
  const tech = data?.technicalState !== "unavailable" && data?.technical;
  const news = data?.news;
  const deadline = tech ? tech.observedAt + frames[frame] * 1000 + 2000 : 0;
  const [, tick] = useState(0);
  useEffect(() => {
    const remaining = deadline - Date.now();
    if (remaining <= 0 || remaining > 86402000) return;
    const timer = setTimeout(() => tick(n => n + 1), remaining + 1);
    return () => clearTimeout(timer);
  }, [deadline]);
  return <div className="ws-grid ta-intelligence">
    <section className="ws-panel">
      <h2>Technical sentiment · {frame}</h2>
      {tech ? <>
        <strong>{tech.classification} {(data?.technicalState === "stale" || Date.now() >= deadline) && "· Stale"}</strong>
        <div className="ta-zones" aria-hidden="true">
          {zones.map(zone => <span key={zone} data-selected={tech.classification === zone}/>)}
        </div>
        <div className="ta-votes"><span>{tech.bearish} bearish</span><span>{tech.neutral} neutral</span><span>{tech.bullish} bullish</span></div>
        <small>{data?.algorithm} · Observed {utc(tech.observedAt)}</small>
      </> : <p>{message ?? explanation(data?.availability?.technical, "Technical analysis") ?? "Insufficient qualified technical evidence."}</p>}
    </section>
    <section className="ws-panel">
      <h2>Market news</h2>
      {news && news.state !== "unavailable" ? <>
        <small>{news.source} · {news.observedAt === null ? "Observation time unavailable" : "Observed " + utc(news.observedAt)}</small>
        <strong>News sentiment · {news.overallSentiment ?? "Unclassified"}</strong>
        {news.items.length > 0 && !news.overallSentiment && data?.availability?.ai &&
          <small>{explanation(data.availability.ai, "AI analysis")}</small>}
        {news.state === "empty" ? <p>No matching recent articles.</p> : news.items.map(item =>
          <article key={item.url}>
            <small>{item.source} · {utc(item.publishedAt)}</small>
            <a className="ws-link" href={item.url} target="_blank" rel="noopener noreferrer">{item.title} ↗</a>
            <small>{item.sentiment ?? "Unclassified"} · {item.impact ? item.impact + " estimated impact" : "Impact unavailable"} · {item.category ?? "Uncategorized"}</small>
            {item.summary && <p>{item.summary}</p>}
          </article>)}
      </> : <p>{message ?? explanation(data?.availability?.news, "News") ?? "Verified news unavailable for this instrument."}</p>}
    </section>
  </div>;
}

export function MarketIntelligence({ choice, symbol, frame }: { choice: Choice; symbol?: string; frame: Frame }) {
  const { workspace } = useSessionFoundation();
  const request = intelligenceRequest(choice, symbol, frame);
  const query = useQuery<Evidence>({
    queryKey: [...workspace.viewKey("market-intelligence"), choice.mode, choice.id, choice.accountId, request],
    enabled: q => !!request && !accessDenied(q.state.error),
    queryFn: ({signal}) => workspace.getMarketIntelligence(request!, signal),
    staleTime: 30000, refetchInterval: q => accessDenied(q.state.error) ? false : 60000, retry: false, gcTime: 0,
  });
  if (!request) return <p className="ta-intelligence">Select a supported Delta India TESTNET instrument for intelligence.</p>;
  return <section className="ta-intelligence">
    <div className="ta-intelligence-heading">
      <h2>{symbol} · Delta India TESTNET</h2>
      {query.isError && <Tooltip.Provider delayDuration={250}>
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <button type="button" aria-label="Retry intelligence" disabled={query.isFetching}
              onClick={() => void query.refetch()}>
              <RefreshCw size={16} aria-hidden="true" />
            </button>
          </Tooltip.Trigger>
          <Tooltip.Content className="ta-retry-tip" align="end" sideOffset={6}>
            Retry intelligence
          </Tooltip.Content>
        </Tooltip.Root>
      </Tooltip.Provider>}
    </div>
    <IntelligencePanels frame={frame} data={query.isError ? undefined : query.data}
      message={query.isError ? failure(query.error) : query.isPending ? "Loading evidence…" : undefined}/>
  </section>;
}
