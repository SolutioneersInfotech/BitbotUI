import {coherentSpotBoard,spotReadTime} from "./tradeastra-spot-model.ts";
import {coherentNotificationPage} from "./notification-model.ts";
import {notificationAccess} from "./runtime-profile.ts";
import {validChange,validTeam,validPersonalProfile,type Change} from "./access-model.ts";
import {adapter,connected,matchesRead,oauthDestination,supports,type Profile,type Read,type Observation} from "./broker-read.ts";
import {coherentDiscovery,type DiscoveryFilters} from "./discovery-picks-model.ts";
import {evidenceClock,type AstraEvidenceClock} from "./astra-evidence-clock.ts";
import {coherentHistory,historyServerTime,historyFresh,type HistoryRequest} from "./tradeastra-history-model.ts";
import {coherentIntelligence,intelligenceReadTime} from "./tradeastra-picks-model.ts";
import type {MarketFilters} from "./market-picks-state.ts";
import {quotes,candles} from "./market.ts";
import * as picksValidate from "../api/futures-validated.generated.js";
import {type PickCommand,type PickFilters} from "./picks-api.ts";
import {QueryClient} from "@tanstack/react-query";
import {createCanonicalClient, type components} from "../api/canonical.generated.ts";
import {createFuturesClient,type operations,type components as futuresComponents} from "../api/futures.generated.ts";
import {demoApi} from "./demo-api.ts";
import {demoEnabled,stagingEnabled,standardEnabled} from "./demo-gate.ts";
import * as validate from "./validated.generated.js";

type Models = components["schemas"];
export type Scope = Models["Scope"];
export type Mode = "PAPER" | "BACKTEST";
type State = {phase:"pending"|"anonymous"|"ready"|"forbidden"|"unavailable"; session?: Models["Session"]; scope?: Scope; accountDenied?:boolean;checking?:boolean};
type Check<T> = (value:unknown)=>value is T;
export class TransientWorkspaceError extends Error {constructor(){super("Workspace connection temporarily unavailable");}}
export class WorkspaceAuthError extends Error {readonly status:number; constructor(status:number){super("Session or grant unavailable");this.status=status;}}
export class SpotReadError extends Error {readonly status:number;readonly busy:boolean;constructor(status:number,busy:boolean){super("Spot read unavailable");this.status=status;this.busy=busy;}}
export class HistoryReadError extends Error {readonly status:number;readonly busy:boolean;constructor(status:number,busy:boolean){super("History read unavailable");this.status=status;this.busy=busy;}}
type SafeErrorCode="broker_profile_unavailable";
function safeErrorCode(status:number,error:unknown):SafeErrorCode|undefined{
    return status===403&&error&&typeof error==="object"&&Reflect.get(error,"code")==="broker_profile_unavailable"?
      "broker_profile_unavailable":undefined;
}
export class DemoRequestError extends Error {readonly status:number;readonly code?:SafeErrorCode; constructor(status:number,code?:SafeErrorCode){super("Demo request unavailable");this.status=status;this.code=code;}}
export function isTransientWorkspaceError(error:unknown){return error instanceof TransientWorkspaceError||error instanceof DemoRequestError&&error.status>=500&&error.status<=599;}
type Result = {response:Response;data?:unknown;error?:unknown};
const sameScope = (a:Scope,b:Scope)=>a.tenantId===b.tenantId && a.accountId===b.accountId && a.mode===b.mode;

export class Workspace {
    private generation=0;
    private refreshFlight?:{generation:number;promise:Promise<void>;boundaryDirty:boolean};
    private broadcast?:()=>void;
    notifySessionChanges(fn?:()=>void){this.broadcast=fn;}
    private controller=new AbortController();
    private expiry?:ReturnType<typeof setTimeout>;
    private state:State={phase:"pending"};
    private listeners=new Set<()=>void>();
    private resets=new Set<()=>void>();
    readonly queries=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:0},mutations:{retry:false}}});
    private readonly client;
    private readonly futuresClient;
    private readonly baseUrl;
    private readonly transport;
    constructor(origin:string, transport:typeof fetch=fetch) {
        this.transport=transport;
        const base=new URL(origin);
        if(base.protocol!=="https:" && !(base.protocol==="http:" && ["localhost","127.0.0.1","[::1]"].includes(base.hostname))) throw Error("Secure origin required");
        this.baseUrl=base.origin+"/api/v1";
        const scopedTransport=(request:Request)=>{
            const url=new URL(request.url);
            if(url.origin!==base.origin || !url.pathname.startsWith("/api/v1/") || request.headers.has("authorization")) throw Error("Invalid API destination");
            return transport(new Request(request,{credentials:"same-origin",redirect:"error",cache:"no-store",referrerPolicy:"no-referrer"}));
        };
        this.client=createCanonicalClient(scopedTransport);
        this.futuresClient=createFuturesClient(scopedTransport);
    }
    snapshot=()=>this.state;
    subscribe=(fn:()=>void)=>{this.listeners.add(fn);return ()=>{this.listeners.delete(fn);};};
    onReset(fn:()=>void){this.resets.add(fn);return ()=>{this.resets.delete(fn);};}
    private publish(state:State){this.state=state;this.listeners.forEach(fn=>fn());}
    private reset(state:State){
        ++this.generation;this.controller.abort();this.controller=new AbortController();
        clearTimeout(this.expiry);
        this.resets.forEach(fn=>fn());
        void this.queries.cancelQueries();this.queries.clear();
        this.publish(state);
    }
    dispose(){this.reset({phase:"anonymous"});}
    private install(session:Models["Session"],scope?:Scope,accountDenied=false){
        const ttl=Date.parse(session.expiresAt)-Date.now();
        if(ttl<=0){this.dispose();throw Error("Session expired");}
        this.publish({phase:"ready",session,scope,accountDenied});
        this.expiry=setTimeout(()=>this.dispose(),Math.min(ttl,2147483647));
    }
    private options(){return {baseUrl:this.baseUrl,signal:this.controller.signal};}
    private headers(){if(!this.state.session)throw Error("Session required");return {"X-CSRF-Token":this.state.session.csrfToken};}
    private async checked<T>(call:Promise<Result>,check:Check<T>,demo=false,resourceDenial=false):Promise<T>{
        const generation=this.generation;
        let result:Result;
        try{result=await call;}catch(error){if(generation!==this.generation)throw Error("Scope changed");if(error instanceof SyntaxError)throw Error("Invalid workspace response");throw new TransientWorkspaceError();}
        if(generation!==this.generation)throw Error("Scope changed");
        if(result.response.status===401){await this.unauthorized();throw new WorkspaceAuthError(401);}
        if(result.response.status===403&&!resourceDenial){this.reset({phase:"forbidden"});throw new WorkspaceAuthError(403);}
        if(demo&&!result.response.ok) throw new DemoRequestError(result.response.status,safeErrorCode(result.response.status,result.error));
        if(result.response.status>=500&&result.response.status<=599)throw new TransientWorkspaceError();
        if(!result.response.ok || !check(result.data))throw Error("Invalid workspace response");
        return result.data;
    }
    private async local(path:string,method:"GET"|"POST",headers:Record<string,string>,body?:unknown):Promise<Result>{
        if(!(demoEnabled||standardEnabled)) throw Error("Synthetic demo unavailable.");
        const transport=this.transport;
        const response=await transport(new Request(this.baseUrl+path,{method,headers,
            credentials:"same-origin",redirect:"error",cache:"no-store",referrerPolicy:"no-referrer",signal:this.controller.signal,
            ...(body===undefined?{}:{body:JSON.stringify(body)})}));
        if(path==="/workspace-access"&&response.status===403){
            let error:unknown;
            try{const code=safeErrorCode(response.status,await response.json());if(code)error={code};}catch{/* Non-JSON denial remains generic. */}
            return {response,error};
        }
        return {response,data:response.ok?await response.json():undefined};
    }
    async askAstra(body:futuresComponents["schemas"]["AstraQuestion"],signal:AbortSignal){
        if(!standardEnabled||!this.state.session||!picksValidate.AstraQuestion(body))throw new WorkspaceAuthError(403);
        const generation=this.generation,monotonicAt=performance.now();
        const result=await this.futuresClient.POST("/copilot/ask",{...this.options(),body,
            signal:AbortSignal.any([this.controller.signal,signal,AbortSignal.timeout(12000)]),params:{header:this.headers()}});
        if(generation!==this.generation||signal.aborted)throw Error("Scope changed");
        if(result.response.status===401)await this.unauthorized();
        if(!result.response.ok)throw new WorkspaceAuthError(result.response.status);
        const data=result.data;
        if(!picksValidate.AstraAnswer(data)||body.mode!==data.mode||
            (data.topic==="technical"&&(!body.research||body.mode!=="testnet"||data.source!=="testnet"||
                (data.rows.length&&(!data.subject||!data.frames||!data.validUntil))))||
            (data.source!=="guide"&&data.source!==body.mode))throw Error("Assistant response unavailable");
        let clock:AstraEvidenceClock|undefined;
        if(data.topic==="technical"&&data.rows.length){
            const proof=evidenceClock(result.response.headers.get("Date"),data.validUntil!,monotonicAt);
            if(!proof)throw Error("Assistant research clock unavailable");
            clock=proof;
        }
        return {answer:data,clock};
    }
    async signInFixture(fixture:"first"|"second"){
        if(!demoEnabled) throw Error("Synthetic demo unavailable.");
        const previous=this.state.session;
        this.reset({phase:"pending"});
        const generation=this.generation;
        try {
            if(previous) await this.checked(this.client.POST("/session/revoke",{...this.options(),
                params:{header:{"X-CSRF-Token":previous.csrfToken}},body:{}}),(v):v is undefined=>v===undefined);
            if(generation!==this.generation) throw Error("Scope changed");
            const session=await this.checked(this.local("/demo/session","POST",{"X-TradeAstra-Demo":fixture}),validate.Session,true);
            this.install(session);this.broadcast?.();
        }catch(error){
            if(generation===this.generation)this.reset({phase:"unavailable"});
            throw error;
        }
    }
    demo(){
        const {session,scope}=this.state;
        if(!(demoEnabled||standardEnabled)||!session?.permissions.includes("research.read")) throw Error("Synthetic demo unavailable.");
        const generation=this.generation;
        const assertScope=()=>{if(generation!==this.generation)throw Error("Scope changed");};
        return demoApi({client:this.client,options:this.options(),session,scope,
            headers:()=>{assertScope();return this.headers();},
            request:(send,check)=>{assertScope();return this.checked(send(),check,true);},
            local:(path,check,body)=>{
                assertScope();
                return this.checked(this.local(path,body===undefined?"GET":"POST",body===undefined?{}:
                    {...this.headers(),"Content-Type":"application/json"},body),check,true);
            }
        });
    }
    async stageInvite(token:string){
        if(!standardEnabled||!this.baseUrl.startsWith("https://"))throw Error("Secure origin required");
        // Match the canonical/local transport path: browser fetch must not
        // receive Workspace as its receiver (native fetch rejects that binding).
        const transport=this.transport;
        const result=await transport(new Request(this.baseUrl+"/workspace-invitation",{method:"POST",credentials:"same-origin",
            redirect:"error",cache:"no-store",referrerPolicy:"no-referrer",headers:{"Content-Type":"application/json"},
            body:JSON.stringify({token}),signal:this.controller.signal}));
        if(result.status!==204)throw Error("Invitation unavailable");
    }
    profile(){
        if(!standardEnabled||!this.state.session)throw new WorkspaceAuthError(403);
        return this.checked(this.local("/profile","GET",{}),validPersonalProfile,true,true);
    }
    setDisplayName(displayName:string|null){
        if(!standardEnabled||!this.state.session||!this.baseUrl.startsWith("https://"))throw new WorkspaceAuthError(403);
        return this.checked(this.local("/profile","POST",{...this.headers(),"Content-Type":"application/json"},{displayName}),validPersonalProfile,true,true);
    }
    team(){
        if(!standardEnabled||!this.state.session)throw new WorkspaceAuthError(403);
        return this.checked(this.local("/workspace-access","GET",{}),validTeam,true,true);
    }
    changeAccess(change:Change){
        if(!standardEnabled||!this.baseUrl.startsWith("https://"))throw new WorkspaceAuthError(403);
        const data=change.action==="save"?{...change,...change.credentials,credentials:undefined}:change;
        return this.checked(this.local("/workspace-access","POST",{...this.headers(),"Content-Type":"application/json"},data),
            (v):v is {tenantId?:string;token?:string}=>validChange(change.action,v),true,true);
    }
    brokerDirectory(signal:AbortSignal){
        if(!this.state.session?.permissions.includes("catalog.read"))throw new WorkspaceAuthError(403);
        return this.checked(this.futuresClient.GET("/broker-connections",{...this.options(),
            signal:AbortSignal.any([signal,this.controller.signal])}),picksValidate.BrokerDirectory,true,true);
    }
    private requireHistoryAccess(run=false){
        const grants=this.state.session?.permissions;
        if(!grants?.includes("catalog.read")||!grants.includes("research.read")||run&&!grants.includes("research.run"))throw new WorkspaceAuthError(403);
    }
    strategyHistory(signal:AbortSignal){
        this.requireHistoryAccess();
        return this.checked(this.futuresClient.GET("/strategy-backtests/history",{...this.options(),
            signal:AbortSignal.any([signal,this.controller.signal])}),picksValidate.HistoryCatalogue,true,true);
    }
    replayHistory(body:futuresComponents["schemas"]["HistoryWindow"],signal:AbortSignal){
        this.requireHistoryAccess(true);
        return this.checked(this.futuresClient.POST("/strategy-backtests/history",{...this.options(),
            params:{header:this.headers()},body,signal:AbortSignal.any([signal,this.controller.signal])}),picksValidate.HistoryResponse,true,true);
    }
    strategyBacktests(signal:AbortSignal){
        if(!this.state.session?.permissions.includes("catalog.read"))throw new WorkspaceAuthError(403);
        return this.checked(this.futuresClient.GET("/strategy-backtests",{...this.options(),
            signal:AbortSignal.any([signal,this.controller.signal])}),picksValidate.StrategyBacktestBoard,true,true);
    }
    private brokerAdapter(profile:Profile){
        const permissions=this.state.session?.permissions;
        const route=adapter(profile);
        if(!route||!permissions?.includes("catalog.read")||!permissions.includes("account.read")||
           profile.connection==="unavailable"||!profile.enabled.length)throw new WorkspaceAuthError(403);
        return route;
    }
    async brokerCommand(profile:Profile,action:"connect"|"disconnect"){
        const {environment,route,oauth}=this.brokerAdapter(profile);
        if(action!=="connect"&&action!=="disconnect")throw new DemoRequestError(422);
        const path=`/broker-connections/${route}/${action}` as const;
        const redirect=action==="connect"&&oauth;
        const origin=new URL(this.baseUrl).origin;
        const result=await this.checked(this.futuresClient.POST(path,{...this.options(),params:{header:this.headers()},
            body:{environment}}),(v):v is undefined|{authorizationUrl:string}=>redirect?!!oauthDestination(profile,v,origin):v===undefined,true,true);
        return result?oauthDestination(profile,result,origin):undefined;
    }
    async brokerRead(profile:Profile,query:Read,signal:AbortSignal){
        const {route,validate,observation}=this.brokerAdapter(profile);
        if(!connected(profile))throw new WorkspaceAuthError(403);
        if(!supports(profile,query.resource)||!validate(query))throw new DemoRequestError(422);
        const result=await this.checked(this.futuresClient.GET(`/broker-connections/${route}/read`,{
            ...this.options(),signal:AbortSignal.any([signal,this.controller.signal]),params:{query}}),
            (v):v is Observation=>observation(v),true,true);
        if(signal.aborted||!connected(profile)||!matchesRead(profile,query,result))throw Error("Broker scope changed");
        return result;
    }
    async getMarketIntelligence(query:operations["getMarketIntelligence"]["parameters"]["query"],signal:AbortSignal,display?:"google-search-v1"|"google-search-v2"){
        if(!this.state.session?.permissions.includes("account.read"))throw new WorkspaceAuthError(403);
        // A missing news/analysis grant denies this resource only. Session and scope fences still apply.
        const data=await this.checked(this.futuresClient.GET("/market/intelligence",{...this.options(),
            signal:AbortSignal.any([signal,this.controller.signal]),params:{
                query:{...query,availability:display?"v2":query.availability??"v1"},
                ...(display?{header:{"X-News-Display":display}}:{})
            }}),picksValidate.MarketIntelligence,true,true);
        // Reject an unexpected display payload before a background query can cache it.
        if(data.news.grounding&&(!display||data.news.source!=="gemini"||data.news.state!=="available"||
            data.news.items.length||data.availability?.news||
            (data.news.grounding.mode==="native"&&display!=="google-search-v2")||
            (data.news.grounding.mode!=="native"&&data.news.grounding.citations.some(c=>c.publishedAt===null))))throw Error("Unexpected grounding response");
        if(signal.aborted||data.provider!==query.provider||data.environment!==query.environment||
            data.symbol!==query.symbol||data.frame!==query.frame)throw Error("Unexpected intelligence scope");
        return data;
    }
    marketQuotes(){return this.checked(this.local("/market?classification=v1","GET",{}),quotes,true);}
    marketBars(symbol:string,frame:string,before?:number){
        const params=new URLSearchParams({symbol,frame});
        if(before!==undefined)params.set("before",String(before));
        return this.checked(this.local("/market?"+params,"GET",{}),candles(symbol,frame),true);
    }
    async executionStatus(){
        return this.checked(this.local("/testnet/execution","GET",this.headers()),
            (v):v is {armed:boolean}=>typeof (v as {armed?:unknown})?.armed==="boolean",true);
    }
    async tradeAstraPicks(signal?:AbortSignal){
        if(!standardEnabled||this.state.phase!=="ready"||!this.state.session)throw new WorkspaceAuthError(403);
        let responseDate:string|null=null;
        const request=this.futuresClient.GET("/expert-picks/intelligence",{...this.options(),
            signal:signal?AbortSignal.any([signal,this.controller.signal]):this.controller.signal,
            params:{header:this.headers()}}).then(result=>{responseDate=result.response.headers.get("date");return result;});
        const board=await this.checked(request,picksValidate.TradeAstraPickBoard,true,true);
        if(signal?.aborted||!coherentIntelligence(board))throw Error("Invalid TradeAstra market evidence");
        return {board,serverAt:intelligenceReadTime(board,responseDate)};
    }
    async tradeAstraSpot(signal:AbortSignal){
        if(!standardEnabled||this.state.phase!=="ready"||!this.state.session)throw new WorkspaceAuthError(403);
        const generation=this.generation,monotonicAt=performance.now();
        const result=await this.futuresClient.GET("/expert-picks/intelligence/spot",{...this.options(),
            signal:AbortSignal.any([signal,this.controller.signal]),params:{header:this.headers()}});
        if(signal.aborted||generation!==this.generation)throw Error("Scope changed");
        if(result.response.status===401){await this.unauthorized();throw new WorkspaceAuthError(401);}
        if(result.response.status===403)throw new WorkspaceAuthError(403);
        if(!result.response.ok){
            const busy=result.response.status===503&&result.response.headers.get("Retry-After")==="1"&&
                result.error&&typeof result.error==="object"&&Reflect.get(result.error,"code")==="spot_research_busy";
            throw new SpotReadError(result.response.status,!!busy);
        }
        const board=result.data;
        if(!coherentSpotBoard(board))throw Error("Invalid spot evidence");
        return {board,serverAt:spotReadTime(board,result.response.headers.get("Date")),monotonicAt};
    }
    async tradeAstraHistory(query:HistoryRequest,signal:AbortSignal){
        if(!standardEnabled||this.state.phase!=="ready"||!this.state.session)throw new WorkspaceAuthError(403);
        const generation=this.generation,monotonicAt=performance.now();
        const result=await this.futuresClient.GET("/expert-picks/intelligence/history",{...this.options(),
            signal:AbortSignal.any([signal,this.controller.signal]),params:{header:this.headers(),query}});
        if(signal.aborted||generation!==this.generation)throw Error("Scope changed");
        if(result.response.status===401){await this.unauthorized();throw new WorkspaceAuthError(401);}
        if(result.response.status===403)throw new WorkspaceAuthError(403);
        if(!result.response.ok){
            const busy=result.response.status===503&&result.response.headers.get("Retry-After")==="1"&&
                result.error&&typeof result.error==="object"&&Reflect.get(result.error,"code")==="intelligence_history_busy";
            throw new HistoryReadError(result.response.status,!!busy);
        }
        const board=result.data;
        if(!picksValidate.TradeAstraIntelligenceHistory(board)||!coherentHistory(board,query))throw Error("Invalid history evidence");
        const serverAt=historyServerTime(board,result.response.headers.get("Date"));
        if(serverAt===null)throw Error("History read clock unavailable");
        const read={board,serverAt,monotonicAt};
        if(!historyFresh(read))throw Error("History read expired");
        return read;
    }
    async marketPicks(filters:MarketFilters){
        const permissions=this.state.session?.permissions;
        if(!permissions?.includes("picks.read"))throw Error("Market picks unavailable");
        return this.checked(this.futuresClient.GET("/expert-picks/market-data",{...this.options(),
            params:{header:this.headers(),query:filters}}),picksValidate.MarketPickBoard,true,true);
    }
    async discoverExpertPicks(filters:DiscoveryFilters={},signal?:AbortSignal){
        if(!standardEnabled||this.state.phase!=="ready"||!this.state.session)throw new WorkspaceAuthError(403);
        const board=await this.checked(this.futuresClient.GET("/expert-picks/discovery",{...this.options(),
            signal:signal?AbortSignal.any([signal,this.controller.signal]):this.controller.signal,
            params:{header:this.headers(),query:filters}}),picksValidate.DiscoveryPickBoard,true,true);
        if(signal?.aborted||!coherentDiscovery(board,filters))throw Error("Invalid discovery snapshot");
        return board;
    }
    labPicks(filters:NonNullable<operations["labReplayPicks"]["parameters"]["query"]>={}){
        if(!standardEnabled||!this.state.session?.permissions.includes("picks.read"))throw new WorkspaceAuthError(403);
        return this.checked(this.futuresClient.GET("/expert-picks/lab",{...this.options(),params:{header:this.headers(),query:filters}}),picksValidate.LabReplayBoard,true,true);
    }
    marketPickSettings(command?:futuresComponents["schemas"]["MarketPickSettingsCommand"]){
        if(!standardEnabled||!this.state.session?.permissions.includes("picks.read"))throw new WorkspaceAuthError(403);
        const params={header:this.headers()};
        return this.checked(command?this.futuresClient.POST("/expert-picks/settings",{...this.options(),params,body:command}):
            this.futuresClient.GET("/expert-picks/settings",{...this.options(),params}),picksValidate.MarketPickSettings,true,true);
    }
    workspaceProfileSettings(){
        if(!standardEnabled||!this.state.session)throw new WorkspaceAuthError(403);
        return this.checked(this.futuresClient.GET("/expert-picks/permissions",{...this.options(),params:{header:this.headers()}}),picksValidate.WorkspaceProfileSettings,true,true);
    }
    workspaceProfileCommand(command:futuresComponents["schemas"]["WorkspaceProfileCommand"]){
        const session=this.state.session;
        if(!standardEnabled||!session||command.memberId.toLowerCase()===session.userId.toLowerCase())throw new WorkspaceAuthError(403);
        return this.checked(this.futuresClient.POST("/expert-picks/permissions",{...this.options(),params:{header:this.headers()},body:command}),picksValidate.WorkspaceProfileResult,true,true);
    }
    async notifications(filters:futuresComponents["schemas"]["NotificationFilter"]={},command?:futuresComponents["schemas"]["NotificationCommand"]){
        const session=this.state.session;
        if(!session||!notificationAccess(session.permissions)||command&&!session.permissions.includes("notifications.manageOwn"))
            throw new WorkspaceAuthError(403);
        if(!picksValidate.NotificationFilter(filters)||command&&(!picksValidate.NotificationCommand(command)||Object.keys(filters).length))
            throw Error("Invalid inbox request");
        const generation=this.generation;
        const result=command?
            await this.checked(this.futuresClient.POST("/notifications",{...this.options(),params:{header:this.headers()},body:command}),picksValidate.NotificationPage,true,true):
            await this.checked(this.futuresClient.GET("/notifications",{...this.options(),params:{query:filters}}),picksValidate.NotificationPage,true,true);
        if(generation!==this.generation)throw Error("Scope changed");
        if(!coherentNotificationPage(result,command?{}:filters,session.permissions))throw Error("Invalid inbox response");
        if(command){
            // The mutation returns the authorized unfiltered page; old pick
            // history shares its read flags, not the new mute preferences.
            const prefix=this.viewKey("notifications");
            this.queries.setQueryData([...prefix,{}],result);
            await Promise.all([this.queries.invalidateQueries({queryKey:prefix}),
                this.queries.invalidateQueries({queryKey:this.viewKey("expert-picks")})]);
            if(generation!==this.generation)throw Error("Scope changed");
        }
        return result;
    }
    async expertPicks(filters:PickFilters={},command?:PickCommand){
        if(!this.state.session?.permissions.includes("picks.read")||command&&!this.state.session.permissions.includes("notifications.manageOwn"))throw Error("Expert Picks unavailable.");
        const generation=this.generation;
        const idempotencyKey=command?crypto.randomUUID():undefined;
        const result=command?
            await this.checked(this.futuresClient.POST("/expert-picks",{...this.options(),
                params:{header:{...this.headers(),"Idempotency-Key":idempotencyKey!}},body:command}),picksValidate.ExpertPickBoard,true,true):
            await this.checked(this.futuresClient.GET("/expert-picks",{...this.options(),
                params:{header:this.headers(),query:filters}}),picksValidate.ExpertPickBoard,true,true);
        if(generation!==this.generation)throw Error("Scope changed");
        // Acknowledgements affect every filtered inbox page in this scope.
        if(command?.action==="read"){
            await Promise.all([this.queries.invalidateQueries({queryKey:this.viewKey("expert-picks")}),
                this.queries.invalidateQueries({queryKey:this.viewKey("notifications")})]);
            if(generation!==this.generation)throw Error("Scope changed");
        }
        return result;
    }
    async futures(signal?:AbortSignal){
        if(!((demoEnabled||standardEnabled)&&this.state.session?.permissions.includes("research.read")||(stagingEnabled||standardEnabled)&&this.state.session?.permissions.includes("bot.manage"))) throw Error("Synthetic futures unavailable.");
        const generation=this.generation;
        const assertCurrent=()=>{if(generation!==this.generation)throw Error("Scope changed");};
        const {futuresApi}=await import("./futures-api.ts");
        assertCurrent();
        return futuresApi({client:this.futuresClient,options:{...this.options(),signal:signal?AbortSignal.any([signal,this.controller.signal]):this.controller.signal},
            headers:()=>{assertCurrent();return this.headers();},
            checked:(send,check)=>{assertCurrent();return this.checked(send(),check,true);}
        });
    }
    // Resource 401s can arrive from a request made before a cookie changed.
    // Never replay a request (especially a command); only verify the current session.
    private async unauthorized(){
        if(this.state.phase==="ready")await this.refresh();
        else this.dispose();
    }
    refresh(boundary=false):Promise<void>{
        if(this.refreshFlight?.generation===this.generation){
            // A cross-tab session change may have occurred after the pending GET was sent.
            // Recheck with the current cookie before exposing any old protected content.
            if(boundary)this.refreshFlight.boundaryDirty=true;
            return this.refreshFlight.promise;
        }
        const previous=this.state;
        const retaining=standardEnabled&&previous.phase==="ready"&&!!previous.session;
        if(retaining)this.publish({...previous,checking:true});
        else this.reset({phase:"pending"});
        const generation=this.generation;
        const flight={generation,promise:Promise.resolve(),boundaryDirty:false};
        const promise=(async()=>{
            try{
              // A rapid sequence of boundary notifications is bounded and fail-closed.
              for(let attempt=0;attempt<3;attempt++){
                flight.boundaryDirty=false;
                const result=await this.client.GET("/session",{...this.options(),signal:AbortSignal.any([this.controller.signal,AbortSignal.timeout(12000)])});
                if(generation!==this.generation)return;
                if(flight.boundaryDirty)continue;
                if(result.response.status===401){this.dispose();return;}
                if(result.response.status===403){this.reset({phase:"forbidden"});return;}
                const next=result.data;
                if(!result.response.ok||!validate.Session(next)||Date.parse(next.expiresAt)<=Date.now()){
                    this.reset({phase:"unavailable"});return;
                }
                const old=previous.session;
                const same=retaining&&old&&old.userId===next.userId&&old.tenantId===next.tenantId&&
                    old.sessionRevision===next.sessionRevision&&old.csrfToken===next.csrfToken&&old.expiresAt===next.expiresAt&&
                    old.permissions.length===next.permissions.length&&old.permissions.every((permission,index)=>permission===next.permissions[index]);
                if(same){this.publish({...previous,checking:false});return;}
                // A changed identity or authorization boundary must discard all old evidence.
                if(retaining)this.reset({phase:"pending"});
                this.install(next);return;
              }
              if(generation===this.generation)this.reset({phase:"unavailable"});
            }catch{
                if(generation===this.generation)this.reset({phase:"unavailable"});
            }
        })();
        flight.promise=promise;this.refreshFlight=flight;
        void promise.finally(()=>{if(this.refreshFlight?.promise===promise)this.refreshFlight=undefined;});
        return promise;
    }
    async switchTenant(tenantId:string){
        const header=this.headers();
        this.reset({phase:"pending"});
        const generation=this.generation;
        try{
            const session=await this.checked(this.client.POST("/session/tenant",{...this.options(),params:{header},body:{tenantId}}),validate.Session);
            if(generation!==this.generation)throw Error("Scope changed");
            if(session.tenantId!==tenantId)throw Error("Tenant mismatch");
            this.install(session);this.broadcast?.();
        } catch{if(generation===this.generation)this.reset({phase:"unavailable"});throw Error("Tenant switch unavailable");}
    }
    // A lost response is not proof of either success or failure. Re-read the
    // authoritative session and notify idle tabs only when anonymous is confirmed.
    async confirmRevoked(){
        await this.refresh();
        if(this.state.phase!=="anonymous")return false;
        this.broadcast?.();
        return true;
    }
    async revoke(){
        const header=this.headers();
        this.dispose();
        await this.checked(this.client.POST("/session/revoke",{...this.options(),params:{header},body:{}}),(v):v is undefined=>v===undefined);
        this.broadcast?.();
    }
    private key(resource:string,mode?:Mode){
        const {session,scope}=this.state;
        if(!session)throw Error("Session required");
        return ["workspace",this.generation,session.userId,session.sessionRevision,session.tenantId,mode??scope?.mode,scope?.accountId,resource] as const;
    }
    viewKey(resource:string){return this.state.session?this.key(resource):["workspace",this.generation,"inactive",resource] as const;}
    tenants(){
        return this.queries.fetchQuery({queryKey:this.key("tenants"),queryFn:()=>this.checked(this.client.GET("/tenants",this.options()),validate.TenantPage)});
    }
    accounts(mode:Mode){
        const tenant=this.state.session?.tenantId;
        return this.queries.fetchQuery({queryKey:this.key("accounts",mode),queryFn:async()=>{
            const page=await this.checked(this.client.GET("/modes/{mode}/accounts",{...this.options(),params:{path:{mode}}}),validate.AccountPage);
            if(page.items.some(a=>a.scope.tenantId!==tenant||a.scope.mode!==mode))throw Error("Account scope mismatch");
            return page;
        }});
    }
    async select(scope:Scope){
        if(!validate.Scope(scope)||scope.mode==="SANDBOX"||scope.tenantId!==this.state.session?.tenantId)throw Error("Invalid account scope");
        const session=this.state.session!;
        this.reset({phase:"pending"});
        const generation=this.generation;
        try {
            const page=await this.checked(this.client.GET("/modes/{mode}/accounts",{
                ...this.options(),params:{path:{mode:scope.mode}}
            }),validate.AccountPage);
            if(generation!==this.generation||!page.items.some(a=>sameScope(a.scope,scope)))throw Error("Account unavailable");
            this.install(session,{...scope});
        }catch{
            if(generation===this.generation){
                if(demoEnabled)this.install(session,undefined,true);
                else this.reset({phase:"unavailable"});
            }
            throw Error("Account unavailable");
        }
    }
    capabilities(){
        const {scope}=this.state;
        if(!scope)throw Error("Account required");
        return this.queries.fetchQuery({queryKey:this.key("capabilities"),queryFn:async()=>{
            const page=await this.checked(this.client.GET("/modes/{mode}/capabilities",{...this.options(),params:{path:{mode:scope.mode},query:{accountId:scope.accountId}}}),validate.CapabilityPage);
            if(page.items.some(c=>c.mode!==scope.mode))throw Error("Capability scope mismatch");
            return page;
        }});
    }
    ticket(){return this.checked(this.client.POST("/ws-tickets",{...this.options(),params:{header:this.headers()},body:{}}),validate.WsTicket);}
    async bootstrap(sub:Models["Subscription"]){
        const generation=this.generation;
        if(!this.state.scope||!sameScope(this.state.scope,sub.scope))throw Error("Account unavailable");
        const snapshot=await this.checked(this.client.POST("/snapshots",{...this.options(),params:{header:this.headers()},body:{subscription:sub}}),validate.Snapshot);
        if(generation!==this.generation||snapshot.subscription.topic!==sub.topic||!sameScope(snapshot.subscription.scope,sub.scope))throw Error("Snapshot scope mismatch");
        const rows:unknown[]=[];
        let cursor:string|undefined;
        const seen=new Set<string>();
        do{
            const page=await this.checked(this.client.GET("/snapshots/{snapshotId}",{...this.options(),params:{path:{snapshotId:snapshot.snapshotId},query:{cursor}}}),validate.SnapshotPage);
            if(generation!==this.generation||page.snapshotId!==snapshot.snapshotId||page.topic!==sub.topic)throw Error("Snapshot mismatch");
            rows.push(...page.items);cursor=page.nextCursor;
            if(rows.length>10000||seen.size>=200||(cursor&&seen.has(cursor)))throw Error("Snapshot limit exceeded");
            if(cursor)seen.add(cursor);
        }while(cursor);
        return {rows,cursor:snapshot.cursor};
    }
}
