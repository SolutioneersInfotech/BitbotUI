import { useState } from "react";
import { Clock3 } from "lucide-react";
import type { Quote } from "./market";
import { assetInfo } from "./screener";

// Local artwork only. The crypto marks (except AVAX and XRP) use Simple Icons 12.14
// via react-icons (CC0). This registry never determines market eligibility.
const cryptoMarks = new Set(["ADA", "AVAX", "BCH", "BNB", "BTC", "DOGE", "DOT", "ETH", "LINK", "LTC", "SOL", "USDT", "XRP"]);
const metals = new Map([["GOLD", "gold"], ["XAU", "gold"], ["SILVER", "silver"], ["XAG", "silver"]]);

function localMark(quote: Quote) {
  const code = quote.classification?.underlying;
  if (typeof code !== "string") return;
  const { type } = assetInfo(quote.classification);
  const name = type === "metal" ? metals.get(code) : type === "crypto" && cryptoMarks.has(code) ? code : undefined;
  return name && "/assets/instruments/" + name + ".svg";
}

export function InstrumentIcon({ quote, late }: { quote: Quote; late: boolean }) {
  // Only accept broker imagery served by our static asset directory. Never
  // disclose a user's instruments to an arbitrary image host.
  const url = quote.iconUrl;
  const broker = typeof url === "string" && /^\/assets\/instruments\/[\w-]{1,64}\.(?:svg|png|webp)$/.test(url) ? url : undefined;
  const local = localMark(quote);
  const [failed, setFailed] = useState<{ broker?: string; local?: string }>({});
  const src = broker && broker !== failed.broker ? broker : local !== failed.local ? local : undefined;
  return <span className="atlas-instrument" aria-hidden="true">
    {src ? <img src={src} width={18} height={18} alt=""
      onError={() => setFailed({ broker, local: src === local ? local : undefined })}/>
      : quote.symbol.slice(0, 2)}
    {late && <Clock3 size={11}/>}
  </span>;
}
