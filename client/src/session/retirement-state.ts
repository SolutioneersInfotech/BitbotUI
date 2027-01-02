import type {components} from "../api/futures.generated.ts";

type Schema=components["schemas"];
export type Life=Schema["TestnetLifecycle"]["items"][number];
export type Filter="active"|"archived"|"all";
export type Operation=Life["actions"][number];
export type Preview=Schema["TestnetReconciliationPreview"];

const reasons:Record<string,string>={
    testnet_resume_preview_changed:"The reviewed position, orders, or bot revision changed. Refresh and request another preview.",
    testnet_resume_refresh_required:"The verified position snapshot expired. Refresh the broker and request another preview.",
    testnet_resume_preview_required:"A current Resume preview and explicit confirmation are required.",
    testnet_reconciliation_required:"The existing position or execution history is not reconciled. Review the current evidence before proceeding.",

    not_stopped:"Bot is not stopped",
    emergency_pending:"Wait for verified emergency reconciliation before retiring this bot.",
    inventory_mismatch:"Confirmed bot inventory differs from the flat exchange account. Review closure evidence.",
    incomplete_inventory:"Incomplete fill history. Resolve missing execution evidence before retiring.",
    pending_execution:"An order outcome is unresolved on this account. Check bot activity and Delta order history. Refresh after verification.",
    account_busy:"Stop running bots and complete pending stops before retiring.",
    account_not_flat:"Resolve remaining positions on the entire TESTNET account, then refresh the broker.",
    outstanding_orders:"Resolve open orders across the TESTNET account, then refresh the broker.",
    administrative_grant_required:"Ask your administrator to verify tenant and member permissions and the installed retirement migration. Quarantine remains permanent.",
    invalid_disposition:"Account binding or historical evidence changed. Ask an administrator to review this bot ID and the original disposition.",
    revision_or_state:"Bot state changed. Refresh and review its latest revision.",
    account_changed:"Account binding changed. Refresh and verify the account.",
    evidence_changed:"Inventory changed. Refresh and preview again.",
    manual_order_unverified:"Check the external order ID. A complete reduce-only closure is required.",
    preview_expired_or_changed:"Evidence changed or expired. Request another preview.",
    refresh_required:"Refresh the exchange snapshot to check eligibility.",
    intervening_fills:"Other fills prevent unique attribution. Review account history.",
    ambiguous_close:"Shared or conflicting history prevents automatic attribution. Request administrative review.",
    invalid_history:"Invalid exchange history. Check your TESTNET fills before continuing.",
    incomplete_close_history:"Fill history cannot prove the entire closure. Check the order and fills.",
    history_conflict:"Exchange and local fill records conflict. Review execution evidence.",
    quarantined:"Attribution permanently frozen. This instrument cannot be reused.",
    manual_close:"External closure recorded. Historical fills remain unchanged.",
};
export const reasonText=(code:string)=>Object.hasOwn(reasons,code)?reasons[code]:"";
export function lifecycleError(status:number,code?:unknown,message?:unknown){
    if(status===409&&code==="testnet_reconciliation_required"&&message==="Reconciliation required: peer_inventory_unverified")
        return "Another bot’s inventory on this instrument has not been verified. Review current broker and bot reconciliation evidence before proceeding.";
    return (typeof code==="string"&&reasonText(code))||
        ({401:"Sign in again to manage TESTNET bots.",403:"Verify account access and session permissions.",
          404:"Check this bot’s visibility and the deployed lifecycle API version.",
          409:"Refresh account and bot state. Check flatness, open orders and the selected revision.",
          422:"Check the order ID and confirmation fields.",429:"Wait for the TESTNET request limit to reset."} as Record<number,string>)[status]||
        "Check TESTNET connectivity and refresh the bot list before retrying.";
}
export class LifecycleError extends Error {}
type Command=Schema["TestnetBotCommand"];
export type CommandProblemTarget={kind:"create";symbol:string}|{kind:"bot";id:string;revision:string;action:Exclude<Command["action"],"create">};
export function commandProblemTarget(command:Command,symbol?:string):CommandProblemTarget|undefined{
    if(command.action==="create")return {kind:"create",symbol:symbol??"selected instrument"};
    return command.id&&command.revision?{kind:"bot",id:command.id,revision:command.revision,action:command.action}:undefined;
}
export function matchesCommandProblem(target:CommandProblemTarget|undefined,bot:Pick<Schema["TestnetBotReport"],"id"|"revision">){
    return target?.kind==="bot"&&target.id===bot.id&&target.revision===bot.revision;
}
export function fresh(row:Life,now=Date.now()){
    const age=now-Date.parse(row.verifiedAt??"");
    return row.snapshotFresh&&age>=0&&age<15000;
}
export function label(r:Life){
    if(r.lifecycle==="archived")return "Archived";
    if(r.quarantined||r.lifecycle==="quarantined")return "Quarantined";
    if(r.lifecycle==="reconciled")return "Stopped · Reconciled";
    if(["inventory_mismatch","incomplete_inventory","pending_execution","invalid_disposition"].includes(r.reason))return "Reconciliation Required";
    return {running:"Running",paused:"Paused",stopped:"Stopped",emergency_stopped:"Emergency stopped"}[r.lifecycle];
}
export function canActivate(row:Life|undefined,bot:Pick<Schema["TestnetBotReport"],"id"|"revision"|"state"|"instrumentId">,current:boolean){
    return !!row&&current&&fresh(row)&&!!row.generation&&!row.quarantined&&!row.archivedAt&&!row.disposition&&
        row.id===bot.id&&row.instrumentId===bot.instrumentId&&row.revision===bot.revision&&row.lifecycle===bot.state&&
        ((bot.state==="stopped"&&row.confirmedLots==="0"&&["flat","account_busy","account_not_flat"].includes(row.reason))||(bot.state==="paused"&&row.reason==="not_stopped"));
}
export function permitted(row:Life,current:boolean):Operation[]{
    if(!["stopped","emergency_stopped","reconciled","quarantined"].includes(row.lifecycle)||!current||!row.generation||!fresh(row)||row.lifecycle==="archived"||row.archivedAt)return [];
    if(row.quarantined||row.lifecycle==="quarantined"||row.disposition==="quarantine"||row.disposition==="owner_flat_attribution_unknown"){
        return row.lifecycle==="quarantined"&&row.quarantined&&row.reason==="quarantined"&&
            ["owner_flat_attribution_unknown","quarantine"].includes(row.disposition??"")&&row.actions.includes("archive")?["archive"]:[];
    }
    if(row.lifecycle==="emergency_stopped"){
        if(row.quarantined||row.disposition)return [];
        return row.actions.filter(action=>
            (action==="archive"&&row.reason==="flat"&&row.confirmedLots==="0")||
            (action==="preview"&&row.reason==="inventory_mismatch"&&/^-?[1-9]\d*$/.test(row.confirmedLots??"")));
    }
    return row.actions.filter(action=>action==="archive"||(!row.quarantined&&row.lifecycle==="stopped"&&!row.disposition));
}

export function badge(row:Life|undefined,display:{status:string;label:string}){
    if(display.status==="emergency_stopped"||display.status==="risk_halted")return display.label;
    if(row&&(row.quarantined||row.disposition||row.lifecycle==="archived"))return label(row);
    if(display.status==="reconciliation_pending")return "Reconciliation Required";
    return row&&row.lifecycle===display.status?label(row):display.label;
}

export function retirementBlock(row:Life|undefined,current:boolean,op:Operation){
    if(!row)return "Refresh to verify this bot’s revision and lifecycle permissions.";
    if(row.lifecycle==="archived"||row.archivedAt)return "Archived bots are read-only.";
    if(row.reason==="invalid_disposition")return reasonText(row.reason);
    if(op!=="archive"&&(row.quarantined||row.lifecycle==="quarantined"))return "Permanent quarantine preserves history and blocks reuse.";
    if(row.reason==="administrative_grant_required")return reasonText(row.reason);
    if(row.lifecycle==="running"||row.lifecycle==="paused"){
        if(op==="delete")return "Only unused bots can be deleted. Archive traded bots after verified closure.";
        if(op==="preview")return "Reconcile is for verified external closures after stopping, once the account is flat.";
        return "Stop this bot before retirement. Stopping does not close exchange positions.";
    }
    if(row.lifecycle==="emergency_stopped"&&["not_stopped","emergency_pending"].includes(row.reason))return reasonText("emergency_pending");
    if(!current||!fresh(row)||!row.generation)return reasonText("refresh_required");
    if(["account_busy","account_not_flat","outstanding_orders","pending_execution","incomplete_inventory","refresh_required"].includes(row.reason))return reasonText(row.reason);
    if(permitted(row,current).includes(op))return "";
    if(op==="archive"&&row.reason==="inventory_mismatch"&&permitted(row,current).includes("preview"))
        return "Use Reconcile to review closure evidence and confirm attribution before archiving.";
    if(op==="delete")return "Only unused bots with explicit deletion approval can be deleted. Archive traded bots after verification.";
    if(op==="preview")return row.reason==="inventory_mismatch"
        ?"The server has not authorized a preview. Ask an administrator to review shared instrument history and retirement access."
        :"Requires a verified flat exchange account and a confirmed inventory discrepancy.";
    if(["flat","manual_close","quarantined"].includes(row.reason))return "Archive permission is missing. Ask an administrator to verify owner access and this bot’s disposition.";
    return reasonText(row.reason)||"Archive requires verified closure and server approval.";
}

export function discoveredPreview(result:Schema["TestnetDiscovery"],row:Life):Preview|undefined{
    if(result.id!==row.id||result.truncated||result.candidates.length!==1||
        result.confirmedLots!==row.confirmedLots||result.disposition!=="manual_close"||
        !result.token||!result.expiresAt||result.expiresAt<=Date.now())return;
    return {id:result.id,token:result.token,expiresAt:result.expiresAt,
        confirmedLots:result.confirmedLots,disposition:result.disposition};
}

export function verifiedArchive(original:Life,latest:Life|undefined){
    if(!latest||latest.id!==original.id||latest.instrumentId!==original.instrumentId||latest.symbol!==original.symbol||
        latest.revision!==original.revision||latest.generation!==original.generation||latest.disposition!==original.disposition||
        latest.lifecycle!=="quarantined"||!latest.quarantined)
        throw new LifecycleError(reasonText("evidence_changed"));
    const block=retirementBlock(latest,true,"archive");
    if(block)throw new LifecycleError(block);
}

// A newer account observation may veto a lifecycle grant, never create one.
export function exposureBlock(account:Schema["TestnetBrokerStatus"]){
    if(!Array.isArray(account.orders)||!Array.isArray(account.positions))return reasonText("refresh_required");
    if(account.orders.length)return reasonText("outstanding_orders");
    const open=account.positions.filter(p=>!/^0(?:\.0+)?$/.test(p.size));
    if(open.length){
        const names=open.slice(0,3).map(p=>p.symbol).filter(Boolean).join(", ");
        return reasonText("account_not_flat")+(names?" Open: "+names+(open.length>3?"…":"."):"");
    }
    return "";
}
