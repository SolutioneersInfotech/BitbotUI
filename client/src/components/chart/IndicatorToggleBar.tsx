import { Portal } from "@radix-ui/react-tooltip";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { IndicatorConfig, IndicatorToggleKey, IndicatorToggleState } from "@/types/chart-types";
import { INDICATOR_CONFIG } from "@/types/chart-types";

type Props = {
  toggles: IndicatorToggleState;
  setToggles: React.Dispatch<React.SetStateAction<IndicatorToggleState>>;
  timeframe: string;
};

function getIndicatorTooltips(cfg: IndicatorConfig) {
  return {
    rsi: `RSI (${cfg.rsiPeriod}) — Measures momentum and overbought/oversold conditions.`,
    
    ema: `EMA (${cfg.emaFast}/${cfg.emaSlow}) — Fast & slow exponential moving averages for trend direction and pullbacks.`,
    
    sma: `SMA (${cfg.emaSlow}) — Simple moving average used to identify the primary trend.`,
    
    macd: `MACD (${cfg.macdFast}, ${cfg.macdSlow}, ${cfg.macdSignal}) — Momentum and trend convergence/divergence indicator.`,
    
    bbands: `Bollinger Bands (20, 2) — Volatility bands that expand and contract with market conditions.`,
    
    adx: `ADX (${cfg.adxPeriod}) — Measures trend strength (not bullish or bearish).`,
    
    atr: `ATR (${cfg.atrPeriod}) — Average True Range, indicates market volatility.`,
  };
}

export function IndicatorToggleBar({
  toggles,
  setToggles,
  timeframe,
}: Props) {
  const cfg = INDICATOR_CONFIG[timeframe] ?? INDICATOR_CONFIG["1d"];
  const tooltips = getIndicatorTooltips(cfg);
  const INDICATORS: { key: IndicatorToggleKey; label: string }[] = [
    { key: "rsi", label: `RSI ${cfg.rsiPeriod}` },
    { key: "sma", label: `SMA ${cfg.emaSlow}` },
    { key: "ema", label: `EMA ${cfg.emaFast}/${cfg.emaSlow}` },
    { key: "macd", label: `MACD` },
    { key: "bbands", label: "BB" },
    { key: "adx", label: `ADX ${cfg.adxPeriod}` },
    { key: "atr", label: `ATR ${cfg.atrPeriod}` },
  ];

  function toggle(indicator: IndicatorToggleKey) {
    setToggles((prev) => ({
      ...prev,
      [indicator]: !prev[indicator],
    }));
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Indicators">
      {INDICATORS.map(({ key, label }) => (
        <Tooltip key={key}>
          <TooltipTrigger asChild>
            <button
              onClick={() => toggle(key)}
              type="button"
              aria-pressed={toggles[key]}
              aria-label={key === "bbands" ? "BB Bollinger Bands" : label}
              className="terminal-chart-control terminal-button px-2 text-xs"
            >
              {label}
            </button>
          </TooltipTrigger>
          <Portal>
            <TooltipContent className="max-w-56" collisionPadding={12}>
              {tooltips[key]}
            </TooltipContent>
          </Portal>
        </Tooltip>
      ))}
    </div>
  );
}
