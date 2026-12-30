import {test} from "node:test";
import assert from "node:assert/strict";
import {pickStrategies,experimentalStrategies,strategyName,pickStrategySupported,experimentalNote,strategyInfo} from "../client/src/session/strategy-registry.ts";
import {strategies} from "../client/src/session/market-picks-state.ts";
import {categoryName,pickReason} from "../client/src/session/pick-labels.ts";

test("Expert Picks uses exact canonical four scanner strategy versions, not execution-only variants",()=>{
    const ids=["TA-001.futures@1","TA-002.futures@1","TA-003.futures@1","TA-004.futures@1"];
    assert.deepEqual(Object.keys(pickStrategies),ids);
    assert.deepEqual(Object.values(strategies),["Trend Rider","Channel Breaker","Volatility Shield","Range Master"]);
    assert.deepEqual(Object.keys(experimentalStrategies),["grid.futures@1","donchian.futures@1","bands.futures@1"]);
    for(const id of ids){
        assert.equal(strategyName(id),strategies[id]);
        assert.equal(pickStrategySupported(id,ids),true);
        assert.equal(pickStrategySupported(id,[]),false);
        assert.ok(strategyInfo(id).rule.length>30);
    }
    for(const id of Object.keys(experimentalStrategies)){
        assert.equal(pickStrategySupported(id,[id,...ids]),false);
        assert.ok(experimentalNote(id).risk);
    }
    assert.equal(strategyName("unrecognized@1"),"Unrecognized strategy");
    assert.equal(pickStrategySupported("unrecognized@1",["unrecognized@1"]),false);
    assert.match(pickStrategies["TA-003.futures@1"].rule,/Long or flat only/);
    assert.match(pickStrategies["TA-002.futures@1"].rule,/20-bar channel/);
    assert.notEqual(pickStrategies["TA-002.futures@1"].rule,pickStrategies["TA-002.futures@1"].testnet);
});

test("unknown observed labels are text, not inherited object properties",()=>{
    for(const value of ["constructor","__proto__","toString"]){
        assert.equal(categoryName(value),value);
        assert.equal(pickReason(value),"Engine reason: "+value);
    }
    assert.equal(categoryName(undefined),"Category unavailable");
    assert.match(pickReason("entry"),/hypothetical entry/);
});
