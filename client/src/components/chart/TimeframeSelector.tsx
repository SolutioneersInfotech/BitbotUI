type TimeframeOption = {
  label: string;
  value: string;
};

const TIMEFRAMES: TimeframeOption[] = [
  { label: "1M", value: "1m" },
  { label: "15M", value: "15m" },
  { label: "1H", value: "1h" },
  { label: "4H", value: "4h" },
  { label: "1D", value: "1d" },
  { label: "1W", value: "1w" },
];

export function TimeframeSelector({
  timeframe,
  setTimeframe,
}: {
  timeframe: string;
  setTimeframe: (tf: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Timeframes">
      {TIMEFRAMES.map((tf) => (
        <button
          key={tf.value}
          onClick={() => setTimeframe(tf.value)}
          title={
            tf.value === "1m" ? "Scalping timeframe (high noise)" :
              tf.value === "15m" ? "Intraday timeframe" :
                tf.value === "1h" ? "Short-term trend" :
                  tf.value === "4h" ? "Swing trading" :
                    "Long-term trend"
          }
          type="button"
          aria-pressed={timeframe === tf.value}
          className="terminal-chart-control terminal-button px-2 text-xs"
        >
          {tf.label}
        </button>
      ))}
    </div>
  );
}
