import type {components} from "../api/futures.generated";
export type BotBoard=Pick<components["schemas"]["MultiMarketBotBoard"],"instruments"|"strategies">;
export type Selection={instrument:string;variant:string;frame:string;scenario:string;capital:string};
export function instrumentSelection(board:BotBoard,id:string):Selection {
    const spec=board.instruments.find(i=>i.id===id);
    return {instrument:spec?.id??"",variant:board.strategies.find(s=>spec?.eligibleStrategies.includes(s.id))?.id??"",
        frame:spec?.frames[0]??"",scenario:spec?.scenarios[0]??"",capital:spec?.capital.min??""};
}
export function validBotSelection(board:BotBoard,s:Selection) {
    const spec=board.instruments.find(i=>i.id===s.instrument);
    if(!spec||!spec.eligibleStrategies.includes(s.variant)||!board.strategies.some(v=>v.id===s.variant)||
        !spec.frames.includes(s.frame)||!spec.scenarios.includes(s.scenario)||!/^[1-9][0-9]{3,5}(\.[0-9]{1,2})?$/.test(s.capital))return false;
    if(!/^\d+(\.\d{1,2})?$/.test(spec.capital.min)||!/^\d+(\.\d{1,2})?$/.test(spec.capital.max))return false;
    const cents=(v:string)=>{const [whole,fraction=""]=v.split(".");return BigInt(whole)*BigInt(100)+BigInt(fraction.padEnd(2,"0"));};
    return cents(s.capital)>=cents(spec.capital.min)&&cents(s.capital)<=cents(spec.capital.max);
}
export function contractState(contract:components["schemas"]["MultiMarketBotReport"]["contract"]) {
    if(contract.expiryState==="reconciliation_required")return "Reconciliation required";
    if(contract.expiryState==="awaiting_successor")return "Awaiting qualified successor";
    if(contract.expiryState==="terminal_flat")return "Terminal expiry";
    if(contract.rollover==="rolled")return "Rollover completed";
    return contract.kind==="future"?"Dated futures":"Perpetual";
}

export function brokerInstruments(board:components["schemas"]["BrokerBotBoard"],provider:string,accountId:string){
 const broker=board.brokers.find(b=>b.provider===provider&&b.environment==="PAPER"&&b.synthetic&&b.execution);
 if(!broker?.accounts.some(a=>a.id===accountId&&a.virtual))return [];
 return board.instruments.filter(i=>broker.instruments.includes(i.id)&&broker.markets.includes(i.market));
}
