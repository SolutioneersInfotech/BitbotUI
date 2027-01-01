import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createServer} from "vite";
import {resolve} from "node:path";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {marketNewsScope,marketNewsPreferenceKey} from "../client/src/session/market-news-navigation.ts";
import {Workspace} from "../client/src/session/workspace.ts";
import {formatLeverage} from "../client/src/components/terminal/financial.ts";
import {MarketIntelligence} from "../client/src/api/futures-validated.generated.js";

const query={provider:"delta-india",environment:"india-testnet",symbol:"BTCUSD",frame:"5m"};
const now=Date.now();
const article={source:"Publisher",publishedAt:new Date(now).toISOString(),summary:"Source excerpt",impact:"medium",
 sentiment:"negative",category:"market",theme:null,analyzedBy:"gemini/model"};
const evidence={...query,revision:"1",underlying:"BTC",asOf:now,algorithm:"TA.std.1",technicalState:"fresh",
 technical:{observedAt:now,votes:{ema10vs40:1,closeVsEma40:1,momentum20:1,change1:-1,channel20:0},
 bullish:3,bearish:1,neutral:1,classification:"Bullish"},
 news:{state:"available",source:"NewsAPI",observedAt:now,analysis:"gemini/model",overallSentiment:"negative",keyThemes:[],
 items:[{...article,title:"Z first",url:"https://publisher.invalid/z",score:120},
 {...article,title:"A second",url:"https://publisher.invalid/a",score:90}]}};

test("news navigation is specific to the requesting session and selected workspace, including PAPER public reference",()=>{
 const session={userId:"user",tenantId:"tenant",sessionRevision:"1",expiresAt:"expiry",permissions:["account.read"]};
 const choice={mode:"testnet",provider:"delta-india",id:"delta",accountId:"a"};
 const key=marketNewsScope({session},choice);
 assert.ok(key);
 for(const change of [{userId:"b"},{tenantId:"b"},{sessionRevision:"2"},{expiresAt:"new"},{permissions:[]}]){
  assert.notEqual(marketNewsScope({session:{...session,...change}},choice),key);
 }
 for(const change of [{mode:"paper"},{mode:"read"},{provider:"other"},{accountId:"b"}]){
  assert.notEqual(marketNewsScope({session},{...choice,...change}),key);
 }
});

test("automatic search follows a member and workspace across sign-ins only",()=>{
 const session={userId:"member",tenantId:"tenant",sessionRevision:"1",expiresAt:"expiry",permissions:["account.read"]};
 const choice={mode:"testnet",provider:"delta-india",id:"delta",accountId:"a"};
 const key=marketNewsPreferenceKey({session},choice);
 assert.ok(key);
 assert.equal(marketNewsPreferenceKey({session:{...session,sessionRevision:"2",expiresAt:"later"}},choice),key);
 for(const change of [{userId:"other"},{tenantId:"other"},{permissions:[]}]){
  assert.notEqual(marketNewsPreferenceKey({session:{...session,...change}},choice),key);
 }
 assert.equal(marketNewsPreferenceKey({},choice),undefined);
 assert.notEqual(marketNewsPreferenceKey({session,scope:{mode:"PAPER",accountId:"other"}},choice),key);
 assert.notEqual(marketNewsPreferenceKey({session},{...choice,accountId:"other"}),key);
 const paper={...choice,mode:"paper",provider:"paper-sim",id:"paper-a"};
 assert.ok(marketNewsPreferenceKey({session},paper));
 assert.notEqual(marketNewsPreferenceKey({session},paper),key);
 assert.notEqual(marketNewsPreferenceKey({session},{...paper,accountId:"other"}),marketNewsPreferenceKey({session},paper));
 for(const change of [{mode:"read"},{provider:"other"}]){
  assert.equal(marketNewsPreferenceKey({session},{...choice,...change}),undefined);
 }
});

test("typed intelligence rejects mixed symbols, frames and obsolete scopes; resource errors preserve session",async t=>{
 const session={userId:randomUUID(),tenantId:randomUUID(),permissions:["account.read"],sessionRevision:"1",
  expiresAt:new Date(now+60000).toISOString(),csrfToken:randomUUID()};
 let code=200,release,started;
 const waiting=new Promise(resolve=>started=resolve);
 const w=new Workspace("https://example.invalid",async req=>{
  const url=new URL(req.url);
  if(url.pathname==="/api/v1/session")return Response.json(session);
  if(url.pathname==="/api/v1/session/tenant")return Response.json({...session,tenantId:JSON.parse(await req.text()).tenantId,sessionRevision:"2"});
  assert.equal(url.pathname,"/api/v1/market/intelligence");
  assert.equal(url.searchParams.get("availability"),"v1");
  if(!code)return new Promise(resolve=>{release=()=>resolve(Response.json(evidence));started()});
  return Response.json(evidence,{status:code});
 });
 t.after(()=>w.dispose());
 await w.refresh();
 const get=(changes={})=>w.getMarketIntelligence({...query,...changes},new AbortController().signal);
 assert.deepEqual(await get(),evidence);
 for(const change of [{symbol:"ETHUSD"},{frame:"1h"}])await assert.rejects(get(change),/scope/);
 for(code of [403,422,429,503]){
  await assert.rejects(get(),{status:code});
  assert.equal(w.snapshot().phase,"ready");
 }
 code=0;
 const old=w.viewKey("market-intelligence"),pending=get();
 await waiting;
 w.queries.setQueryData(old,evidence);
 await w.switchTenant(randomUUID());
 release();
 await assert.rejects(pending,/Scope changed/);
 assert.notDeepEqual(w.viewKey("market-intelligence"),old);
 assert.equal(w.queries.getQueryData(old),undefined);
});

test("five gauge zones, actual counts, independent news ordering and unsupported modes",async t=>{
 const server=await createServer({configFile:false,resolve:{alias:{"@":resolve("client/src")}},
  esbuild:{jsx:"automatic"},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
 t.after(()=>server.close());
 const {IntelligencePanels,intelligenceRequest,accessDenied,reusableFeed}=await server.ssrLoadModule("/client/src/session/market-intelligence.tsx");
 assert.equal(reusableFeed(evidence,now,now+29999),true);
 assert.equal(reusableFeed(evidence,now,now+30000),false);
 const nearlyExpiredObservation={...evidence,news:{...evidence.news,observedAt:now-899_999}};
 assert.equal(reusableFeed(nearlyExpiredObservation,now,now),true);
 assert.equal(reusableFeed(nearlyExpiredObservation,now,now+1),false);
 const nearlyExpiredArticle={...evidence,news:{...evidence.news,items:[evidence.news.items[0],
  {...evidence.news.items[1],publishedAt:new Date(now-48*3600_000+1).toISOString()}]}};
 assert.equal(reusableFeed(nearlyExpiredArticle,now,now),true);
 assert.equal(reusableFeed(nearlyExpiredArticle,now,now+1),false);
 for(const change of [{observedAt:now-900000},{observedAt:now+1},{items:[]},{grounding:{}},
  {items:[{...article,publishedAt:new Date(now-48*3600000).toISOString()}]}]){
  assert.equal(reusableFeed({...evidence,news:{...evidence.news,...change}},now,now),false);
 }
 assert.equal(accessDenied({status:403}),true);
 for(const error of [null,{status:429},{status:503}])assert.equal(accessDenied(error),false);
 const mode={mode:"testnet",provider:"delta-india"};
 assert.deepEqual(intelligenceRequest(mode,"BTCUSD","5m"),query);
 for(const paper of [{mode:"paper",provider:"synthetic-v1"},{mode:"paper"},{mode:"research"}])assert.deepEqual(intelligenceRequest(paper,"BTCUSD","5m"),query);
 for(const change of [{mode:"read"},{provider:"other"}])assert.equal(intelligenceRequest({...mode,...change},"BTCUSD","5m"),undefined);
 assert.equal(intelligenceRequest({mode:"paper",provider:"synthetic-v1"},undefined,"5m"),undefined);
 const render=data=>renderToStaticMarkup(createElement(IntelligencePanels,{data,frame:"5m"}));
 assert.ok(MarketIntelligence(evidence),JSON.stringify(MarketIntelligence.errors));
 const html=render(evidence);
 const localTime=new Date(now).toLocaleString(undefined,{timeZoneName:"short"});
 assert.ok(html.includes(`<small>Observed ${localTime}</small>`));
 assert.equal(html.match(/data-selected=/g).length,15);
 assert.equal(html.match(/role="meter"/g).length,3);
 assert.match(html,/aria-label="Trend"[^>]*aria-valuenow="5" aria-valuetext="Bullish"/);
 assert.match(html,/aria-label="Momentum"[^>]*aria-valuenow="3" aria-valuetext="Mixed"/);
 for (const [a,b,position,label] of [[-1,-1,1,"Bearish"],[-1,0,2,"Bearish bias"],[0,0,3,"Neutral"],[1,0,4,"Bullish bias"],[1,1,5,"Bullish"]]){
  const votes={ema10vs40:a,closeVsEma40:b,momentum20:a,change1:b,channel20:-1};
  const reading=render({...evidence,technical:{...evidence.technical,votes}});
  for(const name of ["Trend","Momentum"])assert.match(reading,new RegExp('aria-label="'+name+'"[^>]*aria-valuenow="'+position+'" aria-valuetext="'+label+'"'));
 }
 for(const [index,classification] of ["Strong Bearish","Bearish","Neutral","Bullish","Strong Bullish"].entries()){
  const reading=render({...evidence,technical:{...evidence.technical,classification}});
  assert.match(reading,new RegExp('role="meter" aria-label="Technical sentiment"[^>]*aria-valuenow="'+(index+1)+'" aria-valuetext="'+classification+'"'));
  assert.equal(reading.match(/data-selected="true"/g).length,3);
 }
 assert.doesNotMatch(render({...evidence,technicalState:"unavailable"}),/role="meter"/);
 assert.match(html,/3 bullish/);assert.match(html,/1 bearish/);assert.match(html,/1 neutral/);
 assert.match(html,/Bullish.*negative.*Z first.*A second/);
 assert.match(render({...evidence,technical:null,technicalState:"unavailable"}),/Insufficient.*Z first/);
 assert.match(render({...evidence,news:{state:"unavailable"}}),/Bullish.*Verified news unavailable/);
 for(const [reason,pattern] of [
  ["grounding_display_required",/Google Search display is not enabled/],
  ["grounding_evidence_missing",/insufficient verifiable sources/],
  ["missing_configuration",/News is not configured/],
  ["budget_exhausted",/budget unavailable/],
  ["upstream_failure",/News provider temporarily unavailable/]
 ]){
  const panel=render({...evidence,news:{state:"unavailable"},availability:{news:reason}});
  assert.match(panel,pattern);
  assert.match(panel,/3 bullish/);
 }
 const unclassified={...evidence,technical:null,technicalState:"unavailable",
  availability:{technical:"insufficient_candles",news:null,ai:"budget_exhausted"},
  news:{...evidence.news,overallSentiment:null,items:evidence.news.items.map(i=>({...i,sentiment:null,impact:null}))}};
 assert.ok(MarketIntelligence(unclassified));
 assert.match(render(unclassified),/closed candles.*Unclassified.*budget unavailable.*Z first.*A second/);
 assert.match(render({...evidence,news:{state:"unavailable"},availability:{news:"permission_denied"}}),/Bullish.*News is outside/);
 assert.match(render({...evidence,news:{state:"unavailable"},availability:{news:"upstream_failure"}}),/Bullish.*News provider temporarily/);
 assert.match(render({...evidence,technical:{...evidence.technical,observedAt:now-400000}}),/Stale/);
});

test("leverage removes insignificant zeros without rounding",()=>{
 assert.equal(formatLeverage("20.000000000"),"20×");
 assert.equal(formatLeverage("20.0001000"),"20.0001×");
 assert.equal(formatLeverage(null),"Unavailable");
});

test("screener uses verified classification, exact sort keys and compact display",async()=>{
 const {assetInfo,volumeLabel,priceLabel,changeLabel,compareAmounts}=await import("../client/src/session/screener.ts");
 const crypto={...query,contractType:"perpetual",assetClass:"crypto",exposureClass:"equity"};
 assert.deepEqual(assetInfo(crypto),{type:"crypto",label:"Crypto · Equity-linked"});
 assert.equal(assetInfo({...crypto,assetClass:"equity"}).type,"equity");
 assert.equal(assetInfo({...crypto,environment:"other"}).type,"unknown");
 assert.equal(assetInfo().type,"unknown");
 assert.equal(priceLabel("2345.1","0.0100"),"2,345.10");
 assert.equal(priceLabel("0.0000000137"),"0.0000000137");
 assert.equal(volumeLabel("1200000.0000000001"),"1.2M");
 assert.equal(changeLabel("-0.001"),"−<0.01%");
 assert.equal(changeLabel("0.001"),"+<0.01%");
 assert.equal(volumeLabel("0.001"),"<0.01");
 assert.equal(volumeLabel(null),"—");assert.equal(changeLabel("1.250000000001"),"+1.25%");
 assert.equal(compareAmounts("1.000000000000000001","1.000000000000000002"),-1);
 assert.equal(compareAmounts("-0.001","-0.1"),1);
});

test("only explicit display requests opt into Google Search and scope resets discard pending answers",async t=>{
 const session={userId:randomUUID(),tenantId:randomUUID(),permissions:["account.read"],sessionRevision:"1",
  expiresAt:new Date(Date.now()+60000).toISOString(),csrfToken:randomUUID()};
 const grounded={...evidence,news:{...evidence.news,items:[],source:"gemini",grounding:{
  text:"BTC",suggestionsHtml:"<div>Fixture</div>",citations:[{title:"Report",publisher:"example.invalid",
   url:"https://example.invalid/a",publishedAt:article.publishedAt}],supports:[{start:0,end:3,indices:[0]}]}}};
 assert.ok(MarketIntelligence(grounded));
 assert.equal(MarketIntelligence({...grounded,news:{...grounded.news,grounding:{...grounded.news.grounding,citations:[]}}}),false);
 let calls=0,started,release;
 const ready=new Promise(resolve=>started=resolve);
 const w=new Workspace("https://example.invalid",async req=>{
  const url=new URL(req.url);
  if(url.pathname==="/api/v1/session")return Response.json(session);
  calls++;
  assert.equal(req.cache,"no-store");
  assert.equal(url.searchParams.get("availability"),"v2");
  assert.equal(req.headers.get("X-News-Display"),calls===1?null:"google-search-v1");
  if(calls===3)return Response.json({}, {status:403});
  if(calls===4)await new Promise(resolve=>{release=resolve;started()});
  return Response.json(grounded);
 });
 t.after(()=>w.dispose());
 const signal=new AbortController().signal;
 const click=()=>w.getMarketIntelligence(query,signal,"google-search-v1");
 await assert.rejects(click(),{status:403});
 assert.equal(calls,0);
 await w.refresh();
 await assert.rejects(w.getMarketIntelligence({...query,availability:"v2"},signal),/Unexpected grounding/);
 assert.deepEqual(await click(),grounded);
 await assert.rejects(click(),{status:403});
 assert.equal(w.snapshot().phase,"ready");
 const late=click();await ready;w.dispose();release();
 await assert.rejects(late,/Scope changed/);
 assert.equal(w.queries.getQueryCache().getAll().length,0);
});

test("native Google overview requires explicit v2 display and never enters cached data",async t=>{
 const session={userId:randomUUID(),tenantId:randomUUID(),permissions:["account.read"],sessionRevision:"1",
  expiresAt:new Date(Date.now()+60000).toISOString(),csrfToken:randomUUID()};
 const native={...evidence,news:{...evidence.news,items:[],source:"gemini",grounding:{
  mode:"native",text:"BTC context",suggestionsHtml:"<div>Fixture</div>",citations:[{title:"publisher.invalid",
   publisher:"vertexaisearch.cloud.google.com",url:"https://vertexaisearch.cloud.google.com/grounding-api-redirect/opaque",publishedAt:null}],
  supports:[{start:0,end:3,indices:[0]}]}}};
 assert.ok(MarketIntelligence(native));
 const requests=[];
 const w=new Workspace("https://example.invalid",async req=>{
  if(new URL(req.url).pathname==="/api/v1/session")return Response.json(session);
  requests.push(req.headers.get("X-News-Display"));
  return Response.json(native);
 });
 t.after(()=>w.dispose());
 await w.refresh();
 const signal=new AbortController().signal;
 await assert.rejects(w.getMarketIntelligence(query,signal),/Unexpected grounding/);
 await assert.rejects(w.getMarketIntelligence(query,signal,"google-search-v1"),/Unexpected grounding/);
 assert.deepEqual(await w.getMarketIntelligence(query,signal,"google-search-v2"),native);
 assert.deepEqual(requests,[null,"google-search-v1","google-search-v2"]);
 assert.equal(w.queries.getQueryCache().getAll().length,0);
});
