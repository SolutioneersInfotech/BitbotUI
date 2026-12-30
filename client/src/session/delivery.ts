import type {components} from "../api/canonical.generated.ts";
import {quoteDelayed,type Quote} from "./market.ts";

type Model=components["schemas"];
export type PaperScope=Model["WatchScope"];
type Watch=Extract<Model["ClientFrame"],{type:"watch.v1"}>;
type Update=Extract<Model["ServerFrame"],{type:"snapshot.v1"|"update.v1"}>;
type Topic=Watch["topic"];
type Slot={request:Watch;id?:string;sequence:number;closing:boolean;since:number};
type State={notifications?:{digest:string;at:number};testnet?:{digest:string;at:number};market?:Model["DisplayTickers"];paper?:{items:Model["BrokerBotReport"][];at:number}};
export function prioritySymbols(available:string[],preferred:string[]){
    const allowed=new Set(available);
    return Array.from(new Set([...preferred,...available])).filter(s=>allowed.has(s)&&/^[.A-Z0-9][.A-Z0-9_-]{0,63}$/.test(s)).slice(0,8);
}
export function overlayQuotes(rows:Quote[],market:State["market"],now:number){
    if(!market)return rows;
    return rows.map(row=>{
        const tick=market.quotes.find(q=>q.symbol===row.symbol);
        if(!tick||!tick.fresh||tick.at<row.at||quoteDelayed(tick.at,now)||
          (tick.transport==="websocket"&&market.connection!=="connected"))return row;
        return {...row,transport:tick.transport,price:tick.price,at:tick.at};
    });
}
// Row updates cannot extend the lifetime of REST-only eligibility metadata.
export function needsBoardRead(paper:State["paper"],restAt:number,now:number){
    return now-restAt>=7500||!paperCurrent(paper,restAt,now);
}
export function needsMarketRead(rows:Quote[],market:State["market"],restAt:number,now:number){
    return now-restAt>=59000||market?.connection!=="connected"||!rows.length||
        !rows.every(row=>market.quotes.some(q=>q.symbol===row.symbol&&q.fresh&&
            q.transport==="websocket"&&q.at>=row.at&&!quoteDelayed(q.at,now)));
}
export function paperDisplay(paper:State["paper"],restAt:number,now:number){
    const replacement=paperCurrent(paper,restAt,now)?paper:undefined;
    const eligibilityStale=now-restAt>=10000;
    const stale=now-(replacement?.at??restAt)>=10000;
    const nextExpiry=eligibilityStale?replacement?.at:restAt;
    return {replacement,eligibilityStale,stale,expiresAt:nextExpiry===undefined?undefined:nextExpiry+10000};
}
export function paperCurrent(paper:State["paper"],restAt:number,now:number){
    return !!paper&&paper.at>=restAt&&now>=paper.at&&now-paper.at<10000;
}

// One current replacement per topic. The producer allows only one watch per topic
// per socket, and supplies the subscription ID with the first snapshot.
export class Delivery {
    private state:State={};
    private listeners=new Set<()=>void>();
    private slots=new Map<Topic,Slot>();
    private scope?:PaperScope;
    private send?:(frame:Model["ClientFrame"])=>void;
    private debounce?:ReturnType<typeof setTimeout>;
    private available:string[]=[];
    private priority:string[]=[];
    private paper=false;
    private testnet=false;
    private notifications=false;
    snapshot=()=>this.state;
    listen=(listener:()=>void)=>{this.listeners.add(listener);return ()=>{this.listeners.delete(listener);};};
    private publish(next:State){this.state=next;this.listeners.forEach(fn=>fn());}
    connected(scope:PaperScope,send:(frame:Model["ClientFrame"])=>void){
        this.scope=scope;this.send=send;this.sync();
    }
    disconnect(){
        clearTimeout(this.debounce);this.slots.clear();this.send=undefined;this.scope=undefined;this.publish({});
    }
    reset(){this.available=[];this.priority=[];this.paper=false;this.testnet=false;this.notifications=false;this.disconnect();}
    catalogue(symbols:string[]){this.available=symbols;this.schedule();}
    prioritize(symbols:string[]){this.priority=symbols;this.schedule();}
    requestTestnet(enabled:boolean){this.testnet=enabled;this.sync();}
    requestPaper(enabled:boolean){this.paper=enabled;this.sync();}
    requestNotifications(enabled:boolean){this.notifications=enabled;this.sync();}
    private schedule(){
        clearTimeout(this.debounce);
        this.debounce=setTimeout(()=>this.sync(),200);
    }
    private wanted(slot:Slot){
        const w=slot.request;
        return w.topic==="market.tickers"?w.symbols.join()===prioritySymbols(this.available,this.priority).join():
            w.topic==="testnet.changed"?this.testnet:w.topic==="notifications.changed"?this.notifications:this.paper;
    }
    private sync(){
        if(!this.send||!this.scope)return;
        for(const slot of Array.from(this.slots.values())){
            if(slot.closing||this.wanted(slot))continue;
            this.publish({...this.state,[slot.request.topic==="testnet.changed"?"testnet":slot.request.topic==="notifications.changed"?"notifications":slot.request.topic==="paper.account"?"paper":"market"]:undefined});
            if(!slot.id)continue;
            slot.closing=true;slot.since=Date.now();
            this.send({type:"unsubscribe",subscriptionId:slot.id});
        }
        const open=(request:Watch)=>{
            this.slots.set(request.topic,{request,sequence:0,closing:false,since:Date.now()});
            this.send!(request);
        };
        const scope=this.scope;
        if(this.testnet&&!this.slots.has("testnet.changed"))
            open({type:"watch.v1",scope,topic:"testnet.changed",requestId:crypto.randomUUID()});
        if(this.notifications&&!this.slots.has("notifications.changed"))
            open({type:"watch.v1",scope,topic:"notifications.changed",requestId:crypto.randomUUID()});
        if(this.paper&&!this.slots.has("paper.account"))
            open({type:"watch.v1",scope,topic:"paper.account",requestId:crypto.randomUUID()});
        const symbols=prioritySymbols(this.available,this.priority);
        if(symbols.length&&!this.slots.has("market.tickers"))
            open({type:"watch.v1",scope,topic:"market.tickers",requestId:crypto.randomUUID(),symbols});
    }
    expired(now:number){
        return Array.from(this.slots.values()).some(s=>(!s.id||s.closing)&&now-s.since>10000);
    }
    removed(id:string){
        for(const [topic,slot] of Array.from(this.slots))if(slot.closing&&slot.id===id){
            this.slots.delete(topic);this.sync();return true;
        }
        return false;
    }
    receive(frame:Update){
        const slot=this.slots.get(frame.topic),scope=this.scope;
        if(!slot||!scope||frame.scope.tenantId!==scope.tenantId||frame.scope.accountId!==scope.accountId||
           frame.scope.mode!==scope.mode||frame.requestId!==slot.request.requestId||
           frame.sequence!==slot.sequence+1||frame.eventId!==frame.subscriptionId+":"+frame.sequence||
           (slot.id?frame.type!=="update.v1"||frame.subscriptionId!==slot.id:
             frame.type!=="snapshot.v1"||Array.from(this.slots.values()).some(s=>s.id===frame.subscriptionId)))return false;
        slot.id=frame.subscriptionId;slot.sequence=frame.sequence;
        if(slot.closing)return true;
        if(!this.wanted(slot)){this.sync();return true;}
        if(frame.topic==="notifications.changed"){
            this.publish({...this.state,notifications:{digest:frame.data,at:Date.now()}});
        }else if(frame.topic==="testnet.changed"){
            this.publish({...this.state,testnet:{digest:frame.data,at:Date.now()}});
        }else if(frame.topic==="market.tickers"){
            if(slot.request.topic!=="market.tickers"||
              frame.data.quotes.map(q=>q.symbol).join()!==slot.request.symbols.join())return false;
            this.publish({...this.state,market:frame.data});
        }else if(frame.topic==="paper.account"){
            if(frame.data.some(b=>b.brokerSelection.accountId!==scope.accountId))return false;
            const at=Date.parse(frame.observedAt);
            if(!Number.isFinite(at)||at>Date.now()+5000)return false;
            this.publish({...this.state,paper:{items:frame.data,at:Math.min(Date.now(),at)}});
        }
        return true;
    }
}
