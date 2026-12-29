---
runScope: story
runKey: story-forgetfuldrinker--e4-s8
storyId: '4.8'
storyKey: !!str forgetfuldrinker--e4-s8
ticketRef: 4.8 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e4-s8.md
stepsCompleted: ['step-01-preflight-and-context', 'step-04-generate-tests']
lastStep: 'step-04-generate-tests'
lastSaved: '2026-09-16'
workflowType: 'testarch-atdd'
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
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-4-8-edit-save-cancel-semantics-failure-interruption-safety.md
  storyId: '4.8'
  storyKey: 4-8-edit-save-cancel-semantics-failure-interruption-safety
  storyFile: _bmad-output/implementation-artifacts/4-8-edit-save-cancel-semantics-failure-interruption-safety.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-4-8-edit-save-cancel-semantics-failure-interruption-safety.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/4-8-edit-save-cancel-semantics-failure-interruption-safety.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-edit-save-cancel-semantics-failure-interruption-safety-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-4-8-edit-save-cancel-semantics-failure-interruption-safety.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-4-8-edit-save-cancel-semantics-failure-interruption-safety.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design-epic-4.md
  current: _bmad-output/test-artifacts/test-design-epic-4.md
  status: resolved
- original: AGENTS.md
  current: AGENTS.md
  status: resolved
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
- **Run-2 backfill (explicit carry-note, remediation wave 1):** the aggregate numeric totals line was NOT captured at run time — the ledger entry above was left without its totals/RED enumeration and is completed here from the story's authoritative Debug Log, with no reconstructed counters. Named behavioral REDs (2, from the story Debug Log): (1) the production `attempt` lacked the failure catch — the held input + error channel were never set, failing the R8★ window-injection arms; fixed with the try/catch around the enqueue (report + held + rethrow); (2) the scaffold's COMMIT-window pin contradicted its own record-then-throw harness — a scaffold-oracle defect (the 4.7 C07 precedent class) corrected in-file to the recorded 4-statement window BEGIN→UPDATE→COMMIT→ROLLBACK, every semantic pin kept. Re-run green (the Debug Log's "Re-run green" receipt); the authoritative final green totals for the whole Node lane at the story's Task-7 verification are `tests 391 / suites 36 / pass 391 / fail 0`.

### Run 3 — Story 4.8 render describe (C01–C07; R4★–R9 render halves) — 2026-09-16

- **Wrapper:** `scripts/dev/test-unit.sh --render --filter=mobile` (Turbo Jest/RNTL via `mobile#test:render`), worktree HEAD at run time: `721c18a` + the render additions uncommitted.
- **Authoritative totals (positive execution, final run):** `Test Suites: 1 failed, 33 passed, 34 total; Tests: 16 failed, 405 passed, 421 total` — Turbo `Tasks: 0 successful, 1 total` (fail-fast RED).
- **Behavioral REDs (16 — every failure a named assertion/absence; zero harness errors):** C01 Save-bar inventory (`getAllByLabelText("Save")` 0 vs 1 + never-disabled + merged-element + one-scroll-container + bar testID + Save-last), C02 dirty-gate ✕ (captureAlert48 throws the named absence), C02 dual-path hardware-back (`hardwareBackPress` subscription undefined), C02 no-stacking (0 alert calls vs 1), C02 gate-live-during-Saving (Save action null), C03 Keep (captureAlert48 throws), C03 Discard (captureAlert48 throws), C03 verb-cells (captureAlert48 throws), C04 composed-input (Save action null), C04 real-save exit (Save action null), C04 no-op (Save action null), C04 discard-during-Saving (Save action null), C05 failure page (Save action null), C05 retry (Save action null), C06 layout preservation (Save bar 0 vs 1), C06 gate-after-layout (captureAlert48 throws).
- **Protective guards green (4, recorded, never faked into REDs):** C01 4.7-body byte-parity re-pin, C02 S5 clean instant exit (the brief's vacuously-green half), C07 S12 missing-row byte-identical re-pin, C07 page-wide negative censuses (no toast/spinner/announcement/ERR_ code).
- **Intermediate run note:** the first render run (17 failed) carried one scaffold-oracle defect — the C07 census used `UNSAFE_getAllByType` which THROWS "No instances found" on a zero match (a harness shape, not a behavioral RED); corrected to `UNSAFE_queryAllByType` and re-run. The 16-RED/4-guard final state is the receipt of record.
- **All pre-existing render suites stayed green** (405 passing includes the full 4.7/4.6/3.8/3.9 render lineage — no weakened assertion; the 4.7-C08 "no Save copy" census remains green pre-DEV and is the sanctioned re-pin site when the bar lands).

## Cheap checks (post-scaffold)

`check-externalized-strings.sh` PASS (61 files scanned; the scaffold-oracle literals live in TEST files only — production sources unchanged), `check-purity.sh` PASS, `check-import-boundaries.sh` PASS, `check-token-only-styling.sh` PASS.

## DOX pass observation

Root `AGENTS.md` is the nearest owner for every changed path (no child AGENTS.md under `_bmad-output/`, `apps/mobile/src/data/`, or `apps/mobile/app/entry/`); left UNCHANGED because this pass adds test-only RED scaffolds — zero production files touched (`edit.tsx`, `edit-form-decisions.ts`, `en.ts`, `entry-write.ts`/`writer.ts`, the parent page, `packages/ui-native`, and the schema are all byte-identical), so no durable purpose/ownership/contract text changes. The root-DOX `edit.tsx` 4.8 contract amendment (save/cancel/failure ownership + no-DraftRuntime + event-seam clauses) remains the story-implementation obligation (spec Task 7), exactly as the test-design brief's DOX note already records.

## Notes

- S-table coverage at the planned-test level: 12/12 (brief §61–76). Coverage of 2/2 ACs (10 sub-clauses) + full frozen-copy table at the planned-test level per the brief; B01/B02 stay pending/no-claim (never scaffolded as fake-passing).
- Protective guards expected green at scaffold time (never faked into REDs): R6's clean-exit half, R9's C07 kept arms + negative censuses, U01's held-ids carry + degenerate-input arms, U03's JSON/param-shape halves, I01's untouched no-op + no-auto-retry-census halves.

## Automation-expansion pass (fresh leaf, 2026-09-16)

Worker: `automate-ses_f54dfdcaeffeKF8joUclstYK8g`; base HEAD `f686a4f278d86435125ef05c5037bcafccd3f02b` (branch `agent/4-8-edit-save-cancel-semantics-failure-interruption-safety-20260916`). ONE bounded comparison of the brief's planned 14 against the implemented suites; automation added ONLY for genuine brief-named gaps — no invented coverage, no existing-test edits, no device-lane work.

### Comparison (planned 14 → implemented inventory → gaps)

| Planned | Implemented automation (post-DEV) | Judgment |
|---|---|---|
| 4.8-C01 | render: bar inventory (never-disabled, merged element, Save last, ≥44pt, one scroll container) + 4.7-body re-pin (2 tests) | covered |
| 4.8-C02 | render: clean instant exit, ✕ dirty gate, dual-path hardware-back parity, no stacking, gate-live-during-Saving (5) | covered |
| 4.8-C03 | render: Keep, Discard zero-write/no-resurrection, verb cells destructive/safe (3) | covered |
| 4.8-C04 | render: composed touched-only input/one attempt, real-save exit silence, untouched + touch-without-change no-op, discard-during-Saving (4) | **GAP: the brief's THIRD no-op variant (facts-join name cleared) had no render arm — ADDED** (U02's dirty-but-∅-diff authority split at the page seam) |
| 4.8-C05 | render: full-page failure arm, held-input single retry (2) | **GAP: the brief's "discard still wins over a retry" arm had no render arm — ADDED** (gated chrome exit from the failure page; held input never re-attempted) |
| 4.8-C06 | render: rotation/background/keyboard-dismiss preservation + gate-after-layout (2) | **GAP: the brief's keyboard TOGGLE event and the "focused field scrolls above the keyboard" clause had no arm — ADDED** (toggle cycle clears nothing; component-seam mechanisms pinned: scroll-view `automaticallyAdjustKeyboardInsets` + the bar-region `KeyboardAvoidingView` iOS padding with Save reachable inside it; native scrolling stays B02's pending obligation, never claimed here) |
| 4.8-C07 | render: S12 missing-row re-pin, page-wide negative censuses (2) | covered |
| 4.8-U01/U02/U03 | `edit-save.atdd.test.ts` — 12 tests against the REAL `edit-form-decisions.ts`/`entry-update.ts` modules (scaffold deleted, re-pointed; touched-only projection, held-ids, full name mapping, degenerate input, diff matrix, SET/param shapes) | covered |
| 4.8-I01 | `entry-update-sqlite.atdd.test.ts` — 16 tests: changed-only stored shape, one FIFO window, order bump, no-op negative controls, facts-join `name_override` NULL, per-window injection (UPDATE/COMMIT/BEGIN), failed-rollback-never-masks, held-input retry, both probe windows, event cardinality, cross-mount positive/negative halves | covered |
| 4.8-G01 | byte-exact copy halves ACTIVE: the 4.8 oracle constants bind the shipped cells (`strings.entryEditSaveAction`/`DiscardConfirmTitle`/`DiscardConfirmAction`/`KeepEditingAction`); consumed cells bound from the table; zero-diff/static censuses = integration-lane gates (outside these two lanes; already PASS per the cheap-checks receipt) | covered; not re-invented |
| 4.8-B01/B02 | device pending/no-claim | out of scope for wrapper automation (never faked) |

Justified no-gap: C02's "dismissing aborts the exit" — production `Alert.alert(title, undefined, buttons)` passes NO options/`onDismiss`; dismissal is OS-mediated with no page-owned seam, and the abort-with-unchanged outcome is owned by C03's Keep arm. A simulated dismissal would test the OS mock, not the page.

### Wrapper evidence (changed lane only; the Node lane is untouched)

- `scripts/dev/test-unit.sh --render --filter=mobile` — intermediate run: 2 failures — (1) my new C04 arm (harness accessor mix-up: `textInputs47()` returns props objects for reads, `textInputNodes47()` hosts are the fireEvent targets), fixed; (2) a TRANSIENT foreign-suite failure in `packages/ui-native/src/components/chip-group.atdd.render.test.tsx` that did NOT reproduce and is unrelated to this change. Final authoritative run: **PASS — 34/34 suites, 424/424 tests (421 prior + 3 added)**, Turbo `Tasks: 1 successful, 1 total`; confirmed by a second run (FULL TURBO cache hit — same inputs).

### Decisions

- Existing tests untouched — no re-pins, no weakened assertions; all three additions live inside the existing "Story 4.8" describe on the established harness patterns.
- DOX pass: root `AGENTS.md` remains the nearest owner for both changed paths (no child AGENTS.md under `_bmad-output/` or `apps/mobile/`); its text stays UNCHANGED — test-only arms inside the existing 4.8 render describe contract plus this record append change no durable purpose/ownership/contract text.
