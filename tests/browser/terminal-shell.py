"""Compiled standard app only. Intercept every request, with no mutation handlers."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import parse_qsl, urlencode, urlsplit
import datetime as dt
import sys
import os
import re
import uuid

dist, output = map(Path, sys.argv[1:3])
output.mkdir(exist_ok=True, parents=True)
baseline = '--before' in sys.argv
origin = 'https://terminal.invalid'
tenant, user, account = [str(uuid.uuid4()) for _ in range(3)]
now = dt.datetime.now(dt.timezone.utc)
stamp = now.isoformat(timespec='milliseconds').replace('+00:00','Z')
symbols = ['BTCUSD','ETHUSD','SOLUSD','XRPUSD','DOGEUSD','AVAXUSD','LINKUSD']
prices = ['94670.50','3324.75','165.09','2.5140','0.31758','34.29','17.810']
changes = ['2.31','-1.03','0.82',None,'-2.07','0','1.88']
instruments = [dict(id=str(84+i),symbol=s,kind='perpetual_futures',tick='0.01',lot='0.001',
                    settlementCurrency='USD',markPrice=p,maxLeverage='10') for i,(s,p) in enumerate(zip(symbols,prices))]
strategies = [dict(id=f'TA-00{i+1}.futures@1',label=name) for i,name in enumerate(['Trend Rider','Channel Breaker','Volatility Shield','Range Master'])]
bots, rows = [], []
for i, state in enumerate(['stopped','paused','stopped']):
    base = dict(id=str(uuid.UUID(int=i+1,version=4)),revision='4',symbol=symbols[i],instrumentId=str(84+i))
    bots.append(dict(**base,state=state,strategyId=strategies[i]['id'],frame='5m',positionSize='1',maxPositionSize='2',
                     maxDailyLoss='50',stopLossPct='1',takeProfitPct='2',leverage='1',lastSignal=None,lastError=None,
                     activity=[],orders=[],fills=[],pnl=dict(realized=None,unrealized=None)))
    rows.append(dict(**base,generation='1',lifecycle=state,quarantined=False,archivedAt=None,disposition=None,
                     confirmedLots='1' if not i else '0',reason=['inventory_mismatch','not_stopped','flat'][i],
                     actions=[['preview'],[],['archive']][i],snapshotFresh=True,verifiedAt=stamp))
data = {
 '/session':dict(userId=user,tenantId=tenant,sessionRevision='1',csrfToken=str(uuid.uuid4()),
                 expiresAt=(now+dt.timedelta(hours=1)).isoformat(timespec='milliseconds').replace('+00:00','Z'),permissions=['account.read','bot.manage','audit.read','research.read','picks.read']),
 '/profile':dict(displayName=None),  # Guide reads the existing private profile; never writes on Skip.
 '/tenants':dict(items=[dict(tenantId=tenant,displayName='Atlas · Visual fixture',state='active')]),
 '/modes/BACKTEST/capabilities':dict(items=[]),
 '/market':dict(source='DELTA_INDIA_TESTNET',quotes=[dict(symbol=s,price=p,change=c,volume=None,
                at=int(now.timestamp()*1000)-(90000 if i==2 else 0)) for i,(s,p,c) in enumerate(zip(symbols,prices,changes))]),
 '/testnet/execution':dict(armed=False),
 '/testnet/broker':dict(provider='delta-india',environment='india-testnet',mode='TESTNET',state='connected',enrolled=True,
                        accountHint='Fixture',lastVerifiedAt=stamp,lastError=None,balances=[dict(asset='USD',balance='1250.25',available='1250.25',blockedMargin='0')],
                        orders=[],positions=[],fills=[],instruments=instruments,pnl=dict(realized=None,unrealized=None,currency='USD')),
 '/testnet/bots':dict(mode='TESTNET',brokerState='connected',strategies=strategies,frames=['5m'],instruments=instruments,items=bots),
 '/testnet/bots/lifecycle':dict(mode='TESTNET',items=rows),
}
for mode in ['PAPER','BACKTEST']:
    data[f'/modes/{mode}/accounts']=dict(items=[dict(scope=dict(tenantId=tenant,accountId=account,mode=mode),providerId='fixture',
                          label='Isolated fixture',baseCurrency='USD',positionMode='netted',state='ready',version='1',permissions=['account.read'])])
pick_id=str(uuid.uuid4())
data['/expert-picks']=dict(items=[],notifications=[],subscribed=False,nextCursor=None,origin='SIMULATED',
    capabilities=dict(preview=False,externalDelivery=False),count=0,
    chartFrame=dict(pickId=pick_id,revision='1',instrumentId='synthetic',timeframe='1d',source='expert-picks.synthetic.1',
                    asOf='1973-01-02T00:00:00.000Z',featureVersion='TA.std.1',dataHash='a'*64,
                    series=[dict(closesAt='1973-01-01T00:00:00.000Z',availableAt='1973-01-01T00:00:00.000Z',
                                 high='102',low='99',close='100')],
                    levels=dict(entryRange=dict(low='99',high='101'),stop='95',targets=[dict(id='tp1',price='110',rewardPerRisk='2')])))
calls=[]
writes=[]
held_market=[]
held_session=[]
hold_session=False
held_view=[]
hold_view=False
profile_401=False
refresh_candle=False
def route(r):
    global profile_401
    u=urlsplit(r.request.url)
    if r.request.method!='GET':
        writes.append(r.request.method)
        return r.abort()
    if u.scheme!='https' or u.netloc!=urlsplit(origin).netloc: return r.abort()
    if u.path.startswith('/api/v1/'):
        key=u.path[7:]
        calls.append(key)
        if "--stability" in sys.argv and key=="/auth/login":
            return r.fulfill(status=200,content_type="text/html",body="<h1>Fixture sign-in required</h1>")
        if key=="/session" and hold_session:
            held_session.append(r);return
        if key=="/profile" and profile_401:
            profile_401=False;return r.fulfill(status=401,json={})
        if "--stability" in sys.argv and key in ("/expert-picks/permissions","/workspace-access"):
            return r.fulfill(status=403,json={})
        if key=='/testnet/broker' and not data[key]['lastVerifiedAt'].startswith('2000-'):
            data[key]['lastVerifiedAt']=dt.datetime.now(dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")
            if '--portfolio' in sys.argv:
                assert u.query=='positionPnlEvidence=v1'
                for row in data[key]['positions']:
                    if 'unrealizedPnlEvidence' in row:row['unrealizedPnlEvidence']['observedAt']=data[key]['lastVerifiedAt']
        if key=='/testnet/performance':
            assert u.query=='accountPnlEvidence=v1'
            broker=data['/testnet/broker'];observed=broker['lastVerifiedAt'];unknown=dict(value=None,reason='missing_evidence')
            if key in data: result=dict(data[key],observedAt=observed)
            else:
                active=any(not re.fullmatch(r'-?0+(?:\.0+)?',x['size']) for x in broker['positions']);currency=broker['pnl']['currency'];amount=broker['pnl']['unrealized']
                rows=[dict(currency=currency,realizedOpen=unknown if active else dict(value='0',reason='available'),unrealized=dict(value=amount,reason='available') if amount is not None else unknown)] if currency else []
                result=dict(mode='TESTNET',observedAt=observed,account=dict(state='open_positions' if active else 'flat',byCurrency=rows),
                    historicalRealized=dict(value=None,reason='historical_account_evidence_unavailable'),bots=[])
            result['accountPnlEvidence']=dict(revision='verified-account-pnl.1',observedAt=observed)
            return r.fulfill(json=result)
        if key=='/testnet/bots/lifecycle':
            for item in data[key]['items']:
                item['verifiedAt']=dt.datetime.now(dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")
        if key=='/market/intelligence':
            return r.fulfill(status=503 if calls.count(key)==2 else 403, body='Unavailable')
        # The focused compiled Discovery/Strategies fixtures prove success; this shell
        # fixture intentionally models a read outage and retains strict unknown routes.
        if key=='/expert-picks/intelligence':
            return r.fulfill(json=dict(source='tradeastra',status='unavailable',reason='licensed_source_required',sourceCount=0,healthyCount=0,asOf=None,items=[]))
        if key=='/expert-picks/intelligence/spot':
            return r.fulfill(status=404,json={})
        if key in ('/expert-picks/discovery','/strategy-backtests','/strategy-backtests/history'):
            return r.fulfill(status=503,json={})
        if key not in data and key in ('/futures/paper/bots','/continuous','/notifications'):
            return r.fulfill(status=503,body='Unavailable')
        if key=='/market' and 'symbol=' in u.query:
            from urllib.parse import parse_qs
            params=parse_qs(u.query)
            symbol=params['symbol'][0]
            if '--signals' in sys.argv:
                import math
                cut=int(now.timestamp())//300*300
                end=int(params.get('before',[cut])[0])
                index=(end-cut)//300+200
                bars=[]
                cents=10000
                for i in range(index):
                    cents+=8+round(math.sin(i)*36)
                    if i>=index-160:
                        bars.append(dict(time=cut+(i-200)*300,open=str((cents-8)/100),close=str(cents/100),
                            high=str(cents/100+1),low=str(cents/100-1),volume=str(10+i%13)))
                return r.fulfill(json=dict(source='DELTA_INDIA_TESTNET',symbol=symbol,frame=params['frame'][0],bars=bars))
            if 'before' in params:
                return r.fulfill(json=dict(source='DELTA_INDIA_TESTNET',symbol=symbol,frame=params['frame'][0],bars=[]))
            if '--advanced' in sys.argv and symbol=='ETHUSD' and not held_market:
                held_market.append(r)
                return
            price=prices[symbols.index(symbol)]
            bar=dict(time=1700000000,open=price,high=price,low=price,close=price,volume=None)
            bars=[bar]
            if ('--routes' in sys.argv or '--advanced' in sys.argv or '--markets' in sys.argv or '--stability' in sys.argv) and symbol=='BTCUSD':
                # Deterministic closed fixture candles for the chart viewport only.
                closes=[94010 + 5*i + (i*23)%120 - (i*9)%100 for i in range(121)]
                bars=[dict(time=1700000000+i*({'5m':300,'15m':900}.get(params['frame'][0],60)),open=str(o),high=str(max(o,c)+14),
                           low=str(min(o,c)-18),close=str(c),volume=str(10+i%17))
                      for i,(o,c) in enumerate(zip(closes,closes[1:]))]
                if refresh_candle: bars[-1]['volume']='999'
            return r.fulfill(json=dict(source='DELTA_INDIA_TESTNET',symbol=symbol,frame=params['frame'][0],bars=bars))
        if key not in data: raise AssertionError(key)
        return r.fulfill(json=data[key])
    path=dist/u.path.lstrip('/')
    if hold_view and path.name.startswith('profile-workspace-') and path.suffix=='.js':
        held_view.append((r,path));return
    r.fulfill(path=path if path.is_file() else dist/'index.html')

def workspaces(p,errors):
    from playwright.sync_api import expect
    if "--routes" in sys.argv:
        expect.set_options(timeout=15000)
        p.set_default_timeout(15000)
    testnet=data['/testnet/broker']
    fill=dict(id='f01',productId='84',symbol='BTCUSD',side='buy',size='1',price='94001',fee='0.012',createdAt=stamp)
    bots[0]['fills']=[fill]
    bots[0]['activity']=[dict(at=stamp,event='position_check',detail='Review inventory after manual closure.')]
    rows[2].update(lifecycle='quarantined',quarantined=True,reason='quarantined',actions=[],disposition='quarantine')
    testnet.update(fills=[fill],positions=[dict(productId='85',symbol='ETHUSD',size='1',entryPrice='3324.75',markPrice='3324.75',
                   margin='50',liquidationPrice=None,unrealizedPnl='0')],orders=[],pnl=dict(realized=None,unrealized='0',currency='USD'))
    testnet['balances'][0].update(blockedMargin='50',available='1200.25')
    data['/session']['permissions']+=['research.run','notifications.manageOwn']
    for mode in ['PAPER','BACKTEST']:
        data[f'/futures/{mode}/catalogue']=dict(origin='synthetic',mode=mode,autoAdvance=False,advanceLimit=16,references=[],
          contracts=[dict(contractId='synthetic.crypto.1',market='crypto',label='Synthetic crypto',kind='perpetual',settlementCurrency='USD',
           tick='1',lot='1',multiplier='1',priceDomain='positive',leverage=[1],expiry=None,
           strategies=[dict(version=strategies[0]['id'],label='Trend Rider',directions=['long'],parameters=[])])])
    data['/futures/BACKTEST/resources']=dict(items=[])
    data['/futures/BACKTEST/scenarios']=dict(items=[dict(id='up',label='Up')])
    data['/continuous']=dict(profile='broker-selection-v1',mode='PAPER',items=[],blocked=[],brokers=[],instruments=[],strategies=strategies,frames=['5m'])
    pages=[
        ('/','Command Center','Automation health'),
        ('/Automation-page','Automation Studio','More actions ▾'),
        ('/portfolio','Portfolio Intelligence','Wallet balances'),
        ('/risk','Risk Guardian','Configured limits'),
        ('/profit','Profit Manager','Account performance'),
        ('/flight-recorder','Flight Recorder','Event ledger'),
        ('/strategies','Strategies','Strategy catalogue'),
        ('/markets','Markets','Market screener'),
        ('/integrations','Broker integrations','Refresh snapshot'),
        ('/analysis','Technical Analysis','Add to watchlist'),
        ('/expert-picks?view=simulation','Expert Picks','In-app inbox'),
        ('/alpha-lab','Alpha Lab','Submit backtest')]
    def testnet_url(path):
        target=urlsplit(origin+path)
        query=[(key,value) for key,value in parse_qsl(target.query,keep_blank_values=True) if key!='mode']
        query.append(('mode','testnet'))
        return target._replace(query=urlencode(query)).geturl()
    assert testnet_url('/expert-picks?view=simulation')==origin+'/expert-picks?view=simulation&mode=testnet'
    assert testnet_url('/markets?symbol=BTCUSD&mode=paper')==origin+'/markets?symbol=BTCUSD&mode=testnet'
    assert testnet_url('/portfolio')==origin+'/portfolio?mode=testnet'
    guide_dismissed=False
    def goto(path):
        nonlocal guide_dismissed
        p.goto(testnet_url(path))
        if path=='/' and not guide_dismissed:
            tour=p.get_by_role('dialog',name='Welcome to TradeAstra')
            tour.wait_for()
            expect(tour.get_by_role('textbox',name='Display name (optional)')).to_have_value('')
            tour.get_by_role('checkbox',name="Don't show again").check()
            tour.get_by_role('button',name='Skip tour').click()
            guide_dismissed=True
        if path=='/expert-picks?view=simulation':
            assert dict(parse_qsl(urlsplit(p.url).query))==dict(view='simulation',mode='testnet')
    def button(name):
        return p.get_by_role('button',name=name,exact=True)
    p.emulate_media(reduced_motion='reduce')
    if '--broker-headers' in sys.argv:
        data['/testnet/execution']['armed']=True
        for path in ('/','/Automation-page','/portfolio','/risk','/profit','/strategies','/flight-recorder'):
            goto(path)
            header=p.locator('.futures-heading').first
            expect(header.locator('.broker-name')).to_have_text('Delta Exchange India · TESTNET')
            expect(header.get_by_role('link',name='Broker settings')).to_have_attribute('href','/integrations')
            expect(header.get_by_role('button',name='Refresh broker')).to_be_visible()
            expect(header).not_to_contain_text('API status unavailable')
            expect(header).not_to_contain_text('API armed')
            expect(header).not_to_contain_text('Last verified')
            expect(p.locator('.broker-sync-strip')).to_have_count(0)
            for width in (1440,1280,390):
                p.set_viewport_size(dict(width=width,height=900))
                assert header.evaluate('el=>el.scrollWidth<=el.clientWidth'),(path,width)
                if path in ('/','/Automation-page'):
                    header.screenshot(path=output/f'{path[1:] or "command"}-{width}.png')
            print('PASS broker header',path)
        assert not errors and not writes,(errors,writes)
        return
    if '--command-metrics' in sys.argv:
        def metric(label):
            return p.locator('.futures-metrics').get_by_text(label,exact=True).locator('../dd')
        position=testnet['positions'][0]
        testnet['balances'][0].update(balance='1250.995',available='1200.1')
        testnet.update(positions=[],pnl=dict(realized=None,unrealized='0',currency='USD'))
        for width in (1440,390):
            p.set_viewport_size(dict(width=width,height=900))
            goto('/')
            expect(metric('USD balance')).to_have_text('1,251.00')
            expect(metric('Available USD')).to_have_text('1,200.10')
            expect(metric('Open positions')).to_have_text('0')
            expect(metric('Unrealized P&L')).to_have_text('0 USD · No open positions')
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert '/testnet/performance' in calls
        testnet['positions']=[dict(position,size='-0.00')]
        testnet['balances'].append(dict(testnet['balances'][0],balance='42'))
        goto('/')
        expect(metric('Open positions')).to_have_text('0')
        expect(metric('USD balance')).to_have_text('Unavailable')
        expect(metric('Available USD')).to_have_text('Unavailable')
        testnet['balances'].pop()
        testnet.update(positions=[position],pnl=dict(realized=None,unrealized='-0.000012',currency='USD'))
        goto('/')
        expect(metric('Unrealized P&L')).to_have_text('-0.000012 USD')
        assert '/testnet/performance' in calls
        # A display-flat list with no explicit venue scalar needs same-cut
        # account proof. Multi-currency flat has no single denomination.
        testnet.update(positions=[],pnl=dict(realized=None,unrealized=None,currency=None))
        unknown=dict(value=None,reason='missing_evidence')
        data['/testnet/performance']=dict(mode='TESTNET',account=dict(state='flat',byCurrency=[]),
            historicalRealized=dict(value=None,reason='historical_account_evidence_unavailable'),bots=[])
        for width in (1440,390):
            p.set_viewport_size(dict(width=width,height=900));goto('/')
            expect(metric('Unrealized P&L')).to_have_text('No open positions')
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert '/testnet/performance' in calls
        data['/testnet/performance']['account']=dict(state='unverified_currency',byCurrency=[])
        goto('/');expect(metric('Unrealized P&L')).to_contain_text('Settlement currency or contract terms are unverified')
        data['/testnet/performance']['account']=dict(state='flat',byCurrency=[])
        testnet['pnl'].update(unrealized='0.01',currency='USD');goto('/')
        expect(metric('Unrealized P&L')).to_have_text('Unavailable')
        testnet.update(positions=[position],pnl=dict(realized=None,unrealized=None,currency=None))
        testnet['positions'].append(dict(position,productId='84',symbol='BTCUSD',size='-2'))
        instruments[0]['settlementCurrency']='INR'
        testnet['pnl'].update(unrealized=None,currency=None)
        unknown=dict(value=None,reason='missing_evidence')
        scoped=[dict(currency=c,realizedOpen=unknown,unrealized=dict(value=v,reason='available'))
                for c,v in [('INR','-7'),('USD','0.5')]]
        data['/testnet/performance']=dict(mode='TESTNET',account=dict(state='open_positions',byCurrency=scoped),
            historicalRealized=dict(value=None,reason='historical_account_evidence_unavailable'),bots=[])
        goto('/')
        expect(metric('Unrealized P&L')).to_contain_text('-7 INR')
        expect(metric('Unrealized P&L')).to_contain_text('0.5 USD')
        scoped[1]['unrealized']=dict(value=None,reason='missing_mark')
        goto('/')
        expect(metric('Unrealized P&L')).to_contain_text('A verified current position mark is missing.')
        expect(metric('Unrealized P&L')).not_to_contain_text('0.5 USD')
        testnet['lastVerifiedAt']='2000-01-01T00:00:00.000Z'
        testnet['positions']=[]
        # Let the next background read expire the selected TESTNET snapshot.
        # A full page load with a stale snapshot would initialize in PAPER.
        expect(metric('Unrealized P&L')).to_have_text('Unavailable',timeout=18000)
        expect(metric('USD balance')).to_have_text('Unavailable')
        assert not errors and not writes,(errors,writes)
        print('PASS Command Center USD precision, verified flat, open, multi-currency and missing mark')
        return
    if '--candle-strategies' in sys.argv:
        goto('/')
        data['/testnet/bots']['strategies']=strategies+[
          dict(id=key+'.futures@1',label=label) for key,label in
          [('grid','Grid Bot'),('donchian','Donchian Breakout'),('bands','Bollinger Re-entry')]]
        for width in (1440,390):
            p.set_viewport_size(dict(width=width,height=900))
            goto('/strategies')
            p.get_by_text('Configure Grid Bot',exact=True).click()
            button('Continue').click()
            p.get_by_label('Delta TESTNET instrument').select_option(index=1)
            button('Continue').click()
            select=p.get_by_role('combobox',name='Strategy',exact=True)
            expect(select).to_have_value('grid.futures@1')
            expect(p.get_by_text('Experimental · Range trading')).to_be_visible()
            select.select_option('donchian.futures@1')
            expect(p.get_by_text('Experimental · Trend following')).to_be_visible()
            select.select_option('bands.futures@1')
            expect(p.get_by_text('Experimental · Mean reversion')).to_be_visible()
            select.select_option('grid.futures@1')
            button('Continue').click()
            expect(p.get_by_text('Position size applies per level.',exact=False)).to_be_visible()
            button('Continue').click()
            button('Continue').click()
            expect(p.get_by_text('per grid level',exact=False)).to_be_visible()
            expect(button('Create stopped bot')).to_be_enabled()
            assert not errors and not writes,(errors,writes)
            print('PASS',width,'TESTNET strategy selection and grid sizing')
        return
    if '--markets-heading' in sys.argv or '--ux-shell-markets' in sys.argv:
        # Multiple compiled route navigations can be slow on shared CI; keep
        # the actual geometry/evidence assertions exact.
        p.set_default_timeout(15000)
        expect.set_options(timeout=15000)
        goto('/')
        viewports=[(1920,1080),(1440,900),(1280,800),(390,844)] if '--ux-shell-markets' in sys.argv else [(1440,900),(390,844)]
        for width,height in viewports:
            p.set_viewport_size(dict(width=width,height=height))
            goto('/')
            expect(p.get_by_role('heading',name='Needs attention')).to_be_visible()
            if width<900:
                alert_box=p.locator('.ws-alerts').bounding_box()
                chart_box=p.locator('.command-market').bounding_box()
                assert alert_box['y']<height and alert_box['y']+alert_box['height']<=chart_box['y'],(alert_box,chart_box)
                metrics=p.locator('.command-metrics .futures-metrics')
                assert abs(metrics.locator(':scope > div').last.bounding_box()['width']-metrics.bounding_box()['width'])<5
                button('Open navigation').click()
            scope=p.locator('.atlas-drawer' if width<900 else '.atlas-rail')
            nav=scope.locator('.atlas-nav')
            footer=scope.locator('.atlas-footer')
            before=[nav.bounding_box(),footer.bounding_box(),p.locator('main').bounding_box()]
            button('Workspace settings').click()
            dialog=p.get_by_role('dialog',name='Workspace settings')
            expect(dialog.get_by_role('combobox',name='Organization')).to_be_visible()
            expect(dialog).to_be_in_viewport()
            assert dialog.evaluate('el=>el.scrollWidth<=el.clientWidth')
            after=[nav.bounding_box(),footer.bounding_box(),p.locator('main').bounding_box()]
            assert before==after,(before,after)
            p.keyboard.press('Escape')
            expect(dialog).to_have_count(0)
            expect(button('Workspace settings')).to_be_focused()
            if width<900:
                p.keyboard.press('Escape')
                expect(button('Open navigation')).to_be_focused()
            else:
                button('Collapse navigation').click()
                compact=p.locator('main').bounding_box()
                button('Workspace settings').click()
                expect(dialog.get_by_role('combobox',name='Organization')).to_be_visible()
                assert p.locator('main').bounding_box()==compact
                p.keyboard.press('Escape')
                expect(button('Workspace settings')).to_be_focused()
                button('Expand navigation').click()
            # Provenance stays visible even for a stale quote and a narrow chart.
            goto('/markets?symbol=SOLUSD')
            expect(p.get_by_role('heading',name='Markets',level=1,exact=True)).to_have_count(1)
            expect(p.locator('main h1')).to_have_count(1)
            expect(p.get_by_text('Market screener',exact=True)).to_be_visible()
            expect(p.get_by_role('region',name='Market results')).to_be_visible()
            title=p.locator('main h1')
            assert title.evaluate("e=>{const s=getComputedStyle(e);return s.position==='absolute'&&e.offsetWidth===1&&e.offsetHeight===1}")
            assert p.evaluate('document.documentElement.scrollWidth')<=width
            age=p.locator('.ta-age')
            expect(age).to_have_text('Stale quote')
            assert age.evaluate("e=>{const b=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return b.left>=p.left-1&&b.right<=p.right+1&&e.scrollWidth<=e.clientWidth}")
            goto('/analysis?symbol=BTCUSD')
            search=p.get_by_role('searchbox',name='Search instruments')
            search.fill('not-a-real-symbol')
            search.press('Enter')
            expect(p.get_by_text('No matching instruments. The current chart remains unchanged.',exact=True)).to_be_visible()
            assert p.evaluate('document.documentElement.scrollWidth')<=width
            expect(p.get_by_label('Chart instrument')).to_have_value('BTCUSD')
            button('Clear instrument search').click()
            expect(search).to_have_value('')
            expect(search).to_be_focused()
            expect(p.get_by_text('No matching instruments.',exact=False)).to_have_count(0)
            search.fill('ETH')
            search.press('Enter')
            expect(p.get_by_label('Chart instrument')).to_have_value('ETHUSD')
            assert p.evaluate('document.documentElement.scrollWidth')<=width
            print('PASS stable workspace dialog, Command Center priority, visible quote provenance and analysis search',width)
        # Loading is distinct from a successful empty market and API failure.
        # Recovery uses a mock GET, never a broker write.
        path='**/api/v1/market?classification=v1'
        pending=[]
        p.route(path,lambda r:pending.append(r))
        goto('/markets')
        expect(p.locator('.ta-market-state [data-state=loading]')).to_contain_text('Loading TESTNET market')
        expect(p.locator('.ta-canvas')).to_have_count(0)
        assert pending
        p.unroute(path)
        for request in pending: request.fulfill(json=data['/market'])
        expect(p.locator('.ta-canvas canvas').first).to_be_visible()
        original=data['/market']['quotes']
        data['/market']['quotes']=[]
        goto('/markets')
        expect(p.locator('.ta-market-state [data-state=empty]')).to_contain_text('No public TESTNET quotes returned')
        expect(p.locator('.ta-canvas')).to_have_count(0)
        data['/market']['quotes']=original
        p.locator('.ta-market-state').get_by_role('button',name='Retry').click()
        expect(p.locator('.ta-canvas canvas').first).to_be_visible()
        p.route(path,lambda r:r.fulfill(status=503,body='Unavailable'))
        goto('/markets')
        expect(p.locator('.ta-market-state [data-state=error]')).to_contain_text('Public TESTNET quote unavailable')
        expect(p.locator('.ta-canvas')).to_have_count(0)
        p.unroute(path)
        p.locator('.ta-market-state').get_by_role('button',name='Retry').click()
        expect(p.locator('.ta-canvas canvas').first).to_be_visible()
        assert not errors and not writes,(errors,writes)
        return
    if '--expert-picks-route' in sys.argv:
        goto('/')
        goto('/expert-picks?view=simulation')
        expect(p.get_by_text('In-app inbox',exact=True).first).to_be_visible()
        expect(p.locator('main h1').first).to_have_text('Expert Picks')
        assert '/expert-picks' in calls and '/expert-picks/lab' not in calls
        assert not errors and not writes,(errors,writes)
        print('PASS terminal-shell explicit simulation route and TESTNET query')
        return
    if '--drawer-focus' in sys.argv:
        dialog=p.get_by_role('dialog')
        for path,opener in [('/Automation-page',button('Details for BTCUSD')),
                            ('/flight-recorder',p.get_by_role('button',name='buy 1 @',exact=False))]:
            goto(path)
            for dismissal in ['Escape','Close','overlay','disabled','removed']:
                trigger=opener.element_handle()
                opener.focus()
                p.keyboard.press('Enter')
                expect(dialog).to_be_visible()
                if dismissal in ['disabled','removed']:
                    trigger.evaluate("(el,kind)=>kind==='disabled'?el.disabled=true:el.remove()",dismissal)
                if dismissal=='Close':
                    dialog.get_by_role('button',name='Close',exact=True).click()
                elif dismissal=='overlay':
                    p.mouse.click(10,200)
                else:
                    p.keyboard.press('Escape')
                expect(dialog).to_have_count(0)
                if dismissal in ['disabled','removed']:
                    expect(p.locator('#terminal-content')).to_be_focused()
                    goto(path)
                else:
                    expect(opener).to_be_focused()
                print('PASS',path,dismissal)
        assert not errors and not writes,(errors,writes)
        return
    for width,height in [(1440,900),(390,844)]:
        p.set_viewport_size(dict(width=width,height=height))
        for path,title,marker in pages:
            print(width,path)
            goto(path)
            p.get_by_text(marker,exact=True).first.wait_for()
            expect(p.locator('main h1').first).to_have_text(title)
            if path in ('/', '/Automation-page'):
                create=p.get_by_role('link' if path=='/' else 'button',name='New Bot',exact=True)
                expect(create).to_be_visible()
                p.mouse.move(0,0)
                assert 'inset' in create.evaluate('e=>getComputedStyle(e).boxShadow')
                create.hover()
                expect(create).to_have_css('opacity','1')
                expect(create).to_have_css('background-image','none')
                expect(create).to_have_css('box-shadow','none')
                assert '0.64' in create.evaluate('e=>getComputedStyle(e).backgroundColor')
                p.mouse.move(0,0)
                if path=='/Automation-page':
                    setup=p.get_by_role('dialog',name='New Bot')
                    top=p.locator('.bot-card').first.bounding_box()['y']
                    create.click()
                    expect(setup).to_be_visible()
                    assert p.locator('.bot-card').first.bounding_box()['y']==top
                    button('Continue').click()
                    expect(setup).to_contain_text('Step 2 of 6')
                    assert setup.evaluate('e=>e.scrollWidth<=e.clientWidth')
                    box,anchor=setup.bounding_box(),create.bounding_box()
                    assert box['y']>=anchor['y']+anchor['height']
                    assert 0<box['x'] and box['x']+box['width']<width
                    p.screenshot(path=output/f'bot-setup-{width}.png')
                    p.keyboard.press('Escape')
                    expect(setup).to_be_hidden()
                    expect(create).to_be_focused()
            if path!='/Automation-page':
                assert not p.locator('main .bot-card,main .desk-filter').count()
            else:
                expect(p.locator('.bot-card')).to_have_count(3)
                assert not button("Start").count()
                expect(p.get_by_text("Quarantined",exact=True).last).to_be_visible()
            if path=='/risk':
                alerts,exposure=[p.get_by_role('heading',name=name,exact=True).locator('..').bounding_box()
                                 for name in ('Needs attention','Exchange exposure')]
                margin=p.locator('.risk-allocation').filter(has=p.get_by_role('heading',name='Blocked margin by wallet')).bounding_box()
                assert margin['y']+margin['height']<alerts['y']
                assert alerts['y']+alerts['height']<exposure['y']
                assert abs(margin['width']-exposure['width'])<1
                expect(p.locator('.risk-allocation')).not_to_contain_text('Ratio unavailable')
                columns=p.locator('.risk-notices').evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ').length")
                assert columns==(2 if width>=1280 else 1)
            if path=='/flight-recorder':
                assert p.locator('tbody tr').filter(has_text='buy 1 @').count()==1
            if path=='/integrations':assert not p.get_by_text('Wallet balances',exact=True).count()
            assert p.evaluate('document.documentElement.scrollWidth')<=width
            p.wait_for_timeout(120)
            p.screenshot(path=output/f'{path[1:] or "center"}-{width}.png')
            assert not errors and not writes,(errors,writes)
    p.set_viewport_size(dict(width=1440,height=900))
    goto('/strategies')
    p.get_by_text('Configure Channel Breaker',exact=True).click()
    button('Continue').click()
    p.get_by_label('Delta TESTNET instrument').select_option(index=1)
    button('Continue').click()
    expect(p.get_by_role('combobox',name='Strategy',exact=True)).to_have_value(strategies[1]['id'])
    button('Continue').click()
    size=p.get_by_label('Position size (integer contracts)')
    size.fill('1001')
    expect(button('Continue')).to_be_disabled()
    size.fill('1')
    button('Continue').click()
    button('Continue').click()
    expect(button('Create stopped bot')).to_be_enabled()
    button('Back').click()
    expect(p.get_by_label('Stop-loss %')).to_be_visible()
    p.go_back()
    expect(p.get_by_text('Strategy catalogue',exact=True)).to_be_visible()
    goto('/Automation-page')
    button('Details for BTCUSD').click()
    expect(p.get_by_role('dialog')).to_be_visible()
    p.keyboard.press('Escape')
    btc=p.locator('.bot-card').filter(has_text='BTCUSD')
    btc.locator('summary').click()
    btc.get_by_role('button',name='Reconcile').click()
    expect(p.get_by_role('dialog')).to_be_visible()
    p.keyboard.press('Escape')
    p.get_by_label('Filter by state').select_option('Attention required')
    expect(p.locator('.bot-card')).to_have_count(2)
    button('Clear').click()
    button('List').click()
    expect(p.locator('.studio-list')).to_be_visible()
    p.reload()
    expect(p.locator('.studio-list')).to_be_visible()
    btc.locator('summary').click()
    reconcile=btc.get_by_role('button',name='Reconcile')
    expect(reconcile).to_be_visible()
    button('Details for BTCUSD').click()
    p.keyboard.press('Escape')
    expect(reconcile).to_be_visible()
    button('Grid').click()
    goto('/flight-recorder')
    p.get_by_label('Event category').select_option('Fill')
    p.get_by_text('buy 1 @',exact=False).click()
    expect(p.get_by_role('dialog')).to_contain_text('0.012')
    p.keyboard.press('Escape')
    goto('/profit')
    expect(p.get_by_text('0 USD',exact=True)).to_be_visible()
    p.locator('input[type=date]').fill('1999-01-01')
    expect(p.get_by_text('No matching observations',exact=False)).to_be_visible()
    goto('/integrations')
    p.get_by_role('combobox',name='Workspace and broker').select_option('research')
    p.get_by_role('combobox',name='Workspace and broker').select_option('india-testnet:delta-india')
    testnet['lastVerifiedAt']='2000-01-01T00:00:00.000Z'
    goto('/Automation-page')
    button('Details for BTCUSD').click()
    expect(p.get_by_role('dialog')).to_contain_text('Open orders unavailable')
    assert 'No open TESTNET orders' not in p.get_by_role('dialog').inner_text()
    p.keyboard.press('Escape')
    testnet['lastVerifiedAt']=stamp
    data['/testnet/bots']['items']=[]
    data['/testnet/bots/lifecycle']['items']=[]
    goto('/Automation-page')
    expect(p.get_by_text('No active TESTNET bots.',exact=True)).to_be_visible()
    testnet['lastVerifiedAt']='2000-01-01T00:00:00.000Z'
    goto('/portfolio')
    expect(p.get_by_text('Account balances and positions unavailable',exact=False)).to_be_visible()
    assert '1,250.25' not in p.locator('main').inner_text()
    data['/session']['permissions']=['bot.manage','audit.read']
    for path in ['/expert-picks','/alpha-lab']:
        calls.clear()
        goto(path)
        expect(p.get_by_text('No licensed market-data source is configured' if path=='/expert-picks' else 'Access restricted')).to_be_visible()
        assert not any(key not in ('/expert-picks/intelligence','/expert-picks/intelligence/spot') and key.startswith(('/expert-picks','/futures/','/testnet/')) for key in calls)
    p.goto(origin+'/portfolio?mode=paper')
    expect(p.locator('.atlas-mode')).to_contain_text('PAPER')
    expect(p.get_by_text('No authorized virtual broker account.',exact=False)).to_be_visible()
    assert not errors and not writes,(errors,writes)
    print('PASS route separation, restricted, stale, empty, quarantine, reconciliation, strategy prefill, ledger and mode isolation')

def advanced(p,errors):
    global refresh_candle
    from playwright.sync_api import expect
    def button(label):
        return p.get_by_role("button",name=label,exact=True)
    p.set_viewport_size(dict(width=1440,height=1000))
    p.clock.install()
    p.goto(origin+'/markets?mode=testnet')
    p.get_by_label('Search markets').fill('ETH')
    button('Favorite ETHUSD').click()
    p.get_by_label('Search markets').fill('')
    button('Favorites').click()
    expect(p.locator('.ta-screen tbody tr')).to_have_count(1)
    button('All').click()
    p.locator('.ta-screen th button').nth(1).click()
    p.locator('.ta-screen tr').filter(has_text='BTCUSD').get_by_role('link').click()
    select=p.get_by_label('Chart instrument',exact=True)
    expect(select).to_have_value('BTCUSD')
    p.get_by_label('Search instruments').fill('ETH')
    select.select_option('ETHUSD')
    expect(p.locator('.ta-inner h2')).to_contain_text('ETHUSD')
    expect(p.get_by_text('Loading candles…')).to_be_visible()
    select.select_option('BTCUSD')
    expect(p.locator('.ta-canvas canvas').first).to_be_visible()
    held_market[0].fulfill(json=dict(source='DELTA_INDIA_TESTNET',symbol='ETHUSD',frame='5m',bars=[]))
    expect(p.locator('.ta-inner h2')).to_contain_text('BTCUSD')
    p.get_by_label('Timeframe',exact=True).select_option('15m')
    expect(p.get_by_label('Timeframe',exact=True)).to_have_value('15m')
    p.get_by_label('Timeframe',exact=True).select_option('5m')
    button('Indicators').click()
    period=p.get_by_label('RSI Period',exact=True)
    check=p.get_by_role('checkbox',name='RSI',exact=True)
    color=p.get_by_label('RSI color',exact=True)
    editor=p.locator('.ta-settings .ta-row').filter(has=check)
    apply=editor.get_by_role('button',name='Apply')
    period.fill('17')
    check.press('Space')
    expect(check).to_be_focused()
    expect(period).to_have_value('17')
    color.focus()
    color.fill('#ff2266')
    expect(color).to_be_focused()
    expect(period).to_have_value('17')
    apply.press('Enter')
    expect(apply).to_be_focused()
    expect(p.locator('.ta-legend')).to_contain_text('RSI 17')
    period.fill('22')
    p.get_by_label('Search indicators').fill('MACD')
    p.get_by_label('Search indicators').fill('')
    expect(period).to_have_value('22')
    editor.get_by_role('button',name='Reset').click()
    expect(period).to_have_value('14')
    period.fill('23')
    p.get_by_label('Timeframe',exact=True).select_option('15m')
    expect(period).to_have_value('9')
    p.get_by_label('Timeframe',exact=True).select_option('5m')
    expect(period).to_have_value('14')
    period.fill('19')
    button('Restore defaults').click()
    expect(period).to_have_value('14')
    print('PASS editor focus, draft retention, apply, frame switch and defaults')
    for name in ['Bollinger Bands','Fast EMA','Slow EMA','RSI','MACD']:
        p.get_by_role('checkbox',name=name,exact=True).check()
    button('Indicators').click()
    expect(p.locator('.ta-legend')).not_to_contain_text('Warm-up')
    expect(p.locator('.ta-canvas canvas').first).to_be_visible()
    p.wait_for_timeout(500)
    p.screenshot(path=output/'desktop.png')
    # Read only the hovered pane at the crosshair's candle.
    legend=p.locator('.ta-legend')
    assert legend.bounding_box()['height']<=1
    tip=p.locator('.ta-indicator-focus [role=tooltip]')
    panes=p.locator('.ta-canvas tr:has(canvas)')
    price=panes.first.bounding_box()
    for offset in range(4,int(price['height']),8):
        p.mouse.move(price['x']+price['width']*.62,price['y']+offset)
        if tip.count():break
    expect(tip).to_have_text(re.compile(r'^(BB |Fast EMA|Slow EMA)'))
    for index,label in [(1,'RSI'),(2,'MACD'),(3,'Volume')]:
        panes.nth(index).hover()
        expect(tip).to_contain_text(label)
        if label=='Volume':
            expect(tip.locator('b')).to_have_text(p.locator('.ta-ohlc b span').inner_text())
        assert tip.evaluate('e=>e.closest(".ta-canvas").getBoundingClientRect().right>=e.getBoundingClientRect().right')
    p.mouse.move(0,0)
    expect(tip).to_have_count(0)
    # Keyboard/touch users can inspect values without needing a pointer crosshair.
    values=p.get_by_role('button',name='Indicator values',exact=True)
    values.focus()
    values.press('Enter')
    expect(values).to_have_attribute('aria-expanded','true')
    expect(legend).to_be_visible()
    expect(legend).to_contain_text('RSI')
    assert legend.bounding_box()['height']>1
    panes.nth(1).hover()
    expect(tip).to_have_count(0)
    values.focus()
    values.press('Space')
    expect(values).to_have_attribute('aria-expanded','false')
    expect(values).to_be_focused()
    assert legend.bounding_box()['height']<=1
    panes.nth(1).hover()
    expect(tip).to_contain_text('RSI')
    p.mouse.move(0,0)
    values.click()
    expect(values).to_have_attribute('aria-expanded','true')
    expect(legend).to_be_visible()
    values.click()
    expect(values).to_have_attribute('aria-expanded','false')
    # Fit all history and seek a warm-up candle in the selected MACD pane;
    # whitespace must be visible as Warm-up rather than silently omitted.
    button('Fit').click()
    macd=panes.nth(2).bounding_box()
    found_warmup=False
    for pct in (0.01,0.02,0.04,0.06,0.08,0.10,0.12):
        p.mouse.move(macd['x']+macd['width']*pct,macd['y']+macd['height']*.5)
        if tip.count() and 'Warm-up' in tip.inner_text():
            found_warmup=True
            break
    assert found_warmup, 'Expected visible MACD warm-up at an early candle'
    p.mouse.move(0,0)
    print('PASS indicator hover, volume at cursor, dismissal, warm-up and keyboard disclosure')
    for kind in ['Line','Area','Candles']:
        p.get_by_label('Chart type').select_option(kind)
        expect(p.locator('.ta-canvas canvas').first).to_be_visible()
    button('Zoom in').click()
    box=p.locator('.ta-canvas').bounding_box()
    x=box['x']+box['width']*.4
    y=box['y']+60
    def cursor():
        p.mouse.move(x-10,y)
        p.mouse.move(x,y)
        expect(p.locator('.ta-plot span').first).to_contain_text('Cursor')
        return p.locator('.ta-plot span').first.inner_text()
    before=cursor()
    refresh_candle=True
    count=calls.count('/market')
    p.clock.fast_forward(31000)
    p.wait_for_timeout(400)
    p.mouse.move(0,0)  # Leave the crosshair to read the refreshed close in the single OHLCV header.
    expect(p.locator('.ta-ohlc')).to_contain_text('V 999')
    assert calls.count('/market')>count
    assert cursor()==before
    button('Switch to light theme').click()
    assert cursor()==before
    button('Fit').click()
    p.wait_for_timeout(200)
    assert cursor()!=before
    p.reload()
    expect(p.locator('.ta-legend')).to_contain_text('MACD')
    p.set_viewport_size(dict(width=390,height=844))
    p.mouse.move(0,0)
    p.wait_for_timeout(450)
    assert p.evaluate('document.documentElement.scrollWidth')<=390
    p.locator('.ta-canvas').evaluate("el=>el.scrollIntoView({block:'center'})")
    p.wait_for_timeout(300)
    p.screenshot(path=output/'mobile.png')
    p.goto(origin+'/markets?mode=testnet')
    expect(p.get_by_role('button',name='Favorite ETHUSD')).to_have_attribute('aria-pressed','true')
    expect(p.locator('.ta-inner h2')).to_contain_text('BTCUSD')
    assert not errors and not writes,(errors,writes)
    print('PASS screener, favorites, symbol, frames, styles, studies, cursor, zoom, refresh, theme, mobile')

def markets(p,errors):
    from playwright.sync_api import expect
    def button(label):
        return p.get_by_role('button',name=label,exact=True)
    quotes=data['/market']['quotes']
    for q in quotes:
        q.update(volume='12345.600000000002',classification=dict(provider='delta-india',environment='india-testnet',
                 contractType='perpetual',assetClass='crypto',exposureClass='crypto'))
    for symbol,asset in [('LINKEDFIXTURE','crypto'),('SHAREFIXTURE','equity')]:
        quotes.append({**quotes[0],'symbol':symbol,'classification':{
            **quotes[0]['classification'],'assetClass':asset,'exposureClass':'equity'}})
    quotes.extend([{**quotes[0],'symbol':f'ZZ{n}'} for n in range(50)])
    p.clock.install()
    p.goto(origin+'/markets?mode=testnet&symbol=BTCUSD')
    expect(p.locator('.ta-canvas canvas').first).to_be_visible()
    for width,height in ((1920,900),(1440,800),(1366,660),(1280,720),(390,844)):
        p.set_viewport_size(dict(width=width,height=height))
        p.wait_for_timeout(200)
        left,right=[p.locator(selector).bounding_box() for selector in ('.ta-screen','.ta-inner')]
        print(width,left,right)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if width>=1200:
            canvas=p.locator('.ta-canvas').bounding_box()
            print('canvas',canvas)
            assert canvas['y']+canvas['height']<=height
            assert all(abs(left[k]-right[k])<1 for k in ('width','height','y'))
        else:
            assert left['y']+left['height']<=right['y']
        assert p.locator('.ta-scroll').evaluate('el=>el.scrollHeight>el.clientHeight && el.clientHeight>180')
        p.screenshot(path=output/f'market-{width}.png')
        if width==390:
            button('Indicators').click()
            dialog=p.get_by_role('dialog',name='Indicators')
            expect(dialog).to_be_visible()
            expect(dialog).to_be_in_viewport()
            p.screenshot(path=output/'indicator-mobile.png')
            rect=dialog.bounding_box()
            assert rect['x']>=0 and rect['x']+rect['width']<=width,rect
            assert rect['y']>=0 and rect['y']+rect['height']<=height,rect
            button('Close indicators').click()
    p.set_viewport_size(dict(width=1440,height=960))
    search=p.get_by_label('Search markets')
    search.fill('LINKEDFIXTURE')
    expect(p.locator('.ta-screen tbody tr')).to_have_count(1)
    expect(p.locator('.ta-screen tbody')).to_contain_text('Crypto · Equity-linked')
    expect(p.locator('.ta-screen tbody')).to_contain_text('12.35K')
    search.fill('ETH')
    button('Favorite ETHUSD').click()
    button('Clear search').click()
    button('Favorites').click()
    expect(p.locator('.ta-screen tbody tr')).to_have_count(1)
    button('All').click()
    p.get_by_label('Instrument type').select_option('equity')
    expect(p.locator('.ta-screen tbody tr')).to_have_count(1)
    expect(p.locator('.ta-screen tbody')).to_contain_text('SHAREFIXTURE')
    button('Clear filters').click()
    p.locator('.ta-screen th button').nth(1).click()
    expect(p.locator('.ta-screen tbody tr').first).to_contain_text('BTCUSD')
    button('Watchlist').click()
    expect(p.get_by_role('dialog',name='Watchlist')).to_contain_text('ETHUSD')
    p.keyboard.press('Escape')
    box=p.locator('.ta-canvas').bounding_box()
    button('Indicators').click()
    expect(p.get_by_role('dialog',name='Indicators')).to_be_visible()
    assert p.locator('.ta-canvas').bounding_box()==box
    p.get_by_label('Search indicators').fill('RSI')
    expect(p.get_by_label('RSI Period',exact=True)).to_be_visible()
    p.keyboard.press('Escape')
    expect(button('Indicators')).to_be_focused()
    button('Fullscreen').click()
    expect(button('Exit fullscreen')).to_be_visible()
    expect(p.locator('.ta-screen')).to_be_hidden()
    button('Exit fullscreen').click()
    expect(p.locator('.ta-screen')).to_be_visible()
    button('Zoom in').click()
    search.focus()
    table=p.locator('.ta-scroll')
    table.evaluate('el=>el.scrollTop=180')
    bounds=table.bounding_box()
    chart=p.locator('.ta-canvas').bounding_box()
    before=calls.count('/market/intelligence')
    assert before==1,calls
    for n in range(5):
        quotes[0]['price']=str(94671+n) if n%2==0 else '100000.01234567'
        p.clock.fast_forward(16000)
        p.wait_for_timeout(120)
        expect(search).to_be_focused()
        assert p.locator('.ta-canvas').bounding_box()==chart
        assert table.bounding_box()==bounds and table.evaluate('el=>el.scrollTop')==180
        expect(p.locator('.ta-screen tr[data-active=true]')).to_contain_text('BTCUSD')
    expect(p.locator('.ta-summary h2')).to_contain_text('94,675.00')
    assert calls.count('/market/intelligence')==before
    retry=button('Retry intelligence')
    expect(retry.locator('svg')).to_be_visible()
    assert retry.inner_text()==''
    heading=p.locator('section.ta-intelligence > .ta-intelligence-heading').bounding_box()
    actions=p.locator('section.ta-intelligence > .ta-intelligence-heading .ta-intelligence-actions').bounding_box()
    icon=retry.bounding_box()
    # Rights denial must not expose news consent settings or initiate a search.
    expect(button('Market settings')).to_have_count(0)
    assert abs(actions['x']+actions['width']-heading['x']-heading['width'])<1
    assert abs(icon['x']-actions['x'])<1 and abs(icon['width']-actions['width'])<1
    assert icon['y']>=heading['y']
    tip=p.get_by_role('tooltip',name='Retry intelligence')
    retry.hover()
    expect(tip).to_be_visible()
    p.screenshot(path=output/'retry.png')
    p.mouse.move(500,400,steps=12)
    expect(tip).to_be_hidden()
    retry.focus()
    expect(tip).to_be_visible()
    retry.click()
    expect(p.locator('section.ta-intelligence')).to_contain_text('service temporarily unavailable')
    # A temporary non-authorization failure retains settings, preserving the
    # two-action alignment that existed before the denied-state fix.
    expect(button('Market settings')).to_be_visible()
    heading=p.locator('section.ta-intelligence > .ta-intelligence-heading').bounding_box()
    actions=p.locator('section.ta-intelligence > .ta-intelligence-heading .ta-intelligence-actions').bounding_box()
    icon=retry.bounding_box()
    settings=button('Market settings').bounding_box()
    assert abs(actions['x']+actions['width']-heading['x']-heading['width'])<1
    assert abs(icon['x']-actions['x'])<1 and icon['x']+icon['width']<=settings['x']
    assert abs(icon['y']-settings['y'])<1 and icon['y']>=heading['y']
    p.get_by_label('Timeframe',exact=True).select_option('15m')
    expect(p.locator('section.ta-intelligence')).to_contain_text('Access denied')
    expect(button('Market settings')).to_have_count(0)
    assert calls.count('/market/intelligence')==before+2
    p.set_viewport_size(dict(width=1366,height=660))
    p.goto(origin+'/analysis?symbol=BTCUSD')
    expect(p.locator('.ta-canvas canvas').first).to_be_visible()
    canvas=p.locator('.ta-canvas').bounding_box()
    frame=p.get_by_label('Timeframe',exact=True)
    style=p.get_by_label('Chart type',exact=True)
    instrument=p.get_by_label('Chart instrument',exact=True)
    expect(frame).to_have_value('5m')
    controls=[instrument,frame,style,button('Indicators'),button('Add to watchlist'),button('Watchlist'),button('Fullscreen')]
    boxes=[c.bounding_box() for c in controls]
    assert all(abs(b['y']-boxes[0]['y'])<3 for b in boxes),boxes
    assert all(a['x']+a['width']<=b['x'] for a,b in zip(boxes,boxes[1:]))
    assert boxes[4]['x']>canvas['x']+canvas['width']*.75
    p.screenshot(path=output/'analysis-header.png')
    print('Analysis',canvas)
    panel=p.locator('.ta-analysis-page .ta-market')
    handle=button('Resize chart height')
    plot=p.locator('.ta-canvas')
    for width,height in [(1366,660),(1920,912),(1280,720),(390,844),(1366,820)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.wait_for_timeout(120)
        bounds=panel.bounding_box()
        grip=handle.bounding_box()
        print('Fit',width,height,bounds,plot.bounding_box())
        assert 0<=height-bounds['y']-bounds['height']<=16
        assert abs(grip['x']+grip['width']-bounds['x']-bounds['width'])<=4
        assert abs(grip['y']+grip['height']-bounds['y']-bounds['height'])<=4
        assert p.locator('#terminal-content').evaluate('el=>el.scrollHeight<=el.clientHeight+1')
        if width==1920: p.screenshot(path=output/'analysis-fit.png')
    initial=plot.bounding_box()['height']
    x,y=grip['x']+15,grip['y']+15
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x,y-100,steps=6)
    p.mouse.up()
    p.wait_for_timeout(120)
    assert abs(plot.bounding_box()['height']-initial+100)<2
    p.screenshot(path=output/'analysis-resized.png')
    handle.press('ArrowDown')
    assert abs(plot.bounding_box()['height']-initial+76)<2
    handle.press('Enter')
    assert abs(plot.bounding_box()['height']-initial)<1
    handle.press('ArrowUp')
    handle.dblclick()
    assert abs(plot.bounding_box()['height']-initial)<1
    button('Indicators').click()
    expect(p.get_by_role('dialog',name='Indicators')).to_be_visible()
    p.screenshot(path=output/'analysis.png')
    sma=p.get_by_role('checkbox',name='SMA',exact=True)
    sma.check()
    period=p.get_by_label('SMA Period',exact=True)
    period.fill('37')
    p.locator('.ta-settings .ta-row').filter(has=sma).get_by_role('button',name='Apply').click()
    p.keyboard.press('Escape')
    button('Add to watchlist').click()
    style.select_option('Line')
    frame.select_option('1h')
    expect(p.locator('.ta-legend')).not_to_contain_text('SMA')
    instrument.select_option('ETHUSD')
    expect(p.locator('.ta-summary h2')).to_contain_text('ETHUSD')
    p.goto(origin+'/analysis')
    expect(instrument).to_have_value('ETHUSD')
    expect(frame).to_have_value('1h')
    expect(style).to_have_value('Line')
    instrument.select_option('BTCUSD')
    expect(button('Remove from watchlist')).to_be_visible()
    frame.select_option('5m')
    expect(p.locator('.ta-legend')).to_contain_text('SMA 37')
    p.set_viewport_size(dict(width=390,height=844))
    expect(button('Watchlist')).to_be_in_viewport()
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.screenshot(path=output/'analysis-mobile.png')
    p.goto(origin+'/markets?mode=testnet')
    expect(handle).to_have_count(0)
    expect(frame).to_have_value('15m')
    expect(style).to_have_value('Candles')
    expect(button('Favorite ETHUSD')).to_have_attribute('aria-pressed','true')
    expect(button('Favorite BTCUSD')).to_have_attribute('aria-pressed','false')
    frame.select_option('5m')
    expect(p.locator('.ta-legend')).to_be_visible()
    expect(p.locator('.ta-legend')).not_to_contain_text('SMA')
    assert not errors and not writes,(errors,writes)
    print('PASS markets and analysis')

def portfolio(p,errors):
    from playwright.sync_api import expect
    broker=data['/testnet/broker']
    data['/testnet/execution']['armed']=True
    broker['balances']+=[dict(asset=a,balance='0',available='0',blockedMargin='0') for a in ('INR','BTC','ETH')]
    broker['fills']=[dict(id=f'{i:032x}',productId=str(84+i%2),symbol=symbols[i%2],side=['buy','sell'][i%2],
                          size='1',price=prices[i%2],fee='0.012',createdAt=stamp) for i in range(63)]
    broker['positions']=[dict(productId='86',symbol='SOLUSD',size='1',entryPrice='165',markPrice='165.09',
                              margin='50',liquidationPrice=None,unrealizedPnl='0.09')]
    p.goto(origin+'/portfolio?mode=testnet')
    table=p.get_by_role('region',name='TESTNET recent fills')
    rows=table.locator('tbody tr')
    expect(rows).to_have_count(25)
    chips=p.get_by_role('list',name='Blocked margin by wallet').get_by_role('listitem')
    expect(chips).to_have_count(1)
    expect(chips.first).to_contain_text('USD')
    expect(chips.first).to_contain_text('0.00%')
    expect(p.locator('.broker-context')).to_contain_text('Delta Exchange India · TESTNET')
    expect(p.locator('.broker-context .broker-verified')).to_have_text('Verified')
    expect(p.locator('.broker-context')).not_to_contain_text('Last verified')
    # Legacy raw amount with a catalog currency is not independent settlement proof.
    position_table=p.get_by_role('region',name='TESTNET positions')
    expect(position_table).to_contain_text('Position P&L not verified')
    expect(position_table).not_to_contain_text('0.09 USD')
    broker['pnl']=dict(realized=None,unrealized='0.09',currency='USD')
    p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(position_table).to_contain_text('Position P&L not verified',timeout=12000)
    broker['positions'][0]['unrealizedPnlEvidence']=dict(revision='verified-position-pnl.1',productId='86',size='1',amount='0.09',
        currency='USD',method='linear_mark',observedAt=stamp)
    p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(position_table).to_contain_text('0.09 USD',timeout=12000)
    expect(position_table).to_contain_text('Verified linear mark')
    expect(position_table.get_by_role("columnheader",name="Unrealized P&L")).to_be_visible()
    expect(p.locator('.broker-sync-strip')).to_have_count(0)
    expect(p.get_by_role('link',name='Broker settings')).to_be_visible()
    expect(p.get_by_role('button',name='Refresh broker')).to_be_visible()
    expect(p.get_by_role('region',name='TESTNET wallet balances').locator('tbody tr')).to_have_count(4)
    panels=p.locator('.portfolio-accounts > section')
    for width in (1920,1440,1280,390):
        p.set_viewport_size(dict(width=width,height=900))
        left,right=[panels.nth(i).bounding_box() for i in range(2)]
        if width>=1280:
            assert left['y']==right['y'] and left['height']==right['height'] and left['x']+left['width']<right['x']
        else:
            assert left['y']+left['height']<right['y']
        assert p.locator('#terminal-content').evaluate('el=>el.scrollWidth<=el.clientWidth')
        assert position_table.get_by_role("columnheader",name="Unrealized P&L").evaluate("el=>{const r=el.getBoundingClientRect(),p=el.closest('.futures-table-scroll').getBoundingClientRect();return r.left>=p.left&&r.right<=p.right+1}")
        assert table.evaluate('el=>el.clientHeight<=384 && el.scrollHeight>el.clientHeight')
        p.get_by_role('heading',name='Portfolio Intelligence').scroll_into_view_if_needed()
        p.screenshot(path=output/f'portfolio-{width}.png')
    table.focus()
    for count in (50,63):
        table.press('End')
        expect(rows).to_have_count(count)
        assert table.evaluate("el=>el.scrollTop>0 && Math.abs(el.querySelector('th').getBoundingClientRect().top-el.getBoundingClientRect().top)<2")
    assert len(set(rows.locator('td:first-child').all_text_contents()))==63
    select=p.get_by_label('Activity instrument')
    select.select_option('BTCUSD')
    expect(p.locator('.portfolio-empty')).to_contain_text('No open positions or orders for BTCUSD')
    expect(chips).to_have_count(1)
    expect(rows).to_have_count(25)
    assert table.evaluate('el=>el.scrollTop')==0
    table.evaluate('el=>el.scrollTop=el.scrollHeight')
    expect(rows).to_have_count(32)
    assert set(rows.locator('td:nth-child(2)').all_text_contents())=={'BTCUSD'}
    select.select_option('SOLUSD')
    expect(p.get_by_text('No matching fills in this snapshot.')).to_be_visible()
    broker['positions']=[]
    broker['pnl']=dict(realized=None,unrealized=None,currency=None)
    broker['balances'][1].update(balance='200',available='150',blockedMargin='50')
    p.goto(origin+'/portfolio?mode=testnet')
    # Wait for the lazy route to mount on shared runners, then keep the exact wallet count.
    expect(p.get_by_role('heading',name='Portfolio Intelligence',exact=True)).to_be_visible(timeout=15000)
    expect(chips).to_have_count(2)
    expect(chips.last).to_contain_text('25.00%')
    expect(p.locator('.portfolio-empty')).to_contain_text('No open positions or orders in this snapshot.')
    assert p.locator('#terminal-content').evaluate('el=>el.scrollWidth<=el.clientWidth')
    p.set_viewport_size(dict(width=1440,height=900))
    p.screenshot(path=output/'portfolio-wallets.png')
    # Invalidate the selected TESTNET account in place. A fresh workspace
    # without a saved preference can select PAPER if TESTNET is stale.
    broker['lastVerifiedAt']='2000-01-01T00:00:00.000Z'
    p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(p.locator('.broker-context')).to_contain_text('Stale')
    expect(chips).to_have_count(0)
    expect(p.get_by_text('Account balances and positions unavailable until verified.')).to_be_visible()
    assert not errors and not writes,(errors,writes)
    print('PASS portfolio layout, scrolling, sticky headers, instrument filters and empty state')

def activity_tables(p,errors):
    from playwright.sync_api import expect
    data['/testnet/broker']['fills']=[
        dict(id=f'fill-{i:03}',productId=str(84+i%2),symbol=symbols[i%2],side=['buy','sell'][i%2],
             size=str(i+1),price=prices[i%2],fee='0.012',createdAt=stamp) for i in range(63)]
    for route,title in [('flight-recorder','Event ledger'),('profit','Reported fills & fees')]:
        p.goto(origin+'/'+route+'?mode=testnet')
        expect(p.get_by_role('heading',name=title,exact=True)).to_be_visible()
        table=p.get_by_role('region',name='Activity evidence')
        rows=table.locator('tbody tr')
        expect(rows).to_have_count(25)
        for width in (1440,390):
            p.set_viewport_size(dict(width=width,height=900))
            assert p.locator('#terminal-content').evaluate('el=>el.scrollWidth<=el.clientWidth')
            cap=900 if route=='flight-recorder' else 384
            assert table.evaluate('(el,cap)=>el.clientHeight<=cap && el.scrollHeight>el.clientHeight',cap)
            p.screenshot(path=output/f'{route}-{width}.png')
        p.get_by_label('Event category').select_option('Fill')
        table.focus()
        for count in (50,63):
            table.press('End')
            expect(rows).to_have_count(count)
            assert table.evaluate("el=>el.scrollTop>0 && Math.abs(el.querySelector('th').getBoundingClientRect().top-el.getBoundingClientRect().top)<2")
        assert len(set(rows.locator('button').all_text_contents()))==63
        rows.last.get_by_role('button').click()
        expect(p.get_by_role('dialog')).to_contain_text('fill-062')
        p.keyboard.press('Escape')
        expect(rows.last.get_by_role('button')).to_be_focused()
        p.get_by_label('Event symbol').select_option('BTCUSD')
        expect(rows).to_have_count(25)
        assert table.evaluate('el=>el.scrollTop')==0
        search=p.get_by_label('Search events')
        search.fill('fill-062')
        expect(rows).to_have_count(1)
        expect(search).to_be_focused()
        p.locator('input[type=date]').fill('1999-01-01')
        expect(p.get_by_text('No matching observations',exact=False)).to_be_visible()
        p.get_by_role('button',name='Clear',exact=True).click()
        expect(rows).to_have_count(25)
    assert not errors and not writes,(errors,writes)
    print('PASS activity table scrolling, filtering, drawers and reset')

def bot_cards(p,errors):
    from playwright.sync_api import expect
    expect.set_options(timeout=15000)
    p.set_default_timeout(15000)
    from copy import deepcopy
    # Four distinct fixture identities, including a running bot with no exchange position.
    bots.append(deepcopy(bots[2]))
    rows.append(deepcopy(rows[2]))
    for i,card in enumerate(bots):
        identity=dict(id=str(uuid.uuid5(uuid.NAMESPACE_URL,origin+'/'+symbols[i])),instrumentId=str(i+84),symbol=symbols[i])
        card.update(identity)
        rows[i].update(identity)
    bots[3].update(state='running',strategyId=strategies[3]['id'])
    rows[3].update(lifecycle='running',reason='not_stopped',actions=[])
    p.goto(origin+'/Automation-page?mode=testnet')
    cards=p.locator('.bot-card')
    expect(cards).to_have_count(4)
    for i,state in enumerate(('reconciliation_pending','paused','stopped','running')):
        card=cards.nth(i)
        expect(card.locator('.bot-avatar')).to_have_attribute('aria-hidden','true')
        expect(card.locator('.bot-state')).to_have_attribute('data-state',state)
        expect(card.locator('.bot-id')).to_contain_text(bots[i]['id'][:6])
        expect(card.locator('h3')).to_have_text(symbols[i])
    # At 1280 the compact broker header wraps New Bot leftwards next to the
    # navigation rail; the entire active wizard and Continue must stay clickable.
    p.set_viewport_size(dict(width=1280,height=800))
    create=p.get_by_role('button',name='New Bot',exact=True)
    create.click()
    wizard=p.get_by_role('dialog',name='New Bot')
    expect(wizard).to_be_visible()
    assert wizard.evaluate("e=>{const r=e.getBoundingClientRect(),main=document.querySelector('#terminal-content').getBoundingClientRect();return r.left>=main.left&&r.right<=main.right&&r.top>=0&&r.bottom<=innerHeight}")
    wizard.get_by_role('button',name='Continue',exact=True).click()
    expect(wizard.get_by_text(re.compile(r'^Step 2 of [0-9]+$'))).to_be_visible()
    p.keyboard.press('Escape');expect(wizard).to_be_hidden();expect(create).to_be_focused()
    for layout in ('Grid','List'):
        p.get_by_role('button',name=layout,exact=True).click()
        for width in (1920,1440,1280,850,390):
            p.set_viewport_size(dict(width=width,height=960))
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert cards.evaluate_all('cards=>cards.every(c=>c.scrollWidth<=c.clientWidth+1)')
            assert cards.evaluate_all('''cards=>cards.every(card=>{
                const toolbar=card.querySelector('.bot-toolbar');
                const controls=[...toolbar.querySelectorAll('.bot-commands button, :scope > button, summary')];
                const bounds=card.getBoundingClientRect();
                return controls.every(el=>{const r=el.getBoundingClientRect();return r.left>=bounds.left-1&&r.right<=bounds.right+1;})&&
                  controls.every((el,i)=>controls.slice(i+1).every(other=>{const a=el.getBoundingClientRect(),b=other.getBoundingClientRect();
                    return Math.min(a.right,b.right)-Math.max(a.left,b.left)<1||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<1;
                  }))&&controls.filter(el=>el.textContent.trim()==='Emergency stop'||el.textContent.trim()==='Stop')
                    .every(el=>parseFloat(getComputedStyle(el).fontSize)>0);
            })'''), (layout,width)
            if width>=1280:
                assert cards.evaluate_all('''cards=>cards.every(card=>{
                    const toolbar=card.querySelector('.bot-toolbar');
                    const controls=toolbar.querySelectorAll('.bot-commands button,:scope > button,summary');
                    if(toolbar.clientWidth<=350)return true; // Visible safety labels may wrap in narrow cards.
                    return [...controls].every(el=>Math.abs(el.getBoundingClientRect().top-controls[0].getBoundingClientRect().top)<2)
                })'''), (layout,width)
            more=cards.first.locator('.bot-secondary summary')
            more.scroll_into_view_if_needed()
            geometry=cards.evaluate_all("cards=>cards.map(c=>{const r=c.getBoundingClientRect(),grid=c.parentElement.getBoundingClientRect();return [r.width,r.height,r.top-grid.top,r.left-grid.left].map(v=>Math.round(v*10)/10)})")
            more.click()
            panel=cards.first.locator('.bot-secondary > div')
            expect(panel).to_be_visible()
            expect(panel).to_have_attribute('data-side',re.compile('top|bottom'))
            assert panel.evaluate("e=>{const r=e.getBoundingClientRect(),main=e.closest('#terminal-content'),b=main.getBoundingClientRect();return r.left>=Math.max(0,b.left+main.clientLeft)&&r.right<=Math.min(innerWidth,b.left+main.clientLeft+main.clientWidth)&&r.top>=Math.max(0,b.top+main.clientTop)&&r.bottom<=Math.min(innerHeight,b.top+main.clientTop+main.clientHeight)}")
            after_geometry=cards.evaluate_all("cards=>cards.map(c=>{const r=c.getBoundingClientRect(),grid=c.parentElement.getBoundingClientRect();return [r.width,r.height,r.top-grid.top,r.left-grid.left].map(v=>Math.round(v*10)/10)})")
            assert after_geometry==geometry,(layout,width,geometry,after_geometry)
            p.keyboard.press('Escape')
            expect(more).to_be_focused()
            expect(panel).to_be_hidden()
            p.screenshot(path=output/f'bots-{layout}-{width}.png',animations='disabled')
    more=cards.nth(2).locator('.bot-secondary summary')
    more.click()
    expect(cards.nth(2).locator('.bot-secondary > div')).to_be_visible()
    p.keyboard.press('Escape')
    expect(more).to_be_focused()
    more.click()
    archive=cards.nth(2).locator('.bot-secondary-menu').get_by_role('button',name='Archive',exact=True)
    expect(archive).to_be_enabled()
    archive.click()
    retirement=p.get_by_role('dialog')
    expect(retirement).to_contain_text('Archive SOLUSD · TESTNET')
    expect(retirement).to_contain_text('This permanently prevents restart')
    retirement.get_by_role('button',name='Cancel').click()
    expect(retirement).to_be_hidden()
    expect(more).to_be_focused()
    for name in ('Stop','Emergency stop'):
        cards.last.get_by_role('button',name=name,exact=True).click()
        dialog=p.get_by_role('dialog')
        expect(dialog).to_contain_text(name+'?')
        dialog.get_by_role('button',name='Cancel').click()
        expect(dialog).to_be_hidden()
    details=cards.first.get_by_role('button',name='Details for BTCUSD')
    details.click()
    expect(p.get_by_role('dialog')).to_be_visible()
    p.keyboard.press('Escape')
    expect(details).to_be_focused()
    assert not errors and not writes,(errors,writes)
    print('PASS bot identities, status, grid, list and details')

def ticker(p,errors):
    from playwright.sync_api import expect
    quotes=data['/market']['quotes']
    for quote,code in zip(quotes,['BTC','ETH','SOL','XRP','DOGE','AVAX','LINK']):
        quote['classification']=dict(provider='delta-india',environment='india-testnet',contractType='perpetual',
                                     assetClass='crypto',exposureClass='crypto',underlying=code)
    quotes[0]['iconUrl']='https://external.invalid/btc.svg'
    quotes[1]['iconUrl']='/assets/instruments/BTC.svg'  # wrong, despite valid local path
    quotes[2]['iconUrl']='/assets/instruments/../untrusted.svg'
    quotes[2]['at']=1
    metal={**quotes[3]['classification'],'assetClass':'metal','exposureClass':'metal','underlying':'SILVER'}
    backed={**quotes[3]['classification'],'exposureClass':'metal','underlying':'PAXG'}
    quotes.extend([{**quotes[3],'symbol':'1000SHIBUSD','price':'0.00001234','classification':None,
                    'iconUrl':'/assets/instruments/missing.svg'},
                   {**quotes[3],'symbol':'SILVERUSD','price':'40','classification':metal,
                    'iconUrl':'/assets/instruments/gold.svg'},
                   {**quotes[3],'symbol':'PAXGUSD','classification':backed,
                    'iconUrl':'/assets/instruments/gold.svg'}])
    # An absent curated static asset must degrade to the text badge rather
    # than displaying an unrelated mark, while quote identity stays intact.
    p.route('**/assets/instruments/LINK.svg',lambda route:route.abort())
    unexpected=[]
    allowed={f'/assets/instruments/{asset}.svg' for asset in ('BTC','ETH','SOL','XRP','DOGE','AVAX','LINK','silver')}
    def observed(req):
        url=urlsplit(req.url)
        if url.hostname!='terminal.invalid' or (url.path.startswith('/assets/instruments/') and url.path not in allowed) or 'untrusted.svg' in url.path:
            unexpected.append(req.url)
    p.on('request',observed)
    p.goto(origin+'/Automation-page?mode=testnet')
    track=p.locator('.atlas-track')
    rows=track.locator('div:first-child > a')
    expect(rows).to_have_count(len(quotes))
    expect(rows.first.locator('img')).to_have_attribute('src','/assets/instruments/BTC.svg')
    expect(rows.nth(1).locator('img')).to_have_attribute('src','/assets/instruments/ETH.svg')
    expect(rows.nth(2).locator('img')).to_have_attribute('src','/assets/instruments/SOL.svg')
    expect(rows.nth(6).locator('.atlas-instrument')).to_have_text('LI')
    expect(rows.nth(7).locator('.atlas-instrument')).to_have_text('10')
    expect(rows.nth(7).locator('img')).to_have_count(0)
    expect(rows.nth(8).locator('img')).to_have_attribute('src','/assets/instruments/silver.svg')
    expect(rows.last.locator('.atlas-instrument')).to_have_text('PA')
    expect(rows.last.locator('img')).to_have_count(0)
    assert 'Delayed' in rows.nth(2).get_attribute('aria-label')
    p.get_by_role('button',name='Pause ticker').click()
    expect(track).to_have_css('animation-play-state','paused')
    p.mouse.move(300,200)
    track.evaluate('el=>el.getAnimations()[0].currentTime=0')
    for width in (1920,1440,1280,390):
        p.set_viewport_size(dict(width=width,height=844))
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert track.evaluate("""el=>{
          const first=el.firstElementChild;
          const sizes=[...first.children].map(link=>link.getBoundingClientRect().width);
          return el.parentElement.clientWidth>=Math.max(...sizes) &&
             Math.min(...sizes)<190 && Math.max(...sizes)>Math.min(...sizes)+20 &&
             [...first.children].every(link=>link.getBoundingClientRect().right-link.lastElementChild.getBoundingClientRect().right<=11);
        }""")
        p.locator('.atlas-header').screenshot(path=output/f'ticker-{width}.png')
    p.set_viewport_size(dict(width=1920,height=1080))
    p.evaluate("localStorage.setItem('tradeastra-theme','light')")
    p.reload()
    expect(rows.first.locator('img')).to_be_visible()
    p.get_by_role('button',name='Pause ticker').click()
    track.evaluate('el=>el.getAnimations()[0].currentTime=0')
    p.locator('.atlas-header').screenshot(path=output/'ticker-light.png')
    # A short feed can require several visual copies, with just one set of links for keyboard users.
    del quotes[2:]
    p.reload()
    expect(rows).to_have_count(2)
    expect(track.get_by_role('link')).to_have_count(2)
    p.wait_for_function("""()=>{const t=document.querySelector('.atlas-track');
      return t.offsetWidth-t.firstElementChild.offsetWidth>=t.parentElement.clientWidth}""")
    p.get_by_role('button',name='Pause ticker').click()
    p.get_by_role('button',name='Resume ticker').click()
    p.mouse.move(800,200)
    expect(track).to_have_css('animation-play-state','running')
    # In ordinary motion mode, keyboard focus pauses the animation and
    # hides duplicate cycles, but retains the decorative icon in the real link.
    rows.first.focus()
    p.keyboard.press('Tab')
    expect(rows.nth(1)).to_be_focused()
    expect(track).to_have_css('animation-play-state','paused')
    expect(track.locator(':scope > div[aria-hidden=true]').first).to_be_hidden()
    expect(rows.nth(1).locator('img')).to_be_visible()
    p.emulate_media(reduced_motion='reduce')
    expect(track.locator(':scope > div')).to_have_count(1)
    expect(track).to_have_css('animation-name','none')
    rows.nth(1).focus()
    p.keyboard.press('Enter')
    expect(p).to_have_url(origin+'/analysis?symbol=ETHUSD')
    assert not unexpected and not errors and not writes,(unexpected,errors,writes)
    print('PASS adaptive ticker, verified asset identity, local fallback, no unexpected icon requests, pause, reduced motion and chart links')

with sync_playwright() as pw:
    if '--device-alerts' in sys.argv:
        # The service worker script request does not go through page.route.
        from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
        from threading import Thread
        from playwright.sync_api import expect
        class Worker(BaseHTTPRequestHandler):
            def do_GET(self):
                if self.path!='/tradeastra-notices/sw.js':
                    return self.send_error(404)
                self.send_response(200)
                self.send_header('Content-Type','application/javascript')
                self.end_headers()
                self.wfile.write((dist/self.path[1:]).read_bytes())
        server=ThreadingHTTPServer(('127.0.0.1',0),Worker)
        import base64, hashlib, ssl, subprocess, tempfile
        with tempfile.TemporaryDirectory() as directory:
            key, cert = Path(directory)/'key.pem', Path(directory)/'cert.pem'
            subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-keyout',str(key),'-out',str(cert),'-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            pub=subprocess.check_output(['openssl','x509','-in',str(cert),'-pubkey','-noout'])
            der=subprocess.check_output(['openssl','pkey','-pubin','-outform','DER'],input=pub)
            pin=base64.b64encode(hashlib.sha256(der).digest()).decode()
            tls=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);tls.load_cert_chain(cert,key)
            server.socket=tls.wrap_socket(server.socket,server_side=True)
        Thread(target=server.serve_forever,daemon=True).start()
        origin='https://127.0.0.1:'+str(server.server_port)
        b=pw.chromium.launch(executable_path=os.environ.get('TA_CHROMIUM_BIN','/usr/bin/chromium'),
            args=['--disable-background-networking','--ignore-certificate-errors-spki-list='+pin])
        def notice(digit):
            return dict(id=digit*64,source='paper',category='risk',severity='warning',type='RISK_WARNING',
                        occurredAt=stamp,read=False,resourceId=user,revision=None,hypothetical=False,
                        environment='PAPER',provider='simulation')
        inbox=data['/notifications']=dict(items=[notice('a')],unreadCount=1,muted=[],nextCursor=None)
        context=b.new_context(permissions=['notifications'])
        p=context.new_page()
        p.route('**/*',route)
        p.set_default_timeout(8000)
        p.goto(origin+'/')
        p.get_by_role('button',name='Skip tour').click()
        p.locator('.notice-bell').click()
        dialog=p.get_by_role('dialog',name='Notifications')
        def button(name): return dialog.get_by_role('button',name=name,exact=True)
        assert p.evaluate('async()=> (await navigator.serviceWorker.getRegistrations()).length')==0
        button('Enable alerts').click()
        expect(button('Turn off')).to_be_visible()
        notices="""async()=> {
          const [reg]=await navigator.serviceWorker.getRegistrations();
          return (await reg.getNotifications()).map(n=>[n.title,n.body,n.tag]);
        }"""
        # Chromium updates the notification list asynchronously. Check the
        # count and privacy-sensitive payloads together on the same read.
        def expect_notices(expected):
            from time import monotonic
            deadline=monotonic()+8
            while True:
                actual=sorted(p.evaluate(notices))
                if actual==sorted(expected):
                    return
                if monotonic()>=deadline:
                    raise AssertionError((expected,actual))
                p.wait_for_timeout(100)
        enabled=['TradeAstra','Device alerts are enabled.','tradeastra-test']
        activity=['TradeAstra','New workspace activity. Open your inbox to review.','tradeastra-inbox']
        expect_notices([enabled])
        inbox.update(items=[notice('b'),notice('a')],unreadCount=2)
        button('Refresh').click()
        expect_notices([enabled,activity])
        button('Turn off').click()
        expect_notices([])
        expect(button('Enable alerts')).to_be_visible()
        inbox.update(items=[notice('c')],unreadCount=1)
        button('Refresh').click()
        expect(dialog.get_by_text('1 unread across unmuted categories')).to_be_visible()
        assert not p.evaluate(notices) and not writes
        context.close()
        server.shutdown()
        server.server_close()
        b.close()
        print('PASS opt-in, service worker, private alerts and opt-out')
        sys.exit(0)
    b=pw.chromium.launch(executable_path=os.environ.get('TA_CHROMIUM_BIN','/usr/bin/chromium'),args=['--disable-dev-shm-usage'])
    p=b.new_page(service_workers='block')
    p.route('**/*',route)
    p.set_default_timeout(3500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    if '--stability' in sys.argv:
        from playwright.sync_api import expect
        p.set_default_timeout(12000)
        p.set_viewport_size(dict(width=1440,height=900))
        p.goto(origin+'/markets?symbol=BTCUSD')
        expect(p.get_by_text('Market screener',exact=False).first).to_be_visible()
        p.evaluate("""()=>{window.stabilityDoc=1;document.querySelector('a[href="/markets"]').dataset.stability='mounted'}""")
        hold_session=True
        p.evaluate("()=>{const c=new BroadcastChannel('tradeastra-session');c.postMessage('refresh');c.close()}")
        expect(p.get_by_text('Verifying your session…')).to_be_visible()
        assert len(held_session)==1
        assert p.locator('a[data-stability=mounted]').count()==1
        assert p.locator('a[data-stability=mounted]').is_hidden()
        # A second boundary signal arrives after the first GET started. That
        # response alone may not verify the current cookie, even if successful.
        p.evaluate("()=>{const c=new BroadcastChannel('tradeastra-session');c.postMessage('refresh');c.close()}")
        p.wait_for_timeout(100)
        with p.expect_request(lambda request:request.url.endswith('/api/v1/session')):
            held_session.pop().fulfill(json=data['/session'])
        expect(p.get_by_text('Verifying your session…')).to_be_visible()
        assert p.locator('a[data-stability=mounted]').is_hidden()
        hold_session=False
        held_session.pop().fulfill(json=data['/session'])
        expect(p.get_by_text('Verifying your session…')).to_have_count(0)
        expect(p.locator('a[data-stability=mounted]')).to_be_visible()
        assert p.evaluate('window.stabilityDoc')==1
        hold_view=True
        p.locator('a[href="/settings"]').first.click()
        overlay=p.locator('.astra-launch-overlay')
        expect(overlay).to_be_visible()
        assert p.locator('#root').evaluate('el=>el.inert')
        assert p.locator('a[data-stability=mounted]').count()==1
        alpha=overlay.evaluate("el=>getComputedStyle(el).backgroundColor")
        assert re.search(r'/ 0\.36\)',alpha),alpha
        card_style=overlay.locator('.astra-launch-card').evaluate("el=>{const s=getComputedStyle(el);return {background:s.backgroundColor,border:s.borderTopWidth,shadow:s.boxShadow}}")
        assert card_style=={'background':'rgba(0, 0, 0, 0)','border':'0px','shadow':'none'},card_style
        hold_view=False
        profile_401=True
        reads=calls.count("/session")
        view,path=held_view.pop();view.fulfill(path=path)
        expect(overlay).to_have_count(0)
        p.wait_for_function('()=>!document.getElementById("root").inert')
        # A stale resource 401 prompts one authoritative recheck, not sign-in or replay.
        p.wait_for_timeout(500)
        assert calls.count('/session')>reads
        assert p.evaluate('window.stabilityDoc')==1
        p.locator('a[href="/markets"]').first.click()
        expect(p.get_by_text('Market screener',exact=False).first).to_be_visible()
        # Deliberately change authorization: no old mounted workspace may survive.
        data['/session']['sessionRevision']='2'
        p.evaluate("()=>{const c=new BroadcastChannel('tradeastra-session');c.postMessage('refresh');c.close()}")
        expect(p.locator('a[data-stability=mounted]')).to_have_count(0)
        expect(p.get_by_text('Market screener',exact=False).first).to_be_visible()
        assert p.evaluate('window.stabilityDoc')==1
        # Authoritative temporary outage is recoverable and does not navigate.
        hold_session=True
        p.evaluate("()=>{const c=new BroadcastChannel('tradeastra-session');c.postMessage('refresh');c.close()}")
        expect(p.get_by_text('Verifying your session…')).to_be_visible()
        hold_session=False;held_session.pop().fulfill(status=503,json={})
        expect(p.get_by_role('heading',name='Connection unavailable')).to_be_visible()
        assert p.evaluate('window.stabilityDoc')==1
        p.get_by_role('button',name='Retry connection').click()
        expect(p.get_by_text('Market screener',exact=False).first).to_be_visible()
        # Pages proxy can return an empty upstream 502 during a compatible API
        # replacement. Unlike a verified 401, this is not evidence of sign-out.
        recovery_url=p.url
        login_reads=calls.count('/auth/login')
        prior_writes=list(writes)
        protected=p.locator('[data-ta-private-session]')
        expect(protected).to_have_count(1)
        hold_session=True
        p.evaluate("()=>{const c=new BroadcastChannel('tradeastra-session');c.postMessage('refresh');c.close()}")
        expect(p.get_by_text('Verifying your session…')).to_be_visible()
        assert protected.evaluate('el=>el.inert')
        hold_session=False
        held_session.pop().fulfill(status=502,body='')
        expect(p.get_by_role('heading',name='Connection unavailable')).to_be_visible()
        expect(protected).to_have_count(0)
        expect(p.get_by_text('Market screener',exact=False).first).to_have_count(0)
        assert p.url==recovery_url and p.evaluate('window.stabilityDoc')==1
        assert calls.count('/auth/login')==login_reads and writes==prior_writes
        p.get_by_role('button',name='Retry connection').click()
        expect(p.get_by_text('Market screener',exact=False).first).to_be_visible()
        expect(p.get_by_role('heading',name='Connection unavailable')).to_have_count(0)
        assert p.url==recovery_url and p.evaluate('window.stabilityDoc')==1
        assert calls.count('/auth/login')==login_reads and writes==prior_writes
        # Only authoritative 401 initiates the protected sign-in flow.
        hold_session=True
        p.evaluate("()=>{const c=new BroadcastChannel('tradeastra-session');c.postMessage('refresh');c.close()}")
        expect(p.get_by_text('Verifying your session…')).to_be_visible()
        hold_session=False;held_session.pop().fulfill(status=401,json={})
        expect(p.get_by_role('heading',name='Fixture sign-in required')).to_be_visible()
        assert calls.count('/auth/login')==1
        assert not writes and not errors, (writes,errors)
        print('PASS same-session single-flight, authorization redaction, no document reload, 64% transparent blocking route overlay, changed grant resets shell')
        b.close();sys.exit(0)
    if '--signals' in sys.argv:
        from playwright.sync_api import expect
        p.set_viewport_size(dict(width=1440,height=900))
        p.goto(origin+'/')
        p.get_by_role('button',name='Skip tour').click()
        chart=p.get_by_label('Chart instrument',exact=True)
        chart.select_option('ETHUSD')
        nav=p.locator('a[href="/analysis"]').first
        nav.click()
        expect(chart).to_have_value('ETHUSD')
        p.locator('a[href="/markets"]').first.click()
        p.get_by_role('button',name='SOLUSD',exact=True).click()
        nav.click()
        expect(chart).to_have_value('SOLUSD')
        p.get_by_role('button',name='Analyze',exact=True).click()
        report=p.get_by_role('region',name='Technical analysis results')
        expect(report).to_contain_text('Buy')
        expect(report).to_contain_text('Target 2')
        expect(report).to_contain_text('MACD ↑')
        expect(p.get_by_text('Last closed · O',exact=False)).to_have_count(0)
        expect(report.get_by_text('Hypothetical setup')).to_have_count(0)
        expect(report.locator('.ta-readings button')).to_have_count(8)
        for side in ('bullish','bearish'):
            assert report.locator(f'[data-direction="{side}"]').first.evaluate(
                'el=>getComputedStyle(el).backgroundColor.endsWith(", 0.4)")')
        help_button=report.get_by_role('button',name='About setup rules')
        help_button.hover()
        expect(p.get_by_role('tooltip')).to_contain_text('three candles')
        p.keyboard.press('Escape')
        report.get_by_role('button',name='About MACD').focus()
        expect(p.get_by_role('tooltip')).to_contain_text('slow EMA')
        p.keyboard.press('Escape')
        p.locator('#terminal-content').evaluate('el=>el.scrollTop=0')
        for width in (1440,390):
            p.set_viewport_size(dict(width=width,height=900))
            p.wait_for_timeout(250)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert report.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
            assert p.locator('.ta-canvas').bounding_box()['height'] >= 1000
            p.screenshot(path=output/f'research-{width}.png')
            p.get_by_role('button',name='View evidence',exact=False).click()
            expect(report.get_by_text('Indicator evidence')).to_be_in_viewport()
            p.screenshot(path=output/f'evidence-{width}.png')
            p.locator('#terminal-content').evaluate('el=>el.scrollTop=0')
        p.get_by_role('button',name='Indicators',exact=True).click()
        settings=p.get_by_role('dialog',name='Indicators')
        expect(settings.locator('input:checked')).to_have_count(9)
        settings.get_by_role('button',name='Hide All').click()
        expect(settings.locator('input:checked')).to_have_count(0)
        expect(report).to_contain_text('Buy')
        settings.get_by_role('button',name='Show All').click()
        expect(settings.locator('input:checked')).to_have_count(9)
        p.keyboard.press('Escape')
        chart.select_option('ETHUSD')
        expect(report).to_have_count(0)
        assert not errors and not writes,(errors,writes)
        print('PASS instrument handoff, history, signals, responsive evidence and reset')
        b.close()
        sys.exit(0)
    if '--ticker' in sys.argv:
        ticker(p,errors)
        b.close()
        sys.exit(0)
    if '--bot-cards' in sys.argv:
        bot_cards(p,errors)
        b.close()
        sys.exit(0)
    if '--activity' in sys.argv:
        activity_tables(p,errors)
        b.close()
        sys.exit(0)
    if '--portfolio' in sys.argv:
        portfolio(p,errors)
        b.close()
        sys.exit(0)
    if '--markets' in sys.argv:
        markets(p,errors)
        b.close()
        sys.exit(0)
    if '--advanced' in sys.argv:
        advanced(p,errors)
        b.close()
        sys.exit(0)
    if any(flag in sys.argv for flag in ('--routes', '--broker-headers', '--command-metrics', '--drawer-focus', '--expert-picks-route', '--markets-heading', '--ux-shell-markets', '--candle-strategies')):
        workspaces(p,errors)
        b.close()
        sys.exit(0)
    p.goto(origin+'/Automation-page?mode=testnet')
    try:
        p.locator('.bot-card').first.wait_for()
    except Exception:
        print(errors,p.locator('body').inner_text()[:750])
        raise
    for theme in ['dark','light']:
        p.evaluate('t=>localStorage.setItem("tradeastra-theme",t)',theme)
        for width,height in [(1440,900),(1920,1080),(390,844)]:
            p.set_viewport_size(dict(width=width,height=height))
            p.reload()
            p.locator('.bot-card').first.wait_for()
            p.get_by_text('94670.50',exact=True).first.wait_for(state='attached')
            p.wait_for_timeout(160)
            p.screenshot(path=output/f'{theme}-{width}.png')
            assert p.locator('.bot-card').count()==3
            if not baseline:
                assert p.evaluate('document.documentElement.scrollWidth')<=width
                assert p.locator('.atlas-header').bounding_box()['height']==(80 if width<=620 else 46)
            print(theme,width,p.locator('h1').first.bounding_box()['y'])
    if not baseline:
        from playwright.sync_api import expect
        def button(name):
            return p.get_by_role('button',name=name,exact=True)
        def settings():
            button('Workspace settings').click()
            expect(p.get_by_role('combobox',name='Organization')).to_have_value(tenant)
        assert p.title()=='Automation Studio · TradeAstra'
        button('Open navigation').click()
        settings()
        expect(p.get_by_role('dialog',name='Workspace settings')).to_be_visible()
        p.screenshot(path=output/'drawer.png')
        p.keyboard.press('Escape')
        expect(p.get_by_role('dialog',name='Workspace settings')).to_have_count(0)
        expect(button('Sign out')).to_be_visible()
        p.keyboard.press('Escape')
        p.set_viewport_size(dict(width=1440,height=900))
        p.reload()
        p.locator('.bot-card').first.wait_for()
        button('Collapse navigation').focus()
        p.keyboard.press('Enter')
        button('Expand navigation').click()
        settings()
        directory=p.get_by_role('combobox',name='Account directory mode')
        wallet=p.get_by_role('combobox',name='Authorized account')
        directory.select_option('BACKTEST')
        expect(wallet.locator('option')).to_have_count(2)
        expect(p.locator('.atlas-mode')).to_contain_text('TESTNET')
        p.screenshot(path=output/'directory.png')
        wallet.select_option(account)
        p.get_by_text('Loading capabilities…').wait_for(state='detached')
        expect(button('Workspace settings')).to_have_attribute('aria-expanded','false')
        settings()
        expect(directory).to_have_value('BACKTEST')
        expect(wallet).to_have_value(account)
        expect(p.locator('.atlas-mode')).to_contain_text('TESTNET')
        p.keyboard.press('Escape')
        expect(p.get_by_role('dialog',name='Workspace settings')).to_have_count(0)
        track=p.locator('.atlas-track')
        button('Pause ticker').click()
        expect(track).to_have_css('animation-play-state','paused')
        button('Resume ticker').click()
        p.mouse.move(1100,300)
        expect(track).to_have_css('animation-play-state','running')
        p.locator(".atlas-window").hover()
        expect(track).to_have_css('animation-play-state','paused')
        p.mouse.move(1100,300)
        symbol=track.locator('a').nth(1)
        symbol.focus()
        expect(track).to_have_css('animation-play-state','paused')
        expect(p.locator('.atlas-health')).to_have_text('TESTNET')
        expect(p.locator('.atlas-health')).to_have_attribute('data-warning','true')
        assert 'Delayed' in track.locator('a').nth(2).get_attribute('aria-label')
        p.keyboard.press('Enter')
        chart=p.get_by_role('combobox',name='Chart instrument')
        expect(chart).to_have_value('ETHUSD')
        track.locator('a').first.focus()
        p.keyboard.press('Enter')
        def public_chart(index):
            symbol=symbols[index]
            expect(p).to_have_url(origin+'/analysis?symbol='+symbol)
            expect(chart).to_have_value(symbol)
            expect(p.locator('.b16-market h2')).to_contain_text(symbol)
            expect(p.locator('.b16-market small')).to_contain_text('C '+prices[index])
            expect(p.locator('.b16-market canvas').first).to_be_visible()
            expect(p.locator('.pick-chart-page')).to_have_count(0)
        def btc_ticker():
            track.locator('a').first.focus()
            p.keyboard.press('Enter')
            public_chart(0)
        public_chart(0)
        chart.select_option('ETHUSD')
        public_chart(1)
        button('Add to watchlist').click()
        btc_ticker()
        button('Watchlist').click()
        p.get_by_role('dialog',name='Watchlist').get_by_role('button',name='ETHUSD').click()
        public_chart(1)
        btc_ticker()
        p.go_back()
        public_chart(1)
        p.go_forward()
        public_chart(0)

        # Switch chart types without loading another document or changing the pathname.
        pick_url='/analysis?pickId='+pick_id+'&revision=1&mode=testnet'
        p.evaluate('url=>history.pushState(null,"",url)',pick_url)
        pick=p.get_by_label('Authorized high, low and close chart',exact=True)
        expect(pick).to_be_visible()
        expect(chart).to_have_count(0)
        btc_ticker()
        p.go_back()
        expect(pick).to_be_visible()
        p.go_forward()
        public_chart(0)
        print("PASS URL, dropdown, watchlist, ticker, candle data, pick handoff and history")
        p.emulate_media(reduced_motion='reduce')
        expect(track).to_have_css('animation-name','none')
        held=[]
        p.clock.install()
        p.route('**/api/v1/session',lambda r:held.append(r))
        p.reload()
        expect(p.get_by_text('Checking session…')).to_be_visible()
        expect(p.locator('.astra-candle').first).to_have_css('animation-name','none')
        p.screenshot(path=output/'loading.png')
        p.clock.fast_forward(16000)
        expect(button('Reload workspace')).to_be_visible()
        held[0].fulfill(status=503,json={})
        expect(button('Retry connection')).to_be_visible()
        print("PASS directory, selection, drawer, keyboard, ticker, chart routing, reduced motion, loader timeout and outage")
    assert not errors and not writes,errors
    b.close()
