import {useState} from "react";
import {DataState} from "@/components/terminal/states";
import {formatDecimal} from "@/components/terminal/financial";
import {DemoRequestError,type Mode} from "../workspace";
import {Button,FuturesData,Table,cutLabel,money,useFuturesQuery} from "./shared";

export function Records({id,mode,kind}:{id:string;mode:Mode;kind:"fills"|"audit"}) {
    const [history,setHistory]=useState<(string|undefined)[]>([undefined]);
    const cursor=history.at(-1);
    const fills=useFuturesQuery(mode,"fills:"+id+":"+cursor,api=>api.fills(mode,id,{cursor,limit:2}),kind==="fills");
    const audit=useFuturesQuery(mode,"audit:"+id+":"+cursor,api=>api.audit(mode,id,{cursor,limit:10}),kind==="audit");
    const query=kind==="fills"?fills:audit;
    const pager=(next:string|null)=><div className="futures-pagination">
        <span>Page {history.length}</span>
        <Button disabled={history.length<2} onClick={()=>setHistory(p=>p.slice(0,-1))}>Previous page</Button>
        <Button disabled={!next} onClick={()=>next&&setHistory(p=>[...p,next])}>Next page</Button>
    </div>;
    return <section className="futures-panel" aria-label={kind==="fills"?"Confirmed fills":"Audit events"}>
        <div className="futures-section-title"><h2>{kind==="fills"?"Confirmed fills":"Audit events"}</h2>
            <span>{kind==="fills"?"Simulated executions":"Scoped event log"}</span></div>
        {query.error instanceof DemoRequestError&&query.error.status===410?
            <DataState state="stale" retry={()=>setHistory([undefined])}>The page cursor expired. Reload from the first page.</DataState>
        :kind==="fills"?<FuturesData readOnly query={fills}>{page=>page.items.length?<><Table label="Confirmed execution history"
            labels={["Side","Contract","Lots","Price","Fee","Synthetic cut"]}>
            {page.items.map(f=><tr key={f.id}><td><span className={f.side==="buy"?"futures-buy":"futures-sell"}>{f.side}</span></td>
                <td>{f.contractId}</td><td>{f.lots}</td><td>{formatDecimal(f.price)}</td><td>{money(f.feeUSD)}</td><td>{cutLabel(f.cut)}</td></tr>)}
            </Table>{pager(page.nextCursor)}</>:<DataState state="empty">No confirmed fills yet.</DataState>}</FuturesData>
        :<FuturesData readOnly query={audit}>{page=>page.items.length?<><Table label="Audit history" labels={["Sequence","Event","Recorded UTC"]}>
            {page.items.map(e=><tr key={e.id}><td>{e.sequence}</td><td>{e.type}</td><td>{e.recordedAt}</td></tr>)}
        </Table>{pager(page.nextCursor)}</>:<DataState state="empty">No audit events yet.</DataState>}</FuturesData>}
    </section>;
}
