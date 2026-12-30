import type {components,operations} from "../api/futures.generated.ts";
import {authorizedFrame} from "./pick-chart-state.ts";
import {pickStrategies,type PickStrategyId} from "./strategy-registry.ts";

export type MarketFilters=NonNullable<operations["marketPickBoard"]["parameters"]["query"]>;
export type Board=components["schemas"]["MarketPickBoard"];
export type Pick=components["schemas"]["MarketPick"];
type Scan=Board["scans"][number];
export const strategies=Object.fromEntries(Object.entries(pickStrategies).map(([id,info])=>[id,info.name])) as Record<PickStrategyId,string>;
const intervals={"1m":60000,"5m":300000,"15m":900000,"30m":1800000,"1h":3600000,"1d":86400000};
// A slow workstation clock must not freeze a snapshot at the server's as-of time.
export function evidenceTime(asOf:number,received:number,now=Date.now()){
    return Math.max(now,asOf+Math.max(0,now-received));
}
export function health(scan:Scan,now:number){
    if(!(Date.parse(scan.until)>now))return "Unavailable";
    if(scan.health==="warming")return "Warming";
    if(scan.health==="degraded")return "Degraded";
    // Same exclusive boundary as the producer, including its two-second finalization delay.
    return scan.fresh&&scan.cut!==null&&scan.cut<=now&&now<scan.cut+intervals[scan.timeframe]+2000?"Fresh":"Stale";
}
export function matchingScan(board:Board,pick:Pick,now:number){
    if(!board.available)return;
    return board.scans.find(s=>s.scanId===pick.scanId&&s.instrumentKey===pick.instrumentKey&&
        s.strategy===pick.strategy&&s.timeframe===pick.timeframe&&Date.parse(s.until)>now);
}
export function opportunities(board:Board,history:boolean,now:number){
    return board.items.filter(p=>{
        const scan=matchingScan(board,p,now);
        if(!scan||p.at>board.asOf||p.publishedAt>p.at||p.cut>p.publishedAt)return false;
        if(history)return p.status!=="ACTIVE";
        return p.status==="ACTIVE"&&p.expiresAt>now&&health(scan,now)==="Fresh"&&scan.cut!==null&&scan.cut>=p.cut;
    }).sort((a,b)=>history?b.at-a.at:b.score.points-a.score.points||b.at-a.at||a.pickId.localeCompare(b.pickId));
}
export function outcome(p:Pick){
    if(p.reason==="crossed_unconfirmed")return "Crossed unconfirmed · no observed entry";
    if(p.status==="AMBIGUOUS")return "Ambiguous · observation order unknown";
    return p.status.replaceAll("_"," ")+" · "+p.event.replaceAll("_"," ");
}

const validTime=(n:number)=>Number.isSafeInteger(n)&&n>0&&n<=253402300799999;
export function marketFrame(board:Board,pick:Pick,now:number){
    const chart=board.chart;
    if(!chart||!matchingScan(board,pick,now)||chart.pickId!==pick.pickId||chart.revision!==pick.revision||
        chart.scanId!==pick.scanId||chart.productRevision!==pick.productRevision||chart.instrumentKey!==pick.instrumentKey||
        chart.symbol!==pick.symbol||chart.strategy!==pick.strategy||chart.timeframe!==pick.timeframe||
        chart.manifestHash!==pick.manifestHash||chart.publishedAt!==pick.publishedAt||chart.cut!==pick.cut||
        chart.direction!==pick.direction||chart.stop!==pick.stop||chart.entryRange.low!==pick.entryRange.low||
        chart.entryRange.high!==pick.entryRange.high||chart.targets.some((price,i)=>price!==pick.targets[i])||
        !validTime(chart.publishedAt)||chart.publishedAt>board.asOf||chart.at!==pick.at||chart.at>board.asOf||
        chart.bars.at(-1)?.closesAt!==chart.cut)return;
    const step=intervals[chart.timeframe];
    if(chart.bars.some((b,i)=>!validTime(b.availableAt)||!validTime(b.closesAt)||b.opensAt+step!==b.closesAt||
        b.closesAt!==chart.cut-(chart.bars.length-i-1)*step))return;
    return authorizedFrame({
        pickId:chart.pickId,revision:String(chart.revision),instrumentId:chart.instrumentKey,timeframe:chart.timeframe,
        asOf:new Date(chart.publishedAt).toISOString(),source:chart.origin,featureVersion:chart.featureVersion,dataHash:chart.manifestHash,
        series:chart.bars.map(b=>({closesAt:new Date(b.closesAt).toISOString(),availableAt:new Date(b.availableAt).toISOString(),
            high:b.high,low:b.low,close:b.close})),
        levels:{entryRange:chart.entryRange,stop:chart.stop,targets:chart.targets.map((price,i)=>({price,id:"TP"+(i+1)}))}
    },pick.pickId,String(pick.revision));
}
