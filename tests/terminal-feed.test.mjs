import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {quoteDelayed,signedChange} from "../client/src/session/market.ts";

test("quote age is bounded by observation time, including future and invalid clocks",()=>{
    const now=Date.now();
    assert.equal(quoteDelayed(now-14999,now),false);
    for(const at of [now-15000,0,NaN,now+1])assert.ok(quoteDelayed(at,now));
});
test("signed percentage preserves decimal text and missing values",()=>{
    assert.equal(signedChange("0.0000000010"),"+0.0000000010%");
    assert.equal(signedChange("-2.550"),"-2.550%");
    assert.equal(signedChange("0.00"),"0.00%");
    assert.equal(signedChange(null),"—");
});

// This regression runs in the ordinary hosted unit suite too, independently
// of the longer opt-in browser fixture.
test("ticker icons derive only from the qualified classification, never a quote image URL",async t=>{
    const server=await createServer({configFile:false,esbuild:{jsx:"automatic"},
        server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
    t.after(()=>server.close());
    const {InstrumentIcon}=await server.ssrLoadModule("/client/src/session/instrument-icon.tsx");
    const crypto={provider:"delta-india",environment:"india-testnet",contractType:"perpetual",
        assetClass:"crypto",exposureClass:"crypto",underlying:"BTC"};
    const render=(classification,iconUrl,symbol="BTCUSD")=>renderToStaticMarkup(createElement(InstrumentIcon,{
        quote:{symbol,classification,iconUrl,at:1,price:"1",volume:null,change:null},late:false}));
    for(const url of [undefined,"https://external.invalid/foo.svg","/assets/instruments/ETH.svg",
        "/assets/instruments/../outside.svg","/assets/instruments/missing.webp"]){
        const markup=render(crypto,url);
        assert.match(markup,/src="\/assets\/instruments\/BTC\.svg"/);
        assert.match(markup,/aria-hidden="true"/);
        assert.match(markup,/alt=""/);
        if(url) assert.ok(!markup.includes(url));
    }
    const metal={...crypto,assetClass:"metal",exposureClass:"metal",underlying:"XAG"};
    assert.match(render(metal,"/assets/instruments/gold.svg","XAGUSD"),/src="\/assets\/instruments\/silver\.svg"/);
    for(const invalid of [null,{...crypto,provider:"bybit"},{...crypto,environment:"india-production"},
        {...crypto,contractType:"spot"},{...crypto,underlying:"PAXG",exposureClass:"metal"},
        {...crypto,underlying:"BTC",assetClass:"unknown"}]){
        const markup=render(invalid,"/assets/instruments/BTC.svg");
        assert.doesNotMatch(markup,/<img|<link|instruments\//);
        assert.match(markup,/>BT<\/span>/);
    }
});
