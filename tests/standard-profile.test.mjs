import {test} from 'node:test';import assert from 'node:assert/strict';import {standardProfile} from '../client/src/session/runtime-profile.ts';
test('standard profile requires explicit HTTPS/session flags and cannot activate in reviewer modes',()=>{
 const env={VITE_B15_STANDARD:'1',VITE_B04_SESSION_API:'1'};assert.equal(standardProfile(env,'https:'),true);
 for(const [e,p] of [[{},'https:'],[env,'http:'],[{...env,VITE_B11_DEMO:'1'},'https:'],[{...env,VITE_B14_STAGING:'1'},'https:']])assert.equal(standardProfile(e,p),false);
});
import {standardServer} from '../scripts/standard-server.mjs';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('normal proxy requires TLS files and preserves origin without forwarded-header or host spoofing',()=>{
 const dir=mkdtempSync(join(tmpdir(),'astra-tls-config-'));try{
 const file=join(dir,'test.pem');writeFileSync(file,'configuration-test-only');
 const env={TA_DEV_TLS_KEY_FILE:file,TA_DEV_TLS_CERT_FILE:file};const server=standardServer(env);
 assert.equal(server.host,'127.0.0.1');assert.equal(server.strictPort,true);assert.equal(server.proxy['/ws'].ws,true);
 for(const p of Object.values(server.proxy)){assert.equal(p.changeOrigin,false);assert.equal(p.xfwd,false);}
 for(const e of [{},{...env,TA_API_TARGET:'https://external.example'},{...env,TA_API_TARGET:'http://127.0.0.1:3443'},{...env,TA_API_TARGET:'http://127.0.0.1:3000/path'},{...env,TA_API_TARGET:'http://127.0.0.1'}])assert.throws(()=>standardServer(e));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
import {workspaceAccess} from '../client/src/session/runtime-profile.ts';
test('permission discovery avoids forbidden background research and bot requests',()=>{
 assert.deepEqual(workspaceAccess(['research.read']),{research:true,bots:false,picks:false});
 assert.deepEqual(workspaceAccess(['bot.manage','audit.read']),{research:false,bots:true,picks:false});
 assert.equal(workspaceAccess(['picks.read','audit.read']).picks,true);
 assert.deepEqual(workspaceAccess(),{research:false,bots:false,picks:false});
});
