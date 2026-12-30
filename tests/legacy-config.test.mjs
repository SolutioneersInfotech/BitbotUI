import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "vite";

test("fresh legacy Vite mode loads local development API defaults",async t=>{
 const prev=Object.fromEntries(["VITE_APP_ENV","VITE_API_BASE_URL","VITE_AUTH_BASE_URL"].map(k=>[k,process.env[k]]));
 for(const k of Object.keys(prev))delete process.env[k];
 t.after(()=>{for(const [k,v] of Object.entries(prev))if(v===undefined)delete process.env[k];else process.env[k]=v});
 const server=await createServer({mode:"legacy",server:{middlewareMode:true},appType:"custom"});
 t.after(()=>server.close());
 const {CONFIG}=await server.ssrLoadModule("/src/config.ts");
 assert.equal(CONFIG.ENV,"development");
 assert.equal(CONFIG.API_BASE_URL,"http://localhost:3000/api");
 assert.equal(CONFIG.AUTH_BASE_URL,"http://localhost:3000/auth");
});
