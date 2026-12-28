import type { Models } from "./futures/shared";
import type { Bar } from "./market";
import type { UTCTimestamp } from "lightweight-charts";

export function fillMarkers(bot: Models["TestnetBotReport"] | undefined, bars: Bar[], step: number) {
  if (!bot) return [];
  return bot.fills
    .flatMap((f) => {
      if (
        f.productId !== bot.instrumentId ||
        f.symbol !== bot.symbol ||
        !f.createdAt ||
        !/^\d+(\.\d+)?$/.test(f.price) ||
        !(Number(f.price) > 0) ||
        !Number.isFinite(+f.price) ||
        !/^\d+(\.\d+)?$/.test(f.size) ||
        !(Number(f.size) > 0) ||
        !Number.isFinite(+f.size) ||
        !["buy", "sell"].includes(f.side ?? "")
      )
        return [];
      const raw = f.createdAt;
      const at =
        (/^\d{16}$/.test(raw)
          ? Number(raw.slice(0, 13))
          : /^\d{13}$/.test(raw)
            ? Number(raw)
            : /^\d{4}-\d\d-\d\dT/.test(raw)
              ? Date.parse(raw)
              : NaN) / 1000;
      const bar = bars.find((b) => at >= b.time && at < b.time + step);
      if (!bar) return [];
      const buy = f.side === "buy";
      return [
        {
          time: bar.time as UTCTimestamp,
          position: buy ? ("belowBar" as const) : ("aboveBar" as const),
          shape: buy ? ("arrowUp" as const) : ("arrowDown" as const),
          color: buy ? "#12b39a" : "#f05c73",
          text: f.side + " " + f.size + " @ " + f.price,
        },
      ];
    })
    .sort((a, b) => a.time - b.time);
}
