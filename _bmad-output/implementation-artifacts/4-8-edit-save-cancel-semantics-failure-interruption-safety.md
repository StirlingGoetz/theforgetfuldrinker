---
baseline_commit: d3c7c2f0964c44d115e26f9a8a731eae4b476d30
---
# Story 4.8: Edit Save/Cancel Semantics, Failure & Interruption Safety

Status: review

## Story

As Cole,
I want saving a correction to be instant and honest — and nothing I typed ever lost to a rotation, keyboard, or phone call,
so that I trust the edit page with my record.

## Requirements Grounded (FR-25/26/27/28, AD-4, NFR-11)

**FR-25 — Save semantics** (PRD §379–389; epics line 70): full-width Save never disabled; persists touched fields only (untouched round-trip byte-identical); real save updates Activity Timestamp → entry bumps to top of catalog; confirmation is the re-rendered Entry Detail (no toast); no-op save: no writes, no timestamp update, no backup trigger; single-field correction < 15 s. Testable consequences:
- Save is the pinned bar's single full-width action, ALWAYS enabled — save-with-no-changes is a harmless no-op returning to 2.2 (2.3 §11: a disabled-until-dirty button teaches doubt about whether edits registered).
- Only touched fields persist; an untouched field round-trips byte-identical — the UPDATE names changed columns only (per-column stored shape), never rewriting untouched values.
- Real save = non-empty value-diff (AD-4) → `activity_at` updated to save-time ISO 8601 UTC; `logged_at` immutable; the displayed logged date unchanged by any save.
- No-op save (zero column diff — untouched, or touch-without-change): no write, no `activity_at` update, no backup trigger — and still exits to the re-rendered Detail.

**FR-26 — Cancel semantics** (PRD §390–397; epics line 72): ✕ or system back: unchanged → instant exit; dirty → ONE quiet confirm "Discard changes?" (Discard / Keep editing); cancel performs no writes and no timestamp change. Testable consequences:
- The ✕ (DrillInHeader exit) and Android system back (BackHandler) gate the SAME arms (3.8 dual-path precedent); no second dialog, no stacking.
- Dialog: OS-native (3.8 `Alert` precedent), focus behavior OS-owned, both actions verbs ("Discard changes" / "Keep editing" — 2.3 §Accessibility; never bare OK/Cancel), Keep safe, Discard destructive.
- Discard path: zero writes, zero timestamp change, catalog order undisturbed by abandoned edits (2.3 handoff contract).

**FR-27 — Edit write-failure handling** (PRD §398–401; epics line 74): save failure raises `ERR_ENTRY_WRITE_FAILED`: "Couldn't save. Your changes are still here." + Try again; changes held in place; entry missing on load → `ERR_ENTRY_NOT_FOUND` per FR-22. Testable consequences:
- The failure is the page's ONLY error; the frozen cells `errorEntryWriteEdit` / `errorEntryWriteEditAction` are consumed, never re-added; `ERR_ENTRY_WRITE_FAILED` never renders (NFR-9).
- The save input is HELD across a failure (3.9 `held` discipline) — Try again retries the held write without retyping; user-initiated only, no auto-retry.
- The 4.7 load arm (missing/unreadable → full-page `errorEntryNotFound` QuietError) is kept, not re-owned.

**FR-28 — Interruption safety** (PRD §402–408; epics line 76): rotation, keyboard toggle, and backgrounding preserve dirty state; nothing typed ever lost to a layout event; focused field scrolls above the keyboard; Save stays pinned. Testable consequences:
- Dirty state is page-local component state; layout events (rotation, keyboard toggle/dismiss, backgrounding) clear nothing and never bypass the exit gate (back after rotation still confirms).
- Keyboard dismiss NEVER discards input; the focused field scrolls above the keyboard; the pinned Save bar stays reachable (2.3 §11 pinned 56dp + safe area).

Also binding: **AD-4** save-orchestration semantics (epics line 156: real save = non-empty value-diff; touched-only persistence; no-op saves write nothing) · **AD-12** (`logged_at`/`activity_at` ISO 8601 UTC; `activity_at` ordering-only, never displayed) · **NFR-11** (single-field edit correction < 15 s — measured, recorded) · NFR-9 (codes never user-visible) · NFR-10 (frozen copy literally true) · NFR-12 (≥44pt/48dp; one scroll container; announced state) · UX-DR8 (Quiet Error only error style) · UX-DR4 (reduced motion — n/a here: no new animation; the save has NO morph on this page) · 3.9 save-transaction precedent (single-writer queue, guarded BEGIN→…→COMMIT window, best-effort rollback, held input, page's-only-error).

## Dependencies and Scope

- Assigned directly (sprint key `4-8-edit-save-cancel-semantics-failure-interruption-safety`); `epic-4: in-progress` (sprint-status.yaml line 296) — verify only, NOT touched; only this story transitions `backlog` → `ready-for-dev` (line 304).
- **Dependencies verified done (evidence recorded, not re-verified):** 4.4 (PR 651), 4.5 (PR 652), 4.6 (PR 653), 4.7 (PR 654) — sprint-status.yaml lines 300–303 all `done`; 4.7 landed via PR 654 (this worktree's base `d3c7c2f`). E3 capture machinery (3.8 dual-path exit gating, 3.9 atomic save + held-input retry) is in-repo and suite-pinned.
- **Owns:** the save/cancel/failure/interruption semantics OVER the 4.7 body in `apps/mobile/app/entry/[id]/edit.tsx`: pinned single-action Save bar, page-local dirty tracking, the dual-path (✕ + BackHandler) exit gate with the frozen confirm, the save pipeline (touched-only projection → value-diff → UPDATE or no-op), the failure arm (full-page QuietError + held-input Try again), interruption preservation, the real-save→`activity_at`→catalog-bump path, and the save-emits-real-save-event contract (emission ONLY — consumption is E7).
- **Consumed UNMODIFIED:** the entire 4.7 form body (pre-fill, re-key cascade, inverted sparse rule, logged-date read-only, copy parity), `ActionBar` (single-action variant, DS §11), `DrillInHeader` (✕ exit chrome + title cell), `QuietError` (the 4.6/4.7 full-page pattern and its `variant` prop), `readEntryRow`, `createWriteQueue`, the parent `apps/mobile/app/entry/[id].tsx` (its 4.6 focus re-read IS the save-confirmation mechanism — re-renders truth on return; zero diffs), the 3.8 OS-native dialog precedent, and every frozen string cell listed below.
- **Not owned (recorded out of scope — epics verbatim line 1054):** backup trigger CONSUMPTION of real saves (E7 — this story proves emission only); the share flow (E6); any Catalog/detail projection change (the bump is proven through the existing order SQL, not new display code); any `packages/ui-native` diff; any schema/migration change; draft persistence on the edit page (no `DraftRuntime` coupling — justified in the table); no network, no toasts, no performance claims (RQ-4.1 untouched); native AT/spoken-output/device/ARM receipts (pending/no-claim obligations).

## Acceptance Criteria

From `_bmad-output/planning-artifacts/epics.md` §Story 4.8 (lines 1045–1054), verbatim:

1. **Given** the edit form from 4.7 **When** Save is tapped after edits **Then** only touched fields persist (an untouched field round-trips byte-identical), a real save (non-empty value-diff) updates `activity_at` and bumps the entry to the top of the catalog, confirmation is the re-rendered Entry Detail with no toast, and Save is full-width and never disabled, with the displayed logged date unchanged by any save **And** a no-op save performs no write, no timestamp update, and no backup trigger, and a single-field correction completes within the 15 s budget (measured, recorded)
2. **Given** the edit form **When** cancel, failure, or interruption occurs **Then** ✕/back exits instantly when unchanged and shows the single quiet "Discard changes?" (Discard / Keep editing) (frozen) when dirty — cancel performs no writes and no timestamp change; a save failure raises `ERR_ENTRY_WRITE_FAILED` as "Couldn't save. Your changes are still here." (frozen) + Try again with changes held in place (entry missing on load → `ERR_ENTRY_NOT_FOUND` per FR-22); and rotation, keyboard toggle, keyboard dismiss (never discards input), and backgrounding preserve dirty state with the focused field scrolled above the keyboard and Save pinned

**Out of scope (epics verbatim):** backup trigger consumption of real saves (E7 — the save-emits-real-save-event contract is proven here).

## Readiness Gate Results

| Gate | Result | Evidence |
|---|---|---|
| 1. Acceptance coverage | PASS — both AC clauses + the AD-4/NFR-11 clauses + the mandated transitions mapped in the AC→Evidence Plan | This file, "Acceptance-Coverage Map" |
| 2. Dependencies verified done | PASS — 4.4–4.7 `done` (sprint-status.yaml lines 300–303), `epic-4: in-progress` (line 296), this story `backlog` (line 304); 4.7 merge = base `d3c7c2f` | Recorded per assignment |
| 3. Change surface enumerated | PASS — one page's exit/save semantics over the 4.7 body, one pure-decision extension, one persistence seam, additive string cells; zero expected `packages/ui-native`/parent-page/schema diffs | This file, "Existing Files and Change Seams" |
| 4. Independent failure modes | PASS — touched-field loss, no-op misfire, partial commit, resurrected-discard, fabricated name_override, invented toast/utterance, dialog stacking | This file, "Failure Modes (independent)" |
| 5. Evidence cost | PASS — Node + render lanes named per layer; 4.8-E2E-001/E2E-002 (device) stay pending/no-claim | This file, "Testing Requirements" |
| 6. Scope-size judgment | NO SPLIT — one page's semantics over one shipped body; the form half is already the recorded 4.7 split | This file, "Scope-Size Judgment" |
| 7. State-transition table | REQUIRED and PRESENT — durability story: every mandated transition enumerated before ATDD/coding | This file, "State-Transition Table" |
| 8. Cheap checks | PASS — baseline structure/size scan + all 14 `scripts/gates/check-*.sh` PASS at `baseline_commit` | This file, "Cheap Checks (baseline)" |

## State-Transition Table

**Mandatory durability table (readiness gate 7).** The edit page stays the 4.7 read-then-local-edit surface for the FORM; 4.8 adds the exit gate and the explicit-save pipeline. Zero persistence exists outside row S7 (real save) — no draft scheduler, no autosave (2.3 explicit non-interactions), no `DraftRuntime` use (justification: the draft singleton is the capture flow's row per 3.8/3.9 and this page persists through explicit saves only, so a scheduler would be an unused hazard; the persisted-effects column proves it). Load-time arms are 4.7's T1/T2 (kept, not re-owned — S12). Dirty = any form value differs from its loaded display value (the exit gate's predicate); the save's real/no-op authority is the per-column STORED-shape diff (they can differ — e.g. a facts-join-named entry whose name field is cleared shows dirty but projects no stored diff → no-op save).

| # | Current state | Event | Precondition | Next state | Persisted effects | Ordering/precedence | Cancellation/abort | Retry bounds | Failure recovery | Proving test |
|---|---|---|---|---|---|---|---|---|---|---|
| S1 | Loaded form (clean) | user edits any field | 4.7 T1 committed; form interactive | Dirty (page-local) | NONE — zero persisted effects | n/a | page-local only | n/a | n/a | 4.8-COMP-001 dirty arm |
| S2 | Dirty | ✕ tap OR Android system back | value-diff nonempty at the exit decision | Confirm dialog (frozen title "Discard changes?"; actions "Discard changes" / "Keep editing"; OS-native, Keep safe / Discard destructive) — form state unchanged until a choice | NONE | the dialog precedes ANY exit; ✕ and BackHandler gate the SAME arms; exactly ONE dialog (no stacking on double-back) | dismissing the dialog aborts the exit; no writes either way | n/a | n/a | 4.8-COMP-001 dialog arms (✕ + BackHandler parity) |
| S3 | Dirty + dialog shown | Keep editing | — | back to the form, STILL dirty, values/focus intact | NONE | — | dialog closes; nothing cleared, nothing written | n/a | n/a | 4.8-COMP-001 keep arm |
| S4 | Dirty + dialog shown | Discard changes | — | exit to the re-rendered Entry Detail; page state discarded | NONE — zero writes, zero `activity_at` change; catalog order undisturbed (2.3 handoff) | **an explicit Discard ALWAYS wins over an in-flight save (S9 precedes/preempts S6–S7)** | form state discarded; no resurrection | n/a | n/a | 4.8-COMP-001 discard arm + 4.8-INT-001 negative control (row + order + `activity_at` unchanged) |
| S5 | Clean (zero stored-shape diff) | ✕ tap OR Android system back | value-diff empty | INSTANT exit to the re-rendered Entry Detail — no dialog | NONE — zero writes, zero timestamp change | — | — | n/a | n/a | 4.8-COMP-001 instant-exit arm |
| S6 | Clean or Dirty | Save tap (always enabled) | form loaded; writeQueue healthy | Saving (page-local; held save input set from the touched-only projection) | none yet | the save request precedes exit decisions; the exit gate stays live during Saving | cancel probe armed (consulted pre-enqueue AND at job start) | exactly one attempt per tap; further progress only via success (S7/S8) or Try again (S10) | any transaction failure → S10 | 4.8-COMP-001 save arms + 4.8-UNIT-001 projection |
| S7 | Saving | transaction commits with non-empty column diff | projection's per-column stored-shape diff ≠ ∅ | Saved → exit to the re-rendered Entry Detail (the confirmation — NO toast, NO success announcement) | ONE transaction on the writeQueue: BEGIN → UPDATE (CHANGED columns only + `activity_at` = now; NEVER `logged_at`/`id`/untouched columns) → COMMIT; `activity_at` bump lands the entry at the catalog top on the next read (`activity_at DESC, logged_at DESC, id ASC`); displayed logged date unchanged; exactly ONE real-save event emitted (fire-and-forget, E7 consumes later) | FIFO writeQueue (single writer); the parent's 4.6 focus re-read re-renders truth | — | — | success clears the held input | 4.8-INT-001 real-SQLite (stored values/SQL types/null predicates, order bump, `logged_at` retained, event cardinality = 1) |
| S8 | Saving | zero column diff after projection (untouched save, or touch-without-change — reverted edit; facts-join name cleared) | projection diff = ∅ | No-op save → exit to the re-rendered Entry Detail (harmless no-op, 2.3 §11) | NONE — no write, no `activity_at` update, no backup trigger, NO event | — | — | — | — | 4.8-UNIT-001 diff matrix + 4.8-INT-001 negative controls (no write, no order change) |
| S9 | Saving in-flight | explicit Discard decision (S4 chosen while a save is enqueued or in flight) | save enqueued or pending | Discard wins; page exits; the save never commits | NONE — a not-yet-enqueued save cancels pre-enqueue; an ALREADY-ENQUEUED transaction SKIPS at job start (never commit-against-discard; 3.9 probe discipline) | **discard > save, unconditional** | probe consulted twice (pre-enqueue + job start) | n/a | n/a | 4.8-INT-001/COMP-001 probe arms (both windows) |
| S10 | Saving | failure in ANY phase of BEGIN→UPDATE→COMMIT | — | Failure arm: full-page `QuietError` is the page's ONLY content (frozen `errorEntryWriteEdit` + `errorEntryWriteEditAction`); the held input + dirty values retained | NONE — best-effort ROLLBACK (a failed rollback never masks the original error; a BEGIN failure has nothing to clean); the connection ends clean and non-transactional; no partial commit; no event | failure precedes any exit; the error state replaces the form (recorded interpretation — see Decisions) | the error's only pressables are Try again + the chrome exit; discard still wins over a retry | **NO auto-retry**; Try again = exactly ONE user-initiated retry of the HELD input (unbounded explicit retries); a retry re-enters S6 → S7/S8/S10 | connection clean; the held input survives; entry untouched | 4.8-INT-001 failure-injection per window + 4.8-COMP-001 failure/retry arms |
| S11 | Any state (clean/dirty/saving) | rotation, keyboard toggle, keyboard dismiss, backgrounding | — | SAME state — still clean/dirty, all typed values + focus preserved; focused field scrolled above the keyboard; pinned Save bar unchanged | NONE — layout events write nothing and never bypass the exit gate (back after rotation still confirms when dirty) | — | nothing to abort — no mutation occurs | n/a | n/a | 4.8-COMP-001 lifecycle arms; 4.8-E2E-002 device (pending/no-claim) |
| S12 | Any | load lands missing/unreadable row | — | 4.7 T2 full-page `errorEntryNotFound` QuietError — KEPT, not re-owned | NONE | load errors precede any save surface | — | — | — | 4.7 suites re-pin (byte-identical) |

## Tasks / Subtasks

- [ ] Task 1 — TEA ATDD freeze before production changes (AC: 1–2; interleave contract, epics line 1041: touched-fields-only, no-op-safety, failure, and interruption tests exist and FAIL first).
  - [ ] Produce the story test brief (`testarch-test-design` story-delta, `run_key story-4-8-edit-save-cancel-semantics-failure-interruption-safety`) + checklist receipt under `_bmad-output/test-artifacts/`, referencing the epic rows of record (4.8-UNIT/INT/COMP-001, 4.8-E2E-001/002; E4-R01/R02/R07; SR matrix 4.8 row) — never duplicating the epic file.
  - [ ] Add RED scaffolds covering the S-table: touched-only persistence + untouched byte-identity, no-op safety (no write/timestamp/backup), real-save `activity_at` bump + catalog order + immutable `logged_at`, discard/no-write arms (both exit paths), instant clean exit, dialog arms (Keep/Discard/dismiss), failure windows + held-input retry, save/discard interlock, lifecycle preservation.
  - [ ] Execute every scaffold at least once through the appropriate wrapper/probe and record positive discovered-test counts plus the named REDs; committed-but-never-run is not a freeze receipt (E3-A5).
- [ ] Task 2 — Additive strings + copy gate (AC: 1–2).
  - [ ] Add four cells to `apps/mobile/src/strings/en.ts`: `entryEditSaveAction` ("Save" — 2.3 §11), `entryEditDiscardConfirmTitle` ("Discard changes?"), `entryEditDiscardConfirmAction` ("Discard changes"), `entryEditKeepEditingAction` ("Keep editing") — voice-ruled DEV-final, grounded in 2.3 §Accessibility (verbs, never bare OK/Cancel); no codes, no "!", no helper text.
  - [ ] CONSUME frozen cells, never re-add: `errorEntryWriteEdit` / `errorEntryWriteEditAction` (the capture's `logEntryWriteRetryAction` is capture-specific — never reused), `errorEntryNotFound`/`errorEntryNotFoundAction`, the 4.7 form/chrome cells, the 3.8 `logDiscard*` cells (never reworded for edit). Run `scripts/gates/check-externalized-strings.sh`.
- [ ] Task 3 — Pure save decisions (AC: 1).
  - [ ] Extend `apps/mobile/src/data/edit-form-decisions.ts` (the page's pure decision module) with the page-consumed save-side decisions: touched-only projection (which columns MAY change), per-column stored-shape value-diff (which columns DID change — distinguishes real change from touch-without-change), and the name mapping (changed name → `name_override`, trimmed, empty→NULL; untouched name → column never written). Plain-Node testable directly (RN-free — no mirrors needed).
- [ ] Task 4 — Persistence seam (AC: 1; S7–S10).
  - [ ] Add the entry-UPDATE seam (sibling module `apps/mobile/src/data/entry-update.ts` on the `entry-write.ts` precedent, or an in-file extension — DEV records the placement decision): `buildEntryUpdateStatement` (pure — changed columns + `activity_at` only; never `logged_at`/`id`; `flavor_tags` JSON shape and nullable slider/notes/price shapes per schema) and the update runtime on `createWriteQueue` with the 3.9 guarded window (BEGIN→UPDATE→COMMIT; best-effort ROLLBACK; a failed rollback never masks the original error; a BEGIN failure has nothing to clean), held input, the twice-consulted cancel probe (pre-enqueue + job start), and the real-save event emission (exactly once per committed real save; never on no-op/failure/discard; fire-and-forget — the backup writer never blocks the save path, PRD §559).
  - [ ] NO `DraftRuntime` coupling (table-justified); no schema/migration change; the event is a pure emission seam with zero E7 consumption.
- [ ] Task 5 — Page semantics in `apps/mobile/app/entry/[id]/edit.tsx` (AC: 1–2; S1–S11).
  - [ ] Add the pinned single-action `ActionBar` below the scroll container: full-width Save (`entryEditSaveAction`), NEVER disabled, ≥44pt/48dp, SR label = visible label; the 4.7 body/labels byte-identical above it; one scroll container (UX-DR4) with the focused field scrolled above the keyboard (keyboard-avoiding behavior per 2.3; Save stays pinned).
  - [ ] Page-local dirty tracking (S1) + the dual-path exit gate: DrillInHeader ✕ AND `BackHandler` hardware back gate the same arms (3.8 precedent) — instant exit when clean (S5); the OS-native confirm (S2–S4) when dirty; exactly one dialog (no stacking); Keep editing preserves everything (S3); Discard exits with zero writes (S4).
  - [ ] Save pipeline (S6–S8): compose the touched-only projection → per-column diff → real save (one transaction, exit to detail) or no-op (zero writes, exit to detail); exit re-renders detail via the parent's existing 4.6 focus re-read (parent page UNMODIFIED).
  - [ ] Failure arm (S10): the full-page `QuietError` (`errorEntryWriteEdit` + `errorEntryWriteEditAction`) as the page's ONLY content; held input retained; Try again retries the held write; no auto-retry; discard still wins.
- [ ] Task 6 — Suites (AC: 1–2).
  - [ ] Grow the RED scaffolds green: render-lane arms (dialog, exit gate, Save bar, failure page, lifecycle pins), `4.8-UNIT-001` (projection/diff/name-mapping matrix), `4.8-INT-001` real migrated SQLite — UPDATE path proven through stored values, SQL types and null predicates (never component simulation): changed columns written, untouched columns byte-identical, `logged_at` retained, `activity_at` bumped, order bump, no-op/cancel/discard negative controls, event cardinality.
  - [ ] Re-pin the 4.7/4.6 edit suites with explicit 4.8 reasons ONLY where behavior legitimately gained the exit gate/bar; do not weaken any frozen assertion.
- [ ] Task 7 — Verify and complete records (AC: 1–2).
  - [ ] Run only `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-integration.sh`, and `scripts/dev/test-e2e.sh smoke`; require positive test/task counters; escalate once with `VERBOSE=1` on the same wrapper when a capped digest lacks root cause.
  - [ ] Run the DOX pass (root AGENTS.md: the edit.tsx contract sentence gains the 4.8 save/cancel/failure ownership + the no-DraftRuntime and event-seam clauses), keep one truthful Completion Notes List and one File List reconciled against `baseline_commit`, and keep `4.8-E2E-001` (< 15 s measured correction, device), `4.8-E2E-002` (rotation/keyboard/background, device), native AT/spoken-output, and representative-ARM evidence named pending/no-claim until machine receipts exist; RQ-4.1 untouched.

## Dev Notes

### Decisions and Guardrails

- **Name mapping (interpretive, readiness-recorded):** the 4.7 name field pre-fills the DERIVED display name; how a save maps it back is this story's problem. Decision: a CHANGED name (touched AND trimmed value ≠ the loaded display-ready name) writes `name_override` (trimmed; empty→NULL — the read-time fallback then applies, 1.1); an UNCHANGED or untouched name NEVER writes the column — so facts-join-named entries keep `name_override` NULL (byte-identical round-trip) and clearing the name on a facts-join entry projects no stored diff → no-op save. Rationale: v1 has no distillery/expression edit surface (FR-23), so `name_override` is the only column a plain-text name edit can own; diffing against the loaded display name prevents fabricating a name_override from a retyped-same value. Proven by `4.8-UNIT-001` (name-matrix arms) + `4.8-INT-001` stored-shape assertions.
- **Failure arm shape (interpretive, readiness-recorded):** full-page `QuietError` replacing the form, edits KEPT in the held save input. Evidence: the frozen string-table mapping comment (en.ts lines 246–249: "ERR_ENTRY_WRITE_FAILED — 4.1 Log Flow (inline) / 4.4 Edit (full-page with edits kept)"), the seeded FR-27 cells, and the 3.9 held-input discipline ("The input is held across a failure so the … recovery action retries it"). "Changes held in place" = nothing lost — the held input owns the kept edits; Try again saves them without retyping. The alternative (inline error over the live form) is NOT taken because the frozen mapping comment names the edit arm full-page; flagged for review confirmation.
- **No `DraftRuntime` coupling (table-justified):** no autosave exists (2.3 explicit non-interaction — autosave makes Cancel meaningless); the S-table shows zero persisted effects outside the explicit-save transaction; the draft singleton row is the capture flow's (3.8/3.9) and the edit page has no draft session to arm. The page-local dirty state needs no persistence: layout events (S11) preserve component state, and process death is not an edit-page obligation (FR-8's kill/relaunch draft contract is capture-owned).
- **Real-save event seam (epics line 1054):** 4.8 introduces the EMISSION only — one event per committed real save (S7), never on no-op/failure/discard, fire-and-forget so the future backup writer never blocks the save path (PRD §559). No consumer, no folder access, no backup logic — E7 owns consumption. Proven by event-cardinality assertions in `4.8-INT-001`.
- **Cancel no-write guarantee:** both exit paths perform zero writes and zero timestamp changes (S4/S5); the save/discard interlock (S9) reuses the 3.9 twice-consulted probe pattern — a discard decision during Saving cancels pre-enqueue or makes the enqueued job skip at start, so a save can never commit against a discard.
- **The ✕ label variance (recorded, advisory):** 2.3 §1 names the ✕ SR label "Cancel"; the shipped 4.6/4.7 chrome consumes the frozen `backActionLabel` ("Back"). 4.8 keeps the shipped chrome cell UNCHANGED (parent constraint: do not regress 4.7 labels; the DrillInHeader is shared) and flags the variance for review — a one-cell additive relabel is a sanctioned review wave if ruled, not a readiness-time change.
- **No success announcement, no toast (SR matrix 4.8 row):** the re-rendered Entry Detail IS the confirmation; the failure exposure is the QuietError pattern (message + action, 4.6 precedent); the dialog is OS-native (3.8 precedent). No new utterances are invented anywhere.
- **No scope drift:** no `packages/ui-native` diff, no parent-page diff, no schema/seam-projection change beyond the additive update seam, no Catalog diff, no draft work, no network, no analytics, no performance claims, no E7 consumption.

### Existing Files and Change Seams

| Path | Current state | Change / preserve |
|---|---|---|
| `apps/mobile/app/entry/[id]/edit.tsx` (664 lines) | 4.7 form body: read-gated pre-fill, re-key cascade, logged date read-only, zero persistence, no exit gate/bar. | Gains the pinned Save bar, dirty tracking, dual-path exit gate, dialog, save pipeline, failure arm (Task 5). 4.7 body/labels byte-identical; chrome contract preserved. |
| `apps/mobile/src/data/edit-form-decisions.ts` | 4.7 pure decision module (pre-fill decisions + Node-lane component mirrors). | EXTENDED with the page-consumed save decisions (Task 3); mirrors clause untouched. |
| `apps/mobile/src/data/entry-write.ts` (248) / `writer.ts` (30) | 3.9 capture INSERT seam + FIFO single-writer queue. | **Unchanged** — precedent only; the UPDATE seam is additive (new sibling module or recorded in-file extension). |
| `apps/mobile/src/strings/en.ts` (281 lines) | All consumed cells present (`errorEntryWriteEdit` 248, `errorEntryWriteEditAction` 249, `errorEntryNotFound*` 252–253, 3.8 `logDiscard*` 194–197, 4.7 `entryEdit*` cells). | Additive only: the four Task-2 cells; frozen cells byte-identical. |
| `apps/mobile/app/entry/[id]/edit.render.test.tsx` (1313) | 4.7 render suite (C01–C09 + wave-1 arms). | Re-pinned where the exit gate/bar legitimately lands; extended with 4.8 arms. |
| `apps/mobile/app/entry/[id].tsx` (406) | 4.5/4.6 detail + action chrome; focus re-read on return from edit. | **UNMODIFIED** — its existing re-read is the save-confirmation mechanism. |
| `packages/ui-native` (`action-bar` 1–3 actions, `drill-in-header`, `quiet-error` full-page/inline) | Public components. | **Consumed UNMODIFIED** — zero diffs expected. |
| `apps/mobile/src/data/*` schema/reads | Stable. | **Unchanged** — no migration; the update targets the shipped `entries` columns. |

### Frozen Copy Inventory

| Frozen string | Fate |
|---|---|
| "Save" (2.3 §11) | NEW key `entryEditSaveAction` (additive) |
| "Discard changes?" / "Discard changes" / "Keep editing" (FR-26; 2.3 §1 + §Accessibility) | NEW keys `entryEditDiscardConfirmTitle` / `entryEditDiscardConfirmAction` / `entryEditKeepEditingAction` (additive; verbs — never OK/Cancel) |
| "Couldn't save. Your changes are still here." | EXIST `errorEntryWriteEdit` — CONSUME (NFR-10 frozen) |
| "Try again" (edit failure action) | EXIST `errorEntryWriteEditAction` — CONSUME (never reuse capture's `logEntryWriteRetryAction`) |
| "This entry can't be found." / "Back" | EXIST `errorEntryNotFound`/`errorEntryNotFoundAction` — CONSUME (load arm, 4.7) |
| ✕ SR label / header title | EXIST `backActionLabel` / `entryDetailEditLabel` — CONSUMED UNCHANGED (variance recorded above) |
| 3.8 `logDiscard*` cells ("Discard this entry?" / Keep / Discard) | Capture flow ONLY — never reused or reworded for edit |
| Success toast/announcement | NONE — a negative constraint: fresh Detail is the only confirmation |

### Acceptance-Coverage Map (AC → evidence plan)

| # | AC clause | Evidence plan |
|---|---|---|
| 1a | Touched-only persistence; untouched byte-identical | 4.8-UNIT-001 projection matrix + 4.8-INT-001 per-column stored-shape assertions (changed written, untouched never in the UPDATE) |
| 1b | Real save → `activity_at` + catalog bump; logged date unchanged | 4.8-INT-001 order SQL over real migrated SQLite + `logged_at` retention select |
| 1c | Confirmation = re-rendered Detail, no toast | 4.8-COMP-001 exit arms + no-toast/no-announcement census |
| 1d | Save full-width, never disabled | 4.8-COMP-001 bar arms (enabled in every state) |
| 1e | No-op save: no write/timestamp/backup | 4.8-UNIT-001 zero-diff matrix + 4.8-INT-001 negative controls + event-cardinality 0 |
| 1f | Single-field correction < 15 s (measured, recorded) | 4.8-E2E-001 device lane — pending/no-claim until machine receipts |
| 2a | ✕/back instant when unchanged; single quiet confirm when dirty; cancel no writes/timestamp | 4.8-COMP-001 exit-gate arms + 4.8-INT-001 negative controls |
| 2b | Failure: frozen copy + Try again, changes held; codes never render | 4.8-COMP-001 failure arms + 4.8-INT-001 window-injection + NFR-9 census |
| 2c | Missing on load → ERR_ENTRY_NOT_FOUND (FR-22) | 4.7 suite re-pin (kept arm) |
| 2d | Rotation/keyboard/dismiss/background preserve dirty; field above keyboard; Save pinned | 4.8-COMP-001 lifecycle arms; 4.8-E2E-002 device — pending/no-claim |

### Failure Modes (independent)

1. **Touched-field loss** — a save that rewrites only a subset of changed columns or drops held-unknown/retired flavor/origin ids; fenced by the touched-only projection + per-column diff tests (UNIT + INT).
2. **No-op misfire** — a touch-without-change writing `activity_at` (fabricated recency) or a real change exiting silently; fenced by the zero-diff matrix + negative controls.
3. **Partial commit / wedged connection** — a failed UPDATE leaving an open transaction; fenced by the 3.9 guarded-window discipline (best-effort rollback, BEGIN-failure cleanliness) proven by per-window injection.
4. **Resurrected discard** — a save committing after the user discarded; fenced by the twice-consulted probe (pre-enqueue + job start).
5. **Fabricated name_override** — a save writing the derived name into `name_override` without a real change, breaking byte-identity; fenced by the name-mapping matrix (retyped-same → no write; facts-join clear → no-op).
6. **Invented confirmation** — a toast, success announcement, or auto-retry; fenced by the negative censuses (SR matrix row; no-toast inventory).
7. **Dialog stacking / gate bypass** — double-back opening two dialogs, or system back skipping the dirty gate; fenced by the dual-path single-dialog arms + BackHandler pin.

### Cheap Checks (baseline, 2026-09-16, worktree at `baseline_commit`)

- Size/structure scan: `edit.tsx` 664, `edit.render.test.tsx` 1313, `en.ts` 281, `entry-write.ts` 248, `writer.ts` 30, `[id].tsx` 406 (unchanged), `entry-read.ts` 39. Structure: all changes stay inside the single page route + its data modules; zero expected `packages/ui-native` diffs.
- Fast gates on the baseline tree (all 14 PASS): `check-catalog-performance.sh`, `check-circular-deps.sh`, `check-cold-start-budget.sh`, `check-consistency.sh`, `check-devcontainer-qualification.sh`, `check-externalized-strings.sh`, `check-import-boundaries.sh`, `check-network-ban.sh`, `check-no-secrets.sh`, `check-purity.sh`, `check-skeleton-shape.sh`, `check-taxonomy-version.sh`, `check-token-only-styling.sh`, `check-workspace-protocol.sh`.
- Growth watch: the page carries the form + exit/save semantics; if review shows single-page cohesion strain, extract pure sub-composition at review time — not before (4.4/4.5 precedent).

### Scope-Size Judgment

**No split.** 4.8 is one bounded semantics layer over one shipped body on one route: the exit gate, the save pipeline, and the failure arm share one form state, one save runtime, and one test brief; the epics already split the form half into 4.7 ("Given the edit form from 4.7"). The split signals — multiple independently shippable mechanisms or distinct journeys — are absent. All original ACs are preserved through the mapping above; readiness records `originalStory: 4-8` with no decomposition.

### ATDD Artifacts (planned)

- Story test brief: `testarch-test-design` story-delta with `run_key story-4-8-edit-save-cancel-semantics-failure-interruption-safety`; checklist receipt under `_bmad-output/test-artifacts/` (TEA ATDD child before the first RED, per the interleave contract).
- Epic-level rows of record (referenced, NOT rerun or modified here): `4.8-INT-001` (test-design-epic-4.md line 110), `4.8-UNIT-001`/`4.8-COMP-001`/`4.8-E2E-001`/`4.8-E2E-002` (lines 142–145), risks E4-R01/R02 (lines 48–49), E4-R07 (line 54), SR matrix 4.8 row (line 175), regression inputs (line 231).
- Frozen pre-scaffold HEAD: `d3c7c2f0964c44d115e26f9a8a731eae4b476d30` (this file's `baseline_commit`).

### Previous Story Intelligence

- 4.7's held-ids and stored-shape pre-fill are the round-trip contract 4.8's touched-only save must honor — never drop held verbatim ids on save.
- 4.7's wave-1 lesson (probe-evidenced red→green on the exact seam) is the remediation pattern for any review obligation here.
- 3.9's save runtime is the transaction template: guarded window, best-effort rollback, held input, error channel, probe — reuse the discipline, never the draft coupling.
- 3.8's dual-path exit gating (✕ + hardwareBackPress, log/new.tsx 471) is the dialog-gate template.
- 4.4/4.5's first-read-landed gate and callback-identity lessons apply to the new arms (no false states; referentially stable handlers).
- 2.4's doorway charter: the route and chrome stay; 4.8 finishes the exit semantics 4.7 deferred.

### Testing Requirements

- **L2 render:** Save bar (single, full-width, never disabled, pinned), exit-gate arms (clean instant / dirty dialog / Keep / Discard / double-back), failure arm (full-page frozen copy, Try again, held values), lifecycle arms (rotation/keyboard/background state preservation), no-toast/no-success-announcement census, NFR-9 code census, 4.7 body byte-parity re-pins.
- **L3 real SQLite (`4.8-INT-001`):** UPDATE path over the migrated test database — database evidence selects stored values, SQL types and null predicates (update path included): changed columns written, untouched columns byte-identical, `logged_at` immutable, `activity_at` bump + order, no-op/cancel/discard negative controls, rollback cleanliness, event cardinality.
- **Unit (plain Node):** `4.8-UNIT-001` — touched-only projection, per-column stored-shape diff (real vs touch-without-change), name-mapping matrix.
- **Regression:** existing catalog/entry Node+render suites, `packages/ui-native` suites, externalized-strings gate, purity/import boundaries, network ban, token-only styling stay green. Do not weaken 3.x/4.1–4.7 assertions silently; re-pin with an explicit 4.8 reason.
- **Evidence honesty:** `4.8-E2E-001` (single-field correction < 15 s measured on device), `4.8-E2E-002` (native rotation/keyboard/background/back-gesture preservation), native AT traversal/spoken output, and representative-ARM cold start remain pending/no-claim obligations outside the wrappers; component simulations never establish them. RQ-4.1 untouched.

### Architecture and Technical Context

- FR-25/26/27/28 (PRD §379–408) are authoritative; the 2.3 page spec (`design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md`) is the canonical page contract — §1 (✕ Cancel semantics), §11 (Action Bar: full-width `Save`, never disabled), States (dirty/save-success/save-failure/missing/interrupted), Interactions (#1 cancel, #21 save, system back identical), explicit non-interactions (no autosave, no undo stack, no validation blocking), Handoff contracts (→2.2 no writes on cancel; →2.1 ordering bump), Accessibility (dirty-dialog verbs; SR order with Save last). Spine wins conflicts.
- AD-4 (epics line 156), AD-12, PRD §559 (fire-and-forget backup hook; no-op never triggers) and §799 `[ASSUMPTION]` (after-every-save includes edit saves, excludes no-ops) ground the event-emission contract.
- Pinned stack (unchanged): Expo SDK 57.0.12, React Native 0.86.2, Expo Router 57.0.12, expo-sqlite 57.0.1, Drizzle ORM 0.45.2, React 19.2.3. No upgrade or new runtime dependency is needed; `BackHandler` and the OS-native `Alert` are established RN APIs already used in-repo.
- Latest-tech research: skipped deliberately — every API this story needs (writeQueue, the 3.9 transaction pattern, `ActionBar`/`DrillInHeader`/`QuietError`, `BackHandler`, Expo Router back navigation) is established in-repo under the frozen stack; local type definitions and workspace artifacts are authoritative per the context-resolution hierarchy.

### Project Structure Notes

- Alignment: page semantics in `apps/mobile/app/entry/[id]/edit.tsx` (existing route, outside `(tabs)`); pure decisions in `apps/mobile/src/data/edit-form-decisions.ts`; persistence seam in `apps/mobile/src/data/` (sibling of `entry-write.ts`); copy in `apps/mobile/src/strings/en.ts`; DS components consumed through public entry points only; token-only styling; no deep cross-package imports; screens never query Drizzle directly.
- Detected variances: 2.3's "Cancel" ✕ SR label vs the shipped `backActionLabel` ("Back") — recorded above, unchanged in 4.8; the edit-save event has no consumer until E7 (by epics design).

### References

- [Source: _bmad-output/planning-artifacts/epics.md#Story-4.8] (lines 1033–1054, verbatim ACs) · [Source: same #FR-25/26/27/28] (lines 70/72/74/76) · [Source: same #AD-4] (line 156) · [Source: same #NFR-11] (line 142) · [Source: same #UX-DR4/DR8] (lines 194–204)
- [Source: _bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md#FR-25 / FR-26 / FR-27 / FR-28] (§379–408; incl. the frozen failure copy and the backup-hook clauses §559/§799) · [Source: same #error-table] (line 666)
- [Source: design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md] (§1 Cancel; §11 Action Bar; States; Interactions; non-interactions; Handoff contracts; Accessibility)
- [Source: design-artifacts/D-Design-System/components/interactive/action-bar.md] (single-action variant) · [Source: .../navigation/drill-in-header.md] · [Source: .../quiet-error (full-page/inline)]
- [Source: _bmad-output/test-artifacts/test-design-epic-4.md] (4.8 rows; E4-R01/R02/R07; SR matrix; regression inputs)
- [Source: _bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md#AD-12 / AD-13] (timestamps; single doorway)
- [Source: AGENTS.md#Draft-continuity-discard-contract (3.9 save-transaction precedent) / #Entry-detail-read-view-contract (4.6/4.7 edit ownership) / #User-facing-copy-gate] + [Source: _bmad-output/project-context.md]
- [Source: apps/mobile/src/data/entry-write.ts] (3.9 guarded-window/rollback/held/probe discipline) · [Source: apps/mobile/src/data/writer.ts] (FIFO queue) · [Source: apps/mobile/src/data/edit-form-decisions.ts] (decision module to extend) · [Source: apps/mobile/src/strings/en.ts lines 246–253] (frozen failure/not-found cells + mapping comment)
- Dependency contracts: [Source: _bmad-output/implementation-artifacts/4-7-edit-entry-full-editability-type-re-key.md] (format exemplar; the body 4.8 builds on; name-mapping deferral) · [Source: .../3-8-draft-continuity-discard.md] (dual-path exit gate precedent)
- Loop contracts: [Source: _bmad-output/planning-artifacts/implementation-loop-story.md#Readiness-before-ATDD-or-coding] · [Source: _bmad-output/planning-artifacts/implementation-loop-task.md]

## Dev Agent Record

### Agent Model Used

- Requested route: frozen per-story executor route (story orchestrator dispatch; `implementation-loop-task.md` leaf), worker `dev-story-ses_f552fd89affeL5rqGPC1WJaL62`.
- Resolved model: `hf:zai-org/GLM-5.3-Flash` (synthetic/hf:zai-org/GLM-5.3-Flash); provider usage/turn metrics unavailable in this harness → `null`; wall time: one continuous session, 2026-09-16.

### Debug Log References

- Node lane first green attempt: two production-seam defects caught by the freeze suite — (1) `attempt` lacked the failure catch (held input + error channel never set; fixed: try/catch around the enqueue with report + held + rethrow), (2) the scaffold's COMMIT-window pin contradicted its own record-then-throw harness (fixed: scaffold-oracle correction to the recorded 4-statement window BEGIN→UPDATE→COMMIT→ROLLBACK, the 4.7 C07 precedent class; every semantic pin kept). Re-run green.
- Render lane first green attempt: four failures, all evidence-pinned — (1) C02's cold-spy harness assumption (Alert.alert is NOT a persistent auto-mock in this preset; the recorded announceSpy47 lesson covers only the announce channel — fixed: pre-press spy install, assertions unchanged), (2) C05's `UNSAFE_getAllByType` zero-census throw (the scaffold's own C07 intermediate-run note is the recorded precedent — fixed: `UNSAFE_queryAllByType`, assertion unchanged), (3)/(4) the C06 layout arms threw inside RN's KeyboardAvoidingView (`event.persist()` on RNTL plain-object layout events through the bubbling path) — fixed production-side by moving the avoiding wrapper to the bar-only seam (the REQUIRED C06 arms stay untouched; keyboard avoidance composes the ScrollView's `automaticallyAdjustKeyboardInsets` with the bar's iOS-padding KAV).
- `turbo mobile#lint` red after the first page commit: format diagnostics in the committed 4.8 edits (biome check --write applied; zero assertion changes; lanes re-verified). Fresh-worktree environment notes: `.opencode/commands/` (gitignored installer materialization) was absent — restored via the canonical `.devcontainer/install-bmad.sh ensure`, then every tracked `_bmad/` change restored to HEAD (zero tracked installer churn); the e2e smoke lane's dev-build APK artifact is absent in this fresh worktree → the runner's own honest `PRECONDITION-MISSING` red (the device bridge itself verified ready: `Pixel_9_Pro_XL_015` at `emulator-5554`).

### Completion Notes List

- Task 1 (verify): the entry UPDATE plan is ADDITIVE — `entry-update.ts` targets only the shipped `entries` columns (`MIGRATION_CHAIN` runs as-is inside 4.8-I01; zero schema/migration diffs; the 3.9 `entry-write.ts`/`writer.ts` pair byte-identical).
- Task 2: exactly four additive cells in `apps/mobile/src/strings/en.ts` (`entryEditSaveAction` "Save", `entryEditDiscardConfirmTitle` "Discard changes?", `entryEditDiscardConfirmAction` "Discard changes", `entryEditKeepEditingAction` "Keep editing" — verbs, never bare OK/Cancel); all other cells CONSUMED frozen (`errorEntryWriteEdit`/`errorEntryWriteEditAction`, `errorEntryNotFound`/`errorEntryNotFoundAction`, the 4.7 `entryEdit*` cells, `backActionLabel`, `entryDetailLoggedTemplate`); the 3.8 `logDiscard*` capture cells and capture's `logEntryWriteRetryAction` never reused. Copy gate PASS (61 files scanned).
- Task 3: `edit-form-decisions.ts` extended with the page-consumed save decisions — `projectEditSave` (touched-only projection; held unknown/retired ids verbatim; name mapping: changed → `name_override` trimmed, empty→NULL; unchanged/untouched NEVER written) and `diffEditSave` (the per-column STORED-shape diff ≠ the dirty predicate). The stub's mirrors died: `edit-save-scaffold.ts` DELETED (replaced, never extended).
- Task 4: `apps/mobile/src/data/entry-update.ts` on the 3.9 precedent — pure `buildEntryUpdateStatement` (changed columns + `activity_at` ONLY; never `logged_at`/`id`; JSON/nullable stored shapes; deterministic) + `createEditUpdateRuntime` on `createWriteQueue` with the guarded BEGIN→UPDATE→COMMIT window (best-effort ROLLBACK, failed-rollback-never-masks, BEGIN-failure-clean), held input, the twice-consulted cancel probe (pre-enqueue + job start), and the real-save event emission (exactly once per committed real save, fire-and-forget, never no-op/failure/discard). NO `DraftRuntime` coupling. Production composition passes NO `onRealSave` (the hook is the E7 wiring point; zero consumers — emission seam only; recorded decision).
- Task 5: page semantics in `edit.tsx` over the byte-identical 4.7 body — pinned single-action full-width Save bar (never disabled; SR label = visible label; merged element at the `ActionBar` seam; last in reading order), S1 value-diff dirty tracking (the exit-gate predicate, deliberately distinct from the stored-shape save authority), dual-path exit gate (DrillInHeader ✕ + `BackHandler`; ONE OS-native frozen confirm, no stacking; Keep preserves everything; Discard exits zero writes; discard wins over in-flight saves and retries), the save pipeline (touched-only compose → runtime → exit to the parent's 4.6 focus re-read on saved AND no-op; no toast/announcement), the S10 failure arm (full-page `QuietError` as the ONLY content, held-input Try again, no auto-retry), layout-event preservation (bar-region `KeyboardAvoidingView` iOS padding + `automaticallyAdjustKeyboardInsets`; nothing clears on rotation/keyboard/background). Parent `apps/mobile/app/entry/[id].tsx` UNMODIFIED; `packages/ui-native` UNMODIFIED; no Catalog diff; `ERR_ENTRY_WRITE_FAILED` never rendered.
- Task 6: all RED scaffolds green through the wrappers — 4.8-UNIT-001 (U01/U02/U03) and 4.8-I01 (16 real migrated SQLite tests: stored values/SQL types/null predicates, order bump, immutable `logged_at`, per-window failure injection, both probe windows, event cardinality, cross-mount a/b/c) re-pointed to production; the render C01–C07 describe exercises the real page over the seeded store-runtime double (16 arms + 4 protective guards). Sanctioned re-pins (explicit 4.8 reasons; nothing weakened): `4.7-C08` negative censuses (the Save bar legitimately landed — census flipped to exactly-one-bar/one-Save; the capture dialog cell still never renders), `4.7-C09` discard census (same landing), `4.7-C09` back-exit (the dirty exit now gates — the arm routes through the frozen confirm's Discard to record the single `router.back()`), and the scaffold-oracle re-binds to the four named cells (brief §176 timing decision).
- Task 7: `scripts/dev/test-unit.sh --filter=mobile` → 391/391 (36 suites); `scripts/dev/test-unit.sh --render --filter=mobile` → 421/421 (34 suites); `scripts/dev/test-integration.sh` → INTEGRATION: PASS; `scripts/dev/test-e2e.sh smoke` → the C1 cold-start arm records the runner's own `PRECONDITION-MISSING` (dev-build APK artifact absent in this fresh worktree; device bridge verified ready) — honest red per E4-R09, never promoted. Pending/no-claim: `4.8-E2E-001` (<15 s measured correction, device), `4.8-E2E-002` (rotation/keyboard/background, device), native AT traversal, native spoken output, representative-ARM cold start; RQ-4.1 untouched.
- DOX pass: root `AGENTS.md` (the nearest owner for every changed path — no child AGENTS.md exists under any touched route) updated: the `edit.tsx` contract bullet gains the 4.8 save/cancel/failure/interruption ownership + the no-DraftRuntime + event-emission-seam clauses; the `edit-form-decisions.ts` bullet gains the 4.8 save-decision extension; a NEW `entry-update.ts` ownership bullet records the additive seam; the frozen-copy inventory records the four additive cells + the sanctioned re-pin sites + the 4.8 pending/no-claim names.
- Recorded decisions: (1) the full-page failure arm follows the frozen string-table mapping comment (readiness-recorded; review confirmation invited); (2) production composes the update runtime with NO `onRealSave` consumer (E7 wires it later — the emission seam + the runtime's cardinality counter are the proof surface, both exercised by I01); (3) the ✕ SR-label variance (2.3 "Cancel" vs the shipped `backActionLabel` "Back") stays UNCHANGED per the readiness record (shared chrome; advisory for review); (4) the e2e smoke PRECONDITION-MISSING is recorded as the environment's honest red — the dev-build artifact/Metro session are shared-infrastructure prerequisites, not story surface.

### File List

- `apps/mobile/app/entry/[id]/edit.tsx` (modified — 4.8 save/cancel/failure/interruption semantics over the byte-identical 4.7 body)
- `apps/mobile/src/data/edit-form-decisions.ts` (modified — 4.8 save-side pure decisions appended; the mirrors clause untouched)
- `apps/mobile/src/data/entry-update.ts` (NEW — the additive entry-UPDATE seam)
- `apps/mobile/src/data/edit-save-scaffold.ts` (DELETED — the deliberately-wrong RED stub, replaced)
- `apps/mobile/src/data/edit-save.atdd.test.ts` (modified — re-pointed to production; assertions unchanged from the executed RED freeze)
- `apps/mobile/src/data/entry-update-sqlite.atdd.test.ts` (modified — re-pointed to production; one scaffold-oracle window-pin correction recorded in-file)
- `apps/mobile/app/entry/[id]/edit.render.test.tsx` (modified — scaffold oracles re-bound to the named cells; three sanctioned 4.7 re-pins; two scaffold-oracle harness corrections recorded in-file)
- `apps/mobile/src/strings/en.ts` (modified — four additive cells only)
- `AGENTS.md` (modified — DOX pass: the edit.tsx 4.8 ownership clauses, the edit-form-decisions extension note, the new entry-update.ts ownership bullet, the frozen-copy inventory + pending/no-claim names)
- `_bmad-output/implementation-artifacts/4-8-edit-save-cancel-semantics-failure-interruption-safety.md` (modified — Dev Agent Record + File List + Change Log + Status)

## Change Log

- 2026-09-16: Story 4.8 implemented per Tasks 1–7 against baseline `d3c7c2f` (the scaffolds were frozen/executed by the TEA leaf; Runs 1–3 receipts live in the ATDD checklist). DEV: four additive string cells; the save-side pure decisions (touched-only projection, per-column stored-shape diff, name mapping); the additive `entry-update.ts` seam (pure statement builder + guarded FIFO update runtime with held input, the twice-consulted Discard probe, the exactly-one fire-and-forget real-save event; no DraftRuntime); the page semantics over the byte-identical 4.7 body (never-disabled pinned Save bar, the dual-path exit gate with the frozen OS-native confirm, the save pipeline exiting to the parent's focus re-read, the full-page failure arm with held-input Try again, layout-event preservation). All RED scaffolds greened through the sanctioned wrappers (Node 391/391, render 421/421, integration PASS); scaffold-oracle corrections recorded (I01 COMMIT-window pin, C02 cold spy, C05 zero-census); three sanctioned 4.7 re-pins with explicit 4.8 reasons; `edit-save-scaffold.ts` deleted. Status → review. `4.8-E2E-001`/`4.8-E2E-002`, native AT/spoken output, and representative-ARM evidence remain pending/no-claim; RQ-4.1 untouched.

- 2026-09-16: Ultimate context engine analysis completed - comprehensive developer guide created. Story context created for the assigned sprint key `4-8-edit-save-cancel-semantics-failure-interruption-safety` (direct assignment, not auto-discovery); Status → ready-for-dev. Scope pinned to the save/cancel/failure/interruption semantics over the 4.7 body: touched-only persistence with per-column stored-shape diffing (real vs touch-without-change; unchanged/untouched columns never written), the immutable `logged_at` + `activity_at`-bump catalog path, the no-op save (zero writes/timestamp/backup), the dual-path exit gate (✕ + system back) with the frozen "Discard changes?" confirm (zero writes on discard; discard wins over an in-flight save via the twice-consulted probe), the failure arm (full-page frozen `errorEntryWriteEdit` + held-input Try again, no auto-retry, 3.9 rollback discipline), layout-event preservation (rotation/keyboard/backgrounding; focused field above the keyboard; Save pinned), and the save-emits-real-save-event contract (emission only — E7 consumes). Readiness decisions recorded: name mapping (changed name → `name_override`; unchanged never written), full-page failure arm per the frozen string-table mapping comment, NO `DraftRuntime` coupling (table-justified), ✕ SR-label variance flagged advisory. Required state-transition table recorded (S1–S12; mandated durability coverage). Sprint transition `backlog → ready-for-dev` recorded (one line; everything else verbatim).
