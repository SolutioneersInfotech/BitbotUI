"""Compiled read-only aggregate history. Mocked backend, no real calls or writes."""
import datetime as dt
import os,uuid
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect
from email.utils import format_datetime

dist=Path(os.environ["TA_STANDARD_DIST"]);origin="https://terminal.invalid";day=86400000
widths=[int(x) for x in os.environ.get("TA_HISTORY_WIDTHS","1920,1440,1280,390").split(",")]
expect.set_options(timeout=20000)

def history(q,mode):
    n=int(q['period'][0][:-1]);page=int(q['page'][0]);now=dt.datetime.now(dt.timezone.utc);ms=int(now.timestamp()*1000)
    if page==0:assert set(q)=={"period","page"};pin=ms
    else:assert set(q)=={"period","page","asOf","scopeToken"} and q['scopeToken']==['c'*64];pin=int(q['asOf'][0])
    anchor=pin//day*day;start=anchor-(min(n,(page+1)*30)-1)*day;end=pin+1 if page==0 else anchor-(page*30-1)*day
    row=dict(success=0,failure=0,missing=0)
    series=[dict(provider='delta-india',environment='india-testnet',instrumentKey=letter*64,productRevision='b'*64,timeframe='5m',model='tradeastra-consensus.1',horizonBars=5,
        days=[dict(dateUtc=dt.datetime.fromtimestamp(g/1000,dt.timezone.utc).strftime('%Y-%m-%d'),partial=g+day>end,buy=row.copy(),sell=row.copy()) for g in range(start,end,day)]) for letter in ('a','d')]
    if mode!='zero':
        series[0]['days'][0]['buy']['success']=2
        series[0]['days'][0]['sell']['failure']=3
        series[1]['days'][-1]['sell']['missing']=4
    b=dict(source='tradeastra',status='ready',reason=None,period=q['period'][0],page=page,asOf=pin,windowStart=start,windowEnd=end,scopeToken='c'*64,
        nextPage=page+1 if (page+1)*30<n else None,sourceCount=2,series=series)
    if mode in ('licensed_source_required','scanner_disabled','history_scope_changed','history_capacity_exceeded','capacity_configuration_invalid'):
        b.update(status='unavailable',reason=mode,scopeToken=None,nextPage=None,sourceCount=0,series=[])
    if mode=='malformed':b['series'][0]['days'][0]['buy']['success']=2001
    if mode=='wrong_token':b['scopeToken']='e'*64
    if mode=='wrong_source':b['series'][0]['instrumentKey']='f'*64
    return b

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('TA_CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
    for width in widths:
        p=browser.new_page(viewport={'width':width,'height':844 if width==390 else 900},service_workers='block')
        p.emulate_media(reduced_motion='reduce');calls=[];external=[];mutations=[];errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        tenant,member=[str(uuid.uuid4()) for _ in range(2)];expiry=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=1)).isoformat(timespec='milliseconds').replace('+00:00','Z')
        state=dict(mode='licensed_source_required',grants=[],expired=False)
        def route(r):
            u=urlsplit(r.request.url);q=parse_qs(u.query);key=u.path[7:]
            if u.hostname!='terminal.invalid':external.append(u.hostname);return r.abort()
            if r.request.method!='GET':mutations.append((r.request.method,u.path));return r.abort()
            if not u.path.startswith('/api/v1/'):
                file=dist/u.path.lstrip('/');return r.fulfill(path=file if file.is_file() else dist/'index.html')
            if key.startswith('/expert-picks'):calls.append((key,q))
            if key=='/session':return r.fulfill(status=401,json={}) if state['expired'] else r.fulfill(json=dict(userId=member,tenantId=tenant,sessionRevision='1',expiresAt=expiry,csrfToken='x'*43,permissions=state['grants']))
            if key=='/tenants':return r.fulfill(json=dict(items=[dict(tenantId=tenant,displayName='History workspace fixture',state='active')]))
            if key.startswith('/modes/') or key=='/broker-connections':return r.fulfill(json=dict(items=[]))
            if key=='/expert-picks/intelligence':return r.fulfill(json=dict(source='tradeastra',status='unavailable',reason='licensed_source_required',sourceCount=0,healthyCount=0,asOf=None,items=[]),headers={'Date':format_datetime(dt.datetime.now(dt.timezone.utc),usegmt=True)})
            if key=='/expert-picks/intelligence/history':
                assert r.request.headers.get('x-csrf-token')=='x'*43 and 'authorization' not in r.request.headers
                mode=state['mode'];now=dt.datetime.now(dt.timezone.utc)
                if mode in ('401','403','404','422','503'):return r.fulfill(status=int(mode),json={})
                if mode=='busy':return r.fulfill(status=503,headers={'Retry-After':'1'},json={'code':'intelligence_history_busy','retryable':True})
                return r.fulfill(json=history(q,'ready' if mode in ('missing_date','bad_date') else mode),headers={} if mode=='missing_date' else {'Date':'invalid' if mode=='bad_date' else format_datetime(now,usegmt=True)})
            if key in ('/expert-picks/lab','/expert-picks/discovery','/expert-picks/market-data','/expert-picks/settings','/expert-picks'):raise AssertionError('Unexpected nonhistory route '+key)
            return r.fulfill(status=503,json={})
        p.route('**/*',route)
        def start():
            p.goto(origin+'/expert-picks');tour=p.get_by_role('dialog',name='Welcome to TradeAstra')
            expect(p.get_by_role('heading',name='Expert Picks',exact=True).or_(tour).first).to_be_visible()
            if tour.count():tour.get_by_role('checkbox',name="Don't show again").check();tour.get_by_role('button',name='Skip tour').click()
            p.get_by_role('button',name='History',exact=True).click()
            expect(p.get_by_role('heading',name='Prospective directional outcomes')).to_be_visible()
        start();expect(p.get_by_text('No licensed market-data source is configured for shared historical observations.',exact=True)).to_be_visible()
        refresh=p.get_by_role('button',name='Refresh TradeAstra Picks');counts=p.locator('.history-counts');series=p.locator('.history-series')
        def update(mode,text):
            state['mode']=mode;refresh.click();expect(p.get_by_text(text,exact=False).first).to_be_visible()
        update('zero','No durable evaluated observations in these loaded days');expect(counts.locator('strong')).to_have_text(['0','0','0'])
        update('ready','7 of 7 UTC days loaded');expect(counts.locator('strong')).to_have_text(['2','3','4'])
        expect(series).to_have_count(2);series.first.get_by_text('Daily observation counts table').click()
        expect(series.first.get_by_role('table')).to_be_visible();expect(series.first.get_by_role('row')).to_have_count(8)
        expect(series.first.get_by_text('(partial)',exact=False).first).to_be_visible()
        p.get_by_role('combobox',name='Direction').select_option('buy');expect(counts.locator('strong')).to_have_text(['2','0','0'])
        p.get_by_role('combobox',name='Direction').select_option('both');p.get_by_role('combobox',name='Research source').select_option(index=2);expect(counts.locator('strong')).to_have_text(['0','0','4'])
        p.get_by_role('combobox',name='Research source').select_option(index=0)
        p.get_by_role('button',name='30 days',exact=True).click();expect(p.get_by_text('30 of 30 UTC days loaded',exact=False)).to_be_visible()
        p.get_by_role('button',name='90 days',exact=True).click();expect(p.get_by_text('30 of 90 UTC days loaded',exact=False)).to_be_visible();expect(counts.locator('strong')).to_have_text(['2','3','4'])
        p.get_by_role('button',name='Load older 30 days').click();expect(p.get_by_text('60 of 90 UTC days loaded',exact=False)).to_be_visible();expect(counts.locator('strong')).to_have_text(['4','6','8'])
        p.get_by_role('button',name='Load older 30 days').click();expect(p.get_by_text('90 of 90 UTC days loaded',exact=False)).to_be_visible();expect(counts.locator('strong')).to_have_text(['6','9','12']);expect(p.get_by_role('button',name='Load older 30 days')).to_have_count(0)
        hist=[q for k,q in calls if k.endswith('/history')];assert hist[-2]['asOf']==hist[-1]['asOf'] and hist[-2]['scopeToken']==hist[-1]['scopeToken']
        for mode,text in [('history_scope_changed','Historical rights or observation counts changed'),('wrong_token','Could not verify historical evidence'),('wrong_source','Could not verify historical evidence'),('422','History snapshot no longer matches')]:
            update('ready','30 of 90 UTC days loaded');state['mode']=mode;p.get_by_role('button',name='Load older 30 days').click();expect(p.get_by_text(text,exact=False)).to_be_visible();expect(counts).to_have_count(0);expect(series).to_have_count(0)
        for mode,text in [('scanner_disabled','scanner is disabled'),('history_capacity_exceeded','exceed the safe aggregate capacity'),('capacity_configuration_invalid','Scanner capacity configuration is invalid'),('missing_date','Could not verify historical evidence'),('bad_date','Could not verify historical evidence'),('malformed','Could not verify historical evidence'),('403','Current workspace membership could not be verified'),('503','Could not verify historical evidence')]:
            update(mode,text);expect(counts).to_have_count(0)
        state['mode']='busy';refresh.click();expect(p.get_by_text('History service is busy.')).to_be_visible();expect(refresh).to_be_disabled();before=len(calls);expect(refresh).to_be_enabled(timeout=4000);assert len(calls)==before
        update('ready','30 of 90 UTC days loaded');before=len(calls)
        p.evaluate("""()=>{window.__realPerf=performance.now.bind(performance);window.__realWall=Date.now;Object.defineProperty(performance,'now',{configurable:true,value:()=>window.__realPerf()+61000});Date.now=()=>window.__realWall()-3600000;}""")
        expect(p.get_by_text('verified history snapshot expired',exact=False)).to_be_visible();expect(counts).to_have_count(0);assert len(calls)==before
        p.evaluate("""()=>{Object.defineProperty(performance,'now',{configurable:true,value:window.__realPerf});Date.now=window.__realWall;}""")
        update('ready','30 of 90 UTC days loaded');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        p.get_by_role('button',name='Current picks').click();expect(counts).to_have_count(0)
        state['grants']=['catalog.read','account.read'];start();expect(p.get_by_text('7 of 7 UTC days loaded',exact=False)).to_be_visible()
        state.update(mode='401',expired=True);refresh.click();expect(counts).to_have_count(0);expect(p.get_by_role('heading',name='Expert Picks',exact=True)).to_have_count(0)
        assert not mutations and not external and not errors,(mutations,external,errors)
        print('PASS',width,'history current/guest/primary, 7/30/90 pages, counts/partial, source/direction table, scope/token/rights/busy/expiry failures, read-only')
        p.close()
    browser.close()
