import { lazy, Suspense, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BASE_API_URL } from "@/config";
import { useCommodity } from "@/context/Commoditycontext";
import { DataState } from "@/components/terminal/states";
import StrategyList from "@/components/trading/stratigylist";

const ClassicChart = lazy(() => import("@/components/chart/stratigy-chart"));

type StrategyAnalysis = {
  signals: NonNullable<React.ComponentProps<typeof StrategyList>["signals"]>;
  latestPrice?: number;
};

export default function StrategiesPage() {
  const { selectedCommodity } = useCommodity();
  const [selectedStrategy, setSelectedStrategy] = useState<string | null>(null);
  const strategy = useQuery({
    queryKey: ["legacy-strategy-analysis", selectedCommodity, selectedStrategy],
    enabled: !!selectedCommodity && !!selectedStrategy,
    queryFn: async ({ signal }): Promise<StrategyAnalysis> => {
      const commodity = encodeURIComponent(selectedCommodity ?? "");
      const name = encodeURIComponent(selectedStrategy ?? "");
      const token = localStorage.getItem("token");
      const response = await fetch(`${BASE_API_URL}/strategy/${commodity}/${name}?interval=1d&limit=500`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        signal,
      });
      if (!response.ok) throw new Error("Strategy analysis unavailable");
      const data = await response.json();
      const latestPrice = Array.isArray(data.candles) ? data.candles.at(-1)?.close : undefined;
      return { signals: Array.isArray(data.signals) ? data.signals : [], latestPrice };
    },
  });
  return (
    <div className="terminal-page space-y-5">
      <header><h1>Trading Strategies</h1><p>Inspect legacy strategy signals for the selected market.</p></header>
      <div className="grid gap-4 xl:grid-cols-[minmax(17rem,2fr)_minmax(0,3fr)]">
        <section className="terminal-panel">
          <StrategyList onSelect={setSelectedStrategy} signals={strategy.data?.signals} latestPrice={strategy.data?.latestPrice} />
          {selectedCommodity && selectedStrategy && (strategy.isPending ?
            <DataState state="loading">Loading strategy analysis…</DataState> : strategy.isError ?
              <DataState state="unavailable" retry={() => void strategy.refetch()}>Analysis unavailable for this strategy and market.</DataState> : null)}
        </section>
        {selectedCommodity ? <Suspense fallback={<DataState state="loading">Opening Classic chart…</DataState>}>
          <ClassicChart symbol={selectedCommodity} strategy={selectedStrategy} showIndicators />
        </Suspense> : <div className="terminal-panel"><DataState state="empty">Select an instrument from Command Center.</DataState></div>}
      </div>
    </div>
  );
}
