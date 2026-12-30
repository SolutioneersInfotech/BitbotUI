import {useEffect,useRef,useState} from "react";
import {useLocation} from "wouter";
import {useQuery} from "@tanstack/react-query";
import {validWorkspaceName} from "./access-model";
import type {Workspace} from "./workspace";
import {ArrowLeft,ArrowRight,BookOpen,ChartNoAxesCombined,Check,CircleHelp,Plug,ShieldCheck,Sparkles,Workflow} from "lucide-react";
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogTrigger} from "@/components/ui/dialog";
import {guideKey,guideSteps,guideProgress,rememberGuideDismissal,rememberGuideProgress,shouldShowGuide} from "./onboarding-guide-model";
import "./onboarding-guide.css";

const icons={welcome:Sparkles,broker:Plug,markets:ChartNoAxesCombined,automation:Workflow,risk:ShieldCheck};

function storage(kind:"localStorage"|"sessionStorage"){
  try{return window[kind];}catch{return undefined;}
}

// Mount only for an authenticated standard workspace. The key isolates UX
// preferences from other users and organizations sharing this browser.
export function OnboardingGuide({workspace,userId,tenantId,permissions}:{workspace:Workspace;userId:string;tenantId:string;permissions:readonly string[]}){
  const [path,navigate]=useLocation();
  const key=guideKey(userId,tenantId);
  const steps=guideSteps(permissions);
  const [open,setOpen]=useState(false);
  const [paused,setPaused]=useState(()=>guideProgress(key,storage("sessionStorage")));
  const [index,setIndex]=useState(0);
  const [dontShow,setDontShow]=useState(false);
  const automatic=useRef(false);
  const offered=useRef(false);
  const title=useRef<HTMLHeadingElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);

  useEffect(()=>{
    // Respect authenticated deep links instead of interrupting the requested
    // view; offer the guide on the first visit to Command Center.
    if(path!=="/"){
      if(automatic.current){automatic.current=false;setOpen(false);offered.current=false;}
      return;
    }
    if(!offered.current && shouldShowGuide(key,storage("localStorage"),storage("sessionStorage"))){
      offered.current=true;automatic.current=true;setIndex(0);setDontShow(false);setOpen(true);
    }
  },[key,path]);
  useEffect(()=>{if(open) title.current?.focus();},[open,index]);

  function dismiss(completed=false){
    rememberGuideDismissal(key,completed||dontShow,storage("localStorage"),storage("sessionStorage"));
    rememberGuideProgress(key,undefined,storage("sessionStorage"));setPaused(undefined);
    automatic.current=false;offered.current=true;setOpen(false);
  }
  function replay(){
    const resume=paused??guideProgress(key,storage("sessionStorage"));
    automatic.current=false;offered.current=true;setIndex(Math.max(0,steps.findIndex(item=>item.id===resume)));setDontShow(false);setOpen(true);
  }
  const step=steps[index]!;
  function explore(destination:string){
    if(dontShow)dismiss();
    else {
      rememberGuideProgress(key,step.id,storage("sessionStorage"));setPaused(step.id);
      rememberGuideDismissal(key,false,storage("localStorage"),storage("sessionStorage"));
      automatic.current=false;offered.current=true;setOpen(false);
    }
    navigate(destination);
  }
  const Icon=icons[step.id];
  const last=index===steps.length-1;
  return <Dialog open={open} onOpenChange={next=>{if(!next)dismiss();else replay();}}>
    <DialogTrigger asChild>
      <button ref={trigger} type="button" className="astra-guide-trigger" title={paused?"Resume getting started":"Getting started"} aria-label="Open welcome guide">
        <CircleHelp size={19} aria-hidden/><span>{paused?"Resume":"Guide"}</span>
      </button>
    </DialogTrigger>
    <DialogContent className="astra-guide" onOpenAutoFocus={e=>{e.preventDefault();title.current?.focus();}}
      onCloseAutoFocus={e=>{e.preventDefault();trigger.current?.focus();}}>
      <div className="astra-guide-top"><span><BookOpen size={15} aria-hidden/> GETTING STARTED</span><span aria-live="polite">Step {index+1} of {steps.length}</span></div>
      <div className="astra-guide-progress" role="progressbar" aria-label="Guide progress" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={index+1}>
        {steps.map((s,i)=><span key={s.id} data-active={i<=index}/>)}
      </div>
      <div className="astra-guide-symbol"><Icon size={29} aria-hidden/></div>
      <DialogTitle ref={title} tabIndex={-1}>{step.title}</DialogTitle>
      <DialogDescription>{step.summary}</DialogDescription>
      {open&&step.id==="welcome"&&<GuideDisplayName key={JSON.stringify(workspace.viewKey("personal-profile"))} workspace={workspace}/>}
      <ul className="astra-guide-bullets">{step.bullets.map(b=><li key={b}>{b}</li>)}</ul>
      {step.links.length>0&&<div className="astra-guide-links" aria-label="Explore this step">
        {step.links.map((link,i)=><button key={link.path} type="button" aria-label={link.label} aria-describedby={link.description?"guide-choice-"+step.id+i:undefined} onClick={()=>explore(link.path)}><span><strong>{link.label}</strong>{link.description&&<small id={"guide-choice-"+step.id+i}>{link.description}</small>}</span><ArrowRight size={14} aria-hidden/></button>)}
      </div>}
      <div className="astra-guide-footer">
        <label className="astra-guide-optout"><input type="checkbox" checked={dontShow} onChange={e=>setDontShow(e.target.checked)}/>Don't show again</label>
        <div className="astra-guide-actions">
          <button type="button" className="astra-guide-skip" onClick={()=>dismiss()}>Skip tour</button>
          {index>0&&<button type="button" className="astra-guide-secondary" onClick={()=>setIndex(i=>i-1)}><ArrowLeft size={15} aria-hidden/> Back</button>}
          <button type="button" className="astra-guide-primary" onClick={()=>last?dismiss(true):setIndex(i=>i+1)}>
            {last?"Finish tour":"Next"}{last?<Check size={16} aria-hidden/>:<ArrowRight size={16} aria-hidden/>}
          </button>
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}


// This form is mounted only on the open first step. Drafts live in React,
// not browser storage; only the explicit Save action mutates the authenticated
// user's private display name. A profile outage must never gate the guide.
function GuideDisplayName({workspace}:{workspace:Workspace}){
  const queryKey=workspace.viewKey("personal-profile");
  const profile=useQuery({queryKey,queryFn:()=>workspace.profile(),retry:false});
  return <section className="astra-guide-name" aria-label="Optional display name">
    <h3>What should we call you?</h3>
    {profile.isPending?<p role="status">Loading your saved name… You can continue without it.</p>:
      profile.isError?<div role="alert"><p>We couldn't load your display name. You can continue without it.</p><button type="button" className="astra-guide-secondary" onClick={()=>void profile.refetch()}>Retry display name</button></div>:
      <GuideNameForm key={JSON.stringify(queryKey)} workspace={workspace} displayName={profile.data.displayName}/>}
  </section>;
}

function GuideNameForm({workspace,displayName}:{workspace:Workspace;displayName:string|null}){
  const queryKey=workspace.viewKey("personal-profile");
  const scope=JSON.stringify(queryKey);
  const [draft,setDraft]=useState(displayName??"");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [failed,setFailed]=useState(false);
  const valid=validWorkspaceName(draft);
  async function save(){
    if(busy||!valid||draft===displayName||scope!==JSON.stringify(workspace.viewKey("personal-profile")))return;
    setBusy(true);setNotice("");setFailed(false);
    try{
      const saved=await workspace.setDisplayName(draft);
      if(scope!==JSON.stringify(workspace.viewKey("personal-profile")))return;
      workspace.queries.setQueryData(queryKey,saved);
      setDraft(saved.displayName??"");
      setNotice("Display name saved.");
    }catch{
      if(scope!==JSON.stringify(workspace.viewKey("personal-profile")))return;
      setFailed(true);setNotice("We couldn't save your display name. Try again or continue without it.");
    }finally{setBusy(false);}
  }
  return <>
    {displayName&&<p className="astra-guide-name-greeting">Glad you're here, <strong>{displayName}</strong>.</p>}
    <form onSubmit={e=>{e.preventDefault();void save();}}>
      <label htmlFor="guide-display-name">Display name (optional)</label>
      <div className="astra-guide-name-row">
        <input id="guide-display-name" type="text" value={draft} onChange={e=>{setDraft(e.target.value);setNotice("");setFailed(false);}} disabled={busy}
          maxLength={160} autoComplete="off" placeholder="e.g. Sam" aria-describedby="guide-name-help" aria-invalid={draft!==""&&!valid}/>
        <button type="submit" className="astra-guide-secondary" disabled={busy||!valid||draft===displayName}>{busy?"Saving…": "Save name"}</button>
      </div>
      <p id="guide-name-help">Optional · 1–80 characters, no leading or trailing spaces. Select Save name to keep it, or continue without saving. This private name can be changed or removed in Profile &amp; Workspace.</p>
      {notice&&<p role={failed?"alert":"status"}>{notice}</p>}
    </form>
  </>;
}
