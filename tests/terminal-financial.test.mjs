import assert from "node:assert/strict";
import test from "node:test";
import { formatDecimal, formatUsdBalance } from "../client/src/components/terminal/financial.ts";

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

test("Command Center shows exact USD cents without coercing missing balances to zero", () => {
  for (const input of [null, undefined, "", "NaN", "12.34 USD"]) {
    assert.equal(formatUsdBalance(input), "Unavailable");
  }
  assert.equal(formatUsdBalance("0"), "0.00");
  assert.equal(formatUsdBalance("72.1"), "72.10");
  assert.equal(formatUsdBalance("87.87247155"), "87.87");
  assert.equal(formatUsdBalance("1.005"), "1.01");
  assert.equal(formatUsdBalance("-1.555"), "-1.56");
  assert.equal(formatUsdBalance("-0.0001"), "0.00");
  assert.equal(formatUsdBalance("9007199254740993.995"), "9,007,199,254,740,994.00");
});
