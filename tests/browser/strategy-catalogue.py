"""Keyboard, layout and configuration checks with isolated strategy fixtures."""
import json
import subprocess
from playwright.sync_api import sync_playwright, expect

bundle = json.loads(subprocess.check_output(["node", "--input-type=module"], text=True, input=r"""
import {build} from "esbuild";
const result=await build({bundle:true,write:false,outfile:"catalogue.js",jsx:"automatic",
 define:{"import.meta.env":JSON.stringify({VITE_B15_STANDARD:"1",VITE_B04_SESSION_API:"1"}),"process.env.NODE_ENV":'"production"'},
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import "./client/src/components/terminal/tokens.css";
 import "./client/src/components/terminal/standard.css";
 import "./client/src/components/terminal/desk.css";
 import "./client/src/session/workspaces.css";
 import "./client/src/session/bots.css";
 import {Strategies} from "./client/src/session/insights";
 const root=createRoot(document.querySelector("main"));
 const items=(window.mode==="testnet"?["Trend Rider","Channel Breaker","Volatility Shield","Range Master"]:["Trend Rider","Channel Breaker"]).map((label,i)=>({
   label,id:"TA-00"+(i+1)+".futures@1",frames:["1m","5m","15m","1h","4h","1d"],instruments:["ETHUSD","BTCUSD"]
 }));
 if(window.mode==="testnet")for(const [key,label] of [["grid","Grid Bot"],["donchian","Donchian Breakout"],["bands","Bollinger Re-entry"]]){
    items.push({...items[0],id:key+".futures@1",label});
 }
 window.revise=()=>{items[0]={...items[0],id:"TA-001.futures@2"};window.draw(true)};
 window.draw=ready=>root.render(<Strategies items={items} mode={window.mode} ready={ready}/>);
 window.draw(true);
 `}});
console.log(JSON.stringify(Object.fromEntries(result.outputFiles.map(f=>[f.path.split(".").pop(),f.text]))));
"""))

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    for width, mode in [(1440, "testnet"), (390, "testnet"), (390, "paper")]:
        page = browser.new_page(viewport={"width": width, "height": 900})
        page.on("pageerror", lambda error: print(error))
        page.route("**/*", lambda r: r.fulfill(body='<div class="terminal-shell atlas" style="display:block"><main class="ws-route"></main></div>', content_type="text/html"))
        page.goto("https://terminal.invalid/strategies")
        page.add_style_tag(content=bundle["css"])
        page.evaluate("mode => window.mode=mode", mode)
        page.evaluate(bundle["js"])
        cards = page.get_by_role("article")
        expect(cards).to_have_count(7 if mode=="testnet" else 2)
        picker=page.get_by_role("combobox", name="Backtest market")
        if mode=="testnet":
            expect(picker).to_have_value("Crypto")
            expect(page.get_by_text("31 Oct – 29 Dec 2026 · Daily UTC · Binance spot prices")).to_be_visible()
            for label,btc,eth in [("Trend Rider","+19.68%","+9.31%"),("Grid Bot","−0.54%","−0.75%"),
                                  ("Donchian Breakout","+5.81%","+4.15%"),("Bollinger Re-entry","+1.74%","+1.40%")]:
                row=cards.filter(has=page.get_by_role("heading",name=label,exact=True))
                expect(row.locator("dt")).to_have_text(["BTC","ETH"])
                expect(row.locator("dd[data-sign]")).to_have_text([btc,eth])
            expect(cards.filter(has_text="Grid Bot").get_by_text("0.94% drawdown · 2 fills")).to_be_visible()
            page.get_by_text("How to read results").click()
            expect(page.get_by_text("Costs are 0.08%",exact=False)).to_be_visible()
            page.get_by_text("How to read results").click()
            for key,label in [("grid","Grid Bot"),("donchian","Donchian Breakout"),("bands","Bollinger Re-entry")]:
                card=cards.filter(has=page.get_by_role("heading",name=label,exact=True))
                expect(card.get_by_text("Experimental",exact=False)).to_be_visible()
                expect(card.get_by_role("link")).to_have_attribute("href",f"/Automation-page?strategy={key}.futures%401")
            expect(page.get_by_text("Each level adds exposure",exact=False)).to_be_visible()
        else:
            expect(page.get_by_text("Grid Bot")).to_have_count(0)
            expect(picker).to_have_count(0)
            expect(page.locator(".strategy-returns")).to_have_count(0)
        assert "TA-00" not in page.locator("main").inner_text()
        expect(cards.nth(1).get_by_role("link")).to_have_attribute("href", "/Automation-page?strategy=TA-002.futures%401")
        expect(page.get_by_role("button", name="Grid")).to_have_attribute("aria-pressed", "true")
        if width > 900:
            assert cards.first.bounding_box()["y"] == cards.nth(1).bounding_box()["y"]
        summary = cards.first.locator("summary")
        expect(summary).to_have_text("Eligible instruments (2)")
        expect(cards.first.get_by_text("ETHUSD", exact=False)).to_be_hidden()
        summary.press("Enter")
        page.get_by_role("button", name="List").click()
        expect(cards.first.get_by_text("ETHUSD", exact=False)).to_be_visible()
        expect(cards.last.get_by_text("ETHUSD", exact=False)).to_be_hidden()
        assert cards.last.bounding_box()["y"] > cards.first.bounding_box()["y"]
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.evaluate("localStorage.getItem('tradeastra.strategies.view')") == "list"
        assert page.evaluate("localStorage.getItem('tradeastra.automation.view')") is None
        if mode=="testnet":
            for market,symbols in [("Metals",["XAU","XAG"]),("Energy",["CL","BZ"]),("Equities",["NVDA","TSLA"]),
                                   ("ETFs",["SPY","QQQ"]),("Crypto indices",["BTCDOM","ALL"]),("Forex",["USD/BRL"])]:
                picker.select_option(market)
                expect(cards.first.locator("dt")).to_have_text(symbols)
                expect(cards.locator("dd[data-sign]")).to_have_count(7*len(symbols))
                expect(page.get_by_text("Binance perpetual",exact=False).first).to_be_visible()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.evaluate("draw(true)")
            expect(picker).to_have_value("Forex")
            expect(cards.first.get_by_text("ETHUSD",exact=False)).to_be_visible()
        summary.press("Space")
        expect(cards.first.get_by_text("ETHUSD", exact=False)).to_be_hidden()
        page.get_by_role("button", name="Grid").click()
        page.evaluate("draw(false)")
        expect(cards.get_by_role("link")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if mode=="testnet":
            page.evaluate("revise()")
            expect(cards.first.get_by_text("Backtest unavailable for this version.")).to_be_visible()
            expect(cards.first.locator("dd[data-sign]")).to_have_count(0)
        print(f"{mode} {width}px passed")
        page.close()
    browser.close()
