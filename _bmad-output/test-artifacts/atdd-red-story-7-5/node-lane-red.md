# Story 7.5 ATDD red — mobile Node lane receipt (executed RED)

- Command: `scripts/dev/test-unit.sh --filter=mobile` (Turbo `node --test`, mobile package)
- Executed at HEAD `1eaa046b2512d1ddba126d859589c8d99dab657c` (frozen scaffold HEAD; zero tracked production edits), Linux 060-dev container, node v24.18.0
- Result: **RED exit 1** — `Spec Tests: 681 total, 638 passed, 43 failed` (wrapper anchored summary)
- Reporter counters (vacuity-visible): `tests 681 · suites 83 · pass 638 · fail 43 · cancelled 0 · skipped 0` (single mobile task run — the wrapper's Spec Tests total equals the child's anchored totals; no second child run this story because `strings/content.test.ts` is byte-untouched)
- Baseline continuity: every pre-existing suite stays green (638 passed; a full `node --test` sweep confirms ZERO failing leaf tests outside the `7.5-` scaffold families). The ONLY failures are the 7.5 scaffolds — NO derived casualty this story (see the placement correction below).

## Failing tests (all 43, by family)

- `7.5-UNIT-001` D45-1…D45-10 (10/10) — `apps/mobile/src/services/backup/restore-decisions.test.ts`
- `7.5-UNIT-003` V45-1…V45-8 (8/8) — `apps/mobile/src/services/backup/restore-decisions.test.ts`
- `7.5-UNIT-002` C45-1…C45-12 (12/12) — `apps/mobile/src/services/backup/restore-flow.test.ts`
- `7.5-I01` I45-1…I45-8 (8/8) — `apps/mobile/src/services/backup/restore-sqlite.test.ts`
- `7.5-STAT-001` ST45-1, ST45-2, ST45-3, ST45-4, ST45-6 (5/5) — `apps/mobile/src/services/backup/structure.test.ts` (ST45-5 GREEN: never carried as a red receipt; the 7.1 census (5 arms) and the 7.4 census (ST41-3…7, all byte-green since 7.4 DEV) stay green in the same lane)

## Expected-vs-received (representative lines)

- D45/V45 arms: `Story 7.5 RED (missing export): the planned restore decisions module ./restore-decisions.ts does not exist yet (or its planned exports are absent) — validate-before-touch (Story 7.5 DEV Task 1) is the RED surface; the parse→envelope→version∈{1}→count≥0→count==actual→unique-ids decision contract and the {m}/{n}/{date} gate composition cannot be observed until it lands.`
- C45 arms: `Story 7.5 RED (missing export): the planned restore flow module ./restore-flow.ts does not exist yet (or its planned exports are absent) — the drain/replace/meta/proof/final-write sequencing arms (Story 7.5 DEV Tasks 3–5) are the RED surface; the sentinel-settle quiescence contract cannot be observed until it lands.`
- C45-5/C45-6 (the replace face): the planned `../../data/restore-replace.ts` guard with the named guarded-window reason (BEGIN → DELETE all → INSERT stored-timestamps verbatim → DELETE draft → COMMIT; best-effort ROLLBACK; a BEGIN failure has nothing to clean).
- I45 arms: the flow-face guard plus (I45-2) the planned `runRestoreReplace` guard — `the injected mid-transaction rollback probe (Story 7.5 DEV Task 3) is the RED surface; the catalog-intact/draft-preserved property cannot be proven over real SQLite until it lands.`
- ST45-1: `the frozen cell "settingsRestoreCtaLabel" must exist in the seeded table (expected byte-exact: "Restore from backup")` — `actual: 'undefined' · expected: 'string'`
- ST45-2: `the settings page must consume "settingsRestoreCtaLabel" (expected the section-3 restore arm, received none)`
- ST45-3: `the ONE production expo-document-picker binding is the restore flow adapter … — expected exactly one deferred importer` (received `[]`)
- ST45-4: `Story 7.5 RED (missing export): the planned restore flow module does not exist yet — the consumption census binds when Story 7.5 DEV lands it (expected the flow source, received absence)`
- ST45-6: `Story 7.5 RED (missing dependency): the planned expo-document-picker dependency does not exist yet — the sequence-defect receipt binds when Story 7.5 DEV lands the SDK-aligned exact pin (expected an exact version pin, received absence)`

No import crash, skip, zero-work, or exit-zero-empty observation anywhere: every arm loaded, executed, and failed on a named planned-contract assertion (the 7.2/7.4 `plannedModules` guard shape; zero production stubs were written per the 7.5 dispatch).

## Recorded scaffold corrections (never silent)

1. **CPIN-7.5a/b placement:** the 7.5 dispatch places the frozen-copy census (ST45-1/ST45-2) in `services/backup/structure.test.ts`, superseding the brief's suggested `strings/content.test.ts` block. `content.test.ts` is byte-untouched, so the `3.1-INT-011` guard chain has NO derived casualty this story (the 7.4 class does not recur).
2. **Describe nesting:** the first scaffold pass nested the new 7.5 describe inside the 7.4 describe in `structure.test.ts` (the 7.4 suite parent reported `subtestsFailed` through the 7.5 child). Corrected by closing the 7.4 describe before the 7.5 block; the 7.4 suite's five ST41 arms stay byte-green (TAP-verified `ok`).

## Render-lane transient observation (recorded, never an interleave receipt)

The FIRST full render-lane run (executed while the W45 scaffold still carried five trivially-green arms) additionally showed `app/entry/[id].render.test.tsx` failing at `getByText("Loved")` (L349). The failure did NOT reproduce in: the isolated suite run (156/156 PASS), the stashed-baseline full-lane run (37 suites / 608 tests all PASS), nor three consecutive post-fix full-lane runs (1 failed suite each, exactly the W45 reds). Recorded as a one-off parallel-load transient on a proven-green baseline — never carried as a 7.5 interleave receipt; if it recurs at DEV, it is a baseline-flake investigation, not a 7.5 defect.
