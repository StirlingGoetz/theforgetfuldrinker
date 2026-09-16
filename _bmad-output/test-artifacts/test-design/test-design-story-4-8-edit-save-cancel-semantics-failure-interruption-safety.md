---
runScope: story-delta
runKey: story-4-8-edit-save-cancel-semantics-failure-interruption-safety
workflowStatus: completed
status: planned-not-executed
sourceHead: 2f556762c28d8cce05387e27f5fabd3429062893
storySpec: _bmad-output/implementation-artifacts/4-8-edit-save-cancel-semantics-failure-interruption-safety.md
storySpecSha256: abc4d88ba1c11ecdaecd3ca5380dc81ca197bd08949835586f8eab4a49ae243d
epicStrategy: _bmad-output/test-artifacts/test-design-epic-4.md
epicStrategySha256: 23fd4181eebaa8d832ba84839c714d03b80d0b0b4ff3d17cd9c0096ecf1fe6b4
specialistTags: [migration-data, accessibility]
acceptanceTestCount: 14
acceptanceInventory: [4.8-C01, 4.8-C02, 4.8-C03, 4.8-C04, 4.8-C05, 4.8-C06, 4.8-C07, 4.8-U01, 4.8-U02, 4.8-U03, 4.8-I01, 4.8-G01, 4.8-B01, 4.8-B02]
---
# Story 4.8 Test Brief — Edit Save/Cancel Semantics, Failure & Interruption Safety

Inputs are the Story 4.8 specification (`Status: ready-for-dev`, `baseline_commit`/frozen pre-scaffold HEAD d3c7c2f, REQUIRED state-transition table S1–S12, save/cancel/failure/interruption semantics over the shipped 4.7 body) and the Epic 4 strategy bound by the hashes above. The epic strategy hash is byte-identical to the one recorded by the Story 4.1–4.7 briefs and `19f1d06` is still the last commit touching it, so no strategy re-pin occurred. This delta elaborates the epic's pre-planned families `4.8-UNIT-001` (epic §142), `4.8-COMP-001` (§143), and the P0 `4.8-INT-001` (§110), plus the device families `4.8-E2E-001`/`4.8-E2E-002` (§144–145), risks E4-R01/E4-R02 (§48–49), E4-R07 (§54), SR-matrix row 4.8 (§175), and regression inputs (§231) — refined, not duplicated, and never weakening them. Every case is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict.

Story 4.8 owns the explicit-save durability layer over the 4.7 form: a pinned single-action full-width Save bar that is NEVER disabled; page-local dirty tracking; the dual-path (✕ + BackHandler) exit gate with the frozen OS-native "Discard changes?" confirm (Keep safe / Discard destructive, zero writes on either exit path); the save pipeline (touched-only projection → per-column stored-shape value-diff → one guarded FIFO transaction UPDATE, or a harmless no-op); the real-save contract (`activity_at` = save-time ISO 8601 UTC, immutable `logged_at`, catalog-top bump through the existing order SQL, exactly one real-save event emitted — consumption is E7's); the full-page failure arm (frozen `errorEntryWriteEdit` + held-input Try again, no auto-retry, 3.9 rollback discipline); and layout-event preservation (rotation/keyboard/backgrounding clear nothing). Name mapping is the readiness-recorded decision (changed name → `name_override`; unchanged name never written). NO `DraftRuntime` coupling (table-justified). The parent page, `packages/ui-native`, the 3.9 seam files, and the schema stay byte-identical.

## Epic-narrowing disclosure (explicit, no silent weakening)

- **4.7 fence:** the entire 4.7 form body (pre-fill, re-key cascade, inverted sparse rule, logged-date read-only, copy parity) stays byte-identical; `edit.render.test.tsx` is re-pinned ONLY with an explicit 4.8 reason where the exit gate/Save bar legitimately lands — the one sanctioned change, never weakened silently.
- **Parent fence:** `apps/mobile/app/entry/[id].tsx` stays UNMODIFIED — its 4.6 focus re-read IS the save-confirmation mechanism (exit → parent re-read → fresh truth); zero diffs, and the cross-mount read half of every exit arm rides that existing re-read.
- **DS fence:** `ActionBar` (single-action variant), `DrillInHeader`, and `QuietError` are consumed UNMODIFIED — zero `packages/ui-native` diffs.
- **E7 fence:** the real-save event is EMISSION only — exactly one per committed real save, never on no-op/failure/discard, fire-and-forget (PRD §559); zero consumption, zero folder access, zero backup logic in this story.
- **Capture fence:** the 3.8 `logDiscard*` cells are never reused or reworded for edit; capture's `logEntryWriteRetryAction` is never reused (the edit arm consumes `errorEntryWriteEditAction`); the 3.9 transaction discipline is reused, never the draft coupling.
- **Catalog/schema fence:** no Catalog page/projection diff (the bump is proven through the existing `activity_at DESC, logged_at DESC, id ASC` order SQL in `4.8-I01`, not new display code); no schema/migration change — the UPDATE targets the shipped `entries` columns only.
- **RQ-4.1 fence:** no performance claim, harness, or receipt work; the `<15 s` budget is NFR-11's own measured device journey (`4.8-B01`), pending/no-claim, never relabeled from component or emulator output.
- **Priority note (epic-verbatim):** the epic itself places `4.8-INT-001` at P0 (§110); `4.8-UNIT-001`/`4.8-COMP-001` are P1 (§142–143) and `4.8-E2E-001/002` are P1 device families (§144–145). No P0 is invented beyond that anchoring; P0/P1/P2 = priority, not execution timing.

## Risks and boundaries

Probability and impact use the Epic 4 scale (1–3); score = P×I; ≥6 is HIGH and must be mitigated green before story close (story-introduced HIGH/MEDIUM remediation rule). R48-1/R48-2 align with epic E4-R02 (epic §49, score 9) and the ordering half of E4-R01 (§48); R48-4 aligns with E4-R07 (§54); R48-6/R48-7 carry the accessibility tag (epic E4-R03); the residual paragraph carries E4-R09's evidence honesty.

| Risk | Category | P×I | Planned mitigation and boundary |
|---|---|---:|---|
| R48-1: Persisted-row corruption — the UPDATE rewrites untouched columns or `logged_at`/`id`, drops a changed column or a held unknown/retired flavor/origin id, or writes a wrong nullable/`flavor_tags` JSON shape | E4-R02 / migration-data / DATA | **2×3=6 HIGH** | U01 touched-only projection + held-id carry; U03 statement-builder matrix (changed columns + `activity_at` ONLY; never `logged_at`/`id`; schema-shaped nulls/JSON); I01 per-column stored-shape selects over real migrated SQLite (changed written, untouched byte-identical, `logged_at` retained). Mitigated green before close. |
| R48-2: Recency/ordering/event fabrication — a touch-without-change bumps `activity_at`, a real change skips the bump or the order SQL, or the event count is 0/>1 per committed real save | E4-R01/R02 / migration-data / DATA | **2×3=6 HIGH** | U02 stored-shape diff authority (diff ≠ dirty predicate); I01 order-bump select through the authoritative three-key order SQL + event-cardinality census (exactly 1 on S7; 0 on S8/S4/S10); no-op negative controls. Mitigated green before close. |
| R48-3: Fabricated `name_override` — a retyped-same or derived name written into `name_override` breaks byte-identity; a facts-join clear silently rewrites the column | E4-R02 / DATA | **2×3=6 HIGH** | U01 name-mapping arms (changed+trimmed → `name_override`, empty→NULL; unchanged/untouched → column never written); I01 stored-shape assertion that facts-join entries keep `name_override` NULL across a no-op save. Mitigated green before close. |
| R48-4: Touched-field loss to layout events — rotation/keyboard/backgrounding clears dirty state or typed values, or bypasses the exit gate | E4-R07 / DATA | 2×3=6 HIGH | C06 lifecycle arms (values/focus/dirty preserved; back after rotation still confirms); S11's persisted-effects column is NONE by construction; B02 device pass pending. Mitigated green before close. |
| R48-5: Resurrected discard / wedged connection — a save commits after Discard, or a failed window leaves an open transaction | E4-R02 / DATA | 1×3=3 | S9's twice-consulted probe (pre-enqueue + job start) and the 3.9 guarded-window discipline are proven in-repo templates; both-window probe arms + per-window failure injection (I01) pin them; a failed rollback never masks the original error; BEGIN failure has nothing to clean. |
| R48-6: Dialog/bar SR semantics drift — bare OK/Cancel, unsafe-default destructive action, disabled-until-dirty Save, multi-traversable bar action, or an invented success utterance | E4-R03 / accessibility / BUS | 2×2=4 | C01 (Save: full-width, never disabled, SR label = visible label, ONE merged element, Save last in order), C03 (verb actions, Keep safe / Discard destructive, exactly one dialog), C04 no-toast/no-announcement census, SR-matrix freeze below; native AT stays pending/no-claim. |
| R48-7: False error / gate bypass — the failure surface paints before the commit decision, double-back stacks dialogs, or system back skips the dirty gate | E4-R06 / TECH | 2×2=4 | C02 single-dialog/dual-path parity arms, C05 gated full-page-only error arm, C07 kept `firstReadLanded` load arms; codes never render (NFR-9 census). |

Residual boundaries: component simulations (RNTL) never establish native scrolling, spoken output, device interruption behavior, or the measured `<15 s` correction — `4.8-B01`/`4.8-B02` (epic `4.8-E2E-001/002`) and native AT traversal stay pending/no-claim until machine receipts on the owned target (`Pixel_9_Pro_XL_015` at `emulator-5554`); missing prerequisites are `PRECONDITION-MISSING`, never green (E4-R09). Representative-ARM cold start and RQ-4.1 remain untouched outside obligations.

## Test levels and seams (epic two-layer design)

- **L1 — plain-Node unit (`scripts/dev/test-unit.sh --filter=mobile`):** the `4.8-UNIT-001` decision/statement logic, RN-free and copy-free: touched-only projection, per-column stored-shape diff, name mapping, and the pure `buildEntryUpdateStatement` (changed columns + `activity_at` only). New pure seams land as scaffold stubs first (3.8 `draft-payload.ts` precedent — replaced, never extended into production).
- **L3 — real migrated SQLite integration (same Node wrapper):** `4.8-I01` extends the shipped real-SQLite harness family (the `4.5-INT-001`/`4.7-INT-001` lineage; target file placement recorded by the DEV step). Database evidence selects stored values, SQL types, and null predicates on the UPDATE path — never component simulation; isolated DB, fixed UTC clock/UUID controls per epic §88.
- **L2 — Jest/RNTL render (`scripts/dev/test-unit.sh --render --filter=mobile`):** the real `/entry/[id]/edit` route over the 4.7 body with the mocked read seam and injectable save-runtime/router/focus doubles (deferred promises for Saving/failure windows). Proves the bar, exit gate, dialog arms, failure page, lifecycle pins, and negative censuses — not SQLite persistence, native scrolling, or spoken output.
- **Static/CI:** `check-externalized-strings.sh` + purity/import-boundary/token-only/network gates + zero-diff censuses over `packages/ui-native`, the parent page, `entry-write.ts`/`writer.ts`, and the schema (`4.8-G01`, epic E4-REG-001 inputs).
- **L4 — instrumented device (pending/no-claim):** epic `4.8-E2E-001`/`4.8-E2E-002` via the owned-target ownership contract (`4.8-B01`/`4.8-B02`). Referenced, not rerun, by this brief; absent prerequisites are `PRECONDITION-MISSING`, never green.
- **PR validation lanes (story Task 7, verbatim):** `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-integration.sh`, `scripts/dev/test-e2e.sh smoke` — positive task/suite/test counters required.

## State-transition table judgment

**Required and present — story S1–S12 (durability story; the story's binding table maps every row to a proving test; all 12 covered below).** Dirty = any form value differs from its loaded display value (the exit-gate predicate); the save's real/no-op authority is the per-column STORED-shape diff — the two can disagree (facts-join name cleared: dirty, zero stored diff, no-op save), and U02 pins that authority split. Load-time arms are 4.7's T1/T2, kept not re-owned (S12 → C07 re-pin).

| S-row | Event/outcome | Proving planned tests |
|---|---|---|
| S1 edit → dirty | page-local only, zero persisted effects | C02 dirty arm |
| S2 dirty + ✕/back | ONE frozen OS-native dialog; ✕ and BackHandler gate the SAME arms; no stacking | C02 (both-path parity + double-back single-dialog) |
| S3 Keep editing | back to form, still dirty, values/focus intact, nothing written | C03 keep arm |
| S4 Discard | exit, zero writes/timestamp change, catalog order undisturbed; discard > save | C03 discard arm + I01 negative control (row/order/`activity_at` unchanged) |
| S5 clean exit | instant exit, no dialog, zero writes | C02 instant-exit arm (+ I01 zero-write census) |
| S6 Save tap | always enabled; held input composed from touched-only projection; gate stays live during Saving | C01 (never-disabled) + C04 save arms + U01 projection |
| S7 real save | one FIFO BEGIN→UPDATE(changed+`activity_at`)→COMMIT; `logged_at` immutable; order bump; ONE event; exit to re-rendered Detail | I01 (stored values/types/nulls, bump, event=1) + C04 exit/no-toast |
| S8 no-op save | zero diff → zero writes, no timestamp, no backup trigger, NO event; still exits | U02 diff matrix + I01 negative controls (event=0) |
| S9 discard wins over in-flight save | not-enqueued cancels pre-enqueue; enqueued skips at job start | I01 both-window probe arms + C04 interlock arm (render side) |
| S10 failure in any window | full-page QuietError ONLY; held input retained; best-effort rollback; no auto-retry; Try again = one user-initiated retry; discard still wins | C05 failure/retry arms + I01 per-window failure injection |
| S11 layout events | same state; values/focus/dirty preserved; field above keyboard; Save pinned; gate never bypassed | C06 lifecycle arms (+ B02 device, pending) |
| S12 missing/unreadable load | 4.7 T2 full-page `errorEntryNotFound` QuietError kept | C07 re-pin (byte-identical) |

**Cross-mount/lifetime judgment (recorded explicitly — APPLIES, unlike 4.7):** 4.8's new write surface runs on the boot-scoped singletons (`StoreRuntime`'s shared connection + `createWriteQueue`, plus the additive real-save event seam), and every terminal state of S4/S5/S7/S8 exits to "the re-rendered Entry Detail" whose parent 4.6 focus re-read reads that SAME shared connection from a different screen mount. A same-runtime cross-mount persistence arm is therefore REQUIRED, not boilerplate: `4.8-I01` must prove, on one shared runtime, (a) after a committed real save, a fresh `readEntryRow` AND the Catalog batch-order read through the same connection show the updated columns, immutable `logged_at`, and the bumped position (the cross-mount read half of S7's confirmation); (b) after no-op save and after Discard, the same cross-mount re-read shows the row byte-identical with order and `activity_at` untouched (negative halves of S4/S8); (c) the FIFO queue is reused across a second save issued from a fresh mount and still serializes, with cumulative event cardinality exactly equal to the number of committed real saves. The render lane contributes the observable exit half (router back → parent re-read invoked) with the mocked seam; the DB authority stays in I01.

## Acceptance criteria to planned tests

Verbatim from the story file (epics §Story 4.8, lines 1045–1054): the two ACs are quoted in the story spec and refined below by clause, continuing the story's own Acceptance-Coverage Map (1a–2d).

Frozen-copy inventory (4 additive keys; everything else consumed; byte-exact wording is binding; exact NEW key names are the DEV step's to finalize):

| Frozen string | Fate | Planned proof |
|---|---|---|
| "Save" (2.3 §11) | NEW additive key `entryEditSaveAction` | C01 byte-exact from the string table + G01 |
| "Discard changes?" | NEW additive key `entryEditDiscardConfirmTitle` | C02 byte-exact + G01 |
| "Discard changes" / "Keep editing" | NEW additive keys `entryEditDiscardConfirmAction` / `entryEditKeepEditingAction` (verbs — never OK/Cancel) | C03 byte-exact + G01 |
| "Couldn't save. Your changes are still here." | EXIST `errorEntryWriteEdit` — CONSUME (NFR-10 frozen) | C05 byte-exact + G01 consumed-never-re-added |
| "Try again" (edit failure action) | EXIST `errorEntryWriteEditAction` — CONSUME (never capture's `logEntryWriteRetryAction`) | C05 + G01 |
| "This entry can't be found." / "Back" | EXIST `errorEntryNotFound`/`errorEntryNotFoundAction` — CONSUME (S12 load arm) | C07 re-pin |
| ✕ SR label / header title | EXIST `backActionLabel` / `entryDetailEditLabel` — CONSUMED UNCHANGED (✕ "Cancel" variance recorded advisory; review-wave question, not a readiness change) | C07 re-pin |
| 3.8 `logDiscard*` cells ("Discard this entry?" / Keep / Discard) | Capture flow ONLY — never reused or reworded for edit | G01 census |
| Success toast/announcement | NONE — negative constraint: the re-rendered Detail is the only confirmation | C04 no-toast/no-utterance census |

| AC clause | Planned tests | Level | Epic family anchor | Coverage intent |
|---|---|---|---|---|
| 1a — touched-only persistence; untouched round-trips byte-identical | U01, U03, I01 | L1+L3 | 4.8-UNIT-001 + 4.8-INT-001 | Projection names changed columns only; the UPDATE writes changed + `activity_at` and never touches untouched columns or `logged_at`/`id`; held unknown/retired ids survive. |
| 1b — real save bumps `activity_at` + catalog top; displayed logged date unchanged | I01 (+ B01 pending) | L3 (+L4) | 4.8-INT-001 | Order-SQL select proves the bump; `logged_at` retention select proves immutability; B01 measures the journey on device (pending/no-claim). |
| 1c — confirmation is the re-rendered Detail, no toast | C04 (+ I01 cross-mount read) | L2+L3 | 4.8-COMP-001 | Exit arms assert router back + parent re-read; no-toast/no-announcement census; DB half is the cross-mount fresh read. |
| 1d — Save full-width, never disabled | C01 | L2 | 4.8-COMP-001 | Single pinned full-width action; enabled in every state (clean/dirty/saving/failure-retry); SR label = visible label; one merged element; Save last. |
| 1e — no-op save: no write/timestamp/backup | U02, I01 | L1+L3 | 4.8-UNIT-001 + 4.8-INT-001 | Zero-diff matrix (untouched, touch-without-change, facts-join clear); negative controls; event cardinality 0. |
| 1f — single-field correction < 15 s (measured, recorded) | B01 | L4-pending | 4.8-E2E-001 | Machine receipt on the owned target; pending/no-claim until it exists; never relabeled from component/emulator output. |
| 2a — ✕/back instant when clean; single quiet confirm when dirty; cancel writes nothing | C02, C03, I01 | L2+L3 | 4.8-COMP-001 (+4.8-INT-001) | Dual-path parity, single dialog, Keep/Discard arms; DB negative controls for both exit paths. |
| 2b — failure: frozen copy + Try again, changes held; codes never render | C05, I01 | L2+L3 | 4.8-COMP-001 + 4.8-INT-001 | Full-page-only QuietError with held input; per-window injection proves rollback cleanliness; NFR-9 code census. |
| 2c — missing on load → ERR_ENTRY_NOT_FOUND arm (FR-22) | C07 | L2 | kept 4.7 arm | Byte-identical re-pin; not re-owned. |
| 2d — rotation/keyboard/dismiss/background preserve dirty; field above keyboard; Save pinned | C06 (+ B02 pending) | L2 (+L4) | 4.8-COMP-001 + 4.8-E2E-002 | Lifecycle arms + native interruption pass pending/no-claim. |

Coverage is 2/2 ACs (10 sub-clauses) + the full frozen-copy table + 12/12 S-rows, with all five epic families anchored (three elaborated, two device families referenced-not-rerun) and zero duplicate IDs invented.

## Planned acceptance inventory

| ID | Priority / level | Falsifiable assertion |
|---|---|---|
| 4.8-C01 | P1 / L2 | Save bar: exactly one pinned full-width `ActionBar` action below the one scroll container, label `entryEditSaveAction` byte-exact; NEVER disabled (no disabled `accessibilityState` in clean/dirty/saving/any state — the 2.3 §11 doubt rule); SR label = visible label; the action is ONE merged accessibility element (host carries the name; children `accessible={false}`); Save is last in reading order after the 4.7 tail; ≥44pt/48dp token sizing; the 4.7 body above the bar stays byte-identical (re-pins carry an explicit 4.8 reason). |
| 4.8-C02 | P1 / L2 | Dirty tracking + dual-path exit gate: editing any field sets page-local dirty (S1); ✕ tap AND `BackHandler` hardware back gate the SAME arms (S2) — dirty shows exactly ONE frozen OS-native confirm (`entryEditDiscardConfirmTitle` byte-exact; no stacking on double-back; dismissing aborts the exit with form state unchanged); clean shows NO dialog and exits instantly (S5); the gate stays live during Saving. |
| 4.8-C03 | P1 / L2 | Dialog choice arms: Keep editing returns to the form STILL dirty with all values/focus intact and nothing cleared or written (S3); Discard exits to the re-rendered Detail with zero writes and no resurrection (S4); actions are the verb cells (`entryEditDiscardConfirmAction` / `entryEditKeepEditingAction`) with Keep safe and Discard destructive — never bare OK/Cancel; OS-native focus behavior (3.8 precedent). |
| 4.8-C04 | P1 / L2 | Save pipeline arms (S6–S8 + render half of S9): Save composes the touched-only projection into the held input; a real save exits to the re-rendered Detail (router back + parent re-read invoked) with NO toast and NO success announcement; a no-op save (untouched; touch-without-change; facts-join name cleared) ALSO exits harmlessly with zero writes; tapping Discard during Saving cancels the not-yet-enqueued save (pre-enqueue probe window) and exits — the save never commits. |
| 4.8-C05 | P1 / L2 | Failure arm + retry (S10): any injected save failure replaces the page with the full-page `QuietError` (`errorEntryWriteEdit` + `errorEntryWriteEditAction` byte-exact) as the ONLY content; held input + dirty values retained; Try again is exactly ONE user-initiated retry of the HELD input (no auto-retry ever fires); discard still wins over a retry; `ERR_ENTRY_WRITE_FAILED` never renders; NFR-9 code census page-wide. |
| 4.8-C06 | P1 / L2 | Lifecycle preservation (S11): simulated rotation, keyboard toggle, keyboard dismiss, and backgrounding clear NOTHING — dirty state, typed values, and focus survive; keyboard dismiss never discards input; the focused field scrolls above the keyboard; the pinned Save bar stays reachable; back after a layout event still confirms when dirty (gate never bypassed). Component simulation only — native proof is B02's pending obligation. |
| 4.8-C07 | P1 / L2 | Kept-arm re-pins + negative censuses: S12 load arms (missing/unreadable → full-page `errorEntryNotFound` QuietError) byte-identical; 4.7 body/labels parity re-pinned with explicit 4.8 reasons only where the gate/bar lands; page-wide censuses: no toast, no success announcement, no spinner, no raw code anywhere; ✕ chrome consumes `backActionLabel` unchanged. |
| 4.8-U01 | P1 / L1 | `4.8-UNIT-001` touched-only projection + name mapping: the projection names MAY-change columns for touched fields only; held unknown/retired flavor/origin ids and verbatim values are carried, never dropped; name arms — changed+trimmed → `name_override` (empty → NULL), unchanged or untouched name → the column is NEVER written (retyped-same never fabricates; facts-join entries keep `name_override` NULL); degenerate input never crashes. |
| 4.8-U02 | P1 / L1 | `4.8-UNIT-001` stored-shape diff matrix: real change (≥1 column differs in stored shape) vs touch-without-change (diff ∅) vs facts-join-name-cleared (dirty, diff ∅ → no-op); the diff — not the dirty predicate — is the save's real/no-op authority; zero-diff projection yields the no-op path with zero columns. |
| 4.8-U03 | P1 / L1 | Pure `buildEntryUpdateStatement`: emits changed columns + `activity_at` ONLY — never `logged_at`, `id`, or untouched columns; `flavor_tags` serialized in the schema JSON shape; nullable slider/notes/price shapes exact (explicit NULL when cleared); `name_override` NULL mapping; deterministic SQL shape per schema. |
| 4.8-I01 | P0 / L3 | `4.8-INT-001` real migrated `node:sqlite` on the shared runtime (see cross-mount judgment): real save = one FIFO transaction BEGIN→UPDATE→COMMIT with per-window failure injection (BEGIN/UPDATE/COMMIT) proving best-effort rollback, a failed rollback never masking the original error, BEGIN-failure cleanliness, and a clean non-transactional connection after every failure; stored-value/SQL-type/null-predicate selects: changed columns written, untouched columns byte-identical, `logged_at` immutable, `activity_at` = save-time ISO 8601 UTC; authoritative order SQL proves the catalog-top bump; no-op/discard/clean-exit negative controls write nothing and move nothing; event cardinality exactly 1 per committed real save, 0 on no-op/failure/discard; both probe windows (pre-enqueue cancel; enqueued job skips at start — never commit-against-discard); the cross-mount arms: fresh `readEntryRow` + Catalog batch read on the same connection show the update/bump after save and byte-identical rows after no-op/discard, and a second save from a fresh mount still serializes FIFO with cumulative event count = committed saves. Never asserts presentation. |
| 4.8-G01 | P1 / CI+static | Frozen-copy table: the 4 additive cells added (voice-ruled, no codes/no "!", no helper text); every consumed cell (`errorEntryWriteEdit*`, `errorEntryNotFound*`, `backActionLabel`, 4.7 `entryEdit*`, 3.8 `logDiscard*`) byte-identical and never re-added; copy gate + purity/import/token/offline/network gates green; zero diffs in `packages/ui-native`, the parent page, `entry-write.ts`/`writer.ts`, and the schema; Epic-3 + 4.1–4.7 suites green with no silently weakened assertion. |
| 4.8-B01 | P1 / L4-pending | Epic `4.8-E2E-001`: a single-field correction completes `< 15 s` measured on the owned device, returns to the fresh Detail, moves the Catalog row, and leaves the displayed logged date unchanged. Pending/no-claim until a machine receipt exists; absent prerequisites are `PRECONDITION-MISSING`, never PASS (NFR-11 evidence honesty). |
| 4.8-B02 | P1 / L4-pending | Epic `4.8-E2E-002`: native rotation, keyboard toggle/dismiss, backgrounding, and system back preserve values/focus/dirty and match the cancel gate on device. Pending/no-claim until machine receipts; never satisfied by component simulation. |

## Screen-reader exposure and announcement matrix (Story 4.8 — epic §175 elaboration)

Elaborates the epic's row-4.8 matrix for THIS story's portion before the first RED. Where no bespoke announcement is specified, none is invented.

| Element / state | Required exposure / accessible naming | State-change behavior | Prohibited semantics |
|---|---|---|---|
| Save bar | Full-width single action, last in order after the 4.7 tail; accessible name = visible "Save"; ONE merged element (host carries the name; children never separately traversable); always reachable and never disabled. | Saving exposes no invented progress utterance; success is the fresh Detail — silence. | Disabled-until-dirty state, icon-only control, duplicated traversable children, fabricated "Saved" announcement/toast. |
| Dirty dialog | OS-native alert titled "Discard changes?" with the two verb actions "Discard changes" (destructive) and "Keep editing" (safe); 3.8 focus precedent; retains 4.7 dialog semantics. | Exactly one dialog; dismissing aborts with nothing changed. | Bare OK/Cancel, stacked dialogs, unsafe default, reworded 3.8 cells. |
| Failure state | Message first: "Couldn't save. Your changes are still here.", then Try again reachable; frozen cells only. | The full-page error is the only content; held edits survive for the retry. | Raw code `ERR_ENTRY_WRITE_FAILED`, blank page, auto-retry chatter, inline duplicate error furniture. |
| Cancel/no-op exits | No utterance; the re-rendered Detail is the confirmation. | Nothing. | Invented farewell/confirmation speech. |

Evidence boundary: RNTL state/dialog/role census now (C01–C07); native save journey, interruption pass, AT traversal, and spoken output are the pending L4 obligations (B01/B02) and are never satisfied by component output.

## Specialist obligations (activate at later review)

- `migration-data` (activated): verify the UPDATE seam against the persisted-row invariants — changed-columns-only writes, `logged_at`/`id` immutability, the `activity_at` bump + authoritative order SQL, schema-exact nullable/`flavor_tags` shapes, rollback cleanliness per window, and event cardinality — owning U01/U03/I01's DB evidence and the no-schema-change census.
- `accessibility` (activated): freeze and review the SR delta above — the never-disabled merged-element Save action with SR-label parity, the OS-native dialog's verb/destructive semantics and single-dialog rule, the no-invented-announcement censuses, and the native pending/no-claim line.
- Not activated, with reasons recorded: `data-integrity` (the persisted-row invariant review is owned by the `migration-data` tag this story per the assignment; the read side is untouched), `shared-api` (components consumed UNMODIFIED — G01's zero-diff census is the guardrail), `infrastructure` (wrapper lanes and `PRECONDITION-MISSING` honesty are unchanged contracts this brief only honors), `security-privacy` / `external-integration` (no network, telemetry, or E7 consumption surface).

## Explicit exclusions

- **Later epics/stories:** E7 backup CONSUMPTION of real saves (emission-only here); the share flow (E6).
- **Boundaries:** any Catalog page/projection diff, any `packages/ui-native` diff, any parent-page diff, any schema/migration change beyond the additive update seam, `DraftRuntime` coupling (table-justified), draft persistence, network/analytics/toasts, performance claims (`RQ-4.1` untouched), any modification to the Epic 4 strategy, its run key, or its progress checkpoint.
- **Regression inputs only:** Catalog and Epic-3 suites appear solely as existing-suite regression inputs (epic §231), never re-planned or re-scoped here.
- **Pending/no-claim obligations:** `4.8-B01`/`4.8-B02` (epic `4.8-E2E-001/002`), native AT traversal, native spoken output, representative-ARM cold start. Component, emulator, and synthetic output never establish them; none is waived.

## ATDD handoff (step 5 red-phase scope)

Create scaffolds before any production change and execute every one at least once (E3-A5: committed-but-never-run is not a freeze receipt; a committed RED scaffold counts as a freeze receipt only after ≥1 wrapper/probe execution). Planned artifacts: `_bmad-output/test-artifacts/atdd-checklist-4-8-edit-save-cancel-semantics-failure-interruption-safety.md` (checklist + executed RED receipt); extension of `apps/mobile/app/entry/[id]/edit.render.test.tsx` (new "Story 4.8 edit save/cancel/failure/interruption semantics" describe hosting C01–C07); extension of the real-SQLite harness lineage (I01; target file placement recorded by the DEV step); NEW `4.8-UNIT-001` plain-Node suite against scaffolded decision/statement stubs (3.8 `draft-payload.ts` precedent — stubs are replaced, never extended, when the real `edit-form-decisions.ts` extension and `entry-update.ts` land).

**Interleave-contract RED inventory** (story Task 1, in its order; behavioral REDs must exist and FAIL before implementation — import/compile/skip/zero-work failures are not accepted; ★ = the epics §1041 interleave contract's REQUIRED quartet: touched-fields-only, no-op-safety, failure, interruption):

| # | Group | Planned ids | Wrapper | Executable-fail expectation |
|---|---|---|---|---|
| R1★ | Touched-fields-only persistence + untouched byte-identity + name mapping | U01, U03, I01 (changed/untouched halves) | `--filter=mobile` (U01/U03 stub seams; I01 DB) | Stub projection/statement emits wrong columns (all-or-nothing, `logged_at` included), so per-column arms fail behaviorally; DB arms fail on the stub write shape. |
| R2★ | No-op safety (diff authority; zero-write/no-timestamp/no-event) | U02, I01 (negative halves) | `--filter=mobile` | Stub diff reports touch-without-change as real, so the no-op matrix and negative controls fail. |
| R3★ | Real-save durability (`activity_at` bump, order, `logged_at` immutable, event=1) | I01 (S7 halves) | `--filter=mobile` | Stub UPDATE omits `activity_at` or rewrites `logged_at`; bump/order/event assertions fail. |
| R4★ | Interruption safety (lifecycle preservation + gate non-bypass) | C06 | `--render --filter=mobile` | No dirty tracking and no bar exist, so preservation/pinned/gate arms fail (nothing to preserve or pin). |
| R5 | Save bar (single, full-width, never disabled, merged element, Save last) | C01 | `--render --filter=mobile` | No bar exists — inventory/order/never-disabled assertions fail. |
| R6 | Dirty exit gate + dialog arms (dual-path parity, Keep/Discard, single dialog, instant clean exit) | C02, C03 | `--render --filter=mobile` | No gate exists — every dirty/dialog/Discard arm fails; the clean-exit "no dialog" half is vacuously green pre-gate. |
| R7 | Save/discard interlock (both probe windows) | C04 (render half), I01 (job-start skip) | `--render --filter=mobile`; `--filter=mobile` | Stub probe never consults → the enqueued stub transaction commits against the discard → resurrection assertion fails. |
| R8 | Failure windows + held-input retry | C05, I01 (injection halves) | `--render --filter=mobile`; `--filter=mobile` | Stub runtime raises with no error surface — the full-page-only/held-input/no-auto-retry arms fail. |
| R9 | S12 kept arms + cross-mount read halves | C07, I01 (cross-mount halves) | `--render --filter=mobile`; `--filter=mobile` | C07 re-pins are protective (4.7 behavior shipped — guards, recorded as such); I01 cross-mount arms fail against the stub seam (no committed update to re-read). |

**Protective guards created in the same pass — may be green at scaffold time, recorded as guards, never faked into REDs:** R6's clean-exit half, R9's C07 kept arms and NFR-9/no-code census halves, G01's consumed-key/gate/zero-diff halves, and B01/B02 pending.

**Timing decisions recorded in the checklist receipt (never manufactured into REDs):** the four NEW string cells do not exist at scaffold time, so C01/C02/C03's byte-exact-from-string-table halves execute in the DEV step alongside Task 2 exactly as 4.5/4.6/4.7 handled additive cells; the pre-implementation RED gate for copy is behavioral absence (R5/R6).

Recommended order: R5 (C01) → R6 (C02/C03) → R1/R2/R3 (U01/U02/U03/I01 core) → R7 (interlock) → R8 (C05 + windows) → R4 (C06) → R9 remaining arms + C07 re-pins → G01 with DEV Tasks 2–4. The first receipt records exact HEAD, wrapper/probe, environment, positive discovered suite/test counts, and each named behavioral RED. Independent oracles: the story spec's S1–S12 table, AC map, frozen-copy inventory, and readiness decisions; the 2.3 edit-entry spec (§1, §11, States, Interactions #1/#21, non-interactions, Handoff contracts, Accessibility); the DS `action-bar`/`drill-in-header`/`quiet-error` specs; the PRD FR-25–FR-28 strings + §559/§799 backup-hook clauses; and the epic SR matrix — never solely production helpers.

## Execution and quality gates

Run L1/L2/L3/static cases in PR validation through exactly the story Task 7 lanes — `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-integration.sh`, `scripts/dev/test-e2e.sh smoke` — requiring positive task/suite/test counters and escalating once with `VERBOSE=1` on the same wrapper when the capped digest lacks the root cause. No browser matrix, device arms, native AT traversal, or representative-ARM work belongs to this story's executable scope; B01/B02 device work waits for named prerequisites and records `PRECONDITION-MISSING` otherwise.

Exit requires: 2/2 ACs (10 sub-clauses) + the full frozen-copy table mapped with planned evidence; every S1–S12 row covered; R48-1, R48-2, R48-3, and R48-4 mitigated green before story close; no known failing in-scope acceptance test may merge; positive wrapper totals; `4.8-B01`/`4.8-B02`, native AT, native spoken output, and representative-ARM evidence named pending/no-claim; no synthetic, skipped, zero-work, or missing-prerequisite result promoted to PASS. Estimated test work: ~8–12 hours total (L2 ~3–4, L3+L1 ~3–4, gates/re-pins ~1–2, receipts ~1), roughly 1–2 days with developer pairing. Final NFR status remains owned by the later NFR assessment.

## Checklist receipt (testarch checklist, story-delta adaptation)

| Item | Verdict | Note |
|---|---|---|
| Story markdown with clear ACs exists | pass | sha-pinned `abc4d88b…`; 2 ACs (10 sub-clauses) + frozen-copy inventory + S1–S12 |
| Epic strategy available and unmodified | pass | sha-pinned `23fd4181…`; byte-identical to the 4.1–4.7 briefs' binding; last touched `19f1d06` |
| Requirements testable and unambiguous | pass | AC clause map 1a–1f/2a–2d; ambiguities resolved by the story's recorded decisions (name mapping, full-page failure arm, no-DraftRuntime) |
| Existing test coverage analyzed | pass | `4.5/4.7-INT-001` real-SQLite harness lineage, 4.7 render suite (C01–C09 + wave-1), 3.8/3.9 dual-path and save-runtime freeze suites, Epic-3 regression lanes |
| Knowledge-base fragments loaded | n/a | story-delta adapter: bounded inputs = epic strategy + story spec only; the epic's frozen risk/level/priority scales are applied |
| NFR criteria planning | n/a | `<15 s` (NFR-11) is a measured device obligation planned as B01 pending/no-claim; no numeric gate invented beyond it; no NFR verdict claimed |
| Genuine risks identified, categorized, P/I scored, scores computed | pass | R48-1..R48-7; DATA/BUS/TECH with migration-data + accessibility tags; P,I ∈ 1–3; score = P×I |
| High-priority risks (≥6) flagged with mitigation, owner, story-gate timeline | pass | R48-1, R48-2, R48-3, R48-4 flagged HIGH; DEV+TEA / 4.8 review; mitigated-green-before-close rule cited |
| Residual risk documented | pass | native AT/spoken output/interruption/`<15 s`/ARM pending/no-claim; `PRECONDITION-MISSING` honesty; E4-R09 boundary |
| ACs → atomic scenarios with levels, priorities, no duplicate coverage | pass | 14 planned tests; L1/L2/L3/static/L4-pending split; P0 only where the epic places it (I01); presentation vs decision vs persistence separated |
| State-transition coverage | pass | 12/12 S-rows mapped to proving tests in the judgment table; cross-mount judgment recorded explicitly (applies, with reasons) |
| Data prerequisites and tooling documented | pass | migrated test DB + stored-shape fixtures + injectable save-runtime/failure seams; project wrapper lanes only |
| Execution order defined | pass | RED order + PR-lane wrapper list (story Task 7) |
| Deliverables complete at the correct location | pass | this file; risk matrix + coverage matrix + S-row map + execution order + effort estimate + exit gates |
| Output validation (unique IDs, valid P/I, correct scores, HIGH marked, realistic counts) | pass | 4.8-{C01..C07,U01..U03,I01,G01,B01,B02}; no duplicate coverage |
| Epic strategy / run key / progress checkpoint untouched | pass | adapter rule honored; hash verified this run; story-scoped `run_key` used |
| No discovery phase, status-file writes, or human checkpoints | n/a | waived by the STORY-DELTA adapter contract |
| Evidence honesty (pending/no-claim kept; no NFR verdicts) | pass | B01/B02 + exclusions; this brief makes no PASS/CONCERNS/FAIL claim |

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`, verified in this run) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the root-DOX `edit.tsx` contract amendment (4.8 save/cancel/failure ownership + no-DraftRuntime + event-seam clauses) is a story-implementation obligation (spec Task 7), not of this planning artifact. The Epic 4 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
