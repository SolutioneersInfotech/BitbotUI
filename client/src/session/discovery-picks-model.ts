import type {components,operations} from "../api/futures.generated";
import {pickStrategies,isPickStrategy,strategyName} from "./strategy-registry.ts";

export type DiscoveryFilters=NonNullable<operations["discoverExpertPicks"]["parameters"]["query"]>;
export type DiscoveryBoard=components["schemas"]["DiscoveryPickBoard"];
export type DiscoveryPick=DiscoveryBoard["items"][number];

export const DISCOVERY_STRATEGIES=Object.keys(pickStrategies) as NonNullable<DiscoveryFilters["strategyId"]>[];
export const DISCOVERY_CATEGORIES=["crypto","metals","oil","equity-index","equity"] as const satisfies readonly NonNullable<DiscoveryFilters["category"]>[];
const CUT=230,CUTOFF=(1000+CUT)*86400000;
const cursorPattern=/^[a-f0-9]{64}:[1-9]\d{0,2}$/;
const offset=(cursor?:string)=>cursor?Number(cursor.split(":")[1]):0;
const before=(iso:unknown)=>typeof iso==="string"&&Number.isFinite(Date.parse(iso))&&Date.parse(iso)<=CUTOFF;
const price=(s:string)=>/^\d{1,32}(?:\.\d{1,32})?$/.test(s);

/** Validate semantic constraints not expressible in the shared ExpertPick schema.
 * The producer's shared fixture never carries private workspace or execution authority.
 */
export function coherentDiscovery(board:DiscoveryBoard,filters:DiscoveryFilters){
    if(board.origin!=="SIMULATED"||board.environment!=="LAB"||board.source!=="synthetic-fixture.1"||
       board.replayCut!==CUT||Date.parse(board.dataAsOf)!==CUTOFF||board.evaluation!=="COMPLETE")return false;
    if(board.strategies.length!==DISCOVERY_STRATEGIES.length||
       new Set(board.strategies.map(s=>s.id)).size!==DISCOVERY_STRATEGIES.length||
       board.strategies.some(s=>!isPickStrategy(s.id)||s.label!==strategyName(s.id))||
       board.categories.length!==DISCOVERY_CATEGORIES.length||!DISCOVERY_CATEGORIES.every(c=>board.categories.includes(c)))return false;
    const start=offset(filters.cursor);
    if(filters.cursor&&(!cursorPattern.test(filters.cursor)||start%20!==0||start>=board.count))return false;
    if(board.items.length!==Math.min(20,Math.max(0,board.count-start)))return false;
    if(start+board.items.length<board.count){
        if(!board.nextCursor||!cursorPattern.test(board.nextCursor)||offset(board.nextCursor)!==start+20||
           filters.cursor&&board.nextCursor.split(":")[0]!==filters.cursor.split(":")[0])return false;
    }else if(board.nextCursor!==null)return false;
    if(new Set(board.items.map(p=>p.pickId)).size!==board.items.length)return false;
    return board.items.every(p=>{
        const history=filters.view==="history";
        if(p.origin!=="SIMULATED"||p.basis!=="finalized-synthetic-close"||p.previewAuthority!=="NONE"||
           p.probability!==null||p.expectedRoePct!==null||p.leverageSuggestion!==null||
           p.timeframe!=="1d"||!isPickStrategy(p.strategyId)||!p.symbol||!p.category||
           !board.categories.includes(p.category as DiscoveryBoard["categories"][number])||
           p.instrumentId!==`synthetic.${p.symbol}.1`||!before(p.effectiveAt)||!before(p.availableAt)||!before(p.asOf)||
           Date.parse(String(p.availableAt))<Date.parse(p.effectiveAt)||Date.parse(String(p.asOf))<Date.parse(String(p.availableAt))||
           Date.parse(p.expiresAt)<=Date.parse(p.effectiveAt)||
           (history?p.status==="ACTIVE":p.status!=="ACTIVE"||Date.parse(p.expiresAt)<=CUTOFF)||
           (filters.strategyId&&p.strategyId!==filters.strategyId)||(filters.category&&p.category!==filters.category)||
           (filters.direction&&p.direction!==filters.direction)||!price(p.entryRange.low)||!price(p.entryRange.high)||
           !price(p.stop)||p.targets.some(t=>!price(t.price)||!price(t.rewardPerRisk))||
           !Array.isArray(p.revisions)||p.revisions.some(r=>!r||!before(r.at))||
           !Array.isArray(p.historicalOutcomes)||p.historicalOutcomes.some(o=>!before(o.observedAt)||
               o.quality!=="HYPOTHETICAL"||o.basis!=="finalized-synthetic-close"))return false;
        return true;
    });
}
export function discoveryPageLabel(board:DiscoveryBoard,cursor?:string){
    const start=offset(cursor);
    return board.count===0?"0 plans":`${start+1}–${start+board.items.length} of ${board.count} hypothetical plans`;
}
