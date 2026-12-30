"""Offline OIDC redirect/PKCE browser journey; financial responses use actual PostgreSQL."""
import os,json,time,subprocess,base64,hashlib,uuid
from pathlib import Path
from urllib.parse import urlparse,parse_qs,urlencode
from playwright.sync_api import sync_playwright,expect
expect.set_options(timeout=20000)
ui=Path(os.environ['TA_FRONTEND_ROOT']); backend=Path(os.environ['TA_BACKEND_ROOT']); work=Path(os.environ['TA_TEST_DIR']);work.mkdir(parents=True,exist_ok=True)
(work/'control').unlink(missing_ok=True)
env={**os.environ,'TA_TEST_IDENTITIES':str(work/'identities.json'),'TA_TEST_FLOW':str(work/'flow.json'),'TA_TEST_CONTROL':str(work/'control')}
key,cert=work/'tls.key',work/'tls.pem'
subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-keyout',str(key),'-out',str(cert),'-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
pub=subprocess.check_output(['openssl','x509','-in',str(cert),'-pubkey','-noout']);der=subprocess.check_output(['openssl','pkey','-pubin','-outform','DER'],input=pub);pin=base64.b64encode(hashlib.sha256(der).digest()).decode()
log=open(work/'process.log','w');processes=[]
def launch(args,cwd,custom):
 p=subprocess.Popen(args,cwd=cwd,env=custom,stdout=log,stderr=log);processes.append(p);return p
try:
 launch(['node','--import',str(backend/'node_modules/tsx/dist/loader.mjs'),str(ui/'tests/browser/standard-server.mjs')],backend,env)
 for _ in range(100):
  if (work/'control').exists():break
  time.sleep(.2)
 launch(['node','node_modules/vite/bin/vite.js','--mode','standard'],ui,{**env,'TA_DEV_TLS_KEY_FILE':str(key),'TA_DEV_TLS_CERT_FILE':str(cert),'TA_API_TARGET':'http://127.0.0.1:35650','VITE_F02_CHART_COMPARISON':'1'})
 with sync_playwright() as pw:
  # Pin ONLY this generated test certificate. Real Windows commands use a trusted mkcert CA.
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-background-networking','--ignore-certificate-errors-spki-list='+pin])
  page=browser.new_page(viewport={'width':1440,'height':1000});faults=[];page.on('pageerror',lambda e:faults.append(type(e).__name__));page.set_default_timeout(20000);identity=0
  origin='https://127.0.0.1:3443'; issuer_prompts=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc=='synthetic-issuer.invalid':
    q=parse_qs(u.query);issuer_prompts.append(q.get('prompt'));code=str(uuid.uuid4());(work/'flow.json').write_text(json.dumps({'nonce':q['nonce'][0],'challenge':q['code_challenge'][0],'code':code,'identity':identity}))
    callback=q['redirect_uri'][0]+'?'+urlencode({'code':code,'state':q['state'][0],'iss':'https://synthetic-issuer.invalid'})
    r.fulfill(status=302,headers={'location':callback});return
   if r.request.url.startswith(origin+'/'):r.continue_()
   else:r.abort()
  page.route('**/*',route)
  for _ in range(100):
   try:page.goto(origin+'/Automation-page');break
   except Exception:time.sleep(.2)
  assert page.request.get('http://127.0.0.1:35650/health').status==403
  assert page.request.get('http://127.0.0.1:35650/api/v1/session',headers={'Host':'127.0.0.1:3443','Origin':'https://malicious.invalid'}).status==403
  expect(page.get_by_role('button',name='Sign out',exact=True)).to_be_visible(timeout=30000)
  expect(page.get_by_role('heading',name='Automation Studio',exact=True)).to_be_visible()
  assert page.get_by_role('button',name='Use fixture 1',exact=True).count()==0
  page.goto(origin)
  expect(page.get_by_role('dialog').get_by_role('heading',name='Welcome to TradeAstra')).to_be_visible()
  page.get_by_role('dialog').get_by_role('checkbox',name="Don't show again").check()
  page.get_by_role('dialog').get_by_role('button',name='Skip tour').click()
  print('browser-stage: authenticated',flush=True)
  cookies=page.context.cookies();session=next(x for x in cookies if x['name']=='__Host-ta_session');assert session['secure'] and session['httpOnly'] and session['sameSite']=='Lax'
  assert page.evaluate('Object.keys(localStorage).some(k=>/token|credential|session/i.test(k))') is False
  page.get_by_role("button",name="Workspace settings").click()
  page.get_by_role('combobox',name='Account directory mode',exact=True).select_option('BACKTEST')
  expect(page.get_by_role('combobox',name='Authorized account',exact=True).locator('option')).to_have_count(2)
  page.keyboard.press("Escape")
  expect(page.get_by_role("dialog",name="Workspace settings")).to_have_count(0)
  page.goto(origin+'/alpha-lab')
  page.get_by_role('combobox',name='Market',exact=True).select_option('metals')
  page.get_by_role('combobox',name='Contract',exact=True).select_option('synthetic.gold.1')
  page.get_by_role('combobox',name='Strategy',exact=True).select_option('TA-002.futures@1')
  page.get_by_role('combobox',name='Scenario',exact=True).select_option('up')
  page.get_by_role('button',name='Submit backtest',exact=True).click()
  page.get_by_role('button',name='Run remaining events',exact=True).click()
  expect(page.get_by_role('heading',name='Backtest result',exact=True)).to_be_visible(timeout=30000)
  print('browser-stage: backtest complete',flush=True)
  page.goto(origin+'/Automation-page');expect(page.get_by_role('heading',name='Automation Studio',exact=True)).to_be_visible()
  page.goto(origin+'/integrations')
  page.get_by_role('combobox',name='Workspace and broker').select_option('research')
  page.goto(origin+'/Automation-page')
  expect(page.get_by_role('button',name='Preview deployment',exact=True)).to_be_visible()
  page.goto(origin+'/integrations')
  chooser=page.get_by_role('combobox',name='Workspace and broker')
  primary=chooser.locator('option[value*="synthetic-primary"]').first.get_attribute('value')
  chooser.select_option(primary)
  page.goto(origin+'/Automation-page?mode=testnet')
  expect(page.locator('.atlas-mode')).to_contain_text('PAPER')
  page.get_by_role('button',name='Continue',exact=True).click()
  page.get_by_role('combobox',name='Instrument',exact=True).select_option('fixture.btc.paper.1')
  page.get_by_role('button',name='Continue',exact=True).click()
  for _ in range(3):page.get_by_role('button',name='Continue',exact=True).click()
  page.get_by_role('button',name='Create stopped bot',exact=True).click();expect(page.locator('.bot-card')).to_have_count(1)
  wallet=page.evaluate("async()=>{const s=await(await fetch('/api/v1/session')).json();return (await(await fetch('/api/v1/continuous?profile=broker-selection-v1',{headers:{'X-CSRF-Token':s.csrfToken}})).json()).items[0].id}")
  # Restart standard API only; durable session and wallet must restore.
  (work/'control').write_text('restart');time.sleep(.3)
  for _ in range(100):
   if (work/'control').read_text()=='ready':break
   time.sleep(.2)
  page.reload();expect(page.get_by_role('heading',name='Automation Studio',exact=True)).to_be_visible();expect(page.locator('.bot-card')).to_have_count(1)
  page.goto(origin+'/expert-picks?view=simulation');expect(page.get_by_role('heading',name='Expert Picks',exact=True)).to_be_visible();page.get_by_role('button',name='Run synthetic analysis',exact=True).click();expect(page.get_by_role('link',name='View chart',exact=True).first).to_be_visible();page.screenshot(path=str(work/'normal-desktop.jpg'),full_page=True)
  page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(work/'normal-mobile.jpg'),full_page=True)
  page.get_by_role('link',name='View chart',exact=True).first.click()
  expect(page.get_by_label('Synthetic high, low and close chart',exact=True)).to_be_visible()
  renderer=page.get_by_role('combobox',name='Chart renderer',exact=True);expect(renderer).to_have_value('classic')
  renderer.select_option('astra');expect(page.get_by_label('Astra synthetic HLC chart',exact=True)).to_be_visible()
  renderer.select_option('classic');expect(page.get_by_label('Synthetic high, low and close chart',exact=True)).to_be_visible()
  page.get_by_role('button',name='Open navigation').click()
  # An unsuccessful revoke must not misrepresent the browser as logged out.
  page.route('**/api/v1/session/revoke',lambda r:r.fulfill(status=503,content_type='application/json',body='{}'))
  page.get_by_role('button',name='Sign out',exact=True).click()
  expect(page.get_by_role('heading',name='Sign-out not confirmed')).to_be_visible()
  assert page.request.get(origin+'/api/v1/session').status==200
  page.unroute('**/api/v1/session/revoke')
  identity=1;page.get_by_role('button',name='Retry sign-out',exact=True).click()
  expect(page.get_by_text('You have signed out of TradeAstra.',exact=False)).to_be_visible()
  assert page.request.get(origin+'/api/v1/session').status==401
  page.reload()
  expect(page.get_by_role('link',name='Sign in',exact=True)).to_be_visible()
  page.goto(origin+'/Automation-page')
  expect(page.get_by_role('link',name='Sign in',exact=True)).to_be_visible()
  assert page.request.get(origin+'/api/v1/session').status==401
  assert issuer_prompts==[None],issuer_prompts
  new_tab=page.context.new_page();new_tab.route('**/*',route)
  new_tab.goto(origin+'/analysis')
  expect(new_tab.get_by_role('link',name='Sign in',exact=True)).to_be_visible()
  assert issuer_prompts==[None],issuer_prompts
  new_tab.close()
  page.get_by_role('link',name='Sign in',exact=True).click()
  # The second authenticated identity gets its own tour, independently of
  # the first user's stored preference.
  expect(page.get_by_role('dialog').get_by_role('heading',name='Welcome to TradeAstra')).to_be_visible(timeout=30000)
  page.get_by_role('dialog').get_by_role('checkbox',name="Don't show again").check()
  page.get_by_role('dialog').get_by_role('button',name='Skip tour').click()
  page.get_by_role('button',name='Open navigation').click(timeout=30000)
  expect(page.get_by_role('button',name='Sign out',exact=True)).to_be_visible(timeout=30000)
  assert issuer_prompts==[None,['login']],issuer_prompts
  page.goto(origin+'/Automation-page');expect(page.get_by_role('heading',name='Automation Studio',exact=True)).to_be_visible();expect(page.locator('.bot-card')).to_have_count(0)
  denied=page.evaluate("""async id=>{const s=await(await fetch('/api/v1/session')).json();return (await fetch('/api/v1/continuous?profile=broker-selection-v1',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':s.csrfToken,'Idempotency-Key':crypto.randomUUID()},body:JSON.stringify({action:'start',id,revision:'1'})})).status}""",wallet)
  assert denied==404
  (work/'control').write_text('expire');time.sleep(.3)
  for _ in range(100):
   if (work/'control').read_text()=='ready':break
   time.sleep(.2)
  page.reload();page.get_by_role('button',name='Open navigation').click(timeout=30000)
  expect(page.get_by_role('button',name='Sign out',exact=True)).to_be_visible(timeout=30000)
  page.route('**/api/v1/session',lambda r:r.fulfill(status=503,content_type='application/json',body='{}'));page.reload()
  expect(page.get_by_text('Backend or session service unavailable.',exact=False)).to_be_visible()
  assert page.get_by_role('button',name='Create stopped bot',exact=True).count()==0
  assert not faults,faults
  browser.close()
 print('PASS: HTTPS OIDC redirect/PKCE, secure cookie, non-fixture discovery, BACKTEST completion, PAPER enrollment, charts, restart, tenant isolation and outage denial')
except Exception:
 if 'page' in locals():
  print('browser-failure path: '+urlparse(page.url).path,flush=True)
 raise
finally:
 for p in reversed(processes):
  p.terminate()
  try:p.wait(timeout=15)
  except subprocess.TimeoutExpired:p.kill();p.wait()
 log.close()
