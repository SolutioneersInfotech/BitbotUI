# F03-B2 prerequisite verification

Status resolved by Predator testing 718cbbbf6059e214ac12f2cdffd1b62c4b95423a and its opt-in multimarket-v1 contract. The findings below are preserved as historical prerequisite evidence. Frontend baseline origin/testing cb92eceeaf28dc48817ce1c04653d230d8f4f74f. Backend inspected at testing 24c5cdbf959c34aa6dee86b45864917f4011d2c6. Work branch codex/build-f03b2-multimarket-ui.

The requested prerequisite check found that the F03-B1 runtime capabilities are not exposed through the continuous bot API. Application implementation is pending this backend dependency.

## Verified source findings

All backend paths below refer to Predator at the stated baseline.

- src/derivatives/api/bots.ts lines 15–23 defines GET /api/v1/continuous instrument discovery with only fixture.btc.paper.1 and synthetic.crypto.1. The strategy list is global. Per-instrument market, compatibility and lifecycle capability metadata are absent.
- src/derivatives/api/bots.ts lines 32–40 rejects POST create instruments outside that discovery list. The non-fixture enrollment payload always uses the synthetic crypto specification and perpetual funding start. Adding frontend choices from the separate futures catalogue would produce rejected commands. Merely expanding the API list would still supply incorrect terms for dated contracts.
- src/derivatives/api/bots.ts lines 60–66 dereferences perpetualRisk for every bot. Dated projections require explicit authoritative handling before their metrics can be safely returned.
- contracts/futures-v1/openapi.json lines 3517–3573 restricts BotBoard instruments to id, label, scenarios and source, with additionalProperties false. There is no market category or instrument-specific strategy eligibility. BotReport at line 3182 has no typed expiry, settlement or rollover projection. BotCommand at line 3101 supports create and lifecycle commands, but the route restricts create eligibility as above.
- src/derivatives/continuous/runtime.ts lines 36–40 already resolves the requested profile, contract terms and conditional funding start. This internal F03-B1 capability does not establish HTTP enrollment support.
- src/derivatives/api/router.ts lines 107–113 exposes the separate futures catalogue and scenarios. Those operations belong to the bounded futures workspace and cannot establish continuous bot eligibility.
- BitbotUI client/src/session/futures-api.ts lines 23–25 uses the generated /continuous GET and POST operations. client/src/session/bots.tsx lines 64 onward builds the existing configuration from BotBoard discovery. The frontend contract lock pins producer 79805da7c9a122054c67069f0845685fab0c7c5d; the stated newer backend baseline has the same API contract bytes.

## Required backend dependency

Expose supported F03-B1 continuous instruments and per-instrument strategy, timeframe, scenario and capital capabilities through BotBoard. Resolve enrollment terms by selected profile, retain the mock BTCUSD path, reject references and unsupported combinations, and normalize dated risk/health projections without assuming perpetualRisk. Add typed optional expiry/settlement/rollover projections if those displays are to be enabled. Publish an additive contract producer and verify authenticated multi-market creation/lifecycle APIs before resuming this frontend task.

## Checks and outcome

Performed targeted source, contract, runtime and F03-B1 implementation-evidence inspection. No application changes were made. Typecheck, builds, runtime tests and UI journeys were not run because the prerequisite failed and this commit contains only evidence. Diff and secret checks were run on this document. Existing crypto, charts, session paths and LIVE-disabled behavior remain as supplied by the baseline.

Actual model gpt-6.1-sol. Reasoning effort and session reference unavailable. No backend mutation, broker connection or trade occurred.
