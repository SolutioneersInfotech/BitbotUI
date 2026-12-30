import {readFileSync,realpathSync} from 'node:fs';
import {relative,isAbsolute,sep} from 'node:path';import {fileURLToPath} from 'node:url';
export function standardServer(env){
 const port=Number(env.TA_DEV_PORT??3443),upstream=new URL(env.TA_API_TARGET??'http://127.0.0.1:3000');
 if(!Number.isInteger(port)||port<1024||port>65535||upstream.protocol!=='http:'||upstream.hostname!=='127.0.0.1'||upstream.username||upstream.password||upstream.pathname!=='/'||upstream.search||upstream.hash||(!upstream.port||Number(upstream.port)<1024||Number(upstream.port)>65535)||Number(upstream.port)===port)throw Error('Explicit separate loopback API target required');
 if(!env.TA_DEV_TLS_KEY_FILE||!env.TA_DEV_TLS_CERT_FILE)throw Error('Trusted local TLS certificate/key files required');
 const root=fileURLToPath(new URL('../',import.meta.url));
 for(const file of [env.TA_DEV_TLS_KEY_FILE,env.TA_DEV_TLS_CERT_FILE]){const rel=relative(root,realpathSync(file));if(!isAbsolute(file)||(!isAbsolute(rel)&&!rel.startsWith('..'+sep)&&rel!=='..'))throw Error('TLS files must remain outside the checkout');}
 return {host:'127.0.0.1',port,strictPort:true,https:{key:readFileSync(env.TA_DEV_TLS_KEY_FILE),cert:readFileSync(env.TA_DEV_TLS_CERT_FILE)},
 proxy:{'/api':{target:upstream.origin,changeOrigin:false,xfwd:false},'/ws':{target:upstream.origin,changeOrigin:false,xfwd:false,ws:true}}};
}

export function profileDefines(mode){
 if(mode!=='standard'&&mode!=='legacy')return {};
 return Object.fromEntries(Object.entries({VITE_B04_SESSION_API:mode==='standard'?'1':'0',VITE_B15_STANDARD:mode==='standard'?'1':'0',VITE_B11_DEMO:'0',VITE_B14_STAGING:'0'}).map(([k,v])=>['import.meta.env.'+k,JSON.stringify(v)]));
}
