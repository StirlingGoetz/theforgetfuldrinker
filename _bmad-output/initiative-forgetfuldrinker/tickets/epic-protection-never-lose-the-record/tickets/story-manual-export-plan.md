---
ticket: 4
type: feature
status: done
baseline_revision: 20ec1c2a202f69f1872996e0a0acb7a380ca49d6
---

# Story 7.4: Manual Export

Original build status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->
<!-- Story key: 7-4-manual-export · Epic 7 · created by canonical bmad-create-story (worktree agent/7-4-manual-export-20260921). -->
<!-- Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md L1321–1338 ("### Story 7.4: Manual Export", ends before "### Story 7.5" L1340) — copied VERBATIM below. Whole-file sha256: fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47 (verified at creation HEAD 20ec1c2a202f69f1872996e0a0acb7a380ca49d6). -->
<!-- Dependency: Story 7.1 verified done (PR 670, landed 78d3a46d324bdce3036a5365ad78c9891378f436; record 7-1-backup-engine-one-time-setup.md, sha256 1357b7cf5d754da2335197753a9977b52fc3cbb4fb82032973ba8abb1b1aeeba) — the locked snapshot format + the dedicated entries read seam are 7.4's composition foundation. The settings page family 7.4 mounts into is landed through 7.3 (record 7-3-change-folder-plain-file-format.md; merge close 20ec1c2a). Export is functionally INDEPENDENT of 7.2/7.3 (FR-46: "independent of automatic backup") — those stories are page-family neighbors, not data dependencies. -->

## Story

As a user,
I want to export a copy of my record at any moment, folder or no folder,
so that I can always take my data with me on my own initiative.

## Requirements grounded (epics.md L1327, verbatim)

FR-46 ("Export a copy now" at any time, independent of automatic backup; works with no folder configured; writes the current catalog to the OS save sheet; fire-and-forget; success shows the transient "Copy saved ✓" that auto-reverts).

**Interleave contract (BMAD×TEA story sequence; epics.md L1329, verbatim):** TEA ATDD red-phase scaffolds before DEV — no-folder operation, OS-sheet handoff, and transient-confirmation tests exist and fail before implementation.

## Acceptance Criteria (epics.md L1331–1336, verbatim)

**Given** any catalog state — with or without a configured backup folder
**When** "Export a copy now" is invoked
**Then** the current catalog writes to the OS save sheet fire-and-forget, and success shows the transient "Copy saved ✓" that auto-reverts (and ✓ never carries meaning alone — accompanying text per FR-49)
**And** export works identically with no folder configured, independent of automatic backup health

**Out of scope:** restore (7.5), settings page assembly (7.6).

## Manual-export plan (consume the proven seams; zero forks; zero engine-core edits)

Export is ONE mechanism: compose the SAME locked snapshot bytes the engine writes, hand the file to the OS save sheet, stay silent about every failure. Consumed seams (all verified at base HEAD; consumed as-is, never re-declared):

- **The bytes:** `serializeSnapshot` (`apps/mobile/src/services/backup/serializer.ts`, 139 L) — the LOCKED envelope `{format: "forgetfuldrinker-backup", version: 1, exportedAt, entryCount, entries[], meta}` with fixed key order. Export composes the SAME snapshot bytes as every backup write — never a divergent format, never a second serializer.
- **The entries read:** `createBackupSnapshotReader(query).readEntries()` (`apps/mobile/src/data/backup-read.ts`, 150 L) — the dedicated snapshot ENTRY read seam; the byte-frozen `CATALOG_SELECT`, `palate-read.ts`, and RQ-4.1 machinery are NEVER widened for the export (the ST1-3 fence carries over verbatim).
- **The meta read:** `readRecordOwnedSnapshotMeta(runtime.meta)` (`serializer.ts`) — record-owned meta ONLY (the FR-34 flag travels); the transient draft and every device-local key never do. ALL meta READS stay direct synchronous reads outside the FIFO (the standing rule).
- **The FIFO discipline (binding decision — see the section below):** the export's run-time entries read rides the store's FIFO `writeQueue` exactly as the 7.2 auto path does (`writeQueue.enqueue(() => readEntries())` — the proven `queuedReadEntries` wrapper pattern, `auto-snapshot.ts` L145–146). Export has NO bookkeeping upserts and NO meta writes of any kind.
- **The file name:** `SNAPSHOT_FINAL_FILE_NAME` (`atomicity.ts` L49, `"forgetfuldrinker-backup.json"`) is CONSUMED (imported, never re-declared) as the cache temp file's name — the exported copy is self-describing and byte-recognizable (`isAppOwnedSnapshotText` discriminates by envelope content, not name); the OS save sheet owns the final name/location the user chooses.
- **The outcome seam:** the 6.4 share-send precedent (`apps/mobile/src/data/share-send-decisions.ts`) — a pure outcome resolver over the sheet result; `sharedAction` → the transient confirmation arm; `dismissedAction` / a REJECTED promise / a fail-closed-rejected resolved shape → the SAME calm silent arm (UX-DR8; ZERO error surface).
- **Sibling consumers, NOT touched:** 7.1's engine core (`queue.ts`/`atomicity.ts`/`round-trip.ts`/`ownership.ts`/`setup-decisions.ts`/`setup-state.ts`/`ports.ts`/`platform.ts`/`writer-runtime.ts` — export uses NONE of the writer machinery; it never enqueues into `getSnapshotWriterRuntime()`, never touches the backup folder, never writes a snapshot file there), 7.2's auto path (`auto-snapshot.ts`/`auto-backup-decisions.ts`), 7.3's change-folder flow.

Export persists NOTHING: no meta row (`backup_last_timestamp` is refreshed ONLY by the engine's committed backup-write bookkeeping — an export is NOT a backup write), no `entries` write, no folder touch, no schema/migration change, `META_SEED_ROWS` stays `[]`.

## The FIFO read decision (key contract question — decided IN READINESS, binding)

**Decision: YES — the export's run-time entries read rides the store's FIFO `writeQueue` serialization discipline** (the `SnapshotFifoQueue.enqueue<T>(job: () => Promise<T>): Promise<T>` structural shape; the composition root binds THE `StoreRuntime.writeQueue` instance — the 7.2 wave-1 binding precedent).

**Rationale (recorded):** Manual export produces the same artifact class as the auto snapshot — a committed snapshot the user takes away — so the 7.2 wave-1 phantom-row hazard applies identically: a read racing an open save transaction's BEGIN→INSERT→COMMIT window could observe a never-committed row that a mid-window ROLLBACK then erases, putting a phantom entry into the exported file (the R2 run-time-truth property, same class). Queuing the read through the FIFO is serialization, not awaiting: the export never blocks or fails the save path (fire-and-forget both directions), and the read executes only after every earlier job settles. The record-owned meta read stays DIRECT per the standing meta-read rule (no save transaction ever writes the meta table). Export dispatches no bookkeeping upserts. The 7.1 setup path's direct dispatch remains the RECORDED sibling class (the 7.3 record carries it) — 7.4 touches nothing there; any further cross-path upgrade stays a cross-story engine decision.

## Page-level arms (all inside `settings.tsx` section 3; sections 1/2/4 boundaries unchanged)

- **Section 3 `EXPORT / RESTORE` renders for the first time** (OBJ-5.1-07 section label — the `settingsBackupSectionLabel` DS SectionLabel precedent; `set-v-separator-2xl` major boundary above per spec L290). At 7.4 the section renders ONLY the export control — restore (OBJ-5.1-09) is 7.5's and must NOT render; section 4 (About) stays 7.6's never-rendering.
- **The `Export a copy now` control renders in BOTH State A and State B** (spec L117 "Always", L180 "Works in State A too") — identical behavior in both states (AC2). It is a DS `cta-button` page-action SECONDARY (OBJ-5.1-08 per DS hub L41): the component gains the ADDITIVE secondary-emphasis treatment the DS hub documents for page-action secondaries ("secondaries share the anatomy at reduced emphasis" — DS hub `interactive/cta-button.md` L32; NOT a new variant — `empty-state`/`page-action` remain the only two variants; copy-free unchanged; ≥44pt/48dp target unchanged; the exactly-one-primary-per-screen rule intact — OBJ-5.1-04 stays State A's only primary). This is a `packages/ui-native` edit: additive, DS-hub-cited, consumed UNMODIFIED by every existing consumer (default emphasis = the current primary treatment; the implementation story's DOX pass refreshes the root cta-button contract bullet).
- **Tap → fire-and-forget composition → OS sheet:** one tap starts ONE export run (the re-entry guard): FIFO-queued entries read + direct meta read → `serializeSnapshot` → cache temp write → `expo-sharing` handoff of the file URI → the OS save sheet. Export has NO loading state and NEVER triggers State E (spec L198 reserves State E for folder write / restore; spec L202 gives export only "+ transient success") — the OS sheet appearing IS the visible handoff feedback. The sheet call passes ONLY the file URI + `mimeType: "application/json"` (technical routing, not copy — no dialogTitle/subject/extra fields, no invented copy).
- **Double-tap / re-entry:** a repeat tap while an export run is in flight is a SILENT NO-OP (the 7.1/7.3 re-entry-guard family generalized; the control stays visible + live, NEVER disabled). A tap while the page is in a setup/change State E run is ALSO a silent no-op (spec L122 single-operation rule — no concurrent actions). After the sheet resolves, the guard is open again.
- **Success → the transient "Copy saved ✓"** (on the `sharedAction` resolution only): ONE polite SR announcement composing the frozen transient cell + the visible transient row, auto-reverting after an implementation-pinned delay (the spec is silent on duration; DEV pins ONE named constant — suggested ≈2500 ms — and the auto-revert test proves it; no announcement on revert). A re-tap during the transient starts a fresh export (newest explicit action wins; the transient is superseded/re-armed).
- **Every non-success outcome is SILENT:** `dismissedAction`, a rejected sheet promise, a fail-closed-rejected resolved shape, AND an app-side composition failure (store read reject, serialize throw, temp-write failure) all land the SAME calm arm — no error surface, no transient, no toast (UX-DR8; FR-46 "the OS owns failure"; the FR-43 silence family). Retry is MANUAL only: the user taps again. Observed + counted silently on the export side (test-observable counters only — the 7.2 `enqueueFailureCount` precedent).
- **Zero telemetry / zero nag:** the export control is a user-initiated ACTION — never registered with the zero-nag gate (the gate's registry stays EXACTLY as locked; a registry change would be a story-scope violation); the transient is action feedback, not a prompt; nothing app-side records the export or its outcome (E7-R05 no-transmit negative).
- **Page display commits ride the epoch/`cancelled` stale-suppression pattern** (the 7.1/7.3 precedent): leaving the page does not cancel an in-flight export (fire-and-forget); a superseded epoch's late sheet resolution changes nothing visible.
- **`ERR_*` vocabulary boundary (recorded explicitly):** NO new error code — the locked set stays exactly as recorded (the OS owns export failure per FR-46/ARCH §5 item 7); no existing code gains a second surface (NFR-9 one-code-per-surface — `ERR_STORE_READ_FAILED`'s surfaces stay the catalog/palate read arms; `ERR_BACKUP_FAILED`'s only surface stays 7.1's setup panel).

## Frozen-copy plan (exactly THREE additive cells; all TEXT frozen from page-spec 5.1)

| Planned key (DEV finalizes the key, never the TEXT) | TEXT (spec-frozen) | Source |
|---|---|---|
| `settingsExportSectionLabel` | `EXPORT / RESTORE` | spec L179 (as OBJ-5.1-02) |
| `settingsExportCtaLabel` | `Export a copy now` | spec L180/L254 (OBJ-5.1-08) |
| `settingsExportSavedLabel` | `Copy saved ✓` | spec L180/L254 (the transient; ✓ rides WITH the words — FR-49 "✓ never carries meaning alone" is satisfied by the composed cell bytes) |

Byte-pinned in `strings/content.test.ts` (the CPIN-7.1a/b + CPIN-7.3a/b precedent → CPIN-7.4a/b): byte-exact, distinct, exactly-once, no digit tokens, consumed-cells guard. No duplicate cell, no reworded existing cell (the 7.1 body, status row, Change folder, and failure-reason cells stay byte-green); the composed announcement reuses the frozen transient cell (no separate announcement copy).

## State-transition table (concurrency=true — REQUIRED before durability/concurrency ATDD or coding)

Export owns a small page-local state machine over the consumed seams. It does NOT touch the T-Q1…T-Q7 snapshot-writer spine (export never enqueues into the writer runtime); the only concurrency surface is the store FIFO read serialization + the page re-entry guard.

| # | State | Event / trigger | Precondition | Next state | Persisted effects | Ordering / precedence | Proving test (planned) |
|---|-------|-----------------|--------------|------------|-------------------|----------------------|------------------------|
| X1 | idle (State A or B) | `Export a copy now` tapped | re-entry guard open; page not in a setup/change State E run | composing → OS-sheet handoff (fire-and-forget) | NONE (export persists nothing) | the entries read is QUEUED on the store FIFO (executes only after every open save transaction settles — never observes uncommitted rows); the meta read stays direct; the save path never awaits export work; the control is never disabled | node arms: one FIFO-queued read per tap; the read never interleaves an open save transaction (the 7.2 C01-6/I01-6 phantom-row class, re-proven for export) |
| X2 | export run in flight | repeat `Export a copy now` tap | an export run is in flight | silent no-op | none | the re-entry guard starts no second composition/sheet; the control stays visible + live, NEVER disabled | render + node arms: exactly ONE sheet invocation across rapid presses (7.4-COMP-001) |
| X3 | page State E (setup/change run in flight) | `Export a copy now` tapped | the page is locked by the single-operation rule (spec L122) | silent no-op (no composition started) | none | no concurrent actions; export never triggers State E itself; export works identically in State A/B whenever the page is idle | render arm: tap during State E = zero compositions, zero sheet calls |
| X4 | sheet resolved | `shareAsync` resolves void (build/Sharing.d.ts L12) — the port maps EVERY settled sheet to `sharedAction` (Android SharingModule.kt L80–83 resolves unconditionally at OnActivityResult, no resultCode inspection; iOS SharingModule.swift L26–31 resolves on every dismissal permutation) | composition committed + the handoff was accepted | transient-shown | none | success = the sheet-level shared resolution; the OS owns the actual save; ONE polite announcement + the visible transient row; auto-revert timer armed | node/render: the transient shows on `sharedAction` ONLY |
| X5 | sheet resolved / composition failed | `dismissedAction` (injected-port-only reachability — production-UNREACHABLE: the production port maps every settled sheet to `sharedAction`; exercised only through the injected test ports D41-2/C41-7/W41-7) · rejected promise · fail-closed-rejected resolved shape · store-read reject · serialize throw · temp-write failure | — | idle (calm silent arm) | none | ZERO error surface in every arm (UX-DR8; FR-46 the OS owns failure; the FR-43 silence family); observed + counted silently; NO new ERR code; retry = manual re-tap only | node arms ×6: every non-success outcome leaves zero surface, zero writes, zero announcements |
| X6 | transient-shown | revert timer elapses (the DEV-pinned constant) | transient shown | idle (transient removed) | none | auto-revert is automatic (no user action, no announcement on revert) | render: the transient row disappears after the pinned delay |
| X7 | transient-shown | `Export a copy now` re-tapped | transient shown; previous run settled | composing (fresh run) | none | newest explicit action wins; the transient is superseded/re-armed by the fresh run's outcome | render/node: re-tap during the transient starts a fresh export |
| X8 | page exit during an export run | settings page unmounts / focus lost | a run is in flight | the run CONTINUES (fire-and-forget); its late outcome changes nothing visible | none | leaving the page never cancels an in-flight export; the epoch/`cancelled` suppression commits nothing on a superseded epoch | node/render arm: unmount mid-run never surfaces anything late |

- **Cancellation/abort:** none added — the OS sheet is the only cancellation surface and its dismissal is the OS-owned outcome (X5's silent arm); no app-side cancel path exists.
- **Symmetric concurrency case:** a setup/change tap while an export run is in flight rides the EXISTING 7.1/7.3 re-entry guards unchanged — export triggers NO State E and locks nothing (spec L198 reserves State E for folder write / restore); the two paths share no writer state (export touches neither the writer runtime nor the backup folder).
- **Store columns/rows touched:** NONE. No meta row, no `entries` write, no schema/migration change; `META_SEED_ROWS` stays `[]`.
- **Interleaving with in-flight saves:** the FIFO-queued read is the ONLY data-layer interleaving; it is serialization, not awaiting — a save never blocks on, waits for, or fails because of export work (and vice versa).

## Readiness gates (story-orchestrator assignment; verdicts recorded at creation)

1. **Acceptance coverage — PASS.** The epics.md AC block (L1331–1336) is carried verbatim above with the Requirements-grounded (L1327) and Interleave-contract (L1329) rows verbatim, plus the out-of-scope line (L1338). AC mapping: **AC1** (Then — fire-and-forget OS-save-sheet write + the transient "Copy saved ✓" auto-revert + ✓ never alone per FR-49) → 7.4-UNIT-001 (the invocation-seam/fire-and-forget/transient decision arms) + 7.4-COMP-001 (the sheet-invoked-exactly-once, polite-announcement, auto-revert render arms; the ✓-rides-text cell pin) + the X4/X6/X7 table rows; **AC2** (And — identical with no folder configured, independent of automatic backup health) → the State A export arm + the backup-health-independence arm (export reads NO backup state whatsoever — no meta eligibility read, no folder reference, no writer runtime; the X1 row's "persisted effects: NONE" IS the independence proof) + the X3 concurrent-run arm. FR-46 consequence bullets: works-unconfigured → AC2 arms; writes-current-catalog-to-save-sheet → the composed-bytes + handoff arms; fire-and-forget/OS-owns-failure → X5's silent arms + the no-ERR-code boundary; transient-auto-reverts → X4/X6. FR-49's "✓ never carries meaning alone" → the transient cell bytes pair ✓ with the words; the FULL FR-49 page inventory + negative-inventory test stays 7.6's (7.4 adds the export objects only).
2. **Dependencies/eligibility — PASS.** `epic-7: in-progress` in sprint-status.yaml (L331; already active — NOT touched by this creation). 7-1/7-2/7-3 all `done` (L332–334). 7.1's foundation verified done (PR 670, 78d3a46d…; record sha256 1357b7cf…) — `serializeSnapshot` (139 L, the locked envelope), `backup-read.ts` (150 L, the entries seam), `readRecordOwnedSnapshotMeta`; the settings page family landed through 7.3 (merge close 20ec1c2a) is 7.4's mount surface. 7.2/7.3 are page-family neighbors, NOT data dependencies (FR-46 independence).
3. **Change surface — PASS.** Expected files: `apps/mobile/app/settings.tsx` (614 L, size-watch — section 3 gains label + export control + transient + the trigger/outcome arms), `packages/ui-native/src/components/cta-button.tsx` (additive secondary-emphasis treatment within page-action, DS-hub-cited), `apps/mobile/src/strings/en.ts` (460 L — exactly THREE additive cells), `apps/mobile/src/strings/content.test.ts` (957 L — CPIN-7.4a/b), NEW `apps/mobile/src/services/backup/export-decisions.ts` (pure outcome resolver) + NEW `apps/mobile/src/services/backup/manual-export.ts` (the composition/handoff adapter — the expo-sharing import lives in exactly ONE production file there or beside `platform.ts`, deferred dynamic-import discipline so the Node/render lanes never load it), `apps/mobile/app/settings.render.test.tsx` (sanctioned re-pins + new arms), tests beside each seam, `apps/mobile/package.json` + `pnpm-lock.yaml` (expo-sharing). **NO engine-core edits; NO schema/migration change; NO new ERR code; no 7.2/7.3 path touches; `backup-read.ts`/`CATALOG_SELECT`/`palate-read.ts` shapes untouched.**
4. **Independent failure modes + evidence cost — PASS (arms enumerated).** (a) Sheet dismissed → silent idle (X5). (b) Sheet promise rejected / fail-closed shape → the SAME silent arm (X5). (c) Composition failure (read/serialize/temp-write) → the SAME silent arm, observed + counted (X5). (d) Double-tap during composition → one composition, one sheet (X2). (e) Tap during setup/change State E → silent no-op (X3). (f) Re-tap during the transient → fresh run (X7). (g) Page exit mid-run → fire-and-forget continues, nothing surfaces late (X8). (h) Zero folder configured → identical behavior (AC2 arms). Evidence cost: Node + render lanes through the truncated wrappers; the FIFO-serialization arm re-proves the 7.2 phantom-row class for the export read (C01-6/I01-6 pattern); device save-sheet presentation, native AT, spoken output, and representative-ARM stay pending/no-claim (E7-R11 — the external-integration obligation is bounded to the invocation seam).
5. **Scope-growth check — PASS (no split).** 7.4 is ONE mechanism: compose the locked bytes → hand to the OS sheet → transient-or-silence. No second independently-shippable mechanism exists inside it; restore (7.5) and the full settings page (7.6) are separately shippable stories. Splitting is NOT required.
6. **State-transition table — REQUIRED (`concurrency=true`).** Recorded above (`## State-transition table`); durability/concurrency ATDD and coding must not start before its proving tests are scaffolded. The export state machine never re-derives the T-Q spine (export never enters the writer runtime).
7. **Boundaries 7.4 ↔ 7.1/7.2/7.3/7.5/7.6 — PASS.** 7.4 does NOT own: the engine internals or the backup folder (7.1's), the auto path (7.2's), the change-folder flow (7.3's), restore (7.5 — OBJ-5.1-09, the document picker, States C/D never render at 7.4), and the 7.6 full-page assembly with its FR-49 inventory test (section 4 About NEVER renders at 7.4; the page renders sections 1/2/3(Export-only)). Out-of-scope violations are story-boundary failures, not scope freedom.
8. **Frozen-copy discipline — PASS.** Exactly THREE additive visible cells (the table above — TEXT frozen from page-spec 5.1 copy table OBJ-5.1-07/08; suggested keys listed, the implementer finalizes the key, never the TEXT), each additive DISTINCT key (NFR-9), byte-pinned in `strings/content.test.ts`, no digit tokens; no duplicate/reworded existing cell; the composed announcement reuses the frozen transient cell; the sheet handoff carries no copy of any kind.
9. **Interleave contract — PASS (obligation recorded).** TEA ATDD red scaffolds BEFORE DEV covering the three epics.md-named families: **no-folder operation**, **OS-sheet handoff**, and **transient-confirmation**; each executed ≥1 time through the truncated wrappers and observed FAILING before implementation — never carried committed-but-never-executed (standing record convention).
10. **Cheap structure checks — PASS.** Sizes at base HEAD 20ec1c2a: `settings.tsx` 614, `en.ts` 460, `content.test.ts` 957, `serializer.ts` 139, `backup-read.ts` 150, `auto-snapshot.ts` 260, `settings.render.test.tsx` (7.1/7.3 suites). Expected growth: `settings.tsx` +~80–150 (size-watch, no standing gate); en.ts +3 lines; content.test.ts +pin block; cta-button +the additive treatment; NEW export Node tests + render arms. Module boundaries: services never render; pure decision modules are copy-free/store-free/RN-free (Node-lane testable); exactly ONE production file imports expo-sharing. No workflow registration (owner-approved Actions pause); zero-nag registry unchanged; no RQ-4.1 surface touches; no test wrappers run in THIS creation task (no behavioral surface exists yet; no receipt).

## Sequence-defect rule (binding)

Adding `expo-sharing` (NOT currently installed — verified absent from `apps/mobile/package.json` and `pnpm-lock.yaml` at base HEAD) changes `pnpm-lock.yaml`, which triggers the sequence-defect rule: the OpenVEX re-baseline (`security/AGENTS.md` + `docs/security-remediation/`) MUST happen in the SAME wave as the lock entry, BEFORE tree-keyed devcontainer certification is requested (the 7.1 wave-3 precedent). **Explicit implementation obligation.** The RN-core-`Share` alternative was evaluated and REJECTED architecturally: RN core `Share.share` shares text/URLs into the share sheet and cannot hand a FILE payload to an OS save-to-files sheet — it is NOT an equivalent OS-file-sheet capability, so there is no justified deviation from the architecture-approved dependency (ARCHITECTURE.md L193: "expo-sharing approved — covers the share sheet and backup save sheet; required by AD-9/AD-5 export, approved by stack owner 2026-08-02"). Resolve the version SDK-aligned (the `expo install`/`bundledNativeModules` resolution for SDK 57, matching the `expo-file-system@57.0.2` pattern); the store privacy labels and the offline-always constitution stay literally true (expo-sharing is OS-owned sheet transport, not a network client — the static network-ban gate must stay green).

## Tasks / Subtasks

- [x] Task 1 — TEA ATDD red scaffolds FIRST (AC: 1, 2; interleave contract)
  - [x] Red families: no-folder operation, OS-sheet handoff, transient-confirmation — execute each ≥1 time through the truncated wrappers and observe FAILING before implementation (a committed-but-never-executed scaffold is never carried as a freeze receipt).
- [x] Task 2 — Export composition + handoff (AC: 1, 2)
  - [x] `export-decisions.ts`: the pure outcome resolver (sharedAction → confirm; dismissed/rejected/fail-closed shapes → silent) mirroring `share-send-decisions.ts`; fail-closed on malformed inputs; Node-lane tested.
  - [x] `manual-export.ts`: the composition/handoff adapter — FIFO-queued `readEntries` + direct `readRecordOwnedSnapshotMeta` + `serializeSnapshot` (UTC clock) + cache temp write under the CONSUMED `SNAPSHOT_FINAL_FILE_NAME` + the single-file expo-sharing port (URI + `mimeType: "application/json"` ONLY) + best-effort temp cleanup that never masks the outcome; every failure observed + counted silently; never throws to the caller.
- [x] Task 3 — Settings page section 3 (AC: 1, 2)
  - [x] The `EXPORT / RESTORE` section label + the export `CtaButton` page-action SECONDARY (identical in State A and State B; never disabled; the re-entry guard + the State E no-op arm) + the transient row (polite announcement on show, auto-revert after the pinned constant) + the epoch/`cancelled` suppression.
- [x] Task 4 — cta-button additive secondary treatment (AC: 1)
  - [x] The DS-hub-cited page-action secondary emphasis (reduced emphasis, same anatomy/target, token-styled — no raw dp/pt; not a new variant; existing consumers byte-green via the default emphasis).
- [x] Task 5 — Frozen copy + FIFO serialization proof (AC: 1, 2)
  - [x] The THREE additive `en.ts` cells byte-pinned (CPIN-7.4a/b); existing CPINs byte-green.
  - [x] The FIFO-serialized read arms: the export read never interleaves an open save transaction; the phantom-row negative re-proven for the export artifact class (C01-6/I01-6 pattern); zero persisted effects asserted in every arm.
- [x] Task 6 — Dependency + terminal verification + lifecycle (AC: all)
  - [x] Add `expo-sharing` SDK-aligned; OpenVEX re-baseline SAME-WAVE with the lockfile entry (BEFORE tree-keyed certification); the source-security/network-ban surfaces stay green.
  - [x] Terminal lint/typecheck/format per chain; Node + render lanes green with positive authoritative totals; the C01-7 section-boundary census re-pinned with an explicit 7.4 reason (section 3 gains the SANCTIONED export bytes; restore/section-4 bytes stay absent); gates: externalized-strings, zero-nag (registry unchanged), network-ban.
  - [x] No device lane claimed: OS save-sheet presentation, native AT, spoken output, representative-ARM stay pending/no-claim. Story file Status → done is stamped at MERGE close; sprint-status transitions after ready-for-dev are the orchestrator's.

## Dev Notes

### Verified repo facts (read before writing — do not re-derive)

- `apps/mobile/app/settings.tsx` (614 L post-7.3): the header comment (L43–48) still says sections 1/3/4 are 7.6's — 7.4 AMENDS that partition for section 3's export portion (the comment + the C01-7 re-pin say so with explicit 7.4 reasons; sections 1/4 stay never-rendering). `BackupSectionState` L83+; State B render + the 7.3 Change folder control L462+; section 2 label L505; busy-Pressable/re-entry-guard patterns L353+/L520+; the render tail (styles) ends the file. Section 3 mounts after section 2 inside the single ScrollView.
- Consumed seams: `serializer.ts` — `serializeSnapshot(entries, exportedAt, recordMeta)` (fixed key order; meta values must be strings; device-local keys REJECTED), `readRecordOwnedSnapshotMeta` (exact-"1" sentinels only), `SNAPSHOT_FORMAT_ID`/`SNAPSHOT_FORMAT_VERSION`; `backup-read.ts` — `createBackupSnapshotReader(query).readEntries()` (the full-schema-column read in authoritative order); `atomicity.ts` L49/L52 — `SNAPSHOT_FINAL_FILE_NAME`/`SNAPSHOT_TEMP_FILE_NAME` (consumed, never re-declared); `auto-snapshot.ts` L82–83 — `SnapshotFifoQueue` (`enqueue<T>(job): Promise<T>`) and L145–146 — the `queuedReadEntries` wrapper (the FIFO pattern 7.4 reuses); `runtime-access.ts` — `getStoreRuntime()`/`createStoreQuery()`; `share-send-decisions.ts` — the 6.4 outcome-resolver precedent (`sharedAction` vs the calm arm).
- Copy: `en.ts` L442–456 the 7.1/7.3 backup cells (byte-frozen); `content.test.ts` CPIN-7.1a/b L791+/L853+, CPIN-7.3a/b L895+/L933+ — 7.4 appends CPIN-7.4a/b in the same shape. The settings render suite's export negatives (L135–137 "Export a copy now" + the C01-7 census) are the sanctioned re-pin sites.
- `packages/ui-native/src/components/cta-button.tsx` (68 L): `variant: "empty-state" | "page-action"` only — no emphasis axis yet; the DS hub (`interactive/cta-button.md` L32, L40–44) documents page-action primary/secondary pairing and pins OBJ-5.1-08 as page-action secondary.
- `apps/mobile/package.json` L24: `"expo-file-system": "57.0.2"` (direct dep); `expo-sharing` ABSENT (package.json + pnpm-lock.yaml both verified at base HEAD).
- sprint-status.yaml: L331 `epic-7: in-progress` (unchanged); L335 `7-4-manual-export: backlog` — THIS creation's only sprint edit (→ `ready-for-dev`). `last_updated` (L2 comment + L44 field) is preserved VERBATIM per this task's contract (the 7.1/7.3 create-task precedent; the merge worker advances it); `action_items` (L406+) preserved verbatim.

### Binding design decisions (readiness, committed at HEAD)

- **Consume, never fork:** one serializer, one read seam, one file-name constant, one outcome-resolver shape (6.4's), one FIFO discipline (7.2's). No export-specific engine module beyond the thin composition adapter; prefer page-level arms over new abstractions.
- **The FIFO read decision (above) is binding:** the entries read rides `StoreRuntime.writeQueue`; the meta read stays direct; export writes no bookkeeping and no meta.
- **The control is never disabled (FR-46):** default in every state — State A and State B alike, including while backups fail (AC2: independent of automatic backup HEALTH); the sheet handoff is the visible feedback; repeat presses are silent no-ops.
- **Every failure is silent (FR-46/UX-DR8/E7-R06):** the OS owns the sheet outcome; app-side composition failures ride the same silence family; NO new ERR code (the vocabulary stays locked); retry is manual re-tap only.
- **The transient is the ONLY success signal:** shown on `sharedAction` only, announced politely ONCE, auto-reverts after the DEV-pinned constant (≈2500 ms suggested), no announcement on revert; ✓ always rides the words (FR-49).
- **Zero telemetry, zero nag:** nothing app-side records the export or its outcome (E7-R05); the control is never registered with the zero-nag gate (registry unchanged — a registry change is a story-scope violation).
- **Purity:** `export-decisions.ts` is copy-free/store-free/RN-free (Node-lane testable); `manual-export.ts` takes everything injected (no store import — the composition root binds the singletons, the 7.2 adapter precedent).

### Failure modes watch list

- Composing a DIFFERENT format or reading through `CATALOG_SELECT`/the Catalog batched read instead of `backup-read.ts` — divergent-artifact and frozen-seam violations.
- A direct (non-FIFO) export read racing an open save transaction — the phantom-row hazard in an exported file.
- Any meta write, timestamp refresh, or writer-runtime enqueue from the export path — export is NOT a backup write.
- An error surface for any export outcome (a toast, a panel, a new ERR code, a second surface for an existing code) — FR-46/UX-DR8/NFR-9 violations.
- A disabled or health-gated export control; a second composition/sheet from rapid taps; export starting during State E.
- A divergent temp-file name (re-declaring the constant), a temp file left behind on success without best-effort cleanup, or cleanup masking the outcome.
- Registering the export control or the transient with the zero-nag gate; any telemetry of the export.
- Rendering restore (OBJ-5.1-09) or section 4 at 7.4; touching `.github/workflows/`; widening any frozen seam; scope creep into 7.5/7.6.
- Remediation wave 1 residual (E7-R11 device-pending obligation — the 6.4-sibling platform-quirk class, risk-7-4-dismissed-arm-unreachable-transient): the transient-on-dismissal quirk — `shareAsync` resolves void (build/Sharing.d.ts L12) and BOTH platform modules resolve unconditionally on settle (Android SharingModule.kt L80–83, no resultCode inspection; iOS SharingModule.swift L26–31 resolves on every dismissal permutation), so the production port can only emit `sharedAction`: EVERY settled sheet → `show-transient` → the frozen "Copy saved ✓" + ONE announcement fire even when the user dismissed without saving; the `dismissedAction` → `stay-calm` arm is production-UNREACHABLE (injected-port-only: D41-2/C41-7/W41-7 — the resolver's decision arm is UNCHANGED, no code change). Device probe (when the lane opens): dismiss the save sheet on the owned AVD — the frozen transient + announcement are EXPECTED to fire (recorded behavior, not a regression).
- Remediation wave 1 residual (E7-R11 device-pending obligation, risk-7-4-temp-cleanup-vs-os-read): the [sheet-settled → OS-read-complete] consumption window — the OS chooser resolves at OnActivityResult (Android SharingModule.kt L80–83) / on dismissal (iOS SharingModule.swift L26–31) while the chosen target reads the FileProvider content URI at its own LATER time (target cold start); the adapter's best-effort cleanup deletes the temp immediately after the JS promise settles, so the sync delete can win the race against the target's content read — a failed/partial export with ZERO error surface (the OS-owned failure the app never learns about; iOS same window; the re-export's delete-stale-first can also strike a file a still-reading target holds). Cleanup policy RE-CONFIRMED (parent decision, not re-chosen): app-side cleanup stays sequenced against the app-observable sheet settlement because the app cannot observe OS read completion; deferred/next-run cleanup MOVES rather than closes the same race (the next run's stale-delete can strike a still-reading target identically) — the tradeoff is recorded honestly and the residual rides E7-R11. Device probe (when the lane opens): on the owned AVD export → pick a slow-cold-start target → verify the copy's integrity at the target.

### Testing requirements

- Node lane (`scripts/dev/test-unit.sh --filter=mobile`): the export decision arms (outcome resolver ×4+), the composition adapter over temp/cache seams (one FIFO-queued read per tap, same-envelope bytes, `isAppOwnedSnapshotText` accepts the export bytes, zero persisted effects in every arm), the failure/cancel silent arms, the double-tap/State E no-op arms.
- Real-store lane: the I01 arm over real migrated SQLite — the FIFO-serialized export read never interleaves an open save transaction (the phantom-row negative, export class); zero meta/entries writes.
- Render lane (`scripts/dev/test-unit.sh --render --filter=mobile`): the section-3 control matrix (export present in State A AND State B; never disabled; one sheet invocation per tap; tap during State E = no-op; transient shows on success + polite announcement + auto-revert; re-tap during the transient) + the re-pinned section-boundary/census negatives (restore/section-4 bytes stay absent).
- Freeze suites byte-green or explicit sanctioned re-pins; `scripts/dev/test-e2e.sh smoke` after the app-surface change (regression sanity only — no Epic 7 acceptance rests on it).

### Previous story intelligence (7.1 + 7.2 + 7.3, done)

- 7.1: the locked envelope + `isAppOwnedSnapshotText` are the format authority — export composes the SAME bytes; the wave-1 bookkeeping order and the re-entry guard/epoch suppression mechanics are proven patterns to reuse page-locally; the ownership name-class rule applies to the BACKUP folder only — the app cache directory is not an ownership surface.
- 7.2: the FIFO read serialization (`queuedReadEntries`) is the proven phantom-row fix — 7.4 consumes the same discipline for the same artifact class; silence (FR-43) is the family template for export's failure arms; silent counters are the observation pattern.
- 7.3: the page-level-arms-over-new-abstractions preference; the sanctioned re-pin discipline (explicit reasons, byte-identical assertions); `last_updated` preserved verbatim at creation; the section-boundary census (C01-7) is the re-pin site 7.4 extends.
- House patterns: pure decision modules beside consumers with Node-lane tests; additive cells/hooks with byte-equivalent semantics; single-importer native-module files with deferred dynamic imports; size-watch without a standing gate.

### Latest tech information

Web research: NOT performed — the one new external surface (`expo-sharing`) is architecture-approved and version-resolved SDK-aligned at implementation time from the local `bundledNativeModules` resolution (the Context-Resolution Hierarchy, local-first); the consumed app surfaces are all local and verified from the installed sources above. DEV MUST verify the exact `expo-sharing` API surface (`shareAsync`, `isAvailableAsync`, options shape) against the installed declaration files before wiring (hierarchy rule 1).

### Project Structure Notes

- Modified: `apps/mobile/app/settings.tsx` (section 3 + arms), `packages/ui-native/src/components/cta-button.tsx` (additive secondary emphasis), `apps/mobile/src/strings/en.ts` (+3 additive cells), `apps/mobile/src/strings/content.test.ts` (CPIN-7.4a/b), `apps/mobile/app/settings.render.test.tsx` (re-pins + arms), `apps/mobile/package.json` + `pnpm-lock.yaml` (expo-sharing + the same-wave OpenVEX re-baseline), tests beside each seam.
- NEW: `apps/mobile/src/services/backup/export-decisions.ts`, `apps/mobile/src/services/backup/manual-export.ts` (+ the single expo-sharing import site).
- NOT touched: the engine core modules (`queue.ts`/`atomicity.ts`/`round-trip.ts`/`ownership.ts`/`setup-decisions.ts`/`setup-state.ts`/`ports.ts`/`platform.ts`/`writer-runtime.ts`), `auto-snapshot.ts`/`auto-backup-decisions.ts` (7.2's), `change-folder-flow.ts` (7.3's), `backup-read.ts`'s locked shape, `catalog-read.ts`/`palate-read.ts`, RQ-4.1 machinery, `packages/domain`, `.github/workflows/` (owner-approved Actions pause), other worktrees, the sprint `epic-7` line, `last_updated`, `action_items`.

### References

- [Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md L1321–1338 (Story 7.4 verbatim; whole-file sha256 fd3a510b8d25ce194729654a6c0f70906335c0e781707185ebf471084d27af47)]
- [Source: _bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md L587–593 (FR-46 + consequences) · L614–618 (FR-49: the inventory + "✓ never carries meaning alone")]
- [Source: _bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md §5 L114 (item 7: manual export — OS save sheet, works unconfigured, the OS owns the outcome) · L182 (constitution: the only outward paths are OS-owned) · L193 (expo-sharing approved; required by AD-9/AD-5 export)]
- [Source: design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md — section table L117, OBJ registry L136–138, section 3 spec L177–181, states L190–202 (State E L198; export "+ transient success" L202), interaction L209, copy table L254, spacing L290–292]
- [Source: design-artifacts/D-Design-System/components/interactive/cta-button.md — page-action pairing L32 (secondaries share the anatomy at reduced emphasis), usage table L40–44 (OBJ-5.1-08 page-action secondary)]
- [Source: _bmad-output/test-artifacts/test-design-epic-7.md — contract 4 (the silence/honesty partition: 7.4's export outcome is OS-owned), risks E7-R05/R06/R11, 7.4-UNIT-001 (P0, DEV) + 7.4-COMP-001 (P0, DEV+TEA) L152–153, tag map L98, test-levels row L189, external-integration boundary L199]
- [Source: AGENTS.md root — "Backup engine & one-time setup contract" (7.1/7.2/7.3 bullets: the engine seams, the FIFO serialization contract, the meta-read rule, settings page body, frozen-copy discipline), the cta-button contract bullet, and "Token-Optimized Agent Protocol"]
- [Source: _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/tickets/story-backup-engine-one-time-setup-plan.md, 7-2-automatic-snapshot-after-every-save.md, 7-3-change-folder-plain-file-format.md (previous-story records: readiness gates, state-transition tables, boundaries, failure watch lists, the FIFO wave-1 record)]
- [Source: _bmad-output/project-context.md — constitution (zero telemetry/zero-nag/offline-always), the locked error-code set, AD-5 backup/restore rules ("Manual export works unconfigured via OS save sheet; OS owns failure"), the DS/layering rules]

## Dev Agent Record

### Agent Model Used

hf:zai-org/GLM-5.3-Flash (synthetic/hf:zai-org/GLM-5.3-Flash) — dev-story-leaf, Story 7.4 STEP 6 implementation.

### Debug Log References

- RED observation (before any implementation edit): export-decisions+manual-export 19/19 RED at the named planned-module guards; export-sqlite+structure 6 pass / 4 RED (I41-1, I41-2, ST41-3, ST41-4); content.test.ts 24 pass / 2 RED (CPIN-7.4a/b); W41 render arms RED against absence. Interleave contract observed, never carried committed-but-never-executed.
- Node lane green: 635 tests / 78 suites, 0 failed (includes export-sqlite I41-1/I41-2 over real migrated SQLite + the X3 lockfile-parity re-baseline). Render lane green: 37 suites / 606 tests. Typecheck + lint green.
- Gates green: externalized-strings (+3 additive cells), zero-nag (registry unchanged, 3 entries), network-ban, purity, token-only-styling, import-boundaries, circular-deps.
- Dependency wave: expo-sharing@57.0.11 (bundledNativeModules ~57.0.11, exact pin; tilde would pull 57.0.21 below the 7-day release-age policy); OpenVEX version 5 re-baseline SAME-WAVE (statement timestamps pinned, patch hash unchanged); source-security regression 30/30; receipt security/dependency-change-story7-4.json; X3 lockfile-parity re-baselined with the frozen-install + restricted-diff proof.
- expo-sharing API surface verified from the INSTALLED declarations (hierarchy rule 1): `shareAsync(url, options?) → Promise<void>`, `isAvailableAsync()`, options `{mimeType, UTI, dialogTitle, anchor}` — the sheet-level resolution IS the completion signal; the port maps resolved → sharedAction, rejected → the calm arm.

### Completion Notes List

- Consumed, never forked: one serializer (serializeSnapshot), one read seam (backup-read), one file-name constant (SNAPSHOT_FINAL_FILE_NAME imported), one outcome-resolver shape (6.4's), one FIFO discipline (7.2's queuedReadEntries). Zero engine-core edits; export never enters getSnapshotWriterRuntime; META_SEED_ROWS stays [].
- The FIFO read decision is binding and proven: I41-1 pauses a save between INSERT and COMMIT over REAL migrated SQLite, fires the export mid-window (the read does NOT dispatch inside the open transaction), fails the COMMIT (rollback), and the exported bytes contain NO phantom row (readsLog [1, 1] — never the mid-window count 2). I41-2 pins zero meta/entries writes over the real store.
- Recorded scaffold corrections (all in the implementation evidence digest): I41-1 step-0 clean export run restored (the 7.2 C01-6 element dropped in transcription; assertions byte-identical); I41-1 step 4 reads the SHEET-HANDOFF capture (the adapter's cleanup deletes the temp before exportNow settles — a stronger form of the same check); W41-2 flattens the CtaButton style array (the palate flattenedStyleOf precedent); W41-8 arms fake timers BEFORE the press (a real pending timer cannot be advanced); render literals swapped to the frozen CPIN-7.4a cells (byte-identical assertions).
- Binding semantics recorded: X5 counts EVERY non-success outcome (dismissed included) as observed + counted silently; the re-entry/State-E no-ops are NOT failures (C41-6 pins failureCount 0). The transient is superseded by a fresh outcome's silence (the ✓ never outlives the run it referred to). The export epoch is page-local and dies with the mount; the unmount bump supersedes pending resolutions (X8).
- cta-button: the additive `emphasis` axis within page-action (DS hub L32/L41) — secondary = bgSurface fill + hairlineWidth borderHairline border + textPrimary label, pressed one step up (bgRaised), never amber; default emphasis keeps every existing consumer byte-green (catalog/palate render suites green).
- The single expo-sharing binding lives in manual-export.ts as a DEFERRED dynamic import (shareSnapshotFileViaOS); the production cache seam (createAppCacheTemp) rides the deferred expo-file-system import over Paths.cache — platform.ts's census-pinned static single-binding stays intact (ST1-1 green), and the adapter's core stays injected/pure (ST41-4 green).
- Pending/no-claim unchanged: device save-sheet UX, the OS's actual save, native AT, spoken output, representative-ARM (E7-R11 invocation-seam boundary). No device lane claimed.

### File List

- apps/mobile/src/services/backup/export-decisions.ts (NEW — the pure outcome resolver)
- apps/mobile/src/services/backup/manual-export.ts (NEW — the composition/handoff adapter + the single deferred expo-sharing binding + the production cache seam)
- apps/mobile/src/strings/en.ts (the THREE additive export cells)
- apps/mobile/app/settings.tsx (section 3 export surface: label + control + transient + trigger/outcome arms + the partition-comment amendment)
- packages/ui-native/src/components/cta-button.tsx (the additive page-action secondary emphasis)
- apps/mobile/package.json + pnpm-lock.yaml (expo-sharing@57.0.11 direct dep)
- security/project015.openvex.json (version 5 re-baseline)
- security/dependency-change-story7-4.json (NEW — the dependency-change receipt)
- scripts/tests/source-security-regression.test.cjs (version 5 binding)
- apps/mobile/src/navigation/wiring-lockfile.test.ts (X3 re-baseline with recorded proof)
- apps/mobile/src/strings/content.test.ts (NOT modified — the CPIN-7.4a/b scaffold pins bound as-is)
- apps/mobile/app/settings.render.test.tsx (mock registration + the DEV-bound sheet counts + the 4 recorded scaffold corrections)
- apps/mobile/src/services/backup/export-sqlite.test.ts (the 2 recorded scaffold corrections; assertions byte-identical otherwise)
- apps/mobile/src/services/backup/manual-export.test.ts + export-decisions.test.ts + structure.test.ts (NOT modified — the scaffolds bound as-is)
- AGENTS.md (the Manual export contract bullet + the cta-button contract amendment)
- _bmad-output/test-artifacts/verification-story-7-4-implementation.md (NEW — the evidence digest)

### Change Log

- 2026-09-22 — Story 7.4 STEP 6 implementation (dev-story-leaf): the manual export landed over the consumed engine (export-decisions + manual-export + settings section 3 + cta-button secondary emphasis + the THREE additive cells); expo-sharing@57.0.11 added SDK-aligned with the SAME-WAVE OpenVEX version-5 re-baseline (before tree-keyed certification); Node lane 635/635, render lane 606/606, the seven targeted gates green, source-security 30/30; recorded scaffold corrections carried in the evidence digest; no device lane claimed.

- 2026-09-22 — Story context created by canonical bmad-create-story (ultimate context engine analysis completed — comprehensive developer guide created); sprint-status `7-4-manual-export: backlog → ready-for-dev` (single-line edit; `last_updated` preserved verbatim per the task contract).
- 2026-09-22 — Source-ref correction before readiness-map hash-binding: the epics.md line refs aligned to the verified block (Requirements grounded L1327, Interleave contract L1329, AC block L1331–1336; the L1321–1338 source span and out-of-scope L1338 unchanged). No content change — the verbatim carries are byte-identical.

## Remediation wave 1 note (2026-09-22 — record-only; zero production/test changes)

Review wave 1 fixed two MEDIUM findings (risk-external-integration class) through RECORD amendments only — no `.ts`/`.tsx` edit, no test change:

- **risk-7-4-dismissed-arm-unreachable-transient — FIXED.** Proven from the installed `expo-sharing@57.0.11` sources: `shareAsync` returns `Promise<void>` (build/Sharing.d.ts L12); Android SharingModule.kt L80–83 resolves `pendingPromise` unconditionally at OnActivityResult with no resultCode inspection; iOS SharingModule.swift L26–31 resolves on dismissal for every (activityType, completed) permutation. Production can therefore emit ONLY `sharedAction`: every settled sheet maps to `sharedAction` → `show-transient` → the frozen "Copy saved ✓" + ONE announcement fire even when the user dismissed without saving. X4's trigger column above was corrected accordingly and X5's `dismissedAction` arm was re-anchored to injected-port-only reachability (exercised only through the injected test ports D41-2/C41-7/W41-7). The resolver's `dismissedAction` decision arm is UNCHANGED (no code change — parent decision); its production unreachability is recorded. Sibling clauses that enumerate `dismissedAction` among the non-success outcomes (the outcome-seam bullet, the silence bullet, the cancellation/abort note, the Dev Agent Record bindings) read as DECISION arms over injected ports — this note re-anchors their production reachability to `sharedAction`-only. The transient-on-dismissal platform quirk is the 6.4-sibling class and rides E7-R11 as a device-pending obligation with its probe: dismiss the save sheet on the owned AVD — the frozen transient + announcement are EXPECTED to fire (recorded behavior, not a regression).
- **risk-7-4-temp-cleanup-vs-os-read — FIXED.** The [sheet-settled → OS-read-complete] consumption window is recorded: the OS chooser resolves at OnActivityResult/on dismissal while the chosen target reads the FileProvider content URI at its own LATER time (target cold start), and the adapter's best-effort cleanup deletes the temp immediately after the JS promise settles — the sync delete can win the race against the target's content read (a failed/partial export with ZERO error surface — the OS-owned failure the app never learns about; iOS same window; the re-export's delete-stale-first can also strike a file a still-reading target holds). Parent decision — cleanup policy RE-CONFIRMED (not re-chosen): app-side cleanup stays sequenced against the app-observable sheet settlement because the app cannot observe OS read completion; deferred/next-run cleanup MOVES rather than closes the same race (the next run's stale-delete can strike a still-reading target identically). The tradeoff is recorded honestly and the residual rides E7-R11's device-pending obligations with its probe: export → slow-cold-start target → verify the copy's integrity at the target.

Record amendments: the X4/X5 rows above, the two watch-list residual bullets, `7-4-transition-table.json` (the mirrored rows + the residuals array; its `storyFileSha256` re-bound to this amended file — `recordedAtHead` stays the historical recording head), the verification digest's wave-1 caveats section, and the root AGENTS.md Story 7.4 bullet's honesty caveats. Every unamended clause is preserved byte-for-byte.

## Merge Close (bookkeeping)

- 2026-09-22 — Story 7.4 merged and closed: PR 675 MERGED (mergeCommit oid 6a4cd85202cee2145ef5eafae84092c9d12896bd — the rebase/fast-forward landed the exact accepted candidate sha on main; PR record + observability during the owner-approved Actions pause, no hosted checks by design); merge-evidence packet `.kilo-tmp/loop7-4/merge-evidence-story-7-4.md` sha 2e093ba3b3b79575f7f2168fe86f96ceeba678c5ffa7d18373c0a7d1b0bcb937 archived to `.git/implementation-loop-015/merge-evidence-story-7-4.md`; release ruling ACCEPT (rulings 1); founder devcontainer-qualification receipt 3304feccbe3e7c76fb6ff65b1a0ca2586680d4b8 (exact candidate tree); post-merge full gate GREEN on merged main (turbo 19/19, unit 758/758, render 608/37, integration 71/71, smoke C1 7/7 strings COLD_START 8891 ms). E7-R11 device-pending obligations remain pending/no-claim (sheet-dismissal transient behavior; cleanup-window integrity probe). Advisories recorded in the story record (12 wave-1 LOW + 2 wave-2 LOW, all non-blocking).


## Original story contract

As a user,
I want to export a copy of my record at any moment, folder or no folder,
so that I can always take my data with me on my own initiative.

**Requirements grounded:** FR-46 ("Export a copy now" at any time, independent of automatic backup; works with no folder configured; writes the current catalog to the OS save sheet; fire-and-forget; success shows the transient "Copy saved ✓" that auto-reverts).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — no-folder operation, OS-sheet handoff, and transient-confirmation tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** any catalog state — with or without a configured backup folder
**When** "Export a copy now" is invoked
**Then** the current catalog writes to the OS save sheet fire-and-forget, and success shows the transient "Copy saved ✓" that auto-reverts (and ✓ never carries meaning alone — accompanying text per FR-49)
**And** export works identically with no folder configured, independent of automatic backup health

**Out of scope:** restore (7.5), settings page assembly (7.6).
