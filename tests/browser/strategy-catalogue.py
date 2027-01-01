"""Keyboard, layout, selection and honest evidence states with isolated strategy fixtures."""
import json
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

bundle = json.loads(subprocess.check_output(["node", "--input-type=module"], text=True, input=r"""
import {build} from "esbuild";
const result=await build({bundle:true,write:false,outfile:"catalogue.js",jsx:"automatic",
 define:{"import.meta.env":JSON.stringify({VITE_B15_STANDARD:"1",VITE_B04_SESSION_API:"1"}),"process.env.NODE_ENV":'"production"'},
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import {useState} from "react";
 import "./client/src/components/terminal/tokens.css";
 import "./client/src/components/terminal/standard.css";
 import "./client/src/components/terminal/desk.css";
 import "./client/src/session/workspaces.css";
 import "./client/src/session/bots.css";
 import {StrategyCatalogue} from "./client/src/session/insights";
 import {lookbacks,periodStart} from "./client/src/session/strategy-backtests-model";
 const root=createRoot(document.querySelector("main"));
 const items=(window.mode==="testnet"?["Trend Rider","Channel Breaker","Volatility Shield","Range Master"]:["Trend Rider","Channel Breaker"]).map((label,i)=>({
   label,id:"TA-00"+(i+1)+".futures@1",frames:["1m","5m","15m","1h","4h","1d"],instruments:["ETHUSD","BTCUSD"]
 }));
 const experimental=[["grid","Grid Bot"],["donchian","Donchian Breakout"],["bands","Bollinger Re-entry"]];
 if(window.mode==="testnet")for(const [key,label] of experimental)items.push({...items[0],id:key+".futures@1",label});
 const strategies=["TA-001.futures@1","TA-002.futures@1","TA-003.futures@1","TA-004.futures@1",...experimental.map(([id])=>id+".futures@1")];
 const cut="2026-12-30T00:00:00.000Z";
 const board={source:{kind:"synthetic-lab",label:"Synthetic LAB scenario",instrument:"LAB-USD",frame:"1d",
    version:"strategy-lab.1",feeBpsPerSide:8,positionUnits:3},
    status:"ready",cut,lastSuccess:"2026-12-30T00:01:00.000Z",nextRefresh:"2026-12-31T00:00:00.000Z",modelHash:"a".repeat(64),
    marketHistory:{available:false,reason:"historical_source_rights_required"},
    periods:lookbacks.map(({id},i)=>{
      const start=new Date(periodStart(id,cut)).toISOString();
      return {id,start,end:cut,bars:(Date.parse(cut)-Date.parse(start))/86400000,warmupBars:22,dataHash:"b".repeat(64),
        results:[...strategies.map((strategyId,j)=>({mode:"TESTNET",strategyId,status:"ready",netPct:i===0&&j===0?"0.00":String((j%2?-1:1)*(i+1))+".25",
          drawdownPct:i===0&&j===0?"0.00":"2.50",fills:i===0&&j===0?0:3+j,reason:null})),
          ...strategies.slice(0,4).map(strategyId=>({mode:"PAPER",strategyId,status:"unavailable",netPct:null,drawdownPct:null,fills:null,reason:"unsupported_strategy_mode"}))]};
    })};
 let state={kind:"board",board,refreshing:false}, ready=true;
 function FixtureCatalogue(){
   const [period,selectPeriod]=useState("1m");
   return <StrategyCatalogue items={items} mode={window.mode} ready={ready} state={state} period={period}
     selectPeriod={selectPeriod} retry={()=>{window.retried=(window.retried??0)+1}}/>;
 }
 window.revise=()=>{items[0]={...items[0],id:"TA-001.futures@2"};window.draw(true)};
 window.restore=()=>{items[0]={...items[0],id:"TA-001.futures@1"};window.draw(true)};
 window.draw=value=>{ready=value;root.render(<FixtureCatalogue/>)};
 window.fixtureStatus=kind=>{
  state=["loading","denied","unavailable","error"].includes(kind)?{kind}:
   {kind:"board",refreshing:false,board:["warming","disabled"].includes(kind)?{...board,status:kind,cut:null,lastSuccess:null,modelHash:null,periods:[]}:{...board,status:kind}};
  window.draw(true);
 };
 window.missing=()=>{
   state={kind:"board",refreshing:false,board:{...board,periods:board.periods.map(p=>p.id==="1m"?{...p,
      results:p.results.map(r=>r.strategyId===strategies[0]&&r.mode==="TESTNET"?{...r,status:"unavailable",netPct:null,drawdownPct:null,fills:null,reason:"insufficient_history"}:r)
    }:p)}};
   window.draw(true);
 };
 window.draw(true);
 `}});
console.log(JSON.stringify(Object.fromEntries(result.outputFiles.map(f=>[f.path.split(".").pop(),f.text]))));
"""))

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox"])
    for width,mode in [(1920,"testnet"),(1440,"testnet"),(1280,"testnet"),(390,"testnet"),(390,"paper")]:
        page=browser.new_page(viewport={"width":width,"height":900},reduced_motion="reduce")
        errors, writes=[],[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        def route(r):
            if r.request.method!="GET":
                writes.append(r.request.method);return r.abort()
            r.fulfill(body='<div class="terminal-shell atlas" style="display:block"><main class="ws-route"></main></div>',content_type="text/html")
        page.route("**/*",route)
        page.goto("https://terminal.invalid/strategies")
        page.add_style_tag(content=bundle["css"])
        page.evaluate("mode => window.mode=mode",mode)
        page.evaluate(bundle["js"])
        cards=page.get_by_role("article")
        expect(cards).to_have_count(7 if mode=="testnet" else 2)
        picker=page.get_by_role("combobox",name="Backtest lookback period")
        expect(picker).to_have_value("1m")
        assert picker.locator("option").all_text_contents()==["15 days","1 month","3 months","6 months","1 year","3 years","5 years"]
        panel=page.get_by_role("region",name="Strategy backtest comparison")
        expect(panel.get_by_text("Daily strategy simulation")).to_be_visible()
        expect(panel.get_by_text("LAB-USD · Daily UTC")).to_be_visible()
        expect(panel.get_by_text("Choose Historical backtest to check for approved market archives",exact=False)).to_be_visible()
        expect(panel.get_by_text("30 Dec 2026 · 00:01 UTC")).to_be_visible()
        expect(panel.get_by_text("Next daily cut: 31 Dec 2026 · 00:00 UTC")).to_be_visible()
        assert "Binance" not in page.locator("main").inner_text()
        if mode=="testnet":
            for key,label in [("grid","Grid Bot"),("donchian","Donchian Breakout"),("bands","Bollinger Re-entry")]:
                card=cards.filter(has=page.get_by_role("heading",name=label,exact=True))
                expect(card.get_by_text("Experimental",exact=False)).to_be_visible()
                expect(card.get_by_role("link")).to_have_attribute("href",f"/Automation-page?strategy={key}.futures%401")
            expect(page.get_by_text("Each level adds exposure",exact=False)).to_be_visible()
        else:
            expect(page.get_by_text("Grid Bot")).to_have_count(0)
        assert "TA-00" not in page.locator("main").inner_text()
        expect(cards.nth(1).get_by_role("link")).to_have_attribute("href","/Automation-page?strategy=TA-002.futures%401")
        # Native select supports keyboard and preserves focus while changing the cards.
        picker.focus();picker.press("Home");picker.press("Enter")
        expect(picker).to_have_value("15d")
        expect(picker).to_be_focused()
        for index,lookback in enumerate(["15d","1m","3m","6m","1y","3y","5y"]):
            picker.select_option(lookback)
            expect(picker).to_have_value(lookback)
            if mode=="testnet":
                first=cards.first
                expect(first.get_by_test_id("strategy-net-return")).to_have_text("0.00%" if index==0 else f"+{index+1}.25%")
                expect(cards.nth(1).get_by_test_id("strategy-net-return")).to_have_text(f"-{index+1}.25%")
                expect(first.get_by_text("Fills",exact=True)).to_be_visible()
                if index==0:expect(first.locator(".daily-return-metrics dd").nth(2)).to_have_text("0")
                else:expect(first.locator(".daily-return-metrics dd").nth(2)).to_have_text("3")
            else:
                expect(cards.first.get_by_text("No compatible simulation for this strategy and execution mode yet.")).to_be_visible()
                expect(cards.locator("dd[data-sign]")).to_have_count(0)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        panel.get_by_text("How to read results").click()
        expect(panel.get_by_text("Dates represent the scenario calendar",exact=False)).to_be_visible()
        expect(panel.get_by_text("Funding, borrowing, margin, liquidation",exact=False)).to_be_visible()
        panel.get_by_text("How to read results").click()
        expect(page.get_by_role("button",name="Grid")).to_have_attribute("aria-pressed","true")
        if width>900:
            # Compare in a single frame while the disclosure closes.
            assert cards.evaluate_all("cards=>cards[0].getBoundingClientRect().y===cards[1].getBoundingClientRect().y")
        summary=cards.first.locator("summary")
        expect(summary).to_have_text("Eligible instruments (2)")
        expect(cards.first.get_by_text("ETHUSD",exact=False)).to_be_hidden()
        summary.press("Enter")
        page.get_by_role("button",name="List").click()
        expect(cards.first.get_by_text("ETHUSD",exact=False)).to_be_visible()
        expect(cards.last.get_by_text("ETHUSD",exact=False)).to_be_hidden()
        assert cards.last.bounding_box()["y"]>cards.first.bounding_box()["y"]
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.evaluate("localStorage.getItem('tradeastra.strategies.view')")=="list"
        assert page.evaluate("localStorage.getItem('tradeastra.automation.view')") is None
        page.evaluate("draw(true)")
        expect(picker).to_have_value("5y")
        expect(cards.first.get_by_text("ETHUSD",exact=False)).to_be_visible()
        summary.press("Space")
        expect(cards.first.get_by_text("ETHUSD",exact=False)).to_be_hidden()
        page.get_by_role("button",name="Grid").click()
        page.evaluate("draw(false)")
        expect(cards.get_by_role("link")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if mode=="testnet":
            page.evaluate("fixtureStatus('stale')")
            expect(panel.get_by_text("Daily refresh is overdue",exact=False)).to_be_visible()
            expect(cards.first.get_by_text("Prior run")).to_be_visible()
            expect(cards.first.get_by_test_id("strategy-net-return")).to_be_visible()
            page.evaluate("fixtureStatus('degraded')")
            expect(panel.get_by_text("Refresh failed",exact=False)).to_be_visible()
            expect(cards.first.get_by_test_id("strategy-net-return")).to_be_visible()
        for status,label in [("loading","Reading the published"),("warming","scheduler is preparing"),("disabled","simulation is disabled"),
                             ("error","evidence could not be read"),("denied","require catalogue read access"),("unavailable","not available on this deployment")]:
            page.evaluate("status=>window.fixtureStatus(status)",status)
            expect(panel.get_by_text(label,exact=False)).to_be_visible()
            expect(cards.locator("dd[data-sign]")).to_have_count(0)
            expect(cards.first.get_by_text("Pending" if status in ["loading","warming"] else "Unavailable",exact=True)).to_be_visible()
        page.evaluate("fixtureStatus('error')")
        panel.get_by_role("button",name="Retry").click()
        assert page.evaluate("window.retried")==1
        page.evaluate("fixtureStatus('ready')")
        picker.select_option("1m")
        if mode=="testnet":
            page.evaluate("missing()")
            expect(cards.first.get_by_text("Not enough qualified history for this window.")).to_be_visible()
            expect(cards.first.locator("dd[data-sign]")).to_have_count(0)
            expect(cards.nth(1).locator("dd[data-sign]")).to_have_count(1)
            page.evaluate("fixtureStatus('ready')")
            page.evaluate("revise()")
            expect(cards.first.get_by_text("No compatible simulation for this strategy and execution mode yet.")).to_be_visible()
            expect(cards.first.locator("dd[data-sign]")).to_have_count(0)
        assert not errors,errors
        assert not writes,writes
        print(f"{mode} {width}px passed")
        if os.environ.get("TA_STRATEGY_SHOTS"):
            Path(os.environ["TA_STRATEGY_SHOTS"]).mkdir(exist_ok=True,parents=True)
            page.evaluate("fixtureStatus('ready')")
            page.evaluate("restore()")
            page.screenshot(path=str(Path(os.environ["TA_STRATEGY_SHOTS"])/f"{mode}-{width}.png"),full_page=True)
        page.close()
    browser.close()
