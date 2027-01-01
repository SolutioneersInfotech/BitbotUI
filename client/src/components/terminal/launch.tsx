import {Component,type ReactNode,useEffect,useLayoutEffect,useState} from "react";
import {createPortal} from "react-dom";
import "./launch.css";

export function AstraGlyph(){
  return <svg className="astra-glyph" viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path d="M5 38 21.6 7a2.7 2.7 0 0 1 4.8 0L43 38h-8L24 17 13 38Z" fill="currentColor"/>
    <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      {[34,29,32].map((y,i)=><g key={y} className="astra-candle">
        <path d={`M${19+i*5} ${y}v10`}/><path strokeWidth="4" d={`M${19+i*5} ${y+3}v4`}/>
      </g>)}
    </g>
  </svg>;
}

let blockingCount=0;
let observer:MutationObserver|undefined;
const priorInert=new Map<HTMLElement,boolean>();
function blockBackground(){
  for(const node of Array.from(document.body.children)){
    if(!(node instanceof HTMLElement)||node.matches(".astra-launch-overlay,.astra-launch-secure"))continue;
    if(!priorInert.has(node))priorInert.set(node,node.inert);
    node.inert=true;
  }
}
export function Launch({message,overlay=false,secure=false}:{message:string;overlay?:boolean;secure?:boolean}){
  const [slow,setSlow]=useState(false);
  useEffect(()=>{
    const timer=setTimeout(()=>setSlow(true),15000);
    return ()=>clearTimeout(timer);
  },[]);
  useLayoutEffect(()=>{
    if(!overlay&&!secure)return;
    if(blockingCount++===0){observer=new MutationObserver(blockBackground);observer.observe(document.body,{childList:true});}
    blockBackground();
    return ()=>{if(--blockingCount===0){observer?.disconnect();observer=undefined;
      priorInert.forEach((prior,node)=>{node.inert=prior;});
      priorInert.clear();}};
  },[overlay,secure]);
  const content=<div className={"astra-launch"+(secure?" astra-launch-secure":overlay?" astra-launch-overlay":"")} role="status" aria-live="polite">
    <div className="astra-launch-card"><AstraGlyph/><strong>TradeAstra</strong>
    {slow?<><p>Taking longer than expected. Check your connection.</p>
      <button className="terminal-button" onClick={()=>location.reload()}>Reload workspace</button></>:<p>{message}</p>}</div>
  </div>;
  return overlay||secure?createPortal(content,document.body):content;
}

// A rejected lazy import bypasses Suspense. Never show raw exception text.
export class LaunchBoundary extends Component<{children:ReactNode}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    if(!this.state.failed)return this.props.children;
    return <main className="astra-launch" role="alert"><AstraGlyph/><strong>TradeAstra</strong>
      <p>Workspace unavailable. Reload to reconnect and verify current account state.</p>
      <button className="terminal-button" onClick={()=>location.reload()}>Reload workspace</button>
    </main>;
  }
}
