import {createServer,loadEnv} from 'vite';import {setupTls} from './local-tls.mjs';import {request} from 'node:http';import {standardServer} from './standard-server.mjs';
try{
 const env={...loadEnv('standard',process.cwd(),''),...process.env};
 const tls=setupTls(env);env.TA_DEV_TLS_KEY_FILE=tls.key;env.TA_DEV_TLS_CERT_FILE=tls.cert;
 Object.assign(process.env,{TA_DEV_TLS_KEY_FILE:tls.key,TA_DEV_TLS_CERT_FILE:tls.cert});
 const config=standardServer(env),origin=`https://127.0.0.1:${config.port}`;
 await new Promise(resolve=>{const req=request(new URL('/health',config.proxy['/api'].target),{headers:{Host:new URL(origin).host}},res=>{res.resume();console.info(res.statusCode===200?'Predator API reachable.':'Predator health rejected: check TA_ORIGIN='+origin+', PORT=3000 and TA_LOCAL_HTTPS_PROXY=1.');resolve();});req.setTimeout(2000,()=>req.destroy());req.on('error',()=>{console.warn('Predator API unavailable. Start the normal API and worker using docs/runtime/STANDARD-WINDOWS.md. Frontend will show unavailable states; no legacy fallback.');resolve();});req.end();});
 const server=await createServer({mode:'standard'});await server.listen();console.info('TradeAstra standard workspace: '+origin);server.printUrls();
 let closing;for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{void(closing??=server.close());});
}catch(e){console.error('TradeAstra startup: '+e.message);process.exitCode=1;}
