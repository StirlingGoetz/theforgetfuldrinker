# Story 6.1 ATDD RED evidence — Render lane (mobile)

- **Wrapper:** `scripts/dev/test-unit.sh --render --filter=mobile` (Turbo Jest/RNTL via `mobile#test:render`), exit 1 (the expected RED), run at worktree HEAD `c6afb6e15145c9d3a51dbc8e7df481d634641fb1` + the uncommitted scaffolds (identical bytes committed with this digest).
- **Environment:** node v24.18.0, pnpm 11.15.0, turbo 2.10.12, Linux devcontainer (Project 015 `060-dev-`).
- **Authoritative totals (positive execution):** `Test Suites: 1 failed, 33 passed, 34 total`; `Tests: 11 failed, 492 passed, 503 total`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED). All 33 pre-existing render suites stayed green (5.1–5.5 pins byte-untouched).

## Behavioral REDs (11, each a clean expected-vs-received assertion against the 4.6 stub)

1. `6.1-COMP-001 C01-2` — route-param-only consumption: the read double received 0 calls (`Expected: > 0 / Received: 0`) — the stub never re-reads through `readEntryRow`.
2. `6.1-COMP-001 C01-3` — re-read seam: `Expected number of calls: 1 / Received: 0` — no read per landing exists.
3. `6.1-COMP-001 C01-4` — zero-write traversal: `expect(received).not.toBeNull() / Received: null` on `share-target-friend` — no target rows exist to traverse (the planted-probe teeth half PASSED first: every planted write/meta/draft engagement was caught by the zero-engagement matcher).
4. `6.1-COMP-001 C01-5` — zero telemetry behavioural half: same named row-absence RED (the static import scan + planted matcher teeth PASSED first: zero analytics/telemetry imports across the share page + its data modules).
5. `6.1-COMP-002 C02-2` — firstReadLanded bare chrome: the placeholder body paints pre-commit (`expect(received).toBeNull() / Received: <Text fiber>`).
6. `6.1-COMP-002 C02-3` — error funnels: `quiet-error` absent on a missing read (`Received: null`) — the stub paints the placeholder instead of the full-page QuietError.
7. `6.1-COMP-002 C02-4` — three radio rows: 0 rows (`Expected length: 1 / Received length: 0` on the first named row probe).
8. `6.1-COMP-002 C02-5` — default-target every open: no selected row exists (`Received: null`).
9. `6.1-COMP-002 C02-6` — recompose trigger: no rows to trigger (`Received: null`).
10. `6.1-COMP-002 C02-7` — disabled buy row: no buy row exists (`Received: null`).
11. `6.1-COMP-002 C02-9` — tombstone: the placeholder body still renders (`expect(received).toBeNull() / Received: <Text fiber>`).

## Planned-passing negatives with planted teeth (5, recorded — never faked into REDs)

1. `4.6-C05` stub pin — preserved byte-identical (the chrome clause survives; RPIN-1's explicit 6.1 re-pins are the DEV-phase obligation).
2. `6.1-COMP-001 C01-1` — single-push-site census (compile-time evidence): exactly ONE production navigator of `/entry/<id>/share` (the detail action bar's ID-only `encodeURIComponent` push in `entry/[id].tsx`), zero `<Link` hrefs, and the planted params-carrying second site is REJECTED by the anchored ID-only shape check (fail-closed on ambiguity).
3. `6.1-COMP-002 C02-1` — preserved chrome pin over the found-row commit path (byte-identical with the 4.6 stub chrome).
4. `6.1-COMP-002 C02-8` — zero-button-role census over non-target body with `findAll` teeth (the walker finds the drill-in exit; every onPress node is the chrome exit or a target radio row).
5. `6.1-COMP-002 C02-10` — no-extra-furniture census (no ActivityIndicator, no RefreshControl, no loading/skeleton/toast copy).

Raw wrapper output: `render-red.log` (on-disk, gitignored `*.log`); this digest is the committed evidence.
