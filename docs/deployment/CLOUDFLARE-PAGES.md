# B17-C Pages API proxy

functions/api/v1/[[path]].ts proxies only the production frontend /api/v1/* to https://api-tradeastra.solutioneers.in. Paths, queries, cookies and CSRF/idempotency headers are preserved. Redirects are returned without being followed. No client variable contains the ingress secret.

## Deploy on the existing Pages project

1. Use repository root as build root and dist as output. Use npm run build:standard for the authenticated standard workspace. npm run build:prod remains the existing production build for its current profile.
2. Under Pages Settings, Variables and Secrets, select Production and add INGRESS_KEY as an encrypted secret matching the backend ingress value. Never use a VITE variable. Redeploy after changing a binding. Preview hostnames intentionally return 403 for API calls.
3. Use Pages Git integration so root functions/ is deployed alongside dist. Dashboard drag-and-drop does not deploy Functions. If deploying with Wrangler, run wrangler pages deploy dist --project-name YOUR_EXISTING_PROJECT from repository root.
4. Confirm dist/_routes.json contains only /api/v1/* in include. Vite copies it from client/public. Other paths and static assets bypass Functions. Keep the existing SPA fallback.
5. Remove an older competing Worker route for this hostname's /api/v1/* before activating Pages Functions. Bypass caching on both hostnames for API paths and remove conflicting cache-everything rules.
6. Backend ingress at api-tradeastra.solutioneers.in must validate the same secret, pin canonical Host tradeastra.solutioneers.in and HTTPS, and strip forwarded metadata before loopback Predator. The Function uses the backend hostname for TLS and transport Host.
7. SecureFlow's registered callback stays https://tradeastra.solutioneers.in/api/v1/auth/callback. Origin stays https://tradeastra.solutioneers.in. Preserve host-only Secure/HttpOnly cookies. Backend Set-Cookie must not specify a backend Domain.

Use the existing free Pages/Functions allocation. Verify current quotas. No paid infrastructure was provisioned. Owner deployment and secret installation remain required.

## Smoke tests

```bash
curl -sS -o /dev/null -w '%{http_code}\n' https://tradeastra.solutioneers.in/api/v1/session
curl -sS -o /dev/null -w '%{http_code}\n' https://tradeastra.solutioneers.in/
```

Anonymous session should return Predator's 401. Missing secret returns empty 503 before any upstream call. Transport failure returns empty 502. A backend 403 can indicate an ingress key or origin policy mismatch. Do not record cookies, callback queries or request bodies.

Open /api/v1/auth/login. Verify Auth Service redirect, frontend callback, secure cookie, session restoration and logout. Verify an authenticated GET and a CSRF-protected mutation using existing clients. Check assets and SPA deep links such as /Automation-page. API requests on preview hostnames must return 403. Redirect destinations never receive the injected secret.

## Streaming

SSE bodies under /api/v1/* pass through without buffering. WebSocket upgrade responses preserve Cloudflare's attached socket. Actual Cloudflare streaming acceptance remains pending deployment.

The existing RiskStream URL is /ws/v1. It is outside this API-only invocation scope and requires its existing separate approved ingress route. Without that route risk WebSockets remain unavailable. This change does not alter client stream URLs or add /ws Function invocation.

## Checks

Run node --test tests/pages-proxy.test.mjs, tsc --noEmit, tsc -p tsconfig.pages.json and npm run build:prod. Check the generated dist/_routes.json.
