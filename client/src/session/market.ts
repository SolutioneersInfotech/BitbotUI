export type Quote={symbol:string;price:string;volume:string|null;change:string|null;at:number};
export type Bar={time:number;open:string;high:string;low:string;close:string;volume:string|null};
const number=(v:unknown)=>typeof v==="string"&&/^-?\d+(\.\d+)?$/.test(v)&&Number.isFinite(Number(v));
const valid=(v:unknown)=>v!==null&&typeof v==="object"&&Reflect.get(v,"source")==="DELTA_INDIA_TESTNET";
export function quotes(v:unknown):v is {quotes:Quote[]}{
 const data=(v as {quotes?:Quote[]})?.quotes;
 return valid(v)&&Array.isArray(data)&&data.every(q=>q&&typeof q.symbol==="string"&&number(q.price)&&Number.isSafeInteger(q.at)&&(q.volume===null||number(q.volume))&&(q.change===null||number(q.change)));
}
export function candles(symbol:string,frame:string){
 return (v:unknown):v is {bars:Bar[]}=>{
 const data=v as {symbol:string;frame:string;bars:Bar[]};
 return valid(v)&&data.symbol===symbol&&data.frame===frame&&Array.isArray(data.bars)&&data.bars.every((b,i)=>b&&Number.isSafeInteger(b.time)&&b.time>(data.bars[i-1]?.time??0)&&[b.open,b.high,b.low,b.close].every(number)&&(b.volume===null||number(b.volume)));
 };
}

export function quoteDelayed(at:number,now:number){
 return !Number.isSafeInteger(at)||at<=0||at>now||now-at>=60_000;
}
export function signedChange(change:string|null){
 if(change===null)return "—";
 return (change.startsWith("-")||/^0(?:\.0+)?$/.test(change)?"":"+")+change+"%";
}
