import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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
}

function FactorList({
  title,
  items,
  iconType,
  listVariants,
  itemVariants,
}: FactorListProps) {
  const Icon = iconType === "bullish" ? CheckCircle2 : AlertTriangle;
  const iconClass =
    iconType === "bullish" ? "text-emerald-400" : "text-rose-400";

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </h4>
      {items.length > 0 ? (
        <motion.ul className="space-y-2 text-sm text-slate-300" variants={listVariants}>
          {items.map((item, index) => (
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
  const confidence = clampConfidence(data.confidencePct);
  const bullishItems = data.bullishFactors ?? [];
  const riskItems = data.riskFactors ?? [];
  const summaryText =
    data.takeaway?.trim() || buildSummarySentence(bullishItems, riskItems);
  const shortBiasLabel = formatBiasLabelShort(data.biasLabel);
  const trend = deriveTrend(bullishItems, riskItems);
  const momentum = deriveMomentum(bullishItems, riskItems);
  const sentiment = deriveSentiment(bullishItems, riskItems);
  const shouldReduceMotion = useReducedMotion();
  const motionProps = shouldReduceMotion
    ? { initial: false, animate: "visible" as const }
    : { initial: "hidden" as const, animate: "visible" as const };
  const listItemVariants = {
    hidden: { opacity: 0, y: 4 },
    visible: { opacity: 1, y: 0 },
  };
  const bullishListVariants = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.06,
        delayChildren: shouldReduceMotion ? 0 : 0.2,
      },
    },
  };
  const riskListVariants = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.06,
        delayChildren: shouldReduceMotion ? 0 : 0.35,
      },
    },
  };

  return (
    <motion.div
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
          <span className="text-sm font-semibold text-slate-100">
            {confidence}%
          </span>
        </div>
      </div>

      <motion.p
        className="text-sm leading-5 text-slate-300"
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
          items={bullishItems}
          iconType="bullish"
          listVariants={bullishListVariants}
          itemVariants={listItemVariants}
        />
        <FactorList
          title="Risk Factors"
          items={riskItems}
          iconType="risk"
          listVariants={riskListVariants}
          itemVariants={listItemVariants}
        />
      </div>

      <motion.div
        className="border-t border-slate-800/80 pt-3"
        variants={{
          hidden: { opacity: 0, scale: 0.98 },
          visible: {
            opacity: 1,
            scale: 1,
            transition: {
              duration: shouldReduceMotion ? 0 : 0.25,
              delay: shouldReduceMotion ? 0 : 0.2,
            },
          },
        }}
      >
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
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
          <div
            className="h-full rounded-full bg-slate-500/40"
            style={{ width: `${confidence}%` }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
