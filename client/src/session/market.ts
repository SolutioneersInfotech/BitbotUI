import type {QuoteClass} from "./screener.ts";
export type Quote={classification?:QuoteClass;transport?:"websocket"|"rest";symbol:string;price:string;volume:string|null;change:string|null;at:number};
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
