import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {resolve} from "node:path";

test("workspace projections distinguish missing balances and merge journal evidence by product and venue ID",async t=>{
    const server=await createServer({configFile:false,resolve:{alias:{"@":resolve("client/src")}},
        esbuild:{jsx:"automatic"},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
    t.after(()=>server.close());
    const {usage}=await server.ssrLoadModule("/client/src/session/insights.tsx");
    assert.equal(usage("0","120"),"0.00%");
    assert.equal(usage("1","0"),null);
    assert.equal(usage(null,"50"),null);
    assert.equal(usage("0.333333333333333333","1"),"33.33%");
    const {events}=await server.ssrLoadModule("/client/src/session/activity.tsx");
    const fill={productId:"84",id:"abc",symbol:"BTCUSD",size:"1",side:"buy",price:"95000",fee:null,createdAt:"1700000000123456"};
    const order={...fill,state:"open",remaining:"1",limitPrice:null};
    const bot={id:"bot-1",symbol:"BTCUSD",orders:[order],fills:[fill],activity:[]};
    const account={orders:[order],fills:[fill,{...fill,productId:"85",symbol:"ETHUSD",createdAt:null}]};
    const result=events([bot],account,[]);
    assert.equal(result.length,3);
    const fills=result.filter(r=>r.category==="Fill");
    assert.deepEqual(fills.map(r=>[r.bot,r.symbol,r.at]),[["bot-1","BTCUSD","2023-11-14T22:13:20.123Z"],["","ETHUSD",null]]);
    assert.deepEqual(events([bot],null,[]),[fills[0]],"without verified account evidence only historical fills remain");
});
