import type {QuoteClass} from "./screener.ts";
export type Quote={iconUrl?:string;classification?:QuoteClass;transport?:"websocket"|"rest";symbol:string;price:string;volume:string|null;change:string|null;at:number};
export type Bar={time:number;open:string;high:string;low:string;close:string;volume:string|null};
const number=(v:unknown)=>typeof v==="string"&&/^-?\d+(\.\d+)?$/.test(v)&&Number.isFinite(Number(v));
const valid=(v:unknown)=>v!==null&&typeof v==="object"&&Reflect.get(v,"source")==="DELTA_INDIA_TESTNET";
export function quotes(v:unknown):v is {quotes:Quote[]}{
 const data=(v as {quotes?:Quote[]})?.quotes;
 return valid(v)&&Array.isArray(data)&&data.every(q=>q&&typeof q.symbol==="string"&&number(q.price)&&Number.isSafeInteger(q.at)&&q.at>0&&q.at<8640000000000000&&(q.volume===null||(number(q.volume)&&+q.volume>=0))&&(q.change===null||number(q.change)));
}
export function candles(symbol:string,frame:string){
 return (v:unknown):v is {bars:Bar[]}=>{
 const data=v as {symbol:string;frame:string;bars:Bar[]};
 return valid(v)&&data.symbol===symbol&&data.frame===frame&&validBars(data.bars);
 };
}
export function validBars(bars:Bar[]){
 return Array.isArray(bars)&&bars.every((b,i)=>b&&Number.isSafeInteger(b.time)&&b.time<8640000000000&&b.time>(bars[i-1]?.time??0)&&[b.open,b.high,b.low,b.close].every(number)&&
   +b.high>=Math.max(+b.open,+b.close)&&+b.low<=Math.min(+b.open,+b.close)&&(b.volume===null||(number(b.volume)&&+b.volume>=0)));
}

const quoteTTL=15_000;
export function scheduleQuoteExpiry(rows:Quote[],now:number,refresh:(time:number)=>void){
 const next=Math.min(...rows.map(x=>x.at+quoteTTL).filter(t=>t>now));
 if(!Number.isFinite(next))return;
 const timer=setTimeout(()=>refresh(Date.now()),Math.max(0,Math.min(quoteTTL,next-Date.now())));
 return ()=>clearTimeout(timer);
}
export function quoteDelayed(at:number,now:number){
 return !Number.isSafeInteger(at)||at<=0||at>now||now-at>=quoteTTL;
}
export function signedChange(change:string|null){
 if(change===null)return "—";
 return (change.startsWith("-")||/^0(?:\.0+)?$/.test(change)?"":"+")+change+"%";
}

// Keep only a bounded window. The newest fetch owns overlapping timestamps.
export const chartLimit=3200;
export function mergeBars(older:Bar[],head:Bar[]){
 if(!older.length)return head;
 if(!head.length)return older;
 const prefix=older.filter(b=>b.time<head[0].time);
 const merged=prefix.concat(head).slice(-chartLimit);
 return merged.length===older.length&&merged.every((b,i)=>b===older[i])?older:merged;
}

export function validPage(page:Bar[],before:number,step:number){
 return page.length<=160&&page.every(b=>b.time>=before-160*step&&b.time<before&&b.time%step===0);
}

// Logical coordinates retain fractional spacing and empty margins outside loaded data.
export function anchoredRange(previous:Bar[],next:Bar[],range:{from:number;to:number}){
 const anchor=Math.max(0,Math.min(previous.length-1,Math.round((range.from+range.to)/2)));
 const index=next.findIndex(b=>b.time===previous[anchor]?.time);
 if(index<0)return;
 const shift=index-anchor;
 return {from:range.from+shift,to:range.to+shift};
}

export function nearHistoryEdge(from:number,to:number,count:number){
 return count>0&&count<chartLimit&&from<16&&(from< -1||to<count-2);
}
