export const LOGIN_PATH = "/api/v1/auth/login";
export const INTERACTIVE_LOGIN_PATH = LOGIN_PATH + "?prompt=login";
export const SIGNED_OUT_PATH = "/?signed_out=1";
export const SIGNED_OUT_KEY = "ta.auth.signedOut";
export const RETURN_TO_KEY = "ta.auth.returnTo";
export const REDIRECT_GUARD_KEY = "ta.auth.redirectGuard";
export const REDIRECT_LOOP_WINDOW_MS = 15_000;

export interface StorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

function defaultStorage(): StorageLike | undefined {
    try {
        return typeof globalThis.sessionStorage !== "undefined" ? globalThis.sessionStorage : undefined;
    } catch {
        return undefined;
    }
}

export function sanitizeReturnTo(raw: string | null | undefined): string {
    if (!raw || typeof raw !== "string") return "/";
    const trimmed = raw.trim().split("#join=")[0];
    if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) return "/";
    if (/[\u0000-\u001F\u007F]/.test(trimmed)) return "/";
    if (trimmed === "/api" || trimmed.startsWith("/api/")) return "/";
    return trimmed;
}

export function readAuthError(search: string): string | undefined {
    if (!search) return undefined;
    const params = new URLSearchParams(search);
    const code = params.get("error") ?? params.get("auth_error");
    if (!code) return undefined;
    if (code === "access_denied") return "Sign-in was cancelled or denied by the identity provider.";
    if (code === "forbidden" || code === "unauthorized") return "Your account is not authorized to access this workspace.";
    return "Authentication could not be completed. Please try signing in again.";
}

export function saveReturnTo(destination: string, storage: StorageLike | undefined = defaultStorage()): void {
    const safe = sanitizeReturnTo(destination);
    try {
        if (!storage) return;
        if (safe === "/") storage.removeItem(RETURN_TO_KEY);
        else storage.setItem(RETURN_TO_KEY, safe);
    } catch {
        // Storage may be unavailable in restricted browser contexts.
    }
}

export function consumeReturnTo(storage: StorageLike | undefined = defaultStorage()): string | undefined {
    try {
        if (!storage) return undefined;
        const raw = storage.getItem(RETURN_TO_KEY);
        storage.removeItem(RETURN_TO_KEY);
        if (!raw) return undefined;
        const safe = sanitizeReturnTo(raw);
        return safe === "/" ? undefined : safe;
    } catch {
        return undefined;
    }
}

export function canAutoRedirect(storage: StorageLike | undefined = defaultStorage(), now = Date.now()): boolean {
    try {
        if (!storage) return true;
        const raw = storage.getItem(REDIRECT_GUARD_KEY);
        if (!raw) return true;
        const parsed = JSON.parse(raw) as { at?: unknown; count?: unknown };
        if (typeof parsed.at !== "number" || typeof parsed.count !== "number") return true;
        if (now - parsed.at > REDIRECT_LOOP_WINDOW_MS) return true;
        return parsed.count < 1;
    } catch {
        return true;
    }
}

export function recordAutoRedirect(storage: StorageLike | undefined = defaultStorage(), now = Date.now()): void {
    try {
        if (!storage) return;
        storage.setItem(REDIRECT_GUARD_KEY, JSON.stringify({ at: now, count: 1 }));
    } catch {
        // Ignore storage write errors.
    }
}

export function clearRedirectGuard(storage: StorageLike | undefined = defaultStorage()): void {
    try {
        storage?.removeItem(REDIRECT_GUARD_KEY);
    } catch {
        // Ignore storage errors.
    }
}

export function clearAuthStorage(storage: StorageLike | undefined = defaultStorage()): void {
    try {
        storage?.removeItem(RETURN_TO_KEY);
        storage?.removeItem(REDIRECT_GUARD_KEY);
    } catch {
        // Ignore storage errors.
    }
}

// Explicit app sign-out is not an authentication failure. Keep this non-secret
// UX preference across tabs and reloads until the user chooses to sign in.
function signOutStorage(): StorageLike | undefined {
    try { return globalThis.localStorage; } catch { return undefined; }
}

export function isExplicitlySignedOut(search: string, storage = signOutStorage()): boolean {
    if (new URLSearchParams(search).get("signed_out") === "1") return true;
    try { return storage?.getItem(SIGNED_OUT_KEY) === "1"; } catch { return false; }
}

export function markExplicitSignOut(storage = signOutStorage()): void {
    try { storage?.setItem(SIGNED_OUT_KEY, "1"); } catch { /* URL landing remains the fallback. */ }
}

export function allowExplicitSignIn(storage = signOutStorage(), redirectStorage = defaultStorage()): void {
    try { storage?.removeItem(SIGNED_OUT_KEY); } catch { /* Ignore restricted storage. */ }
    clearRedirectGuard(redirectStorage);
}
