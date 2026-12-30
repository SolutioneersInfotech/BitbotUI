import {Eye,EyeOff} from "lucide-react";
import {useCallback,useLayoutEffect,useRef,useState} from "react";
import {useSessionFoundation} from "./provider";

// Keep the identifier out of query/mutation caches, form fields and persistent storage.
export function DeltaKey({hint}:{hint:string|null}){
    const {workspace}=useSessionFoundation();
    const [state,setState]=useState<"masked"|"pending"|"visible"|"failed">("masked");
    const text=useRef<HTMLElement>(null);
    const request=useRef<AbortController|null>(null);
    const timer=useRef<number>();
    const hide=useCallback(()=>{
        request.current?.abort();
        request.current=null;
        window.clearTimeout(timer.current);
        if(text.current)text.current.textContent="";
        setState("masked");
    },[]);
    useLayoutEffect(()=>{
        const reset=workspace.onReset(hide);
        const escape=(e:KeyboardEvent)=>{if(e.key==="Escape")hide();};
        document.addEventListener("visibilitychange",hide);
        window.addEventListener("pagehide",hide);
        window.addEventListener("blur",hide);
        window.addEventListener("keydown",escape);
        return ()=>{
            reset();hide();
            document.removeEventListener("visibilitychange",hide);
            window.removeEventListener("pagehide",hide);
            window.removeEventListener("blur",hide);
            window.removeEventListener("keydown",escape);
        };
    },[workspace,hide]);
    async function toggle(){
        if(request.current){hide();return;}
        const controller=new AbortController();
        request.current=controller;
        setState("pending");
        timer.current=window.setTimeout(hide,15000);
        try{
            const api=await workspace.futures(controller.signal);
            controller.signal.throwIfAborted();
            const {apiKey}=await api.testnetRevealKey();
            if(controller.signal.aborted||!text.current)return;
            if(!hint||!apiKey.endsWith(hint.slice(-4)))throw Error("Enrollment changed");
            text.current.textContent=apiKey;
            setState("visible");
        }catch{
            if(!controller.signal.aborted){hide();setState("failed");}
        }
    }
    const open=state==="visible",pending=state==="pending";
    const secure=window.location.protocol==="https:";
    const label=open?"Hide API key":pending?"Cancel key request":"Show API key for 15 seconds";
    return <div>
        <div className="broker-key">
            <span>API key</span>
            <code hidden={open}>{pending?"Checking…":"••••"+(hint?.slice(-4)??"")}</code>
            <code ref={text} hidden={!open}/>
            <button type="button" aria-label={label} title={label} onClick={toggle} disabled={!hint||!secure}>
                {open||pending?<EyeOff size={16}/>:<Eye size={16}/>}
            </button>
        </div>
        {!secure&&<small>Open TradeAstra over HTTPS to view the key.</small>}
        {state==="failed"&&<small role="alert">Key unavailable. Refresh the connection and retry over HTTPS.</small>}
    </div>;
}
