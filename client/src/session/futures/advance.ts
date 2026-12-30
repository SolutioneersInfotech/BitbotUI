type Status={id:string;mode:"PAPER"|"BACKTEST";cursor:number;total:number;state:string};

export async function advanceWindow<T extends Status>(initial:T, options:{
    limit:number;all:boolean;signal:AbortSignal;step:(from:number,count:number)=>Promise<T>;update:(next:T)=>void;
}) {
    const active=(s:T)=>s.cursor<s.total&&!(["complete","canceled","canceling"].includes(s.state));
    if(!Number.isSafeInteger(options.limit)||options.limit<1||options.limit>16)throw Error("Invalid advancement window");
    let state=initial;
    for(let request=0;request<(options.all?Math.min(state.total,256):1)&&active(state);request++){
        options.signal.throwIfAborted();
        const limit=Math.min(options.limit,state.total-state.cursor);
        const next=await options.step(state.cursor,limit);
        options.signal.throwIfAborted();
        if(next.id!==state.id||next.mode!==state.mode||next.cursor<state.cursor||next.cursor>state.cursor+limit||
            next.total!==state.total) throw Error("Unexpected advancement cursor");
        options.update(next);
        if(next.cursor===state.cursor) break;
        state=next;
    }
}
