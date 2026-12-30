import {formatDecimal} from "@/components/terminal/financial";
import {performanceReason,type PerformanceValue,type Performance} from "./profit-performance-model";

export type ScopedBotPerformance=Performance["bots"][number];
const shortReason:Record<Exclude<PerformanceValue["reason"],"available">,string>={
    snapshot_unavailable:"Verify broker snapshot",
    missing_evidence:"Evidence missing",
    unverified_currency:"Currency unverified",
    missing_mark:"Current mark missing",
    inventory_mismatch:"Attribution unverified",
    incomplete_journal:"Journal incomplete",
};
export function BotPerformanceAmount({value,currency,missing="Current scoped evidence required"}:{
    value?:PerformanceValue;currency?:string|null;missing?:string;
}){
    const known=value?.reason==="available"&&!!currency;
    const reason=known?"":value?.reason==="available"?"Settlement currency is unverified.":value?performanceReason[value.reason]:missing;
    const short=known?"":value?.reason==="available"?"Currency unverified":value?shortReason[value.reason]:missing;
    return <span className="automation-pnl-value" data-available={known}>
        <span>{known?formatDecimal(value.value," "+currency):"Unavailable"}</span>
        {reason&&<small title={reason}>{short}</small>}
    </span>;
}
