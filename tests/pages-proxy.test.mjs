import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {onRequest} from '../functions/api/v1/[[path]].ts';
const root='https://tradeastra.solutioneers.in';
const env={INGRESS_KEY:crypto.randomUUID()};
test('Pages proxy denies preview, HTTP, wrong path and missing secret before transport',async t=>{
 const transport=t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected')});
 for(const url of ['http://tradeastra.solutioneers.in/api/v1/session','https://preview.pages.dev/api/v1/session',root+'/assets/test.js'])
  assert.equal((await onRequest({request:new Request(url),env})).status,403);
 assert.equal((await onRequest({request:new Request(root+'/api/v1/session'),env:{}})).status,503);
 assert.equal(transport.mock.callCount(),0);
});
test('preserves mutation, query, credentials and redirects without following destinations',async t=>{
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url.href,'https://api-tradeastra.solutioneers.in/api/v1/auth/callback?code=synthetic&state=opaque');
  assert.equal(options.method,'POST');assert.equal(options.redirect,'manual');
  assert.equal(options.headers.get('x-tradeastra-ingress'),env.INGRESS_KEY);
  for(const [key,value] of [['cookie','session=fixture'],['x-csrf-token','fixture'],['idempotency-key','fixture'],['origin',root]])assert.equal(options.headers.get(key),value);
  assert.equal(options.headers.has('x-forwarded-host'),false);
  assert.equal(await new Response(options.body).text(),'payload');
  const headers=new Headers({Location:'https://auth.solutioneers.in/authorize','Cache-Control':'public,max-age=3600'});
  headers.append('Set-Cookie','one=fixture; Secure; HttpOnly');headers.append('Set-Cookie','two=fixture; Secure; HttpOnly');
  return new Response(null,{status:302,headers});
 });
 const response=await onRequest({env,request:new Request(root+'/api/v1/auth/callback?code=synthetic&state=opaque',{method:'POST',body:'payload',headers:{Cookie:'session=fixture','X-CSRF-Token':'fixture','Idempotency-Key':'fixture',Origin:root,'X-TradeAstra-Ingress':'spoof','X-Forwarded-Host':'evil'}})});
 assert.equal(response.status,302);assert.equal(response.headers.get('Location'),'https://auth.solutioneers.in/authorize');
 assert.equal(response.headers.getSetCookie().length,2);assert.equal(response.headers.get('Cache-Control'),'no-store');
});
test('stream responses are passed through without buffering and errors are sanitized',async t=>{
 const stream=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('data: fixture\n\n'));c.close()}});
 const mock=t.mock.method(globalThis,'fetch',async()=>new Response(stream,{headers:{'Content-Type':'text/event-stream'}}));
 const response=await onRequest({env,request:new Request(root+'/api/v1/events')});
 assert.equal(response.headers.get('Content-Type'),'text/event-stream');assert.equal(await response.text(),'data: fixture\n\n');
 mock.mock.mockImplementation(async()=>{throw Error(env.INGRESS_KEY)});
 const failed=await onRequest({env,request:new Request(root+'/api/v1/session')});
 assert.equal(failed.status,502);assert.equal(await failed.text(),'');
});
test('Functions invocation is scoped to API and exact RiskStream paths',()=>{
 assert.deepEqual(JSON.parse(readFileSync('client/public/_routes.json')),{version:1,include:['/api/v1/*','/ws/v1'],exclude:[]});
});

test('upgrade preserves the socket while removing echoed ingress metadata',async t=>{
 const socket={fixture:true};
 t.mock.method(globalThis,'fetch',async()=>({status:101,headers:new Headers({'X-TradeAstra-Ingress':env.INGRESS_KEY}),webSocket:socket}));
 // Native Node forbids 101 constructors. Model the Workers-specific Response extension.
 const Native=globalThis.Response;
 t.mock.method(globalThis,'Response',function(body,init){
  if(init?.status===101)return {status:101,headers:new Headers(init.headers),webSocket:init.webSocket};
  return new Native(body,init);
 });
 const response=await onRequest({env,request:new Request(root+'/api/v1/stream',{headers:{Upgrade:'websocket'}})});
 assert.equal(response.status,101);
 assert.equal(response.webSocket,socket);
 assert.equal(response.headers.has('X-TradeAstra-Ingress'),false);
 assert.equal(response.headers.get('Cache-Control'),'no-store');
});
