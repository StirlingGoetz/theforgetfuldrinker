---
epic: 7
runKey: epic-7
scope: shared-epic-strategy
status: design-complete
updated: '2026-09-20'
sourceHead: af01978508d4c36094e4063209c6b7c1af601e19
baselineCommit: af01978508d4c36094e4063209c6b7c1af601e19
workflowMode: create
executionMode: sequential-single-worker
pinnedInputs:
  - path: '_bmad-output/planning-artifacts/epics.md @ 7f9ab0bacfb372134df047c3fbdfe51beaac269f (Epic 7 section, L1251–1384)'
    sha256: 49e6783136280a4923c27d5a553ec0f2eb5ae61dded5a34490de15baf92172b4
  - path: '_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md §5 (L104–126)'
    sha256: 5a10621c351f8c2a3ef1f635b955dd8292ebdc58c8c7b7dd7a82be29e237ffc3
  - path: '_bmad-output/implementation-artifacts/7-1-backup-engine-one-time-setup.md'
    sha256: 36c427427b777ab5fad59c02ed9cbb0dcb110947cd9a8ac6ac4a5f9ac534a94b
---
# Test Design: Epic 7 — Protection

**Date:** 2026-09-20
**Author:** Stirling
**Mode:** Epic-level

## Executive Summary

This is the shared risk and coverage strategy for Stories 7.1–7.6: the backup engine and one-time setup with its proof round-trip, silent atomic full-snapshot automation after every save, change folder, manual export, validate-before-touch restore with its confirmation gate, and the exhaustive frozen-copy settings page. Story-level ATDD plans own exact executable cases and evidence; they must reference this strategy rather than silently weakening its cross-story contracts. The epic's product risk is singular: the entire data-loss story of the product lives in the backup engine — a folder permission that must actually persist, snapshot writes that must never be partial, automation that must never lie or get in the way of saving, and a restore that must prove a backup is good before it touches anything.

- Risks: 12 total; 7 high (score ≥6), including two score-9 blockers — restore destroying/reverting the record, and the permission-lifetime mechanic (OQ-4, "the riskiest technical area in v1").
- Coverage: 23 atomic scenario families — 16 P0, 6 P1, 1 P2, 0 P3.
- Critical categories: DATA/TECH (atomic writes, single-writer serialization, restore replace-in-one-transaction) and SEC (zero telemetry; contracted snapshot content; user data written outside the app sandbox).
- Estimated test-development effort: ~36–60 hours, or roughly 2–2.5 weeks for one test engineer with developer pairing.
- Immediate prerequisite: Story 7.1's three red families (permission-persistence, round-trip proof, failure/cancel) are committed, executed ≥1 time, and observed FAILING through the truncated wrappers before the engine is built; a committed RED scaffold counts as a freeze receipt only after at least one execution. The committed 7.1 state-transition table (T-Q1…T-Q7) is the shared concurrency spine every later story consumes.

Inputs: `_bmad-output/implementation-artifacts/7-1-backup-engine-one-time-setup.md` (binding, sha256-pinned above; its `## State-transition table (concurrency=true)` T-Q1…T-Q7 rows are binding as epic-wide contract 1 and its `## Store-seam evidence` section pins the exact seams — `StoreRuntime { database, meta, writeQueue }`, the `schema.ts` ownership-split comment reserving `backup_folder_reference` / `backup_last_timestamp` / `backup_auto_configured`, the 5.5 read-only suppression key, the never-widened `CATALOG_SELECT` plus the NEW dedicated snapshot read seam, and the `expo-file-system@57.0.2` locked transitive); `_bmad-output/planning-artifacts/epics.md` Epic 7 section at the pinned blob `7f9ab0ba` (sha256-pinned above; worktree copies defer to the pinned blob); ARCHITECTURE §5 (L104–126, pinned above — "the riskiest component"); PRD FR-41–FR-48 (L545–612), FR-49 + the 5.1 copy freeze (L614–622), NFR-9 (L660–692: `ERR_BACKUP_FAILED` 4.7 Settings/Data, setup-time inline panel only, post-setup failures silent), NFR-14 (L694–696: OTA-surviving migrations, Zod-validated import, taxonomy preserved-as-is, atomic snapshots), NFR-2/NFR-13, OQ-4 (L785), founder ruling L811 (replace-with-confirmation, count-delta gate, fresh snapshot post-restore); page spec 5.1 (`design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md` — State A/B, copy table, frozen `ERR_BACKUP_FAILED` panel reason); existing seams `apps/mobile/src/data/connection.ts` (`StoreRuntime { database, meta, writeQueue }` L196–203), `apps/mobile/src/data/meta.ts` (PK-upsert seam), `apps/mobile/src/data/writer.ts` (FIFO DB single-writer — NOT the snapshot queue), `apps/mobile/src/data/milestone-suggestion.ts` (`backup_auto_configured` read-only), `apps/mobile/src/data/palate-read.ts` (dedicated-read-seam precedent), `apps/mobile/src/data/catalog-read.ts` (byte-frozen `CATALOG_SELECT` — never widened), `apps/mobile/app/settings.tsx` (32-line 2.4 stub), `apps/mobile/src/data/entry-update.ts` (4.8 real-save event emission seam, zero consumers today), `apps/mobile/src/strings/en.ts` (ownership-split header, E7 cells deliberately unseeded); `_bmad/tea/config.yaml`; prior strategies `test-design-epic-3.md` / `test-design-epic-4.md` / `test-design-epic-5.md` / `test-design-epic-6.md` (structure and conventions only); root `AGENTS.md` contracts; current source/test seams at `sourceHead`; the ~63 existing suites under `apps/mobile/src/data/` + `src/strings/` are the regression floor.

## Not in Scope

| Item | Reason | Risk treatment |
|---|---|---|
| Story-level elaboration of 7.1 | The binding story spec owns exact ACs, readiness gates, and the T-Q1…T-Q7 table; this strategy plans the epic, not the story delta. | Story 7.1's ATDD plan references this file by path + SHA-256; inventory rows here are the planned floor, not the ceiling. |
| Later-story machinery inside earlier stories | 7.1 owns the engine, setup proof, State A→B in `settings.tsx` section 2, and NO save hook, change-folder flow, export, restore, or page assembly (7.2/7.3/7.4/7.5/7.6 respectively). | Cross-story contracts 1/4/6 pin the partition; an out-of-scope landing is a strategy violation, not a story-local choice. |
| Store FIFO `writeQueue` as the snapshot writer | ARCHITECTURE §5 serializes FILESYSTEM snapshot writes through the engine's own queue; meta bookkeeping rides `StoreRuntime.meta` directly (the 5.5 precedent) — never the FIFO. | Contract 1 pins the distinction; routing meta writes through the FIFO or reusing `writer.ts` for snapshots is a contract violation. |
| Widening frozen seams | `CATALOG_SELECT` is byte-frozen (4.1/4.2 pins + 4.3/4.4 AC6 fences) and display-shaped; the snapshot gets a NEW dedicated read seam (the `palate-read.ts` precedent). `RQ-4.1` machinery stays untouched and unconsumed. | Interworking table; a widened seam fails review before any story merge. |
| Native device lane (SAF picker presentation, OS document picker, relaunch persistence, native AT, spoken output, representative-ARM) | No Epic 7 story authorizes a device lane in this strategy; OS pickers are invoked at render-provable/engine-provable seams; their native presentation is OS UI. | In-wrapper evidence = engine-over-injected-ports + render-lane seam probes; device-level SAF persisted-permission lifetime, relaunch survival, AT traversal, spoken output, and representative-ARM stay pending/no-claim obligations recorded explicitly — never relabelled (E7-R11). |
| Any catalog-performance or release-qualification claim | Epic 7 changes no catalog measurement surface; the save path's device budgets hold the retained E3-A2 receipts. | `RQ-4.1` receipts and machinery stay untouched and unconsumed; catalog/palate suites rerun as regression only. |
| Workflow registration or new CI lanes | Owner-approved Actions pause persists. | Local gates remain authoritative; no active workflow is created for anything in this epic. |
| Production implementation or ATDD generation | This workflow creates the strategy only. | Run the Story 7.1 ATDD workflow next; no production lifecycle state changes here. |
| Final NFR verdict | Implementation evidence does not exist yet. | `nfr-assess` later consumes the named artifacts; this document makes no PASS/CONCERNS/FAIL claim. |

## Cross-Story Coverage Contracts

These are the shared contracts every Epic 7 story plan must reference. Later stories extend them additively; breaking one is a strategy violation, not a story-local choice.

1. **The snapshot-writer queue is the shared concurrency spine (T-Q1…T-Q7, proven ONCE).** The committed 7.1 state-transition table is the single authority for: one writer at a time, at most ONE queued follow-up, a request arriving while one is queued COALESCES into it (dropped), and the queued job re-reads the database when it RUNS — never a payload captured at enqueue (the canonical concurrency bug this table forbids). 7.1's tests prove every row (T-Q1…T-Q7) over injected port doubles. 7.2 and 7.5 CONSUME the same queue: 7.2's tests assert enqueue-on-real-save/drop-on-no-op/failure-retry-at-next-save at the emission seam, and 7.5's assert drain-before-replace + post-restore-snapshot-as-final-write ordering — they never re-derive queue semantics, never fork the queue, and never add a second writer path. The queue is NOT the store's FIFO `writeQueue` (`writer.ts`), and meta bookkeeping never rides the FIFO.
2. **The snapshot format is locked at 7.1 and consumed everywhere.** `{ format: "forgetfuldrinker-backup", version, exportedAt, entryCount, entries[], meta }` — `version` an integer (current `1`); `meta` carries record-owned flags only (today the FR-34 `milestone_backup_suggestion_dismissed` flag) — the transient draft and device-local meta (folder reference, last-backup timestamp, taxonomy versions) NEVER travel. Serializer determinism (fixed key order, same corpus in → same bytes out) is proven once at 7.1; 7.5's validate-before-touch consumes the SAME envelope behind Zod — a forked shape or drifted key order is a strategy violation.
3. **Atomicity is epic-wide (NFR-14).** Every snapshot write at every trigger — 7.1's first backup, 7.2's automatic post-save, 7.3's immediate + change-folder write, 7.5's post-restore fresh snapshot — rides temp+rename through the same queue: a torn temp never becomes the snapshot, no reader ever sees a partial file, and a failed write leaves the previous snapshot in place with the timestamp NOT refreshed. Interruption tests prove the boundary once at 7.1 and re-assert per trigger as each story lands.
4. **The silence/honesty partition is owned per story.** 7.1 owns the inline `ERR_BACKUP_FAILED` setup panel (frozen reason, button live, manual retry only) and the canceled-picker silent no-op (UX-DR8 — never an error, never a message). 7.2 owns post-setup silence: a failed backup never notifies, never errors, retries at the next save, and staleness of the "Last backup" date is the only signal (identical styling, no escalation). 7.4's export outcome is OS-owned (the OS save sheet's result never becomes an app error). 7.5 owns the `ERR_RESTORE_INVALID` panel ("Your current record was not changed." + [Try another file]) and the canceled picker/gate silent no-op. No story consumes another's error arm early, no `ERR_*` code is ever user-visible (NFR-9 one code per surface), and `ERR_BACKUP_FAILED` maps to exactly ONE setup-panel surface.
5. **Validate-before-touch is a hard invariant.** A restore file is validated ENTIRELY before any write: parses as an app backup + Zod schema + envelope `version` in the app's explicit supported-version set (mismatch → `ERR_RESTORE_INVALID` with the plain reason) + entry count ≥ 0 with `entryCount` equal to the actual count and all entry ids unique. The pre-restore record stays untouched until the confirmation gate is explicitly accepted; an empty backup ({n} = 0) is valid and restorable. A file made by a different version half-digests nothing (a v1 app never digests a v2 file).
6. **Confirmed-replace is one transaction under the single-writer lock.** Replace — never merge — executes as ONE SQLite transaction so any failure rolls back with the pre-restore catalog intact; the draft is discarded with notice (contracted in the gate copy); record-owned meta is replaced with the record (the FR-34 flag travels — the one-time suggestion never re-fires); restored entries keep their stored Logged and Activity Timestamps; the success proof is the post-restore database count, never a file echo. Restore holds the single-writer lock for its whole duration: capture, edit, and draft-persist block or abort behind it; the snapshot-writer queue is drained (in-flight + queued) before the replace and the post-restore snapshot is enqueued as the FINAL write — a straggler writer can never revert the record or the on-disk backup.
7. **The save path outranks backup (FR-43).** An entry save always succeeds locally regardless of backup health. The save→backup hook is fire-and-forget and rides the 4.8 real-save event emission seam (zero consumers today — 7.2 owns the first consumption; 7.1 wires NO hook); it fires only on saves that persist changes — a no-op edit save (FR-25) triggers nothing. The save pipeline never blocks, never fails, and never changes outcome because of backup health.
8. **Entry-point stability + single-operation page semantics.** "Restore from backup" is always present, fixed position, never hidden or disabled in any state (FR-47), reachable identically from all three entry paths (⚙ header, milestone suggestion, empty-catalog restore link); "Change folder" is never disabled (FR-44). During in-flight writes the page is single-operation for write actions (spinner on the invoked button, other write actions inert); a tap on an entry-point control during an in-flight write queues behind it with the spinner on the tapped control — never a disabled control (founder-ruled 2026-08-05). 7.1's State E is section 2's only loading state; no toast anywhere; success/failure overlays are polite-live-region announced.
9. **Frozen copy + literal truth (NFR-9/NFR-10).** Every new cell is an additive DISTINCT key in `apps/mobile/src/strings/en.ts` (never reused/reworded from an existing cell) byte-pinned in `strings/content.test.ts`; the 5.1 copy table renders verbatim; every claim on the settings page maps to behavior that keeps it literally true (the plain-file disclosure is NFR-14's format; "We never see it." is zero telemetry); the FR-49 negative inventory (no account/cloud-brand/frequency/notifications/telemetry/health-score/encrypted/push) is a shipping gate; ✓ never carries meaning alone.
10. **Zero telemetry / zero-nag is epic-wide.** Nothing leaves the device except the user's own files written to the user-chosen folder through OS-owned pickers (NFR-13: contact is `mailto:` only; constitution zero-telemetry/zero-nag); the engine writes only the contracted snapshot + device-local meta rows, and collects nothing. The zero-nag registry (`check-zero-nag-prompts.sh`) gains no new prompt — the settings status row is display furniture, not a proactive prompt, and no Epic 7 surface may appear in it.
11. **Permission honesty.** The persisted folder reference is the ONLY source of State B (absent/stray/malformed reference never fabricates State B — exact-sentinel counting, the 5.5 precedent); every folder acquisition re-runs the round-trip proof (7.1 setup and 7.3 change-folder both prove before configuring); a failed/absent permission re-opens honestly at State A. Device-level SAF persisted-URI / iOS security-scoped-bookmark LIFETIME (OQ-4) is recorded as an explicit pending/no-claim obligation — in-wrapper proofs cover the engine's contract, never the OS mechanic.

## Risk Assessment and Mitigation Plans

Probability and impact use 1–3; score = P×I. Scores 1–3 are documented, 4–5 monitored, 6–8 mitigated, and 9 blocks the affected scope until covered and green. Owners are role owners; timelines are story gates, not calendar guesses.

### High-Priority Risks (Score ≥6)

| ID | Category | Risk event and consequence | P | I | Score | Mitigation and verification | Owner / timeline |
|---|---|---|---:|---:|---:|---|---|
| E7-R01 | DATA | Restore destroys or reverts the record: validation runs partially or after a write, the replace is not one rollback-safe transaction, the pre-restore record is touched before the gate, restore merges instead of replaces, or a straggler snapshot writer reverts the record/on-disk backup after the replace — catastrophic, exactly the data loss the epic exists to prevent. | 3 | 3 | 9 | Validate-before-touch decision module with zero-write invalid arms; one-transaction replace with injected mid-transaction rollback probe; queue drain (in-flight + queued) before replace and post-restore snapshot as the FINAL write; three-entry-path identical render matrix. Blocks 7.5 until complete green mitigation evidence. Verify with 7.5-UNIT-001/002, 7.5-I01, 7.5-COMP-001, E7-JOURNEY-001. | DEV + TEA / before 7.5 merge |
| E7-R02 | TECH | Permission lifetime unproven (OQ-4): the SAF persisted URI / iOS security-scoped bookmark does not survive relaunch or silently expires — setup passes but later writes fail silently, the page lies (State B with a dead folder), or backups stop writing with no signal beyond staleness. | 3 | 3 | 9 | Setup proves itself at EVERY acquisition (round-trip write→read→delete before configuring — FR-41 is the required OQ-4 proof); the persisted reference is the only State B source (absent/stray → honest State A, never fabricated); the engine contract is proven over injected file/permission ports (Node lane) so the proof is re-runnable; the OS-level lifetime residual stays a recorded pending/no-claim obligation (never relabelled). Verify with 7.1-UNIT-001/004, 7.1-COMP-001/002, 7.3-UNIT-001. | DEV + TEA / before 7.1 merge; residual recorded epic-wide |
| E7-R03 | TECH | Atomic write breach: a torn temp file is promoted to the snapshot (no-partial-file invariant fails), a reader sees a partial file, or a failed write replaces a good snapshot with a partial one. | 2 | 3 | 6 | Temp+rename as the single atomicity seam through the queue; interruption probes at every boundary (fail between temp-write and rename → no final file, temp cleaned, timestamp not refreshed); the previous snapshot survives failure. Verify with 7.1-UNIT-003 and re-asserted per trigger (contract 3). | DEV + TEA / before 7.1 merge |
| E7-R04 | TECH | Queue concurrency breach: >1 queued follow-up, coalescing violated (dropped requests resurrect), writers interleave partial snapshots, or the payload is captured at enqueue instead of reading the DB at run time (the canonical bug the table forbids). | 2 | 3 | 6 | T-Q1…T-Q7 proven exactly over port doubles — run-time-read probe, ≤1-follow-up bound, coalescing-to-latest probe, FIFO queued-job-run; 7.2/7.5 consume without re-derivation (contract 1). Verify with 7.1-UNIT-002 and the 7.2-I01/7.5-I01 consume-arms. | DEV + TEA / before 7.1 merge |
| E7-R05 | SEC | User data leaves the sandbox uncontracted: the snapshot carries the transient draft or device-local meta, backup/export telemetry fires, the engine writes to an unexpected location, or backup content is transmitted anywhere ("We never see it." becomes false). | 2 | 3 | 6 | Serializer content gate (record-owned meta ONLY; draft/device-local NEVER travel); the engine writes only the contracted snapshot + meta rows to the granted folder; zero-telemetry/no-transmit negative probes across setup/automation/export/restore. Verify with 7.1-UNIT-005, 7.4-COMP-001, E7-REG-001. | DEV + TEA / before 7.2 merge; re-asserted per story |
| E7-R06 | TECH | Silence/honesty partition breach: a post-setup backup failure surfaces an error (FR-43), a canceled picker shows any message (UX-DR8), a later story consumes 7.1's setup panel or 7.5's restore panel early, an `ERR_*` code renders, or the setup failure commits the configured flag / refreshes the timestamp (partial truth). | 2 | 3 | 6 | Per-story error-arm ownership (contract 4) asserted in every render matrix; all-or-nothing setup bookkeeping (no `backup_auto_configured` write on failure, timestamp refreshed ONLY on commit — T-Q4/T-Q5); canceled arms pinned as silent no-ops; code-never-rendered negatives. Verify with 7.1-UNIT-004, 7.1-COMP-001, 7.2-UNIT-002, 7.4-COMP-001, 7.5-COMP-001. | DEV + TEA / each story's merge |
| E7-R07 | DATA | Snapshot format/versioning breach: restore accepts a version outside the supported set (a v1 app half-digests a v2 file), Zod validation fails open on malformed shapes, `entryCount`/unique-ids validation is skipped, or entries saved under older taxonomy versions are silently migrated instead of preserved as-is. | 2 | 3 | 6 | Envelope Zod corpus with the supported-version set (mismatch → the frozen plain reason); count/unique-ids/count-≥0 validation; taxonomy ids ride verbatim, never migrated (NFR-14); the SAME envelope 7.1 serialized is what 7.5 validates (contract 2). Verify with 7.1-UNIT-005 and 7.5-UNIT-001/003. | DEV + TEA / before 7.5 merge |

### Monitored and Documented Risks (Score 3–4)

| ID | Category | Risk event and consequence | P | I | Score | Mitigation | Owner |
|---|---|---|---:|---:|---:|---|---|
| E7-R08 | TECH | Save-path regression: the fire-and-forget hook blocks/fails the save, a no-op save triggers a snapshot, the save outcome changes with backup health, or the 4.8 emission seam gains a consumer that runs during no-op/failure/discard. | 2 | 2 | 4 | Emission-seam contract: exactly one event per committed real save, never no-op/failure/discard (the 4.8 pin); save suites stay byte-green; the hook never touches the save pipeline. Verify with 7.2-UNIT-001 and E7-REG-001. | DEV + TEA |
| E7-R09 | BUS | Frozen-copy/literal-truth drift: a 5.1 cell reworded or re-shared across surfaces (NFR-9), a claim on the page stops being literally true (NFR-10), or the FR-49 negative inventory gains anything that could nag, track, or upsell. | 2 | 2 | 4 | Additive distinct keys byte-pinned in `strings/content.test.ts`; externalized-strings gate; NFR-10 literal-truth audit maps every claim to behavior; negative-inventory census at 7.6; zero-nag registry unchanged. Verify with 7.1-COMP-001, 7.6-COMP-001, E7-REG-001. | DEV + TEA |
| E7-R10 | TECH | Entry-point stability regression: Restore/Change-folder hidden or disabled in some state, the three restore entry paths diverge, a second loading state or toast appears, or queue-behind-tap semantics degrade to disabled controls. | 2 | 2 | 4 | Render matrices pin control state in every arm incl. outcome overlays; three-entry-path identical-behavior arms; single-operation + queue-behind probes; State E as 7.1's only loading state. Verify with 7.1-COMP-001, 7.3-COMP-001, 7.5-COMP-001. | DEV + TEA |
| E7-R11 | INFRA | Evidence overreach: engine-over-port results promoted as device SAF/relaunch/native evidence, a render-lane picker seam probe mislabelled as native picker proof, or `RQ-4.1` machinery consumed. | 1 | 3 | 3 | Evidence-boundary discipline (contract 11): device SAF lifetime, relaunch persistence, AT traversal, spoken output, representative-ARM stay pending/no-claim; `RQ-4.1` untouched. Verify with E7-REG-001's scope statement. | TEA |
| E7-R12 | BUS | Interworking regression of preserved machinery: the 3.8/3.9 draft singleton interplay during restore-discard, the 5.5 suggestion arm flipping on 7.1's configured-sentinel write (exact-sentinel counting), the store schema/migration untouched, or the dedicated read seam drifting from the `palate-read.ts` precedent shape. | 2 | 2 | 4 | Draft/restore interplay integration rows; 5.5 suppression-arm interplay pinned (E7 owns the write, 5.5 reads only); schema/migration suites untouched; read-seam convention tests. Verify with 7.1-I01, 7.5-I01, E7-REG-001. | DEV + TEA |

### Risk-tag map (standard tags, activated per story)

- **7.1** — `external-integration` (OS folder picker Android SAF / iOS file provider + persisted permission — invocation and persisted-reference contract only), `security-privacy` (test-file round-trip and snapshots written to the user-chosen folder outside the app sandbox; zero telemetry; exact-sentinel meta writes), `shared-api` (the engine's public service surface — serializer, queue, proof, setup decisions — additive frozen cells, NEW dedicated snapshot read seam), `migration-data` (snapshot format + version envelope locked here for 7.5 to consume), `accessibility` (component-level State A/B/E/failure semantics at the DS precedent). Inactive: `infrastructure`.
- **7.2** — `shared-api` (first consumer of the 4.8 real-save emission seam; queue consumed, never re-derived), `security-privacy` (silence partition; snapshot content contract). Inactive: `external-integration` (no new OS seam), `migration-data`, `accessibility` beyond status-row staleness-identical-styling pins.
- **7.3** — `external-integration` (re-picker; the setup proof is re-invocable), `security-privacy` (old folder's file untouched — user's data, user's call), `shared-api` (immediate write through the same queue). Inactive: `migration-data`.
- **7.4** — `external-integration` (OS save sheet — invocation seam only, outcome OS-owned), `shared-api` (works-unconfigured catalog write path), `security-privacy` (zero telemetry; nothing app-side recorded). Inactive: `migration-data`.
- **7.5** — `migration-data` (Zod envelope, supported-version set, taxonomy preserved-as-is), `security-privacy` (validate-before-touch, zero writes on invalid, draft-discard contracted), `shared-api` (single-writer lock + drain-before-replace consuming the 7.1 queue), `external-integration` (OS document picker seam). Inactive: none — all four active; this is the epic's densest story.
- **7.6** — `accessibility` (status-row one SR announcement in the frozen format; literal-truth audit surface), `shared-api` (page assembly consumes 7.1–7.5 controls UNMODIFIED), `security-privacy` (FR-49 negative inventory; `mailto:` only). Inactive: `external-integration` (no new OS seam), `migration-data`.
- **Epic-wide inactivity** — `infrastructure`: no new gates, lanes, wrappers, or workflow files are introduced (owner-approved Actions pause).

## NFR Planning

This section plans later evidence; it does not assign an NFR verdict.

| NFR category | Requirement / threshold | Risk | Planned validation | Evidence expected |
|---|---|---|---|---|
| Data integrity | NFR-14: backup snapshots write atomically (temp+rename); restore import is Zod-validated before touching the local database; entries saved under older taxonomy versions preserved as-is, never silently migrated; store migrations untouched (the OTA-surviving machinery is unchanged). | E7-R01/R03/R07 | Interruption probes at every write boundary; Zod validation corpus with zero-write invalid arms; version-supported-set rejection; migration suites byte-green. | Node-lane engine output + real-SQLite integration output; interruption receipts; no migration evidence owed. |
| Reliability/error surfaces | NFR-9/NFR-2: `ERR_BACKUP_FAILED` maps to exactly ONE setup-panel surface (post-setup failures silent); `ERR_RESTORE_INVALID` one panel; codes never user-visible; canceled pickers/gates never errors; staleness is the only passive failure signal (identical styling, no escalation); retry bounds are manual (7.1) / next-save (7.2) / re-open-picker (7.5). | E7-R06 | Per-story error-arm matrices; all-or-nothing setup bookkeeping probes; commit-only timestamp rule; staleness-styling pins; error-vocabulary checks. | Render/Node matrices; `strings` vocabulary checks. |
| Privacy/security | Zero telemetry/zero-transmit; nothing leaves the device except the user's files via OS-owned pickers; snapshot content contracted (record-owned meta only; draft/device-local never travel); the engine writes only the granted folder + contracted meta rows; NFR-13 `mailto:` only. | E7-R05 | Serializer content gate; engine write-surface census; no-telemetry/no-analytics import negatives; content-contract negatives per story. | Node-lane negatives + static import scans; no app-side record of backup/export/restore activity. |
| Save-path reliability | FR-43: save always succeeds locally; fire-and-forget never blocks; no-op saves trigger nothing; a failed backup retries at the next save. | E7-R08 | Emission-seam contract tests (one event per committed real save); save suites byte-green; hook isolation negatives. | Node/render probe output; the retained E3-A2 device save receipts untouched. |
| Accessibility | Component-level truthful semantics: status-row ONE SR announcement in the frozen format, ✓ never alone, merged-element/DS house rules, State E spinner only, no toast; native AT traversal and spoken output stay pending/no-claim. | E7-R10 | RNTL role/label/state checks per story. | Render-lane semantic assertions; native AT remains pending/no-claim. |
| Data integrity (restore) | FR-48: validate entirely before any write (parse+Zod+version+entryCount≥0/unique-ids); replace-as-one-transaction with rollback; draft discarded with notice; success proof = post-restore database count. | E7-R01/R07 | Zero-write invalid arms; injected mid-transaction rollback probe over real SQLite; count-proof probes (database count, never a file echo). | Real-SQLite integration receipts; Node decision-module output. |
| Performance | No new budget: snapshot writes are fire-and-forget outside the save path; no measurable budget is introduced or consumed; `RQ-4.1` stays deferred/untouched. | — | None planned beyond confirming the save path never waits (E7-R08 probes). | No performance claim anywhere in Epic 7; the retained device budgets are untouched. |
| Maintainability | 100% AC/high-risk traceability and positive wrapper task/test counters; no project-wide line-coverage percentage is defined. | E7-R09/R11 | Story test IDs, byte-pin reviews, capped wrappers with non-zero counters. | Story plan/evidence artifacts. Generic line coverage stays UNKNOWN. |
| Copy literal truth | NFR-10: every claim on the settings page remains literally true to ship; the FR-49 inventory + 5.1 copy table frozen verbatim. | E7-R09 | 7.6 exact-inventory + negative-inventory census; the literal-truth audit as the page's shipping gate. | Render-lane censuses; `strings/content.test.ts` byte pins. |

## Testability, Environments, and Fixtures

| Level | Environment / seam | Data and fault controls | Evidence limit |
|---|---|---|---|
| Unit (engine core, plain-Node) | `scripts/dev/test-unit.sh --filter=mobile`; NEW `apps/mobile/src/services/backup/` pure core over INJECTED ports — file-system port (Node `fs` bound to a real temp folder for round-trip/atomicity), permission port (granted/canceled/expired doubles), meta port, dedicated snapshot read seam (the `palate-read.ts` convention) — T-Q1…T-Q7, interruption probes, serializer determinism, setup decisions, relative-date composition, bookkeeping | Temp-folder fixtures (per-test isolated dirs; torn-temp faults injected between temp-write and rename); permission doubles (grant/refuse/absent-persisted/stray-reference); malformed-input `TypeError` corpus; input-immutability negatives | Host filesystem behavior over injected seams; NO SAF, relaunch, device, or native claim |
| Unit (app decisions, plain-Node) | `scripts/dev/test-unit.sh --filter=mobile`; pure decision modules under `apps/mobile/src/data/` + `src/services/backup/` (setup arms, snapshot content contract, silence/retry decisions, validate/restore decisions, export decisions) | Seeded snapshot/store fixtures; granted/unconfigured corpora; malformed envelope + draft/device-local leakage negatives; no-op vs real-save event corpora | No rendered, DB, OS, or native claim |
| Component (render) | `scripts/dev/test-unit.sh --render --filter=mobile`; existing Jest/RNTL route suites (`settings.render.test.tsx` precedent); DS consumed UNMODIFIED (`cta-button`, `DrillInHeader` chrome) | Injected reads/focus/router; picker/proof/save-sheet/document-picker seam doubles; deferred read promises for epoch suppression; seeded arm shapes (State A/B/E/failure; gate/invalid/success/overlay; transient ✓) | Props/events/semantics, not real SQLite, native scrolling, OS copy, or spoken output |
| Integration (real migrated SQLite) | `scripts/dev/test-integration.sh` + targeted Node suites; real migrated store via the house harness | Seeded pre-restore catalogs + valid/invalid snapshot files; record-owned-meta snapshots through the real `MetaStore`; the 5.5 suppression-arm interplay; draft singleton interplay; injected mid-transaction failure for rollback | Host SQLite + host filesystem behavior; never device rendering |
| Static/structure checks | Targeted source scans + existing gates (externalized-strings, purity, zero-nag registry, byte pins in `strings/content.test.ts`) | Single-production-binding census (expo-file-system imported in the ONE binding file); `CATALOG_SELECT` never-widened scan; additive-only `en.ts`/`content.test.ts` diffs | Compile-time evidence, never behaviour |
| E2E smoke | `scripts/dev/test-e2e.sh smoke` after app-surface changes | Project 015 verification + C1 cold-start runner | Regression sanity only; no Epic 7 acceptance claim rests on it |
| Native device / OS pickers | NONE authorized in this strategy | Device-level SAF persisted-permission lifetime and relaunch survival (the OQ-4 residual), OS picker/save-sheet/document-picker native presentation and behaviour, AT traversal, spoken output, representative-ARM are NOT provable in-wrapper | Pending/no-claim obligations recorded explicitly (contract 11); never satisfied by engine/render evidence |

Fixtures strategy: seeded store fixtures ride the existing house factories (real migrated SQLite integration rows; Node-lane fixture corpora for decisions); temp-folder fixtures give the Node-lane file port a REAL host directory so round-trip proof, atomic temp+rename, torn-temp cleanup, and old-folder-untouched semantics are host-provable — per-test isolation with exact cleanup; snapshot files for 7.5 are version-tagged fixture corpora (supported version, unsupported/newer version, malformed shapes, count/id-mismatch shapes, {n}=0 empty backup, taxonomy-id shapes). Playwright Utils do not apply (no web/API surface, `tea_browser_automation: cli` with no browser lane); Pact does not apply (`tea_pact_mcp: none`).

## Test Coverage Plan

P0/P1/P2/P3 are business/risk priority, not execution timing. Each row is one atomic scenario family; its boundary table may compile to multiple executable tests. Higher-level cases cover only behavior unavailable below. Story 7.1 scenarios are the current handoff obligation; 7.2–7.6 rows are planned against their epics.md contracts and are refined by each story's ATDD plan without weakening this strategy. The queue rows (7.1-UNIT-002) are the SHARED spine proven once; 7.2/7.5 consume-arms assert their own triggers against the same queue, never re-derive it.

### P0 — Critical

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| 7.1-UNIT-001 | Setup round-trip proof: test-file write→read→delete over the injected file port (real temp-folder fixture); ANY step fails → setup fails honestly (temp deleted, NO `backup_auto_configured` write, NO timestamp, NO folder reference); the proof decisions are re-runnable (7.3 consumes them). | Unit | E7-R02 | DEV |
| 7.1-UNIT-002 | Queue semantics per every state-transition row — T-Q1 idle→run, T-Q2 run-time DB read (never enqueue-captured) + serialization, T-Q3 rename atomicity seam, T-Q4 meta bookkeeping + timestamp-on-commit-only, T-Q5 failure arms (cleanup best-effort, snapshot ABSENT, no timestamp/configured-flag), T-Q6 ≤1 queued follow-up + coalescing-to-latest, T-Q7 FIFO queued job re-reads at run time. THE shared spine — proven once, consumed by 7.2/7.5. | Unit | E7-R03/R04 | DEV + TEA |
| 7.1-UNIT-003 | Interruption/atomicity: injected fail between temp-write and rename → NO final file, temp cleaned, the previous snapshot in place, timestamp NOT refreshed; a torn temp NEVER becomes the snapshot; the process-death shape leaves only the temp. | Unit | E7-R03 | DEV |
| 7.1-UNIT-004 | Setup decision arms: configured (permission persisted + round-trip proven + first snapshot committed + ALL bookkeeping committed — the honest all-or-nothing), canceled picker (silent no-op — nothing enqueued, no error, no message, no state change), failed (frozen-reason surface decision, button live, manual retry only, NO auto-retry). | Unit | E7-R02/R06 | DEV |
| 7.1-UNIT-005 | Serializer determinism + content contract: fixed key order, same corpus in → same bytes out forever; envelope `{format, version, exportedAt, entryCount, entries[], meta}`; record-owned meta ONLY (the FR-34 flag travels); the transient draft and device-local meta (folder reference, last-backup timestamp, taxonomy versions) NEVER travel; entries ride the NEW dedicated read seam in authoritative order, never the byte-frozen `CATALOG_SELECT`. | Unit | E7-R05/R07 | DEV + TEA |
| 7.1-COMP-001 | State A→B render matrix: "Choose a backup folder" invokes the picker at the render-provable seam; granted → State B status row with the REAL first-backup timestamp; canceled → silent no-op; failed → inline `ERR_BACKUP_FAILED` panel with the frozen reason + button live (manual retry); State E invoked-button spinner; zero-button-role census over non-action content; the `settingsPlaceholderBody` tombstone never renders; section 2 only — NO save hook, change folder, export, or restore. | Component | E7-R06/R09/R10 | DEV + TEA |
| 7.1-COMP-002 | Persisted-reference honesty: relaunch re-open composes State B from the persisted folder reference + committed timestamp ONLY; an absent/stray/malformed reference never fabricates State B (honest State A — exact-sentinel counting); a committed setup failure never survives a relaunch as configured. | Component + Node | E7-R02 | DEV |
| 7.2-UNIT-001 | Fire-and-forget hook: real-save events (create or edit value-diff) enqueue exactly one snapshot; no-op saves trigger nothing; the hook never blocks, never fails, and never changes the save outcome (save-path isolation); the 4.8 emission seam gains its first consumer without touching the pipeline. | Unit | E7-R08 | DEV |
| 7.2-UNIT-002 | Post-setup silence: a failed backup destination produces no error UI, no notification, no escalation — saves continue succeeding; retry at the next save; staleness of the "Last backup" date with IDENTICAL styling is the only signal; a stale backup is not a distinct page state. | Unit | E7-R06 | DEV |
| 7.2-UNIT-003 | Full-snapshot automation through the SAME queue: complete never-delta snapshots (entries made while the folder was unreachable are captured by a later successful write); rapid consecutive saves coalesce (the queued follow-up reads post-enqueue state); snapshot content = entries + record-owned meta (the FR-34 flag travels; draft/device-local never). | Unit | E7-R04/R05 | DEV |
| 7.3-UNIT-001 | Change folder: the control never disabled; the setup proof RE-RUNS against the new folder (round-trip before configuring); a backup is written to the new folder immediately; the old folder's file is left untouched — verified, never deleted (old snapshot bytes byte-identical). | Unit | E7-R02/R05 | DEV |
| 7.4-UNIT-001 | Export decisions: works with NO folder configured; writes the current catalog to the OS save sheet at the invocation seam; fire-and-forget (the OS owns the outcome — never an app error); the transient "Copy saved ✓" auto-reverts and ✓ never carries meaning alone. | Unit | E7-R06 | DEV |
| 7.4-COMP-001 | Export/zero-telemetry render arms: "Export a copy now" in configured and unconfigured states; the OS save sheet invoked exactly once per tap; nothing app-side recorded; no error surface from a sheet outcome; the transient confirmation announces politely and reverts. | Component | E7-R05/R06 | DEV + TEA |
| 7.5-UNIT-001 | Validate-before-touch: the file selected via the document picker is validated ENTIRELY before any write — parses + Zod schema + envelope `version` in the supported set + entry count ≥ 0 + `entryCount` equal to the actual count + all entry ids unique; ANY invalid → the `ERR_RESTORE_INVALID` decision with the frozen plain reason and ZERO writes; entries under older taxonomy versions ride verbatim. | Unit | E7-R01/R07 | DEV + TEA |
| 7.5-UNIT-002 | Confirmed-replace as one transaction: the queue is drained (in-flight + queued) BEFORE the replace; the replace executes as ONE SQLite transaction inside the single-writer lock (an injected mid-transaction failure rolls back with the pre-restore catalog intact); the draft is discarded; record-owned meta is replaced with the record (the FR-34 flag travels); restored entries keep their stored Logged and Activity Timestamps; the post-restore snapshot is enqueued as the FINAL write; a straggler writer can never revert. | Unit + Integration | E7-R01/R04 | DEV + TEA |
| 7.5-COMP-001 | Restore render matrix: the entry point always present, fixed position, never hidden/disabled in ANY state (incl. outcome overlays); all three entry paths behave identically; the frozen gate copy with the count delta (an empty backup {n}=0 is valid); canceled picker/gate silent; the invalid panel with "Your current record was not changed." + [Try another file]; the success proof "{n} entries restored" (post-restore database count) + "Backup from {date}" + [View my catalog]; the single-operation page + queue-behind-tap spinner; polite live-region announcements. | Component | E7-R01/R10 | DEV + TEA |

**Total P0:** 16 scenario families, ~24–40 hours.

### P1 — High

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| 7.1-I01 | Real migrated SQLite: the dedicated snapshot read seam over seeded rows in authoritative order (full stored entry truth incl. nullable sliders/notes/price + flavor JSON boundary conventions); setup bookkeeping through the real `MetaStore` (direct PK upserts, NEVER the FIFO); the 5.5 interplay — the `backup_auto_configured`="1" sentinel write flips the milestone suggestion's suppression arm exactly once (E7 owns the write, 5.5 reads only); relaunch honesty from real meta rows. | Integration | E7-R02/R12 | DEV |
| 7.2-I01 | Real-store automation: rapid consecutive saves over real rows coalesce to the latest state in the final snapshot (the 7.1 queue consumed, not re-derived); a failed write retries at the next save with the catalog byte-intact; snapshot content matches the real store truth (entries + record-owned meta). | Integration | E7-R04/R05 | DEV |
| 7.5-I01 | Real-store restore: a seeded pre-restore catalog + valid snapshot file → validated, gated, replaced as one transaction over the real migrated store; record-owned meta interplay (the FR-34 flag travels — the suggestion never re-fires); the draft singleton discard rides the 3.8/3.9 machinery; invalid files leave the store byte-identical. | Integration | E7-R01/R07/R12 | DEV |
| 7.5-UNIT-003 | Envelope Zod corpus: the supported-version set (current `1`); a newer/unsupported version rejects with the frozen reason "This backup was made by a different version of the app."; malformed shapes fail closed; count/id-mismatch shapes rejected; {n}=0 valid; taxonomy ids preserved-as-is, never migrated. | Unit | E7-R07 | DEV |
| 7.6-COMP-001 | Exhaustive FR-49 inventory: exactly the contracted controls (State A folder control / State B status row + Change folder, Export a copy now, Restore from backup, Send feedback `mailto:`, About/privacy) on the 2.1 chrome with the status row page-local (UX-DR9) and ONE SR announcement in the frozen format; the negative inventory (no account section, cloud-brand picker, backup-frequency control, notifications section, telemetry toggle, backup-health score, encrypted-backup option, push notifications); the NFR-10 literal-truth audit mapping every claim to behavior; the 5.1 copy table verbatim. | Component | E7-R09 | DEV + TEA |
| E7-REG-001 | Freeze/regression fence after every story: 3.8/3.9 draft suites, the 5.5 suggestion suite, store/migration suites, and 4.8 save suites byte-green or re-pinned with explicit E7 reasons; catalog/palate suites rerun as regression only when shared files change; externalized-strings, purity, and zero-nag gates green (no Epic 7 surface in the prompt registry); byte pins in `strings/content.test.ts`; smoke after app-surface changes; `RQ-4.1` machinery untouched. | CI/static | E7-R05/R08/R09/R12 | DEV + TEA |

**Total P1:** 6 scenario families, ~10–16 hours.

### P2 — Medium

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| E7-JOURNEY-001 | Composed component-lane journey: setup proof (round-trip → configured → real timestamp) → real save → silent coalesced snapshot → change folder (proof re-run, old folder untouched) → export (OS seam, unconfigured-independent) → restore (validate → gate with count delta → one-transaction replace → fresh snapshot as the final write) — with honesty asserted at every hop (silence where silent, proof where promised, zero telemetry throughout). | Component (composed) | E7-R01/R02/R06 | TEA |

**Total P2:** 1 scenario family, ~2–4 hours.
**P3:** none required; optional exploratory evidence is capped at ~0–2 hours.

## Test Levels per Story Family

| Story family | Dominant levels and wrappers | Notes |
|---|---|---|
| 7.1 engine & one-time setup | Engine-core unit over injected ports (`--filter=mobile`) + render (`--render --filter=mobile`) + one real-SQLite integration row + static binding/read-seam scans | The three red families land here first; T-Q1…T-Q7 proven once; the snapshot format/version envelope is locked for 7.5 |
| 7.2 automatic snapshots | Emission-seam unit + real-store integration + render silence/staleness arms | Queue consumed (contract 1); save suites stay byte-green; the content contract re-asserted |
| 7.3 change folder | Unit (proof re-run + immediate write + old-folder-untouched over temp folders) + render arms | The proof decisions are 7.1's, re-invoked; old-folder semantics are host-provable |
| 7.4 manual export | Unit decisions + render seam/confirmation arms | OS save sheet at the invocation seam; outcome OS-owned; works unconfigured |
| 7.5 restore | Validate/replace decision units + real-SQLite rollback/drain integration + the render gate/panel matrix | The epic's densest story; score-9 blocker E7-R01 blocks until green; consume-arms ride the 7.1 queue |
| 7.6 exhaustive settings page | Render inventory + negative inventory + literal-truth audit | Assembles 7.1–7.5 controls UNMODIFIED; FR-49 + NFR-10 as shipping gates |
| App-surface changes (any story) | `scripts/dev/test-e2e.sh smoke` | Regression sanity; no device lane authorized in this strategy |

## Specialist Obligations

Four activations across the epic, activated per story family (a story that widens an activation must record it and its evidence boundary in its own ATDD plan):

- `security-privacy` — 7.1/7.2/7.3/7.4/7.5/7.6: the engine writes user data OUTSIDE the app sandbox into a user-chosen folder; the obligation is the contracted write surface (snapshot + meta rows to the granted folder only), the snapshot content contract (record-owned meta only; draft/device-local never travel), zero-telemetry/no-transmit negatives across every story, and zero-write invalid arms at restore. The plain-file disclosure (FR-45) is disclosed copy, not an encryption claim — its literal truth is the NFR-10 audit's, not a specialist waiver.
- `external-integration` — 7.1 (OS folder picker + persisted permission contract), 7.3 (re-picker), 7.4 (OS save sheet), 7.5 (OS document picker): every obligation is bounded to the render-provable/engine-provable invocation seam and the persisted-reference/round-trip contract; native picker/save-sheet presentation and OS-level SAF/bookmark lifetime stay pending/no-claim (E7-R11).
- `shared-api` — 7.1 (the engine's public service surface: serializer, queue, proof, setup decisions — additive through `src/services/backup/`, the NEW dedicated read seam in the `palate-read.ts` convention, additive frozen cells), 7.2 (the 4.8 real-save emission seam's first consumer; the queue consumed), 7.5 (single-writer lock + drain-before-replace on the 7.1 queue), 7.6 (page assembly consuming 7.1–7.5 controls UNMODIFIED).
- `migration-data` — 7.1 (snapshot format + version envelope locked for later consumption; serializer determinism), 7.5 (Zod envelope, supported-version set, count/unique-ids validation, taxonomy preserved-as-is never silently migrated).

No infrastructure specialist (no new gates/lanes/wrappers/workflow files); no performance specialist (no new budget; `RQ-4.1` untouched); no schema/migration owner (zero schema change — meta keys are runtime-created, `META_SEED_ROWS` stays `[]`).

## ATDD Handoff — Story 7.1

The interleave contract is binding: TEA red-phase scaffolds for the three families — **permission-persistence, round-trip proof, failure/cancel** — exist, are executed at least once (freeze-receipt rule: never carried committed-but-never-executed), and are observed FAILING through the truncated wrappers before the engine is built. 7.1's tests assert ONLY the setup proof/decision arms, the queue rows T-Q1…T-Q7, the serializer/format contract, the State A→B/failure/State E surface inside `settings.tsx` section 2, and the persisted-reference honesty arms; they NEVER assert post-save automation triggers (7.2's), the change-folder flow (7.3's), export/save-sheet semantics (7.4's), restore validation/gate/transaction semantics (7.5's), or page assembly/FR-49 inventory (7.6's). The queue rows are proven ONCE here — 7.2/7.5 consume-arms assert triggers against the same queue and never re-derive the rows. 7.1 wires NO save hook (the 4.8 emission seam keeps zero consumers until 7.2), never widens `CATALOG_SELECT`, never routes meta through the FIFO `writeQueue`, and owns the inline `ERR_BACKUP_FAILED` panel + canceled-picker silence while deferring post-setup silence to 7.2 and the restore panels to 7.5. This strategy is planning evidence, not a RED receipt; the Story 7.1 ATDD plan references this file by path and SHA-256.

## Entry Criteria

- Story requirements and architecture seams are frozen against this strategy's `sourceHead`; the epics.md Epic 7 section is read from the pinned blob `7f9ab0ba`; the 7.1 story record (with the committed T-Q1…T-Q7 table) is sha256-pinned above.
- `apps/mobile/app/settings.tsx` is still the 32-line 2.4 stub (chrome clause intact); `apps/mobile/src/services/backup/` does not exist yet; `expo-file-system@57.0.2` is locked transitively (7.1 adds it as a direct dependency with no lockfile drift); the 4.8 real-save emission seam has zero consumers.
- The relevant story has a deterministic fixture/fault seam (injected ports over temp folders; version-tagged envelope corpora; seeded store fixtures) and the project wrapper discovers a positive test count.
- No native/device prerequisite is required for any Epic 7 evidence; an accidental need for one signals strategy drift, not a fixture gap. Device-level SAF/relaunch/picker obligations are recorded non-claims, never in-scope prerequisites.
- The zero-nag registry is unchanged by every Epic 7 story; `RQ-4.1` machinery is untouched; the owner-approved Actions pause persists.

## Execution Strategy

Philosophy: everything runs in PRs through the capped wrappers; Epic 7 has no deferred device, frame, or long-running lane. Run the targeted fast smoke, P0, then P1 evidence in existing wrappers; use `VERBOSE=1` on the same wrapper only when the capped red digest lacks the root cause — do not blind-retry a full suite. The engine core is deliberately Node-testable over injected ports so the queue/proof/serializer contracts never need an emulator.

Targeted commands are selected by each story plan from:

```bash
scripts/dev/test-unit.sh --filter=mobile
scripts/dev/test-unit.sh --render --filter=mobile
scripts/dev/test-integration.sh
scripts/dev/test-e2e.sh smoke
```

Owner-approved Actions pause: workflow definitions stay outside `.github/workflows/`; local gates are authoritative. No active workflow is created for anything in Epic 7.

## Resource Estimates

| Priority | Scenario families | Effort |
|---|---:|---:|
| P0 | 16 | ~24–40 hours |
| P1 | 6 | ~10–16 hours |
| P2 | 1 | ~2–4 hours |
| P3 / exploratory | 0 required | ~0–2 hours |
| **Total** | **23** | **~36–60 hours; ~2–2.5 weeks** |

## Exit and Quality Gates

- P0 pass rate = 100%; P1 pass rate ≥95%, and no known failing in-scope acceptance test may merge; P2 ≥90% when executed.
- Every Epic 7 acceptance criterion and every score-6+ risk has mapped planned evidence; overall mapped scenario coverage is ≥80%. Requirement coverage, not an invented code-line target.
- E7-R01 (score 9) has complete green mitigation evidence before 7.5 merges (validate-before-touch, one-transaction rollback, drain-before-replace/final-write, the render matrix). E7-R02 (score 9) is covered at its in-scope proof level (round-trip at every acquisition, persisted-reference honesty, honest State A re-open) before 7.1 merges, with the device-level SAF/bookmark-lifetime residual explicitly recorded as pending/no-claim — never relabelled or estimated into qualification; every other score-6 risk is mitigated with an owner before its owning story closes.
- No zero-work, skipped, mock-only, or synthetic result is promoted beyond its evidence boundary. Engine-over-port and host-filesystem results are never promoted as device SAF/relaunch/native evidence (E7-R11); native gaps remain pending/no-claim.
- All story-introduced HIGH/MEDIUM and consequence-blocking LOW findings are remediated under the standing implementation loop.

## Assumptions and Dependencies

### Assumptions

1. Story 7.1 lands first; 7.2–7.6 consume its locked engine contracts (queue rows, snapshot format, serializer, proof decisions) and never fork them.
2. The snapshot `version` is `1` today and restore accepts only the app's explicit supported-version set; format evolution is a founder-level decision with this strategy re-opened, not bypassed.
3. No schema/migration change is introduced by Epic 7 (meta keys are runtime-created, `META_SEED_ROWS` stays `[]`; key-name pins ride the schema.ts ownership-split comment — the 5.5 precedent); meta bookkeeping never rides the FIFO `writeQueue`.
4. The founder-ruled content rules hold: the FR-34 milestone-dismissed flag travels with the record (7.2 snapshots and 7.5 replaces); the transient draft and device-local meta never travel; restore always replaces, never merges.
5. The owner-approved Actions pause persists; local gates remain authoritative; `RQ-4.1` stays deferred/untouched.

### Dependencies

1. Story 2.3 store machinery — `StoreRuntime { database, meta, writeQueue }`, the `meta` PK-upsert seam, `writer.ts` FIFO (NOT the snapshot queue), and the schema.ts ownership-split comment reserving the device-local backup keys — required by 7.1's bookkeeping.
2. The schema.ts founder-ruled ownership-split comment (L13–22) — the authority for device-local vs record-owned key naming; 7.1's writes must satisfy 5.5's exact-sentinel read contract (`backup_auto_configured` = "1", absent = not configured).
3. Story 4.8's real-save event emission seam (zero consumers today) — required by 7.2's fire-and-forget hook; Story 3.8/3.9 draft singleton machinery — required by 7.5's discard-with-notice.
4. Story 5.5's milestone suggestion read seam — required interplay: 7.1's configured write is the suppression writer 5.5 has been waiting on; 7.5's replace carries the dismissal flag so the suggestion never re-fires.
5. Page spec 5.1 (`5.1-settings-data.md`) — the frozen State A/B copy, status-row SR format, and the `ERR_BACKUP_FAILED` panel reason; the FR-48 gate copy (post-audit amendment #1) — founder-level frozen bytes for 7.1/7.3/7.5/7.6.
6. `expo-file-system@57.0.2` locked transitively under expo@57.0.12 — 7.1's platform binding adds it as a direct dependency with no lockfile drift; its SAF/`File`/`Directory` export surface is verified in the installed declarations (7.1 readiness gate 3).
7. Story sequence 7.1 → 7.2 → 7.3 → 7.4 → 7.5 → 7.6 — later scenarios may plan against prior story behavior but cannot report it green before implementation.
8. The dedicated snapshot read seam (`palate-read.ts` dedicated-seam precedent) — full stored entry truth in authoritative order; the byte-frozen `CATALOG_SELECT` is never widened for it.

### Risks to the Plan

- The store, `writer.ts`, or the emission seam changes mid-epic: re-verify the queue-vs-FIFO distinction, the emission contract, and the read-seam shapes; invalidate only dependent scenarios, preserving unrelated evidence.
- Page-spec copy changes (the 5.1 table, the FR-48 gate copy): founder-level decisions requiring the NFR-10 literal-truth audit re-run — never story-local rewording.
- A device run is later authorized for the OQ-4 residual: it extends the evidence boundary with explicit device receipts and invalidates only the pending/no-claim records — it never re-scores E7-R02 by relabelling engine evidence.
- SAF/bookmark lifetime is proven to fail on a supported OS after merge: that is a product-escalation finding under the standing loop, not a strategy waiver; fail-honest re-open at State A plus staleness signalling is the shipped mitigation.

## Interworking and Regression

| Component | Impact | Required regression scope |
|---|---|---|
| `apps/mobile/app/settings.tsx` | The 2.4 stub body is replaced at 7.1 (section 2 only; `settingsPlaceholderBody` tombstoned); the page is assembled at 7.6. | DrillInHeader chrome pins byte-green; render suites re-pinned only with explicit E7 reasons. |
| `apps/mobile/src/services/backup/` (NEW at 7.1) | Engine core + ports + the ONE production binding importing `expo-file-system` + Node-lane tests. | Purity convention over the core; single-binding source census; the T-Q rows proven once. |
| Dedicated snapshot read seam (NEW at 7.1) | Full stored entry truth in authoritative order; the `palate-read.ts` convention. | Read-seam convention tests; the `CATALOG_SELECT` never-widened scan; `RQ-4.1` untouched. |
| `apps/mobile/src/strings/en.ts` + `content.test.ts` | Additive cells only (section-2 State A/B, failure reason, later-story controls); the `ERR_BACKUP_FAILED → settingsBackupFailureReason` mapping amendment in the ownership-split header. | Byte-pin suite; externalized-strings gate; NFR-9 one-code-per-surface. |
| Store seams (`connection.ts`, `meta.ts`, `writer.ts`, `milestone-suggestion.ts`) | Consumed: meta upserts direct, the FIFO untouched, the 5.5 interplay additive. | Meta/writer/milestone suites byte-green; migration suites untouched. |
| Draft machinery (3.8/3.9) | Consumed by 7.5's discard-with-notice; never modified. | Draft suites byte-green; discard interplay integration rows. |
| Save path + 4.8 emission seam | First consumer at 7.2; the pipeline never modified. | 4.8 suites byte-green; emission-contract negatives (E7-R08). |
| Catalog / Palate surfaces | Untouched. | Their suites rerun as regression only when shared files change. |
| Zero-nag registry | Gains no new prompt. | `check-zero-nag-prompts.sh` stays green unchanged. |
| `RQ-4.1` performance machinery | Untouched and unconsumed. | Retained receipts byte-preserved; no E7 artifact claims performance evidence. |

## Follow-on Workflows

- Run `bmad-testarch-atdd` explicitly for Story 7.1 to generate and execute the three failing red families; do not treat this strategy as RED evidence.
- Run `bmad-testarch-automate` after each story implementation for the initial coverage expansion, then later `nfr-assess` and traceability against actual evidence.

## Appendix

### Knowledge References

- `risk-governance.md` and `probability-impact.md` — scoring and mitigation thresholds.
- `test-levels-framework.md` — smallest sufficient evidence boundary.
- `test-priorities-matrix.md` — priority independent of execution cadence.
- `nfr-criteria.md` — objective NFR planning and the UNKNOWN-threshold rule.
- `library-integration-mandate.md` (with `playwright-utils-mandate.md` / `pactjs-utils-mandate.md`) — consulted; scope conditions are not met by this native app, and `tea_pact_mcp: none`.

### Canonical Product References

- `_bmad-output/planning-artifacts/epics.md` at the pinned blob `7f9ab0ba` — Epic 7 Stories 7.1–7.6 (L1251–1384).
- `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md` — FR-41–FR-48 (L545–612), FR-49 + copy freeze (L614–622), NFR-9/NFR-14, OQ-4 (L785), the founder ruling (L811).
- `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md` — §5 The backup engine (L104–126: permission, setup proof, atomic serialized writers, silence, change folder, restore lock/drain, export, snapshot format).
- `_bmad-output/implementation-artifacts/7-1-backup-engine-one-time-setup.md` — the current first-story contract, readiness gates, store-seam evidence, and the T-Q1…T-Q7 state-transition table.
- `design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md` — State A/B, copy table, frozen failure reason.
- `test-design-epic-3.md` / `test-design-epic-4.md` / `test-design-epic-5.md` / `test-design-epic-6.md` — precedent structure and conventions.
- Root `AGENTS.md` — the 5.5 suppression-key contract, frozen-copy discipline, zero-telemetry/zero-nag constitution, source-security and CI-pause contracts, token-optimized protocol.

Progress checkpoint: this run's progress checkpoint is intentionally not written — the bounded dispatch covers exactly this tracked strategy artifact, and sibling epic checkpoints (epics 3–6) and run keys are protected inputs; the frontmatter `runKey: epic-7` + pinned inputs are this run's durable record.

DOX pass: root `AGENTS.md` is the nearest owner for the generated artifact (no child AGENTS.md exists under `_bmad-output/`). It remains unchanged because this run instantiates existing workflow and evidence contracts without changing durable repository purpose, ownership, structure, or operating rules.

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design`
