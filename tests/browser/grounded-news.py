"""Run from BitbotUI root. Real React Query and panel, deterministic scoped transport."""
import json
import os
import re
import subprocess
import sys
from playwright.sync_api import sync_playwright, expect

bundle = json.loads(subprocess.check_output(["node", "--input-type=module"], text=True, input=r"""
import {build} from "esbuild";
import {resolve} from "node:path";
const result=await build({bundle:true,write:false,alias:{"@":resolve("client/src")},outfile:"news.js",jsx:"automatic",
 define:{"process.env.NODE_ENV":'"production"'},
 plugins:[{name:"fixture",setup(b){
  b.onResolve({filter:/^\.\/provider$/},()=>({path:"provider",namespace:"fixture"}));
  b.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:"export const useSessionFoundation=()=>({workspace:window.workspace,stream:{delivery:{prioritize(){}}}})"}));
  b.onResolve({filter:/^\.\/ticker$/},()=>({path:"ticker",namespace:"quotes"}));
  b.onLoad({filter:/.*/,namespace:"quotes"},()=>({contents:`
    export const useQuoteTime=()=>Date.now();
    export const useQuotes=()=>({isSuccess:true,data:{quotes:["ETHUSD","BTCUSD"].map(symbol=>({symbol,price:"120",at:Date.now(),volume:null,change:null}))}});
  `}));
 }}],
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import {QueryClient,QueryClientProvider} from "@tanstack/react-query";
 import "./client/src/components/terminal/tokens.css";
 import "./client/src/components/terminal/standard.css";
 import "./client/src/session/workspaces.css";
 import "./client/src/session/market-view.css";
 import {TerminalThemeProvider,useTerminalTheme} from "./client/src/components/terminal/theme";
 function ThemeSwitch(){
  window.setTestTheme=useTerminalTheme().setTheme;
  return null;
 }
 import {TerminalShell} from "./client/src/components/terminal/shell";
 import MarketView from "./client/src/session/market-view";
 import {marketNewsScope,marketNewsPreferenceKey,newsPreference} from "./client/src/session/market-news-navigation";
 import {useLocation} from "wouter";
 import {MarketIntelligence} from "./client/src/session/market-intelligence";
 const root=createRoot(document.querySelector("main"));
 const client=new QueryClient();
 window.requests=0;
 window.reads=0;
 window.leave=()=>root.render(null);
 window.refresh=()=>client.invalidateQueries();
 window.cached=()=>JSON.stringify(client.getQueryCache().getAll().map(q=>q.state.data));
 const answer="Ethereum · first line.\\nSecond line <b>plain</b>.";
 window.workspace={
  snapshot:()=>({session:{userId:window.member||"member",tenantId:window.tenant||"t1",sessionRevision:window.revisionId||2,expiresAt:"fixture",permissions:["account.read"]}}),
  marketBars:async()=>({bars:[]}),
  viewKey:k=>[k,window.scope],
  async getMarketIntelligence(q,signal,display){
   const explicit=!!display;
   if(!explicit){if(q.availability!=="v2")throw Error("need availability details");window.reads++;}
   if(explicit){if(display!=="google-search-v2")throw Error("wrong display header");window.requests++;}
   window.lastFrame=q.frame;
   const direction=q.frame==="1h"?-1:1;
   const result={revision:window.instrumentRevision||"1",asOf:Date.now(),technicalState:"fresh",
    technical:{classification:direction===1?"Bullish":"Bearish",observedAt:Date.now(),neutral:1,bullish:direction===1?3:1,bearish:direction===1?1:3,
      votes:{ema10vs40:direction,closeVsEma40:direction,change1:-direction,momentum20:direction,channel20:0}},
    news:{state:"unavailable",items:[]},availability:{news:"grounding_display_required",ai:window.denied?"permission_denied":null}};
   if(!explicit && window.holdRead)await new Promise(resolve=>window.finishRead=resolve);
   if(!explicit && window.forbidRead)throw Object.assign(new Error("permission denied"),{status:403});
   if(window.articles || (explicit && window.explicitArticles))return {...result,news:{source:"NewsAPI",state:"available",observedAt:Date.now()-(window.observationAge||0),overallSentiment:"neutral",
      items:Array.from({length:8},(_,i)=>({title:"Article "+i,source:"Publisher",publishedAt:new Date(Date.now()-(i===7?window.oldestArticleAge||0:0)).toISOString(),
        url:i?"https://publisher.invalid/"+i:"javascript:alert(1)",summary:"Full details "+i,impact:["high","medium","low",null][i%4]}))}};
   if(window.events){
     const lines=["[Very High] Ethereum network upgrade — Éther","[High] Ethereum fund flows","[Medium] Exchange activity","[Low] Minor update","[Neutral] Routine maintenance","[Unknown] Legacy item [High]"];
     let offset=0;
     const supports=lines.map((line,i)=>{const start=offset;offset+=new TextEncoder().encode(line).length+1;return {start,end:offset-1,indices:[i]}});
     return {...result,news:{state:"available",observedAt:Date.now(),source:"gemini",items:[],grounding:{
       mode:"native",text:lines.join("\\n"),supports,suggestionsHtml:'<a href="https://www.google.com/search?q=Ethereum">Search</a>',
       citations:lines.map((_,i)=>({title:i===4?"Other coverage":"Publisher "+i,url:"https://publisher.invalid/"+i,publisher:"publisher.invalid",publishedAt:null}))}}};
   }
   if(!explicit)return result;
   if(window.hold)await new Promise(resolve=>window.release=resolve);
   if(window.reason)return {...result,availability:{news:window.reason}};
   const link='<a href="https://www.google.com/search?q=Ethereum" target="_blank">Search Ethereum</a>';
   return {...result,revision:window.revision||"1",news:{state:"available",source:"gemini",items:[],observedAt:Date.now(),
    grounding:{...(window.native?{mode:"native"}:{}),text:answer,suggestionsHtml:window.unsafe?link+'<a href="https://other.invalid/">Other</a>':
     '<style>div{background:url(https://beacon.invalid/a)}</style><div>'+link+'</div>',
     citations:["First","Second"].map(title=>window.native?{title,url:"https://vertexaisearch.cloud.google.com/grounding-api-redirect/"+title,publisher:"vertexaisearch.cloud.google.com",publishedAt:null}:({title,url:"https://publisher.invalid/"+title,publisher:"publisher.invalid",publishedAt:"2026-01-01T12:00:00Z"})),
     supports:[{start:0,end:window.native?8:new TextEncoder().encode(answer).length,indices:[0,1]}]}}};
  }
 };
 window.render=(symbol="ETHUSD",scope="t1",accountId="a")=>{
  window.scope=scope;
  const choice={mode:"testnet",provider:"delta-india",id:"delta",accountId};
  const preferenceKey=marketNewsPreferenceKey(window.workspace.snapshot(),choice);
  const opening={scope:JSON.stringify([scope,accountId]),preferenceKey,modeAtArrival:newsPreference(preferenceKey)};
  root.render(<TerminalThemeProvider><ThemeSwitch/><QueryClientProvider client={client}><div className="ta-market" style={{gridColumn:"-2 / -1",gridRow:2,overflow:"auto"}}><MarketIntelligence newsOpening={opening} choice={choice} symbol={symbol} frame={window.chartFrame||"5m"}/></div></QueryClientProvider></TerminalThemeProvider>);
 };
 function Navigation(){
  const [path]=useLocation();
  const choice={mode:"testnet",provider:"delta-india",id:"delta",accountId:"a"};
  return <TerminalShell profile="standard" account={{name:"Test"}} marketNewsScope={marketNewsScope(window.workspace.snapshot(),choice)}>
    {path==="/markets"&&<MarketView screen choice={choice}/>}
  </TerminalShell>;
 }
 if(window.integrated)root.render(<QueryClientProvider client={client}><Navigation/></QueryClientProvider>);
 else window.render();
 `}});
console.log(JSON.stringify(Object.fromEntries(result.outputFiles.map(f=>[f.path.split(".").pop(),f.text]))));
"""))

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"), args=["--no-sandbox"])
    for width in (1440, 390):
        context = browser.new_context(viewport={"width": width, "height": 920})
        page = context.new_page()
        page.set_default_timeout(4000)
        loads = []
        def respond(route):
            loads.append(route.request.url)
            route.fulfill(content_type="text/html", body='<main class="terminal-shell atlas"></main>')
        page.route("**/*", respond)
        page.goto("https://terminal.invalid/markets")
        page.add_style_tag(content=bundle["css"])
        page.evaluate(bundle["js"])
        button = page.get_by_role("button", name="Search news")
        expect(button).to_be_visible()
        assert page.evaluate("requests") == 0
        button.focus()
        page.keyboard.press("Enter")
        frame = page.locator("iframe")
        expect(frame).to_be_visible()
        expect(page.locator(".ta-grounded a")).to_have_text(["First", "Second"])
        assert page.locator(".ta-grounded p").text_content() == "Ethereum · first line.\nSecond line <b>plain</b>."
        assert page.locator(".ta-grounded b").count() == 0
        expect(page.locator(".ta-news-panel")).not_to_contain_text("Gemini · Google Search")
        observation=page.locator(".ta-news-observation")
        expect(observation).to_contain_text("AI overview · Google Search · Observed")
        expect(observation).to_contain_text("UTC")
        observed=observation.inner_text()
        original = frame.element_handle()
        child = original.content_frame()
        expect(child.get_by_text("Search Ethereum")).to_be_visible()
        assert child.evaluate("self.origin") == "null"
        assert "allow-scripts" not in frame.get_attribute("sandbox")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        for _ in range(3):
            page.evaluate("refresh()")
        assert original.evaluate("el=>el.isConnected") and page.evaluate("requests") == 1
        expect(observation).to_have_text(observed)
        assert '"grounding":' not in page.evaluate("cached()")
        assert not any("beacon" in url for url in loads)
        page.evaluate("denied=true;refresh()")
        expect(frame).to_have_count(0)
        page.evaluate("denied=false;refresh()")
        for args in ('"BTCUSD"', '"BTCUSD","t2"', '"BTCUSD","t2","b"'):
            button.click()
            expect(frame).to_be_visible()
            page.evaluate("render("+args+")")
            expect(frame).to_have_count(0)
        page.evaluate("native=true")
        button.click()
        expect(frame).to_be_visible()
        expect(page.get_by_text("Publication date unavailable",exact=False)).to_have_count(2)
        expect(page.get_by_text("AI-generated search overview",exact=False)).to_be_visible()
        assert page.locator(".ta-grounded a").first.get_attribute("href").startswith("https://vertexaisearch.cloud.google.com/grounding-api-redirect/")
        page.evaluate("native=false;unsafe=true")
        button.click()
        expect(page.get_by_text("Complete search attribution",exact=False)).to_be_visible()
        page.evaluate("unsafe=false;revision='2'")
        button.click()
        expect(page.get_by_text("Instrument revision changed",exact=False)).to_be_visible()
        page.evaluate("revision='1';hold=true")
        page.get_by_role("button", name="Retry news").click()
        page.evaluate("render('ETHUSD','t3')")
        expect(button).to_be_visible()
        page.evaluate("release()")
        expect(frame).to_have_count(0)
        page.evaluate("hold=false;events=true")
        button.click()
        feed = page.locator(".ta-news-feed")
        badges = feed.locator(".ta-impact")
        # Formatting labels never authorize derivative news cards.
        expect(feed).to_have_count(0)
        assert page.locator(".ta-grounded p").text_content() == (
            "[Very High] Ethereum network upgrade — Éther\n[High] Ethereum fund flows\n[Medium] Exchange activity\n[Low] Minor update\n[Neutral] Routine maintenance\n[Unknown] Legacy item [High]")
        expect(page.locator(".ta-grounded ol a")).to_have_count(6)
        expect(page.locator(".ta-overview p span")).to_have_count(6)
        labels=page.locator(".ta-overview-label")
        expect(labels).to_have_text(["[High]","[Medium]","[Low]","[Neutral]"])
        expect(labels.nth(2)).to_have_css("background-color","rgba(255, 235, 59, 0.6)")
        assert labels.evaluate_all("nodes=>nodes.every(el=>[...el.querySelectorAll('i')].every(i=>getComputedStyle(i).clipPath==='inset(50%)'&&i.getBoundingClientRect().width===1))")
        expect(page.locator(".ta-overview p span").last).to_have_text("[Unknown] Legacy item [High]")
        expect(page.get_by_role("meter")).to_have_count(3)
        assert page.locator(".ws-grid.ta-intelligence").evaluate("""grid=>{
            const [left,right]=Array.from(grid.children, el=>el.getBoundingClientRect());
            return innerWidth>1000 ? left.width>450 && left.top===right.top && left.bottom===right.bottom
                                    : right.top>=left.bottom;
        }""")
        assert frame.evaluate("""el=>{
            const panel = el.closest('.ws-panel');
            const space = panel.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom;
            return Math.abs(space - parseFloat(getComputedStyle(panel).paddingBottom)) < 2 &&
                el.clientHeight <= 54 && el.clientHeight >= 48;
        }""")
        assert page.locator(".ta-sentiment").evaluate("el=>el.scrollWidth<=el.clientWidth")
        # The iframe uses a separate origin. Its wrapper follows the terminal theme,
        # even if the OS preference differs. Changing theme must not call Search.
        count = page.evaluate("requests")
        for theme in ("light","dark"):
            page.evaluate("theme=>window.setTestTheme(theme)",theme)
            expect(frame).to_have_attribute("srcdoc",re.compile("color-scheme:"+theme))
            expect(frame.content_frame.get_by_text("Search",exact=True)).to_be_visible()
            expect(frame.content_frame.locator("html")).to_have_css("color-scheme",theme)
            # Composite the 60%-opaque badge fill over the card's opaque surface;
            # compare the actual foreground color, not just the color token.
            assert labels.evaluate_all(r"""nodes => nodes.every(el => {
                const css=getComputedStyle(el), parse=s=>s.match(/[\d.]+/g).map(Number);
                const fg=parse(css.color), bg=parse(css.backgroundColor), card=parse(getComputedStyle(el.parentElement).backgroundColor);
                const lum=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
                const a=lum(fg), b=lum(bg.slice(0,3).map((v,i)=>v*bg[3]+card[i]*(1-bg[3])));
                return bg[3]===.6 && css.opacity==='1' && (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5 && el.getBoundingClientRect().width<=el.parentElement.clientWidth;
            })""")
        assert page.evaluate("requests") == count
        if "--provenance-labels" in sys.argv:
            print("PASS grounded observation retention, exact original answer, badge contrast and both themes",width)
            context.close()
            continue
        page.get_by_role("button", name="6 sources").click()
        expect(page.get_by_role("heading", name="Cited sources")).to_be_focused()
        assert page.locator(".ta-overview").evaluate("el => el.scrollTop>0")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        expect(page.get_by_role("region", name="Search overview and sources")).to_be_visible()
        assert page.locator(".ta-overview").evaluate("el => el.scrollWidth <= el.clientWidth")
        assert page.locator(".ta-grounded p").text_content().count("\n") == 5
        expect(frame).to_be_visible()
        expect(page.get_by_role("dialog")).to_have_count(0)
        page.evaluate("events=false;articles=true")
        button.click()
        expect(feed.locator("article").first).to_contain_text("Article 0")
        expect(frame).to_have_count(0)
        expect(badges.first).to_have_text("High impact")
        expect(badges.nth(1)).to_have_text("Medium impact")
        expect(badges.nth(2)).to_have_text("Low impact")
        expect(badges.nth(2)).to_have_css("background-color","rgba(255, 235, 59, 0.6)")
        page.wait_for_function("()=>{const e=document.querySelector('.ta-news-feed');return e.scrollHeight>e.clientHeight}")
        expand = feed.locator("article button").first
        expand.click()
        expect(page.get_by_role("dialog")).to_contain_text("Full details 0")
        expect(page.locator("dialog a")).to_have_count(0)
        page.keyboard.press("Escape")
        expect(expand).to_be_focused()
        count = page.evaluate("requests")
        for n in (6,8):
            if badges.count() < n:
                feed.evaluate("e=>e.scrollTop=e.scrollHeight")
                expect(badges).to_have_count(n)
        expect(badges).to_have_count(8)
        assert page.evaluate("requests") == count
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        # Opening Market requests one foreground search, even after reload.
        page.evaluate("articles=false;render()")
        expect(button).to_be_visible()
        button.click()
        expect(frame).to_be_visible()
        page.reload()
        page.evaluate(bundle["js"])
        expect(frame).to_be_visible()
        assert page.evaluate("requests") == 1 and '"grounding":' not in page.evaluate("cached()")
        for _ in range(3):
            page.evaluate("refresh()")
        assert page.evaluate("requests") == 1
        page.evaluate("leave()")
        expect(frame).to_have_count(0)
        # A quote error/remount does not replay the same navigation.
        page.evaluate("render()")
        expect(button).to_be_visible()
        assert page.evaluate("requests") == 1
        page.reload()
        page.evaluate(bundle["js"])
        expect(frame).to_be_visible()
        assert page.evaluate("requests") == 1
        page.evaluate("history.pushState({marketNews:history.state.marketNews},'', '/markets?symbol=BTCUSD');denied=true;render('BTCUSD')")
        expect(frame).to_have_count(0)
        expect(page.get_by_text("Technical sentiment",exact=True)).to_be_visible()
        page.evaluate("denied=false;refresh()")
        expect(button).to_be_visible()
        assert page.evaluate("requests") == 1
        page.evaluate("articles=true;render('ETHUSD','licensed')")
        expect(feed.locator("article").first).to_contain_text("Article 0")
        reads = page.evaluate("reads")
        page.evaluate("leave()")
        expect(feed).to_have_count(0)
        page.evaluate("render('ETHUSD','licensed')")
        expect(feed.locator("article").first).to_contain_text("Article 0")
        assert page.evaluate("reads") == reads and page.evaluate("requests") == 1
        page.evaluate("articles=false;denied=true;render('ETHUSD','other')")
        expect(feed).to_have_count(0)
        expect(button).to_have_count(0)
        assert page.evaluate("reads") == reads + 1
        if width == 1440:
            page.goto("https://terminal.invalid/")
            page.evaluate("window.integrated=true")
            page.evaluate(bundle["js"])
            page.get_by_role("link", name="Markets",exact=True).click()
            expect(frame).to_be_visible()
            assert page.evaluate("requests") == 1
            page.reload()
            page.evaluate("window.integrated=true")
            page.evaluate(bundle["js"])
            expect(frame).to_be_visible()
            assert page.evaluate("requests") == 1
            for index, symbol in enumerate(("BTCUSD","ETHUSD"), 2):
                page.get_by_role("button",name=symbol,exact=True).click()
                page.wait_for_function("n=>requests===n",arg=index)
                expect(frame).to_be_visible()
            selector = page.get_by_label("Sentiment timeframe")
            expect(selector.locator("optgroup")).to_have_count(0)
            displayed = frame.element_handle()
            page.evaluate("holdRead=true")
            selector.select_option("1h")
            page.wait_for_function("typeof finishRead === 'function'")
            assert displayed.evaluate("el=>el.isConnected")
            page.evaluate("holdRead=false;finishRead()")
            expect(page.get_by_role("meter",name="Technical sentiment")).to_have_attribute("aria-valuetext","Bearish")
            assert displayed.evaluate("el=>el.isConnected")
            assert '"grounding":' not in page.evaluate("cached()")
            expect(button).to_be_visible()
            page.evaluate("refresh()")
            assert page.evaluate("requests") == 3
            page.evaluate("instrumentRevision='2';refresh()")
            expect(frame).to_have_count(0)
        # A saved choice works even on a fresh URL with no navigation history.
        def settings(tab, selected, choose=None):
            trigger = tab.get_by_role("button", name="Market settings")
            expect(tab.get_by_text("Automatically load market news", exact=True)).to_have_count(0)
            expect(tab.locator(".ws-panel").get_by_role("button", name="Market settings")).to_have_count(0)
            trigger.click()
            dialog = tab.get_by_role("dialog", name="Market settings")
            expect(dialog).to_be_visible()
            # Wait for Radix autofocus, which establishes the active modal and keyboard scope.
            expect(dialog.get_by_role("button",name="Close market settings")).to_be_focused()
            expect(dialog.get_by_role("group",name="Automatically load market news")).to_be_visible()
            expect(dialog.locator(f'input[value="{selected}"]')).to_be_checked()
            assert dialog.evaluate("el=>el.scrollWidth<=el.clientWidth")
            if choose:
                dialog.locator(f'input[value="{choose}"]').check()
                dialog.get_by_role("button",name="Save settings").click()
            else:
                tab.keyboard.press("Escape")
            expect(dialog).to_have_count(0)
            expect(trigger).to_be_focused()
        def fresh_visit(**flags):
            page.goto("https://terminal.invalid/markets?symbol=ETHUSD")
            page.evaluate("flags=>{history.replaceState(null,''); Object.assign(window,flags)}", flags)
            if flags.get("withoutDocumentEscape"):
                # Simulate a newly reopened Radix layer missing its document capture callback.
                # React's dialog-local keyboard event still follows normal browser propagation.
                page.evaluate("""() => {
                    const add = document.addEventListener.bind(document);
                    document.addEventListener = (type, listener, options) => {
                        if (type === "keydown" && (options === true || options?.capture)) return;
                        add(type, listener, options);
                    };
                }""")
            page.add_style_tag(content=bundle["css"])
            page.evaluate(bundle["js"])

        fresh_visit(withoutDocumentEscape=True)
        settings(page, "navigation")
        assert page.evaluate("requests") == 0
        fresh_visit()
        selector = page.get_by_label("Sentiment timeframe")
        selector.select_option("1h")
        page.wait_for_function("lastFrame==='1h'")
        expect(page.get_by_role("meter",name="Technical sentiment")).to_have_attribute("aria-valuetext","Bearish")
        expect(page.get_by_role("meter",name="Trend")).to_have_attribute("aria-valuetext","Bearish")
        expect(page.get_by_role("meter",name="Momentum")).to_have_attribute("aria-valuetext","Mixed")
        fresh_visit(revisionId=3)
        expect(selector).to_have_value("1h")
        expect(button).to_be_visible()
        assert page.evaluate("lastFrame") == "1h" and page.evaluate("reads") == 1
        page.evaluate("render('BTCUSD','switch','b')")
        expect(selector).to_have_value("chart")
        for flags in ({"member":"other"}, {"tenant":"other"}):
            fresh_visit(**flags)
            expect(selector).to_have_value("chart")
        fresh_visit()
        expect(selector).to_have_value("1h")
        selector.select_option("chart")
        fresh_visit(chartFrame="15m")
        expect(selector).to_have_value("chart")
        expect(button).to_be_visible()
        assert page.evaluate("lastFrame") == "15m"
        settings(page, "navigation")
        assert page.evaluate("requests") == 0
        page.get_by_role("button", name="Market settings").click()
        page.get_by_role("radio", name="Every visit and reload").check()
        page.get_by_role("button", name="Cancel").click()
        expect(page.get_by_role("dialog",name="Market settings")).to_have_count(0)
        expect(page.get_by_role("button",name="Market settings")).to_be_focused()
        settings(page, "navigation")
        assert page.evaluate("requests") == 0
        other = page.context.new_page()
        other.route("**/*", respond)
        other.goto("https://terminal.invalid/markets")
        other.evaluate(bundle["js"])
        settings(other, "navigation")
        other.get_by_role("button", name="Market settings").click()
        other.get_by_role("radio", name="Manual only").check()
        page.bring_to_front()
        settings(page, "navigation", "on")
        expect(frame).to_be_visible()
        settings(page, "on")
        assert page.evaluate("requests") == 1
        assert page.evaluate("Object.entries(localStorage).filter(([k])=>k.includes('ta.market-news.')).map(([,v])=>v)") == ["on"]
        assert page.evaluate("!JSON.stringify(localStorage).includes('Ethereum')")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        expect(other.get_by_role("alert")).to_contain_text("changed in another tab")
        expect(other.get_by_role("radio", name="Manual only")).to_be_checked()
        expect(other.get_by_role("button", name="Save settings")).to_be_disabled()
        other.bring_to_front()
        other.keyboard.press("Escape")
        expect(other.get_by_role("dialog", name="Market settings")).to_have_count(0)
        expect(other.get_by_role("button", name="Market settings")).to_be_focused()
        settings(other, "on")
        other.evaluate("refresh()")
        assert other.evaluate("requests") == 0
        other.close()
        page.bring_to_front()
        # A delayed eligibility read must not start a search behind the settings dialog.
        fresh_visit(holdRead=True)
        page.wait_for_function("typeof window.finishRead === 'function'")
        page.get_by_role("button", name="Market settings").click()
        page.evaluate("finishRead()")
        expect(page.locator(".ta-search-news")).to_be_visible()
        expect(page.get_by_role("dialog", name="Market settings")).to_be_visible()
        assert page.evaluate("requests") == 0
        page.keyboard.press("Escape")
        expect(frame).to_be_visible()
        assert page.evaluate("requests") == 1
        for flags in ({}, {"revisionId": 3}):
            fresh_visit(**flags)
            settings(page, "on")
            expect(frame).to_be_visible()
            for _ in range(3):
                page.evaluate("refresh()")
            assert page.evaluate("requests") == 1
        for flags in ({"member": "other"}, {"tenant": "other"}):
            fresh_visit(**flags)
            settings(page, "navigation")
            assert page.evaluate("requests") == 0
        fresh_visit(denied=True)
        expect(page.get_by_text("Technical sentiment",exact=True)).to_be_visible()
        settings(page, "on")
        expect(button).to_have_count(0)
        assert page.evaluate("requests") == 0
        fresh_visit(articles=True)
        expect(feed.locator("article").first).to_contain_text("Article 0")
        settings(page, "on")
        assert page.evaluate("requests") == 0
        article = feed.locator("article").first.element_handle()
        page.evaluate("holdRead=true")
        selector.select_option("30m")
        page.wait_for_function("typeof finishRead === 'function'")
        assert article.evaluate("el=>el.isConnected")
        page.evaluate("holdRead=false;finishRead()")
        expect(button).to_be_visible()
        expect(feed.locator("article").first).to_contain_text("Article 0")
        assert page.evaluate("requests") == 0
        # A fullscreen chart hides the panel. Defer search until it is visible.
        page.goto("https://terminal.invalid/markets?symbol=ETHUSD")
        page.evaluate("document.querySelector('main').hidden=true")
        page.evaluate(bundle["js"])
        page.wait_for_function("reads === 1")
        page.evaluate("refresh()")
        assert page.evaluate("requests") == 0
        page.evaluate("document.querySelector('main').hidden=false;document.dispatchEvent(new Event('fullscreenchange'))")
        expect(frame).to_be_visible()
        settings(page, "on", "off")
        page.reload()
        page.evaluate(bundle["js"])
        settings(page, "off")
        expect(button).to_be_visible()
        assert page.evaluate("requests") == 0
        # Even with a matching history entry, another tab cannot start a search.
        other = context.new_page()
        other.route("**/*", respond)
        other.goto("https://terminal.invalid/markets")
        other.evaluate(bundle["js"])
        settings(other, "off", "on")
        settings(page, "on")
        page.bring_to_front()
        page.evaluate("refresh()")
        assert page.evaluate("requests") == 0
        settings(page, "on", "off")
        button.click()
        expect(frame).to_be_visible()
        settings(page, "off")
        context.close()
        print(width, "passed")
    # The previous qualified article feed is only a bounded bridge while the
    # next frame request is unresolved. No new render or provider response is
    # needed to expire it, and a late verified replacement may still display.
    for flags, elapsed in (
        ({}, 31_000),
        ({"observationAge": 898_000}, 3_000),
        ({"oldestArticleAge": 48 * 3_600_000 - 2_000}, 3_000),
    ):
        context = browser.new_context()
        page = context.new_page()
        page.route("**/*", respond)
        page.goto("https://terminal.invalid/markets")
        page.clock.install()
        page.evaluate("flags=>Object.assign(window,{articles:true},flags)", flags)
        page.evaluate(bundle["js"])
        feed = page.locator(".ta-news-panel article")
        expect(feed.first).to_contain_text("Article 0")
        selector = page.get_by_label("Sentiment timeframe")
        page.evaluate("holdRead=true")
        selector.select_option("1h")
        page.wait_for_function("typeof finishRead === 'function'")
        expect(feed.first).to_contain_text("Article 0")
        page.clock.fast_forward(elapsed)
        expect(feed).to_have_count(0)
        assert page.evaluate("reads===2 && requests===0")
        page.evaluate("observationAge=0;oldestArticleAge=0;holdRead=false;finishRead()")
        expect(feed.first).to_contain_text("Article 0")
        expect(page.get_by_role("meter",name="Technical sentiment")).to_have_attribute("aria-valuetext","Bearish")
        # Authorization failure before expiry clears the bridge immediately.
        page.evaluate("holdRead=true;delete window.finishRead")
        selector.select_option("30m")
        page.wait_for_function("typeof finishRead === 'function'")
        expect(feed.first).to_contain_text("Article 0")
        page.evaluate("forbidRead=true;holdRead=false;finishRead()")
        expect(feed).to_have_count(0)
        expect(page.get_by_text("Access denied.",exact=False).first).to_be_visible()
        assert page.evaluate("reads===3 && requests===0")
        context.close()
    # A manually requested search can return structured articles as well.
    # They must not outlive the same bridge window; grounded answers retain
    # their existing separate transient display and attribution behavior.
    context = browser.new_context()
    page = context.new_page()
    page.route("**/*", respond)
    page.goto("https://terminal.invalid/markets")
    page.clock.install()
    page.evaluate("window.explicitArticles=true")
    page.evaluate(bundle["js"])
    page.get_by_role("button",name="Search news").click()
    feed = page.locator(".ta-news-panel article")
    expect(feed.first).to_contain_text("Article 0")
    page.evaluate("holdRead=true")
    page.get_by_label("Sentiment timeframe").select_option("1h")
    page.wait_for_function("typeof finishRead === 'function'")
    expect(feed.first).to_contain_text("Article 0")
    page.evaluate("holdRead=false;finishRead()")
    expect(page.get_by_role("meter",name="Technical sentiment")).to_have_attribute("aria-valuetext","Bearish")
    # A successful technical-only read does not re-age the old structured
    # search response from another frame.
    expect(feed.first).to_contain_text("Article 0")
    page.clock.fast_forward(31_000)
    expect(feed).to_have_count(0)
    assert page.evaluate("reads===2 && requests===1")
    expect(page.get_by_role("button",name="Search news")).to_be_visible()
    assert page.evaluate("requests===1")
    context.close()

    # Completing a refresh before the previous feed's deadline replaces the
    # bridge and cancels its timer; the old timer cannot hide fresh articles.
    context = browser.new_context()
    page = context.new_page()
    page.route("**/*", respond)
    page.goto("https://terminal.invalid/markets")
    page.clock.install()
    page.evaluate("articles=true;observationAge=895000")
    page.evaluate(bundle["js"])
    feed = page.locator(".ta-news-panel article")
    expect(feed.first).to_contain_text("Article 0")
    page.evaluate("holdRead=true")
    page.get_by_label("Sentiment timeframe").select_option("1h")
    page.wait_for_function("typeof finishRead === 'function'")
    expect(feed.first).to_contain_text("Article 0")
    page.evaluate("observationAge=0;holdRead=false;finishRead()")
    expect(page.get_by_role("meter",name="Technical sentiment")).to_have_attribute("aria-valuetext","Bearish")
    page.clock.fast_forward(6_000)
    expect(feed.first).to_contain_text("Article 0")
    assert page.evaluate("reads===2 && requests===0")
    context.close()
    print("retained feed deadlines, explicit result, replacement and denial passed")
    browser.close()
