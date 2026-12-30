import type {components} from "../api/futures.generated.ts";
export type HistoryBoard=components["schemas"]["TradeAstraIntelligenceHistory"];
export type HistorySeries=components["schemas"]["TradeAstraIntelligenceHistorySeries"];
export type HistoryDay=components["schemas"]["TradeAstraIntelligenceHistoryDay"];
export type HistoryCounts=components["schemas"]["TradeAstraIntelligenceHistoryCounts"];
export type Period=HistoryBoard["period"];
export type HistoryRequest={period:Period;page:0|1|2;asOf?:number;scopeToken?:string};
export type HistoryRead={board:HistoryBoard;serverAt:number;monotonicAt:number};
export type HistorySnapshot={pages:HistoryRead[];latest:HistoryRead};
const DAY=86400000, PIN_TTL=300000, DISPLAY_TTL=60000;
const periods={"7d":7,"30d":30,"90d":90} as const;
const timestamp=(n:number)=>Number.isSafeInteger(n)&&n>0&&n<=253402300799999;
export const historyKey=(s:HistorySeries)=>JSON.stringify([s.provider,s.environment,s.instrumentKey,s.productRevision,s.timeframe]);
const sum=(c:HistoryCounts)=>c.success+c.failure+c.missing;
export function coherentHistory(b:HistoryBoard,r:HistoryRequest){
    if(!Object.hasOwn(periods,r.period)||b.source!=="tradeastra"||b.period!==r.period||b.page!==r.page||r.page*30>=periods[r.period]||
        !timestamp(b.asOf)||!timestamp(b.windowStart)||!timestamp(b.windowEnd)||b.sourceCount!==b.series.length||
        (r.page===0&&(r.asOf!==undefined||r.scopeToken!==undefined))||(r.page>0&&(b.asOf!==r.asOf||!r.scopeToken)))return false;
    const anchor=Math.floor(b.asOf/DAY)*DAY,start=anchor-(Math.min(periods[r.period],(r.page+1)*30)-1)*DAY,
        end=r.page===0?b.asOf+1:anchor-(r.page*30-1)*DAY;
    if(b.windowStart!==start||b.windowEnd!==end)return false;
    if(b.status==="unavailable")return b.reason!==null&&b.sourceCount===0&&b.scopeToken===null&&b.nextPage===null;
    if(b.status!=="ready"||b.reason!==null||!b.scopeToken||b.sourceCount<1||b.sourceCount>4||
        (r.page>0&&b.scopeToken!==r.scopeToken)||b.nextPage!==((r.page+1)*30<periods[r.period]?r.page+1:null)||
        new Set(b.series.map(historyKey)).size!==b.series.length)return false;
    return b.series.every(s=>s.provider!=="fixture"&&s.environment!=="simulation"&&s.model==="tradeastra-consensus.1"&&s.horizonBars===5&&
        s.days.length===Math.ceil((end-start)/DAY)&&s.days.reduce((n,d)=>n+sum(d.buy)+sum(d.sell),0)<=2000&&
        s.days.every((d,i)=>d.dateUtc===new Date(start+i*DAY).toISOString().slice(0,10)&&d.partial===(start+(i+1)*DAY>end)&&
            [d.buy,d.sell].every(c=>[c.success,c.failure,c.missing].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=2000))));
}
export function historyServerTime(board:HistoryBoard,date:string|null){
    if(!date||!/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(date))return null;
    const upper=Date.parse(date)+1000;
    if(!timestamp(upper)||new Date(upper-1000).toUTCString()!==date||board.asOf>upper||board.asOf<upper-PIN_TTL-1000)return null;
    return upper;
}
export function historyFresh(read:HistoryRead,monotonic=performance.now(),wall=Date.now()){
    const elapsed=monotonic-read.monotonicAt;
    return Number.isFinite(elapsed)&&elapsed>=0&&elapsed<DISPLAY_TTL&&Number.isFinite(wall)&&timestamp(read.serverAt)&&
        Math.max(wall,read.serverAt+elapsed)<read.board.asOf+PIN_TTL&&Math.max(wall,read.serverAt+elapsed)<read.serverAt+DISPLAY_TTL;
}
export function joinHistory(previous:HistorySnapshot|undefined,next:HistoryRead):HistorySnapshot|null{
    const b=next.board;
    if(b.status!=="ready")return null;
    if(!previous)return b.page===0?{pages:[next],latest:next}:null;
    const old=previous.latest.board;
    if(b.period!==old.period||b.asOf!==old.asOf||b.scopeToken!==old.scopeToken||b.page!==old.nextPage||b.windowEnd!==old.windowStart||
        b.sourceCount!==old.sourceCount||b.series.some(s=>!old.series.some(o=>historyKey(o)===historyKey(s))))return null;
    return {pages:[...previous.pages,next],latest:next};
}
export function historySeries(snapshot:HistorySnapshot){
    return snapshot.pages[0].board.series.map(s=>({...s,days:[...snapshot.pages].reverse().flatMap(p=>p.board.series.find(x=>historyKey(x)===historyKey(s))!.days)}));
}
export function historyTotals(series:HistorySeries[],direction:"both"|"buy"|"sell"){
    const total:HistoryCounts={success:0,failure:0,missing:0};
    for(const s of series)for(const d of s.days)for(const c of direction==="both"?[d.buy,d.sell]:[d[direction]]){
        total.success+=c.success;total.failure+=c.failure;total.missing+=c.missing;
    }
    return total;
}
