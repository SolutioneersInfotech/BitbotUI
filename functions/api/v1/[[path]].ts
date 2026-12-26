type Context = {request:Request;env:{INGRESS_KEY?:string}};
const frontend="https://tradeastra.solutioneers.in";
const backend="https://api-tradeastra.solutioneers.in";
const denied=(status:number)=>new Response(null,{status,headers:{"Cache-Control":"no-store"}});

export async function onRequest({request,env}:Context):Promise<Response>{
 const incoming=new URL(request.url);
 if(incoming.origin!==frontend||!incoming.pathname.startsWith("/api/v1/"))return denied(403);
 if(typeof env.INGRESS_KEY!=="string"||!env.INGRESS_KEY.trim()||/[\r\n]/.test(env.INGRESS_KEY))return denied(503);
 const target=new URL(backend);
 target.pathname=incoming.pathname;
 target.search=incoming.search;
 const headers=new Headers(request.headers);
 headers.set("X-TradeAstra-Ingress",env.INGRESS_KEY);
 // Transport metadata must not be supplied by a browser or stale upstream hop.
 for(const name of ["Host","Forwarded","X-Forwarded-Host","X-Forwarded-For","X-Forwarded-Proto","Content-Length"])
  headers.delete(name);
 headers.set("Cache-Control","no-store");
 try{
  const response=await fetch(target,{method:request.method,headers,
   body:request.method==="GET"||request.method==="HEAD"?undefined:request.body,
   redirect:"manual",signal:request.signal,cf:{cacheEverything:false,cacheTtl:0}} as RequestInit);
  // Workers' upgrade response carries a WebSocket which must not be reconstructed.
  if(response.status===101){
   const upgradeHeaders=new Headers(response.headers);
   upgradeHeaders.delete("X-TradeAstra-Ingress");
   upgradeHeaders.set("Cache-Control","no-store");
   return new Response(null,{status:101,headers:upgradeHeaders,
    webSocket:(response as Response & {webSocket:unknown}).webSocket} as ResponseInit);
  }
  const outgoing=new Headers(response.headers);
  outgoing.set("Cache-Control","no-store");
  outgoing.delete("CDN-Cache-Control");outgoing.delete("Cloudflare-CDN-Cache-Control");
  outgoing.delete("X-TradeAstra-Ingress");
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers:outgoing});
 }catch{return denied(502);}
}
