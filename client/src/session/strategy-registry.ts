/**
 * Display metadata for exact strategy versions already advertised by Predator.
 * Pick rules are the shared futuresSignals/market scanner rules, not the
 * different TESTNET execution rules. Eligibility remains server-authoritative.
 */
export const pickStrategies = {
    "TA-001.futures@1": {name:"Trend Rider",family:"Trend following",
        rule:"Looks for aligned momentum and fast/slow EMA direction in a trending regime. Volatility informs sizing.",
        testnet:"Trend signal when the close is above or below both the previous close and the five-bar mean."},
    "TA-002.futures@1": {name:"Channel Breaker",family:"Breakout",
        rule:"Looks for a fresh close beyond the prior 20-bar channel and exits on the opposite 10-bar channel.",
        testnet:"Breakout signal beyond the highest high or lowest low of the four previous candles."},
    "TA-003.futures@1": {name:"Volatility Shield",family:"Volatility-adjusted allocation",
        rule:"Long or flat only. Uses qualified lagged volatility to size exposure; it does not generate short entries.",
        testnet:"Compares the close with its five-bar mean when the candle range is below 3% of the close."},
    "TA-004.futures@1": {name:"Range Master",family:"Mean reversion",
        rule:"Looks for an eligible range regime and a deviation of 1.5 standard deviations; exits on convergence or regime invalidation.",
        testnet:"Mean reversion signal beyond 0.5% either side of the five-bar closing mean."},
} as const;
export type PickStrategyId=keyof typeof pickStrategies;

export const experimentalStrategies = {
    "grid.futures@1":{name:"Grid Bot",family:"Range trading",
        rule:"Buy below or sell above the prior 20-bar mean at 1%, 2% and 3% crossings. Close the basket on a return to the mean.",
        risk:"Each level adds exposure. A sustained trend can compound losses. This grid uses market orders on candle closes, with no resting limits."},
    "donchian.futures@1":{name:"Donchian Breakout",family:"Trend following",
        rule:"Enter on a fresh close above the prior 20 highs or below the prior 20 lows. Exit on a break of the opposite 10-bar boundary.",
        risk:"False breakouts can cause repeated losses in sideways markets."},
    "bands.futures@1":{name:"Bollinger Re-entry",family:"Mean reversion",
        rule:"Enter when price closes back inside the 20-bar Bollinger Bands (two standard deviations). Exit at the moving average.",
        risk:"A strong trend can resume before price returns to the average."},
} as const;

export const strategyRegistry = {...pickStrategies,...experimentalStrategies} as const;
export function isPickStrategy(id:string):id is PickStrategyId{return Object.hasOwn(pickStrategies,id);}
export function strategyInfo(id:string){return Object.hasOwn(strategyRegistry,id)?strategyRegistry[id as keyof typeof strategyRegistry]:undefined;}
export function strategyName(id:string,advertised?:string){return strategyInfo(id)?.name??advertised??"Unrecognized strategy";}
export function pickStrategySupported(id:string,advertised:readonly string[]){return isPickStrategy(id)&&advertised.includes(id);}
export function experimentalNote(id:string){
    return Object.hasOwn(experimentalStrategies,id)?experimentalStrategies[id as keyof typeof experimentalStrategies]:undefined;
}
