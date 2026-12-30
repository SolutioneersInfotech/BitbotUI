import type {Workspace,Scope} from "./workspace.ts";
import {Delivery,type PaperScope} from "./delivery.ts";
import {ServerFrame} from "./validated.generated.js";

export type StreamState = {status:"loading"|"active"|"unavailable"; rows:readonly unknown[]};
type Listener=(value:StreamState)=>void;

// Legacy risk cursor and v1 replacement watches share the ticket and socket lifecycle.
export class RiskStream {
    readonly delivery=new Delivery();
    private paperScope?:PaperScope;
    private watchdog?:ReturnType<typeof setInterval>;
    activate(scope:PaperScope){
        const {session,scope:selected}=this.workspace.snapshot();
        if(!session?.permissions.includes("stream.read")||!session.permissions.includes("account.read")||
            session.tenantId!==scope.tenantId||scope.mode!=="PAPER"||
            (selected&&(selected.accountId!==scope.accountId||selected.mode!==scope.mode)))return;
        this.disconnect();this.paperScope=scope;this.attempts=0;
        void this.connect();
        return ()=>{
            if(this.paperScope!==scope)return;
            this.paperScope=undefined;this.disconnect();
            if(this.listeners.size)void this.connect();
        };
    }
    private listeners=new Set<Listener>();
    private socket?:WebSocket;
    private generation=0;
    private cursor?:string;
    private seen=new Map<string,string>();
    private view:StreamState={status:"loading",rows:[]};
    private retry?:ReturnType<typeof setTimeout>;
    private attempts=0;
    private unregister:()=>void;
    private workspace:Workspace;
    private url:string;
    private openSocket:(url:string,protocol:string)=>WebSocket;

    constructor(workspace:Workspace,origin:string,openSocket=(url:string,protocol:string)=>new WebSocket(url,protocol)){
        this.workspace=workspace;
        const address=new URL("/ws/v1",origin);
        address.protocol=address.protocol==="https:"?"wss:":"ws:";
        this.url=address.href;this.openSocket=openSocket;
        this.unregister=workspace.onReset(()=>this.stop());
    }
    subscribe(listener:Listener){
        if(!this.workspace.snapshot().scope)throw Error("Select an authorized account");
        this.listeners.add(listener);listener(this.view);
        if(this.listeners.size===1){this.disconnect();void this.connect();}
        return ()=>{this.listeners.delete(listener);if(!this.listeners.size&&!this.paperScope)this.stop();};
    }
    private publish(view:StreamState){this.view=view;this.listeners.forEach(listener=>listener(view));}
    private disconnect(){
        ++this.generation;clearTimeout(this.retry);clearInterval(this.watchdog);this.delivery.disconnect();
        if(this.socket){
            this.socket.onopen=this.socket.onclose=this.socket.onmessage=this.socket.onerror=null;
            this.socket.close();this.socket=undefined;
        }
    }
    private stop(){
        this.paperScope=undefined;this.delivery.reset();this.disconnect();this.cursor=undefined;this.seen.clear();this.attempts=0;
        this.publish({status:"unavailable",rows:[]});this.listeners.clear();
    }
    dispose(){this.stop();this.unregister();}
    private reconnect(reset:boolean){
        this.disconnect();
        if(reset){this.cursor=undefined;this.seen.clear();this.publish({status:"loading",rows:[]});}
        if(++this.attempts>5&&!this.paperScope){this.stop();return;}
        this.retry=setTimeout(()=>{void this.connect();},200*2**Math.min(7,this.attempts-1));
    }
    private async connect(){
        const epoch=++this.generation;
        const scope=this.paperScope??this.workspace.snapshot().scope;
        if(!scope||(!this.listeners.size&&!this.paperScope))return;
        let last=Date.now(),authenticated=false;
        this.watchdog=setInterval(()=>{
            if(epoch===this.generation&&(Date.now()-last>(authenticated?35000:10000)||this.delivery.expired(Date.now())))
                this.reconnect(true);
        },1000);
        const subscription={scope,topic:"risk.decision" as const};
        try{
            if(this.listeners.size&&!this.cursor){
                const snapshot=await this.workspace.bootstrap(subscription);
                if(epoch!==this.generation)return;
                this.cursor=snapshot.cursor;this.publish({status:"loading",rows:snapshot.rows});
            }
            const ticket=await this.workspace.ticket();
            if(epoch!==this.generation)return;
            const ws=this.openSocket(this.url,"tradeastra.v1");
            this.socket=ws;
            let requestId:string|undefined, subscriptionId:string|undefined;
            ws.onopen=()=>{if(epoch===this.generation)ws.send(JSON.stringify({type:"authenticate",ticket:ticket.ticket}));};
            ws.onmessage=message=>{
                if(epoch!==this.generation)return;
                let frame:unknown;
                try{frame=JSON.parse(message.data);}catch{this.reconnect(true);return;}
                if(!ServerFrame(frame)||(!authenticated&&frame.type!=="authenticated")){this.reconnect(true);return;}
                last=Date.now();
                switch(frame.type){
                    case "ping": ws.send(JSON.stringify({type:"pong",nonce:frame.nonce}));break;
                    case "authenticated":
                        if(authenticated){this.stop();break;}
                        authenticated=true;
                        if(this.paperScope)this.delivery.connected(this.paperScope,message=>{
                            if(this.generation===epoch&&ws.readyState===1)ws.send(JSON.stringify(message));
                        });
                        if(!this.listeners.size)break;
                        requestId=crypto.randomUUID();
                        ws.send(JSON.stringify({type:"subscribe",requestId,subscription,afterCursor:this.cursor}));break;
                    case "snapshot.v1":
                    case "update.v1":
                        if(!this.delivery.receive(frame))this.reconnect(true);
                        else this.attempts=0;
                        break;
                    case "unsubscribed":
                        if(!this.delivery.removed(frame.subscriptionId))this.reconnect(true);
                        break;
                    case "subscribed":
                        if(frame.requestId!==requestId||frame.cursor!==this.cursor||subscriptionId){this.stop();break;}
                        subscriptionId=frame.subscriptionId;
                        this.publish({status:"active",rows:this.view.rows});break;
                    case "resync_required":this.reconnect(true);break;
                    case "error":
                        if(frame.problem.status===410)this.reconnect(true);else this.stop();
                        break;
                    case "event":{
                        const received:Scope=frame.scope;
                        if(frame.topic!==subscription.topic||frame.subscriptionId!==subscriptionId||
                            received.accountId!==scope.accountId||received.mode!==scope.mode||received.tenantId!==scope.tenantId){this.stop();break;}
                        const fingerprint=JSON.stringify([frame.sequence,frame.payload,frame.cursor,frame.previousCursor]);
                        const seen=this.seen.get(frame.eventId);
                        if(seen!==undefined){if(seen!==fingerprint)this.stop();break;}
                        if(frame.previousCursor!==this.cursor||this.view.rows.length>=10000){this.reconnect(true);break;}
                        this.seen.set(frame.eventId,fingerprint);this.cursor=frame.cursor;this.attempts=0;
                        this.publish({status:"active",rows:[...this.view.rows,frame.payload]});break;
                    }
                    default:this.stop();
                }
            };
            ws.onclose=e=>{if(epoch===this.generation){if(e.code===1008)this.stop();else this.reconnect(false);}};
        }catch{if(epoch===this.generation)this.reconnect(true);}
    }
}
