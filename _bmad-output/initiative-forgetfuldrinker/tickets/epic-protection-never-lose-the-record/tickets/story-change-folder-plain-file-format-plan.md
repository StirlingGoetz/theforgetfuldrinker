---
ticket: 3
type: feature
status: done
baseline_revision: 864b4a55d23bfd00831af3a2afc572d31226d80e
---

# Story 7.3: Change Folder & Plain-File Format

Original build status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->
<!-- Story key: 7-3-change-folder-plain-file-format · Epic 7 · created by canonical bmad-create-story (worktree agent/7-3-change-folder-plain-file-format-20260921). -->
<!-- Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md L1302–1319 ("### Story 7.3: Change Folder & Plain-File Format", ends before "### Story 7.4" L1321) — copied VERBATIM below. Whole-file sha256: fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47 (verified at creation HEAD 864b4a55d23bfd00831af3a2afc572d31226d80e). -->
<!-- Dependency: Story 7.1 verified done (PR 670, landed 78d3a46d324bdce3036a5365ad78c9891378f436; record 7-1-backup-engine-one-time-setup.md, sha256 1357b7cf5d754da2335197753a9977b52fc3cbb4fb82032973ba8abb1b1aeeba) and Story 7.2 verified done (PR 673, landed 4b4c15c5975858d8a4cb0ce0d576653dfc5a6e6e; record 7-2-automatic-snapshot-after-every-save.md, sha256 6244a930eaffde5f8ffed7f6b86de906d16bf8df7ab6bf2abec86cc28b7f8f9c) — the engine + auto-snapshot glue are the foundation; 7.3 consumes them, never forks them. -->

## Story

As a user,
I want to move my backup folder whenever I choose, and to know plainly what the backup file is,
so that my record lives where I decide with no illusions about who can read it.

## Requirements grounded (epics.md L1308, verbatim)

FR-44 (change Backup Folder at any time; control never disabled; backup written to the new folder immediately; old folder's file left untouched) · FR-45 (Backup Snapshot is a plain file requiring no password; the page states plainly: "Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.") · NFR-10 (literal truth of settings copy).

**Interleave contract (BMAD×TEA story sequence; epics.md L1310, verbatim):** TEA ATDD red-phase scaffolds before DEV — re-point, immediate-write, old-file-untouched, and frozen-copy tests exist and fail before implementation.

## Acceptance Criteria (epics.md L1312–1319, verbatim)

**Given** a configured backup folder
**When** the folder is changed
**Then** the control is never disabled, a backup is written to the new folder immediately, and the old folder's file is left untouched (verified, not deleted)
**And** the settings surface states verbatim: "Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it." — and the snapshot file is verifiably a plain file requiring no password

**Out of scope:** export (7.4), restore (7.5).

## Change-folder plan (consume the proven pipeline; zero forks)

The change flow is the 7.1 setup pipeline RE-INVOKED from State B against the newly picked folder — one mechanism, no second pipeline. Consumed seams (all verified at base HEAD; consumed as-is, never re-declared):

- **The process-level writer:** `getSnapshotWriterRuntime()`/`setSnapshotWriterRuntime` (`apps/mobile/src/services/backup/writer-runtime.ts`) — the change enqueue joins THE singleton instance (T-Q1 global; never a per-press `createSnapshotWriterQueue` — the ST1-5/G01-6 zero-factory censuses hold).
- **The write itself:** `runSnapshotWrite` (`atomicity.ts`) — run-time read → serialize → temp write → RENAME → bookkeeping in the wave-1 order (reference → flag → timestamp LAST); `SnapshotWriteResult` `committed{timestamp} | failed{failedStep, cause}`.
- **The proof:** `runRoundTripProof` (`round-trip.ts`) re-runs against the NEW folder BEFORE configuring — write → read → delete, each step individually observed (contract 11: every folder acquisition proves itself; a failed/absent permission re-opens honestly).
- **The ownership guard:** `verifySnapshotTargetOwnership(filePort)` (`ownership.ts`) runs against the NEW folder after the reference binds and BEFORE any proof/snapshot write — a foreign occupant of a fixed target name refuses honestly (frozen reason, zero deletes, zero overwrites); a parseable app-owned envelope remains a sanctioned replace target.
- **The decision seam:** `decideSetupOutcome` (`setup-decisions.ts`) + the page's `toAttempt` mapping consumed UNCHANGED — configured ONLY when permission persisted + proof proven + snapshot committed + ALL bookkeeping committed; canceled picker = the silent no-op arm; every failure = ONE failed arm with the frozen-reason CELL REFERENCE. `decideBackupSetupState` (`setup-state.ts`) stays the persisted-truth State B source on every mount.
- **The platform binding:** `platform.ts` (`createFolderPickerPort`/`createFolderFilePort`) — the ONE production file importing `expo-file-system@57.0.2` (direct dep, `apps/mobile/package.json` L24); the change flow adds no second expo importer.
- **The bookkeeping shape:** the change enqueue request is `{ folderReference: <new reference> }` — the SETUP bookkeeping shape (the new reference lands; `backup_auto_configured` re-written idempotently as exactly `"1"` — never a stray value; the timestamp refreshed ONLY by the committed-write bookkeeping). NOT the 7.2 timestamp-only shape. ALL bookkeeping rides `StoreRuntime.meta` DIRECT PK upserts (never transaction-wrapped; the setup path keeps its direct dispatch).
- **Snapshot content:** rides the dedicated `apps/mobile/src/data/backup-read.ts` seam + `readRecordOwnedSnapshotMeta` — unchanged; the byte-frozen `CATALOG_SELECT`, `palate-read.ts`, and RQ-4.1 machinery stay untouched.
- **Sibling consumer, NOT touched:** 7.2's auto path (`auto-snapshot.ts` `createAutoSnapshotEnqueuer` + `decideAutoSnapshotEligibility` + `createPersistedReferenceFilePort`) keeps its FIFO-serialized dispatch; 7.3 edits nothing there. The setup path's run-time read keeps its direct dispatch — the 7.2 wave-1 record's RECORDED SIBLING CLASS; 7.3 consumes that path as-is and carries the record forward (no story-local FIFO fork; any serialization upgrade is a cross-story engine decision, not a 7.3-local choice).

Page-level arms (the ONLY differences from setup — all inside `settings.tsx`):

- **State B gains the `Change folder` quiet text button** (page-local, UX-DR9 — never promoted to `packages/ui-native`; spec 5.1 `text-sm` weight 500 below the status row, `space-md` gap; platform minimum touch target; visible label = accessible name; `accessibilityRole="button"`). It does NOT exist in State A (the primary `Choose a backup folder` remains State A's only control).
- **Canceled picker → silent no-op, REMAIN State B** (UX-DR8): no error, no message, no announcement, no state change; the current folder stays configured.
- **Failure at any step → the ONE inline panel with the frozen `settingsBackupFailureReason` reason, and State B is HELD** — the old folder reference + timestamp stay configured and displayed; the button stays live for MANUAL retry only; NO auto-retry; `ERR_BACKUP_FAILED` never rendered (NFR-9 — no new code, no new surface). The setup path's State-A fallback commit MUST NOT be reused blindly for change: it commits `{arm:"state-a", failed:true}`, which would clobber a configured State B.
- **Success → State B commits the NEW folder display name + the committed timestamp** through the SAME composed status-row announcement channel (ONE utterance from the existing frozen cells; no new announcement copy; cancel/failure announce nothing).
- **During a run → State E on the invoked Change folder button** (the 7.1 spinner-replaces-label pattern generalized; the button stays VISIBLE and live but a repeat press is the re-entry-guard SILENT NO-OP — never an `accessibilityState` disabled; FR-44 "never disabled" includes backup-failing states). The run start must NOT reset State B to State A (the current `beginSetup` hard-reset is setup-only semantics).
- Leaving the page does NOT cancel an in-flight change run; page display commits ride the epoch/`cancelled` stale-suppression pattern (the 7.1 precedent).

## FR-45 statement cell — already landed at 7.1 (binding interpretation record)

- The AC's verbatim sentence is the SECOND sentence of the existing `settingsBackupBody` cell (`apps/mobile/src/strings/en.ts` L444–445: "Back up automatically after every pour you log. Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.") — em dash U+2014 byte-verified at creation (0x2014), no digit tokens, byte-pinned CPIN-7.1a/b (`strings/content.test.ts` L791–798).
- 7.3 adds NO duplicate cell (NFR-9 — never re-declare or reword); the CPIN pins stay byte-green; NFR-10: the change flow must never remove or alter the statement. Per page-spec 5.1 the body copy is State A content; State B renders the status row + Change folder ONLY (spec L165–175) — a State B-visible restatement would deviate from the frozen page spec and is NOT in scope. The AC's "settings surface" clause is therefore PRESERVED-BY-7.1 and VERIFIED-BY-7.3 (pin continuity + the behavioral plain-file arm below), never re-implemented.

## Plain-file verification (FR-45 behavioral arm; the AC's "verifiably" clause)

- The committed snapshot is verified as a plain file requiring no password: `serializeSnapshot` emits the locked plain-JSON envelope `{format: "forgetfuldrinker-backup", version: 1, exportedAt, entryCount, entries[], meta}` (fixed key order); the Node lane reads the changed folder's written file as RAW bytes and `JSON.parse`s them with NO key/decryption step; the parsed envelope matches the locked shape and `isAppOwnedSnapshotText` (`serializer.ts`) accepts it. Host-temp-folder evidence only — never a device/encryption claim.

## Old-folder-untouched semantics (FR-44 consequence; E7-R05 security-privacy)

- The change flow never constructs a file port for the OLD folder — zero deletes, zero writes, zero reads against it. Host-proven: two isolated temp folders (old + new); after a successful change the old folder's snapshot bytes are BYTE-IDENTICAL and no delete was issued on the old port ("verified, not deleted" — the user's data, the user's call).
- On a FAILED change the old configuration survives every pre-bookkeeping failure (the engine's failed-cleanup leaves bookkeeping uncommitted; temp cleaned best-effort; snapshot ABSENT in the new folder, never partial; `backup_last_timestamp` NOT refreshed).
- Residual window (recorded, conservative-safe — mirrors the 7.1 wave-1 tradeoff): a bookkeeping failure AFTER the reference write leaves [new reference (+idempotent flag), old timestamp]. The persisted statement never overstates freshness (staleness-safe direction); the committed snapshot in the new folder is complete (the sanctioned post-rename class, A01-4/A01-5/A01-6); the page commits the honest failed arm with the HELD pre-run display and manual retry re-runs the whole flow. No fabricated State B anywhere.

## State-transition table (concurrency=true — REQUIRED before durability/concurrency ATDD or coding)

The change trigger CONSUMES the 7.1-proven T-Q1…T-Q7 spine (`queue.test.ts`/`atomicity.test.ts`) and 7.2's R-row mappings — never re-derives them. The queue serializes FILESYSTEM writes; it is NOT the store's FIFO `writeQueue`; meta bookkeeping rides `StoreRuntime.meta` direct PK upserts.

| # | State | Event / trigger | Precondition | Next state | Persisted effects | Ordering / precedence | Proving test (planned) |
|---|-------|-----------------|--------------|------------|-------------------|----------------------|------------------------|
| C1 | State B + change tap | `Change folder` pressed → picker granted + well-formed NEW reference | no run in flight (re-entry guard open) | ownership verify → round-trip proof → enqueue `{folderReference: new}` → the spine's T-Q1 (`idle` → run) or T-Q6 coalesce (busy) | none until the run commits | the SAME pipeline order as setup; a failed proof/ownership refuses BEFORE any enqueue; the OLD reference stays persisted throughout | change-flow node arms: proof re-runs against the new folder before any configure |
| C2 | run in flight | repeat `Change folder` press / second flow | a change (or setup) run is in flight | silent no-op | none | the re-entry guard starts no second pipeline; THE process-level runtime coalesces any second enqueue (the 7.1 page rule); the busy button stays visible + live, NEVER disabled | render + node arms: one enqueue across rapid presses |
| C3 | `committed` | snapshot committed in the NEW folder | proof proven + temp+rename succeeded | State B commit | `backup_folder_reference` ← NEW reference; `backup_auto_configured` re-written exactly `"1"`; `backup_last_timestamp` ← the committed write (LAST in the wave-1 order) | timestamp refreshed ONLY by committed bookkeeping; ONE composed announcement (existing cells); old folder untouched | node/I01 arms: new folder holds the plain-JSON snapshot; old folder bytes byte-identical; meta rows exact |
| C4 | `failed-cleanup` (spine row 5) | failure at any step (picker-refused shape, foreign occupant, proof step, temp/rename, bookkeeping) | a run was in flight | honest failed arm → `idle` | pre-bookkeeping failures: NOTHING persisted (old reference + timestamp intact); post-rename bookkeeping failure: per the wave-1 order the persisted prefix stays (the recorded conservative-safe residual window) | the ONE inline panel (frozen reason cell); State B HELD (old config displayed); button live, manual retry only; canceled picker = silent remain BEFORE any enqueue | failure arms ×4 (proof/ownership/write/bookkeeping) + cancel-silent arm; old-folder byte-identity asserted in every arm |

- **Cancellation/abort:** none added — picker dismissal happens BEFORE any enqueue; leaving the page does not cancel an in-flight engine run; a superseded epoch's late commit changes nothing visible.
- **Store columns/rows touched:** `meta` rows ONLY (`backup_folder_reference`, `backup_last_timestamp`, `backup_auto_configured`); the `entries` table is never written; no schema/migration change; `META_SEED_ROWS` stays `[]`.

## Readiness gates (story-orchestrator assignment; verdicts recorded at creation)

1. **Acceptance coverage — PASS.** The epics.md AC block (L1314–1317) is carried verbatim above with the Requirements-grounded (L1308) and Interleave-contract (L1310) rows verbatim, plus the out-of-scope line (L1319). AC mapping: **AC1** (Then L1316 — never-disabled control + immediate write to the new folder + old folder untouched) → the change-flow Node-lane arms (C1/C3/C4) + the old-folder byte-identity proof + the never-disabled render census; **AC2** (And L1317 — the verbatim statement + verifiably plain file) → the CPIN continuity pin (the statement cell already landed at 7.1; see the interpretation record) + the raw-byte plain-JSON verification arm.
2. **Dependencies/eligibility — PASS.** `epic-7: in-progress` in sprint-status.yaml (L331; already active — NOT touched by this creation). 7.1 verified done (PR 670, 78d3a46d…) and 7.2 verified done (PR 673, 4b4c15c5…) with their done-record sha256s pinned in the header comment. Engine surface verified at base: `writer-runtime.ts` (32 L), `queue.ts` (120 L, T-Q1…T-Q7), `atomicity.ts` (282 L), `round-trip.ts`, `ownership.ts`, `setup-decisions.ts`, `setup-state.ts`, `serializer.ts` (139 L), `platform.ts` (the single expo-file-system binding), `ports.ts` (`isWellFormedFolderReference`), `auto-snapshot.ts`/`auto-backup-decisions.ts` (7.2's, untouched), `apps/mobile/src/data/backup-read.ts` (150 L).
3. **Change surface — PASS.** Expected files: `apps/mobile/app/settings.tsx` (433 L, size-watch — State B control + change-flow arms), `apps/mobile/src/strings/en.ts` (454 L — exactly ONE additive cell), `apps/mobile/src/strings/content.test.ts` (886 L — CPIN extension), NEW/extended Node + render tests beside the seams. **NO engine-core edits (all `services/backup/*` modules consumed as-is); NO new dependency; NO new ERR code; NO schema/migration change; NO new announcement copy.**
4. **Independent failure modes + evidence cost — PASS (arms enumerated).** (a) New-folder picker canceled → silent remain (UX-DR8). (b) New folder refused (foreign occupant / malformed reference / proof failure) → the ONE panel, old config intact, zero deletes/overwrites. (c) Snapshot write failure → failed-cleanup, old config intact, timestamp not refreshed. (d) Mid-bookkeeping failure → the recorded conservative-safe residual (never an overstated timestamp, never a fabricated State B). (e) Meta read failure at mount → honest State A (7.1 semantics, unchanged). (f) The old folder is unreachable by construction (no port) — byte-identity asserted. (g) Repeat press during a run → silent no-op, one enqueue. Evidence cost: Node + render lanes through the truncated wrappers + one real-SQLite integration arm; device SAF/relaunch/native AT/spoken output/representative-ARM stay pending/no-claim (the 7.1 boundary carries over — no device lane is authorized by the epic strategy).
5. **Scope-growth check — PASS (no split).** 7.3 is ONE mechanism: the change-folder re-point over the proven pipeline + the plain-file verification of the already-locked format. No second independently-shippable mechanism exists inside it; export (7.4), restore (7.5), and the full settings page (7.6) are separately shippable stories.
6. **State-transition table — REQUIRED (`concurrency=true`).** Recorded above (`## State-transition table`); durability/concurrency ATDD and coding must not start before it is recorded (done here) and its proving tests are scaffolded.
7. **Boundaries 7.3 ↔ 7.1/7.2/7.4/7.5/7.6 — PASS.** 7.3 does NOT own: the engine internals (7.1's, consumed), the auto-snapshot path (7.2's, untouched), export (7.4), restore (7.5), and **the 7.6 full-page assembly with its FR-49 negative-inventory test — sections 1 (header copy beyond the pinned chrome), 3 (Export/Restore), and 4 (About) NEVER render at 7.3; the page still renders ONLY section 2**. Out-of-scope violations are story-boundary failures, not scope freedom.
8. **Frozen-copy discipline — PASS.** Exactly ONE additive visible cell: the `Change folder` label (TEXT frozen from page-spec 5.1 copy table OBJ-5.1-06, `5.1-settings-data.md` L252; suggested key `settingsBackupChangeFolderLabel` — the implementer finalizes the key, never the TEXT), additive DISTINCT key (NFR-9), byte-pinned in `strings/content.test.ts`, no digit tokens. The FR-45 sentence stays pinned via the EXISTING `settingsBackupBody` CPIN (no duplicate cell); the failure arm consumes the existing `settingsBackupFailureReason` (never re-added); no new announcement copy (the composed utterance reuses the status-row cells).
9. **Interleave contract — PASS (obligation recorded).** TEA ATDD red scaffolds BEFORE DEV covering: re-point, immediate-write, old-file-untouched, and frozen-copy; each executed ≥1 time through the truncated wrappers and observed FAILING before implementation — never carried committed-but-never-executed (standing record convention).
10. **Cheap structure checks — PASS.** Sizes at base HEAD 864b4a55: `settings.tsx` 433, `en.ts` 454, `content.test.ts` 886, `atomicity.ts` 282, `queue.ts` 120, `serializer.ts` 139, `backup-read.ts` 150, `settings.render.test.tsx` ~700 (7.1 suites). Expected growth: `settings.tsx` +~120–200 (size-watch, no standing gate); en.ts +1 line; content.test.ts +pin block; NEW change-flow Node tests + render arms. No workflow registration (owner-approved Actions pause); no RQ-4.1 surface touches; no test wrappers run in THIS creation task (no behavioral surface exists yet; no receipt).

## Sequence-defect rule (binding)

No `pnpm-lock.yaml` change is expected (expo-file-system@57.0.2 is already a direct dep). If implementation later touches the lockfile, the OpenVEX re-baseline MUST happen in the SAME wave as the lock entry, BEFORE tree-keyed devcontainer certification is requested (the 7.1 wave-3 precedent).

## Tasks / Subtasks

- [ ] Task 1 — TEA ATDD red scaffolds FIRST (AC: 1, 2; interleave contract)
  - [ ] Red families: re-point, immediate-write, old-file-untouched, frozen-copy — execute each ≥1 time through the truncated wrappers and observe FAILING before implementation (a committed-but-never-executed scaffold is never carried as a freeze receipt).
- [ ] Task 2 — Change-folder flow in `settings.tsx` (AC: 1)
  - [ ] State B gains the page-local quiet `Change folder` text button (spec styling, platform minimum touch target, visible label = accessible name; State A unchanged).
  - [ ] The pipeline reuse: picker → well-formedness → `verifySnapshotTargetOwnership(newPort)` → `runRoundTripProof(newPort)` → enqueue `{folderReference: new}` into THE `getSnapshotWriterRuntime()` → `decideSetupOutcome` via the existing `toAttempt` — with change-aware commit arms (canceled = silent remain; failure = the ONE panel + State B HELD; success = new display + timestamp + the ONE composed announcement) and the re-entry guard + epoch suppression (run start never resets State B to State A).
- [ ] Task 3 — Frozen copy (AC: 2)
  - [ ] The ONE additive `en.ts` cell (TEXT = `Change folder`, page-spec OBJ-5.1-06) byte-pinned in `strings/content.test.ts`; the `settingsBackupBody` CPIN asserted byte-green (the FR-45 sentence's preservation pin); no other copy change.
- [ ] Task 4 — Old-folder-untouched + plain-file proofs (AC: 1, 2)
  - [ ] Node-lane temp-folder arms: old snapshot bytes byte-identical after a successful change and in every failure arm; zero delete/write against the old port; the new folder's committed file read as RAW bytes and `JSON.parse`d with no key, envelope shape + `isAppOwnedSnapshotText` verified.
  - [ ] Real-SQLite integration arm: the change re-points `backup_folder_reference`, refreshes `backup_last_timestamp` on commit only, keeps `backup_auto_configured` exactly `"1"`, and leaves `entries` untouched.
- [ ] Task 5 — Terminal verification + lifecycle (AC: all)
  - [ ] Terminal lint/typecheck/format per chain; Node + render lanes green with positive authoritative totals; freeze suites byte-green or re-pinned with explicit 7.3 reasons (the C01-7 section-boundary negatives and the button-role census gain the Change folder control; C02-4's dead-folder deferral is consumed); gates: externalized-strings, zero-nag (registry unchanged — the change control is user-initiated), network-ban.
  - [ ] No device lane claimed: SAF/bookmark change-folder behavior, native AT, spoken output, representative-ARM stay pending/no-claim. Story file Status → done is stamped at MERGE close; sprint-status transitions after ready-for-dev are the orchestrator's.

## Dev Notes

### Verified repo facts (read before writing — do not re-derive)

- `apps/mobile/app/settings.tsx` (433 L): the 7.1 body — `BackupSectionState = {arm:"state-a"; failed} | {arm:"state-b"; timestamp; displayName}` (L62–64); mount effect re-reads persisted truth via `decideBackupSetupState` (L108–138); `runSetup` pipeline L188–283 (picker → `isWellFormedFolderReference` → `verifySnapshotTargetOwnership` → `runRoundTripProof` → `getSnapshotWriterRuntime().enqueue(ports, {folderReference})` → `decideSetupOutcome(toAttempt(...))`); `applyDecision` L164–186 — its fallback commits `{arm:"state-a", failed:true}` (setup-only semantics; the change path must NOT clobber State B); `beginSetup` L285–297 (re-entry guard + epoch bump + the State-A hard reset); State B render L323–336 (status row only — NO change control yet); busy Pressable pattern L353–365; the 7.1 header comment explicitly reserves "Change folder (OBJ-5.1-06) is 7.3's and does NOT render here" (L42–43).
- Engine seams: `queue.ts` L43–104 (T-Q1…T-Q7); `atomicity.ts` (`runSnapshotWrite`, `SnapshotWritePorts`, the bookkeeping order reference → flag → timestamp LAST, `BACKUP_META_KEY_FOLDER_REFERENCE`/`BACKUP_META_KEY_LAST_TIMESTAMP`); `setup-decisions.ts` `decideSetupOutcome` (canceled silent / configured all-or-nothing / failed with the frozen-reason CELL REFERENCE); `setup-state.ts` `decideBackupSetupState` (State B requires reference + strict ISO timestamp); `round-trip.ts` `runRoundTripProof`; `ownership.ts` `verifySnapshotTargetOwnership` (name-class rule: probe/temp names carry no marker → any occupant is foreign; app-owned envelope = sanctioned replace); `serializer.ts` `serializeSnapshot`/`readRecordOwnedSnapshotMeta`/`isAppOwnedSnapshotText`; `writer-runtime.ts` singleton; `platform.ts` `createFolderPickerPort`/`createFolderFilePort` (the ONE expo-file-system@57.0.2 importer; Android SAF persisted permission + modern File/Directory over `content://`; iOS picker with the recorded caveats).
- Copy: `en.ts` L442–450 the eight 7.1 cells (`settingsBackupBody` L444–445 carries the FR-45 sentence with U+2014 EM DASH — byte-verified 0x2014 at creation HEAD; no digit tokens); `content.test.ts` CPIN-7.1a/b L791–798 + L853+; the en.ts ownership-split header L19 maps `ERR_BACKUP_FAILED → settingsBackupFailureReason`.
- Render suite: `apps/mobile/app/settings.render.test.tsx` — 7.1-COMP-001 C01-1…C01-9 + 7.1-COMP-002 C02-1…C02-4 (the freeze suites 7.3 extends; C02-4 explicitly defers dead-folder re-open semantics to 7.3/7.2).
- `apps/mobile/package.json` L24: `"expo-file-system": "57.0.2"` (direct dep — no lockfile change needed).
- sprint-status.yaml: L331 `epic-7: in-progress` (unchanged); L334 `7-3-change-folder-plain-file-format: backlog` — THIS creation's only sprint edit (→ `ready-for-dev`). `last_updated` (L2 comment + L44 field) is preserved VERBATIM per this task's contract (the 7.1 create-task precedent; the merge worker advances it).

### Binding design decisions (readiness, committed at HEAD)

- **Consume, never fork:** one pipeline (7.1's), one writer singleton, one decision seam, one failure panel, one announcement channel. No change-specific engine module unless the change semantics demand it — prefer page-level arms over new abstractions.
- **The control is never disabled (FR-44):** default/pressed in every State B — including when backups are failing; the run spinner is State E, not a disabled state; repeat press = the silent no-op.
- **The old folder is invisible to the flow:** no port, no delete, no overwrite — "user's data, user's call" is structural, not a cleanup courtesy.
- **Failed/canceled change never de-configures:** the persisted reference/timestamp survive every pre-bookkeeping failure; the page holds State B; retry is manual only.
- **Zero telemetry, zero nag:** the change control is a user-initiated action — never registered with the zero-nag gate; no instrumentation beyond silent test-observable counters.
- **Purity:** any change-specific pure helper is copy-free/store-free/RN-free (Node-lane testable); `decideSetupOutcome` is consumed unchanged.

### Failure modes watch list

- Clobbering State B on a failed/canceled change (reusing setup's State-A fallback verbatim) — the canonical FR-44 violation.
- Deleting, overwriting, or even reading the old folder's file — E7-R05; "verified, not deleted" means byte-identity.
- A second writer path / per-press queue factory — breaks T-Q1 global uniqueness (ST1-5/G01-6 censuses).
- Disabling the control or gating it on backup health — FR-44.
- A second timestamp writer, a stray configured-flag value, or bookkeeping outside the wave-1 order.
- A duplicate FR-45 cell, a reworded body, or any 7.6 section rendering early — NFR-9/NFR-10/boundary violations.
- Touching the 7.2 auto path or engine core; widening any frozen seam (`CATALOG_SELECT`, `palate-read.ts`, `backup-read.ts` shape, RQ-4.1 machinery).
- Scope creep: export (7.4), restore (7.5), page assembly (7.6).

### Testing requirements

- Node lane (`scripts/dev/test-unit.sh --filter=mobile`): the change pipeline over temp folders (re-point, immediate write through THE singleton, old-folder byte-identity, plain-file raw-byte parse, the four failure arms + cancel-silent, bookkeeping order + idempotent flag).
- Real-store lane: the I01 arm over real migrated SQLite (reference re-point, timestamp-on-commit-only, entries untouched).
- Render lane (`scripts/dev/test-unit.sh --render --filter=mobile`): the State B control matrix (control present ONLY in State B; never disabled; spinner State E; cancel silent; failure panel + held State B; success commit + ONE announcement) + the re-pinned section-boundary/census negatives.
- Freeze suites byte-green or explicit sanctioned re-pins; `scripts/dev/test-e2e.sh smoke` after the app-surface change (regression sanity only — no Epic 7 acceptance rests on it).

### Previous story intelligence (7.1 + 7.2, done)

- 7.1: the wave-1 bookkeeping order makes "timestamp not refreshed on failure" universally true; the ownership guard refuses BEFORE any proof/snapshot write; the re-entry guard + epoch suppression mechanics are proven (C01-8/C01-9) — 7.3 generalizes the guard to the change control; `createSnapshotWriterQueue(ports)` stays the retained single-ports wrapper (7.3 consumes the singleton like 7.1/7.2 do).
- 7.2: the FIFO serialization lives in the AUTO adapter only; the setup path's direct dispatch is the RECORDED sibling class (7.3 carries the record; no story-local fork); the zero-factory censuses cover adapters AND composition roots; `META_SEED_ROWS` stays `[]`.
- House patterns: pure decision modules beside consumers with Node-lane tests; additive cells/hooks with byte-equivalent semantics; re-pins with explicit reasons; size-watch without a standing gate; scaffold-mechanics corrections are recorded, never silent.

### Latest tech information

Web research: NOT performed — 7.3 introduces NO new dependency and NO new external API surface; all consumed surfaces are local and verified from the installed sources/declarations above (the Context-Resolution Hierarchy, local-first).

### Project Structure Notes

- Modified: `apps/mobile/app/settings.tsx` (State B control + change-flow arms), `apps/mobile/src/strings/en.ts` (+1 additive cell), `apps/mobile/src/strings/content.test.ts` (CPIN extension), tests beside each seam.
- NOT touched: the engine core modules (`queue.ts`/`atomicity.ts`/`round-trip.ts`/`ownership.ts`/`serializer.ts`/`setup-decisions.ts`/`setup-state.ts`/`ports.ts`/`platform.ts`/`writer-runtime.ts` — consumed as-is), `backup-read.ts`'s locked shape, `auto-snapshot.ts`/`auto-backup-decisions.ts` (7.2's), `catalog-read.ts`/`palate-read.ts`, RQ-4.1 machinery, `packages/*`, `.github/workflows/` (owner-approved Actions pause), other worktrees, the sprint `epic-7` line, `last_updated`.

### References

- [Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md L1302–1319 (Story 7.3 verbatim; whole-file sha256 fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47)]
- [Source: _bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md L572–577 (FR-44) · L579–585 (FR-45 + the locked founder rationale)]
- [Source: _bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md §5 L109 (item 2, setup proves itself) · L112 (item 5, changing folder) · L116–117 (Snapshot format: plain JSON, no password — FR-45)]
- [Source: AGENTS.md root — "Backup engine & one-time setup contract" (7.1/7.2 bullets: the engine seams, settings State A→B body, auto-snapshot adapter, backup-read seam, meta-key authority) and "Token-Optimized Agent Protocol"]
- [Source: _bmad-output/test-artifacts/test-design-epic-7.md — cross-story contracts 3/8/11, risks E7-R02/R05/R10, 7.3-UNIT-001 (P0), 7.3 tag map, test-levels row "7.3 change folder", E7-JOURNEY-001]
- [Source: design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md — State A/B L165–175, OBJ-5.1-04/06 L208, component states L202, copy table L249–264 (OBJ-5.1-06 `Change folder`), State E L198]
- [Source: _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-backup-engine-one-time-setup-plan.md and 7-2-automatic-snapshot-after-every-save.md (previous-story records: readiness gates, state-transition tables, boundaries, failure watch lists, wave-1 records)]

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

### Change Log

- 2026-09-22 — Story context created by canonical bmad-create-story (ultimate context engine analysis completed — comprehensive developer guide created); sprint-status `7-3-change-folder-plain-file-format: backlog → ready-for-dev` (single-line edit; `last_updated` preserved verbatim per the task contract).


## Original story contract

As a user,
I want to move my backup folder whenever I choose, and to know plainly what the backup file is,
so that my record lives where I decide with no illusions about who can read it.

**Requirements grounded:** FR-44 (change Backup Folder at any time; control never disabled; backup written to the new folder immediately; old folder's file left untouched) · FR-45 (Backup Snapshot is a plain file requiring no password; the page states plainly: "Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.") · NFR-10 (literal truth of settings copy).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — re-point, immediate-write, old-file-untouched, and frozen-copy tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** a configured backup folder
**When** the folder is changed
**Then** the control is never disabled, a backup is written to the new folder immediately, and the old folder's file is left untouched (verified, not deleted)
**And** the settings surface states verbatim: "Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it." — and the snapshot file is verifiably a plain file requiring no password

**Out of scope:** export (7.4), restore (7.5).
