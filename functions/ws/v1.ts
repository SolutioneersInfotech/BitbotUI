type Context = {request:Request;env:{INGRESS_KEY?:string}};
const frontend="https://tradeastra.solutioneers.in";
const backend="https://api-tradeastra.solutioneers.in";
const denied=(status:number)=>new Response(null,{status,headers:{"Cache-Control":"no-store"}});

// RiskStream's only WebSocket endpoint. Session, one-use ticket and scoped
// subscription authorization remain enforced by Predator after the upgrade.
export async function onRequest({request,env}:Context):Promise<Response>{
 const incoming=new URL(request.url);
 if(incoming.origin!==frontend||incoming.pathname!=="/ws/v1"||incoming.search||
    request.method!=="GET"||request.headers.get("Origin")!==frontend||
    request.headers.get("Upgrade")?.toLowerCase()!=="websocket"||
    request.headers.get("Sec-WebSocket-Protocol")!=="tradeastra.v1"||
    !request.headers.get("Cookie")?.split(";").some(part=>/^__Host-ta_session=.+$/.test(part.trim())))return denied(403);
 if(typeof env.INGRESS_KEY!=="string"||!env.INGRESS_KEY.trim()||/[\r\n]/.test(env.INGRESS_KEY))return denied(503);

 const headers=new Headers(request.headers);
 headers.set("X-TradeAstra-Ingress",env.INGRESS_KEY);
 for(const name of ["Host","Forwarded","X-Forwarded-Host","X-Forwarded-For","X-Forwarded-Proto","Content-Length"])
  headers.delete(name);
 headers.set("Cache-Control","no-store");
 try{
  const response=await fetch(backend+"/ws/v1",{method:"GET",headers,redirect:"manual",signal:request.signal,
   cf:{cacheEverything:false,cacheTtl:0}} as RequestInit);
  if(response.status!==101)return denied(response.status>=400&&response.status<=599?response.status:502);
  const socket=(response as Response & {webSocket?:unknown}).webSocket;
  if(!socket||response.headers.get("Sec-WebSocket-Protocol")!=="tradeastra.v1")return denied(502);
  const outgoing=new Headers(response.headers);
  outgoing.delete("X-TradeAstra-Ingress");
  outgoing.delete("CDN-Cache-Control");outgoing.delete("Cloudflare-CDN-Cache-Control");
  outgoing.set("Cache-Control","no-store");
  return new Response(null,{status:101,headers:outgoing,webSocket:socket} as ResponseInit);
 }catch{return denied(502);}
}
