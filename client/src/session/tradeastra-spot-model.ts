import type {components} from "../api/futures.generated.ts";
import {TradeAstraSpotBoard} from "../api/futures-validated.generated.js";

export type SpotBoard=components["schemas"]["TradeAstraSpotBoard"];
export type SpotObservation=components["schemas"]["TradeAstraSpotObservation"];
export const SPOT_READ_TTL_MS=60000;
const HOUR=3600000;
const identity="917ffcbec0424fe891c81c0430dbf13d0b264bf6ce506256f205ebe6453102f0";
const timestamp=(n:number)=>Number.isSafeInteger(n)&&n>0&&n<=253402300799999;
const reasons={
    disabled:["feature_disabled"],unconfigured:["source_unconfigured"],
    warming:["waiting_for_complete_hours","quality_policy_required","awaiting_evaluation"],
    degraded:["source_degraded","minimum_chunk_budget_insufficient","source_capacity_insufficient","insufficient_quality","evaluation_failed"],
    stale:["finalized_data_stale"],ready:[null],"healthy-empty":[null],
} as const;

// Validate the generated shape plus cross-field invariants, without deriving
// forecasts or filling any missing evidence in the browser.
export function coherentSpotBoard(value:unknown):value is SpotBoard {
    if(!TradeAstraSpotBoard(value))return false;
    const b=value,{coverage:c,instrument:i,observation:o,validUntil:u}=b;
    if(!(reasons[b.status] as readonly (string|null)[]).includes(b.reason))return false;
    const sealed=c.completeHours+c.missingHours,shown=b.status==="ready"||b.status==="healthy-empty";
    if(sealed+c.unscannedHours!==c.requiredHours||c.qualifiedHours!==null&&c.qualifiedHours>c.completeHours||
       (c.lastSealedCut===null)!==(sealed===0)||
       c.lastSealedCut!==null&&(!timestamp(c.lastSealedCut)||c.lastSealedCut%HOUR!==0||c.lastIngestionAt===null||c.lastSealedCut>c.lastIngestionAt)||
       c.lastIngestionAt!==null&&!timestamp(c.lastIngestionAt)||
       shown!==(o!==null)||shown!==(u!==null))return false;
    if(b.sourceCount===0)return (b.status==="disabled"||b.status==="unconfigured")&&i===null&&sealed===0&&
        c.lastIngestionAt===null&&c.qualifiedHours===null;
    if(!i||i.identity!==identity||b.status==="disabled"||b.status==="unconfigured")return false;
    if(b.reason==="quality_policy_required"&&(c.completeHours!==192||c.qualifiedHours!==null)||
       (b.reason==="awaiting_evaluation"||b.reason==="evaluation_failed")&&(c.completeHours!==192||c.qualifiedHours!==192)||
       b.reason==="insufficient_quality"&&(c.completeHours!==192||c.qualifiedHours===null||c.qualifiedHours===192))return false;
    if(o&&u!==null){
        const votes=Object.values(o.votes),bull=votes.filter(v=>v===1).length,bear=votes.filter(v=>v===-1).length;
        const direction=bull>=2&&bear===0?"bullish":bear>=2&&bull===0?"bearish":"neutral";
        if(o.direction!==direction||(direction==="neutral")!==(b.status==="healthy-empty")||
           !/[1-9]/.test(o.referencePrice)||c.completeHours!==192||c.qualifiedHours!==192||
           !timestamp(o.cut)||o.cut%HOUR!==0||!timestamp(o.asOf)||o.asOf<o.cut||c.lastSealedCut!==o.cut||
           !timestamp(u)||u<=o.asOf||u>o.cut+HOUR)return false;
    }
    return true;
}

export function spotReadTime(board:SpotBoard,value:string|null) {
    if(!value||!/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value))return null;
    const parsed=Date.parse(value)+1000;
    if(!timestamp(parsed)||new Date(parsed-1000).toUTCString()!==value||
       [board.coverage.lastSealedCut,board.coverage.lastIngestionAt,board.observation?.asOf].some(t=>t!==null&&t!==undefined&&t>parsed))return null;
    return parsed;
}
export function spotReadNow(serverAt:number|null,elapsed:number,wall=Date.now()){
    if(serverAt===null||!timestamp(serverAt)||!Number.isFinite(elapsed)||elapsed<0||elapsed>=SPOT_READ_TTL_MS)return null;
    const estimated=Math.ceil(Math.max(wall,serverAt+elapsed));
    return timestamp(estimated)?estimated:null;
}
export function spotCurrent(board:SpotBoard,now:number|null){
    if(now===null)return null;
    if(board.observation&&(board.validUntil===null||now>=board.validUntil||Math.floor(now/HOUR)*HOUR!==board.observation.cut))return null;
    return board;
}
