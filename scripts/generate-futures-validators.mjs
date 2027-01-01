// Resolve all tooling through the pinned producer checkout.
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";

const root=resolve(process.argv[2]);
const producer=createRequire(root+"/package.json");
const bytes=readFileSync(root+"/contracts/futures-v1/openapi.json");
const digest=createHash("sha256").update(bytes).digest("hex");
if(digest!==JSON.parse(readFileSync("futures-contract-lock.json")).digest) throw Error("Futures contract digest mismatch");
const ajv=new (producer("ajv/dist/2020"))({strict:false,code:{source:true,esm:true}});
producer("ajv-formats")(ajv);
const schemaId="urn:tradeastra:contracts:futures:1";
ajv.addSchema({$id:schemaId,components:JSON.parse(bytes).components});
const names=["HistoryCatalogue","HistoryResponse","AstraQuestion","AstraAnswer","BrokerDirectory","BrokerObservation","CryptoObservation","GrowwRead","GrowwObservation","BreezeRead","BreezeObservation","DeltaIndiaRead","DeltaIndiaObservation","BrokerRead","KiteRead","DhanRead","DhanSandboxRead","AngelRead","FyersRead","CryptoRead","MarketIntelligence","BrokerBotBoard","ExpertPickBoard","LabReplayBoard","MarketPickBoard","MarketPickSettings","WorkspaceProfileSettings","WorkspaceProfileResult","ExpertPickCommand","BotBoard","MultiMarketBotBoard","BotReply","Catalogue","Metadata","Resources","Portfolio","Status","Result","FillPage","AuditPage","ScenarioPage","BrokerCatalogue","BrokerStatus","Preview","Receipt","TestnetEnrollRequest","TestnetKeyIdentifier","TestnetBrokerStatus","TestnetPerformance","TestnetPerformanceValue","TestnetBotReport","TestnetBotBoard","TestnetBotCommand","TestnetBotReply","TestnetLifecycle","TestnetReconciliationPreview","TestnetRetirementReceipt","TestnetArchiveRequest","TestnetDeleteRequest","TestnetPreviewRequest","TestnetConfirmRequest","TestnetDiscovery","StrategyBacktestBoard","DiscoveryPickBoard","TestnetPositionPnlEvidence","TradeAstraPickBoard","TradeAstraPickConfidence","TestnetResumePreview","TradeAstraIntelligenceHistory","TradeAstraSpotBoard","TradeAstraSpotCoverage","TradeAstraSpotInstrument","TradeAstraSpotObservation","NotificationFilter","NotificationCommand","NotificationPage"];
for(const name of names) ajv.addSchema({$ref:schemaId+"#/components/schemas/"+name},name);
const source=producer("ajv/dist/standalone").default(ajv,Object.fromEntries(names.map(name=>[name,name])));
const bundled=await producer("esbuild").build({stdin:{contents:source,resolveDir:root},bundle:true,format:"esm",minify:true,write:false,logLevel:"silent"});
const target="client/src/api/futures-validated.generated";
writeFileSync(target+".js","// Generated futures extension checks. See scripts/generate-futures-validators.mjs.\n"+bundled.outputFiles[0].text);
writeFileSync(target+".d.ts",'import type {components} from "./futures.generated";\n'+
    names.map(name=>'export function '+name+'(value: unknown): value is components["schemas"]["'+name+'"];').join('\n')+'\n');
