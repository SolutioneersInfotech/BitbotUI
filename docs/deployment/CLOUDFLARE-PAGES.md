# B17-C Pages API and RiskStream proxy

functions/api/v1/[[path]].ts proxies only the production frontend /api/v1/* to https://api-tradeastra.solutioneers.in. functions/ws/v1.ts proxies only the exact /ws/v1 RiskStream upgrade. API paths, queries, cookies and CSRF/idempotency headers are preserved. Redirects are returned without being followed. No client variable contains the ingress secret.

## Deploy on the existing Pages project

1. Use repository root as build root and dist as output. Use npm run build:standard for the authenticated standard workspace. npm run build:prod remains the existing production build for its current profile.
2. Under Pages Settings, Variables and Secrets, select Production and add INGRESS_KEY as an encrypted secret matching the backend ingress value. Never use a VITE variable. Redeploy after changing a binding. Preview hostnames intentionally return 403 for API and RiskStream calls.
3. Use Pages Git integration so root functions/ is deployed alongside dist. Dashboard drag-and-drop does not deploy Functions. If deploying with Wrangler, run wrangler pages deploy dist --project-name YOUR_EXISTING_PROJECT from repository root.
4. Confirm dist/_routes.json includes exactly /api/v1/* and /ws/v1. Vite copies it from client/public. Other paths and static assets bypass Functions. Keep the existing SPA fallback.
5. Remove older competing Worker routes for this hostname's /api/v1/* and /ws/v1 before activating Pages Functions. Bypass caching on both hostnames for both paths and remove conflicting cache-everything rules. Enable WebSockets on the public backend route.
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

RiskStream uses only `wss://tradeastra.solutioneers.in/ws/v1`, the `tradeastra.v1` subprotocol, the existing `__Host-ta_session` cookie, and an API-issued one-use ticket sent in the first frame. `functions/ws/v1.ts` admits only the exact production path with no query, the canonical Origin, GET WebSocket upgrade, protocol and session cookie. It sends the request only to `https://api-tradeastra.solutioneers.in/ws/v1`, replacing any browser-supplied ingress header. Predator remains responsible for validating the session, ticket, authorization, tenant/account scope and subscriptions. The Function cannot authenticate users by itself. Unexpected redirect, missing socket or wrong upstream subprotocol fails closed. No client stream URL changes are needed.

### GCP ingress prerequisite

This frontend PR does not change Predator or the GCP host. Before enabling RiskStream, update the owner-operated ingress as follows:

1. At the public HTTPS `api-tradeastra.solutioneers.in` layer, route only `/api/v1/*` and the exact `/ws/v1` to the existing loopback ingress. Preserve the WebSocket upgrade, `Origin`, `Cookie`, `Sec-WebSocket-Protocol` and `Sec-WebSocket-Key`; do not redirect the upgrade or expose a public Predator port. If this layer uses a Cloudflare Tunnel, add the exact route to the existing tunnel hostname and enable WebSockets. If it uses Nginx, configure HTTP/1.1 upgrade proxying on its exact `/ws/v1` location. Do not add a catch-all proxy.
2. In the internal loopback Nginx configuration based on Predator's `deploy/gcp/ingress.conf`, keep the protected `/etc/tradeastra/ingress.inc` key check and canonical `Host tradeastra.solutioneers.in`. Extend its `server_name` or dedicated virtual host to the public backend hostname, then add an exact `location = /ws/v1` with `include /etc/tradeastra/ingress.inc`, `proxy_pass http://127.0.0.1:3000`, `proxy_http_version 1.1`, `proxy_set_header Upgrade $http_upgrade`, `proxy_set_header Connection $ta_connection`, `proxy_set_header Host tradeastra.solutioneers.in`, and `proxy_set_header X-TradeAstra-Ingress ""`. Preserve `Origin`, `Cookie`, and `Sec-WebSocket-Protocol` unchanged. Set `X-Forwarded-Proto https`; clear untrusted `Forwarded` and other `X-Forwarded-*` values as in the API location. Keep `proxy_buffering off`, a timeout longer than the stream heartbeat, disabled access logging and `location / { return 404; }`. Apply `nginx -t` before reload.
3. The existing API and stream origins must both remain `https://tradeastra.solutioneers.in` from Predator's perspective. `src/session/streams.ts` rejects an upgrade whose path has a query, Origin differs, or subprotocol is not `tradeastra.v1`. It requires the session cookie, then validates a one-use ticket and scoped subscriptions. Do not authenticate by ingress secret alone.

After ingress activation, sign in normally, select an authorized PAPER account and confirm RiskStream reaches `active` through a browser on the production hostname. Verify a foreign Origin, absent session cookie, wrong subprotocol and preview hostname fail. Confirm logout closes the stream and static pages remain available. This live Cloudflare/GCP acceptance has not been run here.

## Checks

Run node --test tests/pages-proxy.test.mjs tests/pages-ws-proxy.test.mjs, tsc --noEmit, tsc -p tsconfig.pages.json and npm run build:prod. Check the generated dist/_routes.json.
