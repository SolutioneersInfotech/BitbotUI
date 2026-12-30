import type {components} from "../api/futures.generated";
import * as validators from "../api/futures-validated.generated.js";

type Models = components["schemas"];
export type Profile = Models["BrokerDirectory"]["items"][number];
export type Read = Models["BrokerRead"] | Models["CryptoRead"];
export type Observation = Models["BrokerObservation"] | Models["CryptoObservation"] | Models["DeltaIndiaObservation"] | Models["GrowwObservation"] | Models["BreezeObservation"];

// Only generated read operations may be selected. Never use an arbitrary directory URL.
const routes = [
  ["upstox-read","upstox","upstox",validators.BrokerRead,"https://api.upstox.com/v2/login/authorization/dialog"],
  ["kite-read","kite","kite",validators.KiteRead,"https://kite.zerodha.com/connect/login"],
  ["dhan-read","dhan","dhan",validators.DhanRead],
  ["dhan-sandbox","dhan","dhan-sandbox",validators.DhanSandboxRead],
  ["angel-read","angel","angel",validators.AngelRead],
  ["fyers-read","fyers","fyers",validators.FyersRead,"https://api-t1.fyers.in/api/v3/generate-authcode"],
  ["groww-read","groww","groww",validators.GrowwRead],
  ["breeze-read","breeze","breeze",validators.BreezeRead],
  ["india-production","delta-india","delta-india",validators.DeltaIndiaRead],
  ["bybit-testnet","bybit","bybit-testnet",validators.CryptoRead],
  ["binance-spot-testnet","binance","binance-spot-testnet",validators.CryptoRead],
  ["binance-usdm-demo","binance","binance-usdm-demo",validators.CryptoRead],
] as const;

const guardedProfiles={
  "india-production":{label:"Delta India production read-only",operations:["balances","positions"]},
  "groww-read":{label:"Groww",operations:["balances","holdings"]},
  "breeze-read":{label:"ICICI Direct Breeze",operations:["balances","holdings"]},
} as const;
function guarded(environment:string){
  return Object.hasOwn(guardedProfiles,environment)?guardedProfiles[environment as keyof typeof guardedProfiles]:undefined;
}
export function dormantSavedCredentials(profiles:Profile[],saved:{environment:string;revision:string}[]){
  return saved.flatMap(entry=>{
    const route=guarded(entry.environment);
    return route&&!profiles.some(p=>p.environment===entry.environment)&&saved.filter(s=>s.environment===entry.environment).length===1?
      [{...entry,label:route.label}]:[];
  });
}
export function unavailableProfile(error:unknown){
  return (error as {status?:number;code?:string}|null)?.status===403&&
    (error as {code?:string})?.code==="broker_profile_unavailable";
}

export function adapter(p:Profile) {
  const row = routes.find(([env,provider])=>p.environment===env && provider===p.provider);
  if (!row || p.execution!==false || p.synthetic) return;
  const [environment,,route,validate,oauth] = row;
  const qualification=guarded(environment);
  if(qualification&&p.enabled.some(op=>!(qualification.operations as readonly string[]).includes(op)))return;
  const delta = validate === validators.DeltaIndiaRead;
  const crypto = delta || validate === validators.CryptoRead;
  const access = crypto && !delta ? "testnet" : environment==="dhan-sandbox" ? "sandbox" : "production-read";
  if (p.access!==access || p.mode!==(access==="production-read"?"READ_ONLY":"SANDBOX")) return;
  const observation = delta ? validators.DeltaIndiaObservation : crypto ? validators.CryptoObservation :
    environment==="groww-read" ? validators.GrowwObservation : environment==="breeze-read" ? validators.BreezeObservation :
    validators.BrokerObservation;
  return {environment,route,validate,oauth,crypto,delta,observation};
}
export function connected(p:Profile,now=Date.now()) {
  return !!adapter(p) && p.connection==="connected" && !!p.enabled.length && (p.expiresAt??0)>now;
}
export function supports(p:Profile,resource:Read["resource"]) {
  if (guarded(p.environment))return !!adapter(p)&&resource==="account"&&p.enabled.includes("balances");
  if (resource==="account") return p.enabled.includes("balances");
  return p.enabled.includes(resource==="quote"?"quotes":resource);
}
export function oauthDestination(p:Profile,value:unknown,origin:string) {
  const endpoint=adapter(p)?.oauth;
  if(!endpoint||!value||typeof value!=="object"||typeof Reflect.get(value,"authorizationUrl")!=="string")return;
  const url=new URL(Reflect.get(value,"authorizationUrl"));
  if(url.origin+url.pathname!==endpoint||url.username||url.password||url.hash)return;
  const params=url.searchParams;
  if(p.provider==="kite"){
    if(params.getAll("redirect_params").length!==1)return;
    const state=new URLSearchParams(params.get("redirect_params")!).get("state");
    if(!state)return;
  }else if(!params.get("state")||params.getAll("redirect_uri").length!==1||
    params.get("redirect_uri")!==origin+"/api/v1/broker-connections/"+p.provider+"/callback")return;
  return url.href;
}
export function matchesRead(p:Profile,q:Read,data:Observation){
  if(data.provider!==p.provider||data.environment!==p.environment||q.resource!==data.resource)return false;
  const classified=(c:Models["InstrumentClassification"])=>c.provider===p.provider&&c.environment===p.environment;
  if(data.resource==="search"&&q.resource==="search"){
    if(Array.isArray(data.data))return data.data.every(i=>i.symbol===q.query&&classified(i.classification));
    return data.data.page===Number("page" in q?q.page??1:1)&&data.data.items.every(i=>classified(i.classification));
  }
  if("instrumentId" in q&&"symbol" in data.data&&data.data.symbol!==q.instrumentId)return false;
  if(q.resource==="quote"&&data.resource==="quote"&&"id" in data.data)return data.data.id===q.instrumentId;
  if(q.resource==="history"&&data.resource==="history"&&!Array.isArray(data.data))
    return data.data.resolution===(q.minutes==="60"?"1h":(q.minutes??"5")+"m");
  if(q.resource==="calendar"&&data.resource==="calendar"&&q.date)return data.data.date===q.date;
  return true;
}
export function readError(error:unknown) {
  if(unavailableProfile(error))return "This read-only profile is currently unavailable. Check Integrations; do not enter keys while unavailable.";
  switch((error as {status?:number})?.status){
    case 403:return "Access denied. Verify your account grant and reauthorize in Integrations.";
    case 422:return "Unsupported request. Check the instrument identifier, date and enabled capabilities.";
    case 429:return "Broker rate limit reached. Wait before retrying.";
    default:return "Broker response unavailable or unverified. Check Integrations and retry.";
  }
}
