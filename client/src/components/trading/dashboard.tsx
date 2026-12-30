import { lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Activity, ArrowUpRight, ShieldOff } from "lucide-react";
import { useCommodity } from "@/context/Commoditycontext";
import { normalizeToUSDT } from "@/lib/utils";
import { fetchCommodityIndicators, useCommodities } from "@/sources/commodity-source";
import { DataState } from "@/components/terminal/states";
import { TechnicalAnalysis } from "./technical-analysis";

const ClassicChart = lazy(() => import("@/components/chart/stratigy-chart"));

export function Dashboard() {
  const { selectedCommodity, setSelectedCommodity } = useCommodity();
  const markets = useCommodities();
  const indicators = useQuery({
    queryKey: ["command-center", "indicators", selectedCommodity],
    queryFn: ({ signal }) => selectedCommodity ? fetchCommodityIndicators(selectedCommodity, signal) : null,
    enabled: !!selectedCommodity,
    staleTime: 60_000,
  });
  const selectedMarket = markets.data?.find(market => normalizeToUSDT(market.symbol) === selectedCommodity);

  return (
    <div className="terminal-page space-y-5">
      <header>
        <h1>Command Center</h1>
        <p className="mt-1">Market analysis and account availability</p>
      </header>

      <section className="terminal-panel flex items-start gap-3" aria-label="Execution status">
        <ShieldOff size={20} className="mt-0.5 shrink-0 text-trading-warning" aria-hidden />
        <div>
          <h2>Execution disabled</h2>
          <p>Market analysis is available. Broker orders and private account data are restricted.</p>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Account overview">
        {["Portfolio value", "Unrealized P&L", "Active trades"].map(label =>
          <div className="terminal-panel space-y-2" key={label}>
            <h2>{label}</h2>
            <div className="terminal-numeric text-2xl" aria-hidden>—</div>
            <DataState state="unavailable">Account feed restricted</DataState>
          </div>
        )}
      </section>

      <section className="terminal-panel flex flex-wrap items-center justify-between gap-3" aria-labelledby="market-title">
        <div>
          <h2 className="flex items-center gap-2" id="market-title"><Activity size={17} aria-hidden />Market focus</h2>
          <p>{selectedMarket?.name ?? selectedCommodity ?? "Choose an instrument"}</p>
        </div>
        {markets.isPending ? <DataState state="loading">Loading instruments…</DataState>
          : markets.isError ? <DataState state="error" retry={() => void markets.refetch()}>Instrument catalogue unavailable.</DataState>
          : markets.data.length === 0 ? <DataState state="empty">No instruments listed.</DataState>
          : <label className="flex flex-wrap items-center gap-2">
            <span>Instrument</span>
            <select className="terminal-button max-w-full" value={selectedMarket ? selectedCommodity ?? "" : ""}
              onChange={event => setSelectedCommodity(event.target.value)}>
              <option value="" disabled>Select instrument</option>
              {markets.data.map(market => <option key={market.symbol} value={normalizeToUSDT(market.symbol)}>{market.name}</option>)}
            </select>
          </label>}
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(15rem,1fr)]">
        <Suspense fallback={<div className="terminal-panel"><DataState state="loading">Opening Classic chart…</DataState></div>}>
          {selectedCommodity && <ClassicChart symbol={selectedCommodity} strategy={null} showIndicators />}
        </Suspense>
        <section className="terminal-panel space-y-4" aria-labelledby="indicators-title">
          <h2 id="indicators-title">Technical indicators</h2>
          {!selectedCommodity ? <DataState state="empty">Select an instrument.</DataState>
            : indicators.isPending ? <DataState state="loading">Loading indicators…</DataState>
            : <>
              {indicators.isError && <DataState state={indicators.data ? "stale" : "error"} retry={() => void indicators.refetch()}>
                {indicators.data ? `Last received ${new Date(indicators.dataUpdatedAt).toLocaleTimeString()}` : "Indicators could not be loaded."}
              </DataState>}
              {!indicators.isError && indicators.data === null && <DataState state="empty">No indicators were returned.</DataState>}
              {indicators.data && <TechnicalAnalysis data={indicators.data} loading={false} />}
            </>}
        </section>
      </div>

      <section className="terminal-panel flex flex-wrap items-center justify-between gap-3">
        <div><h2>Expert Picks</h2><p>Review published market opportunities.</p></div>
        <Link href="/expert-picks" className="terminal-button"><span className="inline-flex items-center gap-2">View picks <ArrowUpRight size={16} aria-hidden /></span></Link>
      </section>
    </div>
  );
}
