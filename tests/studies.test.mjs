import test from "node:test";
import assert from "node:assert/strict";
import { calculate, defaults, validStudy } from "../client/src/session/studies.ts";
import { candles } from "../client/src/session/market.ts";
const bars = Array.from({ length: 60 }, (_, i) => ({
  time: (i + 1) * 60,
  open: String(i + 1),
  close: String(i + 1),
  high: String(i + 2),
  low: String(i),
  volume: i === 1 ? "0" : null,
}));
function series(name, data = bars) {
  return calculate(
    data,
    60,
    defaults("1h").find((x) => x.name === name),
  ).map((l) => l.values);
}
test("population bands, SMA and seeded EMAs on a unit ramp", () => {
  const [hi, mid, lo] = series("Bollinger Bands");
  assert.equal(mid[18], null);
  assert.equal(mid[19], 10.5);
  assert.equal(hi[19], 10.5 + 2 * Math.sqrt(33.25));
  assert.equal(lo[19], 10.5 - 2 * Math.sqrt(33.25));
  for (const [name, v] of [
    ["SMA", 35.5],
    ["Fast EMA", 50.5],
    ["Slow EMA", 35.5],
  ])
    assert.equal(series(name)[0].at(-1), v);
});
test("Wilder smoothing, MACD alignment and neutral flat policy", () => {
  const [diff, signal, hist] = series("MACD");
  assert.equal(diff[24], null);
  assert.equal(diff[25], 7);
  assert.equal(signal[32], null);
  assert.equal(signal[33], 7);
  assert.equal(hist[33], 0);
  const flat = bars.map((b) => ({ ...b, open: "1", high: "1", low: "1", close: "1" }));
  for (const [name, v, index, neutral] of [
    ["ADX", 100, 27, 0],
    ["RSI", 100, 14, 50],
    ["ATR", 2, 14, 0],
  ]) {
    assert.equal(series(name)[0][index - 1], null);
    assert.equal(series(name)[0][index], v);
    assert.equal(series(name, flat)[0].at(-1), neutral);
  }
  assert.deepEqual(series("Volume")[0].slice(0, 2), [null, 0]);
});
test("no history synthesized across missing intervals or short windows", () => {
  for (const s of defaults("1m").filter((x) => x.name !== "Volume")) {
    for (const { values } of calculate([...bars.slice(0, 55), bars[59]], 60, s)) {
      assert.equal(values[0], null);
      assert.equal(values.at(-1), null);
    }
  }
  assert.ok(!validStudy({ ...defaults("1m")[5], params: [20, 5, 9] }));
});
test("reject impossible OHLCV, duplicate times and wrong symbols", () => {
  const check = candles("BTCUSD", "1m");
  const payload = { symbol: "BTCUSD", source: "DELTA_INDIA_TESTNET", frame: "1m", bars };
  assert.ok(check(payload));
  for (const patch of [{ high: "0" }, { low: "2" }, { volume: "-1" }, { open: "NaN" }, { time: 0 }])
    assert.ok(!check({ ...payload, bars: [{ ...bars[0], ...patch }] }));
  assert.ok(!check({ ...payload, bars: [bars[0], bars[0]] }));
  assert.ok(!check({ ...payload, symbol: "ETHUSD" }));
});

import { fillMarkers } from "../client/src/session/market-fills.ts";
test("journal overlays require exact product, symbol, time, price and side", () => {
  const fill = {
    symbol: "BTCUSD",
    productId: "84",
    createdAt: "1700000000000000",
    price: "95000.50",
    side: "buy",
    size: "1",
  };
  const bot = {
    instrumentId: "84",
    symbol: "BTCUSD",
    fills: [
      fill,
      ...[
        { productId: "85" },
        { symbol: "ETHUSD" },
        { side: null },
        { price: "NaN" },
        { createdAt: null },
        { createdAt: "1700000060000" },
      ].map((change) => ({ ...fill, ...change })),
    ],
  };
  const marks = fillMarkers(bot, [{ time: 1700000000 }], 60);
  assert.equal(marks.length, 1);
  assert.equal(marks[0].text, "buy 1 @ 95000.50");
});
