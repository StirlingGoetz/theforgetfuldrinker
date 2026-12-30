---
ticket: 5
type: feature
status: done
baseline_revision: 6d1aa8844af5d7556599db26eba72125790afe69
---

# Story 7.5: Restore — Validate-Before-Touch, Confirm-Before-Replace

Original build status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->
<!-- Story key: 7-5-restore-validate-before-touch-confirm-before-replace · Epic 7 · created by canonical bmad-create-story (worktree agent/7-5-restore-validate-before-touch-confirm-before-replace-20260921). -->
<!-- Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md L1340–1361 ("### Story 7.5: Restore — Validate-Before-Touch, Confirm-Before-Replace", ends before "### Story 7.6" L1363) — the user-story, requirements-grounded, interleave, and AC lines are copied VERBATIM below. Whole-file sha256: fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47 (recomputed at creation HEAD 6d1aa8844af5d7556599db26eba72125790afe69). -->
<!-- Dependency: Stories 7.1–7.4 all verified done (sprint-status.yaml L332–335: 7-1 done / 7-2 done / 7-3 done / 7-4 done). Restore CONSUMES the 7.1 engine (the locked serializer envelope + readRecordOwnedSnapshotMeta + backup-read.ts + THE process-level getSnapshotWriterRuntime() writer instance + the T-Q1…T-Q7 queue spine — the queue contract names 7.5's drain-before-replace and final-write ordering; 7.5 never re-derives queue semantics), the 7.1/7.4 settings page family (section 3 gains its RESTORE portion over the landed EXPORT surface), 7.2's FIFO-serialization record (the wave-1 binding 7.5's replace transaction inherits), and 7.4's outcome-surface conventions. Settings page assembly (7.6) is out of scope. -->

## Story

As a user,
I want restore to prove a backup is good before it touches my record, and to ask me plainly before replacing anything,
so that recovery can never destroy what it was meant to save.

## Requirements grounded (epics.md L1346, verbatim)

**Requirements grounded:** FR-47 ("Restore from backup" always present, fixed position, never hidden or disabled in any state — including temporary restore-outcome overlays; reachable via all three entry paths: ⚙ header, milestone suggestion, empty-catalog restore link — behaving identically) · FR-48 (file selected via OS document picker validated entirely before any write — parses + Zod schema + version compatible (envelope `version` in the app's explicit supported-version set — ARCHITECTURE §5; mismatch → `ERR_RESTORE_INVALID` with plain reason "This backup was made by a different version of the app.") + entry count ≥ 0 (with `entryCount` equal to the actual entry count and all entry ids unique); restore always replaces, never merges — the replace covers entries + record-owned meta (the FR-34 milestone-dismissed flag travels with the record — founder-ruled 2026-08-05); valid → confirmation gate before any write with count delta — frozen verbatim gate copy (5.1 copy table, post-audit amendment #1): "Replace your current record?" / "This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded." + [Restore] [Cancel]; an empty backup ({n} = 0) is valid and restorable — the count delta makes its consequence explicit; confirmed → replace as one SQLite transaction — failure rolls back with catalog intact → draft discarded → restored entries keep their stored Logged and Activity Timestamps from the backup file → success panel with proof "{n} entries restored" (n = post-restore database count — proof, not a file echo) + "Backup from {date}" → [View my catalog]; post-restore fresh snapshot if folder configured; invalid → `ERR_RESTORE_INVALID` failure panel with plain reason + "Your current record was not changed." + [Try another file]; canceled picker/gate → no change, no message; single-operation page during writes for write actions — spinner on the invoked button, other write actions inert; entry-point controls (Restore, Change folder) never disable — a tap during an in-flight write queues behind it, spinner on the tapped control (founder-ruled 2026-08-05, resolving FR-47 vs FR-48); polite live-region announcements; restore holds the single-writer lock for its whole duration and the snapshot-writer queue is drained (in-flight + queued) before the replace, the post-restore snapshot enqueued as the final write — a straggler writer can never revert the on-disk backup to pre-restore state (ARCHITECTURE §5)) · NFR-14 (backup import Zod-validated before touching the local database; entries saved under older taxonomy versions preserved as-is, never silently migrated) · NFR-9 · UX-DR8.

**Interleave contract (epics.md L1348, verbatim):**

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — validate-before-touch, transactional-rollback, count-delta-gate, and invalid-file tests exist and fail before implementation.

**Founder-ruled notes carried by the sources:** PRD L604 (FR-48) — version mismatch rejects with `ERR_RESTORE_INVALID` and the plain reason "This backup was made by a different version of the app." (founder-ruled 2026-08-05); replace-never-merge itself founder-ruled 2026-08-02. PRD L612 — the founder-ruled FR-48 note resolving the FR-47/FR-44 conflict: during folder writes and restores the page is single-operation for write actions (spinner on the invoked button, other write actions inert), entry-point controls are NEVER disabled — a tap on Restore or Change folder during an in-flight write QUEUES BEHIND it, spinner on the tapped control; success/failure panels are temporary overlays announced via polite live region. PRD L811 — "Restore is replace-with-confirmation (FR-48)" (the reviewer-found data-loss gate; page spec 5.1 amended in place, post-audit amendment #1). ARCHITECTURE §5 item 6 (L113) — restore holds the single-writer lock for its whole duration: capture, edit, and draft-persist block or abort behind it; the snapshot-writer queue is drained (in-flight + queued) before the replace; the post-restore snapshot is enqueued as the FINAL write (a straggler writer can never revert the on-disk backup to pre-restore state).

## Acceptance Criteria (epics.md L1350–1361, verbatim)

**Acceptance Criteria:**

**Given** the settings surface in any state

**Then** it is always present at a fixed position, never hidden or disabled in any state (including restore-outcome overlays), and all three entry paths (⚙ header, milestone suggestion, empty-catalog restore link) invoke identical behavior



**Given** a file chosen via the OS document picker

**Then** the file is validated entirely before any write (parses + Zod schema + version compatible — envelope `version` in the app's explicit supported-version set, mismatch rejects with `ERR_RESTORE_INVALID` and the plain reason "This backup was made by a different version of the app." — + entry count ≥ 0, `entryCount` equal to the actual count, all ids unique); a valid file shows the confirmation gate with the frozen verbatim copy ("Replace your current record?" / "This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded.") + [Restore] [Cancel]; confirmation replaces as one SQLite transaction (an injected mid-transaction failure rolls back with the catalog intact), discards the draft, replaces entries + record-owned meta (the FR-34 milestone-dismissed flag travels — the one-time suggestion never re-fires), keeps restored entries' stored Logged and Activity Timestamps from the backup file, shows the success panel "{n} entries restored" (n = post-restore database count) + "Backup from {date}" + [View my catalog], and writes a fresh snapshot if a folder is configured (the snapshot-writer queue drains — in-flight + queued — before the replace and the post-restore snapshot is the final write, so a straggler writer can never revert the backup to pre-restore state)

**And** an invalid file shows the `ERR_RESTORE_INVALID` panel with a plain reason + "Your current record was not changed." + [Try another file]; a canceled picker or gate changes nothing and says nothing; entries under older taxonomy versions restore preserved as-is, never silently migrated; and during writes the page is single-operation for write actions (spinner on the invoked button, other write actions inert, polite live-region announcements) while the entry-point controls — Restore and Change folder — never disable: a tap during an in-flight write queues behind it, spinner on the tapped control

**Out of scope:** settings page assembly (7.6).

## AC → testable-consequences mapping

- **AC1 (entry-point stability, FR-47/E7-R10):** the restore control renders in EVERY settings page state — A, B, State E, AND the temporary C/D overlays — at the FIXED section-3 position (`space-sm` below export, peer actions, one cluster; spec 5.1 L117 "Always", L181 "Never disabled in any state"); all three entry paths (⚙ header, milestone suggestion, empty-catalog restore link) invoke identical behavior. Testable: the render matrix pins control presence/position/never-disabled per state incl. overlays; the three paths are the EXISTING no-param `/settings` surfaces (no new route params, no path-derived state — identity of behavior is structural, verified by the no-params census), and the render arms assert the SAME control state from every landing. Consequences ride **7.5-COMP-001** + E7-R10's render-matrix obligations.
- **AC2 (validated restore, FR-48/E7-R01/E7-R07):** the epics Then-line arms, each with its planned test row (test-design-epic-7.md L154–167):
  - validate-ENTIRELY-before-any-write (parses + Zod + envelope `version` in the explicit supported-version set — current `1` — + entry count ≥ 0 + `entryCount` == actual + all ids unique; ANY invalid → the `ERR_RESTORE_INVALID` decision with the frozen plain reason and ZERO writes) → **7.5-UNIT-001** + **7.5-UNIT-003** (the envelope Zod corpus: supported set, newer/unsupported → the frozen reason "This backup was made by a different version of the app.", malformed shapes fail closed, count/id-mismatch rejected, {n}=0 VALID, taxonomy ids preserved-as-is never migrated).
  - confirmed-replace as ONE SQLite transaction inside the single-writer lock (injected mid-transaction failure rolls back with the pre-restore catalog intact), queue drained (in-flight + queued) BEFORE the replace, draft discarded, record-owned meta replaced with the record (the FR-34 flag travels — the one-time suggestion never re-fires), stored Logged/Activity Timestamps kept verbatim, success proof "{n} entries restored" where n = post-restore DATABASE count (proof, not a file echo) + "Backup from {date}" + [View my catalog], post-restore snapshot enqueued as the FINAL write → **7.5-UNIT-002** + **7.5-I01** (real migrated SQLite: seeded pre-restore catalog + valid snapshot → validated, gated, replaced as one transaction; the FR-34 flag interplay; the draft singleton discard rides the 3.8/3.9 machinery; invalid files leave the store byte-identical).
  - invalid panel ("Your current record was not changed." + [Try another file] re-opens the picker) · canceled picker/gate silent (no change, no message) · single-operation page during writes + queue-behind-tap + polite live-region announcements → **7.5-COMP-001**.
  - The score-9 blocker **E7-R01** blocks 7.5 until complete green mitigation evidence (7.5-UNIT-001/002, 7.5-I01, 7.5-COMP-001, E7-JOURNEY-001).

## Restore plan (consume the proven seams; zero forks; consume-arms ride the 7.1 queue)

Restore is ONE mechanism: validate the file behind the locked envelope, gate on the count delta, replace inside one transaction, enqueue the final snapshot. Consumed seams (all verified at base HEAD; consumed as-is, never re-declared):

- **The envelope + version set:** `SNAPSHOT_FORMAT_ID`/`SNAPSHOT_FORMAT_VERSION` = `"forgetfuldrinker-backup"`/`1` (`apps/mobile/src/services/backup/serializer.ts` L20/L23) — the app's explicit supported-version set is EXACTLY {1}; `isAppOwnedSnapshotText` (L129) is the format discriminator ONLY (it checks the envelope id, never the version — version validation is 7.5's, per the root ownership record). The SAME envelope 7.1 serializes is what 7.5 validates behind Zod (test-design contract 2 — a forked shape or drifted key order is a strategy violation). The validation decision module is NEW and pure: `apps/mobile/src/services/backup/restore-decisions.ts` (copy-free/store-free/RN-free/IO-free; Node-lane testable) — parse + Zod schema + version-set check + count ≥ 0 + count == actual + unique ids + taxonomy-preserved; every invalid arm emits the `ERR_RESTORE_INVALID` decision with the frozen reason; a valid arm emits the validated record (entries + `exportedAt` + record-owned meta) plus the {m} = current-catalog count + {n} = file count + {date} = `exportedAt` count-delta composition for the gate. Fail-closed `TypeError` on structurally malformed decision inputs (the house conventions).
- **The record-owned meta read:** `readRecordOwnedSnapshotMeta` (serializer.ts L55) — exact-"1" sentinels; device-local keys REJECTED fail-closed so a miswired snapshot can never leak. Restore REPLACES record-owned meta with the record: the device's record-owned meta becomes EXACTLY the snapshot's record-owned set (today exactly the FR-34 `milestone_backup_suggestion_dismissed` flag — founder-ruled 2026-08-05; an absent flag in the snapshot = the restored record's truth, mirroring a record predating the dismissal). Device-local keys NEVER travel and are NEVER replaced: `backup_folder_reference` (the folder configuration survives restore — 7.1's write owns it), `backup_last_timestamp` (refreshed ONLY by the engine's committed snapshot-write bookkeeping — the post-restore fresh snapshot's bookkeeping refreshes it; restore never writes the timestamp directly, never a second timestamp writer), `backup_auto_configured` (E7/7.1 owns the write; 5.5 reads only), `taxonomy_versions`/`first_open_done` (restore-onto-new-phone re-derives — schema.ts L18 authority). The record-owned meta write rides `StoreRuntime.meta` DIRECT PK upserts outside any transaction (the standing meta rule — 7.1/5.5 precedent); the replace transaction covers `entries` + the draft singleton ONLY.
- **The replace transaction:** ONE guarded FIFO transaction on `StoreRuntime.writeQueue` via a NEW `apps/mobile/src/data/restore-replace.ts` — the byte-identical `entry-write.ts`/`entry-update.ts` guarded-window discipline (BEGIN → DELETE all entries → INSERT the validated entries with their STORED `logged_at`/`activity_at` verbatim → DELETE the draft singleton row → COMMIT; best-effort ROLLBACK that never masks the original error; a BEGIN failure has nothing to clean) — replace-NEVER-merge, founder-ruled 2026-08-02; statement builder is pure (schema-shipped `entries` columns only, identity/typed columns per the 3.9 INSERT precedent; no schema/migration change). The draft singleton delete rides the same transaction so a 3.8-scheduler pending payload can never resurrect a cleared row; the 3.8 draft-session interplay (a mounted capture page's session-scoped suppression/re-arm) is E7-R12's recorded interplay row — the restore discard is session-external, the capture session's pending deliver-or-cancel probe consults the row state at ITS run time (the state-transition gate owns the exact modeling).
- **The drain-before-replace + final-write ordering:** `getSnapshotWriterRuntime()` (`writer-runtime.ts` — the header comment ALREADY names 7.5's "pre-restore quiescence") is THE instance; the queue contract (`queue.ts`) has NO drain surface today and the root contract holds "the queue contract stays compatible with its drain, no drain consumer" — 7.5 adds the ADDITIVE drain/quiescence seam on the CONSUMED core (e.g. enqueue a sentinel request and await its settle — the queued job reads at ITS run time; the EXACT seam is bound by the state-transition table step; never a fresh factory, never a second writer path, never a re-derivation of T-Q semantics). The post-restore fresh snapshot (if `backup_folder_reference` resolves a configured folder) is enqueued into the SAME instance as the restore flow's FINAL write (7.2's TIMESTAMP-ONLY bookkeeping shape with `folderReference: null` — never the setup shape; ports bound PER ENQUEUE) so the straggler-revert property (ARCH L113) holds; a post-restore snapshot WRITE failure is the 7.2 silence family (no surface, retried at the next save — FR-43).
- **The store FIFO single-writer lock:** the replace transaction rides THE `StoreRuntime.writeQueue` — capture/edit saves and draft-persist writes naturally queue behind it (the block arm of ARCH L113) and restore's replace queues behind an in-flight save before it starts; no save is ever blocked by validation (validation is pre-write and store-free) and no save fails because of restore work. The founder-ruled queue-behind-tap semantics (PRD L612) are the UX face of this: taps never disable; in-flight write actions stay inert; an entry-point tap during an in-flight write queues behind it with a spinner on the tapped control.
- **Sibling consumers, NOT touched:** 7.1's engine core (`queue.ts` T-Q machine, `atomicity.ts`, `round-trip.ts`, `ownership.ts`, `setup-decisions.ts`, `setup-state.ts`, `ports.ts`, `platform.ts`), 7.2's auto path (`auto-snapshot.ts`/`auto-backup-decisions.ts`), 7.3's change-folder flow, 7.4's export modules, `backup-read.ts`'s locked shape, the byte-frozen `CATALOG_SELECT`/`palate-read.ts`, the RQ-4.1 machinery, `packages/domain`.

## DURABILITY/CONCURRENCY gate (readiness obligation — recorded, NOT authored in this step)

Restore is the epic's densest, concurrency-heaviest story (test-design L99: all four story tags active; L190: consume-arms ride the 7.1 queue). **Per the standing readiness contract, a full state-transition table is REQUIRED before any durability/concurrency ATDD red scaffold is executed and before any coding starts.** The orchestrator authors it as the dedicated companion (the 7-3/7-4 readiness-map/transition-table companion pattern). REQUIRED modeling scope (this story's binding input to that step):

1. **Lifecycle:** entry (the restore control tapped in any settings state) → picker → validation states (validating / valid / each invalid arm) → confirmation gate (Restore / Cancel) → drain-before-replace quiescence → the replace transaction (rollback arm included) → draft discard → record-owned meta replacement → success/failure/cancel overlay arms → post-restore snapshot enqueue as the FINAL write.
2. **Queue-drain interaction:** the snapshot-writer quiescence seam against T-Q1…T-Q7 (in-flight + queued drained before the replace; the post-restore enqueue coalesces per T-Q6; ports-per-enqueue; the 7.2 silence family for a post-restore write failure).
3. **Single-writer-lock interaction with capture/edit saves and draft-persist:** both directions of the store FIFO (an in-flight save settles before the replace starts; a save/draft-persist during the replace queues behind it), the "block or abort" wording of ARCH L113 resolved at the FIFO-serialization seam, and the founder-ruled no-disable queue-behind-tap semantics (PRD L612) as the UX arm of the same rows.
4. **The 3.8/3.9 draft interplay (E7-R12):** the restore discard is session-external to any mounted capture page — a pending scheduled payload and its ≤500 ms scheduler must never resurrect the cleared singleton (the 3.8 discard-suppression class, restore as a NEW clearing authority); interplay with `DraftRuntime.suppressForSave()`/`discardDraft()`/`beginDraftSession()` session scoping; the FAILED-restore arm owns the draft-preserved-vs-discarded row (the discard belongs to the CONFIRMED record).
5. **No-disable semantics:** entry-point controls (Restore, Change folder) NEVER disabled in ANY state incl. State E and the C/D overlays; inert write actions; spinner-on-invoked + spinner-on-tapped control; polite live-region announcements per overlay.

Recorded as a readiness obligation — the table step must complete and the orchestrator must bind its rows before 7.5-UNIT-002/7.5-I01 arms are executed.

## Page-level arms (all inside `settings.tsx` section 3's RESTORE portion; sections 1/2/4 boundaries unchanged)

- **The `Restore from backup` control** (OBJ-5.1-09): DS `cta-button` page-action SECONDARY, "identical styling, `space-sm` below export (peer actions, one cluster)" — rendered in EVERY state (A/B/E/C/D-overlays) at the FIXED position, NEVER hidden/disabled (FR-47/AC1; the 7.4 secondary treatment already exists — no `packages/ui-native` edit expected). The `OUT_OF_SCOPE_LABELS` negative in `settings.render.test.tsx` (L195) gains the SANCTIONED 7.5 re-pin (explicit reason: the restore bytes become the sanctioned section-3 RESTORE surface; section 4 + the 7.6 inventory stay never-rendering) — the C01-7 census's recorded re-pin site.
- **Tap → OS document picker → validate entirely pre-write:** the ONE production file importing `expo-document-picker` (DEFERRED dynamic-import discipline — the 7.4 `shareSnapshotFileViaOS` pattern; Node/render lanes never load it); a CANCELED picker is the silent no-op BEFORE any read/write (UX-DR8). Validation is store-free and write-free — the store is consulted ONLY for the gate's {m} count (a read, never a write) after the file validates.
- **The confirmation gate** (frozen verbatim copy from epics/PRD — "Replace your current record?" / "This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded." + [Restore] [Cancel]): [Restore] commits the restore flow; [Cancel] (or a canceled gate) changes nothing and says nothing. An empty backup ({n} = 0) is VALID — the count delta makes its consequence explicit.
- **State C — success overlay** (OBJ-5.1-12): "✓ Record restored" / "{n} entries restored" (n = post-restore DB count — proof, never a file echo) / "Backup from {date}" / [View my catalog] → `/(tabs)/catalog` (restored catalog loaded). C/D are TEMPORARY overlays replacing sections 2–3, exiting via the primary button or header back.
- **State D — invalid overlay** (OBJ-5.1-14): "Couldn't restore" / the plain reason / "Your current record was not changed." (the SEEDED `errorRestoreInvalidSentence` cell — consumed, never re-declared) / [Try another file] re-opens the picker. Zero writes in every invalid arm; "the pre-restore Record is guaranteed untouched — and stays untouched until the confirmation gate is explicitly accepted" (PRD L610).
- **During a restore run:** spinner on the invoked control (label replaced, accessible name persists), other write actions inert, page single-operation for write actions (State E semantics per spec L198/L211); entry-point controls NEVER disabled — a tap queues behind the in-flight write, spinner on the tapped control (PRD L612 founder ruling). ONE polite live-region announcement composing the frozen overlay cells per outcome (the 7.1 status-row composed-announcement precedent); no announcement on render.
- **Page display commits ride the epoch/`cancelled` stale-suppression pattern** (the 7.1/7.3/7.4 precedent); leaving the page does NOT cancel an in-flight restore (the process-level writer/runtime instances coalesce, never race).
- **Zero telemetry / zero nag:** restore is a user-initiated ACTION — never registered with the zero-nag gate (the registry stays EXACTLY its recorded entries); the three entry paths are EXISTING surfaces (the 2.1 ⚙ door, the 5.5 milestone CTA, the 2.1 `catalogEmptyRestoreLink` link — the SEEDED cell L80 consumed, never re-declared) pushing `/settings` with NO params; nothing app-side records the restore or its outcome.
- **`ERR_*` vocabulary boundary:** `ERR_RESTORE_INVALID` is ALREADY a locked vocabulary member (project-context L56 — the seven-code set is unchanged, nothing joins). Its surface is EXACTLY ONE State D panel (NFR-9 one-code-per-surface); codes never user-visible; no new code and no second surface for an existing one.

## Frozen-copy plan (additive cells; TEXT frozen from epics/PRD verbatim + page-spec 5.1 copy table)

| Planned key (DEV finalizes the key, never the TEXT) | TEXT (frozen) | Source |
|---|---|---|
| `settingsRestoreCtaLabel` | `Restore from backup` | epics AC/FR-47; spec L181/OBJ-5.1-09 |
| `settingsRestoreGateTitle` | `Replace your current record?` | epics L1346/PRD L607 (post-audit amendment #1, gate copy joins the frozen 5.1 table) |
| `settingsRestoreGateBody` | `This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded.` | epics L1346/PRD L607 — byte-exact; {m}/{n}/{date} placeholders |
| `settingsRestoreGateConfirmLabel` | `Restore` | epics L1346/PRD L607 |
| `settingsRestoreGateCancelLabel` | `Cancel` | epics L1346/PRD L607 |
| `settingsRestoreSuccessTitle` | `✓ Record restored` | spec L262/OBJ-5.1-12 |
| `settingsRestoreSuccessProof` | `{n} entries restored` | epics L1346 (n = post-restore DB count)/spec OBJ-5.1-12 |
| `settingsRestoreSuccessBackupDate` | `Backup from {date}` | epics L1346/spec OBJ-5.1-12 |
| `settingsRestoreViewCatalogLabel` | `View my catalog` | spec L262/OBJ-5.1-13 |
| `settingsRestoreFailureTitle` | `Couldn't restore` | spec L262/OBJ-5.1-14 |
| `settingsRestoreFailureReason` | `This file isn't a valid backup, or it's from an older app version.` | spec L262/OBJ-5.1-14 |
| `settingsRestoreFailureVersionReason` | `This backup was made by a different version of the app.` | epics L1346/PRD L604 — the founder-ruled version-mismatch plain reason |
| `settingsRestoreTryAnotherLabel` | `Try another file` | spec L262/OBJ-5.1-15 |
| CONSUMED (existing, never re-declared) | `errorRestoreInvalidSentence` ("Your current record was not changed." — en.ts L419 SEEDED) · `catalogEmptyRestoreLink` (en.ts L80 SEEDED) | en.ts ownership-split header (L18: `ERR_RESTORE_INVALID → errorRestoreInvalidSentence`) |

**Recorded composition obligation for DEV:** the State D panel composes from the frozen OBJ-5.1-14 cells while the version-mismatch arm carries the founder-ruled plain reason — the exact composition (generic reason vs the version-specific reason riding the same panel) must be resolved per the frozen copy table + the founder ruling, with the version-reason byte-pinned and surface-owned by the version-set arm of `restore-decisions.ts`. Byte-pinned in `strings/content.test.ts` (CPIN-7.1a/b → CPIN-7.5a/b): byte-exact, distinct, exactly-once, no digit tokens ({m}/{n}/{date} are placeholders — the digit-token gate sees no digit TOKEN in user-facing copy), consumed-cells guard; no duplicate/reworded existing cell; NFR-9 one-cell-per-surface.

## Readiness gates (verdicts recorded at creation)

1. **Acceptance coverage — PASS.** The epics.md AC block (L1350–1361) is carried verbatim above with the requirements-grounded (L1346) and interleave (L1348) rows verbatim. AC1 → 7.5-COMP-001 (the entry-point render matrix incl. overlays + the three-path identical-behavior arms; FR-47's two testable consequences both covered). AC2 → 7.5-UNIT-001/003 (validate-before-touch + Zod corpus), 7.5-UNIT-002 + 7.5-I01 (drain + one-transaction replace + rollback + draft + meta + timestamps + success proof + final-write ordering), 7.5-COMP-001 (gate copy, invalid/cancel/single-op/queue-behind arms), E7-JOURNEY-001. NFR-14's taxonomy-preserved arm rides 7.5-UNIT-003.
2. **Dependencies/eligibility — PASS.** `epic-7: in-progress` (sprint L331; unchanged). 7-1/7-2/7-3/7-4 all `done` (L332–335) — the consumed engine + envelope + read seam + writer singleton are 7.1's verified surfaces; the settings page family landed through 7.3/7.4 is the mount surface; 7.4's record carries the export/restore boundary (restore NEVER rendered at 7.4 — the OUT_OF_SCOPE_LABELS negative is 7.5's sanctioned re-pin site).
3. **Change surface — PASS.** Expected files: `apps/mobile/app/settings.tsx` (808 L, size-watch — section 3 gains the RESTORE surface + overlay arms), `apps/mobile/src/strings/en.ts` (471 L — additive restore cells), `apps/mobile/src/strings/content.test.ts` (1050 L — CPIN-7.5a/b), NEW `apps/mobile/src/services/backup/restore-decisions.ts` (pure validation/gate decisions) + NEW `apps/mobile/src/services/backup/restore-flow.ts` (composition/adapter; the single deferred expo-document-picker import site) + NEW `apps/mobile/src/data/restore-replace.ts` (the guarded replace data seam), `apps/mobile/src/services/backup/queue.ts` or `writer-runtime.ts` (ADDITIVE drain/quiescence seam on the consumed core — the additive-widening convention; T-Q proofs byte-green), `apps/mobile/app/settings.render.test.tsx` (the sanctioned OUT_OF_SCOPE_LABELS re-pin + new arms), tests beside each seam, `apps/mobile/package.json` + `pnpm-lock.yaml` (expo-document-picker). NO engine-core edits beyond the additive drain seam; NO schema/migration change; NO new ERR code; no 7.2/7.3/7.4 path touches; `backup-read.ts`/`CATALOG_SELECT`/`palate-read.ts` shapes untouched.
4. **Independent failure modes + evidence cost — PASS (arms enumerated).** (a) Version outside the set → ERR_RESTORE_INVALID + the frozen version reason, ZERO writes. (b) Parse fail/Zod fail/count mismatch/id duplicate → the SAME invalid arm, ZERO writes, store byte-identical (7.5-I01). (c) Canceled picker → silent. (d) Canceled gate → silent. (e) Mid-transaction injected failure → rollback, pre-restore catalog intact, draft preserved (not discarded by a FAILED replace — the discard belongs to the CONFIRMED record; the state-transition gate owns the failed-restore-draft arm). (f) In-flight save during the replace → FIFO queue-behind. (g) Snapshot writer racing the replace → drained first; a straggler can never revert. (h) Post-restore snapshot write failure → the 7.2 silence family. (i) Taps during State E → inert; entry-point taps → queue-behind, never disabled. (j) Empty backup → valid, gate shows the explicit consequence. Evidence cost: Node + real-SQLite + render lanes through the truncated wrappers; device document-picker presentation, native AT, spoken output, and representative-ARM stay pending/no-claim.
5. **Scope-growth check — PASS (oversized — readiness-map companion REQUIRED).** 7.5 is the epic's concurrency-heaviest story; the standing readiness contract (oversized concurrency-heavy work → readiness split with reviewed AC/dependency mapping) makes the orchestrator-authored state-transition table + readiness map the REQUIRED companion before ATDD/coding. THIS step records the obligation and the required modeling scope; it does NOT author the table.
6. **State-transition table — REQUIRED (`concurrency=true`), NOT authored in this step.** Recorded above (the `## DURABILITY/CONCURRENCY gate` section with the five required modeling scopes); durability/concurrency ATDD and coding must not start before the table is authored and its rows bound.
7. **Boundaries 7.5 ↔ 7.1/7.2/7.3/7.4/7.6 — PASS.** 7.5 does NOT own: the engine internals (7.1's, consumed through the additive drain seam only), the auto path (7.2's), the change-folder flow (7.3's), export (7.4's), the full settings page assembly + FR-49 inventory + section 4 About (7.6's — section 4 NEVER renders at 7.5). Out-of-scope violations are story-boundary failures.
8. **Frozen-copy discipline — PASS.** The additive-cells table above (TEXT byte-frozen from epics/PRD L1346 + the 5.1 copy table L262; suggested keys listed — the implementer finalizes the key, never the TEXT), each additive DISTINCT key (NFR-9), byte-pinned in `strings/content.test.ts`, no digit tokens, no duplicate/reworded existing cell; SEEDED cells consumed not re-declared; the version-reason composition obligation recorded; the composed announcements reuse the frozen overlay cells (no separate announcement copy).
9. **Interleave contract — PASS (obligation recorded).** TEA ATDD red scaffolds BEFORE DEV covering the four epics.md-named families: **validate-before-touch**, **transactional-rollback**, **count-delta-gate**, and **invalid-file**; each executed ≥1 time through the truncated wrappers and observed FAILING before implementation — never carried committed-but-never-executed (standing record convention).
10. **Cheap structure checks — PASS.** Sizes at base HEAD 6d1aa88: `settings.tsx` 808, `en.ts` 471, `content.test.ts` 1050, `queue.ts` 120, `writer-runtime.ts` 32, `serializer.ts` 139, `auto-snapshot.ts` 260, `backup-read.ts` 150, `entry-update.ts` 222, `package.json` 45. `expo-document-picker` ABSENT from `package.json` + `pnpm-lock.yaml` (verified). Expected growth: `settings.tsx` +~120–200 (size-watch, no standing gate); en.ts +~12 lines; content.test.ts +pin block; NEW restore modules + tests; queue/writer-runtime +the additive seam. Module boundaries: services never render; pure decision modules are copy-free/store-free/RN-free (Node-lane testable); exactly ONE production file imports expo-document-picker; no test wrappers run in THIS creation task (no behavioral surface exists yet; no receipt).

## Sequence-defect rule (binding)

Adding `expo-document-picker` (NOT currently installed — verified absent from `apps/mobile/package.json` and `pnpm-lock.yaml` at base HEAD) changes `pnpm-lock.yaml`, which triggers the sequence-defect rule (root AGENTS.md): the OpenVEX re-baseline MUST happen in the SAME wave as the lock entry, BEFORE tree-keyed devcontainer certification is requested (the 7.4 `security/dependency-change-story7-4.json` receipt precedent). **Explicit implementation obligation.** Resolve the version SDK-aligned exactly as 7.4 resolved `expo-sharing@57.0.11`: from the local `expo@57.0.12` `bundledNativeModules` resolution, exact pin (never a tilde range — the 7-day release-age policy check at resolution), with the OS-document-picker constitution check: the picker is an OS-owned outward path (project-context L47 — "Only outward paths are OS-owned: share sheet, save sheet, document/folder pickers, `mailto:`") so the offline-always constitution and the static network-ban gate stay green (the picker is OS transport, not a network client), and the store privacy labels stay literally true. There is no RN-core document-pick equivalent (no justified deviation from ARCH §5's OS-picker restore path).

## Tasks / Subtasks

- [x] Task 1 — State-transition table companion (readiness obligation, BEFORE ATDD/coding; AC: all)
  - [x] The orchestrator authors the 7.5 state-transition table over the five required modeling scopes recorded in the gate section; rows bound before 7.5-UNIT-002/7.5-I01 execute.
- [x] Task 2 — TEA ATDD red scaffolds FIRST (AC: 1, 2; interleave contract)
  - [x] Red families: validate-before-touch, transactional-rollback, count-delta-gate, invalid-file — execute each ≥1 time through the truncated wrappers and observe FAILING before implementation.
- [x] Task 3 — Validation decision module (AC: 2)
  - [x] `restore-decisions.ts`: parse + Zod envelope + version-set {1} + count ≥ 0 + count == actual + unique ids + taxonomy-preserved; every invalid arm → the ERR_RESTORE_INVALID decision (frozen reason incl. the version arm); valid arm → validated record + the count-delta gate composition; {n}=0 valid; fail-closed on malformed inputs; Node-lane tested (7.5-UNIT-001/003).
- [x] Task 4 — Replace transaction + quiescence (AC: 2)
  - [x] `restore-replace.ts`: the guarded-window FIFO discipline (BEGIN → DELETE entries → INSERT stored-timestamp verbatim → DELETE draft singleton → COMMIT; best-effort ROLLBACK); record-owned meta replacement rides direct meta upserts outside the transaction.
  - [x] The ADDITIVE drain/quiescence seam on `getSnapshotWriterRuntime()` (T-Q consumed, never re-derived; in-flight + queued drained BEFORE the replace) and the post-restore snapshot enqueued as the FINAL write (7.2's timestamp-only shape; ports per enqueue).
- [x] Task 5 — Settings section 3 RESTORE surface (AC: 1, 2)
  - [x] The always-present fixed-position never-disabled control over State A/B/E + the gate + the State C success overlay (post-restore-DB-count proof) + the State D invalid overlay ([Try another file] re-opens the picker) + canceled arms silent + the single-operation/queue-behind-tap/no-disable semantics + the composed polite announcements + the OUT_OF_SCOPE_LABELS sanctioned re-pin.
- [x] Task 6 — Frozen copy + entry-path verification (AC: 1, 2)
  - [x] The additive `en.ts` cells byte-pinned (CPIN-7.5a/b); SEEDED cells consumed; existing CPINs byte-green; the version-reason composition resolved per the copy table + founder ruling.
  - [x] The three-entry-path identical-behavior arms (the EXISTING no-param `/settings` surfaces; no new route params/serializer).
- [x] Task 7 — Dependency + terminal verification + lifecycle (AC: all)
  - [x] Add `expo-document-picker` SDK-aligned; OpenVEX re-baseline SAME-WAVE with the lockfile entry (BEFORE tree-keyed certification); the source-security/network-ban surfaces stay green.
  - [x] Terminal lint/typecheck/format per chain; Node + real-SQLite + render lanes green with positive authoritative totals; gates: externalized-strings, zero-nag (registry unchanged), network-ban; the 7.5-I01 real-store rollback/drain/meta arms green; E7-R01 mitigation evidence complete.
  - [x] No device lane claimed: OS document-picker presentation, native AT, spoken output, representative-ARM stay pending/no-claim. Story file Status → done is stamped at MERGE close; sprint-status transitions after ready-for-dev are the orchestrator's.

## Dev Notes

### Verified repo facts (read before writing — do not re-derive)

- `apps/mobile/src/services/backup/queue.ts` (120 L): `createSnapshotWriterCore` — T-Q1 (idle→run, only one run), T-Q6 (≤1 queued follow-up; a request while one is queued COALESCES), run-time settle for every waiting caller; `SnapshotWriterCore.enqueue(ports, request)` is the ONLY surface — NO drain API exists (7.5 adds the additive quiescence seam; the root contract holds "the queue contract stays compatible with its drain, no drain consumer").
- `apps/mobile/src/services/backup/writer-runtime.ts` (32 L): `getSnapshotWriterRuntime()`/`setSnapshotWriterRuntime()` — THE process-level writer; the header comment already names 7.5: "7.2's post-save automation and 7.5's pre-restore quiescence ride the same instance".
- `apps/mobile/src/services/backup/serializer.ts` (139 L): `SNAPSHOT_FORMAT_ID` L20, `SNAPSHOT_FORMAT_VERSION` L23 (=1 — the supported set is EXACTLY {1}), `readRecordOwnedSnapshotMeta` L55 (exact-"1" sentinels; device-local keys rejected), `isAppOwnedSnapshotText` L129 (envelope-id discriminator ONLY — version validation is 7.5's).
- `apps/mobile/src/data/schema.ts` L18 — the meta-key ownership comment (the pinned authority): record-owned keys travel; device-local keys (`backup_folder_reference`, `backup_last_timestamp`, `backup_auto_configured`, `taxonomy_versions`, `first_open_done`) never travel and restore-onto-new-phone re-derives.
- `apps/mobile/src/data/connection.ts` L196–203: `StoreRuntime { database, meta, writeQueue }`; `writer.ts` is the store FIFO (NOT the snapshot queue) — the replace transaction rides the FIFO, the snapshot machinery rides the writer queue.
- `apps/mobile/src/data/entry-update.ts` (222 L) / `entry-write.ts`: the guarded-window/rollback/held/probe discipline 7.5's `restore-replace.ts` reuses byte-equivalent (never the draft coupling).
- `apps/mobile/src/strings/en.ts` (471 L): L18 ownership-split header maps `ERR_RESTORE_INVALID → errorRestoreInvalidSentence` (L419 SEEDED: "Your current record was not changed."); L80 `catalogEmptyRestoreLink` SEEDED (2.1); the 7.1/7.3/7.4 E7-owned cells L442–471 (byte-frozen). `content.test.ts` (1050 L): CPIN-7.1a/b/7.3a/b/7.4a/b — 7.5 appends CPIN-7.5a/b in the same shape.
- `apps/mobile/app/settings.tsx` (808 L post-7.4): section 3 EXPORT landed; the restore surface mounts into section 3; `apps/mobile/app/settings.render.test.tsx` L195 `OUT_OF_SCOPE_LABELS = ["Restore from backup"]` + L480 the C01-7 re-pin chain — the SANCTIONED 7.5 re-pin sites (explicit reasons; sections 1/4 + the 7.6 inventory stay never-rendering).
- `apps/mobile/src/data/milestone-suggestion.ts` L37/L40: `MILESTONE_DISMISSAL_META_KEY = "milestone_backup_suggestion_dismissed"` (record-owned — travels), `BACKUP_SUPPRESSION_META_KEY = "backup_auto_configured"` (device-local — 5.5 reads only, E7 owns the write). The FR-34 flag's restore journey: the snapshot's record-owned set REPLACES the device's (absent flag = the restored record's truth).
- `apps/mobile/package.json` L24: `"expo-file-system": "57.0.2"`; `expo-sharing@57.0.11` (7.4); `expo-document-picker` ABSENT (package.json + pnpm-lock verified at base HEAD).
- UX spec 5.1 (`design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md`): L9 (the gate amendment ruling) · L117/OBJ-5.1-09 ("Always") · L136–144 (the 09/12/13/14/15 registry) · L181–182 (the restore spec: picker → validate entirely before any write → gate → confirm/invalid/cancel arms; stored timestamps kept) · L190–211 (States C/D temporary overlays replacing sections 2–3; E spinner-on-invoked; "restore (09) — default, pressed, never disabled"; panels gentle fade-in) · L203–206 (the pending deep-link amendments) · L262 (the frozen copy table).

### Binding design decisions (readiness, committed at HEAD)

- **Consume, never fork:** one envelope (7.1's serializer + Zod behind it), one meta reader, one writer instance (the additive drain seam only), one FIFO discipline, one guarded-transaction pattern (3.9/4.8's). No restore-specific engine module beyond the thin validation/replacement/flow modules.
- **Validate ENTIRELY before any write is structural:** `restore-decisions.ts` performs ZERO writes (store-free/IO-free); the only store consult before the gate is the {m} count READ; the pre-restore record is untouched until the gate is explicitly accepted (PRD L610).
- **Replace-never-merge as ONE transaction:** entries + draft singleton inside the transaction; record-owned meta rides direct meta upserts OUTSIDE it (the standing meta rule); device-local keys never touched; restored entries keep their stored `logged_at`/`activity_at` verbatim.
- **The success proof is the post-restore DATABASE count:** never a file echo — read after the replace commits and before the snapshot enqueue.
- **The drain-before-replace ordering is T-Q-consumed:** quiescence BEFORE the replace; the post-restore snapshot is the flow's FINAL write; a post-restore write failure is silent (FR-43) and retried at the next save.
- **No-disable is founder-ruled:** entry-point controls NEVER disabled in ANY state incl. State E and overlays; in-flight write actions inert; a tapped entry-point control queues behind with a spinner (PRD L612).
- **Zero telemetry, zero nag:** nothing app-side records the restore or its outcome; the control is never registered with the zero-nag gate; the three entry paths ride EXISTING `/settings` surfaces with no params.
- **Purity:** `restore-decisions.ts` is copy-free/store-free/RN-free/IO-free (Node-lane testable); the flow/replace modules take everything injected (the composition root binds the singletons, the 7.2/7.4 adapter precedent); the single expo-document-picker binding lives in ONE production file as a DEFERRED dynamic import.

### Failure modes watch list

- Any write before the gate is accepted (a validation partial write, a gate-accepted-only-arm violation) — E7-R01's catastrophic class.
- Validation through a FORKED shape (anything but 7.1's envelope behind Zod) or version acceptance outside the explicit set — E7-R07.
- A merged instead of replaced record; timestamps re-composed instead of stored-verbatim; the FR-34 flag NOT traveling or device-local keys leaking into record-owned replacement — E7-R12.
- A snapshot writer settling AFTER the replace (quiescence skipped or the post-restore enqueue racing it) — the straggler-revert hazard E7-R01.
- A save/draft-persist failed or surface-broken by restore work; a resurrected draft singleton (the 3.8 scheduler interplay unmodeled) — E7-R12.
- A disabled/hidden restore control in any state; divergent three-path behavior; a second loading state/toast; queue-behind degraded to disabled — E7-R10.
- An error surface on a canceled picker/gate; an `ERR_*` code rendered; a second surface for `ERR_RESTORE_INVALID` — E7-R06/NFR-9.
- Re-declaring SEEDED cells or a reworded frozen cell; a digit token in user-facing copy; a zero-nag registry edit; touching `.github/workflows/` (owner-approved pause); touching RQ-4.1 machinery; widening any byte-frozen seam; rendering section 4 (7.6's).

### Testing requirements

- Node lane (`scripts/dev/test-unit.sh --filter=mobile`): the validation decision arms (7.5-UNIT-001 + 7.5-UNIT-003 over the version-tagged fixture corpora: supported, unsupported/newer, malformed, count/id-mismatch, {n}=0, taxonomy-id shapes — test-design L135), the drain/quiescence + final-write ordering arms (7.5-UNIT-002 node arms over port doubles — consume, never re-derive T-Q).
- Real-store lane (7.5-I01): real migrated SQLite — the rollback probe (injected mid-transaction failure rolls back with the catalog intact), drain-before-replace over the real writer, the FR-34 flag interplay, the draft singleton discard, byte-identical store on invalid files.
- Render lane (`scripts/dev/test-unit.sh --render --filter=mobile`): 7.5-COMP-001 — the entry-point render matrix in every state incl. overlays (never disabled), three-path identical arms, frozen gate/success/invalid copy arms, canceled arms silent, the composed announcements, queue-behind-tap spinner semantics, the OUT_OF_SCOPE_LABELS sanctioned re-pin.
- The byte-frozen seams (queue T-Q proofs, serializer envelope, backup-read, C01-7 census chain, existing CPINs) stay byte-green or explicit sanctioned re-pins; `scripts/dev/test-e2e.sh smoke` after the app-surface change (regression sanity only).

### Previous story intelligence (7.1–7.4, done)

- 7.1: the locked envelope + `isAppOwnedSnapshotText` are the format authority; `readRecordOwnedSnapshotMeta` is the record-owned reader; the T-Q table is the proven-once spine (7.5 asserts drain + final-write ordering as consume-arms); the wave-1 bookkeeping order and epoch/re-entry-guard mechanics are proven page patterns; `backup-read.ts` is the dedicated-read-seam precedent (restore VALIDATES files, never re-reads through the Catalog paths).
- 7.2: the FIFO-serialization wave-1 record is the replace transaction's binding class (C01-6/I01-6 phantom-row pattern); the silence family (FR-43) is the template for the post-restore snapshot-failure arm; the enqueue adapter's timestamp-only shape is the FINAL-write request shape.
- 7.3: page-level-arms-over-new-abstractions; the sanctioned re-pin discipline; `last_updated` at creation preserved per task contract.
- 7.4: the single-importer deferred-dynamic-import discipline; the CPIN shape; the dependency wave receipt pattern (`security/dependency-change-story7-4.json`); the additive cta-button secondary already exists — restore consumes it UNMODIFIED.
- House patterns: pure decision modules beside consumers with Node-lane tests; additive cells byte-pinned; guarded-window rollback arms over injected faults; size-watch without a standing gate.

### Latest tech information

Web research: NOT performed — the one new external surface (`expo-document-picker`) is architecture-approved by the OS-picker restore path (ARCH §5; the constitution's OS-owned outward-path list) and version-resolved SDK-aligned at implementation time from the local `bundledNativeModules` resolution (the Context-Resolution Hierarchy, local-first). DEV MUST verify the exact `expo-document-picker` API surface (the pick function, options shape, canceled-shape) against the INSTALLED declaration files before wiring (hierarchy rule 1).

### Project Structure Notes

- Modified: `apps/mobile/app/settings.tsx` (section 3 RESTORE surface + overlay arms), `apps/mobile/src/strings/en.ts` (additive restore cells), `apps/mobile/src/strings/content.test.ts` (CPIN-7.5a/b), `apps/mobile/app/settings.render.test.tsx` (the sanctioned re-pin + arms), `apps/mobile/src/services/backup/queue.ts`/`writer-runtime.ts` (ADDITIVE quiescence seam), `apps/mobile/package.json` + `pnpm-lock.yaml` (expo-document-picker + the same-wave OpenVEX re-baseline), tests beside each seam.
- NEW: `apps/mobile/src/services/backup/restore-decisions.ts` (pure validation/gate decisions), `apps/mobile/src/services/backup/restore-flow.ts` (composition/adapter + the single deferred expo-document-picker binding — the DEV may co-locate the binding beside `platform.ts`'s single-binding convention; exactly ONE production import site), `apps/mobile/src/data/restore-replace.ts` (the guarded replace data seam).
- NOT touched: the engine core modules beyond the additive drain seam, `auto-snapshot.ts`/`auto-backup-decisions.ts`, `change-folder-flow.ts`, `export-decisions.ts`/`manual-export.ts`, `backup-read.ts`'s locked shape, `catalog-read.ts`/`palate-read.ts`, RQ-4.1 machinery, `packages/domain`, `packages/ui-native` (the secondary treatment exists), `.github/workflows/` (owner-approved Actions pause), other worktrees, the sprint `epic-7` line, `action_items`.

### References

- [Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md L1340–1361 (Story 7.5 verbatim; whole-file sha256 fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47)]
- [Source: _bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md L594–600 (FR-47 + consequences) · L602–612 (FR-48 + consequences; L604 the founder-ruled version reason; L612 the founder-ruled FR-48 note) · L811 (the replace-with-confirmation founder ruling)]
- [Source: _bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md §5 item 6 L113 (restore: validate-before-touch, the gate, one transaction, the single-writer lock whole-duration, drain-before-replace, final-write enqueue)]
- [Source: design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md — L9 (the gate amendment ruling) · L117/OBJ-5.1-09 ("Always") · L136–144 (the 09/12/13/14/15 registry) · L181–182 (the restore spec) · L190–211 (States C/D/E + component states) · L203–206 (the pending deep-link amendments) · L262 (the frozen copy table)]
- [Source: _bmad-output/test-artifacts/test-design-epic-7.md — contracts 1/2/3/4 (queue spine consumed; the same envelope behind Zod; epic-wide atomicity; per-story error-arm ownership), risks E7-R01 (score 9, blocks 7.5)/R04/R06/R07/R10/R12, planned rows 7.5-UNIT-001/002/003 + 7.5-I01 + 7.5-COMP-001 + E7-JOURNEY-001 (L154–167), fixtures L135, test-levels row L190, story tags L99]
- [Source: AGENTS.md root — the "Backup engine & one-time setup contract" section (the consumed engine seams, the meta-key ownership-split authority, the queue-contract drain-compatibility clause), the zero-nag registry, the test wrappers, the sequence-defect rule, the Token-Optimized Agent Protocol]
- [Source: _bmad-output/project-context.md — the locked seven-code vocabulary (`ERR_RESTORE_INVALID` already a member), AD-5 restore rules (L76 verbatim), the OS-owned outward-path constitution, the copy-freeze/literal-truth rule (NFR-10)]
- [Source: _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-backup-engine-one-time-setup-plan.md, 7-2-automatic-snapshot-after-every-save.md, 7-3-change-folder-plain-file-format.md, 7-4-manual-export.md (previous-story records: the committed T-Q table, the wave-1 FIFO record, the re-pin/discipline patterns, the dependency receipt precedent)]

## Dev Agent Record

### Agent Model Used

Synthetic/hf:zai-org/GLM-5.3-Flash (the dispatch's frozen executor/model route; unchanged
throughout the run).

### Debug Log References

- Node lane: `scripts/dev/test-unit.sh --filter=mobile` → 681/681 (the 43 scaffold reds flipped,
  the 638 baseline passes preserved); full unit lane `scripts/dev/test-unit.sh` → 802/802.
- Render lane: `scripts/dev/test-unit.sh --render --filter=mobile` → 37 suites / 622/622 (the 13
  W45 reds flipped; W45-13 byte-green; the 7.1/7.3/7.4 freeze families byte-green).
- Terminal: `pnpm exec turbo run lint typecheck --filter=mobile` → exit 0 (biome clean, tsc clean).
- Gates: externalized-strings PASS (88 files), zero-nag PASS (registry 3 entries unchanged),
  network-ban PASS (106 files), purity PASS.
- Full evidence: `_bmad-output/test-artifacts/verification-story-7-5-implementation.md` (the
  per-lane commands, environment identity, the reds-flipped mapping, and the 14 recorded scaffold
  corrections). The pre-DEV red receipts:
  `_bmad-output/test-artifacts/atdd-checklist-7-5-restore-validate-before-touch-confirm-before-
  replace.md` + `atdd-red-story-7-5/` (Node 638 passed / 43 failed; render 609 passed / 13 failed).

### Completion Notes List

- Implementation shape (consume, never fork): NEW pure `restore-decisions.ts` (parse → the locked
  envelope behind Zod → version ∈ {SNAPSHOT_FORMAT_VERSION} with the founder-ruled version reason
  CELL REFERENCE → count ≥ 0 → count == actual → unique ids → taxonomy-preserved → the consumed
  exact-"1" record-owned selection; the {m}/{n}/{date} gate composition; fail-closed TypeErrors;
  an empty backup {n}=0 VALID). NEW `restore-replace.ts` (the entry-write/entry-update
  guarded-window discipline byte-equivalent: BEGIN → DELETE all entries → INSERT stored
  `logged_at`/`activity_at` VERBATIM → DELETE the draft singleton → COMMIT; best-effort ROLLBACK
  never masking; a BEGIN failure has nothing to clean; pure statement builders; no schema change).
  NEW `restore-flow.ts` (everything injected; the composition root binds THE singletons; the ONE
  production deferred `expo-document-picker` binding + the deferred `expo-file-system` read — the
  7.4 single-binding/deferral discipline; the `restore-replace` seam consumed through the deferred
  dynamic-import discipline so the engine core never statically imports a store module — the ST1-2
  census holds).
- The ADDITIVE quiescence seam (`drainSnapshotWriterForRestore` on `writer-runtime.ts`) is the
  bound sentinel-settle drain: ONE `{folderReference: null}` sentinel into THE
  `getSnapshotWriterRuntime()` with ports bound PER ENQUEUE; settle ⟹ quiescent; a rejected
  settle is caught and mapped QUIESCENT (settle-based, never success-based); the T-Q1…T-Q7 proofs
  stay byte-green (never a fresh factory, never a new T-Q state). The post-restore snapshot is
  the flow's FINAL write (strictly after commit+proof; unconfigured → silent end; a failed write
  = the 7.2 silence family).
- The record-owned meta EXACT-set replacement rides direct PK upserts + the ADDITIVE
  `MetaStore.delete(key)` seam OUTSIDE any transaction AFTER the commit (device-local keys never
  touched; `backup_last_timestamp` is never written by restore; a meta failure is observed +
  counted silently and never unmakes the committed restore). The session-external
  `DraftRuntime.discardDraft()` runs AFTER the commit only (the FAILED arm preserves the row AND
  the pending tail — proven over the real 3.8 machinery).
- The page: the `Restore from backup` DS cta-button page-action SECONDARY renders in EVERY state
  (A/B/State E + the gate/C/D panels) at the fixed `space-sm`-below-export position, NEVER
  disabled; the gate is the ONLY write-authorization point; the C/D panels are temporary
  overlays replacing sections 2–3 (the restore control stays beneath); during a restore run the
  page is single-operation for write actions (spinner on the invoked control, other write actions
  inert) while the entry-point taps (Restore, Change folder) queue behind with a spinner on the
  tapped control (the founder-ruled PRD L612 semantics); ONE polite live-region announcement per
  outcome composed from the frozen cells (the page announcement serializer's queue honored in the
  render arms); epoch/`cancelled` suppression; zero telemetry; never zero-nag-registered.
- Frozen copy: EXACTLY THIRTEEN additive `en.ts` cells (byte-pinned by the CPIN-7.5a/b census in
  `services/backup/structure.test.ts` — the recorded scaffold-placement correction;
  `strings/content.test.ts` byte-untouched); the SEEDED `errorRestoreInvalidSentence` +
  `catalogEmptyRestoreLink` consumed, never re-declared; the version arm owns the founder-ruled
  reason bytes. The 2.2 voice bare-label rule carries a KEY-scoped founder-frozen exception for
  the gate's [Cancel] cell (recorded in `voice.test.ts`).
- Dependency wave: `expo-document-picker@57.0.2` (SDK-57-aligned exact pin from
  expo@57.0.12's bundledNativeModules; published 2026-09-11, 11 days — the 7-day release-age
  policy SATISFIED) + `zod@3.25.76` (importer-only; already in the graph) in
  `apps/mobile/package.json`; `security/dependency-change-story7-5.json` + the OpenVEX version-6
  re-baseline (`security/project015.openvex.json` + the source-security regression assertions)
  landed in the SAME wave, BEFORE any tree-keyed certification; the X3 lockfile-parity arm
  re-baselined with the exact-hunk proof (`pnpm install --frozen-lockfile` → "Already up to
  date"); the network-ban gate stays green (the picker is OS-owned outward transport).
- 14 recorded scaffold corrections (never silent) are enumerated in the verification record —
  harness-event recording, the busy-run hold, the injected writer-port seams, the final-name
  snapshot read, the fault setter, the restored-truth intact assertions, the I45-7 de-deadlock
  (+ the REAL queued count read strengthening), the authoritative snapshot order, the render mock
  + frozen-cell swap, the voice exception, the X3/OpenVEX re-baselines, the format normalization,
  and the MetaStore.delete additive-widening ripples.
- E7-R01 mitigation evidence is complete green across 7.5-UNIT-001/002, 7.5-UNIT-003, 7.5-I01,
  and 7.5-COMP-001 (the validate-before-touch/zero-write/rollback/drain/final-write facets all
  armed green). NO device lane claimed: OS document-picker presentation, native AT, spoken
  output, and representative-ARM stay pending/no-claim; `scripts/dev/test-e2e.sh smoke` was not
  run (outside the assigned verification set; regression-sanity only, no claim).

### File List

- apps/mobile/src/services/backup/restore-decisions.ts (NEW — the pure validate-before-touch
  decision module)
- apps/mobile/src/services/backup/restore-decisions.test.ts (the committed red scaffold; arms now
  green)
- apps/mobile/src/data/restore-replace.ts (NEW — the ONE guarded FIFO replace transaction)
- apps/mobile/src/services/backup/restore-flow.ts (NEW — the orchestration adapter + the single
  deferred expo-document-picker/expo-file-system bindings)
- apps/mobile/src/services/backup/restore-flow.test.ts (the committed red scaffold; the recorded
  harness corrections; arms now green)
- apps/mobile/src/services/backup/restore-sqlite.test.ts (the committed red scaffold; the recorded
  harness corrections; arms now green)
- apps/mobile/src/services/backup/writer-runtime.ts (ADDITIVE `drainSnapshotWriterForRestore`)
- apps/mobile/src/data/meta.ts (ADDITIVE `MetaStore.delete`)
- apps/mobile/src/services/backup/structure.test.ts (the CPIN-7.5a/b census arms now green; biome
  format normalization)
- apps/mobile/src/strings/en.ts (the THIRTEEN additive restore cells)
- apps/mobile/src/strings/voice.test.ts (the KEY-scoped founder-frozen gate-cancel exception)
- apps/mobile/app/settings.tsx (the section-3 RESTORE surface + the page arms)
- apps/mobile/app/settings.render.test.tsx (the W45 arms bound: the restore-flow mock, the frozen
  cells, the DEV-binding carries)
- apps/mobile/package.json (expo-document-picker@57.0.2 + zod@3.25.76)
- pnpm-lock.yaml (the sanctioned dependency wave)
- apps/mobile/src/navigation/wiring-lockfile.test.ts (the X3 re-baseline)
- security/dependency-change-story7-5.json (NEW — the sequence-defect receipt)
- security/project015.openvex.json (the version-6 re-baseline)
- scripts/tests/source-security-regression.test.cjs (the version-6 assertions)
- apps/mobile/app/_layout.tsx, apps/mobile/src/navigation/boot.ts (the additive delete routing
  through the boot meta seam)
- apps/mobile/src/navigation/boot.test.ts, apps/mobile/src/navigation/first-open.test.ts,
  apps/mobile/src/data/milestone-suggestion.atdd.test.ts,
  apps/mobile/src/data/milestone-suggestion-sqlite.atdd.test.ts,
  apps/mobile/src/data/backup-read.test.ts, packages/test-utils/src/store-harness.ts (the
  MetaStore.delete additive-widening ripples across the structural doubles)
- _bmad-output/test-artifacts/verification-story-7-5-implementation.md (NEW — this story's
  implementation verification record)

### Change Log

- 2026-09-22 — Story context created by canonical bmad-create-story (ultimate context engine analysis completed — comprehensive developer guide created); sprint-status `7-5-restore-validate-before-touch-confirm-before-replace: backlog → ready-for-dev` (single-line edit; `last_updated` updated to 2026-09-22T18:48Z per the task contract).
- 2026-09-22 — Story 7.5 implemented by the DEV leaf on the story worktree branch: the
  validate-before-touch decision module, the ONE guarded FIFO replace transaction, the additive
  sentinel-settle quiescence seam + the final-write ordering, the ADDITIVE `MetaStore.delete`
  seam, the settings section-3 RESTORE surface with the 13 frozen cells, and the same-wave
  dependency/OpenVEX wave. All 43 node scaffold reds + 13 render scaffold reds flipped green with
  zero reds lost (Node 681/681; full lane 802/802; render 622/622; lint/typecheck green; the four
  targeted gates green). 14 recorded scaffold corrections; no device lane claimed. The story
  file's Status field stays ready-for-dev (stamped done at merge close).

### Completion Record (merge close 2026-09-23)

- Remediation wave 1 (d1c7c55): all 11 w1 obligations fixed as class fixes (ownership-token
  page lock; verdict strictness; failed-picker funnel; producer-aware resource caps + 32 MiB
  transport cap; restore queue-behind; settle-and-recheck drain loop; alive-gated deferred
  starts; W45-12/2/17 + C45-13 + I45-9 + V45-9 arm set).
- Remediation wave 2 (6c9a11c): all 5 w2 obligations fixed as class fixes — the converged
  caps class producer-bound (notes/name_override/price_paid caps REMOVED; every kept cap
  re-derived from its enforced producer bound; the app's own backups always restore), the
  drain-exhaustion proving arms C45-14/15/16 (bound observed at runtime via the exported
  DRAIN_MAX_SENTINELS), the transition-table binding re-scoped with zero product semantic
  change, the f1 record claim scoped, RestoreReplaceEntry.verdict aligned.
- Revalidation wave w3 at 6c9a11c: ALL FOUR delta reviewers CLEAN (test-quality,
  code-acceptance, traceability, shared-api); aggregate ZERO obligations.
- Full gate at the candidate (tree 1059b0b5): turbo 19/19; unit 812/812; render 625/625
  (37 suites); integration 71/71 PASS (17 check-gates + 54 test-scripts; founder
  devcontainer-qualification receipt verified for the exact tree); e2e smoke C1 GREEN
  (candidate APK via the CI-canonical chain; COLD_START_TO_INTERACTIVE_MS=12662; dynamic
  AVD placement emulator-5556; first-attempt RED on the 30 s bridge install budget,
  green retry at the documented SHELL_COLD_OPEN_ADB_BUDGET=300 knob).
- Release judge: ACCEPT (complete merge packet; zero fatal gaps; zero conditions).
- Merge: rebase merge landed main at 6c9a11c (fast-forward; PR 676 MERGED); post-merge
  full gate = identical-commit revalidation (receipts reused at the same SHA).
- Advisories carried (recorded, non-blocking): pre-existing read-memory/parse-memory
  residuals (device-pending), setup-path direct-read tear window (7.1/7.2 dispatch class),
  restore-pick-read unbounded residual. OpenVEX v6 same-wave assertions EXECUTED at close
  (test-source-security.sh PASS). RQ-4.1 remains the tracked pre-release blocker (untouched).


## Original story contract

As a user,
I want restore to prove a backup is good before it touches my record, and to ask me plainly before replacing anything,
so that recovery can never destroy what it was meant to save.

**Requirements grounded:** FR-47 ("Restore from backup" always present, fixed position, never hidden or disabled in any state — including temporary restore-outcome overlays; reachable via all three entry paths: ⚙ header, milestone suggestion, empty-catalog restore link — behaving identically) · FR-48 (file selected via OS document picker validated entirely before any write — parses + Zod schema + version compatible (envelope `version` in the app's explicit supported-version set — ARCHITECTURE §5; mismatch → `ERR_RESTORE_INVALID` with plain reason "This backup was made by a different version of the app.") + entry count ≥ 0 (with `entryCount` equal to the actual entry count and all entry ids unique); restore always replaces, never merges — the replace covers entries + record-owned meta (the FR-34 milestone-dismissed flag travels with the record — founder-ruled 2026-08-05); valid → confirmation gate before any write with count delta — frozen verbatim gate copy (5.1 copy table, post-audit amendment #1): "Replace your current record?" / "This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded." + [Restore] [Cancel]; an empty backup ({n} = 0) is valid and restorable — the count delta makes its consequence explicit; confirmed → replace as one SQLite transaction — failure rolls back with catalog intact → draft discarded → restored entries keep their stored Logged and Activity Timestamps from the backup file → success panel with proof "{n} entries restored" (n = post-restore database count — proof, not a file echo) + "Backup from {date}" → [View my catalog]; post-restore fresh snapshot if folder configured; invalid → `ERR_RESTORE_INVALID` failure panel with plain reason + "Your current record was not changed." + [Try another file]; canceled picker/gate → no change, no message; single-operation page during writes for write actions — spinner on the invoked button, other write actions inert; entry-point controls (Restore, Change folder) never disable — a tap during an in-flight write queues behind it, spinner on the tapped control (founder-ruled 2026-08-05, resolving FR-47 vs FR-48); polite live-region announcements; restore holds the single-writer lock for its whole duration and the snapshot-writer queue is drained (in-flight + queued) before the replace, the post-restore snapshot enqueued as the final write — a straggler writer can never revert the on-disk backup to pre-restore state (ARCHITECTURE §5)) · NFR-14 (backup import Zod-validated before touching the local database; entries saved under older taxonomy versions preserved as-is, never silently migrated) · NFR-9 · UX-DR8.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — validate-before-touch, transactional-rollback, count-delta-gate, and invalid-file tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the settings surface in any state
**When** "Restore from backup" is inspected
**Then** it is always present at a fixed position, never hidden or disabled in any state (including restore-outcome overlays), and all three entry paths (⚙ header, milestone suggestion, empty-catalog restore link) invoke identical behavior

**Given** a file chosen via the OS document picker
**When** restore proceeds
**Then** the file is validated entirely before any write (parses + Zod schema + version compatible — envelope `version` in the app's explicit supported-version set, mismatch rejects with `ERR_RESTORE_INVALID` and the plain reason "This backup was made by a different version of the app." — + entry count ≥ 0, `entryCount` equal to the actual count, all ids unique); a valid file shows the confirmation gate with the frozen verbatim copy ("Replace your current record?" / "This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded.") + [Restore] [Cancel]; confirmation replaces as one SQLite transaction (an injected mid-transaction failure rolls back with the catalog intact), discards the draft, replaces entries + record-owned meta (the FR-34 milestone-dismissed flag travels — the one-time suggestion never re-fires), keeps restored entries' stored Logged and Activity Timestamps from the backup file, shows the success panel "{n} entries restored" (n = post-restore database count) + "Backup from {date}" + [View my catalog], and writes a fresh snapshot if a folder is configured (the snapshot-writer queue drains — in-flight + queued — before the replace and the post-restore snapshot is the final write, so a straggler writer can never revert the backup to pre-restore state)
**And** an invalid file shows the `ERR_RESTORE_INVALID` panel with a plain reason + "Your current record was not changed." + [Try another file]; a canceled picker or gate changes nothing and says nothing; entries under older taxonomy versions restore preserved as-is, never silently migrated; and during writes the page is single-operation for write actions (spinner on the invoked button, other write actions inert, polite live-region announcements) while the entry-point controls — Restore and Change folder — never disable: a tap during an in-flight write queues behind it, spinner on the tapped control

**Out of scope:** settings page assembly (7.6).
