// Test-only composition of actual standard runtime + OIDC adapter. No fixture identity endpoint.
import {randomUUID,generateKeyPairSync,createHash,randomBytes} from 'node:crypto';
import {writeFileSync,readFileSync} from 'node:fs';import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';import {createRequire} from 'node:module';import {execFileSync} from 'node:child_process';
const root=process.env.TA_BACKEND_ROOT,require=createRequire(resolve(root,'package.json')),jwt=require('jsonwebtoken');
const {startRuntime}=await import(pathToFileURL(resolve(root,'src/runtime/api.ts')).href),{verifiedOidc}=await import(pathToFileURL(resolve(root,'src/session/oidc/issuer.ts')).href);
const issuer='https://synthetic-issuer.invalid',clientId='browser-test-only';
const bindings=[0,1].map(()=>({issuer,subject:randomUUID(),tenantId:randomUUID(),memberId:randomUUID(),accounts:{PAPER:randomUUID(),BACKTEST:randomUUID()},permissions:['bot.manage','audit.read','research.read','research.run','strategy.read','operation.read','picks.read','notifications.manageOwn']}));
const env={...process.env,B11_OFFLINE_DEMO:'0',PORT:'35650',TA_ORIGIN:'https://127.0.0.1:3443',TA_LOCAL_HTTPS_PROXY:'1',TA_BINDINGS:JSON.stringify(bindings),TA_PROVISION_NONFIXTURE:'1'};
const onboarding=process.env.TA_BROWSER_ONBOARDING==='1';
const {admin}=await import(pathToFileURL(resolve(root,'db/scripts/admin.mjs')).href);
let directory;
if(onboarding){
 delete env.TA_BINDINGS;env.TA_IDENTITY_STORE='database';env.B15_PAPER_ONBOARDING_PASSWORD=randomBytes(32).toString('hex');env.B15_BACKTEST_ONBOARDING_PASSWORD=randomBytes(32).toString('hex');
 execFileSync(process.execPath,['db/scripts/provision-onboarding.mjs'],{cwd:root,env,stdio:'pipe'});
 for(const mode of ['paper','backtest']){const db=await admin('ta_'+mode);try{await db.query("insert into ta.onboarding_policy values($1,true,clock_timestamp()+interval '1 hour',5,'synthetic-paper-v1')",[issuer]);}finally{await db.end();}}
 directory=(await import(pathToFileURL(resolve(root,'src/runtime/directory.ts')).href)).identityDirectory(env);
}else execFileSync(process.execPath,['--import',resolve(root,'node_modules/tsx/dist/loader.mjs'),'db/scripts/provision-runtime.mjs','--apply'],{cwd:root,env,stdio:'pipe'});
writeFileSync(process.env.TA_TEST_IDENTITIES,JSON.stringify(bindings),{mode:0o600});
const pair=generateKeyPairSync('rsa',{modulusLength:2048}),used=new Set();
const metadata={issuer,authorization_endpoint:issuer+'/authorize',token_endpoint:issuer+'/token',jwks_uri:issuer+'/jwks',response_types_supported:['code'],code_challenge_methods_supported:['S256'],id_token_signing_alg_values_supported:['RS256'],token_endpoint_auth_methods_supported:['none'],authorization_response_iss_parameter_supported:true};
const adapter=await verifiedOidc({TA_OIDC_ISSUER:issuer,TA_OIDC_CLIENT_ID:clientId},bindings,async(url,options)=>{
 const path=new URL(url).pathname;
 if(path.includes('well-known'))return Response.json(metadata);
 if(path==='/jwks')return Response.json({keys:[{...pair.publicKey.export({format:'jwk'}),kid:'synthetic-key',alg:'RS256',use:'sig'}]});
 const form=new URLSearchParams(String(options.body)),flow=JSON.parse(readFileSync(process.env.TA_TEST_FLOW,'utf8'));
 if(form.get('code')!==flow.code||used.has(flow.code)||createHash('sha256').update(form.get('code_verifier')).digest('base64url')!==flow.challenge)return Response.json({error:'invalid_grant'},{status:400});used.add(flow.code);
 return Response.json({token_type:'Bearer',access_token:'synthetic-unused',id_token:jwt.sign({iss:issuer,sub:bindings[flow.identity].subject,aud:clientId,nonce:flow.nonce},pair.privateKey,{algorithm:'RS256',keyid:'synthetic-key',expiresIn:60})});
},onboarding?async(iss,sub)=>{const b=await directory.enroll(iss,sub);Object.assign(bindings.find(x=>x.subject===sub),b);return b;}:undefined);
let api=await startRuntime(env,adapter),working=false;
writeFileSync(process.env.TA_TEST_CONTROL,'ready');
const workerController=new AbortController();
const worker=onboarding?(await import(pathToFileURL(resolve(root,'src/runtime/worker.ts')).href)).runWorker({...env,B15_PAPER_ONBOARDING_PASSWORD:undefined,B15_BACKTEST_ONBOARDING_PASSWORD:undefined},workerController.signal):undefined;
const timer=setInterval(async()=>{if(working)return;try{if(readFileSync(process.env.TA_TEST_CONTROL,'utf8')==='expire'){working=true;const db=await admin('ta_paper');try{await db.query("update ta.web_session set expires_at=clock_timestamp()-interval '1 second',idle_until=clock_timestamp()-interval '2 seconds' where tenant_id=$1 and user_id=$2",[bindings[1].tenantId,bindings[1].memberId]);}finally{await db.end();}writeFileSync(process.env.TA_TEST_CONTROL,'ready');working=false;}if(readFileSync(process.env.TA_TEST_CONTROL,'utf8')==='restart'){working=true;writeFileSync(process.env.TA_TEST_CONTROL,'restarting');await api.close();api=await startRuntime(env,adapter);writeFileSync(process.env.TA_TEST_CONTROL,'ready');working=false;}}catch{console.error('standard test restart unavailable');}},100);
async function close(){clearInterval(timer);workerController.abort();await worker;await api.close();await directory?.close();}
process.once('SIGTERM',()=>void close());process.once('SIGINT',()=>void close());
console.log('Standard OIDC browser test runtime ready; synthetic identities only');
