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
  // Resolve only the curated mark for the verified underlying/asset class.
  // The market quote contract does not provide an image URL. Even a local
  // path supplied in an unexpected payload could misidentify another asset.
  const local = localMark(quote);
  const [failed, setFailed] = useState<string>();
  const src = local !== failed ? local : undefined;
  return <span className="atlas-instrument" aria-hidden="true">
    {src ? <img src={src} width={18} height={18} alt=""
      onError={() => setFailed(src)}/>
      : quote.symbol.slice(0, 2)}
    {late && <Clock3 size={11}/>}
  </span>;
}
