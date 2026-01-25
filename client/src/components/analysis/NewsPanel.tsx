import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef } from "react";
import { RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { NewsItem } from "@/sources/analysis-source";

const sentimentStyles = {
  positive: "bg-emerald-500/20 text-emerald-200",
  negative: "bg-rose-500/20 text-rose-200",
  neutral: "bg-slate-500/20 text-slate-200",
};

const impactStyles = {
  high: "bg-orange-500/20 text-orange-200",
  medium: "bg-amber-500/20 text-amber-200",
  low: "bg-slate-500/20 text-slate-200",
};

type NewsPanelProps = {
  newsItems: NewsItem[];
  warning?: string;
  isLoading: boolean;
  isRefreshing: boolean;
  isFetchingNextPage: boolean;
  hasMore: boolean;
  onRefresh: () => void;
  onLoadMore: () => void;
};

function NewsSkeletonCard() {
  return (
    <div className="space-y-3 rounded-lg border border-slate-800/70 bg-slate-950/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="h-4 w-3/5 rounded bg-slate-800/60 animate-pulse" />
        <div className="h-5 w-16 rounded-full bg-slate-700/40 animate-pulse" />
      </div>
      <div className="h-3 w-1/3 rounded bg-slate-800/60 animate-pulse" />
      <div className="space-y-2">
        <div className="h-3 w-full rounded bg-slate-800/60 animate-pulse" />
        <div className="h-3 w-5/6 rounded bg-slate-800/60 animate-pulse" />
        <div className="h-3 w-2/3 rounded bg-slate-800/60 animate-pulse" />
      </div>
      <div className="flex items-center justify-between pt-1">
        <div className="h-5 w-20 rounded-full bg-slate-700/40 animate-pulse" />
        <div className="h-4 w-20 rounded bg-slate-800/60 animate-pulse" />
      </div>
    </div>
  );
}

export function NewsPanel({
  newsItems,
  warning,
  isLoading,
  isRefreshing,
  isFetchingNextPage,
  hasMore,
  onRefresh,
  onLoadMore,
}: NewsPanelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const canObserve = useMemo(
    () => hasMore && !isLoading && !isFetchingNextPage,
    [hasMore, isLoading, isFetchingNextPage]
  );

  const showSkeleton = isLoading || isRefreshing;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const container = containerRef.current;
    if (!sentinel || !container || !canObserve) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      {
        root: container,
        threshold: 0.2,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [canObserve, onLoadMore]);

  return (
    <Card className="bg-trading-card border-gray-700" style={{ contain: "layout paint" }}>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-semibold text-white">
          Market News
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          className="text-gray-400 hover:text-white"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {warning && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            {warning}
          </div>
        )}
        {showSkeleton ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <NewsSkeletonCard key={`news-skeleton-${index}`} />
            ))}
          </div>
        ) : (
          <motion.div
            ref={containerRef}
            className="max-h-[420px] min-h-[360px] space-y-3 overflow-y-auto pr-2"
            initial={shouldReduceMotion ? undefined : { opacity: 0, y: 4 }}
            animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
          >
            {newsItems.length > 0 ? (
              newsItems.map((item) => (
                <a
                  key={`${item.title}-${item.publishedAt}`}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-lg border border-gray-800/70 bg-slate-950/40 p-3 transition hover:border-trading-info/70 hover:bg-slate-950/70"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-white">
                      {item.title}
                    </p>
                    <Badge className={sentimentStyles[item.sentiment]}>
                      {item.sentiment}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-gray-400">{item.source}</p>
                  <p className="mt-2 text-xs text-gray-300">{item.summary}</p>
                  <div className="mt-3 flex items-center justify-between text-xs text-gray-300">
                    <Badge className={impactStyles[item.impact]}>
                      {item.impact} impact
                    </Badge>
                    <span className="text-trading-info">Open story →</span>
                  </div>
                </a>
              ))
            ) : (
              <div className="flex min-h-[260px] items-center justify-center rounded-lg border border-slate-800/70 bg-slate-950/30 p-6 text-sm text-gray-400">
                No news available.
              </div>
            )}
            <div ref={sentinelRef} />
            {isFetchingNextPage && (
              <div className="space-y-2 rounded-lg border border-slate-800/70 bg-slate-950/40 p-3">
                <div className="h-4 w-2/3 rounded bg-slate-800/60 animate-pulse" />
                <div className="h-3 w-full rounded bg-slate-800/60 animate-pulse" />
              </div>
            )}
          </motion.div>
        )}
        {!showSkeleton && !hasMore && newsItems.length > 0 && (
          <p className="text-xs text-gray-500">You are all caught up.</p>
        )}
      </CardContent>
    </Card>
  );
}
