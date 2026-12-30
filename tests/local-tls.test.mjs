import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,readFileSync,writeFileSync,rmSync,chmodSync,statSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {execFileSync} from 'node:child_process';
import {setupTls,tlsPaths,validPair} from '../scripts/local-tls.mjs';
test('managed TLS is generated outside checkout, validated and reused; missing mkcert is actionable',()=>{
 const root=mkdtempSync(join(tmpdir(),'astra-tls-'));try{
 const env={LOCALAPPDATA:root};assert.throws(()=>setupTls(env,{run(){throw Error('missing');}}),/Install mkcert/);
 const calls=[];const run=(command,args)=>{calls.push([command,args]);if(args[0]==='-key-file')execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','3','-keyout',args[1],'-out',args[3],'-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'pipe'});};
 const pair=setupTls(env,{trust:true,run});assert.ok(validPair(pair.key,pair.cert));const bytes=readFileSync(pair.key);const n=calls.length;
 chmodSync(pair.key,0o644);setupTls(env,{run});assert.equal(statSync(pair.key).mode&0o777,0o600);assert.equal(calls.length,n);assert.deepEqual(readFileSync(pair.key),bytes);
 setupTls(env,{trust:true,run});assert.equal(calls.filter(x=>x[1][0]==='-key-file').length,1);
 assert.throws(()=>tlsPaths({TA_DEV_TLS_KEY_FILE:pair.key}),/both/);
 assert.throws(()=>setupTls({TA_DEV_TLS_KEY_FILE:pair.key,TA_DEV_TLS_CERT_FILE:join(root,'absent.pem')},{run}),/missing, expired/);
 assert.throws(()=>setupTls({LOCALAPPDATA:process.cwd()},{run}),/outside Git/);
 assert.throws(()=>setupTls({...env,CAROOT:process.cwd()},{run}),/outside Git/);
 writeFileSync(pair.cert,'invalid');assert.equal(validPair(pair.key,pair.cert),false);
 }finally{rmSync(root,{recursive:true,force:true});}
});
