# Story 7.3 RED evidence — mobile render lane (`scripts/dev/test-unit.sh --render --filter=mobile`)

**Receipt:** observed HEAD `6446f3f3c154baa490118513d8ab2d1da98c4220` (frozen story HEAD), branch `agent/7-3-change-folder-plain-file-format-20260921`, environment Linux/node v24.18.0/pnpm 10 (060-dev container). Binding inputs hash-verified at execution: story spec `b8422997…`, test brief `9ff04b36…`, readiness map `f587b98d…`.

**Command:** `scripts/dev/test-unit.sh --render --filter=mobile` — **observed RED, exit 1** (fail-fast wrapper; Turbo `0 successful, 1 total`).

**Authoritative counters (vacuity-visible; final receipt):** `Test Suites: 1 failed, 36 passed, 37 total; Tests: 7 failed, 588 passed, 595 total` — the failing SUITE is exactly `app/settings.render.test.tsx` (the digest's expected-vs-received lines carry the W31 arms' planned-control comments at L749 (W31-1), L758–759 (W31-2), L803 (W31-4), L872–873 (W31-6), L895–896 (W31-7), and the 35-line tail is W31-7's `getByRole` render-absence failure for `"Change folder"`; the W31-3 and W31-5 expected-vs-received locations complete the named-red list — committed scaffold `59438fc` anchors L800–801 (W31-3) and L869–870 (W31-5), the original run digest not being retained; remediation wave 1 record).

**Named behavioral REDs (7/7 — 7.3-COMP-001 W31-1…W31-7):** every arm fails BEHAVIORALLY at the planned-control query — `expected the pressable "Change folder" control (page-spec OBJ-5.1-06 bytes), received none` — the render-absence expected-vs-received (never an import, compile, skip, or zero-work failure). The arm bodies carry the FULL planned contract for the DEV leaf (control ONLY in State B; never-disabled census incl. no disabled `accessibilityState` + platform minimum touch target + ONE merged accessible element; State E spinner-replaces-label + repeat-press guard no-op; ONE enqueue across rapid presses; success commit + the ONE composed announcement; the ONE failure panel + State B HELD; canceled → silent remain with zero enqueues/writes/announcements).

**Proven freeze suites byte-green from scaffold time:** the same suite's existing 7.1-COMP-001 C01-1…C01-9 + 7.1-COMP-002 C02-1…C02-4 arms all PASSED (7 failed of the suite = exactly the 7 new arms; 13 proven arms pass), and the 36 other render suites passed unchanged — 7.3's red scaffolds never re-pin 7.1/7.2-proven contracts as failing.

**Carried to DEV (not scaffolded red — sanctioned by story Tasks 1–3):** W31-8 (the C01-7 section-boundary/zero-button-role census re-pins + C02-4's deferral consumed — the 7.1-proven censuses may never be re-pinned as failing at scaffold time) and W31-9 (the zero-nag posture; the change control is user-initiated — the `check-zero-nag-prompts` gate is GREEN at scaffold time with the registry unchanged).

**Scaffold-mechanics corrections (recorded, never silent):** one discarded diagnostic run surfaced load-flaky 5s timeouts in an unrelated suite (`4.1-C01` exceeded 5000 ms under worker contention; 4 suites/11 tests) — re-executed to the clean receipt above. Recorded as a load diagnostic, not a 7.3 red.

**Related receipts:** `node-lane-red.md` (node lane), `st31-static-red-green.md` (static probe).
