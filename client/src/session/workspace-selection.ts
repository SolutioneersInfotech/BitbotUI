import type {components} from "../api/futures.generated";
import {brokerInstruments} from "./bot-selection.ts";
import {verifiedSnapshot} from "./testnet-state.ts";

type Board=components["schemas"]["BrokerBotBoard"];
type Status=components["schemas"]["TestnetBrokerStatus"];
export type Choice={id:string;mode:"paper"|"testnet"|"research";label:string;provider?:string;accountId?:string};
export const preferenceKey=(user:string,tenant:string)=>JSON.stringify(["tradeastra.workspace.1",user,tenant]);
export function preference(key:string,value?:string){
    try{
        if(value!==undefined)localStorage.setItem(key,value);
        return localStorage.getItem(key);
    }catch{return null;}
}

// Only adapters with an authorized client and a verified environment belong here.
export const delta:Choice={mode:"testnet",provider:"delta-india",id:"india-testnet:delta-india",label:"TESTNET · Delta India"};
const research:Choice={mode:"research",id:"research",label:"BACKTEST / PAPER research"};
const paper:Choice={mode:"paper",id:"paper",label:"PAPER · Synthetic"};
export function resolveSelection(previous:Choice|undefined,saved:string|null,board:Board|undefined,
    status:Status|undefined,access:{testnet:boolean;research:boolean;bots:boolean}){
    const known=access.testnet&&status?.mode==="TESTNET"&&status.provider===delta.provider&&status.environment==="india-testnet";
    const connected=known&&verifiedSnapshot(status);
    const disconnected=known&&status.state==="disconnected"&&!status.enrolled;
    const virtual:Choice[]=access.bots&&board?board.brokers.flatMap(b=>b.accounts.filter(a=>
        brokerInstruments(board,b.provider,a.id).length>0).map(a=>({
            mode:"paper" as const,id:JSON.stringify(["paper",b.provider,a.id]),provider:b.provider,
            accountId:a.id,label:"PAPER · "+b.label+" · "+a.label
        }))):[];
    const options=[...(connected?[delta]:[]),...virtual,...(access.research?[research]:[])];
    const wanted=previous?.id??saved;
    const match=options.find(x=>x.id===wanted);
    // Temporary loss of verification must not redirect an existing workspace.
    const retain=access.testnet&&wanted===delta.id&&!disconnected&&(!status||known);
    const pendingPaper=previous?.mode==="paper"&&access.bots&&!board;
    let active=match;
    if(!active){
        if(retain)active=delta;
        else if(pendingPaper)active=previous;
        else if(previous?.mode==="paper"||disconnected||wanted===paper.id)active=virtual[0]??paper;
        else if(connected)active=delta;
        else active=access.bots?virtual[0]??paper:access.research?research:paper;
    }
    return {active,options,disconnected};
}

export function selectedBoard(board:Board,choice:Choice){
    const {provider,accountId}=choice;
    if(!provider||!accountId)return;
    const instruments=brokerInstruments(board,provider,accountId);
    if(!instruments.length)return;
    return {...board,instruments,brokers:board.brokers.filter(b=>b.provider===provider)
        .map(b=>({...b,accounts:b.accounts.filter(a=>a.id===accountId)})),
        items:board.items.filter(b=>b.brokerSelection.provider===provider&&b.brokerSelection.accountId===accountId)};
}
