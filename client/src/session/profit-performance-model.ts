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

// The venue snapshot time and account/workspace query key, not the HTTP return
// time, are the validity cut. Reject duplicate identities instead of choosing
// one arbitrary amount in a contradictory typed response.
export function currentPerformance(account:Account|null,value:Performance|undefined,now=Date.now()):Performance|null{
    const open=openPositionCount(account);
    if(!account||!verifiedSnapshot(account,now)||!value||value.observedAt!==account.lastVerifiedAt||open===null||
        value.account.state==="flat"&&!flatAccountPnl(account,open)||
        value.account.state==="open_positions"&&open===0||
        value.account.state==="unavailable"||
        new Set(value.account.byCurrency.map(x=>x.currency)).size!==value.account.byCurrency.length||
        new Set(value.bots.map(x=>x.id)).size!==value.bots.length||
        value.account.state==="unverified_currency"&&value.account.byCurrency.some(r=>r.realizedOpen.value!==null||r.unrealized.value!==null)||
        value.account.state==="flat"&&value.account.byCurrency.some(r=>[r.realizedOpen.value,r.unrealized.value].some(v=>v!==null&&!/^0(?:\.0+)?$/.test(v))))return null;
    return value;
}

export function botPerformanceAt(data:Performance|null,bot:Bot,rows:Life[]){
    const matches=rows.filter(r=>r.id===bot.id);
    const lifecycle=matches.length===1?matches[0]:undefined;
    if(!data||!lifecycle||lifecycle.revision!==bot.revision||lifecycle.instrumentId!==bot.instrumentId||!lifecycle.snapshotFresh||lifecycle.verifiedAt!==data.observedAt||
        lifecycle.quarantined||lifecycle.disposition||lifecycle.lifecycle==="archived"||lifecycle.lifecycle==="quarantined")return undefined;
    return data.bots.find(r=>r.id===bot.id&&r.revision===bot.revision);
}

// Retain Command Center's verified-flat and exact venue-summary semantics.
export function openPositionCount(account:Account|null):number|null{
    return account?.positions.every(p=>/^-?\d+(?:\.\d+)?$/.test(p.size))?
        account.positions.filter(p=>!/^-?0+(?:\.0+)?$/.test(p.size)).length:null;
}
// Empty inventory is a zero open P&L only when the same broker cut does not
// supply a contradictory total. No lifetime realized value follows from flatness.
export function flatAccountPnl(account:Account|null,open=openPositionCount(account)):boolean{
    return !!account&&open===0&&(account.pnl.unrealized===null||/^-?0+(?:\.0+)?$/.test(account.pnl.unrealized));
}

// Predator #97 projects per-position amounts only after qualifying venue
// settlement and mark evidence. Never label a row from ambiguous catalog
// identity, invalid settlement token, or duplicate position identity.
export function positionSettlementCurrency(account:Account,position:Account["positions"][number]):string|null{
    const matches=account.instruments.filter(i=>i.id===position.productId);
    const currency=matches.length===1&&matches[0].symbol===position.symbol?matches[0].settlementCurrency:null;
    return currency&&/^[A-Z0-9]{1,12}$/.test(currency)&&account.positions.filter(p=>p.productId===position.productId).length===1?currency:null;
}
// The public position contract has no per-row qualification/version marker.
// Legacy producers can expose raw venue unrealizedPnl, while newer producers
// qualify it. Until the contract explicitly distinguishes those forms, only a
// verified, matching aggregate for the sole open position proves a row amount.
function canonicalPnl(value:string|null):string|null {
    if(value===null)return null;
    const match=/^(-?)(\d+)(?:\.(\d+))?$/.exec(value);
    if(!match)return null;
    const whole=match[2]!.replace(/^0+(?=\d)/, ""),fraction=(match[3]??"").replace(/0+$/, "");
    return whole==="0"&&!fraction?"0":match[1]+whole+(fraction?"."+fraction:"");
}
export function qualifiedPositionPnl(account:Account,position:Account["positions"][number],now=Date.now()):{value:string;currency:string}|null {
    if(!verifiedSnapshot(account,now)||openPositionCount(account)!==1||
        !account.positions.includes(position)||canonicalPnl(position.size)==="0"||
        account.positions.some(p=>!p.productId||canonicalPnl(p.size)==="0"&&p.unrealizedPnl!==null&&canonicalPnl(p.unrealizedPnl)!=="0")||
        new Set(account.positions.map(p=>p.productId)).size!==account.positions.length)return null;
    const currency=positionSettlementCurrency(account,position), aggregate=account.pnl.unrealized;
    if(!currency||account.pnl.currency!==currency||aggregate===null)return null;
    const normalized=canonicalPnl(aggregate);
    if(normalized===null||position.unrealizedPnl!==null&&canonicalPnl(position.unrealizedPnl)!==normalized)return null;
    return {value:aggregate,currency};
}
export function commandNeedsPerformance(account:Account|null):boolean{
    const open=openPositionCount(account);
    return !!account&&open!==null&&open>0&&!(account.pnl.currency&&account.pnl.unrealized!==null);
}
