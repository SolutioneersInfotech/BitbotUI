import type {components} from "../api/futures.generated";
import {formatDecimal} from "../components/terminal/financial.ts";

export const assetNames = {
  crypto: "Crypto", equity: "Equity", index: "Stock Index", etf: "ETF", metal: "Metal",
  energy: "Energy", forex: "Forex", other: "Other", unknown: "Unknown",
} satisfies Record<components["schemas"]["InstrumentClassification"]["assetClass"], string>;
type Asset = keyof typeof assetNames;
export type QuoteClass = { underlying?: string | null } & Pick<components["schemas"]["InstrumentClassification"],
  "assetClass" | "exposureClass" | "provider" | "environment" | "contractType">;

export function assetInfo(c?: QuoteClass) {
  const unknown = { type: "unknown" as Asset, label: assetNames.unknown };
  if (!c || c.provider !== "delta-india" || c.environment !== "india-testnet" ||
      c.contractType !== "perpetual" || !Object.hasOwn(assetNames, c.assetClass) ||
      !Object.hasOwn(assetNames, c.exposureClass)) return unknown;
  const type = c.assetClass;
  const label = type === c.exposureClass ? assetNames[type] : assetNames[type] + " · " + assetNames[c.exposureClass] + "-linked";
  return { type, label };
}

// Compare the original decimal strings, including differences below Number precision.
export function compareAmounts(a: string, b: string) {
  const [x, xf = ""] = a.split("."), [y, yf = ""] = b.split(".");
  const places = Math.max(xf.length, yf.length);
  const diff = BigInt(x + xf.padEnd(places, "0")) - BigInt(y + yf.padEnd(places, "0"));
  return diff < BigInt(0) ? -1 : diff > BigInt(0) ? 1 : 0;
}

export function priceLabel(value: string, tick?: string) {
  const [whole, fraction = ""] = value.split(".");
  const digits = tick?.split(".")[1]?.replace(/0+$/, "").length ?? 0;
  const padded = fraction.padEnd(digits, "0");
  return formatDecimal(whole + (padded ? "." + padded : ""));
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("en-US", { signDisplay: "exceptZero", minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function volumeLabel(value: string | null) {
  if (value === null) return "—";
  const n = Number(value);
  return n > 0 && n < 0.01 ? "<0.01" : compact.format(n);
}
export function changeLabel(value: string | null) {
  if (value === null) return "—";
  const n = Number(value);
  if (n && Math.abs(n) < 0.01) return n > 0 ? "+<0.01%" : "−<0.01%";
  return percent.format(n) + "%";
}
