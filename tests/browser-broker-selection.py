"""Run only with a fresh disposable database and the paired offline demo build."""
import os
import socket
import subprocess
import time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

port = int(os.environ["B11_PORT"])
origin = f"http://127.0.0.1:{port}"
out = Path(os.environ["B11_BROWSER_OUT"])
out.mkdir(parents=True, exist_ok=True)
processes = []


def launch(*args):
    proc = subprocess.Popen(["node", "--import", "tsx", *args])
    processes.append(proc)
    return proc


def server():
    proc = launch("src/demo/server.ts")
    for _ in range(100):
        assert proc.poll() is None
        try:
            socket.create_connection(("127.0.0.1", port), .1).close()
            return proc
        except OSError:
            time.sleep(.2)
    raise RuntimeError("demo startup timeout")


def stop(proc):
    if proc.poll() is None:
        proc.terminate()
        proc.wait(timeout=20)


def button(scope, name):
    return scope.get_by_role("button", name=name, exact=True)


def capture(page, name):
    page.locator("main").evaluate("(e)=>e.scrollTop=0")
    page.wait_for_timeout(300)
    for el in ("main", "html"):
        assert page.locator(el).evaluate("(e)=>e.scrollWidth<=e.clientWidth+1"), el
    page.screenshot(path=out/(name+".jpg"), type="jpeg", quality=82, animations="disabled")


def run():
    server()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
        page=browser.new_page(viewport={"width":1440,"height":1080})
        page.goto(origin+"/Automation-page")
        page.set_default_timeout(10000)
        button(page,"Use fixture 1").click()
        button(page,"Paper bots").click()
        print("bots workspace opened",flush=True)
        page.wait_for_timeout(1000)

        for i,provider in enumerate(["synthetic-primary","synthetic-secondary"]):
            if i and button(page,"New bot").count(): button(page,"New bot").click()
            page.get_by_role("combobox",name="Synthetic broker",exact=True).select_option(provider)
            assert page.get_by_role("combobox",name="Instrument",exact=True).locator("option").count()==1
            accounts=page.get_by_role("combobox",name="Virtual PAPER account",exact=True)
            accounts.select_option(index=1)
            instrument=page.get_by_role("combobox",name="Instrument",exact=True)
            expected=10 if i==0 else 5
            assert instrument.locator("option").count()==expected
            instrument.select_option("fixture.btc.paper.1")
            button(page,"Create stopped bot").click()
            expect(page.locator(".bot-card")).to_have_count(i+1)
        page.reload()
        button(page,"Paper bots").click()
        print("bots workspace opened",flush=True)
        page.wait_for_timeout(1000)

        expect(page.locator(".bot-card")).to_have_count(2)
        for card in page.locator(".bot-card").all():
            button(card,"Details").click()
            expect(card.get_by_text("Broker:",exact=False)).to_be_visible()
        capture(page,"broker-desktop")
        page.set_viewport_size({"width":390,"height":844})
        capture(page,"broker-mobile")
        button(page,"Use fixture 2").click()
        expect(page.locator(".bot-card")).to_have_count(0)
        page.route("**/continuous?*",lambda route:route.fulfill(status=403,content_type="application/json",body='{"code":"paper_request_rejected","status":403,"message":"PAPER request unavailable","retryable":false,"issues":[]}'))
        expect(page.get_by_text("Select a synthetic fixture to sign in.",exact=False)).to_be_visible()
        assert button(page,"Create stopped bot").count()==0
        browser.close()
        print("Chromium: both brokers, eligibility, persisted bindings, responsive layout and tenant isolation passed")

if __name__=="__main__":
    try: run()
    finally:
        for child in reversed(processes): stop(child)
