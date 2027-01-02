"""Anonymous public entry, with no real accounts or external requests."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

dist=Path(os.environ["TA_STANDARD_DIST"])
origin="https://terminal.invalid"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),args=["--no-sandbox"])
    for width in (1440,1024,390,320):
        page=browser.new_page(viewport=dict(width=width,height=900))
        calls=[]
        def route(r):
            u=urlsplit(r.request.url)
            if u.hostname!="terminal.invalid" or r.request.method!="GET":
                calls.append("unexpected");return r.abort()
            if u.path.startswith("/api/"):
                calls.append(u.path)
                if u.path=="/api/v1/session":return r.fulfill(status=401,json={})
                return r.fulfill(body="Login",content_type="text/html")
            return r.fulfill(path=dist/(u.path.lstrip("/") or "index.html"))
        page.route("**/*",route)
        page.goto(origin)
        expect(page.get_by_role("heading",level=1)).to_be_visible(timeout=5000)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.get_by_role("button",name="1h").click()
        page.get_by_role("button",name="SMA 10").click()
        expect(page.locator(".ta-preview polyline")).to_have_count(0)
        page.get_by_text("Explore tools").click()
        page.get_by_text("Do I need a broker account?").click()
        expect(page.get_by_text("You can explore synthetic",exact=False)).to_be_visible()
        assert calls==["/api/v1/session"],calls
        page.get_by_role("link",name="Sign in",exact=True).click()
        expect(page).to_have_url(origin+"/api/v1/auth/login?prompt=login")
        page.close()
        print(width,"passed")
    browser.close()
