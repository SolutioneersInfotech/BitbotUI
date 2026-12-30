"""Normal static build must not contact private APIs when accidentally served over HTTP."""
import os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',35449),functools.partial(Handler,directory=os.environ['TA_STANDARD_DIST']))
thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=browser.new_page();calls=[]
  page.route('**/api/**',lambda r:(calls.append(r.request.url),r.abort()))
  page.goto('http://127.0.0.1:35449');expect(page.get_by_text('Normal workspace requires HTTPS',exact=False)).to_be_visible()
  assert not calls
  assert page.get_by_role('button',name='Use fixture 1',exact=True).count()==0
  browser.close()
 print('PASS: HTTP normal-build denial, no private API requests, no fixture fallback')
finally:server.shutdown();server.server_close();thread.join()
