import {LifecycleError,lifecycleError,type Filter} from "./retirement-state.ts";
import type {components,createFuturesClient} from "../api/futures.generated.ts";
import * as validate from "../api/futures-validated.generated.js";
import {resumeClock} from "./resume-model.ts";

type Models=components["schemas"];
type Mode="PAPER"|"BACKTEST";
type Context={
    client:ReturnType<typeof createFuturesClient>;
    options:{baseUrl:string;signal:AbortSignal};
    headers:()=>{"X-CSRF-Token":string};
    checked:<T>(send:()=>Promise<{response:Response;data?:unknown}>,check:(v:unknown)=>v is T)=>Promise<T>;
};
type Page={limit?:number;cursor?:string};
const byResource=<T extends {id:string;mode:Mode}>(x:T,id:string,mode:Mode):T=>{
    if(x.id!==id||x.mode!==mode) throw Error("Futures response scope mismatch");
    return x;
};

export function futuresApi(ctx:Context) {
    const {client,options,checked}=ctx;
    const headers=(key:string)=>({...ctx.headers(),"Idempotency-Key":key});
    const revision=(r:string)=>({"If-Match":'"'+r+'"'});
    async function lifecycle<T>(send:()=>Promise<{response:Response;data?:unknown;error?:unknown}>,
        validate:(v:unknown)=>v is T,id?:string,expected?:string){
        let failure:LifecycleError|undefined;
        try {
            const value=await checked(async()=>{
                const result=await send();
                if(!result.response.ok){
                    const details=result.error as {code?:unknown;message?:unknown}|undefined;
                    failure=new LifecycleError(lifecycleError(result.response.status,details?.code,details?.message));
                }
                return result;
            },validate);
            const receipt=value as {id?:string;disposition?:string};
            if(id&&(receipt.id!==id||(expected!==undefined&&receipt.disposition!==expected)))throw new LifecycleError("Response differs from the requested operation. Refresh before retrying.");
            return value;
        }catch(error){throw failure??error;}
    }
    return {
        async testnetResumePreview(id:string){
            const started=performance.now();let date:string|null=null;
            const preview=await lifecycle(async()=>{
                const result=await client.GET("/testnet/bots/resume-preview",{...options,params:{query:{id},header:ctx.headers()}});
                date=result.response.headers.get("Date");
                return result;
            },validate.TestnetResumePreview,id);
            return {preview,clock:resumeClock(preview,date,started)};
        },
        testnetLifecycle:(filter:Filter)=>lifecycle(()=>client.GET("/testnet/bots/lifecycle",{...options,params:{query:{filter}}}),validate.TestnetLifecycle),
        testnetArchive:(body:Models["TestnetArchiveRequest"],key:string)=>lifecycle(
            ()=>client.POST("/testnet/bots/archive",{...options,params:{header:headers(key)},body}),validate.TestnetRetirementReceipt,body.id,"archive"),
        testnetDelete:(body:Models["TestnetDeleteRequest"],key:string)=>lifecycle(
            ()=>client.POST("/testnet/bots/delete",{...options,params:{header:headers(key)},body}),validate.TestnetRetirementReceipt,body.id,"delete"),
        testnetDiscover:(body:Models["TestnetDiscoveryRequest"],key:string)=>lifecycle(
            ()=>client.POST("/testnet/bots/reconciliation/discover",{...options,params:{header:headers(key)},body}),validate.TestnetDiscovery,body.id),
        testnetPreview:(body:Models["TestnetPreviewRequest"],key:string)=>lifecycle(
            ()=>client.POST("/testnet/bots/reconciliation/preview",{...options,params:{header:headers(key)},body}),validate.TestnetReconciliationPreview,body.id,body.orderId?"manual_close":"quarantine"),
        testnetConfirm:(body:Models["TestnetConfirmRequest"],key:string)=>lifecycle(
            ()=>client.POST("/testnet/bots/reconciliation/confirm",{...options,params:{header:headers(key)},body}),validate.TestnetRetirementReceipt,body.id,body.disposition),
        botBoard:()=>checked(()=>client.GET("/continuous",{...options,params:{header:ctx.headers(),query:{profile:"broker-selection-v1"}}}),validate.BrokerBotBoard),
        botCommand:(body:Models["BrokerBotCommand"],key:string)=>checked(
            ()=>client.POST("/continuous",{...options,params:{header:headers(key),query:{profile:"broker-selection-v1"}},body}),validate.BotReply),
        testnetBrokerStatus:()=>checked(()=>client.GET("/testnet/broker",{...options,params:{query:{positionPnlEvidence:"v1"}}}),validate.TestnetBrokerStatus),
        testnetPerformance:()=>checked(()=>client.GET("/testnet/performance",{...options,headers:{Accept:"application/json; history=closed-positions-v1"},params:{query:{accountPnlEvidence:"v1"}}}),validate.TestnetPerformance),
        testnetRevealKey:()=>checked(
            ()=>client.POST("/testnet/broker/reveal-key",{...options,params:{header:ctx.headers()},body:{}}),validate.TestnetKeyIdentifier),
        testnetEnroll:(body:Models["TestnetEnrollRequest"])=>checked(
            ()=>client.POST("/testnet/broker/enroll",{...options,headers:ctx.headers(),body}),validate.TestnetBrokerStatus),
        testnetRefresh:()=>checked(
            ()=>client.POST("/testnet/broker/refresh",{...options,params:{query:{positionPnlEvidence:"v1"}},headers:ctx.headers(),body:{}}),validate.TestnetBrokerStatus),
        testnetDisconnect:()=>checked(
            ()=>client.POST("/testnet/broker/disconnect",{...options,headers:ctx.headers(),body:{}}),validate.TestnetBrokerStatus),
        testnetBotBoard:()=>lifecycle(()=>client.GET("/testnet/bots",options),validate.TestnetBotBoard),
        testnetBotCommand:(body:Models["TestnetBotCommand"],key:string)=>lifecycle(
            ()=>client.POST("/testnet/bots",{...options,headers:headers(key),body}),validate.TestnetBotReply),
        brokerCatalogue:()=>checked(()=>client.GET("/integrations",options),validate.BrokerCatalogue),
        brokerStatus:(provider:Models["BrokerCatalogue"]["items"][number]["provider"])=>checked(
            ()=>client.GET("/integrations/{provider}",{...options,params:{path:{provider}}}),validate.BrokerStatus),
        brokerCommand:(provider:Models["BrokerCatalogue"]["items"][number]["provider"],
            environment:Models["BrokerCommand"]["environment"],action:"connect"|"refresh"|"disconnect")=>{
            const params={path:{provider},header:ctx.headers()};
            const args={...options,params,body:{environment}};
            if(action==="connect")return checked(()=>client.POST("/integrations/{provider}/connect",args),validate.BrokerStatus);
            if(action==="refresh")return checked(()=>client.POST("/integrations/{provider}/refresh",args),validate.BrokerStatus);
            return checked(()=>client.POST("/integrations/{provider}/disconnect",args),validate.BrokerStatus);
        },
        async catalogue(mode:Mode) {
            const value=await checked(()=>client.GET("/futures/{mode}/catalogue",{...options,params:{path:{mode}}}),validate.Catalogue);
            if(value.mode!==mode) throw Error("Futures response mode mismatch");
            return value;
        },
        scenarios:(mode:Mode)=>checked(()=>client.GET("/futures/{mode}/scenarios",{...options,params:{path:{mode}}}),validate.ScenarioPage),
        metadata:(mode:Mode)=>checked(()=>client.GET("/futures/{mode}/market-data",{...options,params:{path:{mode}}}),validate.Metadata),
        resources:(mode:Mode)=>checked(()=>client.GET("/futures/{mode}/resources",{...options,params:{path:{mode}}}),validate.Resources),
        async status(mode:Mode,id:string) {
            return byResource(await checked(()=>client.GET("/futures/{mode}/resources/{id}",{...options,params:{path:{mode,id}}}),
                validate.Status), id, mode);
        },
        submit:(body:Models["Selection"],key:string)=>checked(()=>client.POST("/futures/backtests",
            {...options,params:{header:headers(key)},body}),validate.Receipt),
        async result(id:string,query:Page={}) {
            const value=await checked(()=>client.GET("/futures/backtests/{id}/result",{...options,params:{path:{id},query}}),validate.Result);
            byResource(value.status,id,"BACKTEST");
            if(value.portfolio.projection?.resourceId!==id) throw Error("Futures result portfolio mismatch");
            return value;
        },
        async cancel(id:string,key:string) {
            return byResource(await checked(()=>client.POST("/futures/backtests/{id}/cancel",
                {...options,params:{path:{id},header:headers(key)},body:{}}),validate.Status),id,"BACKTEST");
        },
        preview:(body:Models["Selection"],key:string)=>checked(()=>client.POST("/futures/paper/previews",
            {...options,params:{header:headers(key)},body}),validate.Preview),
        confirm:(p:Models["Preview"],key:string)=>checked(()=>client.POST("/futures/paper/bots",
            {...options,params:{header:{...headers(key),...revision(p.revision)}},body:{previewId:p.previewId}}),validate.Receipt),
        async lifecycle(id:string,rev:string,action:Models["Lifecycle"]["action"],key:string) {
            return byResource(await checked(()=>client.POST("/futures/paper/bots/{id}/lifecycle",
                {...options,params:{path:{id},header:{...headers(key),...revision(rev)}},body:{action}}),validate.Receipt),id,"PAPER");
        },
        async advance(mode:Mode,id:string,body:Models["Advance"],key:string) {
            return byResource(await checked(()=>client.POST("/futures/{mode}/resources/{id}/advance",
                {...options,params:{path:{mode,id},header:headers(key)},body}),validate.Status),id,mode);
        },
        paperPortfolio:()=>checked(()=>client.GET("/futures/paper/portfolio",options),validate.Portfolio),
        async portfolio(mode:Mode,id:string) {
            const value=await checked(()=>client.GET("/futures/{mode}/resources/{id}/portfolio",
                {...options,params:{path:{mode,id}}}),validate.Portfolio);
            if(value.projection?.resourceId!==id) throw Error("Futures portfolio scope mismatch");
            return value;
        },
        fills:(mode:Mode,id:string,query:Page={})=>checked(()=>client.GET("/futures/{mode}/resources/{id}/fills",
            {...options,params:{path:{mode,id},query}}),validate.FillPage),
        audit:(mode:Mode,id:string,query:Page={})=>checked(()=>client.GET("/futures/{mode}/resources/{id}/audit",
            {...options,params:{path:{mode,id},query}}),validate.AuditPage),
    };
}
