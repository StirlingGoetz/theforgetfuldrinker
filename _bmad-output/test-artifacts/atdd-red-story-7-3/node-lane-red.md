# Story 7.3 RED evidence — mobile Node lane (`scripts/dev/test-unit.sh --filter=mobile`)

**Receipt:** observed HEAD `6446f3f3c154baa490118513d8ab2d1da98c4220` (frozen story HEAD; the consumed engine state is byte-identical — zero tracked production edits), branch `agent/7-3-change-folder-plain-file-format-20260921`, environment Linux/node v24.18.0/pnpm 10 (060-dev container). Binding inputs hash-verified at execution: story spec `b8422997…`, test brief `9ff04b36…`, readiness map `f587b98d…`.

**Command:** `scripts/dev/test-unit.sh --filter=mobile` — **observed RED, exit 1** (fail-fast wrapper; Turbo `0 successful, 1 total`).

**Authoritative counters (vacuity-visible):** `Spec Tests: 607 total, 581 passed, 26 failed`; node reporter `tests 607 · suites 73 · pass 581 · fail 26 · cancelled 0 · skipped 0 · duration_ms 9348`. The passing set (581) is byte-unchanged by the scaffolds; the failing set is EXACTLY the 26 planned 7.3 arms (607 = 581 + 26).

**Named behavioral REDs (26 = 21 + 5):** every arm fails through the `plannedChangeCall` shim with the converted expected-vs-received reason — `AssertionError: Story 7.3 RED (expected-vs-received): <planned contract> — received the fail-closed NOT-IMPLEMENTED scaffold marker … never an import crash, skip, or zero-work failure.`

- `apps/mobile/src/services/backup/change-folder.test.ts` (21/21 arms failing): 7.3-UNIT-001 R31-1…R31-6 (re-point + pipeline order + SETUP-shape enqueue + refused/foreign + sanctioned replace + the REQUIRED same-runtime cross-mount singleton arm R31-5 + the T-Q6 cross-path coalescing arm R31-6), 7.3-UNIT-002 O31-1…O31-5 (immediate write + OLD-folder byte-identity after success + in EVERY failure arm + the post-rename bookkeeping residual + absent-never-partial), 7.3-UNIT-003 F31-1…F31-3 (raw-byte plain-JSON verification + isAppOwnedSnapshotText + real-store-truth content), 7.3-UNIT-004 H31-1…H31-7 (canceled-silent + repeat-press guard + the four failure classes + persists-nothing + manual retry + timestamp-by-commit-only + stale suppression).
- `apps/mobile/src/services/backup/change-folder-sqlite.test.ts` (5/5 arms failing): 7.3-I01 I31-1…I31-5 over REAL migrated `node:sqlite` (reference re-point, timestamp-on-commit-only, the exact-"1" sentinel, entries-untouched/no-migration, the real-save/AUTO/change seam split with the direct-dispatch sibling class).

**Consumed byte-green from scaffold time (never re-pinned as failing):** the T-Q1…T-Q7 spine suites, the 7.1 engine suites, the 7.2 auto-snapshot suites, `backup-read.test.ts` and every other pre-existing suite — 581 passed unchanged. The R31-5/R31-6/I31-5 arms' AUTO/save consumption legs (real adapter enqueue over temp folders/real SQLite) observed GREEN inside the failing arms before the change leg's marker rejection.

**Scaffold-mechanics corrections (recorded, never silent):**
1. Diag 1 (`/tmp`-digest, discarded): the sqlite suite failed at LOAD (`../data/…` import paths one level short — an import-crash class red, never acceptable). Fixed to `../../data/…`; the final receipt carries 5/5 shim-converted I31 reds.
2. Diag 1 (discarded): R31-6/H31-2/H31-7 held rejected scaffold promises across real-I/O delays, so node --test reported the RAW marker error via unhandled-rejection instead of the shim's converted reason. Fixed with the silence-then-await pattern (`.catch(() => undefined)` attached at creation; the rejection re-observed and shim-converted at the await); the final receipt carries the converted AssertionError reasons for all arms.
3. Render diag 1 (discarded): one run surfaced load-flaky 5s timeouts in an unrelated suite (`4.1-C01` exceeded 5000 ms under worker contention; 4 suites/11 tests). Re-executed to the clean receipt (below): 7 failed = exactly the planned W31 arms, 36/37 suites passed. Recorded as a load diagnostic, not a 7.3 red.

**Related receipts:** `_bmad-output/test-artifacts/atdd-red-story-7-3/render-lane-red.md` (render lane), `_bmad-output/test-artifacts/atdd-red-story-7-3/st31-static-red-green.md` (static probe).
