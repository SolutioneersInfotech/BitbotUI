"""Run against a fresh disposable Predator database with all B11-A fixtures."""
import asyncio
import os
from pathlib import Path

from playwright.async_api import async_playwright, expect

ROOT = Path(os.environ["B11_PREDATOR_ROOT"]).resolve()
OUT = Path(os.environ["B11_BROWSER_OUT"]).resolve()
ORIGIN = "http://127.0.0.1:" + os.environ["B11_PORT"]
PAPER = "b1100000-0000-4000-8000-000000000001"
PAPER_PORTFOLIO = f"/api/v1/modes/PAPER/accounts/{PAPER}/portfolio"


async def admin_query(database, statement, argument):
    """Fixed test queries under the disposable B03 admin binding."""
    cmd = """
        import {admin} from './db/scripts/admin.mjs';
        const db=await admin(process.argv[1]);
        try {await db.query(process.argv[2],[process.argv[3]]);} finally {await db.end();}
    """
    child = await asyncio.create_subprocess_exec(
        "node", "--input-type=module", "-e", cmd, database, statement, argument, cwd=ROOT
    )
    assert await child.wait() == 0


async def start():
    server = await asyncio.create_subprocess_exec("node", "--import", "tsx", "src/demo/server.ts", cwd=ROOT)
    for _ in range(60):
        try:
            _, writer = await asyncio.open_connection("127.0.0.1", int(os.environ["B11_PORT"]))
            writer.close()
            await writer.wait_closed()
            return server
        except OSError:
            assert server.returncode is None, "Demo server exited"
            await asyncio.sleep(.25)
    server.terminate()
    await server.wait()
    raise RuntimeError("Demo server did not bind")


async def close(server):
    server.terminate()
    await asyncio.wait_for(server.wait(), 15)


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    server = await start()
    try:
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(
                executable_path=os.environ.get("B11_CHROMIUM", "/usr/bin/chromium"), args=["--no-sandbox"]
            )
            context = await browser.new_context(viewport={"width": 1440, "height": 1000})
            page = await context.new_page()
            external = []
            faults = []
            page.on("pageerror", lambda error: faults.append(str(error)))

            async def restrict(route):
                if not route.request.url.startswith(ORIGIN + "/"):
                    external.append(route.request.url)
                    await route.abort()
                else:
                    await route.continue_()
            await context.route("**/*", restrict)

            async def go(path, heading=None):
                await page.goto(ORIGIN + path)
                if heading:
                    await expect(page.get_by_role("heading", name=heading, exact=True)).to_be_visible()
            button = page.get_by_role

            async def command(label, endpoint, expected=200):
                async with page.expect_response(lambda response: endpoint in response.url and response.request.method == "POST",
                                                timeout=25_000) as pending:
                    await button("button", name=label, exact=True).click()
                response = await pending.value
                assert response.status == expected, (label, response.status)
                return response

            await go("/")
            response = await command("Use fixture 1", "/demo/session")
            assert (await response.request.all_headers())["origin"] == ORIGIN
            cookies = await context.cookies()
            cookie = next(cookie for cookie in cookies if cookie["name"] == "__Host-ta_session")
            assert cookie["secure"] and cookie["httpOnly"] and cookie["sameSite"] == "Lax"
            assert "__Host-ta_session" not in await page.evaluate("document.cookie")
            assert await page.evaluate("""async () => (await fetch('/api/v1/backtests', {
                method:'POST', headers:{'Content-Type':'application/json'},body:'{}'
            })).status""") == 403
            denied = await context.request.post(ORIGIN + "/api/v1/demo/session",
                headers={"Origin":"http://unrelated.invalid","X-TradeAstra-Demo":"second"})
            assert denied.status == 403
            await expect(button("heading", name="Command Center")).to_be_visible()
            await page.keyboard.press("Tab")
            await button("button", name="Switch to light theme").focus()
            await page.keyboard.press("Enter")
            await expect(button("button", name="Switch to dark theme")).to_be_visible()

            await go("/alpha-lab", "Alpha Lab")
            await expect(button("button", name="Switch to dark theme")).to_be_visible()
            submissions = []
            page.on("request", lambda req: submissions.append(1) if req.method == "POST" and
                    req.url == ORIGIN + "/api/v1/backtests" else None)
            await expect(button("button", name="Submit backtest")).to_be_enabled()
            async with page.expect_response(lambda r: r.url.endswith("/api/v1/backtests") and r.request.method == "POST") as pending:
                await button("button", name="Submit backtest").evaluate("(node) => {node.click(); node.click();}")
            response = await pending.value
            assert response.status == 202
            headers = await response.request.all_headers()
            assert headers["origin"] == ORIGIN and headers["x-csrf-token"] and headers["idempotency-key"]
            run = (await response.json())["resource"]["id"]
            response = await command("Advance replay", "/advance")
            assert (await response.json())["cursor"] > 0 and len(submissions) == 1
            await close(server)
            await admin_query("ta_backtest", "update ta.b09_run set lease_until=now()-interval '1 second' where account_id=$1", run)
            server = await start()
            await page.reload()
            await expect(page.get_by_text(run, exact=True)).to_be_visible()
            for _ in range(20):
                response = await command("Advance replay", "/advance")
                if (await response.json())["state"] == "complete":
                    break
            await expect(button("heading", name="Completed simulation")).to_be_visible()
            await expect(button("heading", name="Equity and drawdown")).to_be_visible()
            await expect(page.locator("table").get_by_text("sell", exact=True).first).to_be_visible()
            await page.screenshot(path=OUT / "alpha-desktop.png", full_page=True)

            await go("/Automation-page", "Automation Studio")
            await command("Preview bot", "/bot-previews")
            response = await command("Confirm stopped bot", "/bots", 202)
            assert (await response.request.all_headers())["if-match"].startswith('"')
            await expect(button("button", name="Start bot")).to_be_visible()
            await page.reload()
            await expect(button("button", name="Start bot")).to_be_visible()
            await command("Start bot", "/lifecycle", 202)
            cursor = 0
            while cursor < 575:
                await button("checkbox", name="Acknowledge feed gaps for this batch").check()
                response = await command("Advance synthetic feed", "/advance")
                next_cursor = (await response.json())["cursor"]
                assert cursor < next_cursor
                cursor = next_cursor
            await go("/portfolio", "Portfolio Intelligence")
            await expect(page.locator("table").get_by_text("buy", exact=True).first).to_be_visible()
            await go("/Automation-page", "Automation Studio")
            await command("Pause entries", "/lifecycle", 202)
            await expect(button("button", name="Resume entries")).to_be_visible()
            assert await button("checkbox", name="Acknowledge feed gaps for this batch").is_disabled()
            while cursor < 700:
                response = await command("Advance synthetic feed", "/advance")
                cursor = (await response.json())["cursor"]
            await go("/portfolio", "Portfolio Intelligence")
            await expect(page.locator("table").get_by_text("sell", exact=True).first).to_be_visible()
            await expect(page.get_by_text("Reserved USD", exact=True).locator("xpath=following-sibling::dd[1]")).to_have_text("0 USD")
            await page.screenshot(path=OUT / "portfolio-desktop.png", full_page=True)

            await page.set_viewport_size({"width":390,"height":844})
            await go("/risk", "Risk Guardian")
            await expect(page.get_by_role("heading", name="Reservations")).to_be_visible()
            await page.screenshot(path=OUT / "risk-mobile.png", full_page=True)
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            await button("button", name="Open navigation").focus()
            await page.keyboard.press("Enter")
            await expect(button("link", name="Flight Recorder")).to_be_visible()
            await button("link", name="Flight Recorder").click()
            audit_fill=page.get_by_text("b08b.fill.accounted", exact=True).first
            for _ in range(20):
                if await audit_fill.is_visible():
                    break
                async with page.expect_response(lambda r: "/audit?" in r.url) as pending:
                    await button("button", name="Next audit events").click()
                assert (await pending.value).ok
                await expect(button("heading", name="Audit history")).to_be_visible()
            await expect(audit_fill).to_be_visible()
            await page.screenshot(path=OUT / "recorder-mobile.png", full_page=False)

            # Keep one real projection response in flight through a fixture
            # switch. No financial response body is substituted.
            held = asyncio.Event()
            release = asyncio.Event()
            finished = asyncio.Event()

            async def delay(route):
                try:
                    result = await route.fetch()
                    held.set()
                    await release.wait()
                    try:
                        await route.fulfill(response=result)
                    except Exception:
                        # Scope reset can abort the original request.
                        pass
                finally:
                    finished.set()
            await page.set_viewport_size({"width":1440,"height":1000})
            await page.route(ORIGIN + PAPER_PORTFOLIO, delay, times=1)
            await go("/portfolio")
            await asyncio.wait_for(held.wait(), 12)
            await command("Use fixture 2", "/demo/session")
            await expect(page.get_by_text("Synthetic demo · Fixture 2")).to_be_visible()
            release.set()
            await asyncio.wait_for(finished.wait(), 12)
            await expect(page.get_by_text("Resource or account access unavailable.", exact=True).first).to_be_visible()
            assert await page.get_by_text("Reserved USD", exact=True).count() == 0
            assert await page.evaluate("async path => (await fetch(path)).status", PAPER_PORTFOLIO) == 404

            await command("Use fixture 1", "/demo/session")
            await expect(page.get_by_text("Reserved USD", exact=True)).to_be_visible()
            await admin_query("ta_paper","delete from ta.account_grant where account_id=$1",PAPER)
            await button("button", name="Refresh workspace").click()
            await expect(page.get_by_text("PAPER wallet access unavailable.", exact=True)).to_be_visible()
            assert await page.get_by_text("Reserved USD", exact=True).count() == 0
            assert await page.evaluate("async path => (await fetch(path)).status", PAPER_PORTFOLIO) == 404
            assert not external and not faults, (len(external), faults)
            await browser.close()
    finally:
        if server.returncode is None:
            await close(server)
    print("Chromium + PostgreSQL vertical slice passed")


if __name__ == "__main__":
    asyncio.run(main())
