import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  ArrowLeft,
  BarChart3,
  TrendingDown,
  TrendingUp,
  Wind,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import Chart from "@/components/chart/stratigy-chart";
import { TechnicalAnalysis } from "@/components/trading/technical-analysis";
import { useCommodityFromURL } from "@/hooks/useUrlParams";
import { useMarketSummary } from "@/hooks/useMarketSummary";
import { fetchCommodityIndicators, useCommodities } from "@/sources/commodity-source";
import { cleanSymbol, normalizeToUSDT } from "@/lib/utils";
import {
  fetchMultiTimeframeSignals,
  fetchSymbolNews,
  type MultiTimeframeSignalsResponse,
  type SymbolNewsResponse,
} from "@/sources/analysis-source";
import { MarketBiasHeroCard } from "@/components/analysis/MarketBiasHeroCard";
import { MultiTimeframeSignalMatrix } from "@/components/analysis/MultiTimeframeSignalMatrix";
import { TradeSuggestionPanel } from "@/components/analysis/TradeSuggestionPanel";
import { ChartInsightsOverlay } from "@/components/analysis/ChartInsightsOverlay";
import { NewsPanel } from "@/components/analysis/NewsPanel";
import { MarketSummarySkeleton } from "@/components/analysis/MarketSummarySkeleton";
import { KeyLevelsCard } from "@/components/analysis/KeyLevelsCard";
import {
  MarketAnalysisSummaryCard,
  type MarketAnalysisSummaryData,
  type SummaryPill,
} from "@/components/analysis/MarketAnalysisSummaryCard";
import type { MarketSummary } from "@/hooks/useMarketSummary";

const DEFAULT_TIMEFRAMES = ["15m", "1h", "4h", "1d", "1w"] as const;

const getVolatilityLabel = (atr: number | null, price: number | null) => {
  if (atr == null || price == null) return "—";
  const pct = (atr / price) * 100;
  if (pct < 0.5) return "Very Low";
  if (pct < 1.25) return "Low";
  if (pct < 2.5) return "Moderate";
  if (pct < 3.75) return "High";
  return "Extreme";
};

const getAdxLabel = (value: number | null) => {
  if (value == null) return "No data";
  if (value < 20) return "Weak";
  if (value < 30) return "Building";
  if (value < 45) return "Strong";
  return "Very strong";
};

const mapMarketSummaryToAnalysisData = (
  summary: MarketSummary
): MarketAnalysisSummaryData => {
  const extendedSummary = summary as MarketSummary & {
    biasLabel?: string;
    confidencePct?: number;
    statePills?: SummaryPill[];
    takeaway?: string;
  };

  return {
    biasLabel: extendedSummary.biasLabel ?? `${summary.bias} Bias`,
    confidencePct:
      typeof extendedSummary.confidencePct === "number"
        ? extendedSummary.confidencePct
        : summary.confidence ?? 0,
    bullishFactors: summary.bullishFactors ?? [],
    riskFactors: summary.riskFactors ?? [],
    statePills: Array.isArray(extendedSummary.statePills)
      ? extendedSummary.statePills
      : undefined,
    takeaway:
      typeof extendedSummary.takeaway === "string"
        ? extendedSummary.takeaway
        : undefined,
  };
};

export default function AnalysisPage() {
  const { data: commodities } = useCommodities();
  const queryClient = useQueryClient();

  const [indicators, setIndicators] = useState<any>(null);
  const [loadingIndicators, setLoadingIndicators] = useState<boolean>(true);
  const [selectedCommodity, setSelectedCommodity] = useState<any>(null);
  const [activeTf, setActiveTf] = useState("1h");
  const commodity = useCommodityFromURL();

  useEffect(() => {
    setSelectedCommodity(commodity);
  }, [commodity]);

  useEffect(() => {
    if (!selectedCommodity) {
      setIndicators(null);
      setLoadingIndicators(false);
      return;
    }

    setLoadingIndicators(true);
    async function loadIndicators() {
      const data = await fetchCommodityIndicators(selectedCommodity);
      setIndicators(data);
      setLoadingIndicators(false);
    }
    loadIndicators();
  }, [selectedCommodity]);

  const symbol = normalizeToUSDT(selectedCommodity ?? "BTCUSD");
  const cleanedSymbol = cleanSymbol(symbol);

  const signalsQuery = useQuery<MultiTimeframeSignalsResponse>({
    queryKey: ["signals", cleanedSymbol],
    queryFn: async () => {
      try {
        return await fetchMultiTimeframeSignals(
          cleanedSymbol,
          [...DEFAULT_TIMEFRAMES],
          500
        );
      } catch (error) {
        console.error("Failed to load signals", error);
        return {
          success: false,
          symbol: cleanedSymbol,
          asOf: new Date().toISOString(),
          timeframes: [],
          overall: {
            bias: "Neutral",
            confidence: 0,
            bestTimeframe: "1h",
          },
        };
      }
    },
  });

  const newsQuery = useInfiniteQuery<SymbolNewsResponse>({
    queryKey: ["news", cleanedSymbol],
    queryFn: async ({ pageParam = 1 }) => {
      try {
        return await fetchSymbolNews(cleanedSymbol, pageParam, 8);
      } catch (error) {
        console.error("Failed to load news", error);
        return {
          symbol: cleanedSymbol,
          asOf: new Date().toISOString(),
          items: [],
          pagination: {
            page: 1,
            pageSize: 8,
            totalPages: 1,
            hasMore: false,
          },
          overallSentiment: "neutral",
          keyThemes: [],
          watchlist: [],
          warning: "News feed unavailable. Showing cached highlights.",
        };
      }
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasMore ? lastPage.pagination.page + 1 : undefined,
  });

  const signals = signalsQuery.data;
  const newsPages = newsQuery.data?.pages ?? [];
  const newsItems = newsPages.flatMap((page) => page.items);
  const newsWarning = newsPages.find((page) => page.warning)?.warning;
  const hasMoreNews = newsQuery.hasNextPage ?? false;
  const isNewsRefreshing =
    newsQuery.isFetching &&
    !newsQuery.isLoading &&
    !newsQuery.isFetchingNextPage;

  const {
    data: marketSummary,
    loading: isSummaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useMarketSummary(cleanedSymbol);

  useEffect(() => {
    if (!signals) return;
    setActiveTf(signals.overall?.bestTimeframe || "1h");
  }, [signals?.overall?.bestTimeframe, symbol]);

  const activeRow =
    signals?.timeframes?.find((row) => row.tf === activeTf) ??
    signals?.timeframes?.[0];

  const insights = useMemo(() => {
    if (!activeRow) return [];
    const nextInsights: string[] = [];
    const { emaFast, emaSlow, rsi, adx, macd } = activeRow.snapshot;

    if (emaFast != null && emaSlow != null) {
      nextInsights.push(
        emaFast >= emaSlow
          ? "EMA fast above EMA slow (bullish alignment)."
          : "EMA fast below EMA slow (bearish alignment)."
      );
    }

    if (rsi != null) {
      nextInsights.push(
        rsi >= 70
          ? "RSI in overbought zone."
          : rsi <= 30
            ? "RSI in oversold zone."
            : "RSI holding a neutral zone."
      );
    }

    if (adx != null) {
      nextInsights.push(
        adx < 20
          ? "ADX suggests weak trend strength."
          : adx < 30
            ? "ADX shows a building trend."
            : adx < 45
              ? "ADX confirms a strong trend."
              : "ADX confirms a very strong trend."
      );
    }

    if (macd != null) {
      nextInsights.push(
        macd >= 0 ? "MACD momentum positive." : "MACD momentum negative."
      );
    }

    if (activeRow.scores) {
      nextInsights.push(
        `Momentum ${Math.round(activeRow.scores.momentum)} · Risk ${Math.round(
          activeRow.scores.risk
        )}`
      );
    }

    return nextInsights;
  }, [activeRow]);

  const activeBias =
    activeRow?.trend && activeRow.trend !== "Range"
      ? activeRow.trend
      : activeRow?.trend ?? signals?.overall?.bias ?? "Neutral";
  const activeConfidence =
    activeRow?.confidence ?? signals?.overall?.confidence ?? 0;

  const strategyText = activeRow?.tf
    ? `Signals aligned for ${activeRow.tf.toUpperCase()} timeframe.`
    : signals?.overall?.bestTimeframe
      ? `Best alignment on ${signals.overall.bestTimeframe.toUpperCase()} timeframe.`
      : "Awaiting signal confirmation.";

  const momentumScore = activeRow?.scores?.momentum ?? 0;
  const volatilityLabel = getVolatilityLabel(
    activeRow?.snapshot.atr ?? null,
    activeRow?.snapshot.price ?? null
  );
  const macdValue = activeRow?.snapshot.macd ?? null;
  const atrValue = activeRow?.snapshot.atr ?? null;
  const adxValue = activeRow?.snapshot.adx ?? null;

  return (
    <div className="flex flex-col h-full min-h-0 bg-trading-dark text-white">
      {/* Header */}
      <div className="bg-trading-card border-b border-gray-700 p-5">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center space-x-4">
            <Link href="/">
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white"
                data-testid="button-back-Dashboard"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
            </Link>

            <h6 className="text-xl font-bold text-white flex items-center">
              <BarChart3 className="h-8 w-8 text-trading-info mr-3" />
              Technical Analysis
            </h6>
          </div>

          <div className="flex items-center space-x-4">
            <p className="text-gray-400 whitespace-nowrap hidden md:block">
              Advanced market analysis and trading signals
            </p>

            <Select
              value={normalizeToUSDT(selectedCommodity)}
              onValueChange={(value) => {
                setSelectedCommodity(value);
              }}
            >
              <SelectTrigger
                className="w-28 bg-trading-dark border-gray-600 text-white"
                data-testid="select-commodity"
              >
                <SelectValue placeholder={"Select Commodity"} />
              </SelectTrigger>

              <SelectContent>
                {commodities?.map((commodity) => (
                  <SelectItem
                    key={commodity.symbol}
                    value={normalizeToUSDT(commodity.symbol)}
                  >
                    {commodity.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 p-6 overflow-y-auto">
        <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1600px] space-y-8">
          {/* Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-6 flex flex-col gap-6">
              <MarketBiasHeroCard
                bias={activeBias}
                confidence={activeConfidence}
                strategyText={strategyText}
              />
              <TradeSuggestionPanel row={activeRow} className="h-full" />
            </div>
            <div className="lg:col-span-3 flex flex-col gap-4">
              <MultiTimeframeSignalMatrix
                rows={signals?.timeframes}
                activeTf={activeTf}
                onSelectTf={setActiveTf}
              />
              <KeyLevelsCard symbol={cleanedSymbol} timeframe={activeTf || "1h"} />
            </div>
            <div className="lg:col-span-3 grid grid-cols-1 gap-4 lg:grid-rows-3 auto-rows-fr h-full">
              <Card className="bg-trading-card border-gray-700 h-full">
                <CardContent className="pt-6 h-full flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-gray-400 text-sm">Momentum</h3>
                    <Zap className="h-4 w-4 text-trading-success" />
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {Math.round(momentumScore)}
                  </div>
                  <div className="text-xs text-gray-400 space-y-1">
                    <p>
                      {momentumScore >= 70
                        ? "Strong push"
                        : momentumScore >= 45
                          ? "Building"
                          : "Cooling"}
                    </p>
                    <p className="text-gray-500">
                      MACD {macdValue != null ? macdValue.toFixed(2) : "—"}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-trading-card border-gray-700 h-full">
                <CardContent className="pt-6 h-full flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-gray-400 text-sm">Volatility</h3>
                    <Wind className="h-4 w-4 text-trading-info" />
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {volatilityLabel}
                  </div>
                  <div className="text-xs text-gray-400 space-y-1">
                    <p>ATR-based range</p>
                    <p className="text-gray-500">
                      ATR {atrValue != null ? atrValue.toFixed(2) : "—"}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-trading-card border-gray-700 h-full">
                <CardContent className="pt-6 h-full flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-gray-400 text-sm">Trend</h3>
                    <TrendingUp className="h-4 w-4 text-trading-success" />
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {adxValue != null ? adxValue.toFixed(1) : "—"}
                  </div>
                  <p className="text-xs text-gray-400">
                    {getAdxLabel(adxValue)}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-9 flex flex-col">
              <div className="relative h-full">
                <Chart
                  strategy=""
                  symbol={symbol}
                  timeframe={activeTf}
                  onTimeframeChange={setActiveTf}
                  showIndicators={true}
                />
                <ChartInsightsOverlay insights={insights} />
              </div>
            </div>

            <div className="lg:col-span-3">
              <Card className="bg-trading-card border-gray-700 h-full">
                <CardHeader>
                  <CardTitle className="text-xl font-semibold text-white text-center">
                    Technical Indicators
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <TechnicalAnalysis
                    data={indicators}
                    loading={loadingIndicators}
                  />
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Row 3 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card
              className="bg-trading-card border-gray-700 h-full flex flex-col"
              style={{ contain: "layout paint" }}
            >
              <CardContent className="p-5 flex-1">
                {isSummaryLoading ? (
                  <MarketSummarySkeleton />
                ) : summaryError ? (
                  <div className="flex items-center justify-between gap-4 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                    <span>{summaryError}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-rose-200 hover:text-rose-100"
                      onClick={refetchSummary}
                    >
                      Retry
                    </Button>
                  </div>
                ) : marketSummary ? (
                  <MarketAnalysisSummaryCard
                    data={mapMarketSummaryToAnalysisData(marketSummary)}
                    showFallbackBadge={marketSummary.source === "fallback"}
                  />
                ) : (
                  <div className="text-sm text-gray-400">
                    No market summary available for this symbol.
                  </div>
                )}
              </CardContent>
            </Card>

              <NewsPanel
                newsItems={newsItems}
                warning={newsWarning}
                isLoading={newsQuery.isLoading}
                isRefreshing={isNewsRefreshing}
                isFetchingNextPage={newsQuery.isFetchingNextPage}
                hasMore={hasMoreNews}
              onRefresh={() => {
                queryClient.invalidateQueries({
                  queryKey: ["news", cleanedSymbol],
                });
                refetchSummary();
              }}
              onLoadMore={() => {
                if (newsQuery.hasNextPage && !newsQuery.isFetchingNextPage) {
                  newsQuery.fetchNextPage();
                }
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
