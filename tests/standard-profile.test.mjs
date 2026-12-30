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
 assert.deepEqual(workspaceAccess(['picks.read']),{research:false,bots:false,picks:true});
 assert.deepEqual(workspaceAccess(),{research:false,bots:false,picks:false});
});

import {execFileSync} from 'node:child_process';
test('native Node resolves demo gate and its profile dependency without a loader',()=>{
 const url=new URL('../client/src/session/demo-gate.ts',import.meta.url).href;
 const script=`import assert from 'node:assert/strict'; const gate=await import(${JSON.stringify(url)}); for(const key of ['demoEnabled','stagingEnabled','standardEnabled','standardRequested']) assert.equal(gate[key],false);`;
 execFileSync(process.execPath,['--input-type=module','--eval',script],{stdio:'pipe'});
});

// Native loader hook changes only build-profile constants; real Workspace/session code runs unchanged.
test('standard scoped synthetic transport is allowed without enabling fixture authentication',()=>{
 for(const enabled of [false,true]){
  const gate=new URL('../client/src/session/demo-gate.ts',import.meta.url).href;
  const workspace=new URL('../client/src/session/workspace.ts',import.meta.url).href;
  const script=`import assert from 'node:assert/strict'; import {registerHooks} from 'node:module';
  registerHooks({load(url,ctx,next){if(url===${JSON.stringify(gate)})return {format:'module',shortCircuit:true,source:'export const demoEnabled=false,stagingEnabled=false,standardEnabled=${enabled};'};return next(url,ctx);}});
  const {Workspace}=await import(${JSON.stringify(workspace)}); let calls=0;
  const w=new Workspace('https://workspace.invalid',async req=>{calls++;assert.equal(req.credentials,'same-origin');assert.equal(req.redirect,'error');assert.equal(req.cache,'no-store');assert.equal(req.signal.aborted,false);assert.equal(new URL(req.url).pathname,'/api/v1/demo/profile');return Response.json({});});
  try {${enabled?"await w.local('/demo/profile','GET',{}); assert.equal(calls,1);":"await assert.rejects(w.local('/demo/profile','GET',{})); assert.equal(calls,0);"}
  await assert.rejects(w.signInFixture('first')); assert.equal(calls,${enabled?1:0}); }finally{w.dispose();}`;
  execFileSync(process.execPath,['--input-type=module','--eval',script],{stdio:'pipe'});
 }
});

import {profileDefines} from '../scripts/standard-server.mjs';
test('explicit standard and legacy modes override inherited session and fixture flags',()=>{
 assert.equal(profileDefines('standard')['import.meta.env.VITE_B04_SESSION_API'],'"1"');
 assert.equal(profileDefines('legacy')['import.meta.env.VITE_B04_SESSION_API'],'"0"');
 assert.equal(profileDefines('legacy')['import.meta.env.VITE_B15_STANDARD'],'"0"');
 for(const mode of ['standard','legacy'])for(const k of ['VITE_B11_DEMO','VITE_B14_STAGING'])assert.equal(profileDefines(mode)['import.meta.env.'+k],'"0"');
 assert.deepEqual(profileDefines('lab'),{});
});
