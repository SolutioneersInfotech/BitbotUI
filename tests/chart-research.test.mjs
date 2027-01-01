import assert from "node:assert/strict";
import test from "node:test";
import { analyzeChart, researchDepth, setupAssessment } from "../client/src/session/chart-research.ts";
import { defaults } from "../client/src/session/studies.ts";

const step = 300, now = 201 * step * 1000;
function candles(direction) {
  let cents = 10000;
  return Array.from({length:200}, (_,i) => {
    cents += direction * (8 + Math.round(Math.sin(i)*36));
    return {time:(i+1)*step, open:String(cents/100), high:String(cents/100+1),
      low:String(cents/100-1), close:String(cents/100), volume:null};
  });
}
const studies = defaults("5m");
const run = bars => analyzeChart(bars,step,studies,now,"0.05");
test("directional evidence requires closed confirmation, target spacing follows ATR and ticks",()=>{
  for (const sign of [1,-1]) {
    const bars=candles(sign);
    const {report} = run(bars);
    assert.equal(report.verdict,sign>0?"Buy":"Sell");
    assert.equal(report.signals.at(-1).time,bars.at(-1).time);
    assert.equal(report.signals.at(-2).text,sign>0?"MACD ↑":"MACD ↓");
    assert.equal(report.signals.at(-2).time,bars.at(-3).time);
    assert.equal(report.readings.at(-1)[2],"Unavailable");
    const [reference,stop,t1,t2] = report.levels.map(Number);
    assert.ok(sign*(reference-stop)>0 && sign*(t1-reference)>0 && sign*(t2-t1)>0);
    for (const n of [stop,t1,t2]) assert.ok(Math.abs(n*20-Math.round(n*20))<1e-8);
    assert.deepEqual(run([{...bars[0],time:1},...bars]),{report});
  }
});
test("no verdict from stale, forming, malformed or discontinuous history",()=>{
  const bars = candles(1);
  assert.equal(run(bars.slice(1)).need,200);
  assert.match(run(bars.slice(0,-1)).issue,/latest/);
  assert.match(run(bars.filter((_,i)=>i!==90)).issue,/gap/);
  assert.equal(analyzeChart(bars,step,studies,now-1).report,undefined);
  assert.equal(run([...bars,{...bars[0]}]).report,undefined);
  assert.equal(run(candles(0)).report.verdict,"Wait");
  assert.deepEqual(run(candles(0)).report.levels,[]);
});
test("honors custom periods even for hidden indicators and bounds large windows",()=>{
  const custom = defaults("5m");
  custom.find(s=>s.name==="Slow EMA").params=[100];
  assert.equal(researchDepth(custom),324);
  custom.find(s=>s.name==="ADX").params=[500];
  assert.match(analyzeChart(candles(1),step,custom,now).issue,/exceed/);
});

test("XRPUSD screenshot at 11:05 UTC has bullish alignment but three independent entry blockers", () => {
  const time = Date.parse("2027-01-01T11:05:00Z") / 1000;
  const input = {
    time, step, ema: Math.sign(0.74831 - 0.74593), macd: Math.sign(0.0016031 - 0.0013666),
    trend: Math.sign(0.7515 - 0.7452), close: 0.7515, upper: 0.7513, lower: 0.7452,
    rsi: 73.3, adx: 53.9, atr: 0.0010801,
    signals: [{time: time-3*step, up:true, text:"MACD ↑"}],
  };
  const result = setupAssessment(input);
  assert.equal(result.direction,0);
  assert.match(result.context,/Bullish/);
  assert.match(result.reason,/73.3 is at or above 70/);
  assert.match(result.reason,/0.7515 is above the upper band \(0.7513\)/);
  assert.match(result.reason,/No bullish crossover/);
  const confirmed = {...input, rsi:62, close:0.751, signals:[{...input.signals[0],time:time-2*step}]};
  assert.equal(setupAssessment(confirmed).direction,1);
  for (const change of [{rsi:70},{close:input.close},{signals:input.signals},{adx:24.99}])
    assert.equal(setupAssessment({...confirmed,...change}).direction,0);
});
