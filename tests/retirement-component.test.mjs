import test from "node:test";
import assert from "node:assert/strict";
import {createElement as h} from "react";
import {renderToStaticMarkup as render} from "react-dom/server";
import {createServer} from "vite";
import {resolve} from "node:path";

test("lifecycle controls render the selected filter, restricted actions and honest archived history",async()=>{
    const server=await createServer({configFile:false,resolve:{alias:{"@":resolve("client/src")}},
        esbuild:{jsx:"automatic"},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
    try{
        const {LifecycleFilters,ArchiveCard,RetirementActions}=await server.ssrLoadModule("/client/src/session/retirement.tsx");
        assert.match(render(h(LifecycleFilters,{value:"archived"})),/aria-pressed="true"[^>]*>archived/);
        const row={id:"fixture",revision:"2",symbol:"BTCUSD",lifecycle:"quarantined",quarantined:true,
            reason:"quarantined",disposition:"owner_flat_attribution_unknown",generation:"3",confirmedLots:null,snapshotFresh:true,verifiedAt:new Date().toISOString(),actions:["archive"]};
        const buttons=render(h(RetirementActions,{row,current:true}));
        assert.match(buttons,/Archive bot/);
        assert.doesNotMatch(buttons,/Start|Resume|Delete|Reconcile/);
        const stale=render(h(RetirementActions,{row,current:false}));
        assert.match(stale,/Refresh broker/);
        assert.doesNotMatch(stale,/Archive bot/);
        assert.match(stale,/Refresh the exchange snapshot/);
        const {exposureBlock}=await server.ssrLoadModule("/client/src/session/retirement-state.ts");
        assert.match(exposureBlock({positions:[]}),/Refresh/);
        assert.match(exposureBlock({orders:[]}),/Refresh/);
        const positions=[{symbol:"ETHUSD",size:"-12"},{symbol:"BTCUSD",size:"-10"}];
        for(const {symbol,size} of positions){
            const running={...row,symbol,lifecycle:"running",quarantined:false,disposition:null,reason:"not_stopped",actions:[]};
            const controls=(item,open=[])=>render(h(RetirementActions,{row:item,current:true,exposure:exposureBlock({orders:[],positions:open})}));
            const active=controls(running,positions);
            assert.match(active,/Stop this bot/);
            assert.match(active,/ETHUSD, BTCUSD/);
            assert.match(active,/<button[^>]*disabled[^>]*>Archive/);
            const stopped={...running,lifecycle:"stopped",confirmedLots:size,reason:"inventory_mismatch",actions:["preview"]};
            const mismatch=controls(stopped);
            assert.match(mismatch,/<button[^>]*>Reconcile/);
            assert.doesNotMatch(mismatch,/<button[^>]*disabled[^>]*>Reconcile/);
            assert.match(mismatch,/Use Reconcile/);
            assert.match(mismatch,/<button[^>]*disabled[^>]*>Archive/);
            const resolved={...stopped,lifecycle:"reconciled",disposition:"manual_close",reason:"manual_close",actions:["archive"]};
            assert.match(controls(resolved,positions.filter(p=>p.symbol!==symbol)),/<button[^>]*disabled[^>]*>Archive/);
            assert.match(controls(resolved),/<button[^>]*>Archive/);
            assert.doesNotMatch(controls(resolved),/<button[^>]*disabled[^>]*>Archive/);
            assert.match(controls(resolved),/<button[^>]*disabled[^>]*>Delete/);
        }
        assert.equal(render(h(RetirementActions,{row:{...row,lifecycle:"archived"},current:true})),"");
        const archived=render(h(ArchiveCard,{row:{...row,lifecycle:"archived"}}));
        assert.match(archived,/Archived · Quarantined/);
        assert.match(archived,/inventory unavailable/);
        assert.doesNotMatch(archived,/<button/);
    }finally{await server.close();}
});
