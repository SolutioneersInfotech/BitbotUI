# B19-A-R4-FE · TESTNET retirement

BitbotUI 4580393e9d906c4dbdd06c2c17af3ee6a06f1621 from testing 7158e4e4df36263e3c53b09478c42e87f19e491a. Producer [Predator #38](https://github.com/SolutioneersInfotech/predator/pull/38) at c9e05407d630d25a036f27781490851d6dee3e0e requires migration 030. Roll out the producer first.

[Desktop filters](desktop.png) and [mobile reconciliation](mobile.png) show the TESTNET dashboard component in Chromium with read-only synthetic query fixtures. Checked archive dialog, Escape, filters, mobile width, disabled preview and absence of actions on archived cards. No exchange or successful mutation was simulated. No deployed login or end-to-end owner confirmation was exercised.

Local checks passed with TypeScript noEmit, standard and production Vite builds, producer generation comparison, repeat validator generation, secret scan and 19 focused Node tests across retirement-component, testnet-retirement, auth-guard, session-workspace, testnet-api and futures-api. Independent review identified emergency label masking and blocked starts on unrelated instruments. Both received regression coverage. Model, effort and session identifiers unavailable.

The lifecycle feed authorizes retirement actions. Start and resume still use the existing state, permissions, broker and peer checks with the server as final authority. A successful archive retains the last authorized report in scoped query memory while cached. The server omits archived detail from its board and returns null bot P&L. Durable retrieval of historical fills, trades, P&L and audit detail requires an additional authorized backend read. Never infer these from account-level activity.
