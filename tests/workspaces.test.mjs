import test from "node:test";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {resolve} from "node:path";

test("workspace projections distinguish missing balances and merge journal evidence by product and venue ID",async t=>{
    const server=await createServer({configFile:false,resolve:{alias:{"@":resolve("client/src")}},
        esbuild:{jsx:"automatic"},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
    t.after(()=>server.close());
    const {usage,WalletMargins}=await server.ssrLoadModule("/client/src/session/insights.tsx");
    assert.equal(usage("0","120"),"0.00%");
    assert.equal(usage("1","0"),null);
    assert.equal(usage(null,"50"),null);
    assert.equal(usage("0.333333333333333333","1"),"33.33%");
    const margins=balances=>renderToStaticMarkup(createElement(WalletMargins,{balances}));
    const unavailable=[{asset:"INR",balance:"0",blockedMargin:"0"},{asset:"BTC",balance:"10",blockedMargin:null}];
    assert.equal(margins(unavailable),"");
    assert.equal(margins([]),"");
    const chips=margins([...unavailable,{asset:"USD",balance:"84.27422164",blockedMargin:"0"},
        {asset:"ETH",balance:"3",blockedMargin:"1"}]);
    assert.match(chips,/USD.*0 \/ 84.27422164.*0.00%.*ETH.*33.33%/);
    assert.doesNotMatch(chips,/INR|BTC|unavailable/i);
    const {TestnetProfitPerformance}=await server.ssrLoadModule("/client/src/session/profit-performance.tsx");
    const observedAt=new Date().toISOString();
    const flatReport=(positions,unrealized=null,byCurrency=[],currency=unrealized===null?null:"USD",closedPositions)=>renderToStaticMarkup(createElement(TestnetProfitPerformance,{
        account:{provider:"delta-india",environment:"india-testnet",mode:"TESTNET",state:"connected",enrolled:true,lastError:null,lastVerifiedAt:observedAt,positions,pnl:{unrealized,currency}},bots:[],rows:[],
        performance:{query:{},evidence:{mode:"TESTNET",observedAt,closedPositions,accountPnlEvidence:{revision:"verified-account-pnl.1",observedAt},account:{state:"flat",byCurrency},bots:[]}}
    }));
    assert.match(flatReport([]),/Verified flat · No open positions. Settlement denomination unavailable/);
    assert.match(flatReport([]),/Verified closed-position realized P&amp;L<\/strong><span>Unavailable/);
    const closed={from:observedAt,observedAt,byCurrency:[{currency:"USD",value:"-8.25",closes:2}]};
    assert.match(flatReport([],null,[],null,closed),/-8.25 USD<\/b> · 2 closed positions/);
    assert.doesNotMatch(flatReport([],null,[],null,{...closed,observedAt:"2020-01-01T00:00:00.000Z"}),/-8.25 USD/);
    assert.match(flatReport([],null,[],null,{...closed,byCurrency:[{currency:"USD",value:"0",closes:1}]}),/0 USD<\/b> · 1 closed position/);
    assert.doesNotMatch(flatReport([],null,[],null,{...closed,byCurrency:[...closed.byCurrency,...closed.byCurrency]}),/-8.25 USD/);
    assert.doesNotMatch(flatReport([],null,[],null,{...closed,from:"2999-01-01T00:00:00.000Z"}),/-8.25 USD/);
    assert.doesNotMatch(flatReport([{size:"-1"}]),/No open positions/);
    assert.match(flatReport([],"0.01"),/Open-position realized and unrealized P&amp;L: Unavailable/);
    assert.doesNotMatch(flatReport([],"0.01"),/Verified flat/);
    const zero={value:"0",reason:"available"};
    const byCurrency=[{currency:"USD",realizedOpen:zero,unrealized:zero}];
    assert.match(flatReport([],"0",byCurrency),/0 USD/);
    assert.doesNotMatch(flatReport([],null,byCurrency,"USD"),/0 USD|No open positions/);
    assert.doesNotMatch(flatReport([{size:"1"}],null,[{currency:"USD",realizedOpen:zero,unrealized:zero}]),/0 USD|No open positions/);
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
