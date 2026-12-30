import * as Dialog from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";
import {X} from "lucide-react";
import {useEffect,useId,useRef,useState,type FocusEvent,type KeyboardEvent,type ReactNode} from "react";

// A broker card never contains expanded form content. Use an anchored modal
// popover on desktop and a bounded dialog on small screens. A breakpoint change
// deliberately discards an open draft rather than transferring sensitive inputs.
export function BrokerOverlay({open,onOpenChange,trigger,title,description,children,disabled=false,triggerClassName,triggerAriaLabel}:{
 open:boolean;onOpenChange:(open:boolean)=>void;trigger:string;title:string;
 description:string;children:ReactNode;disabled?:boolean;triggerClassName?:string;triggerAriaLabel?:string;
}){
 const [mobile,setMobile]=useState(()=>window.matchMedia("(max-width: 640px)").matches);
 const titleId=useId(),descriptionId=useId();
 const triggerRef=useRef<HTMLButtonElement>(null);
 const cardRef=useRef<HTMLElement|null>(null);
 function changeOpen(next:boolean){
  if(next)cardRef.current=triggerRef.current?.closest("article")??null;
  onOpenChange(next);
 }
 function restoreFocus(event:Event){
  event.preventDefault();
  if(document.activeElement?.closest('[role="dialog"]'))return;
  const target=triggerRef.current;
  if(target?.isConnected&&!target.disabled){
   target.focus();
   if(document.activeElement===target)return;
  }
  const heading=cardRef.current?.isConnected?cardRef.current.querySelector<HTMLElement>("h2"):null;
  if(heading){heading.tabIndex=-1;heading.focus();return;}
  document.getElementById("terminal-content")?.focus();
 }
 useEffect(()=>{
  const media=window.matchMedia("(max-width: 640px)");
  const change=(event:MediaQueryListEvent)=>{onOpenChange(false);setMobile(event.matches);};
  media.addEventListener("change",change);
  return ()=>media.removeEventListener("change",change);
 },[onOpenChange]);
 const escape=(event:KeyboardEvent<HTMLDivElement>)=>{
  // Preserve Radix capture behavior; handle a missed Escape only from the
  // focused overlay, never from the background.
  if(event.key==="Escape"&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();onOpenChange(false);}
 };
 function revealFocusedField(event:FocusEvent<HTMLDivElement>){
  // Radix focus wrapping can use preventScroll. Keep every field/action visible
  // inside the bounded overlay, including Shift+Tab to the final button.
  event.target.scrollIntoView({block:"nearest",inline:"nearest"});
 }
 const closeButton=<button type="button" className="broker-overlay-close" aria-label="Close"><X size={18} aria-hidden/></button>;
 const button=<button ref={triggerRef} type="button" className={triggerClassName??"broker-overlay-trigger"} aria-label={triggerAriaLabel} disabled={disabled}>{trigger}</button>;
 return mobile?<Dialog.Root open={open} onOpenChange={changeOpen}>
  <Dialog.Trigger asChild>{button}</Dialog.Trigger>
  <Dialog.Portal>
   <Dialog.Overlay className="broker-overlay-backdrop"/>
   <Dialog.Content className="atlas broker-overlay broker-overlay-mobile" onKeyDown={escape} onCloseAutoFocus={restoreFocus}>
    <header><Dialog.Title>{title}</Dialog.Title><Dialog.Close asChild>{closeButton}</Dialog.Close></header>
    <div className="broker-overlay-body" onFocusCapture={revealFocusedField}>
     <Dialog.Description>{description}</Dialog.Description>
     {children}
    </div>
   </Dialog.Content>
  </Dialog.Portal>
 </Dialog.Root>:<Popover.Root modal open={open} onOpenChange={changeOpen}>
  <Popover.Trigger asChild>{button}</Popover.Trigger>
  <Popover.Portal>
   <Popover.Content className="atlas broker-overlay broker-overlay-desktop" side="bottom" align="start" sideOffset={8}
    collisionPadding={12} aria-labelledby={titleId} aria-describedby={descriptionId} onKeyDown={escape} onCloseAutoFocus={restoreFocus}>
    <header><h2 id={titleId}>{title}</h2><Popover.Close asChild>{closeButton}</Popover.Close></header>
    <div className="broker-overlay-body" onFocusCapture={revealFocusedField}>
     <p id={descriptionId}>{description}</p>
     {children}
    </div>
   </Popover.Content>
  </Popover.Portal>
 </Popover.Root>;
}
