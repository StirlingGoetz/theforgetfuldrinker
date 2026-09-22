# Story 7.4 ATDD red — mobile Node lane receipt (executed RED)

- Command: `scripts/dev/test-unit.sh --filter=mobile` (Turbo `node --test`, mobile package)
- Executed at HEAD `d813d20983782136f3bce979b1755c5cc7bb2fab` (frozen scaffold HEAD; zero tracked production edits), Linux 060-dev container, node v24.18.0
- Result: **RED exit 1** — `Spec Tests: 660 total, 631 passed, 29 failed` (wrapper anchored summary)
- Reporter counters (vacuity-visible): `tests 634 · suites 78 · pass 607 · fail 27 · cancelled 0 · skipped 0` + the `content.test.ts` child run `tests 26 · pass 24 · fail 2` (the wrapper's Spec Tests total sums anchored per-task totals: 634+26=660, 607+24=631, 27+2=29)
- Baseline continuity: every pre-existing suite stays green (631 passed unchanged vs the 7.3 merge-close lane); the ONLY failures are the 7.4 scaffolds + the one derived casualty documented below.

## Failing tests (all 27, by family)

- `7.4-UNIT-001` D41-1…D41-6 (6/6) — `apps/mobile/src/services/backup/export-decisions.test.ts`
- `7.4-UNIT-002` C41-1…C41-10 (10/10) — `apps/mobile/src/services/backup/manual-export.test.ts`
- `7.4-UNIT-003` E41-1…E41-3 (3/3) — `apps/mobile/src/services/backup/manual-export.test.ts`
- `7.4-I01` I41-1, I41-2 (2/2) — `apps/mobile/src/services/backup/export-sqlite.test.ts`
- CPIN-7.4a, CPIN-7.4b (2/2) — `apps/mobile/src/strings/content.test.ts` (ST41-1/ST41-2)
- ST41-3, ST41-4 (2/2) — `apps/mobile/src/services/backup/structure.test.ts` (ST41-5 GREEN: never carried as a red receipt)
- Derived casualty (recorded, never silent): `3.1-INT-011` + its `apps/mobile/src/strings/content.test.ts` guard subtest (2) — the guard process-spawns `content.test.ts`, which carries the two BINDING CPIN reds; the guard's own assertion names it (`content.test.ts did not execute cleanly`). This re-greens at DEV when the THREE additive cells land. Never carried as an interleave receipt; a RED-until-the-binding-exists is the census working.

## Expected-vs-received (representative lines)

- D41/C41/E41/I41 arms: `Story 7.4 RED (missing export): the planned export decisions module ./export-decisions.ts does not exist yet (or its planned exports are absent) — the outcome resolver (Story 7.4 DEV Task 2) is the RED surface…` (the planned-module guard; the adapter arms name `./manual-export.ts` identically)
- CPIN-7.4a: `the frozen cell "settingsExportSectionLabel" must exist in the seeded table (expected byte-exact: "EXPORT / RESTORE")` — `actual: 'undefined' · expected: 'string'`
- CPIN-7.4b: `the settings page must consume "settingsExportSectionLabel" (expected the section-3 export arm, received none)`
- ST41-3: `the ONE production expo-sharing binding is the export adapter … — expected exactly one importer` (received `[]`)
- ST41-4: `Story 7.4 RED (missing export): the planned manual-export adapter does not exist yet — the consumption census binds when Story 7.4 DEV Task 2 lands it (expected the adapter source, received absence)`

No import crash, skip, zero-work, or exit-zero-empty observation anywhere: every arm loaded, executed, and failed on a named planned-contract assertion (the 7.2 `plannedModules` guard shape; zero production stubs were written per the 7.4 dispatch).
