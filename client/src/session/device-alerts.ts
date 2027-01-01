import type {components} from "../api/futures.generated";
type Page = components["schemas"]["NotificationPage"];

// Establish a baseline after sign-in, permission changes, failed reads and
// unmuting. Only consider the unfiltered, authorized first page.
export function newUnread(previous:Page|undefined, current:Page){
    if(!previous)return [];
    const seen=new Set(previous.items.map(n=>n.id));
    const muted=new Set([...previous.muted,...current.muted]);
    return current.items.filter(n=>!n.read&&!seen.has(n.id)&&!muted.has(n.category)).map(n=>n.id);
}

export function devicePermission(){
    if(typeof window==="undefined"||!window.isSecureContext||!("Notification" in window)||
       !navigator.serviceWorker||typeof ServiceWorkerRegistration==="undefined"||
       !("showNotification" in ServiceWorkerRegistration.prototype))return "unsupported";
    return Notification.permission;
}

const path="/tradeastra-notices/sw.js";
export async function registerAlerts(){
    const registration=await navigator.serviceWorker.register(path,{scope:"/tradeastra-notices/"});
    const worker=registration.active??registration.installing??registration.waiting;
    if(!worker||worker.scriptURL!==new URL(path,location.origin).href)throw Error("Worker unavailable");
    if(worker.state!=="activated")await new Promise<void>((resolve,reject)=>{
        const finish=(ready:boolean)=>{
            clearTimeout(timeout);
            worker.removeEventListener("statechange",check);
            if(ready)resolve();else reject(Error("Activation unavailable"));
        };
        const check=()=>{
            if(worker.state==="activated"||worker.state==="redundant")finish(worker.state==="activated");
        };
        const timeout=setTimeout(()=>finish(false),10000);
        worker.addEventListener("statechange",check);
        check();
    });
    return registration;
}

export function present(registration:ServiceWorkerRegistration,owner:string,action:"notify"|"test"){
    return new Promise<void>((resolve,reject)=>{
        const channel=new MessageChannel();
        const finish=(ok:boolean)=>{
            clearTimeout(timeout);
            channel.port1.close();
            if(ok)resolve();else reject(Error("Notification unavailable"));
        };
        const timeout=setTimeout(()=>finish(false),8000);
        channel.port1.onmessage=e=>finish(e.data===true);
        registration.active?.postMessage({action,owner},[channel.port2]);
    });
}

// A bounded per-browser ring of opaque fingerprints avoids repeated alerts
// across tabs, pagination changes and reconnects. Never persist inbox content.
export async function announceOnce(scope:string,ids:string[],current:()=>boolean,send:()=>Promise<void>){
    const hashes=await Promise.all(ids.map(async id=>{
        const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([scope,id])));
        return Array.from(new Uint8Array(bytes).slice(0,16),b=>b.toString(16).padStart(2,"0")).join("");
    }));
    const key="ta.alerts.recent.1";
    async function deliver(){
        if(!current())return;
        const prior:string[]=JSON.parse(localStorage.getItem(key)??"[]");
        const fresh=hashes.filter(h=>!prior.includes(h));
        if(!fresh.length)return;
        await send();
        localStorage.setItem(key,JSON.stringify([...prior,...fresh].slice(-256)));
    }
    if(navigator.locks)await navigator.locks.request(key,deliver);
    else await deliver();
}
