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
