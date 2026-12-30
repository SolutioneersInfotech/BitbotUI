import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { DataState } from "@/components/terminal/states";
import { formatDecimal } from "@/components/terminal/financial";
import type { Commodity, ExpertPick } from "@shared/schema";

interface ExpertPickWithCommodity extends ExpertPick {
  commodity: Commodity;
}

function publishedAt(value: Date | string | null | undefined) {
  if (!value) return "Unavailable";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : "Unavailable";
}

function PickCard({ pick }: { pick: ExpertPickWithCommodity }) {
  const [copyStatus, setCopyStatus] = useState("");
  const quoteFields = [
    { label: "Entry price", value: pick.entryPrice },
    { label: "Stop loss", value: pick.stopLoss },
    { label: "Take profit", value: pick.takeProfit },
  ];
  const entry = Number(pick.entryPrice ?? NaN);
  const stop = Number(pick.stopLoss ?? NaN);
  const target = Number(pick.takeProfit ?? NaN);
  const direction = pick.signal === "BUY" ? 1 : pick.signal === "SELL" ? -1 : 0;
  const risk = (entry - stop) * direction;
  const reward = (target - entry) * direction;
  const ratio = risk > 0 && reward > 0 && Number.isFinite(reward / risk) ? (reward / risk).toFixed(2) : null;

  async function copyParameters() {
    try {
      await navigator.clipboard.writeText([
        `${pick.commodity?.symbol ?? "Unknown instrument"} · ${pick.signal} · ${pick.timeframe}`,
        ...quoteFields.map(({ label, value }) => `${label}: ${value ?? "Unavailable"}`),
      ].join("\n"));
      setCopyStatus("Parameters copied");
    } catch {
      setCopyStatus("Clipboard unavailable");
    }
  }

  return (
    <article className="terminal-panel space-y-4" data-testid={`expert-pick-${pick.id}`}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2>{pick.commodity?.name ?? "Instrument unavailable"}</h2>
          <p>{[pick.commodity?.symbol, pick.signal, pick.timeframe].filter(Boolean).join(" · ")}</p>
        </div>
        <div><strong>Heuristic confidence</strong><p>{formatDecimal(pick.confidence, "%")}</p></div>
      </header>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 terminal-numeric">
        {quoteFields.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{formatDecimal(value)}</dd></div>)}
        <div><dt>Estimated ROE</dt><dd>{formatDecimal(pick.expectedRoe, "%")}</dd></div>
        <div><dt>Reward / risk</dt><dd>{ratio ? `${ratio}:1` : "Unavailable"}</dd></div>
      </dl>
      {pick.reasoning && <div><h3 className="font-medium">Advisory analysis</h3><p>{pick.reasoning}</p></div>}
      <p className="text-xs">Published {publishedAt(pick.createdAt)} · Expires {publishedAt(pick.expiresAt)}</p>
      <div className="flex flex-wrap items-center gap-2">
        {pick.commodity?.symbol && <Link className="terminal-button" href={`/analysis?commodity=${encodeURIComponent(pick.commodity.symbol)}`}>Chart view</Link>}
        <button type="button" className="terminal-button" onClick={() => void copyParameters()}>Copy Parameters</button>
        {copyStatus && <span role="status">{copyStatus}</span>}
      </div>
    </article>
  );
}

export default function ExpertPicksPage() {
  const picks = useQuery<ExpertPickWithCommodity[]>({
    queryKey: ["/api/expert-picks"],
    staleTime: 60_000,
  });

  const activePicks = picks.data?.filter(pick => !pick.expiresAt || new Date(pick.expiresAt) > new Date()) ?? [];
  return (
    <div className="terminal-page space-y-5">
      <header>
        <h1>Expert Picks</h1>
        <p>Published opportunities with advisory analysis. Estimates describe hypothetical outcomes.</p>
      </header>
      {picks.isPending && <div className="terminal-panel"><DataState state="loading">Loading expert picks…</DataState></div>}
      {picks.isError && <div className="terminal-panel"><DataState state={picks.data ? "stale" : "unavailable"} retry={() => void picks.refetch()}>
        {picks.data ? `Last received ${new Date(picks.dataUpdatedAt).toLocaleTimeString()}` : "Expert picks feed unavailable."}
      </DataState></div>}
      {picks.isSuccess && activePicks.length === 0 && <div className="terminal-panel"><DataState state="empty">No active expert picks.</DataState></div>}
      {activePicks.map(pick => <PickCard key={pick.id} pick={pick}/>)}
    </div>
  );
}
