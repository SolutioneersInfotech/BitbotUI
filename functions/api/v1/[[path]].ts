type Context = {request:Request;env:{INGRESS_KEY?:string}};
const frontend="https://tradeastra.solutioneers.in";
const backend="https://api-tradeastra.solutioneers.in";
const noStore={"Cache-Control":"no-store","CDN-Cache-Control":"no-store","Cloudflare-CDN-Cache-Control":"no-store"};
const denied=(status:number)=>new Response(null,{status,headers:noStore});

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
 // Separate logins can share the same revision ETag. Never revalidate private
 // reads against an earlier session. Preserve write preconditions.
 if(request.method==="GET"||request.method==="HEAD"){
  headers.delete("If-None-Match");
  headers.delete("If-Modified-Since");
 }
 headers.set("Cache-Control","no-cache, no-store");
 try{
  const response=await fetch(target,{method:request.method,headers,
   body:request.method==="GET"||request.method==="HEAD"?undefined:request.body,
   // A zero edge TTL permits revalidation. Negative status TTLs prevent storage.
   redirect:"manual",signal:request.signal,cache:"no-store",
   cf:{cacheEverything:false,cacheTtlByStatus:{"100-599":-1}}} as RequestInit);
  if(response.status===304)return denied(502);
  // Workers' upgrade response carries a WebSocket which must not be reconstructed.
  if(response.status===101){
   const upgradeHeaders=new Headers(response.headers);
   upgradeHeaders.delete("X-TradeAstra-Ingress");
   upgradeHeaders.set("Cache-Control","no-store");
   return new Response(null,{status:101,headers:upgradeHeaders,
    webSocket:(response as Response & {webSocket:unknown}).webSocket} as ResponseInit);
  }
  const outgoing=new Headers(response.headers);
  for(const [name,value] of Object.entries(noStore))outgoing.set(name,value);
  for(const name of ["ETag","Last-Modified","Expires","Age"])outgoing.delete(name);
  outgoing.delete("X-TradeAstra-Ingress");
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers:outgoing});
 }catch{return denied(502);}
}
