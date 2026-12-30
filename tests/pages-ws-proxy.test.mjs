import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequest} from '../functions/ws/v1.ts';

const frontend='https://tradeastra.solutioneers.in';
const upstream='https://api-tradeastra.solutioneers.in/ws/v1';
const env={INGRESS_KEY:crypto.randomUUID()};
const handshake=(url=frontend+'/ws/v1',overrides={})=>new Request(url,{headers:{
 Origin:frontend,Upgrade:'websocket',Connection:'Upgrade','Sec-WebSocket-Protocol':'tradeastra.v1',
 Cookie:'__Host-ta_session=synthetic-cookie; other=fixture','Sec-WebSocket-Key':'synthetic-key',...overrides}});

test('only the production exact path and RiskStream handshake can reach transport',async t=>{
 const transport=t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected transport')});
 for(const request of [
  handshake('http://tradeastra.solutioneers.in/ws/v1'),
  handshake('https://preview.pages.dev/ws/v1'),
  handshake(frontend+'/ws/v1/'),handshake(frontend+'/ws/v1?ticket=synthetic'),
  handshake(frontend+'/ws/v1/other'),handshake(frontend+'/api/v1/session'),
  handshake(frontend+'/ws/v1',{Origin:'https://evil.invalid'}),
  handshake(frontend+'/ws/v1',{'Sec-WebSocket-Protocol':'other'}),
  handshake(frontend+'/ws/v1',{Upgrade:'h2c'}),
  handshake(frontend+'/ws/v1',{Cookie:'other=fixture'}),
  new Request(frontend+'/ws/v1',{method:'POST',headers:{Origin:frontend,Upgrade:'websocket','Sec-WebSocket-Protocol':'tradeastra.v1',Cookie:'__Host-ta_session=synthetic-cookie'}})
 ])assert.equal((await onRequest({request,env})).status,403);
 assert.equal((await onRequest({request:handshake(),env:{}})).status,503);
 assert.equal((await onRequest({request:handshake(),env:{INGRESS_KEY:'bad\nvalue'}})).status,503);
 assert.equal(transport.mock.callCount(),0);
});

test('upgrade forwards only to fixed backend, overwrites ingress, and preserves session handshake',async t=>{
 const socket={fixture:true};
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,upstream);
  assert.equal(options.method,'GET');assert.equal(options.redirect,'manual');
  assert.equal(options.headers.get('X-TradeAstra-Ingress'),env.INGRESS_KEY);
  assert.equal(options.headers.get('Origin'),frontend);
  assert.equal(options.headers.get('Cookie'),'__Host-ta_session=synthetic-cookie; other=fixture');
  assert.equal(options.headers.get('Sec-WebSocket-Protocol'),'tradeastra.v1');
  assert.equal(options.headers.get('Sec-WebSocket-Key'),'synthetic-key');
  assert.equal(options.headers.get('Upgrade'),'websocket');
  assert.equal(options.headers.get('Cache-Control'),'no-store');
  assert.equal(options.headers.has('X-Forwarded-Host'),false);
  assert.equal(options.headers.has('Host'),false);
  assert.equal(options.cf.cacheEverything,false);
  return {status:101,headers:new Headers({'Sec-WebSocket-Protocol':'tradeastra.v1',
   'X-TradeAstra-Ingress':env.INGRESS_KEY,'CDN-Cache-Control':'public,max-age=120'}),webSocket:socket};
 });
 const Native=globalThis.Response;
 t.mock.method(globalThis,'Response',function(body,init){
  if(init?.status===101)return {status:101,headers:new Headers(init.headers),webSocket:init.webSocket};
  return new Native(body,init);
 });
 const response=await onRequest({request:handshake(frontend+'/ws/v1',{
  'X-TradeAstra-Ingress':'spoof','X-Forwarded-Host':'evil.invalid'}),env});
 assert.equal(response.status,101);assert.equal(response.webSocket,socket);
 assert.equal(response.headers.get('Sec-WebSocket-Protocol'),'tradeastra.v1');
 assert.equal(response.headers.get('Cache-Control'),'no-store');
 assert.equal(response.headers.has('X-TradeAstra-Ingress'),false);
 assert.equal(response.headers.has('CDN-Cache-Control'),false);
});

test('backend authorization denial, redirect and malformed upgrade fail closed',async t=>{
 const transport=t.mock.method(globalThis,'fetch',async()=>new Response('private',{status:403}));
 let response=await onRequest({request:handshake(),env});
 assert.equal(response.status,403);assert.equal(await response.text(),'');
 transport.mock.mockImplementation(async()=>new Response(null,{status:302,headers:{Location:'https://evil.invalid'}}));
 response=await onRequest({request:handshake(),env});
 assert.equal(response.status,502);assert.equal(response.headers.has('Location'),false);
 transport.mock.mockImplementation(async()=>({status:101,headers:new Headers({'Sec-WebSocket-Protocol':'tradeastra.v1'})}));
 assert.equal((await onRequest({request:handshake(),env})).status,502);
 transport.mock.mockImplementation(async()=>({status:101,headers:new Headers(),webSocket:{}}));
 assert.equal((await onRequest({request:handshake(),env})).status,502);
 transport.mock.mockImplementation(async()=>{throw Error(env.INGRESS_KEY)});
 response=await onRequest({request:handshake(),env});
 assert.equal(response.status,502);assert.equal(await response.text(),'');
});
