import {useEffect,useRef,useState} from "react";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {useSessionFoundation} from "./provider";
import {Button,useFuturesAction,type Models} from "./futures/shared";
import {LifecycleError} from "./retirement-state";
import {testnetCommandIntent} from "./testnet-state";
import {previewMatches,resumeBlockerText,resumeProofUsable,type ResumePreview,type ResumeSelection} from "./resume-model";
import {evidenceRemaining,type AstraEvidenceClock} from "./astra-evidence-clock";
import "./resume-dialog.css";
const amount=(value:string|null)=>value===null?"Unavailable":value+" lots";
const outcome:Record<ResumePreview["eligibility"],string>={
    new_flat:"Server identifies a new configuration; refresh before using Start.",
    flat:"Verified flat and reconciled",
    attributed_open:"Existing open position reconciled to this bot",
    reconciliation_required:"Reconciliation required",
    unavailable:"Current evidence unavailable",
    ineligible:"Resume is not eligible",
};
export function ResumeDialog({selection,current,latestObservation,latestRecordedLots,opener,close,onBoard}:{
    selection:ResumeSelection;current:boolean;latestObservation:string|null|undefined;latestRecordedLots:string|null|undefined;opener?:HTMLButtonElement;
    close:()=>void;onBoard:(board:Models["TestnetBotBoard"])=>void;
}){
    const {workspace}=useSessionFoundation();
    const action=useFuturesAction();
    const scope=useRef(JSON.stringify(workspace.viewKey("resume-review")));
    const mounted=useRef(true),flight=useRef<AbortController|null>(null),confirmLock=useRef(false);
    const live=useRef({current,latestObservation,latestRecordedLots});live.current={current,latestObservation,latestRecordedLots};
    const latestCut=useRef<number>(-Infinity);
    const seenCut=Date.parse(latestObservation??"");
    if(Number.isFinite(seenCut))latestCut.current=Math.max(latestCut.current,seenCut);
    const fence=useRef<{preview:ResumePreview;clock:AstraEvidenceClock|null;wallMax:number;invalid:boolean}>();
    function validReview(candidate:ResumePreview|undefined,now:number){
        if(!candidate)return false;
        const guard=fence.current;
        if(!guard||guard.preview!==candidate||guard.invalid)return false;
        const greatestObservation=Number.isFinite(latestCut.current)?new Date(latestCut.current).toISOString():undefined;
        if(!live.current.current||!guard.clock||now<guard.wallMax||evidenceRemaining(guard.clock,performance.now(),now)<=0||
            !resumeProofUsable(candidate,selection,now,greatestObservation,live.current.latestRecordedLots)){
            // A once-invalid review can never be restored by rewinding the
            // client clock or regressing a cached broker cut. Only a new GET.
            guard.invalid=true;
            return false;
        }
        guard.wallMax=now;return true;
    }
    const [preview,setPreview]=useState<ResumePreview>(),[loading,setLoading]=useState(false),[approved,setApproved]=useState(false);
    const [problem,setProblem]=useState("");
    const [time,tick]=useState(Date.now);
    const stillScoped=()=>mounted.current&&scope.current===JSON.stringify(workspace.viewKey("resume-review"));
    const usable=validReview(preview,Date.now());
    const remaining=preview&&fence.current?.clock?Math.max(0,Math.ceil(evidenceRemaining(fence.current.clock,performance.now(),time)/1000)):0;
    const busy=!!action.busy;
    async function read(){
        if(flight.current||confirmLock.current||!stillScoped()||!live.current.current)return;
        const controller=new AbortController();flight.current=controller;fence.current=undefined;
        setPreview(undefined);setApproved(false);setProblem("");setLoading(true);tick(Date.now());
        try{
            const api=await workspace.futures(controller.signal);
            const {preview:result,clock}=await api.testnetResumePreview(selection.id);
            controller.signal.throwIfAborted();
            if(!stillScoped()||!live.current.current)return;
            if(!previewMatches(result,selection))throw new LifecycleError("Bot or account changed. Close this review, refresh, and select the current bot again.");
            fence.current={preview:result,clock,wallMax:Date.now(),invalid:false};
            setPreview(result);tick(Date.now());
        }catch(error){
            if(stillScoped()&&!controller.signal.aborted)setProblem(error instanceof LifecycleError?error.message:"Resume review unavailable. Refresh the current TESTNET evidence and try again.");
        }finally{
            if(flight.current===controller)flight.current=null;
            if(stillScoped()&&!controller.signal.aborted)setLoading(false);
        }
    }
    useEffect(()=>{
        mounted.current=true;
        const reset=workspace.onReset(()=>{flight.current?.abort();flight.current=null;fence.current=undefined;setPreview(undefined);setApproved(false);setLoading(false);setProblem("Workspace changed. Close this review and select the current bot.");});
        void read();
        const timer=setInterval(()=>tick(Date.now()),250);
        return ()=>{mounted.current=false;flight.current?.abort();flight.current=null;reset();clearInterval(timer);};
        // Keyed by exact frozen selection; further reads require explicit user input.
    },[workspace,selection]);
    useEffect(()=>{if(!usable)setApproved(false);},[usable]);
    function confirm(){
        if(confirmLock.current||busy||!approved||!preview||!stillScoped()||!live.current.current||
           !validReview(preview,Date.now()))return;
        const reviewed=preview;
        const cmd:Models["TestnetBotCommand"]={action:"resume",id:selection.id,revision:selection.revision,reconciliationProof:reviewed.proof!};
        confirmLock.current=true;setApproved(false);setProblem("");setPreview(undefined);
        action.run("resume",async(api,signal,key)=>{
            try{
                if(!stillScoped()||!live.current.current||!validReview(reviewed,Date.now()))
                    throw new LifecycleError("The reviewed evidence changed or expired. Request another preview and confirm again.");
                const reply=await api.testnetBotCommand(cmd,key(testnetCommandIntent(cmd)));
                signal.throwIfAborted();
                if(!stillScoped())return;
                const result=reply.board.items.find(b=>b.id===selection.id&&b.instrumentId===selection.instrumentId&&b.symbol===selection.symbol);
                if(!result||result.state!=="running"||BigInt(result.revision)<=BigInt(selection.revision))
                    throw new LifecycleError("The response did not confirm a resumed bot. Refresh authoritative status before any further action.");
                onBoard(reply.board);
                close();
            }catch(error){
                if(stillScoped()&&!signal.aborted)setProblem(error instanceof LifecycleError?error.message:"Resume result is unconfirmed. Review refreshed bot state before starting a new request.");
                throw error;
            }finally{confirmLock.current=false;}
        });
    }
    return <Dialog open onOpenChange={open=>{if(!open&&!busy&&!confirmLock.current)close();}}>
        <DialogContent className="resume-review-dialog" onEscapeKeyDown={event=>{if(busy||confirmLock.current)event.preventDefault();}}
          onInteractOutside={event=>{if(busy||confirmLock.current)event.preventDefault();}}
          onCloseAutoFocus={event=>{event.preventDefault();const target=opener?.isConnected&&!opener.disabled?opener:document.getElementById("terminal-content");target?.focus();}}>
            <DialogHeader><DialogTitle>Review Resume · {selection.symbol}</DialogTitle>
              <DialogDescription>Delta India TESTNET · Revision {selection.revision} · Instrument {selection.instrumentId}</DialogDescription></DialogHeader>
            <p>Checking this review does not resume automation or place, close, or cancel any exchange order.</p>
            {!current&&<p role="alert">Current bot or account evidence changed. Close this review and refresh before choosing the current bot.</p>}
            {loading&&<p role="status">Reading reconciliation evidence…</p>}
            {busy&&<p role="status">Submitting the explicitly reviewed Resume request…</p>}
            {problem&&<p role="alert">{problem}</p>}
            {preview&&<section aria-label="Resume reconciliation evidence" className="resume-evidence">
                <h3>{outcome[preview.eligibility]}</h3>
                <dl><div><dt>Recorded confirmed lots · journal</dt><dd>{amount(preview.recordedLots)}</dd></div>
                    <div><dt>Observed broker position</dt><dd>{amount(preview.positionLots)}</dd></div>
                    <div><dt>Working orders · instrument</dt><dd>{preview.workingOrders??"Unavailable"}</dd></div>
                    <div><dt>Verified snapshot · UTC</dt><dd>{preview.observedAt?preview.observedAt.replace("T"," ").replace("Z"," UTC"):"Unavailable"}</dd></div></dl>
                <small>Recorded lots do not establish attribution by themselves. The server must verify matching inventory, intent history and protections.</small>
                {!!preview.blockers.length&&<ul aria-label="Resume blockers">{preview.blockers.map(code=><li key={code}>{resumeBlockerText[code]}</li>)}</ul>}
                {preview.action==="resume"&&!usable&&<p role="status">Evidence has changed, expired or no longer qualifies. Request another review before confirming. {!fence.current?.clock&&"The verified server clock is unavailable or expired."}</p>}
                {usable&&<><p aria-live="off">Review expires in {remaining} {remaining===1?"second":"seconds"}.</p>
                    <p>Resume does not close an existing position. If authorized, automation resumes according to its configured limits; continuous or native stop-order protection is not established.</p>
                    <label className="resume-review-confirm"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/> I reviewed the position, orders and risk evidence for this bot.</label></>}
            </section>}
            <div className="resume-review-actions"><Button disabled={busy} onClick={close}>Cancel</Button>
                <Button disabled={loading||busy||!current} onClick={()=>void read()}>{preview||problem?"Preview again":"Read preview"}</Button>
                <Button primary disabled={!usable||!approved||loading||busy} onClick={confirm}>Confirm Resume</Button></div>
        </DialogContent>
    </Dialog>;
}
