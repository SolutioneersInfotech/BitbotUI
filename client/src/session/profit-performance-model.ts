import type {components} from "../api/futures.generated";
import {verifiedSnapshot} from "./testnet-state.ts";
import type {Life} from "./retirement-state.ts";

type Models=components["schemas"];
export type Performance=Models["TestnetPerformance"];
export type PerformanceValue=Models["TestnetPerformanceValue"];
export type Account=Models["TestnetBrokerStatus"];
export type Bot=Models["TestnetBotReport"];

export const performanceReason:Record<Exclude<PerformanceValue["reason"],"available">,string>={
    snapshot_unavailable:"A current verified broker snapshot is required.",
    missing_evidence:"Required amount or commission evidence is missing.",
    unverified_currency:"Settlement currency or contract terms are unverified.",
    missing_mark:"A verified current position mark is missing.",
    inventory_mismatch:"The journal does not establish exclusive current-position attribution.",
    incomplete_journal:"Confirmed execution evidence is incomplete or ambiguous.",
};

const canonicalCut=(value:string|null):value is string=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)&&
    Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;
// Validate the shared envelope independently from account/bot evidence. A
// legacy response can match the broker cut but still lacks qualification.
export function currentPerformance(account:Account|null,value:Performance|undefined,now=Date.now()):Performance|null{
    if(!account||account.provider!=="delta-india"||account.environment!=="india-testnet"||account.mode!=="TESTNET"||
        !verifiedSnapshot(account,now)||!value||value.mode!=="TESTNET"||!canonicalCut(value.observedAt)||value.observedAt!==account.lastVerifiedAt||
        new Set(value.bots.map(x=>x.id)).size!==value.bots.length)return null;
    return value;
}
export function qualifiedAccountPerformance(account:Account|null,value:Performance|null|undefined,now=Date.now()):Performance["account"]|null{
    if(!account||!value||!currentPerformance(account,value,now)||value.accountPnlEvidence?.revision!=="verified-account-pnl.1"||
        value.accountPnlEvidence.observedAt!==value.observedAt)return null;
    const projection=value.account,open=openPositionCount(account),rows=projection.byCurrency;
    if(projection.state==="unavailable"||new Set(rows.map(x=>x.currency)).size!==rows.length||rows.some(x=>!validCurrency(x.currency)))return null;
    // Marked withholding is not authority to display any numerical value.
    if(projection.state==="unverified_currency")return rows.length===0&&account.pnl.unrealized===null&&account.pnl.currency===null?projection:null;
    if(open===null||projection.state==="flat"&&(!compatibleFlatAccount(account,open)||!matchingFlatProjection(account,open,rows,now)))return null;
    if(projection.state==="open_positions"){
        if(open===0||!rows.length)return null;
        // The producer derives the optional legacy scalar from the same proof;
        // use it only as a consistency guard, never as a source of displayed P&L.
        if(rows.length===1?(account.pnl.currency!==rows[0].currency||account.pnl.unrealized!==rows[0].unrealized.value):
            (account.pnl.currency!==null||account.pnl.unrealized!==null))return null;
    }
    return projection;
}
export function qualifiedBotEvidence(data:Performance,item:Performance["bots"][number]){
    return canonicalCut(data.observedAt)&&item.pnlEvidence?.revision==="verified-bot-pnl.1"&&item.pnlEvidence.observedAt===data.observedAt&&
        validCurrency(item.currency)&&[item.realized,item.unrealized,item.fees].some(v=>v.reason==="available"&&v.value!==null);
}
export function botPerformanceAt(data:Performance|null,bot:Bot,rows:Life[]){
    const matches=rows.filter(r=>r.id===bot.id);
    const lifecycle=matches.length===1?matches[0]:undefined;
    if(!data||!lifecycle||lifecycle.revision!==bot.revision||lifecycle.instrumentId!==bot.instrumentId||!lifecycle.snapshotFresh||lifecycle.verifiedAt!==data.observedAt||
        lifecycle.quarantined||lifecycle.disposition||lifecycle.lifecycle==="archived"||lifecycle.lifecycle==="quarantined")return undefined;
    const matchesData=data.bots.filter(r=>r.id===bot.id);
    const item=matchesData.length===1?matchesData[0]:undefined;
    if(!item||item.revision!==bot.revision)return undefined;
    if(qualifiedBotEvidence(data,item))return item;
    // An entirely withheld row may explain missing evidence; it cannot
    // claim a numeric amount or settlement denomination without a marker.
    if([item.realized,item.unrealized,item.fees].every(v=>v.reason!=="available"&&v.value===null))return {...item,currency:null};
    return undefined;
}

// Retain Command Center's verified-flat and exact venue-summary semantics.
export function openPositionCount(account:Account|null):number|null{
    return account?.positions.every(p=>/^-?\d+(?:\.\d+)?$/.test(p.size))?
        account.positions.filter(p=>!/^-?0+(?:\.0+)?$/.test(p.size)).length:null;
}
export const validCurrency=(value:string|null):value is string=>typeof value==="string"&&/^[A-Z0-9]{1,12}$/.test(value);
const zero=(value:string|null)=>typeof value==="string"&&/^-?0+(?:\.0+)?$/.test(value);
// A display-only empty position list is not proof of zero. It is only
// compatible with independent same-cut account performance evidence.
export function compatibleFlatAccount(account:Account|null,open=openPositionCount(account)):boolean{
    return !!account&&open===0&&(account.pnl.unrealized===null?account.pnl.currency===null:
        zero(account.pnl.unrealized)&&validCurrency(account.pnl.currency));
}
export function flatAccountPnl(account:Account|null,open=openPositionCount(account),now=Date.now()):boolean{
    return !!account&&verifiedSnapshot(account,now)&&open===0&&zero(account.pnl.unrealized)&&validCurrency(account.pnl.currency);
}
// Both producer views derive from the same verified raw position/wallet proof.
// A single denomination is returned as explicit scalar and row; an empty
// breakdown has no scalar or denomination. Reject old partial/mixed shapes.
function matchingFlatProjection(account:Account,open:number|null,rows:Performance["account"]["byCurrency"],now:number){
    if(rows.length===0)return account.pnl.unrealized===null&&account.pnl.currency===null;
    return rows.length===1&&flatAccountPnl(account,open,now)&&rows[0].currency===account.pnl.currency&&
        [rows[0].realizedOpen,rows[0].unrealized].every(v=>v.reason==="available"&&zero(v.value));
}

// Predator #97 projects per-position amounts only after qualifying venue
// settlement and mark evidence. Never label a row from ambiguous catalog
// identity, invalid settlement token, or duplicate position identity.
export function positionSettlementCurrency(account:Account,position:Account["positions"][number]):string|null{
    const matches=account.instruments.filter(i=>i.id===position.productId);
    const currency=matches.length===1&&matches[0].symbol===position.symbol?matches[0].settlementCurrency:null;
    return currency&&/^[A-Z0-9]{1,12}$/.test(currency)&&account.positions.filter(p=>p.productId===position.productId).length===1?currency:null;
}
// Only the explicit producer-qualified proof for this exact row and current
// account cut is renderable. Older producers may ignore the opt-in query, and
// newer producers intentionally omit proof when facts conflict. In either case
// the raw amount and even a matching single-position total are not a substitute.
export function qualifiedPositionPnl(account:Account,position:Account["positions"][number],now=Date.now()):
    {value:string;currency:string;method:Models["TestnetPositionPnlEvidence"]["method"]}|null {
    const proof=position.unrealizedPnlEvidence,observedAt=account.lastVerifiedAt;
    if(account.provider!=="delta-india"||account.environment!=="india-testnet"||account.mode!=="TESTNET"||
        !verifiedSnapshot(account,now)||!account.positions.includes(position)||!proof||
        !/^[1-9]\d{0,19}$/.test(position.productId)||!/^-?[1-9]\d{0,14}$/.test(position.size)||
        proof.revision!=="verified-position-pnl.1"||proof.productId!==position.productId||proof.size!==position.size||
        proof.observedAt!==observedAt||typeof observedAt!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(observedAt)||
        new Date(observedAt).toISOString()!==observedAt||typeof proof.amount!=="string"||proof.amount.length>64||
        !/^-?(?:0|[1-9]\d*)(?:\.\d{1,18})?$/.test(proof.amount)||proof.amount!==position.unrealizedPnl||
        (proof.method!=="venue_reported"&&proof.method!=="linear_mark"))return null;
    const currency=positionSettlementCurrency(account,position);
    if(!currency||proof.currency!==currency)return null;
    return {value:proof.amount,currency,method:proof.method};
}
export function commandNeedsPerformance(account:Account|null,now=Date.now()):boolean{
    // Even an apparently complete legacy scalar must not qualify a claim.
    // Every current Command Center cut uses the same coalesced opt-in read.
    return !!account&&verifiedSnapshot(account,now);
}
