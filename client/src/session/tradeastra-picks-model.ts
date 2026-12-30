import type {components} from "../api/futures.generated.ts";
import {isPickStrategy} from "./strategy-registry.ts";

export type IntelligenceBoard=components["schemas"]["TradeAstraPickBoard"];
export type IntelligencePick=IntelligenceBoard["items"][number];
export type IntelligenceConfidence=IntelligencePick["confidence"];
const intervals={"5m":300000,"15m":900000,"30m":1800000,"1h":3600000,"1d":86400000} as const;
const ZERO=BigInt(0);
const timestamp=(n:number)=>Number.isSafeInteger(n)&&n>0&&n<=253402300799999;
// Exact decimal comparison, avoiding rounded money or point calculations.
function atoms(n:string){
    if(!/^(0|[1-9]\d{0,19})(\.\d{1,18})?$/.test(n))throw Error("Invalid decimal");
    const [whole,fraction=""]=n.split(".");
    return BigInt(whole+fraction.padEnd(18,"0"));
}
export function coherentConfidence(c:IntelligenceConfidence){
    if(c.kind!=="prospective_net_directional_frequency"||![c.samples,c.successes,c.missing].every(n=>Number.isSafeInteger(n)&&n>=0)||c.successes>c.samples)return false;
    const reason=c.samples<30?"insufficient_prospective_samples":c.missing>c.samples/4?"insufficient_observation_coverage":null;
    if(reason)return c.reason===reason&&c.ratePct===null&&c.confidencePct===null&&c.intervalPct===null;
    // Verify, never construct for display, the producer's descriptive Wilson evidence.
    const n=c.samples,p=c.successes/n,z=1.959963984540054,z2=z*z,denom=1+z2/n;
    const mid=(p+z2/(2*n))/denom,half=z*Math.sqrt((p*(1-p)+z2/(4*n))/n)/denom;
    const lower=Math.max(0,Math.floor(100*(mid-half))),upper=Math.min(100,Math.ceil(100*(mid+half)));
    return c.reason===null&&c.ratePct===Math.round(p*100)&&c.confidencePct===lower&&c.intervalPct?.[0]===lower&&c.intervalPct?.[1]===upper;
}
export function coherentIntelligence(board:IntelligenceBoard){
    const {sourceCount:s,healthyCount:h,asOf,status,reason,items}=board;
    if(board.source!=="tradeastra"||h>s||items.length>h||!Number.isInteger(s)||!Number.isInteger(h)||h<0||s>4||
       (h===0?asOf!==null:asOf===null||!timestamp(asOf)))return false;
    switch(status){
        case "ready":if(s===0||h!==s||reason!==null)return false;break;
        case "warming":if(s===0||h!==0||reason!=="source_warming")return false;break;
        case "degraded":if(s===0||h>=s||reason!=="source_degraded")return false;break;
        case "unavailable":
            if(h!==0||!(reason==="scanner_disabled"?s>0:(reason==="licensed_source_required"||reason==="capacity_configuration_invalid")&&s===0))return false;
            break;
        default:return false;
    }
    if(new Set(items.map(p=>p.id)).size!==items.length||
       new Set(items.map(p=>[p.provider,p.environment,p.instrumentKey,p.productRevision,p.timeframe].join("/"))).size!==items.length)return false;
    return items.every(p=>{
        // The pinned scheduler only registers these actual qualified public
        // market-data providers, never fixture or simulation sources.
        if(p.provider!=="delta-india"||!["india-testnet","india-production"].includes(p.environment)||
           p.model!=="tradeastra-consensus.1"||p.hypothetical!==true||p.executionAuthority!=="NONE"||p.quoteCurrency!=="USD"||
           p.leverageSuggestion!==null||p.leverageReason!=="venue_margin_and_liquidation_model_required"||p.llmValidation!=="disabled")return false;
        const step=intervals[p.timeframe];
        if(!step||![p.cut,p.publishedAt,p.expiresAt].every(timestamp)||asOf===null||p.cut>asOf||
           p.cut%step!==0||p.expiresAt!==p.cut+step||p.publishedAt<p.cut+2000||p.publishedAt>=p.expiresAt)return false;
        if(p.votes.length!==4||new Set(p.votes.map(v=>v.strategy)).size!==4||p.votes.some(v=>!isPickStrategy(v.strategy)))return false;
        const agrees=p.votes.filter(v=>v.direction===p.direction).length;
        if(agrees<2||p.votes.some(v=>v.direction!=="NONE"&&v.direction!==p.direction)||!coherentConfidence(p.confidence))return false;
        try{
            const low=atoms(p.entryRange.low),high=atoms(p.entryRange.high),stop=atoms(p.stop),[t1,t2,t3]=p.targets.map(atoms);
            if(low<=ZERO||high<low||stop<=ZERO||p.targets.length!==3||t1<=ZERO||t2<=ZERO||t3<=ZERO||atoms(p.costPerUnit)<ZERO)return false;
            return p.direction==="BUY"?stop<low&&t1>high&&t2>t1&&t3>t2: p.direction==="SELL"&&stop>high&&t1<low&&t2<t1&&t3<t2;
        }catch{return false;}
    });
}
/** A rounded-up HTTP Date from the same-origin no-store response establishes
 * server read time, unlike candle cutoff/publication, which can be hours old.
 * Never re-age an old pick from first publication on a slow device clock.
 */
export function intelligenceReadTime(board:IntelligenceBoard,value:string|null){
    if(!value||!/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value))return null;
    const parsed=Date.parse(value)+1000;
    if(!timestamp(parsed)||new Date(parsed-1000).toUTCString()!==value||(board.asOf!==null&&board.asOf>parsed)||board.items.some(p=>p.publishedAt>parsed))return null;
    return parsed;
}
// A license/membership read is a point-in-time observation, not an enduring
// grant. A bounded read TTL prevents displaying potentially withdrawn rights.
export const INTELLIGENCE_READ_TTL_MS=60000;
export function intelligenceNow(serverAt:number|null,elapsedMs:number,wall=Date.now()){
    if(serverAt===null||!timestamp(serverAt)||!Number.isFinite(elapsedMs)||elapsedMs<0||elapsedMs>=INTELLIGENCE_READ_TTL_MS)return null;
    return Math.max(wall,serverAt+elapsedMs);
}
export function currentIntelligence(board:IntelligenceBoard,now:number|null){
    return now===null?[]:board.items.filter(p=>p.expiresAt>now);
}
