import {useState,type ReactNode} from "react";
import {BrokerOverlay} from "./broker-overlay";
import {ExternalLink} from "lucide-react";
import type {adapter} from "./broker-read";

// Only local, reviewed destinations. Never derive a link from a directory label,
// a session or an OAuth authorization URL.
type SetupId=NonNullable<ReturnType<typeof adapter>>["environment"]|"upstox-sandbox"|"india-testnet";
type Guide={
  account?:string;
  portal:string;
  action:string;
  steps:string[];
};
const upstox="https://upstox.com/open-demat-account/";
const guides:Record<SetupId,Guide>={
  "upstox-read":{
    account:upstox,portal:"https://account.upstox.com/developer/apps",action:"Developer apps",
    steps:["Open or sign in to your Upstox account. In Developer apps, create an app using the redirect URL under Set up connection. Save your client ID, API key and secret here.",
      "Choose Connect or Reauthorize here and approve access on Upstox."],
  },
  "upstox-sandbox":{
    account:upstox,portal:"https://account.upstox.com/developer/apps#sandbox",action:"Sandbox apps",
    steps:["Sign in to Upstox Developer Apps and choose New Sandbox App for separate API testing.",
      "TradeAstra can’t connect this sandbox yet. Keep sandbox tokens on Upstox."],
  },
  "kite-read":{
    account:"https://signup.zerodha.com/",portal:"https://developers.kite.trade/apps",action:"Kite API keys",
    steps:["Use a Zerodha trading account. Register a Kite Connect app with the redirect URL shown here and save your client ID, API key and secret.",
      "Choose Connect or Reauthorize here and complete the Kite login."],
  },
  "dhan-read":{
    account:"https://dhan.co/open-demat-account/",portal:"https://web.dhan.co/",action:"Get token on Dhan",
    steps:["Sign in to Dhan Web and open My Profile → DhanHQ Trading APIs to generate an access token.",
      "Save your own client ID and token under Set up connection. Once configured, choose Connect or Reauthorize here."],
  },
  "dhan-sandbox":{
    portal:"https://cloud.dhanhq.co/",action:"Open Dhan Cloud",
    steps:["Sign in to Dhan Cloud and open Sandbox for your test client ID and access token. Never use a production token.",
      "Save your sandbox client ID and token here, then choose Connect or Reauthorize."],
  },
  "angel-read":{
    account:"https://www.angelone.in/open-demat-account",portal:"https://smartapi.angelone.in/apps",action:"SmartAPI keys",
    steps:["Sign in to SmartAPI to manage your app and API key. A key alone won’t link your account.",
      "Save your SmartAPI key, session and feed tokens and registered network details here, then choose Connect or Reauthorize here."],
  },
  "fyers-read":{
    account:"https://fyers.in/open-demat-account/",portal:"https://fyers.in/web/api-dashboard/user-apps",action:"API dashboard",
    steps:["Open or sign in to your FYERS account. Create a non-trading app with the redirect URL shown here and save your client ID, app ID and secret.",
      "Choose Connect or Reauthorize here and approve access on FYERS."],
  },
  "bybit-testnet":{
    account:"https://testnet.bybit.com/en/register",portal:"https://testnet.bybit.com/app/user/api-management",action:"Create testnet key",
    steps:["Register on Bybit Testnet and create a system-generated HMAC key with read-only permissions.",
      "Save the testnet UID, key and secret here. Then choose Connect or Reauthorize."],
  },
  "binance-spot-testnet":{
    portal:"https://testnet.binance.vision/",action:"Create Spot testnet key",
    steps:["Sign in with GitHub on the Binance Spot Test Network and generate an HMAC key for that test account.",
      "Save the Spot testnet UID, key and secret here, then choose Connect. Never reuse a Futures Demo or production key."],
  },
  "binance-usdm-demo":{
    portal:"https://demo.binance.com/en/my/settings/api-management",action:"Create demo key",
    steps:["Sign in on Binance Demo Trading and open API Management. Create a system-generated HMAC key for USD-M demo reads.",
      "Save the demo account alias, key and secret here, then choose Connect. Never reuse a Spot Test Network or production key."],
  },
  "groww-read":{
    account:"https://groww.in/",portal:"https://groww.in/user/profile/trading-apis",action:"Groww Trading APIs",
    steps:["Sign in to Groww and find your unique client code (UCC). Check your Trading API subscription and any applicable fees.",
      "Under Trading APIs, choose Generate API keys → Access Token. Use a dedicated token and the minimum permissions available.",
      "Save your UCC and access token here, then choose Connect. Replace the token after the daily 6 AM IST reset to reconnect."],
  },
  "breeze-read":{
    account:"https://www.icicidirect.com/",portal:"https://api.icicidirect.com/apiuser/home",action:"Breeze apps",
    steps:["Sign in to ICICI Direct and register a Breeze app. Keep its API key and secret private.",
      "In View Apps, generate today’s session key for that app. Complete sign-in only on ICICI Direct.",
      "Save your ICICI Direct user ID, API key, secret and API session key here. Choose Connect. Replace the session key after midnight IST."],
  },
  "india-production":{
    account:"https://www.delta.exchange/",portal:"https://www.delta.exchange/app/account/manageapikeys",action:"Create read-only key",
    steps:["Sign in to Delta Exchange India and note the numeric user ID for this account.",
      "In API Management, create a separate production key. Leave Trading disabled. If you restrict access by IP, allow the TradeAstra server’s outbound IP.",
      "Choose Set up connection, enter your user ID, API key and secret, and set an access expiry. Save securely, then choose Connect.",
      "Choose Use workspace to view balances and open positions. This connection cannot place or cancel orders."],
  },
  "india-testnet":{
    account:"https://demo.delta.exchange/",portal:"https://demo.delta.exchange/app/account/manageapikeys",action:"Create demo key",
    steps:["Create or sign in to a Delta Exchange India demo account. In API Management, create a key for that demo account only.",
      "Once authorized, enter the TESTNET key and secret in the connection form and choose Verify & connect TESTNET. Never enter production keys."],
  },
};

export function SetupGuide({label,children}:{label:string;children:ReactNode}){
 const [open,setOpen]=useState(false);
 return <BrokerOverlay open={open} onOpenChange={setOpen} trigger="Setup guide" triggerAriaLabel={"Setup guide for "+label} title={"Setup guide for "+label}
  description="Review the instructions before connecting. Opening this guide changes nothing.">{children}</BrokerOverlay>;
}

export function BrokerSetup({id,label,blocked=false}:{id:SetupId;label:string;blocked?:boolean}){
  const guide=guides[id];
  const link=(url:string,text:string)=><a href={url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"
    aria-label={text+" · "+label+" (opens in a new tab)"}>{text}<ExternalLink size={13} aria-hidden="true"/></a>;
  return <div className="broker-setup">
    <div className="broker-resources">
      {guide.account&&link(guide.account,id==="india-testnet"?"Open demo account":id==="bybit-testnet"?"Open test account":"Open account")}
      {link(guide.portal,guide.action)}
    </div>
    <SetupGuide label={label}>
      {blocked&&<p>This session cannot link a Delta TESTNET account. Switch to your personal workspace to check your access.</p>}
      <ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>
    </SetupGuide>
  </div>;
}
