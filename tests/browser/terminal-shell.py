"""Compiled standard app only. Intercept every request, with no mutation handlers."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
import datetime as dt
import sys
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
strategies = [dict(id=f'TA-00{i+1}.futures@1',label=name) for i,name in enumerate(['Trend Rider','Channel Breaker','Range Master'])]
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
writes=[]
def route(r):
    u=urlsplit(r.request.url)
    if r.request.method!='GET':
        writes.append(r.request.method)
        return r.abort()
    if u.hostname!='terminal.invalid': return r.abort()
    if u.path.startswith('/api/v1/'):
        key=u.path[7:]
        if key=='/market' and u.query:
            from urllib.parse import parse_qs
            params=parse_qs(u.query)
            symbol=params['symbol'][0]
            price=prices[symbols.index(symbol)]
            bar=dict(time=1700000000,open=price,high=price,low=price,close=price,volume=None)
            return r.fulfill(json=dict(source='DELTA_INDIA_TESTNET',symbol=symbol,frame=params['frame'][0],bars=[bar]))
        if key not in data: raise AssertionError(key)
        return r.fulfill(json=data[key])
    path=dist/u.path.lstrip('/')
    r.fulfill(path=path if path.is_file() else dist/'index.html')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--disable-dev-shm-usage'])
    p=b.new_page(service_workers='block')
    p.route('**/*',route)
    p.set_default_timeout(3500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(origin+'/?mode=testnet')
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
                assert p.locator('.atlas-header').bounding_box()['height']==46
            print(theme,width,p.locator('h1').first.bounding_box()['y'])
    if not baseline:
        from playwright.sync_api import expect
        def button(name):
            return p.get_by_role('button',name=name,exact=True)
        def settings():
            button('Workspace settings').click()
            expect(p.get_by_role('combobox',name='Organization')).to_have_value(tenant)
        assert p.title()=='Command Center · TradeAstra'
        button('Open navigation').click()
        settings()
        expect(button('Sign out')).to_be_visible()
        p.screenshot(path=output/'drawer.png')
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
        expect(button('TESTNET (Delta India)')).to_have_attribute('aria-pressed','true')
        p.screenshot(path=output/'directory.png')
        wallet.select_option(account)
        p.get_by_text('Loading capabilities…').wait_for(state='detached')
        expect(button('Workspace settings')).to_have_attribute('aria-expanded','false')
        settings()
        expect(directory).to_have_value('BACKTEST')
        expect(wallet).to_have_value(account)
        expect(button('TESTNET (Delta India)')).to_have_attribute('aria-pressed','true')
        button('Workspace settings').click()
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
        p.locator('.b16-market button').filter(has_text='ETHUSD').click()
        public_chart(1)
        btc_ticker()
        p.go_back()
        public_chart(1)
        p.go_forward()
        public_chart(0)

        # Switch chart types without loading another document or changing the pathname.
        pick_url='/analysis?pickId='+pick_id+'&revision=1'
        p.evaluate('url=>history.pushState(null,"",url)',pick_url)
        pick=p.get_by_label('Synthetic high, low and close chart',exact=True)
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
