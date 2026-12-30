import type {components} from "../api/futures.generated.ts";
import {fresh,type Life} from "./retirement-state.ts";
import {evidenceClock,evidenceRemaining,type AstraEvidenceClock} from "./astra-evidence-clock.ts";
type Bot=components["schemas"]["TestnetBotReport"];
export type ResumePreview=components["schemas"]["TestnetResumePreview"];
export type ResumeSelection=Pick<ResumePreview,"id"|"revision"|"instrumentId"|"symbol"|"state">&{generation:string};
const lots=/^-?(?:0|[1-9]\d{0,15})$/;
const isLots=(value:unknown):value is string=>typeof value==="string"&&lots.test(value)&&value!=="-0";
const same=(p:ResumeSelection,bot:Pick<Bot,"id"|"revision"|"instrumentId"|"symbol"|"state">,row:Life|undefined)=>
 p.id===bot.id&&p.revision===bot.revision&&p.instrumentId===bot.instrumentId&&p.symbol===bot.symbol&&p.state===bot.state&&
 !!row&&row.id===p.id&&row.revision===p.revision&&row.instrumentId===p.instrumentId&&row.symbol===p.symbol&&row.generation===p.generation&&
 row.lifecycle===p.state&&!row.quarantined&&!row.archivedAt&&!row.disposition;
export function pristineStart(bot:Pick<Bot,"revision"|"state"|"lastSignal"|"lastError"|"orders"|"fills"|"activity">){
 return bot.state==="stopped"&&bot.revision==="1"&&bot.lastSignal===null&&bot.lastError===null&&Array.isArray(bot.orders)&&bot.orders.length===0&&
 Array.isArray(bot.fills)&&bot.fills.length===0&&Array.isArray(bot.activity)&&bot.activity.every(a=>a.event==="created");
}
const riskBlocked=(bot:Bot)=>/loss limit|authorization revoked|risk halt/i.test(bot.lastError??"")||bot.activity.slice(-3).some(a=>a.event==="risk_halt"||a.event==="authorization_revoked");
export function resumeCandidate(bot:Bot,row:Life|undefined,authorized:boolean,now=Date.now()):ResumeSelection|undefined{
 if(!authorized||pristineStart(bot)||riskBlocked(bot)||(bot.state!=="stopped"&&bot.state!=="paused")||!row?.generation||!fresh(row,now)||
 !isLots(row.confirmedLots)||!(bot.state==="paused"?row.reason==="not_stopped":["flat","account_busy","account_not_flat"].includes(row.reason)))return;
 const selection={id:bot.id,revision:bot.revision,instrumentId:bot.instrumentId,symbol:bot.symbol,state:bot.state,generation:row.generation};
 return same(selection,bot,row)?selection:undefined;
}
export function selectionStillMatches(selection:ResumeSelection,bot:Bot|undefined,row:Life|undefined,authorized:boolean){return authorized&&!!bot&&!riskBlocked(bot)&&same(selection,bot,row);}
export function previewMatches(p:ResumePreview,s:ResumeSelection){return p.mode==="TESTNET"&&p.id===s.id&&p.revision===s.revision&&p.generation===s.generation&&p.instrumentId===s.instrumentId&&p.symbol===s.symbol&&p.state===s.state;}
export function proofDeadline(p:ResumePreview){const observed=Date.parse(p.observedAt??"");return Number.isFinite(observed)?observed+15_000:0;}
/** No-store HTTP Date rounded down to seconds. Count all request latency
 * against the already-short observation TTL, and require a valid server clock. */
export function resumeClock(p:ResumePreview,date:string|null,start:number,monotonic=performance.now(),wall=Date.now()):AstraEvidenceClock|null{
    const until=proofDeadline(p),clock=evidenceClock(date,until,start,monotonic,wall);
    return clock&&until<=clock.serverAt+15000&&evidenceRemaining(clock,monotonic,wall)>0?clock:null;
}
export function resumeProofUsable(p:ResumePreview|undefined,s:ResumeSelection,now=Date.now(),latestObservation?:string|null,latestRecordedLots?:string|null){
 if(!p||!previewMatches(p,s)||!p.snapshotFresh||!p.previouslyRun||p.action!=="resume"||p.blockers.length||!p.proof||!/^[a-f0-9]{64}$/.test(p.proof)||p.workingOrders!==0||!isLots(p.positionLots)||!isLots(p.recordedLots)||p.positionLots!==p.recordedLots)return false;
 if(latestRecordedLots!==undefined&&latestRecordedLots!==p.recordedLots)return false;
 const observed=Date.parse(p.observedAt??""),latest=Date.parse(latestObservation??"");
 if(!Number.isFinite(observed)||observed>now||now>=proofDeadline(p)||Number.isFinite(latest)&&latest>observed)return false;
 return p.eligibility==="flat"&&p.positionLots==="0"||p.eligibility==="attributed_open"&&p.positionLots!=="0";
}
export const resumeBlockerText:Record<ResumePreview["blockers"][number],string>={
 broker_refresh_required:"A fresh verified TESTNET snapshot is required. Close the review and refresh your broker.",
 position_unverified:"The broker position cannot be uniquely verified.",working_orders:"Working orders remain on this instrument. Review them before continuing.",
 unknown_intent:"An unresolved execution intent remains. Reconcile the existing order history.",pending_stop:"A stop or protective operation has not completed.",
 peer_active:"Another bot is active on this instrument.",peer_inventory_unverified:"Another bot's inventory or history is not verified.",
 retirement_or_quarantine:"This bot or instrument is retired or quarantined; restart is blocked.",daily_risk_halted:"The current daily risk limit or protective policy has halted entries.",
 risk_evidence_unavailable:"Recorded risk or position history is incomplete or cannot be verified.",position_mismatch:"Observed position lots do not match recorded bot lots. Manual changes need reconciliation.",
 protective_threshold:"The observed position breaches a protection threshold or size limit.",not_stopped:"Only stopped or paused bots may be reviewed for resume.",
 deployment_hold:"New entries are temporarily held by deployment safeguards.",account_changed:"The bound account or observed evidence changed during review.",
 execution_disarmed:"TESTNET execution is not armed.",identity_unverified:"Session or owner identity could not be verified. Sign in and recheck your workspace.",
};

export type ResumeGuard={preview:ResumePreview;clock:AstraEvidenceClock|null;wallMax:number;invalid:boolean};
export function advanceResumeCut(prior:number,observation?:string|null){
    const observed=Date.parse(observation??"");
    return Number.isFinite(observed)?Math.max(prior,observed):prior;
}
/** Mutates only the dialog-local in-memory proof guard, never backend state. */
export function verifyResumeGuard(guard:ResumeGuard|undefined,p:ResumePreview|undefined,s:ResumeSelection,current:boolean,maxCut:number,recorded?:string|null,wall=Date.now(),monotonic=performance.now()){
    if(!p||!guard||guard.preview!==p||guard.invalid)return false;
    const latest=Number.isFinite(maxCut)?new Date(maxCut).toISOString():undefined;
    if(!current||!guard.clock||wall<guard.wallMax||evidenceRemaining(guard.clock,monotonic,wall)<=0||!resumeProofUsable(p,s,wall,latest,recorded)){
        guard.invalid=true;return false;
    }
    guard.wallMax=wall;return true;
}
