"""Risk Guardian wallet and alert layout."""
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
 import "./client/src/session/futures/terminal.css";
 import "./client/src/session/bots.css";
 import {Insights} from "./client/src/session/insights";
 const root=createRoot(document.body);
 window.draw=(n,mode="mixed")=>root.render(<Insights route="/risk" board={{items:[]}} rows={[]} complete
  entries={Array.from({length:n},(_,i)=>({issue:true,id:String(i),instrument:"BTCUSD",state:"Risk halted"}))}
  account={{fills:[],positions:[],orders:[],balances:mode==="empty"?[]:mode==="uncalculable"?[{asset:"BTC",balance:"0",blockedMargin:"5"}]:[{asset:"USD",blockedMargin:"0",balance:"80"},{asset:"BTC",balance:"0",blockedMargin:"5"},{asset:"ETH",balance:"4",blockedMargin:"1"},{asset:"INR",balance:"100",blockedMargin:"0"}]}}/>);
 window.draw(10);
 `}});
console.log(JSON.stringify(Object.fromEntries(result.outputFiles.map(f=>[f.path.split(".").pop(),f.text]))));
"""))

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox"])
    for width in (1440,390):
        page=browser.new_page(viewport=dict(width=width,height=900))
        page.on("pageerror",lambda e:print(str(e)[:120]))
        page.add_style_tag(content=bundle["css"])
        page.add_script_tag(content=bundle["js"])
        margin=page.locator(".risk-allocation")
        expect(margin).to_contain_text("0.00%")
        expect(margin).not_to_contain_text("BTC")
        expect(margin).not_to_contain_text("unavailable")
        expect(margin.locator("meter")).to_have_count(1)
        chips=margin.get_by_role("listitem")
        expect(chips).to_have_count(2)
        expect(chips.first).to_contain_text("ETH")
        expect(chips.first).to_contain_text("25.00%")
        expect(chips.last).to_contain_text("0.00%")
        if width>900:
            assert abs(chips.first.bounding_box()["y"]-margin.locator("h2").bounding_box()["y"])<20
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        grid=page.locator(".risk-notices")
        assert margin.bounding_box()["y"]<grid.bounding_box()["y"]
        for count in (10,11,10):
            page.evaluate("n=>draw(n)",count)
            expect(grid.locator("a")).to_have_count(count)
            assert grid.evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ').length")== (2 if width>900 else 1)
            assert grid.evaluate("el=>el.scrollHeight>el.clientHeight")== (count>10)
        page.evaluate('()=>draw(11,"uncalculable")')
        expect(margin).to_have_count(0)
        page.evaluate('()=>draw(11,"empty")')
        expect(margin).to_have_count(0)
        print(width,"passed")
    browser.close()
