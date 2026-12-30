import test from "node:test";
import assert from "node:assert/strict";
import {
    allowExplicitSignIn,
    canAutoRedirect,
    isExplicitlySignedOut,
    markExplicitSignOut,
    SIGNED_OUT_PATH,
    clearAuthStorage,
    clearRedirectGuard,
    consumeReturnTo,
    readAuthError,
    recordAutoRedirect,
    REDIRECT_LOOP_WINDOW_MS,
    sanitizeReturnTo,
    saveReturnTo,
} from "../client/src/session/auth-guard.ts";

function memoryStorage() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: (k) => map.delete(k),
    };
}

test("sanitizeReturnTo accepts safe internal routes and rejects open redirects or API paths", () => {
    assert.equal(sanitizeReturnTo("/Automation-page"), "/Automation-page");
    assert.equal(sanitizeReturnTo("/analysis?pickId=123#chart"), "/analysis?pickId=123#chart");
    assert.equal(sanitizeReturnTo("https://evil.invalid/phish"), "/");
    assert.equal(sanitizeReturnTo("//evil.invalid"), "/");
    assert.equal(sanitizeReturnTo("/\\evil.invalid"), "/");
    assert.equal(sanitizeReturnTo("/api/v1/auth/login"), "/");
    assert.equal(sanitizeReturnTo("/api"), "/");
    assert.equal(sanitizeReturnTo("/bad\npath"), "/");
    assert.equal(sanitizeReturnTo(""), "/");
    assert.equal(sanitizeReturnTo(null), "/");
});

test("saveReturnTo and consumeReturnTo preserve non-root destinations once", () => {
    const storage = memoryStorage();
    saveReturnTo("/", storage);
    assert.equal(consumeReturnTo(storage), undefined);

    saveReturnTo("/alpha-lab?mode=backtest", storage);
    assert.equal(consumeReturnTo(storage), "/alpha-lab?mode=backtest");
    assert.equal(consumeReturnTo(storage), undefined);

    saveReturnTo("https://evil.invalid", storage);
    assert.equal(consumeReturnTo(storage), undefined);
});

test("redirect loop guard blocks immediate repeated auto-redirects and resets on clear or window expiry", () => {
    const storage = memoryStorage();
    const t0 = 1_000_000;
    assert.equal(canAutoRedirect(storage, t0), true);
    recordAutoRedirect(storage, t0);
    assert.equal(canAutoRedirect(storage, t0 + 1000), false);
    assert.equal(canAutoRedirect(storage, t0 + REDIRECT_LOOP_WINDOW_MS + 1), true);

    recordAutoRedirect(storage, t0);
    assert.equal(canAutoRedirect(storage, t0 + 500), false);
    clearRedirectGuard(storage);
    assert.equal(canAutoRedirect(storage, t0 + 500), true);

    saveReturnTo("/portfolio", storage);
    recordAutoRedirect(storage, t0);
    clearAuthStorage(storage);
    assert.equal(consumeReturnTo(storage), undefined);
    assert.equal(canAutoRedirect(storage, t0 + 500), true);
});

test("readAuthError maps OIDC query errors to safe user messages", () => {
    assert.equal(readAuthError(""), undefined);
    assert.equal(readAuthError("?pickId=123"), undefined);
    assert.match(readAuthError("?error=access_denied") ?? "", /cancelled or denied/i);
    assert.match(readAuthError("?error=forbidden") ?? "", /not authorized/i);
    assert.match(readAuthError("?auth_error=invalid_login") ?? "", /could not be completed/i);
});

test("explicit logout survives reload and cross-tab storage until an explicit sign-in", () => {
    const shared = memoryStorage();
    assert.equal(isExplicitlySignedOut("", shared), false);
    markExplicitSignOut(shared);
    assert.equal(isExplicitlySignedOut("", shared), true);
    assert.equal(isExplicitlySignedOut("?other=1", shared), true);
    allowExplicitSignIn(shared);
    assert.equal(isExplicitlySignedOut("", shared), false);
    assert.equal(isExplicitlySignedOut(new URL(SIGNED_OUT_PATH, "https://example.invalid").search, shared), true);
    assert.equal(isExplicitlySignedOut("?signed_out=0", shared), false);
});

test("explicit login retry clears guard but preserves a safe saved deep link", () => {
    const shared = memoryStorage(), tab = memoryStorage();
    markExplicitSignOut(shared);
    saveReturnTo("/analysis?symbol=BTCUSD#chart", tab);
    recordAutoRedirect(tab, 1000);
    allowExplicitSignIn(shared, tab);
    assert.equal(isExplicitlySignedOut("", shared), false);
    assert.equal(canAutoRedirect(tab, 1001), true);
    assert.equal(consumeReturnTo(tab), "/analysis?symbol=BTCUSD#chart");
});

test("workspace invite fragments are never persisted with OAuth return paths",()=>{
 const storage=memoryStorage();
 saveReturnTo("/integrations#join="+"x".repeat(43),storage);
 assert.equal(consumeReturnTo(storage),"/integrations");
});
