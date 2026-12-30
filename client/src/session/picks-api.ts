import type {components,operations} from "../api/futures.generated.ts";
export type ExpertPick=components["schemas"]["ExpertPick"];
export type PicksBoard=components["schemas"]["ExpertPickBoard"];
export type PickFilters=NonNullable<operations["expertPickBoard"]["parameters"]["query"]>;
export type PickCommand=components["schemas"]["ExpertPickCommand"];
export function publicPickParameters(pick:ExpertPick){
    return {pickId:pick.pickId,revision:pick.revision,instrumentId:pick.instrumentId,strategyId:pick.strategyId,
        timeframe:pick.timeframe,direction:pick.direction,entryRange:pick.entryRange,stop:pick.stop,targets:pick.targets,
        expiresAt:pick.expiresAt,origin:pick.origin,manifestHash:pick.manifestHash,authority:"PARAMETERS_ONLY"};
}


export function pickAlertCommand(pickId:string|null):PickCommand{
    return {action:"subscribe",enabled:true,filters:pickId?{pickId}:{}};
}
