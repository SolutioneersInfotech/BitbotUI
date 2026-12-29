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
            generation:"3",confirmedLots:null,snapshotFresh:true,verifiedAt:new Date().toISOString(),actions:["archive","delete","preview"]};
        const buttons=render(h(RetirementActions,{row,current:true}));
        assert.match(buttons,/Archive/);
        assert.doesNotMatch(buttons,/Start|Resume/);
        assert.match(buttons,/<button[^>]*disabled[^>]*>Delete/);
        assert.match(buttons,/<button[^>]*disabled[^>]*>Reconcile/);
        assert.match(buttons,/Permanent quarantine/);
        const stale=render(h(RetirementActions,{row,current:false}));
        assert.match(stale,/Refresh broker/);
        assert.match(stale,/<button[^>]*disabled[^>]*>Archive/);
        assert.match(stale,/Refresh the exchange snapshot/);
        const stopped={...row,lifecycle:"stopped",quarantined:false,reason:"inventory_mismatch",actions:["preview"]};
        const mismatch=render(h(RetirementActions,{row:stopped,current:true}));
        assert.match(mismatch,/<button[^>]*>Reconcile/);
        assert.doesNotMatch(mismatch,/<button[^>]*disabled[^>]*>Reconcile/);
        assert.match(mismatch,/Review closure evidence/);
        const resolved=render(h(RetirementActions,{row:{...stopped,lifecycle:"reconciled",disposition:"manual_close",reason:"manual_close",actions:["archive"]},current:true}));
        assert.doesNotMatch(resolved,/<button[^>]*disabled[^>]*>Archive/);
        assert.match(resolved,/<button[^>]*disabled[^>]*>Delete/);
        assert.equal(render(h(RetirementActions,{row:{...row,lifecycle:"archived"},current:true})),"");
        const archived=render(h(ArchiveCard,{row:{...row,lifecycle:"archived"}}));
        assert.match(archived,/Archived · Quarantined/);
        assert.match(archived,/inventory unavailable/);
        assert.doesNotMatch(archived,/<button/);
    }finally{await server.close();}
});
