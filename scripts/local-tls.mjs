import {existsSync,mkdirSync,readFileSync,chmodSync,realpathSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep,dirname} from 'node:path';import {homedir} from 'node:os';import {fileURLToPath} from 'node:url';
import {X509Certificate,createPrivateKey,createPublicKey} from 'node:crypto';import {execFileSync} from 'node:child_process';
const root=realpathSync(new URL('../',import.meta.url));
export function tlsPaths(env=process.env){
 if(Boolean(env.TA_DEV_TLS_KEY_FILE)!==Boolean(env.TA_DEV_TLS_CERT_FILE))throw Error('Set both TA_DEV_TLS_KEY_FILE and TA_DEV_TLS_CERT_FILE, or neither. Run npm run tls:setup.');
 const dir=resolve(env.LOCALAPPDATA??resolve(homedir(),'.local','share'),'TradeAstra','tls');
 return {key:env.TA_DEV_TLS_KEY_FILE??resolve(dir,'127.0.0.1-key.pem'),cert:env.TA_DEV_TLS_CERT_FILE??resolve(dir,'127.0.0.1.pem'),managed:!env.TA_DEV_TLS_KEY_FILE};
}
function outside(file){
 const canonical=existsSync(file)?realpathSync(file):resolve(file),rel=relative(root,canonical);
 if(!isAbsolute(file)||rel===''||!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep))throw Error('Development TLS files must stay outside Git checkout.');
}
export function validPair(key,cert,now=Date.now()){
 try{const x=new X509Certificate(readFileSync(cert));return Date.parse(x.validFrom)<=now&&Date.parse(x.validTo)>now+86400000&&!!x.checkIP('127.0.0.1')&&x.publicKey.equals(createPublicKey(createPrivateKey(readFileSync(key))));}catch{return false;}
}
function harden(p,env,platform,run){
 if(platform==='win32'){
  if(!env.USERNAME)throw Error('Windows user identity unavailable for TLS ACL setup.');
  const user=(env.USERDOMAIN?env.USERDOMAIN+'\\':'')+env.USERNAME;
  for(const file of [dirname(p.key),...(existsSync(p.key)?[p.key]:[])]){
   run('icacls',[file,'/inheritance:r','/grant:r',user+':'+(file===dirname(p.key)?'(OI)(CI)F':'F')],{stdio:'pipe'});
   run('icacls',[file,'/remove:g','*S-1-1-0','*S-1-5-11','*S-1-5-32-545'],{stdio:'pipe'});
  }
 }else{
  chmodSync(dirname(p.key),0o700);
  if(existsSync(p.key))chmodSync(p.key,0o600);
  if(existsSync(p.cert))chmodSync(p.cert,0o600);
 }
}
export function setupTls(env=process.env,{trust=false,run=execFileSync,platform=process.platform}={}){
 const p=tlsPaths(env);outside(p.key);outside(p.cert);if(env.CAROOT)outside(env.CAROOT);
 if(!p.managed){if(!validPair(p.key,p.cert))throw Error('Configured TLS pair is missing, expired, mismatched or lacks 127.0.0.1 SAN. Replace it outside Git or unset both paths and run npm run tls:setup.');return p;}
 const valid=validPair(p.key,p.cert);
 if(valid&&!trust){harden(p,env,platform,run);return p;}
 const executable=env.TA_MKCERT_BIN??'mkcert';
 try{run(executable,['-version'],{stdio:'pipe'});}catch{throw Error('mkcert is required. Install mkcert from https://github.com/FiloSottile/mkcert (Windows: winget install FiloSottile.mkcert), reopen terminal, then run npm run tls:setup. No HTTP fallback.');}
 mkdirSync(dirname(p.key),{recursive:true,mode:0o700});outside(realpathSync(dirname(p.key)));outside(realpathSync(dirname(p.cert)));
 harden(p,env,platform,run);
 console.info('Installing local development CA trust with mkcert; approve the Windows trust prompt for your own CA if shown.');
 run(executable,['-install'],{stdio:'inherit'});
 if(!valid)run(executable,['-key-file',p.key,'-cert-file',p.cert,'127.0.0.1','localhost','::1'],{stdio:'inherit'});
 if(!validPair(p.key,p.cert))throw Error('mkcert did not produce a valid matching loopback TLS pair.');
 harden(p,env,platform,run);return p;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{setupTls(process.env,{trust:true});console.info('TradeAstra local TLS ready outside Git. Open https://127.0.0.1:3443.');}catch(e){console.error(e.message);process.exitCode=1;}
}
