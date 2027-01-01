import {useEffect,useRef,useState} from "react";
import type {Workspace} from "./workspace";
import type {components} from "../api/futures.generated";
import {announceOnce,devicePermission,newUnread,present,registerAlerts} from "./device-alerts";

type Page=components["schemas"]["NotificationPage"];

export function useDeviceAlerts(workspace:Workspace,scope:string,open:()=>void){
    const session=workspace.snapshot().session;
    const key="ta.alerts.enabled.1."+JSON.stringify([session?.tenantId,session?.userId]);
    function optedIn(){
        try{return localStorage.getItem(key)==="on";}catch{return false;}
    }
    const [permission,check]=useState(devicePermission);
    const [enabled,setEnabled]=useState(()=>permission==="granted"&&optedIn());
    const [busy,setBusy]=useState(false);
    const [failed,setFailed]=useState(false);
    const [registration,ready]=useState<ServiceWorkerRegistration>();
    const owner=useRef("");
    const previous=useRef<Page>();
    const valid=()=>JSON.stringify(workspace.viewKey("notifications"))===scope&&
        Date.parse(workspace.snapshot().session?.expiresAt??"")>Date.now();
    const active=enabled&&permission==="granted"&&!failed;

    useEffect(()=>{
        owner.current=crypto.randomUUID();
        const sync=()=>{
            const permission=devicePermission();
            check(permission);
            setEnabled(permission==="granted"&&optedIn());
        };
        const storage=(event:StorageEvent)=>{if(event.key===key||!event.key)sync();};
        let disposed=false;
        let status:PermissionStatus|undefined;
        void navigator.permissions?.query({name:"notifications"}).then(value=>{
            if(disposed)return;
            status=value;
            status.addEventListener("change",sync);
        }).catch(()=>{ /* Recheck on focus in browsers without this permission query. */ });
        window.addEventListener("storage",storage);
        window.addEventListener("focus",sync);
        return ()=>{
            disposed=true;
            status?.removeEventListener("change",sync);
            owner.current="";
            window.removeEventListener("storage",storage);
            window.removeEventListener("focus",sync);
        };
    },[key]);

    useEffect(()=>{
        previous.current=undefined;
        if(!active)return;
        let disposed=false;
        const token=owner.current;
        let worker:ServiceWorkerRegistration|undefined;
        void registerAlerts().then(r=>{
            if(!disposed){worker=r;ready(r);}
        },()=>{if(!disposed)setFailed(true);});
        return ()=>{
            disposed=true;
            previous.current=undefined;
            ready(undefined);
            // Only dismiss this mounted workspace's notifications.
            void worker?.getNotifications?.().then(items=>{
                for(const notice of items)if(notice.data?.owner===token)notice.close();
            }).catch(()=>{ /* OS notification history may not be accessible. */ });
        };
    },[active]);

    useEffect(()=>{
        if(!registration||!active)return;
        function clicked(event:MessageEvent){
            if(event.source===registration?.active&&event.data?.action==="open-inbox"&&
                event.data.owner===owner.current&&valid()&&optedIn())open();
        }
        navigator.serviceWorker.addEventListener("message",clicked);
        return ()=>navigator.serviceWorker.removeEventListener("message",clicked);
    },[registration,active,open]);

    async function toggle(){
        if(busy)return;
        const token=owner.current;
        setBusy(true);
        try{
            if(active){
                localStorage.removeItem(key);
                setEnabled(false);
                return;
            }
            const result=await Notification.requestPermission();
            check(result);
            if(result!=="granted"||!valid()||token!==owner.current)return;
            const worker=await registerAlerts();
            if(!valid()||token!==owner.current)return;
            await present(worker,token,"test");
            if(!valid()||token!==owner.current)return;
            localStorage.setItem(key,"on");
            setFailed(false);
            setEnabled(true);
        }catch{setFailed(true);}
        finally{setBusy(false);}
    }

    function observe(page?:Page){
        const prior=previous.current;
        previous.current=active?page:undefined;
        if(!active||!page||!registration)return;
        const ids=newUnread(prior,page);
        if(!ids.length)return;
        const token=owner.current;
        const current=()=>valid()&&token===owner.current&&optedIn()&&devicePermission()==="granted"&&
            !!previous.current?.items.some(n=>ids.includes(n.id)&&!n.read);
        void announceOnce(key,ids,current,()=>present(registration,token,"notify"))
            .catch(()=>{if(token===owner.current)setFailed(true);});
    }
    return {active,busy,failed,permission,toggle,observe,registration};
}
