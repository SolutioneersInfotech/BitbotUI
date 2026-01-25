import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useResizeObserver } from "@/hooks/useResizeObserver";

export type MarketBias = "bullish" | "bearish" | "neutral" | "range";

export interface MarketAnalysisSummaryData {
  biasLabel: string;
  confidencePct: number;
  bullishFactors: string[];
  riskFactors: string[];
  takeaway?: string;
}

interface MarketAnalysisSummaryCardProps {
  data: MarketAnalysisSummaryData;
  showFallbackBadge?: boolean;
}

const HEIGHT_MODE = {
  compact: 420,
  medium: 520,
};

const KEY_LEVEL_KEYWORDS = [
  "support",
  "resistance",
  "vwap",
  "liquidity",
  "pivot",
  "fibonacci",
  "fib",
  "s/r",
  "supply",
  "demand",
];

const getBiasTone = (label: string) => {
  const normalized = label.toLowerCase();
  if (normalized.includes("bull")) {
    return "text-emerald-200 bg-emerald-500/10 border-emerald-500/30";
  }
  if (normalized.includes("bear")) {
    return "text-rose-200 bg-rose-500/10 border-rose-500/30";
  }
  if (normalized.includes("range")) {
    return "text-sky-200 bg-sky-500/10 border-sky-500/30";
  }
  return "text-slate-200 bg-slate-500/10 border-slate-500/30";
};

const clampConfidence = (value: number) =>
  Math.min(100, Math.max(0, Math.round(value)));

const toTitleCase = (value: string) =>
  value.replace(/\w\S*/g, (word) => {
    const lower = word.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  });

const formatBiasLabelShort = (label: string) => {
  const cleaned = label.replace(/bias/gi, "").trim();
  return cleaned ? toTitleCase(cleaned) : "Neutral";
};

const buildSummarySentence = (bullishItems: string[], riskItems: string[]) => {
  const bullish = bullishItems[0];
  const risk = riskItems[0];
  if (bullish && risk) {
    return `Mixed conditions: ${risk} but ${bullish}.`;
  }
  if (risk) {
    return `Risk remains elevated: ${risk}.`;
  }
  if (bullish) {
    return `Supportive signals: ${bullish}.`;
  }
  return "Mixed conditions: signals remain inconclusive.";
};

const hasKeyword = (items: string[], keywords: string[]) =>
  items.some((item) =>
    keywords.some((keyword) => item.toLowerCase().includes(keyword))
  );

const isKeyLevelItem = (item: string) => {
  const lower = item.toLowerCase();
  if (KEY_LEVEL_KEYWORDS.some((keyword) => lower.includes(keyword))) return true;
  return /\d/.test(item);
};

const cleanPhrase = (value: string) =>
  value
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s•-]+/, "")
    .trim();

const buildDriverChips = (items: string[], maxCount: number) => {
  const chips: string[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (isKeyLevelItem(item)) continue;
    const cleaned = cleanPhrase(item);
    if (!cleaned) continue;
    const words = cleaned.split(" ").slice(0, 4).join(" ");
    const normalized = words.toLowerCase();
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    chips.push(words);
    if (chips.length >= maxCount) break;
  }
  return chips;
};

const buildWatchItems = (items: string[], maxCount: number) => {
  const watch: string[] = [];
  for (const item of items) {
    if (isKeyLevelItem(item)) continue;
    const cleaned = cleanPhrase(item);
    if (!cleaned) continue;
    const lower = cleaned.toLowerCase();
    if (
      lower.includes("watch") ||
      lower.includes("break") ||
      lower.includes("reclaim") ||
      lower.includes("hold") ||
      lower.includes("momentum") ||
      lower.includes("trend")
    ) {
      watch.push(cleaned);
    }
    if (watch.length >= maxCount) break;
  }

  if (watch.length < maxCount) {
    const fallback = items
      .filter((item) => !isKeyLevelItem(item))
      .map((item) => cleanPhrase(item))
      .filter(Boolean);
    for (const item of fallback) {
      if (watch.length >= maxCount) break;
      if (!watch.includes(item)) watch.push(item);
    }
  }

  return watch.slice(0, maxCount);
};

const deriveTrend = (bullishItems: string[], riskItems: string[]) => {
  if (hasKeyword(riskItems, ["downtrend", "bearish", "below ema"])) {
    return "Bearish";
  }
  if (hasKeyword(bullishItems, ["uptrend"])) {
    return "Bullish";
  }
  return "Neutral";
};

const deriveMomentum = (bullishItems: string[], riskItems: string[]) => {
  if (hasKeyword(bullishItems, ["rsi is low", "oversold"])) {
    return "Weak (Oversold)";
  }
  if (hasKeyword(riskItems, ["macd bearish"])) {
    return "Weak";
  }
  return "Neutral";
};

const deriveSentiment = (bullishItems: string[], riskItems: string[]) => {
  if (riskItems.length > bullishItems.length) {
    return "Risky";
  }
  if (bullishItems.length > riskItems.length) {
    return "Constructive";
  }
  return "Mixed";
};

const deriveRiskLevel = (bullishItems: string[], riskItems: string[]) => {
  if (
    hasKeyword(riskItems, [
      "breakdown",
      "selloff",
      "liquidation",
      "capitulation",
      "bearish",
      "downtrend",
    ])
  ) {
    return "High";
  }
  if (riskItems.length >= bullishItems.length + 2) return "High";
  if (riskItems.length >= bullishItems.length) return "Medium";
  if (riskItems.length === 0) return "Low";
  return "Medium";
};

interface FactorListProps {
  title: string;
  items: string[];
  iconType: "bullish" | "risk";
  listVariants: {
    hidden: { opacity: number };
    visible: {
      opacity: number;
      transition: { staggerChildren: number; delayChildren: number };
    };
  };
  itemVariants: {
    hidden: { opacity: number; y: number };
    visible: { opacity: number; y: number };
  };
  animateLimit: number;
  listClassName?: string;
  toggleLabel?: string;
  onToggle?: () => void;
}

function FactorList({
  title,
  items,
  iconType,
  listVariants,
  itemVariants,
  animateLimit,
  listClassName,
  toggleLabel,
  onToggle,
}: FactorListProps) {
  const Icon = iconType === "bullish" ? CheckCircle2 : AlertTriangle;
  const iconClass =
    iconType === "bullish" ? "text-emerald-400" : "text-rose-400";
  const animatedItems = items.slice(0, animateLimit);
  const staticItems = items.slice(animatedItems.length);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {title}
        </h4>
        {toggleLabel && onToggle && (
          <button
            type="button"
            onClick={onToggle}
            className="text-[11px] font-medium text-trading-info hover:text-trading-info/80"
          >
            {toggleLabel}
          </button>
        )}
      </div>
      {items.length > 0 ? (
        <motion.ul
          className={`space-y-2 text-sm text-slate-300 ${listClassName ?? ""}`}
          variants={listVariants}
        >
          {animatedItems.map((item, index) => (
            <motion.li
              key={`${title}-${index}`}
              className="flex min-w-0 items-start gap-2"
              variants={itemVariants}
            >
              <Icon
                className={`mt-0.5 h-4 w-4 flex-shrink-0 ${iconClass}`}
                aria-hidden="true"
              />
              <span className="break-words text-slate-300">{item}</span>
            </motion.li>
          ))}
          {staticItems.map((item, index) => (
            <li
              key={`${title}-static-${index}`}
              className="flex min-w-0 items-start gap-2"
            >
              <Icon
                className={`mt-0.5 h-4 w-4 flex-shrink-0 ${iconClass}`}
                aria-hidden="true"
              />
              <span className="break-words text-slate-300">{item}</span>
            </li>
          ))}
        </motion.ul>
      ) : (
        <p className="text-xs text-slate-500">No signals.</p>
      )}
    </div>
  );
}

export function MarketAnalysisSummaryCard({
  data,
  showFallbackBadge = false,
}: MarketAnalysisSummaryCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { height } = useResizeObserver(containerRef);
  const [showAllBullish, setShowAllBullish] = useState(false);
  const [showAllRisk, setShowAllRisk] = useState(false);

  const heightMode = useMemo(() => {
    if (!height) return "medium";
    if (height < HEIGHT_MODE.compact) return "compact";
    if (height <= HEIGHT_MODE.medium) return "medium";
    return "tall";
  }, [height]);

  const confidence = useMemo(
    () => clampConfidence(data.confidencePct),
    [data.confidencePct]
  );
  const bullishItems = useMemo(
    () => data.bullishFactors ?? [],
    [data.bullishFactors]
  );
  const riskItems = useMemo(() => data.riskFactors ?? [], [data.riskFactors]);
  const summaryText = useMemo(
    () => data.takeaway?.trim() || buildSummarySentence(bullishItems, riskItems),
    [bullishItems, data.takeaway, riskItems]
  );
  const shortBiasLabel = useMemo(
    () => formatBiasLabelShort(data.biasLabel),
    [data.biasLabel]
  );
  const trend = useMemo(
    () => deriveTrend(bullishItems, riskItems),
    [bullishItems, riskItems]
  );
  const momentum = useMemo(
    () => deriveMomentum(bullishItems, riskItems),
    [bullishItems, riskItems]
  );
  const sentiment = useMemo(
    () => deriveSentiment(bullishItems, riskItems),
    [bullishItems, riskItems]
  );
  const riskLevel = useMemo(
    () => deriveRiskLevel(bullishItems, riskItems),
    [bullishItems, riskItems]
  );

  const shouldReduceMotion = useReducedMotion();
  const motionProps = shouldReduceMotion
    ? { initial: false, animate: "visible" as const }
    : { initial: "hidden" as const, animate: "visible" as const };

  const listItemVariants = {
    hidden: { opacity: 0, y: 4 },
    visible: { opacity: 1, y: 0 },
  };
  const buildListVariants = (delay: number) => ({
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.06,
        delayChildren: shouldReduceMotion ? 0 : delay,
      },
    },
  });

  const isCompact = heightMode === "compact";
  const isTall = heightMode === "tall";

  const compactLimit = 3;
  const bullishVisible = useMemo(() => {
    if (!isCompact) return bullishItems;
    return showAllBullish ? bullishItems : bullishItems.slice(0, compactLimit);
  }, [bullishItems, isCompact, showAllBullish]);
  const riskVisible = useMemo(() => {
    if (!isCompact) return riskItems;
    return showAllRisk ? riskItems : riskItems.slice(0, compactLimit);
  }, [isCompact, riskItems, showAllRisk]);

  const showBullishToggle =
    isCompact && bullishItems.length > compactLimit;
  const showRiskToggle = isCompact && riskItems.length > compactLimit;

  const bullishScroll =
    !isCompact && bullishItems.length > (isTall ? 7 : 5)
      ? isTall
        ? "max-h-[220px] overflow-y-auto pr-2"
        : "max-h-[180px] overflow-y-auto pr-2"
      : "";
  const riskScroll =
    !isCompact && riskItems.length > (isTall ? 7 : 5)
      ? isTall
        ? "max-h-[220px] overflow-y-auto pr-2"
        : "max-h-[180px] overflow-y-auto pr-2"
      : "";

  const driverChips = useMemo(
    () =>
      buildDriverChips(
        [...bullishItems, ...riskItems],
        isTall ? 5 : 3
      ),
    [bullishItems, isTall, riskItems]
  );
  const watchItems = useMemo(
    () => buildWatchItems([...riskItems, ...bullishItems], 2),
    [bullishItems, riskItems]
  );

  const totalSignals = bullishItems.length + riskItems.length || 1;
  const bullishPct = Math.round((bullishItems.length / totalSignals) * 100);
  const riskPct = 100 - bullishPct;

  const riskToneStyles = {
    Low: "bg-emerald-500/20 text-emerald-200 border-emerald-500/30",
    Medium: "bg-amber-500/20 text-amber-200 border-amber-500/30",
    High: "bg-rose-500/20 text-rose-200 border-rose-500/30",
  } as const;

  const showFillPanel = heightMode !== "compact";

  return (
    <motion.div
      ref={containerRef}
      className="flex h-full min-h-0 flex-col gap-4"
      variants={{
        hidden: { opacity: 0, y: 6 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: shouldReduceMotion ? 0 : 0.3, ease: "easeOut" },
        },
      }}
      {...motionProps}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold text-white">
            Market Analysis Summary
          </h3>
          {showFallbackBadge && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-[10px] uppercase tracking-wide text-amber-200/80 border border-amber-400/30 rounded-full px-2 py-0.5">
                    Fallback summary
                  </span>
                </TooltipTrigger>
                <TooltipContent className="bg-trading-card border border-gray-700 text-gray-200 text-xs">
                  Using fallback analysis while live summary loads.
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        <div className="flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/60 px-3 py-1 text-xs font-medium text-slate-200">
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] uppercase tracking-wide ${getBiasTone(
              data.biasLabel
            )}`}
          >
            {data.biasLabel}
          </span>
          <div className="flex flex-col items-end gap-1">
            <span className="text-sm font-semibold text-slate-100">
              {confidence}%
            </span>
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-700/60">
              <div
                className="h-full rounded-full bg-slate-300/70"
                style={{ width: `${confidence}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <motion.p
        className="line-clamp-2 text-sm leading-5 text-slate-300"
        variants={{
          hidden: { opacity: 0, y: 4 },
          visible: {
            opacity: 1,
            y: 0,
            transition: {
              duration: shouldReduceMotion ? 0 : 0.25,
              delay: shouldReduceMotion ? 0 : 0.1,
            },
          },
        }}
      >
        {summaryText}
      </motion.p>

      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <FactorList
          title="Bullish Factors"
          items={bullishVisible}
          iconType="bullish"
          listVariants={buildListVariants(0.18)}
          itemVariants={listItemVariants}
          animateLimit={Math.min(3, bullishVisible.length)}
          listClassName={bullishScroll}
          toggleLabel={
            showBullishToggle
              ? showAllBullish
                ? "Show less"
                : `+${bullishItems.length - compactLimit} more`
              : undefined
          }
          onToggle={
            showBullishToggle
              ? () => setShowAllBullish((prev) => !prev)
              : undefined
          }
        />
        <FactorList
          title="Risk Factors"
          items={riskVisible}
          iconType="risk"
          listVariants={buildListVariants(0.3)}
          itemVariants={listItemVariants}
          animateLimit={Math.min(3, riskVisible.length)}
          listClassName={riskScroll}
          toggleLabel={
            showRiskToggle
              ? showAllRisk
                ? "Show less"
                : `+${riskItems.length - compactLimit} more`
              : undefined
          }
          onToggle={
            showRiskToggle
              ? () => setShowAllRisk((prev) => !prev)
              : undefined
          }
        />
      </div>

      <AnimatePresence mode="wait">
        {showFillPanel && (
          <motion.div
            key="summary-fill-panel"
            className={`mt-auto rounded-lg border border-slate-800/80 bg-slate-950/40 p-3 ${
              isTall ? "space-y-4" : "space-y-3"
            }`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: 6 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
            layout
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-400">
                <span>Drivers</span>
                <span className="text-[11px] text-slate-500">
                  {driverChips.length} signals
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {driverChips.length > 0 ? (
                  driverChips.map((chip) => (
                    <span
                      key={chip}
                      className="rounded-full border border-slate-700/70 bg-slate-900/70 px-3 py-1 text-xs text-slate-200"
                    >
                      {chip}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">
                    No dominant drivers yet.
                  </span>
                )}
              </div>
            </div>

            <div className="grid gap-3 text-xs text-slate-300 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Balance
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {bullishItems.length} bull / {riskItems.length} risk
                  </span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
                  <div
                    className="h-full rounded-l-full bg-emerald-500/40"
                    style={{ width: `${bullishPct}%` }}
                  />
                  <div
                    className="h-full rounded-r-full bg-rose-500/40"
                    style={{ width: `${riskPct}%` }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Risk Meter
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] ${
                      riskToneStyles[riskLevel as keyof typeof riskToneStyles]
                    }`}
                  >
                    {riskLevel}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
                  <div
                    className={`h-full rounded-full ${
                      riskLevel === "High"
                        ? "bg-rose-500/50"
                        : riskLevel === "Medium"
                          ? "bg-amber-500/50"
                          : "bg-emerald-500/40"
                    }`}
                    style={{ width: riskLevel === "High" ? "85%" : riskLevel === "Medium" ? "60%" : "35%" }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                What to watch
              </div>
              <ul className="space-y-1 text-xs text-slate-300">
                {watchItems.length > 0 ? (
                  watchItems.map((item, index) => (
                    <li
                      key={`${item}-${index}`}
                      className="flex items-start gap-2"
                    >
                      <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-slate-500" />
                      <span>{item}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-xs text-slate-500">
                    No conditional triggers yet.
                  </li>
                )}
              </ul>
            </div>

            <div className="border-t border-slate-800/80 pt-3">
              <div className="flex flex-wrap gap-3 text-xs text-slate-300">
                <span className="rounded-full border border-slate-700/80 bg-slate-900/70 px-3 py-1">
                  Trend: <span className="text-slate-100">{trend}</span>
                </span>
                <span className="rounded-full border border-slate-700/80 bg-slate-900/70 px-3 py-1">
                  Momentum: <span className="text-slate-100">{momentum}</span>
                </span>
                <span className="rounded-full border border-slate-700/80 bg-slate-900/70 px-3 py-1">
                  Sentiment: <span className="text-slate-100">{sentiment}</span>
                </span>
                <span className="rounded-full border border-slate-700/80 bg-slate-900/70 px-3 py-1">
                  Bias:{" "}
                  <span className="text-slate-100">
                    {confidence}% {shortBiasLabel}
                  </span>
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
