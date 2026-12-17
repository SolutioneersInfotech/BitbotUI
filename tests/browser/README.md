# Standard runtime acceptance

Set `TA_FRONTEND_ROOT`, `TA_BACKEND_ROOT` and a new temporary `TA_TEST_DIR`. Install locked dependencies in both repositories. Use the approved backend composition described in B15-A2b evidence: B15-A2a plus the separate loopback HTTPS-origin prerequisite, neither implicitly merged into testing.

Start a **fresh disposable PostgreSQL** using the provisioning prefix from backend `integration/run-b15a2a.sh` (through `provision-sandbox.mjs`), retaining its generated secrets only in that shell. Instead of historical test invocations run:

```sh
python3 "$TA_FRONTEND_ROOT/tests/browser/standard-runtime.py"
```

The script starts/stops the actual standard API and HTTPS Vite frontend, provisions its own non-fixture identities/anchors using explicit operator tooling, and exercises a mock OIDC issuer with real RSA-signed ID tokens and PKCE verification. Financial API responses are never intercepted or fabricated. The browser intercepts only the mock issuer and an explicit session-503 outage case. Synthetic expiration is applied only to test-owned sessions in the disposable DB. Do not point at an existing/operator database. No real issuer, broker credentials or external trades are used.

A one-day temporary TLS key/certificate is generated outside the checkout. Chromium trusts **only that certificate's SPKI** through a test-process flag, with no global ignore-HTTPS setting or machine trust-store modification. This does not qualify Windows OS trust; owner commands use a trusted local mkcert CA. Private test keys and flow nonce/code files must not be committed. Only synthetic UI screenshots and sanitized result summaries are evidence artifacts.

For HTTP fail-closed acceptance, build the standard profile to an isolated temporary directory and set `TA_STANDARD_DIST`:

```sh
npm run build:standard -- --outDir /dev/shm/astra-standard-build
TA_STANDARD_DIST=/dev/shm/astra-standard-build python3 tests/browser/https-denial.py
```

This starts/stops a local temporary static HTTP server and proves the normal build denies HTTP before private API access. No PostgreSQL or broker connection is involved. Existing chart/mode/workspace unit suites cover cached-response generation barriers; they are not a production load or issuer conformance benchmark.
