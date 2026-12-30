/** The legacy pick response supplies decimal text without a quote-currency field. */
export function formatDecimal(value: string | number | null | undefined, suffix = "") {
  if (value == null) return "Unavailable";
  const match = /^(-?)(\d+)(\.\d+)?$/.exec(String(value));
  if (!match) return "Unavailable";
  const [, sign, integer, fraction = ""] = match;
  return sign + new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(BigInt(integer)) + fraction + suffix;
}

export function formatLeverage(value: string | null) {
  return formatDecimal(value?.replace(/(\.\d*?[1-9])0+$|\.0+$/, "$1"), "×");
}

const usdBalance = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "negative"
});

export function formatUsdBalance(value: string | null | undefined) {
  // Pass validated decimal text directly to Intl to avoid losing cents in Number().
  if (value == null || !/^-?\d+(?:\.\d+)?$/.test(value)) return "Unavailable";
  return usdBalance.format(value as `${number}`);
}

// Preserve authoritative amounts, including zero, even on a flat wallet
// that has no current mark. Never construct P&L from browser prices.
export function formatPaperPnl(value: string | null | undefined, valuation?: string, suffix = "") {
  if (value != null) return formatDecimal(value, suffix);
  if (valuation === "stale") return "Stale mark";
  if (valuation === "missing") return "Awaiting mark";
  return "Not reported";
}
