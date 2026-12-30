"""Run from Predator with a fresh disposable database and the paired demo UI build."""
import os
import socket
import subprocess
import time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

origin = "http://127.0.0.1:" + os.environ["B11_PORT"]
out = Path(os.environ["B11_BROWSER_OUT"])
out.mkdir(parents=True, exist_ok=True)


def server():
    child = subprocess.Popen(["node", "--import", "tsx", "src/demo/server.ts"])
    for _ in range(100):
        assert child.poll() is None
        try:
            socket.create_connection(("127.0.0.1", int(os.environ["B11_PORT"])), .1).close()
            return child
        except OSError:
            time.sleep(.2)
    raise AssertionError("Server startup timeout")


def stop(child):
    if child.poll() is None:
        child.terminate()
        child.wait(timeout=20)


def run():
    os.environ["F01_PICKS"]="1"
    child = server()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get("B11_CHROMIUM", "/usr/bin/chromium"),
                                        args=["--no-sandbox", "--disable-background-networking"])
            page = browser.new_page(viewport={"width":1440,"height":1000}, reduced_motion="reduce")
            page.set_default_timeout(60000)
            faults = []
            page.on("pageerror", lambda exc: faults.append(type(exc).__name__))
            page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
            page.goto(origin+"/expert-picks")
            page.get_by_role("button", name="Use fixture 1", exact=True).click()
            page.get_by_role("button", name="Notification preferences", exact=True).click()
            page.get_by_label("I consent to in-app opportunity notifications.").check()
            page.get_by_role("button", name="Enable in-app alerts", exact=True).click()
            expect(page.get_by_text("In-app alerts enabled for the saved subscription", exact=False)).to_be_visible()
            page.get_by_role("button", name="Run synthetic analysis", exact=True).click()
            cards = page.locator(".pick-card")
            expect(cards.first).to_be_visible()
            expect(page.get_by_text("Unread", exact=True).first).to_be_visible()
            count_before = page.get_by_role("button", name="Mark read", exact=True).count()
            page.get_by_role("button", name="Run synthetic analysis", exact=True).click()
            expect(page.get_by_role("button", name="Run synthetic analysis", exact=True)).to_be_enabled()
            assert count_before == page.get_by_role("button", name="Mark read", exact=True).count()
            page.get_by_role("button", name="Mark read", exact=True).first.click()
            expect(page.get_by_text("Read", exact=True).first).to_be_visible()
            cards.first.get_by_role("button", name="Copy Parameters", exact=True).click()
            for _ in range(20):
                if cards.first.get_by_role("button", name="Parameters copied", exact=True).count() or cards.first.locator("textarea").count():
                    break
                page.wait_for_timeout(100)
            assert cards.first.get_by_role("button", name="Parameters copied", exact=True).count() or cards.first.locator("textarea").count()
            cards.first.get_by_role("button", name="PAPER preview", exact=True).click()
            expect(page.get_by_role("region", name="PAPER parameter preview")).to_be_visible()
            page.get_by_role("button", name="Close preview", exact=True).click()
            cards.first.locator("summary").click()
            page.screenshot(path=out/"picks-desktop.jpg", type="jpeg", quality=82, animations="disabled")
            cards.first.get_by_role("link", name="View chart", exact=True).click()
            expect(page.get_by_role("link", name="Return to Expert Picks", exact=True)).to_be_visible()
            page.get_by_role("link", name="Return to Expert Picks", exact=True).click()
            expect(cards.first).to_be_visible()
            stop(child)
            child = server()
            page.reload()
            expect(cards.first).to_be_visible()
            expect(page.get_by_text("Read", exact=True).first).to_be_visible()
            page.set_viewport_size({"width":390,"height":844})
            assert page.locator("html").evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
            page.screenshot(path=out/"picks-mobile.jpg", type="jpeg", quality=82, animations="disabled")
            page.get_by_role("button", name="Use fixture 2", exact=True).click()
            expect(cards).to_have_count(0)
            expect(page.get_by_text("No notifications in this scope.", exact=True)).to_be_visible()
            assert not faults
            browser.close()
            print("Expert Picks publication, consent, deduplication, read state, preview, chart handoff, restart and tenant isolation passed")
    finally:
        stop(child)


if __name__ == "__main__":
    run()
