---
baseline_commit: a1774c833923896194855d6c64f0a8bbb9a44f79
---

# Story 7.1: Backup Engine & One-Time Setup

Status: ready-for-dev

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->
<!-- Source verification: `_bmad-output/planning-artifacts/epics.md` whole-file sha256 at this
     worktree HEAD a1774c833923896194855d6c64f0a8bbb9a44f79 =
     fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47 (verified 2026-09-20). -->

## Story

As a user,
I want to point the app at a folder once and have it prove the arrangement works before I rely on it,
so that protection starts verified, not assumed.

**Requirements grounded (verbatim, epics.md verified blob `fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47` L1261):** FR-41 (choose Backup Folder once via OS picker — Android SAF / iOS file provider — with persisted read/write permission; setup validates by test-file round-trip: write → read → delete; writes the first full backup immediately; setup failure shows `ERR_BACKUP_FAILED` inline with the frozen plain reason ("Couldn't use that folder. It may be read-only or unavailable."); button stays live; canceled picker is a silent no-op; on success the user watches a real timestamp appear — proof at setup, not promises) · Backup engine application service (`src/services/backup` implementing AD-5: persisted folder permission — SAF / security-scoped bookmark) · NFR-14 (backup snapshots write atomically) · NFR-9 · UX-DR8 (canceled OS pickers never errors).

**Interleave contract (BMAD×TEA story sequence; verbatim, epics.md verified blob L1263; binding):** TEA ATDD red-phase scaffolds before DEV — permission-persistence, round-trip proof, and failure/cancel tests exist and fail before the engine is built.

## Acceptance Criteria

(Verbatim from epics.md verified blob `fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47` L1267–1276 — the binding text.)

**Given** the store from 2.3 and the settings route placeholder
**When** "Choose a backup folder" is invoked
**Then** the OS picker (Android SAF / iOS file provider) grants a persisted read/write permission (surviving relaunch), setup validates with a test-file round-trip (write → read → delete), the first full snapshot is written immediately, and the page transitions State A → State B: the status row appears showing the real first-backup timestamp (proof at setup, not promises)
**And** a setup failure shows `ERR_BACKUP_FAILED` inline with the frozen reason "Couldn't use that folder. It may be read-only or unavailable." and the button stays live, while a canceled picker is a silent no-op (no error, no message)

**Given** the engine
**When** the snapshot writer is inspected
**Then** snapshots write atomically (temp + rename — a torn write never leaves a partial file, proven by interruption test)

**Out of scope:** post-save automation (7.2), change folder (7.3), export (7.4), restore (7.5), full settings page (7.6).

## Readiness gates (story-orchestrator assignment; verdicts recorded at creation)

1. **Acceptance coverage — PASS.** Both epics.md AC clauses (L1267–1270 setup/proof; L1272–1274 atomic writer) plus the out-of-scope line (L1276) are carried verbatim above, with the Requirements-grounded (L1261) and Interleave-contract (L1263) rows verbatim.
2. **Dependencies/eligibility — PASS.** `epic-7: backlog` in sprint-status.yaml with 7.1 its first story → the backlog-epic activation (`epic-7: backlog → in-progress`) is owned by THIS canonical create-story run. 7.2–7.6 are out of scope and MUST NOT be implemented here. Dependencies: none hard — 7.1 is Epic 7's first story. Verified planning inputs at base: 2.3 store (`apps/mobile/src/data/connection.ts` `StoreRuntime { database, meta: MetaStore, writeQueue: WriteQueue }` L196–203; `apps/mobile/src/data/schema.ts` `meta { key PK, value }` L41–44 with the founder-ruled ownership-split comment L13–22 reserving the device-local backup folder reference + last-backup timestamp + `backup_auto_configured` for E7); settings stub `apps/mobile/app/settings.tsx` (32-line 2.4 placeholder); ARCHITECTURE §5 (`architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md` L104–126 — snapshot format `{ format: "forgetfuldrinker-backup", version, exportedAt, entryCount, entries[], meta }`, setup proof, atomic temp+rename, serialized writers with at most one queued follow-up that reads the DB when it runs); PRD FR-41 (`prds/prd-forgetfuldrinker-2026-08-02/prd.md` L545–551) + NFR-14 (L694–696); page spec 5.1 State A/B + frozen failure cell (canonical page-spec location per `_bmad-output/project-context.md`: `design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md` — State A L165–170, State B L172–175, OBJ-5.1-04/06 picker behavior L208, copy table L250–262 incl. the frozen `ERR_BACKUP_FAILED` panel reason).
3. **Change surface — PASS.** Fill the body of the 32-line stub `apps/mobile/app/settings.tsx` (State A→B INSIDE it; the FULL settings page — sections 1/3/4 and page assembly — is 7.6's; "Change folder" OBJ-5.1-06 is 7.3's and does NOT render at 7.1; `settingsPlaceholderBody` tombstoned at 7.1, the 4.6/6.1 tombstone precedent). NEW `apps/mobile/src/services/backup/` engine — pure decision/core modules in the house style (copy-free/store-free/RN-free where Node-testable; platform seams isolated behind injectable interfaces so Node-lane tests prove the engine; the production binding is the ONLY file importing expo-file-system). **Dependency decision (verified):** `expo-file-system@57.0.2` is already in `pnpm-lock.yaml` (L2794) as a transitive dep of expo@57.0.12 — adding it as a DIRECT dependency of `apps/mobile` reuses the locked 57.0.2 with no lockfile drift. Exports verified in the installed package (`node_modules/.pnpm/expo-file-system@57.0.2*/node_modules/expo-file-system`): `./legacy` → `StorageAccessFramework.requestDirectoryPermissionsAsync(initialFileUrl?: string | null): Promise<FileSystemRequestDirectoryPermissionsResult>` with `{ granted: false } | { granted: true; directoryUri: string }` (build/legacy/FileSystem.d.ts L319, types L288+); modern `File`/`Directory` constructor preserves scheme incl. `content://` (build/File.types.d.ts L94), instance `write(content: string | Uint8Array, options?)`, `text(): Promise<string>`, `delete()`, `create`, `move/moveSync`, `rename(newName)`, `info(options?)`, `Directory.createFile(name, mimeType)` (build/internal/NativeFileSystem.types.d.ts L9–105); `PathInfo.exists: boolean` via `info()` (build/Paths.types.d.ts L5); caveat pinned: `FileMode.ReadWrite` ("rw") cannot be used with SAF `content://` URIs (build/File.types.d.ts L54). The modern picker `pickDirectoryAsync(initialUri?): Promise<Directory>` (build/ExpoFileSystem.d.ts) is the iOS file-provider candidate; Android persisted permission rides the legacy SAF API. Device-level SAF/bookmark behavior stays pending/no-claim until device evidence.
4. **Independent failure modes + evidence cost — PASS (arms enumerated).** (a) Setup failure at ANY step (refused/absent permission grant, round-trip write/read/delete failure, first-snapshot failure, meta-bookkeeping failure) → inline `ERR_BACKUP_FAILED` with the frozen reason, button stays live, NO auto-retry; setup succeeds only when permission persisted + round-trip proven + first snapshot committed + meta bookkeeping committed (an honest all-or-nothing). (b) Canceled picker → silent no-op (UX-DR8): no error, no message, no state change. (c) Round-trip proof failure at any of write/read/delete → setup fails honestly; temp deleted. (d) Atomic write interruption → a torn temp file NEVER becomes the snapshot (AC 2 interruption test; temp cleanup, timestamp not refreshed). (e) Permission not persisted → relaunch returns State A (the persisted folder reference is the source of truth; absent/stray reference never fabricates State B — exact-sentinel counting precedent from 5.5). (f) Store-read failure during snapshot serialization → engine failure with no partial file (temp cleaned) and honest setup failure. (g) Zero telemetry: FR-42 founder ruling — but 7.1 wires NO save-hook; 7.2 owns automation triggers. (h) NFR-9: `ERR_BACKUP_FAILED` maps to exactly ONE setup-panel surface; no second copy anywhere.
5. **Splitting check — PASS (no split).** 7.1 is ONE mechanism family: folder permission + round-trip proof + first snapshot + status surface — the setup has nothing to prove without the engine, and the engine has no user-visible entry without setup; they are one delivery unit. 7.2 (auto-snapshot after every save), 7.3 (change folder), 7.4 (export), 7.5 (restore), 7.6 (full settings page) are each separately shippable stories. Nothing here is two independently-shippable mechanisms smuggled into one story; the readiness splitting rule does not trigger.
6. **State-transition table — REQUIRED (`concurrency=true`).** The serialized snapshot-writer queue is a durability/concurrency mechanism (ARCHITECTURE §5.3; readiness rule: a table is required before durability/concurrency ATDD or coding). The dedicated table is in the `## State-transition table (concurrency=true)` section below; ATDD and coding must not start before it is recorded (done here) and its proving tests are scaffolded.
7. **Boundaries 7.1↔7.2/7.3/7.4/7.5/7.6 — PASS (recorded in Dev Notes §Boundary).** 7.1 does NOT own: the post-save automation hook (7.2 consumes the 4.8 real-save event emission seam — zero consumers today), the change-folder flow (7.3 re-runs the setup proof against a new folder — 7.1 builds the engine so the proof is re-invocable but builds NO change UI), export (7.4), restore (7.5 — 7.1's queue contract must be compatible with 7.5's drain-before-replace semantics but implements no drain consumer), the full settings page (7.6 — sections 1/3/4, page-level layout, section ordering).
8. **Frozen-copy discipline — PASS (recorded).** New additive cells in `apps/mobile/src/strings/en.ts` as DISTINCT keys (NFR-9 — never reused/reworded from an existing cell), byte-pinned in `apps/mobile/src/strings/content.test.ts`: the State A copy (section label `AUTOMATIC BACKUP`, headline `Protect your record`, body `Back up automatically after every pour you log. Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.`, button `Choose a backup folder`), the State B status row (`✓ Backed up`, `Last backup: {relative date}, {time}`, `Folder: {name}`), and the AC-frozen failure reason `Couldn't use that folder. It may be read-only or unavailable.` — all bytes frozen from page-spec 5.1's copy table (OBJ-5.1-02…05 + the `ERR_BACKUP_FAILED` panel row). Per the en.ts ownership-split header (L9–19): the ERR_BACKUP_FAILED setup-panel cells are NOT seeded into the shared 2.2 frozen error-notice block — 7.1 externalizes them as NEW E7-owned additive cells through this scaffold, and the implementation must AMEND the header's seeded-cell↔locked-code mapping to record `ERR_BACKUP_FAILED → settingsBackupFailureReason` (the mapping comment currently reads "not seeded"). Suggested key names are the implementer's to finalize; the TEXT is frozen.
9. **Interleave contract — PASS (obligation recorded).** TEA ATDD red scaffolds BEFORE DEV covering: permission-persistence, round-trip proof, and failure/cancel arms; each executed ≥1 time via the truncated wrappers (`scripts/dev/test-unit.sh` Node lane / `--render` lane as applicable) and observed FAILING before implementation — never carried committed-but-never-executed (standing record convention).
10. **Cheap structure checks — PASS.** Current sizes at base: `apps/mobile/app/settings.tsx` 32, `apps/mobile/src/strings/en.ts` 425, `apps/mobile/src/strings/content.test.ts` 778, `apps/mobile/src/data/connection.ts` 425, `apps/mobile/src/data/writer.ts` 30, `apps/mobile/src/data/meta.ts` 52. Expected growth: `settings.tsx` +~150–250 (State A/B bodies, failure panel, State E loading, picker/proof orchestration — size-watch recorded, no standing file-size gate); `en.ts`/`content.test.ts` additive cells + header mapping amendment; NEW `apps/mobile/src/services/backup/` (engine core + ports + production binding + Node-lane tests) and NEW dedicated snapshot read seam under `apps/mobile/src/data/`. Scope-growth resolutions: none — zero schema/migration changes (meta keys are runtime-created, `META_SEED_ROWS` stays `[]`; key-name pins ride the schema.ts ownership-split comment, the 5.5 precedent), no workflow files (owner-approved Actions pause), no RQ-4.1 surface touches, no test wrappers run in THIS creation task (no behavioral surface exists yet; no receipt).

## Store-seam evidence (readiness gate 2/6 — the exact seams the engine consumes)

- **Settings/meta storage:** `apps/mobile/src/data/schema.ts` — table `meta { text key PK; text value }` (L41–44), seeded-empty (`META_SEED_ROWS = []`, `apps/mobile/src/data/meta.ts` L23; R-012: consumer keys are their owning stories' to create). The founder-ruled ownership-split comment (schema.ts L13–22) already reserves for E7: device-local "backup folder reference", "last-backup timestamp", and the automatic-backup-configured flag `backup_auto_configured` (value "1" when configured — E7 owns the write, 5.5 reads only).
- **Meta seam:** `apps/mobile/src/data/meta.ts` — `createMetaStore({ exec, queryRows }): MetaStore` with `set(key, value)` (direct PK upsert: `INSERT INTO "meta" … ON CONFLICT("key") DO UPDATE SET "value" = excluded."value"`) and `get(key)`. 7.1's bookkeeping rides `StoreRuntime.meta` DIRECTLY — NEVER the FIFO `writeQueue` (the 5.5 precedent).
- **Runtime access:** `StoreRuntime` (`apps/mobile/src/data/connection.ts` L196–203) exposing `database: SQLiteDatabase`, `meta: MetaStore`, `writeQueue: WriteQueue`; held by `apps/mobile/src/data/runtime-access.ts` (`getStoreRuntime()`, `createStoreQuery()` lazy read seam). The 2.4 root layout captures the booted runtime; AD-14 single long-lived connection — never a second connection.
- **Suppression-key contract:** `apps/mobile/src/data/milestone-suggestion.ts` pins `BACKUP_SUPPRESSION_META_KEY = "backup_auto_configured"` (L30–31) with the exact TD-9 sentinel `"1"`; 5.5 reads ONLY. 7.1's setup success IS the E7-owned write that flips the milestone suggestion's suppression arm — recording this cross-epic obligation is mandatory or the 5.5 read seam never gets its writer.
- **Suggested device-local keys (pinned in the schema.ts ownership-split comment at implementation, 5.5 precedent):** `backup_folder_reference` (device-local JSON: platform discriminator, SAF URI / security-scoped bookmark bytes, display name) and `backup_last_timestamp` (ISO 8601 UTC, refreshed ONLY on a committed snapshot write — staleness is the signal; no-op writes never refresh it).
- **Snapshot `meta` field (ARCHITECTURE §5.8):** record-owned flags only (today the FR-34 `milestone_backup_suggestion_dismissed` flag); device-local meta NEVER travels. The serializer consumes an injected record-owned-meta reader whose production binding selects the pinned record-owned key set per the schema.ts split (the split is BY KEY NAMING; the comment is the authority).
- **Snapshot entry read:** the Catalog batched SELECT (`apps/mobile/src/data/catalog-read.ts` L56–57) is byte-frozen (4.1/4.2 pins + 4.3/4.4 AC6 fences) and display-shaped anyway — NEVER widened for the backup. 7.1 adds a NEW dedicated read seam (suggested `apps/mobile/src/data/backup-read.ts`, the `palate-read.ts` dedicated-seam precedent) selecting full stored entry truth (`id`, `type`, `distillery`, `expression`, `name_override`, `origin`, `flavor_tags`, `slider_sweet_dry`, `slider_light_full`, `slider_smooth_punchy`, `verdict`, `notes`, `price_paid`, `logged_at`, `activity_at` — the `entries` columns at schema.ts L53–73) in the authoritative order (`activity_at` DESC, `logged_at` DESC, `id` ASC) for deterministic serialization, with the house boundary-validation conventions.

## State-transition table (concurrency=true — REQUIRED before durability/concurrency ATDD or coding)

The backup engine's serialized snapshot-writer queue (ARCHITECTURE §5.3): ONE writer at a time, at most ONE queued follow-up, the queued job re-reads the database when it RUNS (coalescing to latest — never a payload captured at enqueue). The queue serializes FILESYSTEM snapshot writes; it is NOT the store's FIFO `writeQueue` (DB single-writer seam, `writer.ts`), and meta bookkeeping rides `StoreRuntime.meta` directly. 7.1 exercises the queue with the setup's first snapshot; 7.2 adds post-save enqueues on the same mechanism.

| # | State | Event / trigger | Precondition | Next state | Persisted effects | Ordering / precedence | Proving test (planned) |
|---|-------|-----------------|--------------|------------|-------------------|----------------------|------------------------|
| 1 | `idle` | setup-write arrives (folder granted) or `enqueue` | queue empty, no writer running | `writing-temp` | none yet | single writer; only one run may exist | T-Q1: idle → run on first request |
| 2 | `writing-temp` | run: read DB (injected read seam) → serialize snapshot JSON → write temp file in target folder | granted folder accepted the temp write | `renaming` on success; `failed-cleanup` on failure | temp file created in the target folder; DB and meta untouched | the DB is read AT RUN TIME (never a payload captured at enqueue) | T-Q2 serialization + run-time-read; interruption probe mid-write |
| 3 | `renaming` | temp file renamed into the final snapshot name (temp + rename — NFR-14/AC 2) | temp file exists | `committed` on success; `failed-cleanup` on failure | final snapshot replaces the previous file atomically; a torn temp NEVER becomes the snapshot | rename is the atomicity seam; no reader ever sees a partial snapshot | T-Q3 + AC 2 interruption test (fail between temp-write and rename → no final file, temp cleaned) |
| 4 | `committed` | complete | snapshot in place | `idle` (next write accepted) | `backup_last_timestamp` upsert (setup path additionally writes `backup_folder_reference` + `backup_auto_configured` = "1") | timestamp refreshed ONLY on a real committed write; the queued follow-up (if any) starts immediately after | T-Q4 meta bookkeeping + timestamp-on-commit-only |
| 5 | `failed-cleanup` | fail at any step | temp file may exist | `idle` | temp deleted best-effort; snapshot ABSENT on failure (never partial); `backup_last_timestamp` NOT refreshed; NO `backup_auto_configured` write on setup failure | cleanup failure never masks the original error (best-effort, the 3.9 rollback discipline) | T-Q5 failure arms: cleanup + no timestamp refresh + honest setup failure |
| 6 | busy → `queued` | `enqueue` while a write runs | exactly one writer running AND no follow-up queued | follow-up queued | none until it runs | at most ONE queued follow-up; a request arriving while one is already queued COALESCES into it (dropped — the queued job reads latest) | T-Q6 coalescing + ≤1 bound |
| 7 | `queued` → run | running write completes (committed or failed-cleanup) | follow-up queued | `writing-temp` (fresh run) | per rows 2–4 | FIFO; the queued job re-reads the DB at run time | T-Q7 queued job reflects post-enqueue store state |

- **Cancellation / abort:** picker dismissal happens BEFORE any enqueue (silent no-op — nothing queued); leaving the page mid-setup does NOT cancel the in-flight engine run (the engine completes or fails independently; the page commits display via the epoch/`cancelled` stale-suppression pattern — a superseded epoch's late commit changes nothing visible). An interrupted temp write (process death between temp-write and rename) leaves only the temp file — never the snapshot.
- **Retry bounds:** the button stays live for MANUAL retry only; NO auto-retry in 7.1. 7.2's post-save rule ("the retry is the next save") rides this same queue and is out of scope here.
- **Failure recovery:** temp cleanup best-effort; snapshot absent on failure; last-backup timestamp never refreshed on failure; setup failure never writes the configured flag (relaunch returns State A — honest).
- **Store columns/rows touched:** `meta` rows ONLY (`backup_folder_reference`, `backup_last_timestamp`, `backup_auto_configured`); the `entries` table is never written by the engine; no schema/migration change.

## Tasks / Subtasks

- [x] Task 1 — TEA ATDD red scaffolds FIRST (AC: 1, 2; interleave contract)
  - [x] Commit red scaffolds for the three named families — permission-persistence, round-trip proof, failure/cancel — and observe each FAILING through the truncated wrappers BEFORE implementation; execute each ≥1 time (a committed-but-never-executed scaffold is never carried as a freeze receipt).
- [x] Task 2 — Backup engine core in `apps/mobile/src/services/backup/` (AC: 2)
  - [x] Pure/copy-free/store-free core modules (Node-lane testable, house style): snapshot serializer (deterministic snapshot JSON: `{ format: "forgetfuldrinker-backup", version: 1, exportedAt, entryCount, entries[], meta }` per ARCHITECTURE §5.8; `meta` = record-owned flags only), setup decision module (picker outcome + proof steps → configured / canceled / failed arms), round-trip proof planner.
  - [x] The serialized snapshot-writer queue per the state-transition table above: single writer, at most one queued follow-up, queued job re-reads at run, temp + rename atomicity, failed-cleanup with best-effort temp deletion, timestamp refresh only on commit. Injectable `FileSystemPort` (write/read/delete/exists/rename within the granted folder), injectable `FolderPickerPort` (persisted permission → reference | cancel), injectable clock — NO expo-file-system import in the core.
  - [x] Interruption safety: injected failure at each step boundary leaves no final file and cleans the temp (AC 2).
- [x] Task 3 — Read + bookkeeping seams (AC: 1; store-seam evidence above)
  - [x] NEW dedicated snapshot entry read seam under `apps/mobile/src/data/` (full stored truth, authoritative order, house boundary validation); the byte-frozen `CATALOG_SELECT` and the RQ-4.1 performance read stay untouched.
  - [x] Meta bookkeeping through `StoreRuntime.meta` direct PK upserts: `backup_folder_reference`, `backup_last_timestamp`, `backup_auto_configured` = "1" on setup success (the 5.5 suppression contract's writer); key names pinned in the schema.ts ownership-split comment; record-owned meta reader for the snapshot `meta` field.
- [x] Task 4 — Settings body fill: State A → State B (AC: 1)
  - [x] Replace the `settingsPlaceholderBody` stub body in `apps/mobile/app/settings.tsx` (2.4 `DrillInHeader` chrome preserved, outside `(tabs)`); render ONLY section 2 (Automatic Backup): State A = section label + headline + body copy + `Choose a backup folder` DS `cta-button` (page-action variant; exactly-one-primary rule); State B = the status row (✓ line + last-backup line + folder line, `Folder: {name}` truncated with ellipsis; spec: the status row reads as ONE announcement) ; the setup failure panel (inline `ERR_BACKUP_FAILED` panel with the frozen reason, button stays live); State E working state (spinner replaces the label on the invoked button while the proof/snapshot runs).
  - [x] Picker invocation → granted reference → round-trip proof (write → read → delete) → first full snapshot immediately → meta bookkeeping → State B with the real timestamp; canceled picker = silent no-op; every failure = the inline panel with the frozen reason; page display commits ride epoch/`cancelled` stale suppression.
  - [x] Relative-date composition for `Last backup: {relative date}, {time}` as a pure Node-lane decision module (stored ISO 8601 UTC + now → composed display; templates from the frozen cells; spec example "Last backup today, 21:14" anchors the wording; EN-only).
- [x] Task 5 — Platform binding (AC: 1; dependency decision above)
  - [x] Add `expo-file-system@57.0.2` as a DIRECT dependency of `apps/mobile` (already locked as a transitive — no lockfile drift); the production binding is the ONLY file importing expo-file-system: Android SAF `requestDirectoryPermissionsAsync` persisted permission + `content://` file operations; iOS file-provider directory pick/security-scoped bookmark per the verified export surface. Device-level SAF/bookmark behavior stays pending/no-claim.
- [x] Task 6 — Frozen copy + tombstone + header amendment (AC: 1; readiness gate 8)
  - [x] Additive `en.ts` cells (suggested keys; TEXT byte-frozen from page-spec 5.1): `settingsBackupSectionLabel`, `settingsBackupHeadline`, `settingsBackupBody`, `settingsBackupChooseFolderCta`, `settingsBackupStatusTitle`, `settingsBackupLastBackupTemplate`, `settingsBackupFolderTemplate`, `settingsBackupFailureReason` — distinct keys (NFR-9), pinned verbatim in `strings/content.test.ts`.
  - [x] Amend the en.ts ownership-split header mapping: `ERR_BACKUP_FAILED → settingsBackupFailureReason` (E7 externalizes its own copy through this scaffold — the cells are NEW E7-owned keys, never the shared 2.2 frozen block).
  - [x] `settingsPlaceholderBody` TOMBSTONED at 7.1 (production consumers end with the body replacement; zero consumers; retained only as a never-renders anti-regression oracle, never re-adopted).
- [x] Task 7 — Terminal verification + lifecycle (AC: all)
  - [x] Terminal lint/typecheck/format per implementation chain; Node lane (`scripts/dev/test-unit.sh --filter=mobile`) and render lane (`scripts/dev/test-unit.sh --render --filter=mobile`) green with positive authoritative totals (exit-zero zero-work is never accepted); freeze suites byte-green or re-pinned with explicit 7.1 reasons; integration lane green. (Dispatch note: the integration/E2E lanes are the validation phase's — recorded as deferred there, not skipped here.)
  - [x] No device lane claimed: SAF picker round-trip, persisted-permission relaunch survival, and bookmark behavior stay pending/no-claim until device evidence; native assistive-technology traversal and representative-ARM evidence stay pending/no-claim.
  - [x] Story file Status → done is stamped at MERGE close (not by the implementation step); sprint-status transitions after ready-for-dev are the orchestrator's.

## Dev Notes

### Binding design decisions (readiness, committed at HEAD)

- **One-time setup is a proof, not a promise:** the AC's "proof at setup" sequence is the page's happy path EXACTLY as spec 5.1 OBJ-5.1-04 orders it: persisted permission → test-file round-trip (write → read → delete) → first full snapshot immediately → State B timestamp. Every step is individually observed before the next begins.
- **State derivation:** State A when the persisted folder reference is absent/stray/malformed (never fabricate — exact-shape validation, the 5.5 sentinel-counting discipline); State B requires BOTH `backup_folder_reference` AND `backup_last_timestamp` present and well-formed. A folder reference present without a timestamp (e.g. a setup that committed the snapshot but failed bookkeeping) honestly re-opens State A; the user re-runs setup against the already-granted folder. The 5.5 milestone CTA pushes `/settings` with NO params and lands State A by construction when backup is unconfigured.
- **The engine's queue vs the store's queue:** the snapshot-writer queue serializes FILESYSTEM writes and lives in `src/services/backup/` (ARCHITECTURE §5.3); the store `writeQueue` remains the DB single-writer seam for entry/draft jobs and is NOT used for meta bookkeeping (direct `StoreRuntime.meta` upserts, 5.5 precedent) nor as the snapshot queue.
- **Layering:** `apps/mobile/src/services/backup/` is the first services-layer surface in the app (UI → services → domain → data; services never render, screens never query Drizzle directly). The engine core imports nothing Expo/RN; the port interfaces make the Node lane the proof lane. The snapshot `entries[]` records are stored truth (including `price_paid` and `activity_at`), never display projections.
- **Zero telemetry (FR-42 ruling):** 7.1 adds no instrumentation of setup attempts or outcomes. 7.1 wires NO save-hook — the post-save automation trigger is 7.2's.
- **Zero-nag:** the setup button is a user-initiated action; nothing here is a proactive prompt — never registered with the zero-nag gate.
- **NFR-9 one-code-per-surface:** the `ERR_BACKUP_FAILED` setup panel is 7.1's ONLY user-visible backup-failure surface; the frozen reason is a distinct cell never shared with or derived from any other error copy; `ERR_BACKUP_FAILED` itself is never rendered.

### Boundary (7.1 ↔ 7.2/7.3/7.4/7.5/7.6 — binding)

7.1 OWNS: the engine (`src/services/backup`: serializer, queue, proof, setup decision), the read/bookkeeping seams, the State A→B body inside `settings.tsx` (section 2 only), the platform binding, the frozen copy for section 2 + the failure panel. 7.1 does NOT own: post-save automation (7.2 — save-hook wiring onto the 4.8 real-save event emission seam, which has zero consumers today), change folder (7.3 — the UI AND the old-folder-leaves-untouched semantics; 7.1 builds the setup proof re-invocable but NO change flow), manual export (7.4 — OS save sheet, works unconfigured), restore (7.5 — validate-before-touch, confirm-before-replace, the restore lock and the queue-drain-before-replace semantics; 7.1's queue contract must remain compatible with 7.5's drain but implements no drain consumer), the full settings page (7.6 — sections 1/3/4, page assembly, section ordering). Out-of-scope violations are story-boundary failures, not scope freedom.

### Error-surface ownership (7.1 owns vs defers)

- 7.1 OWNS: the inline `ERR_BACKUP_FAILED` setup panel (frozen reason; the committed failure state is section 2's failure arm; the button stays live; manual retry only).
- 7.1 OWNS: the canceled-picker silent no-op (UX-DR8 — never an error, never a message).
- 7.1 DEFERS: post-setup backup failure silence (7.2's silent-retry-at-next-save rule and "Last backup" staleness semantics), restore failures (7.5's `ERR_RESTORE_INVALID` panel), export outcomes (7.4, OS-owned).
- No loading state beyond the spec's State E invoked-button spinner; no toast anywhere (house rule).

### Verified repo facts (read before writing — do not re-derive)

- `apps/mobile/app/settings.tsx` (32 lines): the 2.4 stub — `DrillInHeader` (back exit `strings.backActionLabel`, title `strings.settingsActionLabel`), `settingsPlaceholderBody` "Your settings live here." body on token styling, outside `(tabs)`. 7.1 replaces ONLY the body; the chrome clause is preserved.
- `apps/mobile/src/data/connection.ts` (425 lines): `StoreRuntime { database: SQLiteDatabase; meta: MetaStore; writeQueue: WriteQueue }` (L196–203); `initStore` composition root; migration machinery unchanged.
- `apps/mobile/src/data/meta.ts` (52 lines): `MetaStore.set/get` PK-upsert seam; `META_SEED_ROWS = []`.
- `apps/mobile/src/data/writer.ts` (30 lines): `createWriteQueue(): WriteQueue` — promise-chained FIFO with per-job rejection discipline (the DB seam; not the snapshot queue).
- `apps/mobile/src/data/milestone-suggestion.ts`: `BACKUP_SUPPRESSION_META_KEY = "backup_auto_configured"`; the 5.5 read-only contract and the exact-sentinel counting 7.1 must satisfy when writing.
- `apps/mobile/src/data/palate-read.ts`: the dedicated-read-seam precedent (byte-frozen `CATALOG_SELECT` never widened; injectable `RowQuery`).
- `apps/mobile/src/strings/en.ts` (425 lines): the ownership-split header (L9–19) — E6/E7-owned cells deliberately NOT seeded; new cells additive; `settingsActionLabel` L29, `settingsPlaceholderBody` L122.
- `apps/mobile/src/strings/content.test.ts` (778 lines): the byte-pin convention file (Node lane).
- `apps/mobile/src/data/schema.ts`: `meta` table + ownership-split comment (L13–22) — the authority for key-name pins; `entries` columns L53–73 for the snapshot shape.
- pnpm-lock.yaml L2794/L7687/L7838: `expo-file-system@57.0.2` locked under expo@57.0.12; `apps/mobile/package.json` dependencies carry NO expo-file-system today.
- sprint-status.yaml at base: `epic-7: backlog`, `7-1-backup-engine-one-time-setup: backlog`; `last_updated` already 2026-09-20T13:05Z (preserved verbatim — this task's contract limits sprint edits to the two transitions).

### Failure modes watch list

- Widening a frozen seam: widening `CATALOG_SELECT`, touching RQ-4.1 machinery, or routing meta writes through the FIFO `writeQueue` are contract violations.
- Partial truth: committing the snapshot but skipping bookkeeping, or refreshing the timestamp on a failed write — the all-or-nothing setup and commit-only timestamp rules exist precisely against this.
- Fabricated State B: a stray/malformed folder reference or timestamp must never render State B (honest re-open to State A).
- Torn temp promoted: any path where the temp file becomes the final snapshot without the rename boundary fails AC 2.
- Payload captured at enqueue: the queued follow-up MUST re-read at run time (ARCHITECTURE §5.3) — caching the serialized payload at enqueue is the canonical concurrency bug this table forbids.
- Silent no-op erosion: a canceled picker that shows ANY message (even a "calm" one) breaks UX-DR8.
- Scope creep: save-hook wiring, change-folder UI, export/restore, or sections 1/3/4 landing inside 7.1 are story-boundary failures.
- Copy drift: any reworded or re-shared frozen cell (reusing another error's copy for the backup panel) violates NFR-9 and the copy freeze.
- Purity drift: an expo-file-system import outside the single production binding file breaks the Node-lane proof seam.

### Testing requirements

- Interleave is binding: the three red families (permission-persistence, round-trip proof, failure/cancel) are committed, executed ≥1 time, and observed FAILING through the truncated wrappers before implementation.
- Node lane: the engine core over injected ports/doubles — queue semantics per every state-transition row (T-Q1…T-Q7), interruption probes at each boundary, snapshot serializer determinism (fixed key order; record-owned meta only), setup decision arms (configured / canceled / failed), relative-date composition, meta bookkeeping including the `backup_auto_configured` sentinel write and the commit-only timestamp rule.
- Render lane: State A/B bodies, the DS `cta-button` primary, the status-row single-announcement composition, State E loading, the inline failure panel with the frozen reason + live button, canceled-picker no-op, epoch/`cancelled` suppression, zero-button-role census over non-action content, tombstone never-renders pin for `settingsPlaceholderBody`.
- Real-store lanes: the 4.8-style real migrated SQLite arm for the meta/bookkeeping seams where applicable.
- No device/browser lane in this story: SAF round-trip, persisted-permission relaunch survival, and native AT/representative-ARM evidence stay pending/no-claim.

### Previous story intelligence (6.4, done — Epic 7's first story follows Epic 6's close)

- Epic activation precedent: 6.1 owned `epic-6: backlog → in-progress` as its first story; 7.1 owns `epic-7: backlog → in-progress` the same way.
- Pure decision modules co-located beside their consumer with Node-lane tests are the established house pattern; additive frozen cells + byte pins; tombstones with explicit reasons; re-pins carry explicit reasons, never silent relaxations.
- The 4.8 real-save event emission seam has zero consumers — 7.2 consumes it; 7.1 must not touch it.

### Latest tech information

- Web research: NOT performed — the one new dependency (`expo-file-system@57.0.2`) is already locked in the graph and its exact export surface was verified from the INSTALLED package's declaration files per the Context-Resolution Hierarchy (local type definitions first): SAF picker at `expo-file-system/legacy` (`requestDirectoryPermissionsAsync` → `{granted, directoryUri}`), modern `File`/`Directory` API handling `content://` URIs (scheme-preserving constructor; `write`/`text`/`delete`/`move`/`rename`/`info`/`createFile`; `FileMode.ReadWrite` excluded on SAF URIs), `PathInfo.exists` via `info()`. No external API/SDK surface beyond this verified package is introduced.

### Project Structure Notes

- Modified: `apps/mobile/app/settings.tsx` (body replacement), `apps/mobile/src/strings/en.ts` + `apps/mobile/src/strings/content.test.ts` (additive + header mapping amendment), `apps/mobile/package.json` (add `expo-file-system@57.0.2` direct), `apps/mobile/src/data/schema.ts` (ownership-split comment key-name pins only — no schema/migration change).
- New: `apps/mobile/src/services/backup/` (engine core modules + port interfaces + the single production expo-file-system binding + Node-lane tests), the dedicated snapshot read seam under `apps/mobile/src/data/`, the relative-date composition module.
- NOT touched: `packages/domain` / `packages/validation` (snapshot Zod validation is 7.5's restore concern; 7.1 writes, never reads snapshots back as input), `packages/ui-native` (the status row and failure panel are page-local per UX-DR9; `cta-button` consumed UNMODIFIED), `catalog-read.ts`/`palate-read.ts`/`entry-*.ts` seams (consumed patterns, never widened), `writer.ts`/`connection.ts` runtime (consumed as-is), `.github/workflows/` (owner-approved Actions pause), RQ-4.1 receipts and machinery, Catalog/Palate/Share surfaces, other worktrees.

### References

- [Source: epics.md verified blob sha256 `fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47` at HEAD a1774c833923896194855d6c64f0a8bbb9a44f79, `_bmad-output/planning-artifacts/epics.md` L1255–1276 — Story 7.1 (binding source)]
- [Source: epics.md L1251–1254 — Epic 7 goal (protection stories)]
- [Source: PRD `prds/prd-forgetfuldrinker-2026-08-02/prd.md` FR-41 (L545–551), NFR-14 (L694–696)]
- [Source: ARCHITECTURE `architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md` §5 (L104–126) — permission, proof, atomic writers, serialized queue, snapshot format, failure silence]
- [Source: page spec 5.1 `design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md` — State A/B (L165–175), OBJ-5.1-04/06 (L208), copy table (L250–262), status-row announcement (L233), commitment 4 staleness (L101)]
- [Source: `_bmad-output/project-context.md` — AD-5 backup/restore contract, locked error codes (`ERR_BACKUP_FAILED` in the seven), zero telemetry/zero-nag, relative-dates-only note, layering]
- [Source: root `AGENTS.md` — frozen-copy discipline, NFR-9, tombstone convention, write-queue/meta precedents (3.9/4.8/5.5)]
- [Source: `apps/mobile/src/data/{schema,meta,writer,connection,runtime-access,milestone-suggestion,palate-read}.ts`; `apps/mobile/app/settings.tsx`; `apps/mobile/package.json`; `pnpm-lock.yaml`; installed `expo-file-system@57.0.2` declaration files]

## Dev Agent Record

### Agent Model Used

`synthetic/hf:zai-org/GLM-5.3-Flash` (creation task: story record + epic activation + readiness; route/effort/usage metrics unavailable → `null`). Implementation task (2026-09-20): same model route, fresh non-delegating task agent via `bmad-dev-story`; route/effort/usage metrics unavailable → `null`.

### Implementation Plan

- Engine first (Tasks 2–3), page/copy last (Tasks 4–6), one commit sequence on `agent/7-1-backup-engine-one-time-setup-20260920`. The committed RED scaffolds (16 executed behavioral REDs, `_bmad-output/test-artifacts/atdd-red-evidence-7-1/`) were REPLACED stub-by-stub; the planned DEV cases (S01-1/S01-6, TQ1/TQ2/TQ4–TQ7, V01, CPIN-7.1a/b, R01, I01, ST1, C02-4) were authored in the same pre-DEV phase the brief sanctions.
- Layering: `services/backup` is pure/port-injected (Node-lane proof lane); `platform.ts` is the ONE expo-file-system binding (verified against the installed 57.0.2 d.ts per the Context-Resolution Hierarchy: legacy SAF `requestDirectoryPermissionsAsync` for the persisted Android permission; modern `File`/`Directory` over `content://` for the port; `Directory.pickDirectoryAsync()` as the iOS candidate with the recorded session-scoped caveat — no security-scoped-bookmark API exists in this SDK version, recorded honestly).
- The settings page reads persisted meta on every fresh mount (never module memory), defaults to honest State A, and can only UPGRADE to a validated State B; the setup orchestration rides the epoch pattern with a try/catch that lands every unexpected failure on the ONE failed arm.

### Completion Notes

- All 10 gates' obligations implemented; AC coverage: (a) persisted permission → validated reference decision (S01-3/S01-4, C02-1..4), (b) round-trip proof (U01-1..6 over REAL temp folders), (c) first snapshot immediately via the serialized queue (TQ1-1..TQ7-1, I01-2), (d) State A→B with the real committed timestamp + ONE announcement (C01-3, R01-1..6), (e) inline frozen-reason panel + live button (C01-5, S01-3/S01-5), (f) canceled picker silent no-op (S01-2, C01-6), (g) temp+rename atomicity with interruption probes at every boundary (A01-1..A01-5, TQ3-1), (h) section-boundary fences (C01-7, ST1-1..4).
- Verification at HEAD: mobile Node lane `scripts/dev/test-unit.sh --filter=mobile` → 526/526 pass (61 suites); mobile render lane `scripts/dev/test-unit.sh --render --filter=mobile` → 574/574 pass (34 suites); `pnpm --filter mobile typecheck` green; `pnpm install --frozen-lockfile` green ("Already up to date"); biome check clean on all touched paths; gates `check-externalized-strings.sh`, `check-zero-nag-prompts.sh`, `check-purity.sh`, `check-import-boundaries.sh`, `check-token-only-styling.sh`, `check-skeleton-shape.sh`, `check-network-ban.sh`, `check-no-secrets.sh`, `check-consistency.sh`, `check-circular-deps.sh` all PASS. Integration/E2E lanes deferred to the validation phase per the dispatch contract (recorded, not claimed).
- Sanctioned freeze re-pins (explicit 7.1 reasons, never silent): `wiring-spinner.test.ts` B4-spinner-absence gains the ONE sanctioned carrier (`settings.tsx` State E invoked-button spinner, C01-4-mandated; every other app/ file must stay spinner-free); `wiring-lockfile.test.ts` X3 re-baselines the lockfile sha for the story's verified `expo-file-system@57.0.2` direct-add (importer-only hunk; frozen install + `--frozen-lockfile` green; no version/package movement anywhere). The schema.ts device-local registry line stays ONE line (B7/M4 needles) with the two new key names added.
- Scaffold corrections (recorded, never silent): `ports.ts` — `SCAFFOLD_MARKER_PREFIX` retained verbatim (the committed freeze suites' `plannedCall` shims import it as their never-matching sentinel), `notImplemented` removed with the stubs it threw; `SnapshotSerializer.serialize` gains the OPTIONAL record-meta third argument (the envelope's meta field; the committed 2-arg doubles stay valid); `isWellFormedFolderReference` moved to `ports.ts` so the mocked `setup-decisions.ts` specifier cannot strip it from the page/persistence consumers. `atomicity.ts` — optional `readRecordMeta` port (run-time record-owned meta read; keeps every committed harness literal valid). `queue.ts` — a fatal (process-death) pipeline throw rejects the run's callers with the ORIGINAL error and still advances the queue. `atomicity.test.ts` — the harness's returned `readEntriesCalls` was a stale by-value snapshot (the closure mutated its local); replaced with a live getter preserving the assertion bytes exactly. `settings.render.test.tsx` — the platform mock factory gains `createFolderFilePort` (the page binds the picked reference through the production binding's file-port factory); the preserved chrome describe's placeholder assertion is re-pinned to the tombstone oracle with the explicit 7.1 reason (assertions otherwise byte-identical). Queue-test DEV harness gates stay REACHABLE after consumption (a resolved promise awaits instantly) so `releaseRead/releaseWrite` can never miss them.
- Pending/no-claim (unchanged from the story record): on-device SAF picker round-trip, persisted-permission relaunch survival at the OS level, iOS bookmark behavior, native assistive-technology traversal, native spoken output, representative-ARM evidence. Engine-over-port and host-filesystem evidence is never relabelled as device evidence.

### Debug Log

- RED freeze receipts (pre-DEV, committed): `_bmad-output/test-artifacts/atdd-red-evidence-7-1/node-red.md` + `render-red.md` — 16 behavioral REDs observed through the truncated wrappers at scaffold HEAD; never carried committed-but-never-executed.
- Implementation debug notes: the queue DEV harness's first draft nulled each deferred gate on consumption, so `releaseRead/releaseWrite` no-op'd and the suite hung — fixed by keeping consumed gates reachable (a resolved promise awaits instantly); the relative-date ISO re-check initially compared the dashed date part against an undashed composed key (always-false → honest null) — fixed to the dashed comparison; `backup-read.test.ts` boundary-corpus rows arrive through the injected RowQuery double (schema CHECKs make malformed seeded SQL impossible — the 4.1 convention); I01-2 orders the fault-injected run FIRST so the partial-truth assertion reads the failed attempt's own effects.

### File List

- `apps/mobile/package.json` (direct `expo-file-system@57.0.2`; lockfile importer recorded in `pnpm-lock.yaml`)
- `apps/mobile/src/services/backup/ports.ts` (replaced)
- `apps/mobile/src/services/backup/round-trip.ts` (replaced)
- `apps/mobile/src/services/backup/atomicity.ts` (replaced)
- `apps/mobile/src/services/backup/queue.ts` (replaced)
- `apps/mobile/src/services/backup/setup-decisions.ts` (replaced)
- `apps/mobile/src/services/backup/serializer.ts` (NEW)
- `apps/mobile/src/services/backup/setup-state.ts` (NEW)
- `apps/mobile/src/services/backup/platform.ts` (replaced — the ONE expo-file-system binding)
- `apps/mobile/src/services/backup/round-trip.test.ts` (frozen suite, byte-green)
- `apps/mobile/src/services/backup/setup-decisions.test.ts` (extended: S01-1, S01-6)
- `apps/mobile/src/services/backup/atomicity.test.ts` (frozen suite; harness getter correction)
- `apps/mobile/src/services/backup/queue.test.ts` (extended: TQ1/TQ2/TQ4–TQ7 DEV rows)
- `apps/mobile/src/services/backup/serializer.test.ts` (NEW: V01-1..5)
- `apps/mobile/src/services/backup/structure.test.ts` (NEW: ST1-1..4)
- `apps/mobile/src/data/backup-read.ts` (NEW dedicated snapshot read seam)
- `apps/mobile/src/data/backup-read.test.ts` (NEW: I01-1..4 real migrated SQLite)
- `apps/mobile/src/data/backup-relative-date.ts` (NEW)
- `apps/mobile/src/data/backup-relative-date.test.ts` (NEW: R01-1..6)
- `apps/mobile/src/data/schema.ts` (ownership-split comment key-name pins only — no schema/migration change)
- `apps/mobile/src/strings/en.ts` (8 additive cells + header mapping amendment + tombstone posture)
- `apps/mobile/src/strings/content.test.ts` (CPIN-7.1a/b block)
- `apps/mobile/app/settings.tsx` (State A→B body; chrome preserved)
- `apps/mobile/app/settings.render.test.tsx` (C02-4 added; platform mock factory correction; chrome describe tombstone re-pin)
- `apps/mobile/src/navigation/wiring-spinner.test.ts` (sanctioned 7.1 spinner-carrier re-pin)
- `apps/mobile/src/navigation/wiring-lockfile.test.ts` (X3 lockfile re-baseline with proof)
- `AGENTS.md` (backup engine & one-time setup contract section — DOX pass)

### Change Log

- 2026-09-20 — Story 7.1 implemented (DEV): backup engine (`services/backup`: ports/round-trip/atomicity/queue/setup-decisions/serializer/setup-state + the single expo-file-system platform binding), dedicated snapshot read seam + bookkeeping seams, settings State A→B body with the frozen copy block, `expo-file-system@57.0.2` direct dependency (lockfile importer-only), the 5.5 suppression-key writer on setup success, tombstone + header amendment, DEV planned cases + freeze re-pins, DOX contract section. All tasks/subtasks complete; verification receipts in Completion Notes.
