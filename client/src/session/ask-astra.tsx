import {useEffect,useRef,useState} from "react";
import {useLocation} from "wouter";
import {ArrowRight,ArrowUp,ShieldCheck,Sparkles,RotateCcw} from "lucide-react";
import {Sheet,SheetTrigger,SheetContent,SheetTitle,SheetDescription} from "@/components/ui/sheet";
import {WorkspaceAuthError,type Workspace} from "./workspace";
import {evidenceRemaining,type AstraEvidenceClock} from "./astra-evidence-clock";
import type {Choice} from "./workspace-selection";
import type {components} from "../api/futures.generated";
import "./ask-astra.css";

type Props={choice:Choice;workspace:Workspace};
type Question=components["schemas"]["AstraQuestion"];
type Answer=components["schemas"]["AstraAnswer"];
type Turn={question:string;answer:Answer;clock?:AstraEvidenceClock};
function withoutExpiredEvidence(t:Turn):Turn{
    if(t.clock&&evidenceRemaining(t.clock)<=0)return {question:t.question,answer:{...t.answer,
        validUntil:undefined,rows:[],summary:"The research window expired. Ask again for current candles."}};
    return t;
}
const links={
    automation:["/Automation-page","Open Automation Studio"],risk:["/risk","Review risk"],
    portfolio:["/portfolio","View portfolio"],integrations:["/integrations","Open Integrations"]
} as const;
const portfolio="How is my portfolio performing?",bots="Which bots are running?",attention="Which bots need attention?",
    risk="Show my open positions",connect="How do I connect a broker?",margin="How much margin is blocked?";
function prompts(path:string,mode:Question["mode"],symbol?:string){
    if(mode==="guide")return [connect];
    const study="Analyse "+(symbol??"BTCUSD")+" on 5m, 1h and 1d";
    const more=mode==="testnet"?[study,margin,"Why is Archive disabled?","Why did my order fail?"]:[];
    const first=mode==="testnet"&&symbol?study:path==="/risk"?risk:path==="/integrations"?connect:path==="/Automation-page"?attention:portfolio;
    return Array.from(new Set([first,portfolio,bots,risk,attention,...more,connect]));
}
export function AskAstra(props:Props){
    const [open,setOpen]=useState(false);
    return <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild><button className="ask-trigger" aria-label="Ask Astra" title="Ask Astra">
            <Sparkles size={16}/><span>Ask Astra</span></button></SheetTrigger>
        <SheetContent className="ask-sheet">
            {open&&<Conversation {...props} close={()=>setOpen(false)}/>}
        </SheetContent>
    </Sheet>;
}
function Observation({answer}:{answer:Answer}){
    const time=answer.observedAt;
    const [aged,setAged]=useState(false);
    useEffect(()=>{
        if(!time)return;
        const wait=Date.parse(time)+15000-Date.now();
        if(wait<=0||wait>15000){setAged(true);return;}
        const timer=setTimeout(()=>setAged(true),wait);
        return ()=>clearTimeout(timer);
    },[time]);
    return <small>{answer.source==="guide"?"Workspace guide":answer.source==="paper"?"Synthetic PAPER · Committed simulation":"Delta India TESTNET"}
        {time&&<> · {aged?"Earlier snapshot":"Verified at"} <time dateTime={time}>{new Date(time).toLocaleTimeString()}</time></>}
        {answer.routing==="gemini"&&" · Gemini topic match"}
        {answer.routing==="unavailable"&&" · AI matching unavailable. Try a suggested question."}</small>;
}
function Conversation({choice,workspace,close}:Props&{close:()=>void}){
    const [path,navigate]=useLocation();
    const [draft,setDraft]=useState(""),[pending,setPending]=useState(""),[error,setError]=useState("");
    const [turns,setTurns]=useState<Turn[]>([]),[useAI,setUseAI]=useState(false);
    const flight=useRef<AbortController>(),log=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null);
    const permissions=workspace.snapshot().session?.permissions??[];
    const authorized=["bot.manage","audit.read","account.read"].every(p=>permissions.includes(p));
    const mode:Question["mode"]=!authorized?"guide":choice.mode==="testnet"?"testnet":
        choice.mode==="paper"&&choice.provider&&choice.accountId?"paper":"guide";
    const selected=mode==="testnet"&&["/markets","/analysis"].includes(path)?new URLSearchParams(location.search).get("symbol"):null;
    const symbol=selected&&/^[A-Z0-9_.-]{1,64}$/.test(selected)?selected:undefined;
    const suggestions=prompts(path,mode,symbol);
    // No polling: expire locally, including when a suspended tab resumes.
    useEffect(()=>{
        const waits=turns.flatMap(t=>t.clock?[evidenceRemaining(t.clock)]:[]);
        if(!waits.length)return;
        const expire=()=>setTurns(list=>list.map(withoutExpiredEvidence));
        const timer=setTimeout(expire,Math.max(0,Math.min(...waits)+1));
        document.addEventListener("visibilitychange",expire);
        window.addEventListener("focus",expire);
        return ()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",expire);window.removeEventListener("focus",expire);};
    },[turns]);
    useEffect(()=>()=>flight.current?.abort(),[]);
    useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[turns,error,pending]);
    function clear(){
        flight.current?.abort();flight.current=undefined;
        setTurns([]);setDraft("");setPending("");setError("");input.current?.focus();
    }
    async function ask(text:string){
        const question=text.trim();
        if(!question||flight.current)return;
        if(/\b(password|otp|secret|token|api[ _-]?key|bearer|private key|passphrase)\b|[a-z0-9_-]{32,}/i.test(question)){
            setError("Keep credentials out of chat. Use the secure form in Integrations.");setDraft("");return;
        }
        const controller=flight.current=new AbortController();
        setPending(question);setDraft("");setError("");
        try{
            const previous=turns.at(-1)?.answer;
            const follow=/^(and |what about |how about |same for |again\b|why\b|show (?:me )?more|\d+[mhd]\b)/i.test(question);
            const subject=follow&&previous?.subject?previous.subject:/\b(portfolio|all bots|my bots|which bots|my open positions)\b/i.test(question)?undefined:symbol;
            const {answer,clock}=await workspace.askAstra({question,mode,useAI,symbol:subject,previous:previous?.topic,
                ...(mode==="testnet"?{research:true,frames:follow?previous?.frames:undefined}:{}),
                ...(mode==="paper"?{provider:choice.provider,accountId:choice.accountId}:{})},controller.signal);
            if(!controller.signal.aborted)setTurns(values=>[...values.slice(-9),withoutExpiredEvidence({question,answer,clock})]);
        }catch(e){
            if(controller.signal.aborted)return;
            const status=e instanceof WorkspaceAuthError?e.status:0;
            if(status===401||status===403)setTurns([]);
            setError(status===403?"Workspace access changed or this research is restricted. Check your permissions and licensed timeframes.":
                status===429?"Astra is busy or the request limit was reached. Wait a minute and try again.":
                status===422?"Check the question and selected account.":"Astra couldn’t verify an answer. Try again or open the workspace directly.");
        }finally{
            if(!controller.signal.aborted){flight.current=undefined;setPending("");input.current?.focus();}
        }
    }
    return <>
        <header><SheetTitle><Sparkles size={19}/> Ask Astra</SheetTitle>
            <SheetDescription>{choice.label}{symbol?" · "+symbol:""} · Read only</SheetDescription>
            <button type="button" className="ask-reset" aria-label="Clear conversation" title="Clear conversation" onClick={clear}><RotateCcw size={16}/></button>
        </header>
        <div className="ask-log" role="log" aria-label="Conversation" ref={log} aria-live="polite">
            {!turns.length&&!pending&&<section className="ask-intro">
                <h3>{mode==="guide"?"Connect your workspace":"What would you like to check?"}</h3>
                <p>{mode==="guide"?"I can guide you through broker setup. Account answers require an authorized PAPER or Delta TESTNET workspace.":
                    "I can explain your bot activity, positions and performance using saved workspace evidence."}</p>
                {suggestions.map(q=><button key={q} onClick={()=>void ask(q)}>{q}<ArrowRight size={15}/></button>)}
            </section>}
            {turns.map(withoutExpiredEvidence).map(({question,answer:a},i)=><article key={i+"-"+question}>
                <p className="ask-question">{question}</p>
                <Observation answer={a}/>
                {a.topic==="technical"&&a.subject&&<strong>{a.subject} · Technical research</strong>}
                <p>{a.summary}</p>
                {!!a.rows.length&&<dl>{a.rows.map((r,k)=><div key={k}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl>}
                {a.topic==="technical"&&a.subject&&<button className="ask-link" onClick={()=>{close();navigate("/markets?symbol="+encodeURIComponent(a.subject!));}}>Review in Markets<ArrowRight size={14}/></button>}
                {a.destination!=="none"&&<button className="ask-link" onClick={()=>{close();if(a.destination!=="none")navigate(links[a.destination][0]);}}>
                    {links[a.destination][1]}<ArrowRight size={14}/></button>}
            </article>)}
            {pending&&<><p className="ask-question">{pending}</p><p role="status">Checking workspace evidence…</p></>}
            {error&&<p role="alert">{error}</p>}
        </div>
        <footer>
            {turns.length>0&&<div className="ask-follow">{suggestions.filter(q=>q!==turns.at(-1)?.question).slice(0,2).map(q=>
                <button key={q} disabled={!!pending} onClick={()=>void ask(q)}>{q}</button>)}</div>}
            <form onSubmit={e=>{e.preventDefault();void ask(draft);}}>
                <input ref={input} name="question" autoComplete="off" aria-label="Ask a question" maxLength={400}
                    value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Ask about your workspace…" />
                <button type="submit" aria-label="Send question" disabled={!!pending||!draft.trim()}><ArrowUp size={19}/></button>
            </form>
            {mode!=="guide"&&<details><summary>Optional AI topic matching</summary>
                <label><input type="checkbox" checked={useAI} onChange={e=>setUseAI(e.target.checked)}/> Allow Gemini for unclear questions</label>
                <p>If enabled by your workspace, only predefined topic words are shared. This uses the workspace AI budget.</p>
            </details>}
            <small><ShieldCheck size={14}/> Cleared on close. Never paste keys or passwords.</small>
        </footer>
    </>;
}
