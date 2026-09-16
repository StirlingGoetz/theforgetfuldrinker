# Story 4.7 ATDD RED evidence — summary

**Date:** 2026-09-16 · **Worktree:** `agent-4-7-edit-entry-full-editability-type-re-key-20260916` · **Pre-scaffold HEAD:** `e93b1ace343ab9f9d07c13b3d01c52716771aed3`
**Machine receipt:** `atdd-red-evidence-story-4-7-edit-entry-full-editability-type-re-key.json` · **Full checklist:** `atdd-checklist-4-7-edit-entry-full-editability-type-re-key.md`

## What was created (scaffolds only — zero production behavior changed)

- `apps/mobile/app/entry/[id]/edit.render.test.tsx` — new "Story 4.7 edit entry: full editability & type re-key" describe, **18 tests, all executed behavioral REDs** covering C01 (sparse/rich/name-precedence/drift pre-fill, T1), C04 (type-aware placeholder until touched + clearing validity), C02 (inverted sparse, 8 SectionLabels + empty editable controls), C03 (read-only logged date, visible UTC composition + PRD not-editable SR merged element), C05 (T3 idempotent, T4 valid/empty silent, T5 visible lift + frozen announcement exactly once), C06 (slider hollow/set untouched across re-key; T6/T8 held-id survival + expansion announcement once), C08 (copy parity + named-cell census; negative censuses), C07 (T2 missing/unreadable/rejected → gated full-page QuietError; no-false-error pre-commit gate + stale-suppression), C09 (T7 discard/zero-write census; verdict merged elements). The 4.6 C05 stub describe is re-pinned with an explicit 4.7 reason and stays GREEN (chrome pins byte-identical; its placeholder-body membership retires with DEV Task 4).
- `apps/mobile/src/data/edit-form-decisions.ts` — NEW deliberately wrong RED scaffold stub (3.8 `draft-payload.ts` precedent: **replaced, never extended**) embodying the story's named failure modes (unconditional clear + seeding, midpoint fabrication, cleared/absent inversion, held-id filtering).
- `apps/mobile/src/data/edit-form-decisions.atdd.test.ts` — NEW 4.7-UNIT-001 Node suite, 9 tests: **7 behavioral REDs** (U01 preserve-valid/invalid-clear/empty-stays-empty over artifact-derived corpora; U02 unset-null/cleared-accepted/held-ids/toggle-survival) + **2 protective guards** (degenerate-input never-throw, recorded, never faked into REDs). Oracles computed in-test from the story-pinned contract.
- `apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts` — new 4.7-I01 describe, 2 tests: **1 green guard** (stored values/SQL types/null predicates over real migrated SQLite: nullable REAL sliders with stored 0.0 as a value, `flavor_tags` NOT NULL sparse `"[]"`, verbatim optionals, logged time retained, read-only census) + **1 RED** (the contracted pre-fill decisions over REAL stored rows — the stub's fabrications fail). Presentation never asserted in the node lane.

## Execution (wrappers only; positive authoritative totals)

| Wrapper | Result | Totals |
|---|---|---|
| `scripts/dev/test-unit.sh --filter=mobile` | exit 1 (expected) | 362 tests / 34 suites / **354 pass / 8 fail** — the 8 named REDs only, zero skipped/todo |
| `scripts/dev/test-unit.sh --render --filter=mobile` | exit 1 (expected) | 395 tests / 34 suites / **377 pass / 18 fail** — the 18 named REDs only, 1 failed suite (this file), 10.3 s |

RED reasons (all behavioral absence, none import/compile/skip/zero-work): the stub reads nothing (C01 sparse: seam calls 0 ≠ 1); the retired placeholder body paints where the form/gated error surface belongs (all form/error/census arms); `No instances found` for every consumed component (no TextInput/ChipGroup/BipolarSlider/VerdictSelector/SectionLabel/quiet-error); chip labels `Scotch`/`Rye`/`Rum` absent so the component-owned adaptive effect never fires (C05 arms); the stub module's fabrications fail the U01/U02 oracles (seeded selections, 0.5 midpoints, inverted cleared values, filtered held ids). The 4.6-C05 stub re-pin and all other suites stay green.

First run note: one scaffold-oracle defect — the I01 sparse fixture seeded `flavor_tags: null` against the live `NOT NULL` schema (the 4.5 harness's sparse row stores `'[]'`). Corrected in the same pass (4.4 sibling precedent class); recorded totals are the post-fix run. The render lane needed no corrections.

## Timing decisions recorded

- The nine NEW additive string cells (4 section labels, date SR composition, 4 verdict option labels) do not exist at scaffold time: C03/C08/C09's byte-exact-from-string-table halves execute in the DEV step alongside Task 2 exactly as 4.5/4.6 handled additive cells; the pre-implementation copy RED gate is the behavioral absence (R6). `TODO(4.7-DEV-2)` marks every such site; the C03 SR arm asserts the PRD composition string exactly.
- `entryEditPlaceholderBody`'s end-of-life (remove-or-tombstone with receipts) is proven in the DEV step's verified change, never staged as a pre-implementation RED; the scaffold pins its non-rendering as the contracted posture.
- `4.7-G01`'s additive/consumed/gate halves land with DEV Tasks 2–4; `4.7-B01` (native AT traversal + re-key announcement; 130% scaling/keyboard focus — the Save-reachability half with 4.8) stays L4-pending/no-claim with `PRECONDITION-MISSING` honesty; native spoken output and representative-ARM cold start remain pending/no-claim; RQ-4.1 untouched.

## Gates

`check-externalized-strings` / `check-purity` / `check-import-boundaries` / `check-skeleton-shape` all PASS; Biome 0 errors on all four touched files (house-tolerated `noNonNullAssertion` test warnings only, 4.4 receipt class). Zero diffs in `packages/ui-native`, `app/entry/[id].tsx`, `share.tsx`, seams, schema, and `strings/en.ts`.
