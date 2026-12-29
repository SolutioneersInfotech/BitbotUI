import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createServer} from "vite";
import {resolve} from "node:path";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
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
 const {IntelligencePanels,intelligenceRequest}=await server.ssrLoadModule("/client/src/session/market-intelligence.tsx");
 const mode={mode:"testnet",provider:"delta-india"};
 assert.deepEqual(intelligenceRequest(mode,"BTCUSD","5m"),query);
 for(const change of [{mode:"paper"},{provider:"other"}])assert.equal(intelligenceRequest({...mode,...change},"BTCUSD","5m"),undefined);
 const render=data=>renderToStaticMarkup(createElement(IntelligencePanels,{data,frame:"5m"}));
 assert.ok(MarketIntelligence(evidence),JSON.stringify(MarketIntelligence.errors));
 const html=render(evidence);
 assert.equal(html.match(/data-selected=/g).length,5);
 assert.match(html,/3 bullish/);assert.match(html,/1 bearish/);assert.match(html,/1 neutral/);
 assert.match(html,/Bullish.*negative.*Z first.*A second/);
 assert.match(render({...evidence,technical:null,technicalState:"unavailable"}),/Insufficient.*Z first/);
 assert.match(render({...evidence,news:{state:"unavailable"}}),/Bullish.*Verified news unavailable/);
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
