import assert from "node:assert/strict";
import test from "node:test";
import { formatDecimal } from "../client/src/components/terminal/financial.ts";

test("pick formatting distinguishes missing values from actual zero", () => {
  assert.equal(formatDecimal(null), "Unavailable");
  assert.equal(formatDecimal(""), "Unavailable");
  assert.equal(formatDecimal(NaN), "Unavailable");
  assert.equal(formatDecimal("0.00"), "0.00");
  assert.equal(formatDecimal(0, "%"), "0%");
});

test("pick formatting preserves decimal text without assuming a currency", () => {
  const integer = new Intl.NumberFormat("en").format(90071992547409931234n);
  assert.equal(formatDecimal("-90071992547409931234.000001"), `-${integer}.000001`);
});
