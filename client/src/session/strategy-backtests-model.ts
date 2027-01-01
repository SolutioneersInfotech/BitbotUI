/** Local selection and evidence presentation, not a backtest simulator. */
import type {components} from "../api/futures.generated.ts";
export const lookbacks=[
 {id:"15d",label:"15 days"},{id:"1m",label:"1 month"},{id:"3m",label:"3 months"},
 {id:"6m",label:"6 months"},{id:"1y",label:"1 year"},{id:"3y",label:"3 years"},{id:"5y",label:"5 years"},
] as const;
export type PeriodId=typeof lookbacks[number]["id"];
export type StrategyMode="TESTNET"|"PAPER";

export type BacktestResult=components["schemas"]["StrategyBacktestResult"];
export type BacktestPeriod=components["schemas"]["StrategyBacktestPeriod"];
export type BacktestBoard=components["schemas"]["StrategyBacktestBoard"];
export type BacktestState=
 | {kind:"loading"|"denied"|"unavailable"|"error";refreshing?:false}
 | {kind:"board";board:BacktestBoard;refreshing:boolean;refreshFailed?:boolean};

export function isPeriodId(value:string):value is PeriodId {
 return lookbacks.some(p=>p.id===value);
}
export function labelForPeriod(id:PeriodId){return lookbacks.find(p=>p.id===id)?.label??id;}
const decimal=/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;
const day=86_400_000;
const timestamp=(value:string|null)=>value===null?NaN:Date.parse(value);
const midnight=(value:string|null)=>{
 const t=timestamp(value);
 return Number.isFinite(t)&&t%day===0;
};
const goodCount=(value:number)=>Number.isSafeInteger(value)&&value>=0;
const baseStrategyIds=["TA-001.futures@1","TA-002.futures@1","TA-003.futures@1","TA-004.futures@1"];
const supportedTestnetIds=new Set([...baseStrategyIds,"grid.futures@1","donchian.futures@1","bands.futures@1"]);
const supportedPaperIds=new Set(baseStrategyIds);
// UTC calendar subtraction clamps the day when the target month is shorter.
export function periodStart(id:PeriodId,end:string){
 const at=Date.parse(end);
 if(!midnight(end))return NaN;
 if(id==="15d")return at-15*day;
 const months={ "1m":1,"3m":3,"6m":6,"1y":12,"3y":36,"5y":60 }[id];
 const value=new Date(at);
 const target=new Date(at);
 target.setUTCDate(1);
 target.setUTCMonth(target.getUTCMonth()-months);
 const last=new Date(target);
 last.setUTCMonth(last.getUTCMonth()+1);
 last.setUTCDate(0);
 target.setUTCDate(Math.min(value.getUTCDate(),last.getUTCDate()));
 return target.valueOf();
}
const exceedsHundred=(value:string)=>{
 const [whole,fraction=""]=value.replace(/^-/,'').split(".");
 return whole.length>3||(whole.length===3&&(whole!=="100"||/[1-9]/.test(fraction)));
};
export function decimalSign(value:string){
 if(!decimal.test(value))return undefined;
 return /[1-9]/.test(value)?value.startsWith("-")?-1:1:0;
}

/** A generated validator checks shape; these cross-field checks prevent a
 * malformed/stale period from presenting another strategy's evidence. */
export function validDailyBoard(board:BacktestBoard):boolean{
 if(board.source.kind!=="synthetic-lab"||board.source.frame!=="1d"||
    board.marketHistory.available!==false||board.marketHistory.reason!=="historical_source_rights_required")return false;
 if(board.periods.length===0)return board.status!=="ready"&&board.cut===null&&board.lastSuccess===null;
 if(board.status==="disabled"||board.status==="warming"||board.periods.length!==lookbacks.length||
    !midnight(board.cut)||!board.modelHash||!Number.isFinite(timestamp(board.lastSuccess)))return false;
 const ids=new Set<string>();
 for(const period of board.periods){
  if(!isPeriodId(period.id)||ids.has(period.id)||!midnight(period.start)||!midnight(period.end)||
     timestamp(period.end)!==timestamp(board.cut)||timestamp(period.start)!==periodStart(period.id,period.end)||
     timestamp(period.start)>=timestamp(period.end)||
     !goodCount(period.bars)||period.bars>(timestamp(period.end)-timestamp(period.start))/day||
     period.warmupBars!==22)return false;
  ids.add(period.id);
  if(period.results.length!==supportedTestnetIds.size+supportedPaperIds.size)return false;
  const seen=new Set<string>();
  for(const row of period.results){
   const key=JSON.stringify([row.mode,row.strategyId]);
   if(seen.has(key)||!(row.mode==="PAPER"&&supportedPaperIds.has(row.strategyId)||
      row.mode==="TESTNET"&&supportedTestnetIds.has(row.strategyId)))return false;
   if(row.mode==="PAPER"&&(row.status!=="unavailable"||row.reason!=="unsupported_strategy_mode")||
      row.mode==="TESTNET"&&row.reason==="unsupported_strategy_mode")return false;
   seen.add(key);
   if(row.status==="ready"){
    if(!period.dataHash||period.bars!==(timestamp(period.end)-timestamp(period.start))/day||
       row.reason!==null||row.netPct===null||row.drawdownPct===null||row.fills===null||
       decimalSign(row.netPct)===undefined||decimalSign(row.drawdownPct)===undefined||
       decimalSign(row.drawdownPct)===-1||exceedsHundred(row.drawdownPct)||
       decimalSign(row.netPct)===-1&&exceedsHundred(row.netPct)||!goodCount(row.fills)||row.fills>period.bars+1)return false;
   }else if(row.status!=="unavailable"||!row.reason||
     row.netPct!==null||row.drawdownPct!==null||row.fills!==null)return false;
  }
 }
 return true;
}
export function selectedEvidence(state:BacktestState,id:PeriodId){
 return state.kind==="board"?state.board.periods.find(period=>period.id===id):undefined;
}
export function strategyEvidence(period:BacktestPeriod|undefined,mode:StrategyMode,id:string){
 return period?.results.find(row=>row.mode===mode&&row.strategyId===id);
}
export const reasonLabels={
 insufficient_history:"Not enough qualified history for this window.",
 invalid_simulation:"No valid simulation result within the model’s limits.",
 unsupported_strategy_mode:"No compatible simulation for this strategy and execution mode yet.",
} as const;

export function boardRefreshInterval(board:BacktestBoard|undefined,now=Date.now()):number|false{
 if(board?.status==="disabled")return false;
 if(board?.status==="warming")return 60_000;
 if(board?.status==="degraded"||board?.status==="stale")return 300_000;
 const refresh=timestamp(board?.nextRefresh??null);
 // One read at/after the daily refresh, no per-selection fetch or broker polling.
 // Respect the daily schedule while the view remains open; focus can refetch stale data.
 return Number.isFinite(refresh)?Math.min(day,Math.max(60_000,refresh-now+5000)):900_000;
}
