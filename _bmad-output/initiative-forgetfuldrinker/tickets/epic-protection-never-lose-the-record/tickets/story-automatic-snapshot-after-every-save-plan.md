---
ticket: 2
type: feature
status: done
v6_baseline_commit: 7eea171e5257cfb8212bfe99a9d509b664308586
---

# Story 7.2: Automatic Snapshot After Every Save

Original build status: done

<!-- Story key: 7-2-automatic-snapshot-after-every-save · Epic 7 · created by canonical bmad-create-story (worktree agent/7-2-automatic-snapshot-after-every-save-20260921). -->
<!-- Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md L1278–1300 ("### Story 7.2: Automatic Snapshot After Every Save", ends before "### Story 7.3" L1302). Whole-file sha256: fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47 (recorded verbatim; verified at creation HEAD cc1a15308bd28dbf4974266bf280d224c7d7861b). -->
<!-- Dependency: Story 7.1 verified done (PR 670, landed 78d3a46d324bdce3036a5365ad78c9891378f436) — the backup engine is the foundation; 7.2 consumes it, never forks it. -->

## Story

As a user,
I want every save to quietly refresh my backup without ever getting in the way of saving,
so that protection is a byproduct of using the app, not a chore.

## Requirements grounded (epics.md L1284, verbatim)

FR-42 (once configured, backup written automatically after every entry save — create or edit — silently; complete full snapshot, never a delta, written atomically; fire-and-forget — never blocks the save path; fires only on saves that persist changes; writers serialized with at most one queued follow-up that reads current DB state at execution time; snapshot content (founder-ruled 2026-08-05): entries + record-owned meta — the FR-34 milestone-dismissed flag travels with the record; the transient draft is excluded; device-local meta (folder reference, last-backup timestamp, taxonomy versions) never travels) · FR-43 (entry save succeeds regardless of backup health; failed backup never interrupts save, never notifies, retries at next save; post-setup failures silent; staleness of the "Last backup" date is the only failure signal — identical styling, no escalation) · Save orchestration semantics (no-op saves never trigger backup — AD-4; real-save event contract proven in 4.8) · NFR-2 (staleness is the only passive failure signal).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — full-snapshot, fire-and-forget, serialization, and silence tests exist and fail before automation is wired.

## Acceptance Criteria (epics.md L1288–1300, verbatim)

**Given** a configured backup folder from 7.1
**When** a real save (create or edit value-diff) lands
**Then** a complete full snapshot (never a delta) is written atomically after the save, fire-and-forget — the save path never blocks on backup — and no-op saves trigger nothing
**And** writers are serialized with at most one queued follow-up that reads current DB state at execution time (rapid consecutive saves never interleave partial snapshots — concurrency test)
**And** every snapshot contains entries + record-owned meta — the FR-34 milestone-dismissed flag travels with the record, so the one-time suggestion never re-fires after a restore — while the transient draft and device-local meta (folder reference, last-backup timestamp, taxonomy versions) never travel

**Given** a failing backup destination
**When** saves continue
**Then** every save still succeeds locally, no notification or error surfaces, the failure retries at the next save, and the only signal is the "Last backup" date going stale with identical styling (no escalation)

**Out of scope:** change folder (7.3), manual export (7.4), restore (7.5).

## Save-hook wiring plan (consume the emission seams; zero forks)

- **Edit saves (4.8 seam — exists, zero consumers today):** `createEditUpdateRuntime({ onRealSave })` (`apps/mobile/src/data/entry-update.ts` L104–140) emits EXACTLY ONE real-save event per COMMITTED real save, fire-and-forget (`void Promise.resolve().then(...).catch(() => undefined)` — an observer's own fault never rejects the save), never on no-op/failure/cancel. 7.2's consumer wires `onRealSave` at the edit composition root (`apps/mobile/app/entry/[id]/edit.tsx`) — the hook's first consumer, consumed as-is, never re-declared.
- **Capture saves (3.9 seam — NO hook exists today):** `createEntrySaveRuntime` (`apps/mobile/src/data/entry-write.ts` L106–157) has NO real-save emission. 7.2 adds the ADDITIVE mirrored hook `onRealSave` (same contract verbatim: exactly one event per committed real save, fire-and-forget, never no-op/failure/discard/cancel; the `emitRealSaveEvent` precedent) wired at the capture composition root (`apps/mobile/app/log/new.tsx` L394–409, where the save runtime is built). Capture saves are always real (the verdict tap IS the save — INSERT+DELETE commit); discard/cancel arms never commit, so they never emit.
- **The consumer is an enqueue adapter, never a payload carrier:** the hook handler reads backup eligibility from persisted meta AT THE EVENT, then enqueues into THE process-level writer `getSnapshotWriterRuntime()` (`apps/mobile/src/services/backup/writer-runtime.ts`) with the current runtime's ports — NEVER a per-save `createSnapshotWriterQueue`/`createSnapshotWriterCore` (the ST1-5 census pins the consumption shape; the `StoreRuntime`-singleton precedent). The queued `runSnapshotWrite` reads the DB AT RUN TIME via its injected `readEntries` seam (`atomicity.ts` L100–108, L144–149) — no entry payload, no serialized bytes, no folder reference is captured at enqueue.
- **Eligibility gate (FR-42 "once configured"):** a pure decision module (the 5.5/`palate-states` house pattern) consuming ONLY persisted truth read per event — the exact-sentinel `backup_auto_configured` = "1" (a stray value is not-set, never fabricated) and a well-formed folder reference (`isWellFormedFolderReference`, `ports.ts`). Absent/stray/ineligible or a meta READ failure resolves to NO enqueue (silent, honest State A semantics — the read seam's failure arm). The predicate composition is finalized with the TEA scaffolds against `decideBackupSetupState`/`decideSetupOutcome` precedents; eligibility is NEVER module memory.
- **Fire-and-forget both ways:** the save path never awaits the enqueue or the snapshot result; the enqueue promise's rejection is observed and counted silently (the `saveErrorCount` observer discipline) and NEVER surfaces (FR-43).

## Snapshot content rule (FR-42, founder-ruled 2026-08-05)

- **Entries** ride the dedicated `backup-read.ts` read seam ONLY (full stored truth, authoritative order `activity_at DESC → logged_at DESC → id ASC`, house boundary validation) — the byte-frozen `CATALOG_SELECT`, `palate-read.ts`, and the RQ-4.1 machinery are NEVER widened or consumed for this.
- **Record-owned meta ONLY** via `readRecordOwnedSnapshotMeta` (`serializer.ts` L55–66): exactly the `"1"`-sentinel flags in `RECORD_OWNED_SNAPSHOT_META_KEYS` — today `milestone_backup_suggestion_dismissed` (FR-34; the suggestion never re-fires after a restore). Stray/absent values are absence, never invented.
- **Device-local meta NEVER travels:** `DEVICE_LOCAL_SNAPSHOT_EXCLUDED_META_KEYS` (`backup_folder_reference`, `backup_last_timestamp`, `backup_auto_configured`, `taxonomy_versions`, `first_open_done`) are rejected fail-closed so a miswired reader can never leak them.
- **Transient draft excluded:** the snapshot read seam reads `entries` only — no draft table access anywhere in the engine; the in-progress draft row is never serialized.
- **Complete full snapshot, never a delta:** every run serializes the CURRENT DB state (the `serializeSnapshot` locked envelope, fixed key order, deterministic bytes forever).

## FR-43 silence rule

- Entry save succeeds regardless of backup health: the save pipeline (BEGIN→…→COMMIT on the store `writeQueue`) is untouched and never gated on backup state; the hook fires only AFTER a committed save.
- A failed snapshot write (`failed-cleanup`, T-Q5) surfaces NOTHING: no notification, no error UI, no announcement, no toast; `ERR_*` codes never user-visible — NO new error code is added and `ERR_BACKUP_FAILED`'s only surface remains 7.1's setup panel (NFR-9).
- The failed write is never retried inline — the retry IS the next real save's enqueue (7.2 mapping row R3). Post-setup failures are silent by contract.
- Staleness-is-the-notification: `backup_last_timestamp` is refreshed ONLY on a committed snapshot write (T-Q4, universally true under the wave-1 bookkeeping order); 7.6 owns the status-row display — 7.2 owns only the timestamp truth and touches NO UI.

## State-transition table (concurrency=true — REQUIRED before durability/concurrency ATDD or coding)

The serialized snapshot-writer queue is a durability/concurrency mechanism (ARCHITECTURE §5.3; readiness rule). The requirement is SATISFIED BY the 7.1-proven T-Q1…T-Q7 spine (`apps/mobile/src/services/backup/queue.test.ts` + `atomicity.test.ts`) — 7.2 CONSUMES it and never re-derives it. The table below maps 7.2's transitions onto that spine and adds the 7.2-specific rows R1–R4. The queue serializes FILESYSTEM writes; it is NOT the store's FIFO `writeQueue` (DB single-writer seam); meta bookkeeping rides `StoreRuntime.meta` direct PK upserts.

| # | State | Event / trigger | Precondition | Next state | Persisted effects | Ordering / precedence | Proving test (planned) |
|---|-------|-----------------|--------------|------------|-------------------|----------------------|------------------------|
| R1 | `idle` + save committed | real-save event fires (edit `onRealSave` / capture mirrored hook) | eligibility = exact-sentinel `backup_auto_configured` "1" AND well-formed folder reference, read from persisted meta AT the event | enqueue-on-real-save → the spine's T-Q1 (`idle` → run) | none until the run commits | eligibility read per event, never module memory; ineligible/meta-read-failure → silent no-enqueue; no-op/discard/cancel never reach this row | auto-snapshot fires on committed real save; ineligible/stray-sentinel arm enqueues nothing |
| R2 | `running` (spine row 2–4) | second real save while a write runs | one writer running AND no follow-up queued | coalesce-follow-up → the spine's T-Q6 (`busy` → `queued`, at most ONE) | none until it runs | further saves COALESCE into the queued job (dropped — every waiting caller settles with the run's outcome); the queued job reads CURRENT DB state at ITS run time (T-Q7) — never a payload captured at enqueue | rapid consecutive saves never interleave partial snapshots; queued run reflects post-enqueue store state |
| R3 | `failed-cleanup` (spine row 5) | snapshot write fails at any step (folder gone/unavailable, temp write, rename, bookkeeping) | a run was in flight | silent-retry-at-next-save → `idle` | temp cleaned best-effort; snapshot ABSENT on failure (never partial); `backup_last_timestamp` NOT refreshed | ZERO surface (no notification/error/announcement); the failed write is NOT retried inline — the NEXT real save re-enters via R1; staleness of "Last backup" is the only signal (NFR-2, identical styling — 7.6's display) | silence test: save succeeds locally on a failing destination; retry-at-next-save proves the follow-up enqueue |
| R4 | any save outcome | zero-diff edit save (`diffEditSave` empty → the 4.8 "no-op" outcome), discard, or cancelled attempt | n/a | no-enqueue | none | no real-save event exists → no eligibility read → no enqueue (AD-4: no-op saves never trigger backup); capture has no no-op class (verdict tap IS the save) | no-op-save never emits and never enqueues (negative pin) |

- **Cancellation/abort:** none added — the hook is post-commit; leaving a screen does not cancel an in-flight engine run (the 7.1 page rule); a superseded epoch's late enqueue result changes nothing visible (no UI exists on this path).
- **Failure recovery:** per spine row 5 (best-effort temp cleanup; the post-rename crash-window class stays the 7.1-recorded exception); NO auto-retry of the snapshot itself — the retry is the next save (R3), the ONLY sanctioned automation retry.
- **Store columns/rows touched:** `meta` row `backup_last_timestamp` ONLY, on committed writes (engine-owned); `entries` never written by the engine; no schema/migration change.

### Remediation wave 1 — transition-table addendum (2026-09-21, additive; review findings mapped)

The review's remediation wave serialized the wave-1 rows onto the store's FIFO
`writeQueue`. The rows R1–R4 above stand; the ordering/precedence cell of R2 and
R3 gains the serialization property, and the R3 proving-test column gains the
per-arm evidence map (the `missing-rt3-proof-per-arm` fix):

- **R2 (coalesce-follow-up) — ordering amended:** the queued job's run-time read
  is DISPATCHED THROUGH the store's FIFO as a queued read job (`writeQueue.enqueue(() =>
  readEntries())`), so it executes only after every earlier job — any open save
  transaction's BEGIN→INSERT→COMMIT window included — has settled (FIFO dispatch =
  dequeue time = post-commit). T-Q7's read-at-execution-time semantics are
  unchanged (queued, never captured at enqueue). Proving tests: C01-6 (node) and
  I01-6 (real SQLite) — pause a save between INSERT and COMMIT, fire the snapshot
  mid-window, fail the COMMIT (ROLLBACK), assert the committed backup contains NO
  phantom row.
- **R3 (failed-cleanup) — bookkeeping serialization + evidence map:** the engine's
  bookkeeping upserts join the same FIFO dispatch (the conservative sibling fix —
  a timestamp upsert can never join an open transaction, so a rollback can never
  erase it). The upserts stay direct-PK single-statement writes (no transaction
  wrapper — each upsert executes as a standalone single statement at run time,
  never inside any transaction job); the DISPATCH of the read + bookkeeping
  jobs rides the FIFO while each upsert's SQL stays direct single-statement
  execution. The R3
  per-arm evidence map (each T-Q5/A01 spine arm → its named 7.2 proving arm) lives
  as an inline block atop the S01 describe in `auto-snapshot.test.ts` and is
  restated in the validation receipt's wave-1 section; S01-6 (NEW) proves the
  A01-4/A01-6 class through the 7.2 path (bookkeeping-stage fault: final snapshot
  exists, timestamp stale, failure counted silently, save still "saved").
- **Sibling class (recorded, out of story scope):** the 7.1 setup path's run-time
  read keeps its direct dispatch (pre-existing; the review packet records it as
  the sibling instance of the same class). The engine core is untouched — the
  serialization lives in the 7.2 adapter, so the T-Q1…T-Q7 proofs' semantics are
  unchanged (queue 10/10, atomicity 8/8 byte-green after the wave).

## Readiness gates (story-orchestrator assignment; verdicts recorded at creation)

1. **Acceptance coverage — PASS.** Both epics.md AC blocks (L1288–1294 snapshot/serialization/content; L1296–1298 failure silence) plus the out-of-scope line (L1300) are carried verbatim above with the Requirements-grounded (L1284) and Interleave-contract rows. AC mapping: AC1 (full snapshot, atomic, fire-and-forget, no-op-negative) → Node-lane queue/atomicity consumption tests + the R4 negative; AC2 (serialization/concurrency) → the T-Q6/T-Q7 re-pins through 7.2's enqueue path; AC3 (content) → serializer meta-split tests + `backup-read.ts` boundary tests; AC4 (failure silence) → the R3 silence/retry arms.
2. **Dependencies/eligibility — PASS.** `epic-7: in-progress` in sprint-status.yaml (already active — NOT touched by this creation). 7.1 verified done (PR 670, merge 78d3a46d324bdce3036a5365ad78c9891378f436). Engine surface consumed as-is: `getSnapshotWriterRuntime`/`setSnapshotWriterRuntime` (`writer-runtime.ts`, 32 L), `createSnapshotWriterCore` T-Q1…T-Q7 (`queue.ts`, 120 L), `runSnapshotWrite` + `SnapshotWritePorts { readEntries, serialize, filePort, meta, clock, readRecordMeta? }` (`atomicity.ts`, 282 L), `serializeSnapshot`/`readRecordOwnedSnapshotMeta`/key lists (`serializer.ts`, 139 L), `runRoundTripProof`, `verifySnapshotTargetOwnership` (NOT on the post-save path — setup-only), `decideSetupOutcome`, `decideBackupSetupState`, `platform.ts` (the only expo-file-system importer — unchanged), `apps/mobile/src/data/backup-read.ts` (150 L).
3. **Change surface — PASS.** Expected files: `apps/mobile/src/data/entry-write.ts` (additive mirrored `onRealSave` hook + counter — the sibling of the 4.8 precedent), `apps/mobile/src/data/entry-update.ts` (consumer wiring point only — the hook contract itself is NOT altered), composition roots `apps/mobile/app/log/new.tsx` (958 L, size-watch) and `apps/mobile/app/entry/[id]/edit.tsx` (1067 L, size-watch) (hook → enqueue adapter), NEW integration glue under `apps/mobile/src/services/backup/` (enqueue adapter + eligibility decision module, Node-lane testable), NEW/extended tests (`*.test.ts`/`*.atdd.test.ts` in the owning lanes). **NO schema/migration change; NO new UI; NO new dependency; NO new user-facing copy.**
4. **Independent failure modes + evidence cost — PASS.** (a) Backup write fails (folder gone/permission lost/read-only) → silent (R3); save succeeds locally. (b) Snapshot `entries`/meta READ failure at run time → the engine's existing failed arm, silent, no partial file. (c) Engine busy → coalescing (R2), never interleaved, never queued-bound breach. (d) Save-path isolation: a throwing/faulting hook handler must never reject or delay the committed save (the fire-and-forget `.catch` discipline — pinned). (e) Meta READ failure at the eligibility gate → silent no-enqueue, never fabricated eligibility. (f) Zero-diff/zero-consumer drift: no-op saves and untouched seams never enqueue. Evidence cost: unit (Node) + render/integration lanes locally through the truncated wrappers; device matrix only once on the frozen candidate (SAF/bookmark write behavior stays pending/no-claim — 7.1's device-pending boundary carries over unchanged).
5. **Scope-growth check — PASS (no split).** 7.2 is ONE mechanism (save→enqueue): an additive emission hook on the capture seam, the first consumer of the 4.8 hook, one eligibility gate, one enqueue adapter over the PROVEN spine. No second independently-shippable mechanism exists inside it; 7.3/7.4/7.5/7.6 are separately shippable stories. No split evidence found; nothing else created.
6. **State-transition table — REQUIRED (`concurrency=true`).** Recorded above (`## State-transition table`); durability/concurrency ATDD and coding must not start before it is recorded (done here) and its proving tests are scaffolded.
7. **Boundaries 7.2 ↔ 7.1/7.3/7.4/7.5/7.6 — PASS.** 7.2 does NOT own: the engine internals (7.1's, consumed), change folder (7.3), export (7.4), restore (7.5 — the queue contract stays drain-compatible, no drain consumer), the full settings page/status display (7.6 — 7.2 owns the timestamp truth only), and adds NO new error copy or error code. Out-of-scope violations are story-boundary failures, not scope freedom.
8. **Frozen-copy discipline — PASS (no new copy).** Zero additive `en.ts` cells, zero announcements, zero prompts: FR-43 silence + zero-nag. The save hook is the SANCTIONED FR-42 automation, NOT a nag surface — never registered with the zero-nag gate (`check-zero-nag-prompts.sh` registry unchanged). Byte-frozen seams (`CATALOG_SELECT`, `palate-read.ts`, RQ-4.1 machinery) untouched; `content.test.ts` byte-pins hold unless a sanctioned re-pin is reasoned at review.
9. **Interleave contract — PASS (obligation recorded).** TEA ATDD red scaffolds BEFORE DEV covering: full-snapshot-on-real-save, fire-and-forget/save-path isolation, serialization/coalescing, and silence — each executed ≥1 time through the truncated wrappers and observed FAILING before implementation (never carried committed-but-never-executed).
10. **Cheap structure checks — PASS.** Sizes at base HEAD cc1a153: `entry-update.ts` 222, `entry-write.ts` 248, `writer-runtime.ts` 32, `queue.ts` 120, `atomicity.ts` 282, `serializer.ts` 139, `backup-read.ts` 150, `log/new.tsx` 958 (size-watch), `entry/[id]/edit.tsx` 1067 (size-watch), `sprint-status.yaml` 515. Expected growth: entry-write additive hook (~+15–25), composition-root wiring (~+10–20 each), NEW glue module(s) + tests. No standing file-size gate; size-watch only.

## Sequence-defect rule (binding)

If implementation later touches `pnpm-lock.yaml`, the OpenVEX re-baseline MUST happen in the SAME wave as the lock entry, BEFORE tree-keyed devcontainer certification is requested (the 7.1 wave-3 precedent: lock evidence and VEX evidence land together or the sequence is defective).

## Tasks / Subtasks

- [x] Task 1 — TEA ATDD red scaffolds FIRST (AC: 1–4; interleave contract)
  - [x] Red families: full-snapshot-on-real-save, fire-and-forget/save-path isolation, serialization/coalescing (R2), silence/retry-at-next-save (R3), no-op negative (R4); execute each ≥1 time through the truncated wrappers and observe FAILING before implementation. (Executed by the TEA scaffold pass at c099bf31/7eea171e — machine digest `_bmad-output/test-artifacts/atdd-red-story-7-2.md`: node 578/547/31, render 586/2-failed; every RED a recorded reason class.)
- [x] Task 2 — Capture emission seam (AC: 1; wiring plan)
  - [x] Additive `onRealSave` hook + event counter on `createEntrySaveRuntime` (`entry-write.ts`), byte-equivalent semantics to the 4.8 `emitRealSaveEvent` (exactly one per committed real save; never no-op/failure/cancel/discard; fire-and-forget; observer fault never escapes); capture freeze suites stay green or re-pinned with explicit 7.2 reasons. (All 6 E01 capture arms green; the 3.9 freeze suites byte-green: entry-write 13/13, entry-save-sqlite 4/4.)
- [x] Task 3 — Enqueue adapter + eligibility gate (AC: 1, 3)
  - [x] NEW `apps/mobile/src/services/backup/` integration glue: eligibility decision module (pure, Node-lane: exact-sentinel `backup_auto_configured` + well-formed folder reference; meta read failure → ineligible) and the enqueue adapter binding `getSnapshotWriterRuntime()` with the live runtime's ports (`readEntries` = `backup-read.ts` seam, `serialize` = `serializeSnapshot`, `readRecordMeta` = `readRecordOwnedSnapshotMeta`, meta bookkeeping + clock from `StoreRuntime`). (`auto-backup-decisions.ts` + `auto-snapshot.ts`; G01 ×6, S01 ×5, N01 adapter half ×4 green.)
- [x] Task 4 — Composition-root wiring (AC: 1, 2)
  - [x] `log/new.tsx` and `entry/[id]/edit.tsx`: wire the hook → adapter; the save path never awaits backup; enqueue rejections observed+counted silently. (W01-1/W01-2 flipped green; W01-3…W01-6 census arms green.)
- [x] Task 5 — Concurrency + content proofs (AC: 2, 3)
  - [x] T-Q6/T-Q7 re-pins through the 7.2 path (rapid saves, coalescing, run-time read); content pins: FR-34 flag travels, device-local keys rejected, draft excluded, full snapshot never a delta. (C01 ×5 + 7.2-I01 ×5 green over real migrated SQLite; the T-Q spine byte-green: queue 10/10, atomicity 8/8, serializer 5/5, backup-read 4/4.)
- [x] Task 6 — Terminal verification (AC: all)
  - [x] Terminal lint/typecheck/format per chain; Node + render lanes green with positive authoritative totals; freeze suites byte-green or sanctioned re-pins; integration lane green. Device SAF/bookmark behavior, native AT, spoken output, representative-ARM evidence stay pending/no-claim. Story file Status → done is stamped at MERGE close, not here. (Node 578/578 ×2, render 586/586; lint+typecheck green; the three 7.2-relevant gates green directly. Integration/E2E lanes are the validation phase's per the 7.1 dispatch precedent — deferred there with the observed worktree-prerequisite halt recorded in the receipt.)

## Dev Notes

### Verified repo facts (read before writing — do not re-derive)

- `entry-update.ts` L104–140: the 4.8 hook — `onRealSave?: () => void`; `emitRealSaveEvent` fires `void Promise.resolve().then(() => onRealSave?.()).catch(() => undefined)` exactly once per committed real save; the no-op path returns `"no-op"` BEFORE any enqueue and never emits. ZERO consumers today (pinned by 4.8/7.1 records — 7.2 provides the first).
- `entry-write.ts` L106–157: `EntrySaveRuntime` has NO hook today — verified 2026-09-21. `saveEntry` runs BEGIN→INSERT→draft DELETE→COMMIT as one FIFO job; discard probes twice (pre-enqueue + job start). The additive hook rides the same commit path.
- `queue.ts` L43–104: `createSnapshotWriterCore` — T-Q1 idle→run; T-Q6 busy→exactly ONE queued follow-up; a request arriving while one is queued COALESCES into it; every waiting caller settles with the run's outcome; T-Q7 the queued job re-reads at ITS run time.
- `atomicity.ts` L96–108, L144–149: `SnapshotWriteResult = committed{timestamp} | failed{failedStep, cause}`; the run-time read is the FIRST step of `runSnapshotWrite` — the DB is read WHEN THE JOB RUNS, never at enqueue.
- `serializer.ts` L32–47: `RECORD_OWNED_SNAPSHOT_META_KEYS = ["milestone_backup_suggestion_dismissed"]`; `DEVICE_LOCAL_SNAPSHOT_EXCLUDED_META_KEYS = ["backup_folder_reference", "backup_last_timestamp", "backup_auto_configured", "taxonomy_versions", "first_open_done"]`; `readRecordOwnedSnapshotMeta` selects exact-`"1"` sentinels only.
- `writer-runtime.ts`: `getSnapshotWriterRuntime()`/`setSnapshotWriterRuntime()` — THE process-level writer instance (T-Q1's "only one run may exist" is GLOBAL).
- `log/new.tsx` L394–409: the capture composition root builds `createEntrySaveRuntime({ database, writeQueue, draft, uuid })` from `getStoreRuntime()` — the wiring point.
- Meta keys are pinned in the `schema.ts` ownership-split comment (the authority); `META_SEED_ROWS` stays `[]`; bookkeeping rides `StoreRuntime.meta` DIRECT PK upserts (single-statement, never transaction-wrapped), with the auto path's dispatch riding the FIFO `writeQueue` and the setup path + all meta reads staying direct.

### Binding design decisions (readiness, committed at HEAD)

- **Consume, never fork:** no new queue, no new writer factory, no re-derivation of T-Q1…T-Q7; the 7.2 table rows R1–R4 map onto the proven spine and their proving tests extend the consumption path, not the machine.
- **The save path is sacred:** backup eligibility reading, enqueueing, and any failure handling happen strictly OFF the save path (post-commit hook, fire-and-forget); no save ever awaits, blocks on, or fails because of backup work (FR-42/FR-43/AD-4).
- **Timestamp truth is engine-owned:** `backup_last_timestamp` changes only via the engine's committed-write bookkeeping (T-Q4); 7.2 adds no timestamp writer, no status display, no staleness judgment.
- **Zero telemetry, zero nag, zero copy:** no instrumentation beyond silent test-observable counters (the `saveErrorCount`/`realSaveEventCount` house discipline); no prompt surfaces; no `en.ts` cells.
- **Purity:** the eligibility decision module is copy-free/store-free/RN-free (Node-lane testable); the adapter is the only piece touching runtime seams; the engine core stays untouched (no expo import outside `platform.ts`).

### Failure modes watch list

- Blocking the save path (awaiting the enqueue or the snapshot result) — the canonical FR-42 violation.
- Capturing entries/serialized bytes/folder reference at enqueue — the payload-at-enqueue bug the spine forbids (T-Q7).
- Emitting on no-op/failed/cancelled saves (either seam) — breaks AD-4 and FR-42's "fires only on saves that persist changes".
- Fabricating eligibility from module memory, a stale read, or a stray sentinel value (the 5.5 exact-sentinel rule).
- Surfacing backup failure anywhere (toast/error/announcement/new ERR code) — FR-43/NFR-9 violation; the staleness rule is the ONLY signal.
- Re-deriving the queue (a second writer instance/factory) — breaks T-Q1's global uniqueness (ST1-5 census).
- Widening a frozen seam (`CATALOG_SELECT`, `palate-read.ts`, RQ-4.1 machinery, `backup-read.ts`'s shape) or routing bookkeeping through the FIFO `writeQueue`.
- Scope creep: change-folder (7.3), export (7.4), restore (7.5), settings display (7.6), or any UI change inside 7.2.

### Testing requirements

- Node lane: emission-seam semantics on both runtimes (one event per committed real save; the negative arms), eligibility arms (configured/not-configured/stray/meta-read-failure), adapter consumption shape (the runtime singleton, never a fresh factory), R1–R4 mapping rows, content pins (flag travels; device-local rejected; draft excluded), silence arms (failed destination → save succeeds, zero surface, retry at next save).
- Real-store lanes: real migrated SQLite arm for the commit→enqueue→read-back cycle where applicable (the 4.8 I01 precedent).
- Render lane: the composition-root wiring arms that are RN-visible (hook wired; no UI change — the census that backup adds zero rendered surfaces on the save screens).
- Freeze suites stay byte-green or carry explicit sanctioned re-pins; a committed red scaffold counts as a freeze receipt only after ≥1 execution.

### Previous story intelligence (7.1, done)

- The engine shipped with the wave-1 bookkeeping order (reference → flag → timestamp) — the timestamp-last rule makes "timestamp not refreshed on failure" universally true; 7.2 relies on it and never adds a second timestamp writer.
- `createSnapshotWriterQueue(ports)` remains the retained single-ports wrapper over the same machine — 7.2 consumes `getSnapshotWriterRuntime()` (the `createSnapshotWriterCore` instance), matching the T-Q proofs.
- 7.1's records pin: the 4.8 real-save seam has zero consumers (7.2 consumes it); the queue contract stays compatible with 7.5's drain (no drain consumer at 7.2); verifySnapshotTargetOwnership is setup-path-only.
- House patterns: pure decision modules beside their consumers with Node-lane tests; additive hooks with byte-equivalent sibling semantics; re-pins with explicit reasons; size-watch without a standing gate.

### Latest tech information

- Web research: NOT performed — 7.2 introduces NO new dependency and NO new external API surface; all consumed surfaces are local and verified from the installed sources/declarations above (the Context-Resolution Hierarchy, local-first).

### Project Structure Notes

- Modified: `apps/mobile/src/data/entry-write.ts` (additive hook), `apps/mobile/app/log/new.tsx` + `apps/mobile/app/entry/[id]/edit.tsx` (wiring), tests beside each seam.
- New: enqueue adapter + eligibility decision module under `apps/mobile/src/services/backup/` + their Node-lane tests.
- NOT touched: `packages/domain` / `packages/validation` / `packages/ui-native`, the engine core modules (`queue.ts`/`atomicity.ts`/`serializer.ts`/`setup-*.ts`/`platform.ts` — consumed as-is), `backup-read.ts`'s locked shape, `catalog-read.ts`/`palate-read.ts`, RQ-4.1 machinery, `.github/workflows/` (owner-approved Actions pause), other worktrees, sprint `epic-7` status.

### References

- [Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md L1278–1300 (Story 7.2 verbatim; whole-file sha256 fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47)]
- [Source: apps/mobile/src/data/entry-update.ts L104–140 (4.8 real-save emission seam); apps/mobile/src/data/entry-write.ts L106–157 (capture seam, no hook today)]
- [Source: apps/mobile/src/services/backup/writer-runtime.ts; queue.ts L43–104 (T-Q1…T-Q7); atomicity.ts L96–150 (run-time read, ports); serializer.ts L32–66 (meta split)]
- [Source: apps/mobile/src/data/backup-read.ts (snapshot entry read seam); apps/mobile/src/data/milestone-suggestion.ts (sentinel discipline); apps/mobile/src/data/schema.ts L13–22 (key-name authority)]
- [Source: AGENTS.md root — "Backup engine & one-time setup contract" and "Token-Optimized Agent Protocol"]
- [Source: _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-backup-engine-one-time-setup-plan.md (previous-story record: readiness gates, state-transition table, boundaries, failure watch list)]

## Dev Agent Record

### Agent Model Used

hf:zai-org/GLM-5.3-Flash (synthetic/hf:zai-org/GLM-5.3-Flash) — bmad-dev-story leaf, worktree `agent-7-2-automatic-snapshot-after-every-save-20260921`, baseline `7eea171e5257cfb8212bfe99a9d509b664308586`.

### Debug Log References

- Red→green progression: first post-implementation node run `578 total / 573 passed / 5 failed` (failures: C01-2/C01-3-family + I01 family); after the two recorded scaffold-mechanics corrections — `Spec Tests: 578 total, 578 passed, 0 failed` twice consecutively; render `Tests: 586 passed, 586 total` (37 suites).
- Scaffold-mechanics corrections (recorded, never silent; intent preserved, mechanically unsatisfiable as written — the red pass never exercised these arm bodies behaviorally because the missing-export guard fired first):
  1. `auto-snapshot.test.ts` + `auto-snapshot-sqlite.atdd.test.ts` — `readsLog` now records AT THE RUN'S READ INVOCATION (before the gate hold): the planned `[1]` / `[1, 3]` values are only meaningful at invocation; gating before the log made the held run log nothing and the released run log the release-time state, contradicting both planned values.
  2. Same files — `settle()` now waits bounded WALL TIME (250 ms) instead of a fixed setImmediate spin: a hot setImmediate loop grants the event loop no wall time for real-fs threadpool I/O, so the multi-run chains (hung-release + coalesced follow-up) raced the I/O clock and the follow-up's write/rename could land after the budget under load (proven by A/B: 60-spin loop flaked 2–3 of 4 runs on `G01|C01-1`; a 250 ms wall wait was 6/6 stable).
  3. `auto-snapshot-sqlite.atdd.test.ts` I01-3 — the device-local seed loop no longer clobbers `backup_folder_reference` with the leak-probe value `"1"`: that row is the ELIGIBILITY input read at the event, and clobbering it made the arm contradict G01-4's malformed-reference rule (zero enqueue → the snapshot could never exist). The key's device-local EXCLUSION is still asserted by the payload loop (all five keys).
- Integration lane: halted at `scripts/tests/test-bmad-toolchain.sh` in this fresh worktree BEFORE any 7.2-relevant content — the BMAD materialization contract requires `.opencode/commands/*`, which is gitignored installer-owned generated state present in the main checkout but absent from fresh worktrees (`git check-ignore` confirms; cp errors name the missing path). Not a 7.2 regression; recorded as deferred to the validation phase per the 7.1 dispatch precedent ("the integration/E2E lanes are the validation phase's — recorded as deferred there, not skipped here"). The three 7.2-relevant gates ran green directly instead (see receipt).

### Completion Notes List

- Task 2 (capture emission seam): `entry-write.ts` gained the additive mirrored `onRealSave` option + `realSaveEventCount()` + the byte-equivalent `emitRealSaveEvent` (`void Promise.resolve().then(() => onRealSave?.()).catch(() => undefined)`). The save pipeline is byte-identical in behavior: the transaction job now returns `"committed" | "cancelled"` so BOTH cancel windows (pre-enqueue, job-start skip) settle WITHOUT emitting; the emission fires only after `held = null` on the committed path. E01-1/4/5/6/7/8 all green (counter exact, throwing handler never rejects/delays the save, retry-of-held emits once, no-op retry emits nothing).
- Task 3 (glue): `auto-backup-decisions.ts` — pure `decideAutoSnapshotEligibility` (exact-"1" sentinel AND well-formed reference; malformed read record → TypeError; deterministic; never mutates). `auto-snapshot.ts` — `createAutoSnapshotEnqueuer` reads eligibility from persisted meta AT THE EVENT (folder reference first, then the sentinel — a meta READ failure is the silent no-enqueue arm, never an enqueue failure, and keeps G01-5's per-event sentinel re-read count exact), enqueues `{folderReference: null}` (timestamp-only bookkeeping) into THE `getSnapshotWriterRuntime()` with ports bound per enqueue, and counts failed results AND rejected promises silently via `enqueueFailureCount`/`onEnqueueFailure`. `createPersistedReferenceFilePort(meta)` resolves the CURRENT persisted reference per operation and loads `platform.ts` via deferred dynamic import (the node/render lanes never load expo from the glue; the 7.1 single-binding census holds). The adapter source never names the per-save queue factory tokens (G01-6 census).
- Task 4 (composition roots): both `log/new.tsx` and `entry/[id]/edit.tsx` build ONE adapter per mount inside the EXISTING composition effects and pass `onRealSave: autoSnapshot.onRealSave` into the SAME runtime factory call (the render spies record it). Wiring bindings mirror the 7.1 setup path: `meta: runtime.meta`, `readEntries: createBackupSnapshotReader(createStoreQuery()).readEntries`, `readRecordMeta: () => readRecordOwnedSnapshotMeta(runtime.meta)`, `serialize: serializeSnapshot`, `clock: () => new Date().toISOString()`, `filePort: createPersistedReferenceFilePort(runtime.meta)`.
- Eligibility read order (contract-relevant): the folder reference is read BEFORE the configured sentinel, and a null reference short-circuits before the sentinel read. This is what makes G01-5's per-event sentinel re-read count (2 across the two clean events, with the failing event consuming only the reference get) exact, and it is the honest gate order (no folder → nothing to automate).
- Task 5/6: all 43 planned executable cases green (E01 ×8, G01 ×6, C01 ×5, S01 ×5, N01 ×4, I01 ×5, W01 ×6, ST1 ×4); byte-green re-assertions: entry-update-real-save 6/6, entry-write 13/13, entry-save-sqlite 4/4, entry-update-sqlite 16/16, edit-save 12/12, queue 10/10, atomicity 8/8, serializer 5/5, backup-read 4/4, auto-snapshot-static 4/4. Gates: externalized-strings PASS (297 keyed refs), zero-nag PASS (registry 3 entries), network-ban PASS. `pnpm turbo run lint typecheck --filter=mobile` green. Zero `en.ts` cells; zero schema/migration changes; `META_SEED_ROWS` stays `[]`; byte-frozen seams untouched (`CATALOG_SELECT`, `palate-read.ts`, `backup-read.ts` shape, RQ-4.1 machinery); `packages/*` untouched; no workflow registration.
- Out-of-scope boundaries held: no change-folder/export/restore/UI surface; the engine core modules, `settings.tsx`, and `milestone-suggestion.ts` untouched; the FIFO `writeQueue` never saw a meta write (N01-4 pins it); the save hook is not registered with the zero-nag gate.

### Remediation wave 1 (2026-09-21) — Dev Agent Record addendum

- **Obligation 1 (`snapshot-read-interleaves-fifo-transaction`, MEDIUM blocking — root fix):** `auto-snapshot.ts` gained the required `writeQueue: SnapshotFifoQueue` option (a STRUCTURAL type declared in the glue — the 7.1-STAT-001 ST1-2 purity fence holds, zero `/data/` imports) bound by both composition roots to THE `StoreRuntime.writeQueue`; the queued run's read and the engine's bookkeeping upserts dispatch through it as FIFO jobs (the read never runs mid-transaction; the timestamp upsert never joins an open transaction). Proving arms C01-6 (node) + I01-6 (real SQLite) green; save outcomes byte-green. Recorded mechanics correction: the C01/I01 hold moved from the read seam to the file-port write (a held read would now block saves on the shared FIFO; asserted values unchanged).
- **Obligation 2 (`g01-6-wiring-factory-scan-gap`, MEDIUM blocking — test-only):** G01-6's static scan extended to BOTH composition roots with path-named failures + permanent plant-verify (fail-closed); W01-7 (capture) and W01-8 (edit, the sibling) added — seeded-runtime mounts proving root-level enqueuer building rides THE store FIFO and the snapshot-writer singleton identity across remounts.
- **Obligation 3 (`missing-rt3-proof-per-arm`, MEDIUM):** the R3 evidence map (A01-1…A01-7 → named S01 arms) added inline atop the S01 describe; S01 titles name their A01 arm; S01-6 added for the genuinely-unproved A01-4/A01-6 class; the transition-table addendum above records the mapping.
- **Advisories:** `wall-time-settle-residual` recorded (the predicate-settle swap is not trivial under the wave-1 serialization — the wall-time settle stands); `adapter-pre-enqueue-fault-uncounted` + `shared-api-decision-typeerror-uncounted` recorded (unreachable via the typed seams).
- **Wave-1 validation:** node 581/581 (578 + C01-6/S01-6/I01-6), render 588/588 (586 + W01-7/W01-8), byte-green census identical (78/78 across the nine frozen suites), lint+typecheck green, integration halted at the same recorded worktree prerequisite. Details in the receipt's appended wave-1 section.

### File List

- apps/mobile/src/data/entry-write.ts (additive mirrored real-save emission seam — hook option, counter, committed/cancelled job discriminant)
- apps/mobile/src/services/backup/auto-backup-decisions.ts (NEW — pure eligibility decision module)
- apps/mobile/src/services/backup/auto-snapshot.ts (NEW — enqueue adapter + persisted-reference file port)
- apps/mobile/app/log/new.tsx (composition-root wiring: adapter → capture runtime hook)
- apps/mobile/app/entry/[id]/edit.tsx (composition-root wiring: adapter → edit runtime hook, the 4.8 seam's first consumer)
- apps/mobile/src/data/entry-write-real-save.atdd.test.ts (scaffold, unmodified — green)
- apps/mobile/src/data/entry-update-real-save.atdd.test.ts (scaffold, unmodified — green)
- apps/mobile/src/services/backup/auto-snapshot.test.ts (scaffold with the two recorded harness-mechanics corrections)
- apps/mobile/src/data/auto-snapshot-sqlite.atdd.test.ts (scaffold with the recorded harness-mechanics corrections)
- apps/mobile/app/log/real-save-wiring.render.test.tsx (scaffold, unmodified — green)
- apps/mobile/app/entry/[id]/real-save-wiring.render.test.tsx (scaffold, unmodified — green)
- apps/mobile/src/services/backup/auto-snapshot-static.test.ts (scaffold, unmodified — green)
- AGENTS.md (DOX pass: the 7.2 save-hook wiring contract added to the backup-engine section; the two stale zero-consumer clauses refreshed)
- _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-automatic-snapshot-after-every-save-plan.md (this record)
- _bmad-output/test-artifacts/validation-receipt-story-7-2.md (NEW — validation receipt)

### Change Log

- 2026-09-21 — Story 7.2 implemented on the committed ATDD scaffolds: additive mirrored real-save emission seam on the 3.9 capture runtime; NEW eligibility gate + enqueue adapter + persisted-reference file port under `apps/mobile/src/services/backup/`; composition-root wiring in `log/new.tsx` + `entry/[id]/edit.tsx` (the 4.8 hook's first consumer); all 43 planned 7.2 cases green; three recorded scaffold-mechanics corrections (readsLog-at-invocation ×2, wall-time settle ×2, I01-3 eligibility-row seed guard); DOX pass; validation receipt recorded. Integration/E2E lanes deferred to the validation phase per the 7.1 dispatch precedent (worktree BMAD-materialization prerequisite recorded).
- 2026-09-21 — Remediation wave 1: the snapshot's run-time read and the bookkeeping upserts now dispatch through the store's FIFO `writeQueue` (the R2 run-time-truth property — no mid-transaction reads, no rollback-erased timestamps; proving arms C01-6 + I01-6), G01-6's zero-factory scan extended to both composition roots + plant-verified, W01-7/W01-8 singleton-consumption arms added, the R3 per-arm evidence map recorded with S01-6 closing the A01-4/A01-6 gap; node 581/581, render 588/588, byte-green census unchanged, advisories recorded.

### Post-merge close record (2026-09-22 — deterministic merge worker, PR 673)

- **Merge:** PR 673 rebased onto `main` and merged (Ruling 1/3 = accept, recorded by the story orchestrator). Landed `main` SHA `4b4c15c5975858d8a4cb0ce0d576653dfc5a6e6e`; rebase tree-equality proven — landed tree `e9cd9a0d3a28914cf9c9518e1162e4c79f045ef7` byte-identical to the candidate tree `86eea2b`'s tree `e9cd9a0d3a28914cf9c9518e1162e4c79f045ef7`.
- **Post-merge full gate on main (all green, logs `/tmp/merge-7-2-logs/`):** turbo `lint typecheck build --force` 19/19 successful (0 cached); unit wrapper `--force` Spec Tests 702/702 passed, 0 failed; integration wrapper rc=0 with exactly 71 bracketed gate PASS lines == inventory (71) and terminal `INTEGRATION: PASS` (the three additional `PASS scripts/tests/implementation-loop*.test.mjs` lines are that gate's node-test child summaries, 36/36); device smoke rc=0 `PASS [e2e:smoke]` — C1-shell-flow GREEN, all 7 asserted strings held, `COLD_START_TO_INTERACTIVE_MS=4516`, attempted=1 failed=0 on the owned `Pixel_9_Pro_XL_015` AVD resolved dynamically to `emulator-5556` over the contract socket.
- **Metro-root caveat closure (7.1 advisory retired):** the smoke run's Metro server (PID 18191, cwd `/workspace` — the main worktree at the merged HEAD) served MAIN's tree = the MERGED 7.2 code, so this smoke run IS on-device evidence of the merged body; the 7.1 advisory "future story smoke runs must prove which tree Metro serves" is satisfied for the close packet.
- **Bookkeeping:** story `Status: review` → `Status: done`; sprint-status `7-2-automatic-snapshot-after-every-save: ready-for-dev` → `done` with both `last_updated` mirrors advanced (7.1 precedent); worktree/branch cleanup recorded after push.


## Original story contract

As a user,
I want every save to quietly refresh my backup without ever getting in the way of saving,
so that protection is a byproduct of using the app, not a chore.

**Requirements grounded:** FR-42 (once configured, backup written automatically after every entry save — create or edit — silently; complete full snapshot, never a delta, written atomically; fire-and-forget — never blocks the save path; fires only on saves that persist changes; writers serialized with at most one queued follow-up that reads current DB state at execution time; snapshot content (founder-ruled 2026-08-05): entries + record-owned meta — the FR-34 milestone-dismissed flag travels with the record; the transient draft is excluded; device-local meta (folder reference, last-backup timestamp, taxonomy versions) never travels) · FR-43 (entry save succeeds regardless of backup health; failed backup never interrupts save, never notifies, retries at next save; post-setup failures silent; staleness of the "Last backup" date is the only failure signal — identical styling, no escalation) · Save orchestration semantics (no-op saves never trigger backup — AD-4; real-save event contract proven in 4.8) · NFR-2 (staleness is the only passive failure signal).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — full-snapshot, fire-and-forget, serialization, and silence tests exist and fail before automation is wired.

**Acceptance Criteria:**

**Given** a configured backup folder from 7.1
**When** a real save (create or edit value-diff) lands
**Then** a complete full snapshot (never a delta) is written atomically after the save, fire-and-forget — the save path never blocks on backup — and no-op saves trigger nothing
**And** writers are serialized with at most one queued follow-up that reads current DB state at execution time (rapid consecutive saves never interleave partial snapshots — concurrency test)
**And** every snapshot contains entries + record-owned meta — the FR-34 milestone-dismissed flag travels with the record, so the one-time suggestion never re-fires after a restore — while the transient draft and device-local meta (folder reference, last-backup timestamp, taxonomy versions) never travel

**Given** a failing backup destination
**When** saves continue
**Then** every save still succeeds locally, no notification or error surfaces, the failure retries at the next save, and the only signal is the "Last backup" date going stale with identical styling (no escalation)

**Out of scope:** change folder (7.3), manual export (7.4), restore (7.5).
