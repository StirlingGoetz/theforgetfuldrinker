---
stepsCompleted: ['step-01-preflight-and-context', 'step-04-generate-tests']
lastStep: 'step-04-generate-tests'
lastSaved: '2026-09-16'
workflowType: 'testarch-atdd'
storyId: '4.8'
storyKey: '4-8-edit-save-cancel-semantics-failure-interruption-safety'
storyFile: '_bmad-output/implementation-artifacts/4-8-edit-save-cancel-semantics-failure-interruption-safety.md'
atddChecklistPath: '_bmad-output/test-artifacts/atdd-checklist-4-8-edit-save-cancel-semantics-failure-interruption-safety.md'
generatedTestFiles:
  - 'apps/mobile/src/data/edit-save-scaffold.ts'
  - 'apps/mobile/src/data/edit-save.atdd.test.ts'
  - 'apps/mobile/src/data/entry-update-sqlite.atdd.test.ts'
  - 'apps/mobile/app/entry/[id]/edit.render.test.tsx'
inputDocuments:
  - '_bmad-output/implementation-artifacts/4-8-edit-save-cancel-semantics-failure-interruption-safety.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-4-8-edit-save-cancel-semantics-failure-interruption-safety.md'
  - '_bmad-output/test-artifacts/test-design-epic-4.md'
  - 'AGENTS.md'
---

# ATDD Checklist — Story 4.8: Edit Save/Cancel Semantics, Failure & Interruption Safety

**Date:** 2026-09-16 · **Author:** TEA ATDD leaf (worker atdd-ses_f555045f5ffe1Tjb9J05rrVolZ) · **Primary levels:** L1 plain-Node + L3 real migrated `node:sqlite` + L2 Jest/RNTL render (project wrappers only)
**Story-delta adapter:** discovery, status-file writes, and human checkpoints waived (brief §206); bounded inputs = story spec (sha `abc4d88b…`) + epic strategy (sha `23fd4181…`, byte-identical to the 4.1–4.7 binding) + the story test brief.

## Story Summary

As Cole, I want saving a correction to be instant and honest — and nothing I typed ever lost to a rotation, keyboard, or phone call. Story 4.8 owns the explicit-save durability layer over the shipped 4.7 body: the pinned never-disabled Save bar, page-local dirty tracking, the dual-path (✕ + BackHandler) exit gate with the frozen OS-native "Discard changes?" confirm, the save pipeline (touched-only projection → per-column stored-shape diff → one guarded FIFO UPDATE or a harmless no-op), the real-save contract (`activity_at` bump, immutable `logged_at`, exactly one emitted real-save event), the full-page failure arm (held-input Try again, no auto-retry, 3.9 rollback discipline), and layout-event preservation. No `DraftRuntime` coupling; parent page / `packages/ui-native` / schema byte-identical.

## Acceptance Criteria (2 verbatim ACs → 10 sub-clauses 1a–1f, 2a–2d)

Mapped to planned tests in the brief's AC table (§98–107); every S1–S12 row covered (brief §61–76). This checklist tracks the RED scaffolds proving them.

## Scaffold Inventory (RED groups R1–R9; ★ = the interleave contract's required quartet)

| # | Group | Planned ids | Lane / wrapper | Scaffold home |
|---|---|---|---|---|
| R1★ | Touched-fields-only persistence + untouched byte-identity + name mapping | U01, U03, I01 | Node `--filter=mobile` | `edit-save.atdd.test.ts` (U01/U03) + `entry-update-sqlite.atdd.test.ts` (changed/untouched halves) |
| R2★ | No-op safety (stored-shape diff authority; zero write/timestamp/event) | U02, I01 | Node `--filter=mobile` | `edit-save.atdd.test.ts` (U02) + I01 negative controls |
| R3★ | Real-save durability (`activity_at` bump, order, `logged_at` immutable, event=1) | I01 | Node `--filter=mobile` | `entry-update-sqlite.atdd.test.ts` |
| R4★ | Interruption safety (lifecycle preservation + gate non-bypass) | C06 | Render `--render --filter=mobile` | `edit.render.test.tsx` "Story 4.8" describe |
| R5 | Save bar (single, full-width, never disabled, merged element, Save last) | C01 | Render | same |
| R6 | Dirty exit gate + dialog arms (dual-path parity, Keep/Discard, single dialog, instant clean exit) | C02, C03 | Render | same |
| R7 | Save/discard interlock (both probe windows) | C04 render half, I01 job-start skip | Render + Node | same + I01 probe arms |
| R8 | Failure windows + held-input retry | C05, I01 injection halves | Render + Node | same + I01 window-injection arms |
| R9 | S12 kept arms + cross-mount read halves | C07, I01 cross-mount halves | Render + Node | same |

### Deliberately-wrong RED stub (3.8 `draft-payload.ts` precedent — replaced, never extended)

**File:** `apps/mobile/src/data/edit-save-scaffold.ts` (NEW scaffold file — NOT production; zero production-file edits).

The stub implements the contracted save-side interface with exactly the wrong behaviors the brief's R1–R3/R7–R9 expectations name:

- `projectEditSave` — WRONG: all-or-nothing (projects every MAY-change column regardless of the touched set), fabricates `name_override` from any nonempty name field, never trims, never maps empty→NULL.
- `diffEditSave` — WRONG: the dirty predicate is the authority (touched columns ARE the diff), so touch-without-change reads as a real change.
- `buildEntryUpdateStatement` — WRONG: SETs every given column AND `logged_at`; never `activity_at`.
- `createEditUpdateRuntime` — WRONG: no guarded transaction window (bare UPDATE, no BEGIN/COMMIT/ROLLBACK), the twice-consulted cancel probe is declared but never consulted (commit-against-discard), and the real-save event is never emitted.

**Planned-implementation hooks (imports of not-yet-existing modules): NONE.** The stub and both Node suites import only existing modules (`node:sqlite`, `./migrations/chain.ts`, `./writer.ts`, `./writer` queue, `./entry-read.ts`, `./catalog-read.ts`, `./edit-form-decisions.ts` — none new). The hook is the reverse: when DEV Task 3/4 land, the suites re-point from `./edit-save-scaffold.ts` to the real `edit-form-decisions.ts` extension + `entry-update.ts`, and `edit-save-scaffold.ts` is deleted (replaced, never extended). The render describe pre-registers NO not-yet-existing module mocks; its post-DEV seam double rides the store-runtime composition (`runtimeAccess.setStoreRuntime` seeding — the 3.8 harness pattern, the 3.9 `log/new.tsx` composition precedent), recorded here as the planned seam-injection assumption for DEV Task 5.

### Copy timing decision (brief §176, 4.5/4.6/4.7 precedent)

The four NEW string cells (`entryEditSaveAction`, `entryEditDiscardConfirmTitle`, `entryEditDiscardConfirmAction`, `entryEditKeepEditingAction`) do not exist at scaffold time; `strings.<key>` references would be compile errors. C01/C02/C03 arms bind the PRD/2.3 frozen literals (`"Save"`, `"Discard changes?"`, `"Discard changes"`, `"Keep editing"`) as scaffold-phase oracles and their byte-exact-from-string-table halves execute in the DEV step alongside Task 2, re-bound to the named cells. Consumed cells that DO exist (`errorEntryWriteEdit`, `errorEntryWriteEditAction`, `errorEntryNotFound*`, `backActionLabel`) are bound byte-exact from the string table now.

## Planned Green Path (implementation checklist for DEV Tasks 2–6)

1. **Task 2** — add the four additive cells to `apps/mobile/src/strings/en.ts`; re-bind the scaffold-oracle literals in `edit.render.test.tsx` to the named cells (byte-exact halves activate).
2. **Task 3** — extend `apps/mobile/src/data/edit-form-decisions.ts` with `projectEditSave` / `diffEditSave` (+ name mapping); re-point `edit-save.atdd.test.ts` U01/U02 imports.
3. **Task 4** — add `apps/mobile/src/data/entry-update.ts` with `buildEntryUpdateStatement` (changed + `activity_at` only) and the guarded-window update runtime (BEGIN→UPDATE→COMMIT, best-effort rollback, failed-rollback-never-masks, BEGIN-clean, twice-consulted probe, exactly-one real-save event, held input); re-point U03 + `entry-update-sqlite.atdd.test.ts`; DELETE `edit-save-scaffold.ts`.
4. **Task 5** — page semantics in `edit.tsx` (bar, dirty gate, dual-path dialog, save pipeline, failure arm, keyboard-avoiding/pinned bar); the render describe exercises the real page over the seeded store-runtime double (deferred database for Saving/failure windows).
5. **Task 6** — re-pin 4.7/4.6 suites only where the bar/gate legitimately lands (explicit 4.8 reasons; never weaken).

## Red-Phase Execution Evidence (filled incrementally; a committed scaffold never executed is NOT a freeze receipt)

### Run 1 — 4.8-UNIT-001 (U01/U02/U03; R1★/R2★ halves) — 2026-09-16

- **Wrapper:** `scripts/dev/test-unit.sh --filter=mobile` (Turbo `node --test` via `mobile#test`), worktree HEAD at run time: `2ec0ac36e685a84a81886ab038b26b5f6b0198be` + scaffold files uncommitted.
- **Authoritative totals (positive execution):** `tests 375 / suites 35 / pass 365 / fail 10 / skipped 0 / cancelled 0`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED), `Spec Tests: 375 total, 365 passed, 10 failed`.
- **Behavioral REDs (10 — every one an `AssertionError` carrying its named RED reason; zero import/compile/skip/zero-work failures):**
  1. `4.8-U01 touched-only projection` — actual 12 projected columns vs expected `{notes, slider_sweet_dry}` (all-or-nothing stub).
  2. `4.8-U01 name changed+trimmed` — actual raw `"  Special Release  "` vs expected trimmed `"Special Release"`.
  3. `4.8-U01 name cleared` — actual `""` vs expected explicit `null`.
  4. `4.8-U01 facts-join untouched` — actual `name_override` fabricated vs expected never-written.
  5. `4.8-U01 retyped-same` — actual `name_override` fabricated vs expected never-written.
  6. `4.8-U02 real change` — actual `['verdict','notes']` vs expected `['verdict']` (touched-set leak).
  7. `4.8-U02 touch-without-change` — actual `['notes']` vs expected `[]`.
  8. `4.8-U02 facts-join cleared` — actual `['name_override']` vs expected `[]`.
  9. `4.8-U03 SET clause` — actual `logged_at` present/`activity_at` absent vs expected changed+`activity_at` only.
  10. `4.8-U03 param shapes` — same SET-clause diff (`logged_at` vs `activity_at`).
- **Protective guards green (recorded, never faked into REDs):** `4.8-U01 held-ids carry verbatim`, `4.8-U01 degenerate input never crashes`, `4.8-U02 untouched → ∅` half-assertion.
- **All pre-existing mobile node suites stayed green** (365 passing includes Epic-3/4.1–4.7 lineage — no weakened assertion).

### Run 2 — 4.8-I01 real migrated SQLite (R1★/R2★/R3★ DB halves, R7★ both probe windows, R8★ per-window injection, R9 cross-mount) — 2026-09-16

- **Wrapper:** `scripts/dev/test-unit.sh --filter=mobile` (Turbo `node --test` via `mobile#test`), worktree HEAD at run time: `678c014` + the I01 file uncommitted.
- **Authoritative totals (positive execution):** `tests 391 / suites 36 / pass 366 / fail 25 / skipped 0 / cancelled 0`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED).
- **New failing arms: 15 of the 16 I01 tests are behavioral REDs (AssertionErrors only; zero harness errors) + the 10 U-suite REDs from Run 1 = 25.** The single I01 non-failure is the designed protective guard (`an untouched save is the no-op path too — zero statements`).
- **Named I01 REDs from the digest:** real-save stored shape (logged_at rewritten `2026-07-30T23:30:00.000Z` → stub wrote save-time; untouched columns rewritten), ONE-transaction-window census (bare UPDATE, no BEGIN/COMMIT), catalog bump (no `activity_at` → no top), touch-without-change no-op (`'saved' !== 'no-op'`), facts-join name_override NULL no-op (fabricated write), UPDATE-phase window (no BEGIN/ROLLBACK), COMMIT-phase (never issued), BEGIN-phase (never issued), failed-rollback-masking (no rollback attempt), cross-mount negative halves (`'saved' !== 'no-op'`). Digest-truncation note: the remaining 5 failing I01 arms (held-input retry, pre-enqueue probe, job-start probe, event cardinality, cross-mount a+c) each carry an unavoidable RED assertion against the stub's named absence (retry rewrites logged_at/untouched columns; the stub never consults the probe and commits; event count 0 ≠ 1/2; no bump on the cross-mount catalog read) — their failure is entailed by the stub behavior the digest proves; totals above are authoritative.

## Notes

- S-table coverage at the planned-test level: 12/12 (brief §61–76). Coverage of 2/2 ACs (10 sub-clauses) + full frozen-copy table at the planned-test level per the brief; B01/B02 stay pending/no-claim (never scaffolded as fake-passing).
- Protective guards expected green at scaffold time (never faked into REDs): R6's clean-exit half, R9's C07 kept arms + negative censuses, U01's held-ids carry + degenerate-input arms, U03's JSON/param-shape halves, I01's untouched no-op + no-auto-retry-census halves.
