"""Compiled isolated TESTNET resume review, no real network or exchange action."""
import datetime as dt, os, uuid
from pathlib import Path
from email.utils import format_datetime
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect
expect.set_options(timeout=30000)
dist=Path(os.environ['TA_STANDARD_DIST'])
strategy=dict(id='TA-001.futures@1',label='Trend Rider')
symbols=['BTCUSD','ETHUSD','SOLUSD','XRPUSD','DOGEUSD','NVDAUSD','AVAXUSD']
ids=[str(uuid.uuid4()) for _ in symbols]
instruments=[dict(id=str(84+i),symbol=s,kind='perpetual_futures',tick='0.01',lot='0.001',settlementCurrency='USD',markPrice='100',maxLeverage='10') for i,s in enumerate(symbols)]
iso=lambda v:v.isoformat(timespec='milliseconds').replace('+00:00','Z')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('TA_CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
    for width,height in [(1920,1080),(1440,900),(1280,800),(390,844)]:
        tenant,user,account=[str(uuid.uuid4()) for _ in range(3)]
        page=browser.new_page(viewport=dict(width=width,height=height),service_workers='block',reduced_motion='reduce')
        epoch=dt.datetime.now(dt.timezone.utc);page.clock.set_fixed_time(epoch)
        cut=iso(epoch-dt.timedelta(seconds=1));state=dict(cut=cut,preview='blocked',post_error=True,posts=[],reads=0,unexpected=[],errors=[])
        page.on('pageerror',lambda error:state['errors'].append(str(error)))
        bots=[dict(id=ids[i],revision='1' if i==0 else '4',state=['stopped','stopped','paused','emergency_stopped','stopped','stopped','paused'][i],
           instrumentId=str(84+i),symbol=s,strategyId=strategy['id'],frame='5m',positionSize='1',maxPositionSize='4',maxDailyLoss='100',stopLossPct='1',takeProfitPct='2',leverage='1',
           lastSignal=None,lastError='daily loss limit reached' if i==6 else None,activity=[dict(at=cut,event='created',detail='Fixture')] if i==0 else [],orders=[],fills=[],pnl=dict(realized=None,unrealized=None)) for i,s in enumerate(symbols)]
        def rows():
            return [dict(id=b['id'],revision=b['revision'],generation='1',instrumentId=b['instrumentId'],symbol=b['symbol'],lifecycle='quarantined' if i==5 else b['state'],
                confirmedLots=['0','2','0','0',None,'0','0'][i],reason=['flat','account_not_flat','not_stopped','emergency_pending','incomplete_inventory','quarantined','not_stopped'][i],
                quarantined=i==5,archivedAt=None,disposition='quarantine' if i==5 else None,actions=[],snapshotFresh=True,verifiedAt=state['cut']) for i,b in enumerate(bots)]
        def board():return dict(mode='TESTNET',brokerState='connected',strategies=[strategy],frames=['5m'],instruments=instruments,items=bots)
        def getpreview(i):
            b=bots[i];base=dict(mode='TESTNET',id=b['id'],revision=b['revision'],generation='1',instrumentId=b['instrumentId'],symbol=b['symbol'],state=b['state'],previouslyRun=True,
                observedAt=state['cut'],snapshotFresh=True,positionLots='2' if i==1 else '0',recordedLots='2' if i==1 else '0',workingOrders=0,
                eligibility='attributed_open' if i==1 else 'flat',action='resume',blockers=[],proof=('a' if state['reads']%2 else 'b')*64)
            if state['preview']=='blocked':base.update(eligibility='reconciliation_required',action=None,blockers=['working_orders','position_mismatch'],proof=None,workingOrders=1,positionLots='1')
            if state['preview']=='malformed':base.update(generation='2')
            if state['preview']=='expired':base.update(observedAt=iso(epoch-dt.timedelta(seconds=16)))
            return base
        def route(r):
            u=urlsplit(r.request.url);key=u.path[7:] if u.path.startswith('/api/v1/') else ''
            if u.hostname!='terminal.invalid':state['unexpected'].append(u.hostname);return r.abort()
            if r.request.method!='GET':
                if key!='/testnet/bots' or r.request.method!='POST':state['unexpected'].append((r.request.method,key));return r.abort()
                body=r.request.post_data_json;state['posts'].append(body)
                assert body==dict(action='resume',id=ids[1],revision='4',reconciliationProof=state['last_proof']),body
                assert r.request.headers.get('x-csrf-token')=='x'*43 and r.request.headers.get('idempotency-key')
                if state['post_error']:return r.fulfill(status=409,json={'code':'testnet_resume_preview_changed'})
                bots[1]['revision']='5';bots[1]['state']='running';return r.fulfill(json=dict(bot=bots[1],board=board()))
            if not key:
                path=dist/u.path.lstrip('/');return r.fulfill(path=path if path.is_file() else dist/'index.html')
            if key=='/session':return r.fulfill(json=dict(userId=user,tenantId=tenant,sessionRevision='1',csrfToken='x'*43,expiresAt=iso(epoch+dt.timedelta(hours=1)),permissions=['account.read','bot.manage','audit.read','catalog.read']))
            if key=='/tenants':return r.fulfill(json=dict(items=[dict(tenantId=tenant,displayName='Resume fixture',state='active')]))
            if key=='/broker-connections':return r.fulfill(json={'items':[]})
            if key.startswith('/modes/') and key.endswith('/accounts'):
                return r.fulfill(json=dict(items=[dict(scope=dict(tenantId=tenant,accountId=account,mode=key.split('/')[2]),providerId='fixture',label='Synthetic fixture',baseCurrency='USD',positionMode='netted',state='ready',version='1',permissions=['account.read'])]))
            if key=='/testnet/execution':return r.fulfill(json=dict(armed=True))
            if key=='/market':return r.fulfill(json=dict(source='DELTA_INDIA_TESTNET',quotes=[dict(symbol='ETHUSD',price='100',change='0',volume=None,at=int(epoch.timestamp()*1000))]))
            if key=='/testnet/broker':
                position=dict(productId='85',symbol='ETHUSD',size='2',entryPrice='99',markPrice='100',margin='10',liquidationPrice=None,unrealizedPnl=None)
                return r.fulfill(json=dict(provider='delta-india',environment='india-testnet',mode='TESTNET',state='connected',enrolled=True,accountHint='Fixture',lastVerifiedAt=state['cut'],lastError=None,balances=[],positions=[position],orders=[],fills=[],instruments=instruments,pnl=dict(realized=None,unrealized=None,currency='USD')))
            if key=='/testnet/bots':return r.fulfill(json=board())
            if key=='/testnet/bots/lifecycle':return r.fulfill(json=dict(mode='TESTNET',items=rows()))
            if key=='/testnet/bots/resume-preview':
                bid=parse_qs(u.query)['id'][0];assert bid in (ids[1],ids[2]);assert r.request.headers.get('x-csrf-token')=='x'*43 and not r.request.headers.get('idempotency-key')
                state['reads']+=1;result=getpreview(ids.index(bid));state['last_proof']=result['proof'];return r.fulfill(json=result,headers={} if state['preview']=='no_clock' else {'Date':format_datetime(dt.datetime.fromisoformat(state['cut'].replace('Z','+00:00'))+dt.timedelta(seconds=1),usegmt=True)})
            return r.fulfill(status=503,json={})
        page.route('**/*',route)
        page.goto('https://terminal.invalid/Automation-page?mode=testnet')
        def card(symbol):return page.locator('.bot-card').filter(has_text=symbol)
        start=card('BTCUSD').get_by_role('button',name='Start',exact=True);resume=card('ETHUSD').get_by_role('button',name='Review Resume for ETHUSD')
        expect(start).to_be_enabled();expect(resume).to_be_enabled()
        expect(card('SOLUSD').get_by_role('button',name='Review Resume for SOLUSD')).to_be_enabled()
        for s in ['XRPUSD','DOGEUSD','NVDAUSD','AVAXUSD']:
            expect(card(s).get_by_role('button',name='Review Resume for '+s)).to_have_count(0)
            expect(card(s).get_by_role('button',name='Start',exact=True)).to_have_count(0)
        assert state['reads']==0 and not state['posts']
        state['preview']='valid';paused=card('SOLUSD').get_by_role('button',name='Review Resume for SOLUSD');paused.click()
        paused_dialog=page.get_by_role('dialog',name='Review Resume · SOLUSD');expect(paused_dialog.get_by_text('Verified flat and reconciled')).to_be_visible()
        expect(paused_dialog.get_by_role('button',name='Confirm Resume')).to_be_disabled();paused_dialog.get_by_role('button',name='Cancel').click()
        expect(paused_dialog).to_have_count(0);expect(paused).to_be_focused();assert not state['posts']
        page.get_by_role('button',name='List',exact=True).click();expect(resume).to_be_enabled()
        state['preview']='blocked';resume.click();dialog=page.get_by_role('dialog',name='Review Resume · ETHUSD')
        expect(dialog.get_by_text('Working orders remain on this instrument.',exact=False)).to_be_visible()
        expect(dialog.get_by_text('Observed position lots do not match',exact=False)).to_be_visible()
        expect(dialog.get_by_role('button',name='Confirm Resume')).to_be_disabled();assert not state['posts']
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.keyboard.press('Escape');expect(dialog).to_have_count(0);expect(resume).to_be_focused();assert not state['posts']
        resume.click();expect(dialog.get_by_text('Working orders remain',exact=False)).to_be_visible()
        state['preview']='malformed';dialog.get_by_role('button',name='Preview again').click()
        expect(dialog.get_by_text('Bot or account changed.',exact=False)).to_be_visible();expect(dialog.get_by_role('button',name='Confirm Resume')).to_be_disabled()
        state['preview']='expired';dialog.get_by_role('button',name='Preview again').click()
        expect(dialog.get_by_text('Evidence has changed, expired',exact=False)).to_be_visible();expect(dialog.get_by_role('button',name='Confirm Resume')).to_be_disabled()
        state['preview']='no_clock';dialog.get_by_role('button',name='Preview again').click()
        expect(dialog.get_by_text('verified server clock is unavailable',exact=False)).to_be_visible();expect(dialog.get_by_role('button',name='Confirm Resume')).to_be_disabled()
        state['preview']='valid';dialog.get_by_role('button',name='Preview again').click()
        expect(dialog.get_by_text('Existing open position reconciled to this bot')).to_be_visible()
        dialog.get_by_role('checkbox').check();expect(dialog.get_by_role('button',name='Confirm Resume')).to_be_enabled()
        original_cut=state['cut'];advanced_cut=iso(epoch-dt.timedelta(milliseconds=500));state['cut']=advanced_cut
        with page.expect_response(lambda res:'/api/v1/testnet/broker?' in res.url):
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        expect(dialog.get_by_text('Evidence has changed, expired',exact=False)).to_be_visible()
        state['cut']=original_cut
        with page.expect_response(lambda res:'/api/v1/testnet/broker?' in res.url):
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        expect(dialog.get_by_role('button',name='Confirm Resume')).to_be_disabled();expect(dialog.get_by_role('checkbox')).to_have_count(0)
        state['cut']=advanced_cut
        with page.expect_response(lambda res:'/api/v1/testnet/broker?' in res.url):
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        dialog.get_by_role('button',name='Preview again').click()
        expect(dialog.get_by_role('checkbox')).not_to_be_checked();dialog.get_by_role('checkbox').check();expect(dialog.get_by_role('button',name='Confirm Resume')).to_be_enabled()
        page.clock.set_fixed_time(epoch+dt.timedelta(seconds=15));expect(dialog.get_by_text('Evidence has changed, expired',exact=False)).to_be_visible()
        expect(dialog.get_by_role('button',name='Confirm Resume')).to_be_disabled();assert not state['posts']
        page.clock.set_fixed_time(epoch);page.wait_for_timeout(400)
        expect(dialog.get_by_role('button',name='Confirm Resume')).to_be_disabled();expect(dialog.get_by_role('checkbox')).to_have_count(0)
        assert not state['posts']
        page.clock.set_fixed_time(epoch+dt.timedelta(seconds=15))
        dialog.get_by_role('button',name='Cancel').click();expect(dialog).to_have_count(0)
        state['cut']=iso(epoch+dt.timedelta(seconds=14));page.reload();expect(resume).to_be_enabled();resume.click()
        expect(dialog.get_by_text('Existing open position reconciled to this bot')).to_be_visible()
        expect(dialog.get_by_role('checkbox')).not_to_be_checked()
        expect(dialog.get_by_text('Resume does not close an existing position.',exact=False)).to_be_visible()
        expect(dialog.get_by_text('continuous or native stop-order protection is not established.',exact=False)).to_be_visible()
        expect(dialog.get_by_text('remains open and protected',exact=False)).to_have_count(0)
        expect(dialog.get_by_text('2 lots',exact=True)).to_have_count(2)
        confirm=dialog.get_by_role('button',name='Confirm Resume');expect(confirm).to_be_disabled()
        assert state['last_proof'] not in dialog.inner_text() and state['last_proof'] not in page.evaluate('JSON.stringify(localStorage)+JSON.stringify(sessionStorage)')
        dialog.get_by_role('checkbox').check();expect(confirm).to_be_enabled();before=state['reads'];confirm.click()
        expect(dialog.get_by_text('The reviewed position, orders, or bot revision changed.',exact=False)).to_be_visible()
        expect(confirm).to_be_disabled();assert len(state['posts'])==1 and state['reads']==before,'No automatic retry'
        state['post_error']=False;dialog.get_by_role('button',name='Preview again').click()
        expect(dialog.get_by_role('checkbox')).not_to_be_checked();expect(confirm).to_be_disabled()
        dialog.get_by_role('checkbox').check();expect(confirm).to_be_enabled();confirm.click()
        expect(dialog).to_have_count(0);expect(card('ETHUSD').get_by_text('Running',exact=True)).to_be_visible();assert len(state['posts'])==2
        assert not state['unexpected'],state['unexpected'];assert not state['errors'],state['errors']
        print(f'PASS {width} TESTNET initial Start, historical Resume review, blockers/expiry/mismatch, explicit proof and mocked outcome, terminal/unknown/risk denial')
        page.close()
    browser.close()
