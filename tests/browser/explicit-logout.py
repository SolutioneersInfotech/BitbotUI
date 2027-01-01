"""Isolated standard-browser regression: mocked app API and active issuer SSO."""
import base64, functools, hashlib, json, os, ssl, subprocess, tempfile, threading, uuid
from datetime import datetime, timedelta, timezone
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright, expect

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
    def do_GET(self):
        if not Path(self.translate_path(self.path)).is_file():
            self.path = '/index.html'
        super().do_GET()

with tempfile.TemporaryDirectory() as directory:
    key, cert = Path(directory)/'key.pem', Path(directory)/'cert.pem'
    subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-keyout',str(key),'-out',str(cert),'-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    pub=subprocess.check_output(['openssl','x509','-in',str(cert),'-pubkey','-noout'])
    der=subprocess.check_output(['openssl','pkey','-pubin','-outform','DER'],input=pub)
    pin=base64.b64encode(hashlib.sha256(der).digest()).decode()
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=os.environ['TA_STANDARD_DIST']))
    tls=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);tls.load_cert_chain(cert,key)
    server.socket=tls.wrap_socket(server.socket,server_side=True)
    origin='https://127.0.0.1:'+str(server.server_port)
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('TA_CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking','--ignore-certificate-errors-spki-list='+pin])
            context=browser.new_context()
            state={'authenticated':True,'fail_revoke':True,'lose_revoke':False,'cancel_login':False,'prompts':[],'invite_attempts':0,'fail_invite':False}
            session={'userId':str(uuid.uuid4()),'tenantId':str(uuid.uuid4()),'csrfToken':str(uuid.uuid4()),'sessionRevision':'1','expiresAt':(datetime.now(timezone.utc)+timedelta(minutes=10)).isoformat(timespec='milliseconds').replace('+00:00','Z'),'permissions':['catalog.read','account.read']}
            def route(r):
                u=urlparse(r.request.url)
                if u.path=='/api/v1/session':
                    r.fulfill(status=200 if state['authenticated'] else 401,json=session if state['authenticated'] else {});return
                if u.path=='/api/v1/session/revoke':
                    assert r.request.method=='POST' and r.request.headers.get('x-csrf-token')==session['csrfToken']
                    if state['fail_revoke']:
                        r.fulfill(status=503,json={});return
                    state['authenticated']=False
                    if state['lose_revoke']:
                        r.abort('failed');return
                    r.fulfill(status=204);return
                if u.path=='/api/v1/workspace-invitation':
                    assert r.request.method=='POST'
                    state['invite_attempts']+=1
                    r.fulfill(status=503 if state['fail_invite'] else 204)
                    return
                if u.path=='/api/v1/auth/login':
                    state['prompts'].append(parse_qs(u.query).get('prompt'))
                    # Simulate active central SSO: any accidental redirect
                    # would automatically recreate the local session.
                    if state['cancel_login']:
                        r.fulfill(status=303,headers={'location':origin+'/?error=access_denied'});return
                    state['authenticated']=True;r.fulfill(status=303,headers={'location':origin+'/'});return
                if u.path.startswith('/api/'):
                    r.fulfill(status=200,json={'items':[]});return
                if u.netloc==urlparse(origin).netloc:
                    r.continue_();return
                r.abort()
            context.route('**/*',route)
            page=context.new_page();page.goto(origin)
            # First use: a non-blocking tour with an actual safe integration link.
            guide=page.get_by_role('dialog')
            expect(guide.get_by_role('heading',name='Welcome to TradeAstra')).to_be_visible()
            guide.get_by_role('button',name='Next',exact=True).click()
            expect(guide.get_by_role('heading',name='Choose your starting workspace')).to_be_visible()
            guide.get_by_role('button',name='Integrations',exact=True).click()
            expect(page).to_have_url(origin+'/integrations')
            expect(guide).to_have_count(0)
            page.goto(origin);expect(page.get_by_role('button',name='Sign out',exact=True)).to_be_visible()
            expect(guide).to_have_count(0)
            # Manual replay works even after a temporary skip. Verify a narrow
            # screen and permanent opt-out, then reopen and finish all five steps.
            page.set_viewport_size({'width':390,'height':740})
            page.get_by_role('button',name='Open welcome guide').click()
            expect(guide.get_by_role('heading',name='Choose your starting workspace')).to_be_visible()
            assert guide.bounding_box()['width'] <= 390
            guide.get_by_role('checkbox',name="Don't show again").check()
            guide.get_by_role('button',name='Skip tour').click()
            page.reload();expect(page.get_by_role('button',name='Open welcome guide')).to_be_visible()
            expect(guide).to_have_count(0)
            page.get_by_role('button',name='Open welcome guide').click()
            expect(guide.get_by_role('heading',name='Welcome to TradeAstra')).to_be_visible()
            for _ in range(4):guide.get_by_role('button',name='Next',exact=True).click()
            expect(guide.get_by_role('heading',name='Monitor your workspace')).to_be_visible()
            guide.get_by_role('button',name='Back',exact=True).click()
            expect(guide.get_by_role('heading',name='Get familiar with automation')).to_be_visible()
            guide.get_by_role('button',name='Next',exact=True).click()
            guide.get_by_role('button',name='Finish tour').click()
            expect(guide).to_have_count(0)
            page.set_viewport_size({'width':1280,'height':800})
            other=context.new_page();other.goto(origin)
            expect(other.get_by_role('button',name='Sign out',exact=True)).to_be_visible()
            page.get_by_role('button',name='Sign out',exact=True).click()
            expect(page.get_by_role('heading',name='Sign-out not confirmed')).to_be_visible()
            assert state['authenticated'] and not state['prompts']
            state['fail_revoke']=False
            state['lose_revoke']=True
            page.get_by_role('button',name='Retry sign-out',exact=True).click()
            for tab in (page,other):
                expect(tab.get_by_role('link',name='Sign in',exact=True)).to_be_visible()
            assert not state['authenticated'] and not state['prompts']
            page.reload();expect(page.get_by_role('link',name='Sign in',exact=True)).to_be_visible()
            # Model an older OIDC callback arriving after successful sign-out.
            # Even a fresh authorized cookie cannot expose the workspace until
            # this browser has explicitly opted in to signing in again.
            state['authenticated']=True
            page.reload()
            expect(page.get_by_role('heading',name='Sign-out not confirmed')).to_be_visible()
            expect(page.locator('[data-ta-private-session]')).to_have_count(0)
            assert not state['prompts']
            page.get_by_role('button',name='Retry sign-out',exact=True).click()
            expect(page.get_by_role('link',name='Sign in',exact=True)).to_be_visible()
            assert not state['authenticated']
            page.goto(origin+'/analysis');expect(page.get_by_role('link',name='Sign in',exact=True)).to_be_visible()
            third=context.new_page();third.goto(origin+'/Automation-page')
            expect(third.get_by_role('link',name='Sign in',exact=True)).to_be_visible()
            assert not state['prompts']
            page.get_by_role('link',name='Sign in',exact=True).click()
            expect(page.get_by_role('button',name='Sign out',exact=True)).to_be_visible()
            assert state['prompts']==[['login']]
            # A fresh browser visits a saved deep link; its initial automatic
            # authentication is cancelled, then succeeds on explicit retry.
            retry_context=browser.new_context();retry_context.route('**/*',route)
            state['authenticated']=False;state['cancel_login']=True
            retry=retry_context.new_page();retry.goto(origin+'/analysis?symbol=ETHUSD#chart')
            expect(retry.get_by_text('Sign-in was cancelled or denied',exact=False)).to_be_visible()
            state['cancel_login']=False
            retry.get_by_role('link',name='Sign in',exact=True).click()
            expect(retry.get_by_role('button',name='Sign out',exact=True)).to_be_visible()
            expect(retry).to_have_url(origin+'/analysis?symbol=ETHUSD#chart')
            assert state['prompts']==[['login'],None,['login']]
            # A failing invitation endpoint must not prevent a valid identity
            # from signing in independently, even after an explicit retry.
            invite_context=browser.new_context();invite_context.route('**/*',route)
            state['authenticated']=False;state['fail_invite']=True
            invitation=invite_context.new_page();token='x'*43
            invitation.goto(origin+'/integrations#join='+token)
            expect(invitation.get_by_text('workspace invitation could not be prepared',exact=False)).to_be_visible()
            assert state['invite_attempts']==1, state['invite_attempts']
            invitation.get_by_role('button',name='Retry invitation').click()
            expect(invitation.get_by_role('button',name='Retry invitation')).to_be_enabled()
            assert state['invite_attempts']==2, state['invite_attempts']
            invitation.get_by_role('link',name='Sign in without invitation').click()
            expect(invitation.get_by_role('button',name='Sign out',exact=True)).to_be_visible()
            expect(invitation).to_have_url(origin+'/integrations')
            assert state['invite_attempts']==2, state['invite_attempts']
            assert state['prompts']==[['login'],None,['login'],['login']]
            assert token not in invitation.evaluate('JSON.stringify({...sessionStorage,...localStorage})')
            # A functioning invitation endpoint must stage through native
            # browser fetch, then navigate without leaking its fragment.
            success_context=browser.new_context();success_context.route('**/*',route)
            state['authenticated']=False;state['fail_invite']=False
            success=success_context.new_page()
            success.goto(origin+'/integrations#join='+token)
            expect(success.get_by_role('button',name='Sign out',exact=True)).to_be_visible()
            expect(success).to_have_url(origin+'/integrations')
            assert state['invite_attempts']==3, state['invite_attempts']
            assert state['prompts']==[['login'],None,['login'],['login'],None]
            assert token not in success.evaluate('JSON.stringify({...sessionStorage,...localStorage})')
            # Deterministically exercise persisted page transition handlers.
            # Native BFCache availability varies with Chromium interception.
            restored_context=browser.new_context();restored_context.route('**/*',route)
            restored=restored_context.new_page();restored.goto(origin)
            restored.get_by_role('button',name='Skip tour').click()
            private=restored.locator('[data-ta-private-session]')
            expect(restored.get_by_role('button',name='Sign out',exact=True)).to_be_visible()
            restored.evaluate("""()=>{
                const node=document.querySelector('[data-ta-private-session]');window.__private=node;
                window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
            }""")
            expect(private).to_have_attribute('aria-hidden','true')
            assert private.evaluate('node=>node.inert')
            restored.evaluate("window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
            expect(restored.get_by_role('button',name='Sign out',exact=True)).to_be_visible()
            assert private.evaluate('node=>node===window.__private&&!node.inert')
            restored.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
            expect(private).to_have_attribute('aria-hidden','true')
            # This frozen tab receives no BroadcastChannel message. The
            # authoritative session is gone by the time it is restored.
            state['authenticated']=False
            restored.evaluate("""()=>{
                localStorage.setItem('ta.auth.signedOut','1');
                window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
            }""")
            expect(restored.get_by_role('link',name='Sign in',exact=True)).to_be_visible()
            expect(private).to_have_count(0)
            assert state['prompts']==[['login'],None,['login'],['login'],None]
            browser.close()
        print('PASS: onboarding tour, temporary skip, persistent opt-out, replay/mobile, failed revoke retry, lost committed revoke, tabs and deep-link retry')
    finally:
        server.shutdown();server.server_close();thread.join()
