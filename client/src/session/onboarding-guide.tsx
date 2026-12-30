import {useEffect,useRef,useState} from "react";
import {useLocation} from "wouter";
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
export function OnboardingGuide({userId,tenantId,permissions}:{userId:string;tenantId:string;permissions:readonly string[]}){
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
