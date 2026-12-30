import type {components,createCanonicalClient} from "../api/canonical.generated";
import * as validate from "./validated.generated.js";

export type Models=components["schemas"];
type Result={response:Response;data?:unknown};
type Check<T>=(value:unknown)=>value is T;
type Context={
  client:ReturnType<typeof createCanonicalClient>;
  options:{baseUrl:string;signal:AbortSignal};
  headers:()=>{"X-CSRF-Token":string};
  request:<T>(send:()=>Promise<Result>,check:Check<T>)=>Promise<T>;
  local:<T>(path:string,check:Check<T>,body?:unknown)=>Promise<T>;
  session:Models["Session"];
  scope?:Models["Scope"];
};

const record=(v:unknown):v is Record<string,unknown>=>typeof v==="object"&&v!==null&&!Array.isArray(v);
const uuid=(value:unknown):value is string=>typeof value==="string"&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
export type DemoProfile={experiment:Models["Experiment"];paperAccountId:string;paperDraft:Models["BotDraft"]};
const profile=(v:unknown):v is DemoProfile=>record(v)&&validate.Experiment(v.experiment)&&uuid(v.paperAccountId)&&validate.BotDraft(v.paperDraft);
const advance=(v:unknown):v is {cursor:number;state?:Models["Run"]["state"];exhausted?:boolean}=>record(v)&&
    Number.isSafeInteger(v.cursor)&&Number(v.cursor)>=0&&
    (v.exhausted===undefined||typeof v.exhausted==="boolean")&&
    (v.state===undefined||["queued","running","complete","failed","canceled"].includes(String(v.state)));

export function demoApi(ctx:Context) {
  const {client,options,request,local,session}=ctx;
  const path=()=>{
    if(ctx.scope?.mode!=="PAPER") throw Error("Select an authorized PAPER wallet.");
    return {mode:"PAPER" as const,accountId:ctx.scope.accountId};
  };
  const revision=(value:string)=>({ "If-Match":'"'+value+'"' });
  const write=(key?:string)=>({...ctx.headers(),...(key?{"Idempotency-Key":key}:{})});
  function paperScope(scope:Models["Scope"]){
    if(scope.tenantId!==session.tenantId||scope.mode!=="PAPER"||scope.accountId!==path().accountId)
      throw Error("Unexpected PAPER scope.");
  }
  function runScope(scope:Models["Scope"],id:string){
    if(scope.tenantId!==session.tenantId||scope.mode!=="BACKTEST"||scope.accountId!==id)
      throw Error("Unexpected BACKTEST scope.");
  }
  function operationScope(operation:Models["Operation"],kind:"bot"|"backtest"){
    if(operation.tenantId!==session.tenantId||operation.resource?.kind!==kind||!operation.scope) throw Error("Unexpected operation.");
    if(kind==="bot") paperScope(operation.scope);
    else runScope(operation.scope,operation.resource.id);
    return operation;
  }
  return {
    profile:()=>local("/demo/profile",profile),
    instruments:(mode:"BACKTEST"|"PAPER")=>request(()=>client.GET("/modes/{mode}/instruments",
      {...options,params:{path:{mode}}}),validate.InstrumentPage),
    strategies:(mode:"BACKTEST"|"PAPER")=>request(()=>client.GET("/modes/{mode}/strategies",
      {...options,params:{path:{mode}}}),validate.StrategyPage),
    async submit(experiment:Models["Experiment"],key:string){
      return operationScope(await request(()=>client.POST("/backtests",{...options,params:{header:{...write(),"Idempotency-Key":key}},
        body:experiment}),validate.Operation),"backtest");
    },
    async run(id:string){
      const value=await request(()=>client.GET("/backtests/{runId}",{...options,params:{path:{runId:id}}}),validate.Run);
      runScope(value.scope,id);
      if(value.runId!==id) throw Error("Run mismatch.");
      return value;
    },
    async result(id:string){
      let cursor:string|undefined;
      const points:Models["EquitySample"][]=[];
      const seen=new Set<string>();
      do{
        const page:Models["RunResult"]=await request(()=>client.GET("/backtests/{runId}/result",
          {...options,params:{path:{runId:id},query:{limit:200,cursor}}}),validate.RunResult);
        runScope(page.scope,id);
        if(page.runId!==id) throw Error("Run mismatch.");
        points.push(...page.points);
        cursor=page.nextCursor;
        if(!cursor) return {...page,points};
        if(seen.has(cursor)||seen.size>=20) throw Error("Result pagination limit.");
        seen.add(cursor);
      }while(cursor);
      throw Error("Result unavailable.");
    },
    backtestFills:(id:string,cursor?:string)=>request(()=>client.GET("/backtests/{runId}/fills",
      {...options,params:{path:{runId:id},query:{cursor}}}),validate.FillPage),
    replay:(id:string)=>{
      if(!uuid(id)) throw Error("Invalid run ID.");
      return local("/demo/backtests/"+id+"/advance",advance,{count:64});
    },
    async bots(){
      const page=await request(()=>client.GET("/modes/{mode}/accounts/{accountId}/bots",
        {...options,params:{path:path()}}),validate.BotPage);
      page.items.forEach(bot=>paperScope(bot.scope));
      return page;
    },
    async preview(draft:Models["BotDraft"]){
      const value=await request(()=>client.POST("/modes/{mode}/accounts/{accountId}/bot-previews",
        {...options,params:{path:path(),header:ctx.headers()},body:draft}),validate.Preview);
      paperScope(value.scope);
      return value;
    },
    async confirm(draft:Models["Preview"],key:string){
      const previewId=draft.previewId;
      if(!draft.eligible||!previewId||Date.parse(draft.expiresAt)<=Date.now()) throw Error("Get a fresh eligible preview.");
      paperScope(draft.scope);
      return operationScope(await request(()=>client.POST("/modes/{mode}/accounts/{accountId}/bots",{...options,
        params:{path:path(),header:{...ctx.headers(),...revision(draft.accountVersion),"Idempotency-Key":key}},
        body:{previewId,draftHash:draft.draftHash}}),validate.Operation),"bot");
    },
    async lifecycle(bot:Models["Bot"],desired:Models["Lifecycle"]["desired"],key:string){
      paperScope(bot.scope);
      return operationScope(await request(()=>client.POST("/modes/{mode}/accounts/{accountId}/bots/{botId}/lifecycle",{...options,
        params:{path:{...path(),botId:bot.botId},header:{...ctx.headers(),...revision(bot.revision),"Idempotency-Key":key}},
        body:{desired}}),validate.Operation),"bot");
    },
    forward:(acknowledgeGaps:boolean)=>local("/demo/paper/"+path().accountId+"/advance",advance,{count:32,acknowledgeGaps}),
    async portfolio(){
      const value=await request(()=>client.GET("/modes/{mode}/accounts/{accountId}/portfolio",
        {...options,params:{path:path()}}),validate.Portfolio);
      paperScope(value.scope);
      return value;
    },
    fills:(cursor?:string)=>request(()=>client.GET("/modes/{mode}/accounts/{accountId}/fills",
      {...options,params:{path:path(),query:{cursor}}}),validate.FillPage),
    reservations:(cursor?:string)=>request(()=>client.GET("/modes/{mode}/accounts/{accountId}/risk/reservations",
      {...options,params:{path:path(),query:{cursor}}}),validate.ReservationPage),
    protection:()=>request(()=>client.GET("/modes/{mode}/accounts/{accountId}/risk/protection",
      {...options,params:{path:path()}}),validate.Protection),
    audit:(cursor?:string)=>request(()=>client.GET("/modes/{mode}/accounts/{accountId}/audit",
      {...options,params:{path:path(),query:{cursor}}}),validate.AuditPage)
  };
}
