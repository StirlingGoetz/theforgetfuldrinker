---
baseline_commit: 99695453e256c918f34589b4619ca110e59c6702
---
# Story 3.8: Draft Continuity & Discard

Status: ready-for-dev

## Story

As Drew,
I want my half-finished pour to survive anything my phone does to it,
so that an interruption never costs me a tasting note.

## Dependencies and Scope

- Complete sprint-status auto-discovery selected `3-8-draft-continuity-discard`, the first backlog story. Stories 3.1–3.7 are done and Epic 3 remains in-progress; preserve the complete sprint ledger, GATE NOTE block, and retrospective action items.
- Epic 2 supplies the machinery this story consumes, all already shipped: the `draft` singleton table + ≤500 ms trailing-edge write scheduler + upsert builder (2.3), the draft read seam with resumable-payload semantics (2.4), the launch-resume routing branch (`draftResume` → `/log/new`, 2.4), the ＋ bottom-bar action (`router.push("/log/new")`, 2.4), the `DrillInHeader` cancel (✕) mode (2.1), and the failure-observed draft write channel (2.3 remediation). Stories 3.1–3.6 supply the complete capture state this story persists. Story 3.7's naming function is untouched — the draft stores raw values, never a derived name.
- Own the draft payload projection (serialize/parse/dirty predicate), the restore-on-mount wiring, the persist-on-interaction wiring with boundary flushes, the ✕/back discard arms with the frozen confirmation copy, and the draft-discard seam (cancel pending + delete row through the single-writer queue). No save transaction belongs here: the draft row is cleared by explicit Discard (this story) or successful save (3.9) — nothing else.
- No route, component-package, dependency, network, schema, migration, entry-write, verdict, or catalog change belongs here. No new error code: the draft write path stays silent (observed + counted), and the log flow's only user-visible error remains 3.9's `ERR_ENTRY_WRITE_FAILED` (NFR-9).
- Device-kill/relaunch capture (Journey J6 device arm), native assistive-technology evidence, and representative ARM release qualification remain pending/no-claim; this story neither satisfies nor blocks those independent obligations.

## Acceptance Criteria

1. **Persist on every interaction (FR-9; debounced ≤500 ms per the 2.3 contract).** Given the log flow with all capture fields (3.1–3.6), when any user value changes (type, origin, flavors, intensity axes, distillery fact, expression), the complete in-progress state persists to the `draft` singleton row through the existing scheduler — trailing-edge ≤500 ms, identical payload never re-schedules, the LAST payload wins — and a boundary flush executes any pending write on app background and on navigation-away unmount. The persisted payload covers user-entered values only (unset values are omitted — an all-unset form serializes to the empty payload `{}`), with a fixed key order so repeated serialization of unchanged state is byte-identical.
2. **Silent byte-for-byte resume (FR-9 + FR-18 completion).** Given a persisted draft, when the log flow mounts — via ＋, via the 2.4 launch-resume branch, or via first-ever open with an orphan draft — the form restores the exact persisted values silently: no message, no spinner, no screen-reader announcement. Restore is verbatim: preselection never re-fires, dependent reset cascade never fires, screen-reader first-materialization announcements never fire for mount-derived state, and re-serializing the restored state reproduces the stored payload byte-for-byte. Where presentational expansion gates a persisted selection's visibility it is derived at restore (an expanded-family type and any non-starter flavor tag render their chips selected), with the associated expansion announcements still suppressed. FR-18's ＋-resume is complete: the persisted Draft is restored, not restarted.
3. **Discard affordance and frozen confirmation (FR-10).** The header exit is the ✕ cancel affordance with the externalized "Discard entry" accessibility label, and both OS back paths are gated to behave identically: the Android hardware/gesture back is intercepted, and the iOS interactive swipe-pop is disabled (or intercepted) so no gesture can exit a dirty Draft without the confirmation. Given an empty Draft (no user content), ✕/back exits immediately with no prompt. Given a dirty Draft, a single quiet confirmation shows the frozen copy "Discard this entry?" with [Keep] [Discard] (verbatim, founder-level change control): Keep dismisses the prompt and returns to the intact form; Discard clears the draft row and exits.
4. **Draft lifecycle ownership (AD-4 groundwork).** The draft row is cleared only by an explicit Discard (here) or a successful save (3.9's transaction) — never by navigation alone, never by a no-op interaction, never by restore. The discard path cancels any pending debounced payload and sequences the delete through the single-writer queue so a pending or in-flight write can never resurrect a cleared row; scheduling and the unmount flush are suppressed after discard. An interrupted save preserves the entire Draft — this story ships the draft lifecycle that guarantee rides on; the save transaction and its failure surface remain 3.9's.

## Tasks / Subtasks

- [ ] Task 1 — Freeze Story 3.8 acceptance tests before production changes (AC: 1–4).
  - [ ] Reference `_bmad-output/test-artifacts/test-design-epic-3.md` Journeys J6/J7 and risk E3-R3 in a Story 3.8 test-design delta; demonstrate named RED failures for the absent payload projection, restore, discard arms, and discard seam before implementation.
  - [ ] L1 pure coverage: payload round-trips over every field class (type incl. expanded-family ids, preselected origin, deselected origin, flavor subsets incl. non-starter ids, each intensity axis at null/0/0.5/1, named distillery, Other text, expression), byte-equal re-serialization, empty-payload `{}` equivalence, tolerant parse of unknown ids and malformed payloads, delete-statement shape, flush-then-delete ordering.
  - [ ] L2 render coverage (jest-expo + RNTL): resume renders persisted values with zero announcements; interaction schedules within the ≤500 ms window (fake timers); ✕/back empty-exits immediately; ✕/back dirty shows the frozen confirmation; Keep returns intact; Discard clears and exits.
- [ ] Task 2 — Draft payload projection (AC: 1, 2).
  - [ ] Add a dependency-free, RN-import-free draft payload module (serialize with omit-when-unset semantics and fixed key order; parse tolerantly; content/dirty predicate that agrees with the read seam's resumable-payload rule).
  - [ ] Derive restore-time expansion for expanded-family type selections and non-starter flavor tags; keep the picker sheet, filter text, and Other-vs-named sheet mode out of the payload.
- [ ] Task 3 — Persist-on-interaction and boundary flush (AC: 1).
  - [ ] Wire `log/new.tsx` to schedule the serialized payload through the existing `StoreRuntime.draft` seam on every user-value change (no-op identical payloads never schedule).
  - [ ] Flush pending writes on app background (AppState) and on navigation-away unmount; register the write-failure observer only to preserve the silent, counted channel — never a user-visible error.
- [ ] Task 4 — Restore on mount (AC: 2).
  - [ ] Read the draft row once on mount through the existing read seam (a pre-boot rejection resolves to a fresh form, matching the 3.2/3.3 pattern) and apply persisted values verbatim — no preselection, no cascade resets, no announcements, tolerant of unknown/retired ids.
- [ ] Task 5 — Discard semantics and draft-discard seam (AC: 3, 4).
  - [ ] Switch the header exit to the ✕ cancel affordance with the new externalized accessibility label; gate both OS back paths (Android back handler; iOS swipe-pop disabled/intercepted) to the same arms.
  - [ ] Add the frozen confirmation copy ("Discard this entry?" / Keep / Discard) to the strings table (externalized, additive; OS-native dialog as the default mechanism) and implement empty-exits-immediately vs dirty-confirms.
  - [ ] Add a composition-root-owned discard seam: build the delete statement beside the upsert builder, cancel/supersede pending payloads, sequence the delete through the write queue with the same failure channel, and suppress post-discard scheduling and the unmount flush.
- [ ] Task 6 — Verify and complete records (AC: 1–4).
  - [ ] Run the capped mobile Node and render wrappers plus integration/quality gates with positive task/test counters; use `VERBOSE=1` only if a red digest lacks its root cause.
  - [ ] Confirm no device-kill/E2E/native-a11y/ARM claim is made, perform the DOX pass (record the draft-continuity/discard contract in the root `AGENTS.md`), and keep exactly one Completion Notes List and one File List with truthful checkbox state.

## Dev Notes

### Decisions and Guardrails

- **Payload contract (pinned for ATDD):** `{ "type": string, "origin": string, "flavors": string[], "intensity": { "sweetDry"?: number, "lightFull"?: number, "smoothPunchy"?: number }, "distillery": string, "expression": string }` — every key omitted when unset, `intensity` present only when ≥1 axis is answered (per-axis omission otherwise), `origin` serialized as the single selected id (adaptive-single capture), `distillery` as the single string value whether named-selected or Other text (the sheet-internal named-vs-Other highlight is transient sheet state, not draft data). Fixed key order; stable deterministic serialization. Missing keys, explicit nulls, unknown/retired ids, and malformed payloads parse tolerantly as their unset/verbatim analogues — never a crash, never silent migration (AD-7).
- **Dirty = user content only.** The empty-Draft arm, the read seam's resumable-payload rule (`{}`/`""`/null/undecodable ⇒ absent), and the launch decision's `draftPresent` must agree: an all-unset form is empty everywhere. Never derive dirtiness from presentational state.
- **Restore is verbatim and silent.** Persisted type/origin/flavor/intensity/distillery/expression values are applied exactly; `getPreselectedOriginForType` and the type-cascade reset run only on live user transitions, never on restore. The expansion announcement (3.5), the suggestion-row first-materialization announcement (3.3), and any other announcement effect must not trip on mount-derived state — gate announcements to user-initiated transitions (e.g., initialize transition-tracking refs from restored values). No "welcome back" copy exists anywhere.
- **Discard race discipline.** Discard must (1) deliver-or-cancel the pending payload first, (2) enqueue the singleton delete after it through the write queue (FIFO: upsert-then-delete ⇒ cleared), and (3) suppress further scheduling and the unmount flush so a straggler timer can never resurrect the row. The unmount flush alone (navigation without discard) must never clear the row.
- **Draft write failure is silent.** The 2.3 failure channel already observes and counts every rejection; registering the screen observer must not introduce user-facing copy, a Quiet Error, a toast, or a new code. FR-12's inline notice is 3.9's alone (NFR-9: the only error this page can raise).
- **Dialog mechanism.** Use the OS-native alert (zero invented visual language, calm chrome); the behavioral contract (frozen title + [Keep] [Discard], Keep = safe action, Discard = destructive) is what tests pin. A page-local overlay is the fallback only if platform fidelity fails — page-local per UX-DR9/AD-2, never promoted to `packages/ui-native` (no second use). All dialog copy flows through the strings table (externalized-strings gate).
- **Do not change the header title.** The WDS spec pins "New Entry", but Story 3.1's accepted shape renders `logActionLabel` ("Log a pour") — an existing, reviewed deviation. Keep it; a title change is a separate copy decision, not this story's.
- **Back gesture parity.** Register the back handler while mounted: empty ⇒ default back (exit), dirty ⇒ consume the event and show the confirmation. Keep/Discard mirror the ✕ arms exactly. The iOS swipe-pop must not bypass the confirmation — disable the screen's interactive-pop gesture (expo-router/native-stack screen options) or intercept it; the header ✕ remains iOS's discard affordance.
- **Restore-vs-input race.** The mount read is asynchronous; user input can land before it resolves. The restore applies exactly once on mount and never overwrites user input that arrived first (a user value change before the read resolves discards the stale restore) — and the read's payload must not race the census reads (independent seams, no interaction).
- **No new dependency, no schema/migration change, no domain change.** The payload module is mobile app logic (capture orchestration stays in mobile per epic-3-context) but must stay RN-import-free so it tests in plain Node.
- **Leave the system working end-to-end:** every existing 3.1–3.6 behavior (cascade resets and announcements, picker, autocomplete, intensity NULL semantics, disabled origin, census reads) must survive unchanged alongside the new persistence layer; the 3.1 dependency-observer seam stays intact.

### Existing Files and Change Seams

| Path | Current state | Change / preserve |
|---|---|---|
| `apps/mobile/app/log/new.tsx` | In-memory `useState` only; `DrillInHeader` exit `kind: "back"` → `router.back()`; no draft read/write; no verdict bar (3.9). | Add restore-on-mount, schedule-on-change, background/unmount flush, ✕ cancel exit + back-gesture interception, discard arms. Preserve all cascade/reset/announcement/census behavior and the 3.1 observer seam. |
| `apps/mobile/src/data/draft-writer.ts` | 2.3 pure core: `DRAFT_DEBOUNCE_WINDOW_MS = 500` pin, trailing-edge scheduler, `buildDraftUpsertStatement` (singleton id=1). | Additive: a delete-statement builder beside the upsert builder. Preserve the 500 ms pin, singleton discipline, and existing emission shape. |
| `apps/mobile/src/data/connection.ts` | `createDraftRuntime` → `DraftRuntime` (scheduleWrite/flushWrite/setWriteErrorObserver/writeErrorCount), failure-observed through the write queue; wired in `initStore`. | Additive: the discard seam (cancel pending + FIFO delete + suppression) with failure-channel parity. Preserve the composition-root wiring and failure-count semantics. |
| `apps/mobile/src/data/draft-read.ts` | Read seam: absent/empty/undecodable payload ⇒ null; singleton id=1 SELECT. | Reused unchanged for restore. |
| `apps/mobile/src/navigation/launch-decision.ts` + `boot.ts` + `_layout.tsx` | `draftResume` branch already routes `/log/new`; boot reads the draft row. | Unchanged; reuse as FR-18 launch-arm evidence. |
| `apps/mobile/app/(tabs)/_layout.tsx` | ＋ pushes `/log/new`. | Unchanged; resume happens by the screen's own mount read. |
| `apps/mobile/src/strings/en.ts` | No draft/discard keys yet; additive table with voice rules (no bare OK/Cancel). | Add the ✕ label + frozen confirmation copy keys; extend frozen-copy pins byte-exact. |
| `packages/ui-native/src/components/drill-in-header.tsx` | `exit.kind: "back" \| "cancel"` with ✕ glyph — both modes shipped. | Reuse `cancel`; no component change. |
| `apps/mobile/src/log/intensity-state.ts` | Nullable axes + `projectIntensity` ("explicit for the later draft/save consumers"). | Reuse for the payload projection; do not alter NULL semantics. |
| `apps/mobile/src/data/runtime-access.ts` | `getStoreRuntime`/`createStoreQuery` holder. | Reused; no change. |
| Existing tests | `new.render.test.tsx` (L2, 320 lines), `draft-runtime/draft-singleton/debounce/debounce-timing/draft-read.test.ts` (L1), `entries-migration.atdd.test.ts` (L3 real-SQLite harness pattern). | Extend/add focused suites; never weaken existing pins. |

Suggested new paths: `apps/mobile/src/data/draft-payload.ts` (+ node tests) co-located with the other draft seams; avoid helper files under `apps/mobile/app/` because Expo Router treats that tree as routes.

### Testing Requirements

- L1 (mobile Node wrapper): serialize/parse/dirty table + byte-equal round-trip property (restore → re-serialize equals stored payload) across the field-class matrix including mixed null/undefined/absent; delete statement carries the singleton id and no payload; flush-then-delete FIFO ordering and post-discard suppression at the seam level.
- L2 (mobile render wrapper): resumed render arms (restored type enables origin; expanded-type and non-starter-flavor chips visibly selected; values in fields); fake-timer scheduling within 500 ms and no-op suppression; ✕ and BackHandler parity for empty/dirty; Alert frozen copy byte-exact; Keep intact vs Discard clears+exits; navigation-alone unmount never clears; zero AccessibilityInfo announcements during resume.
- L3 (mobile Node wrapper, real migrated SQLite per the 2.3/3.1 harness pattern): schedule → flush → `readDraftRow` byte-equal round-trip; discard deletes the row; pending-write resurrection impossible under the real queue.
- Wrappers: `scripts/dev/test-unit.sh --filter=mobile` and `--render --filter=mobile`, then `scripts/dev/test-integration.sh`. Every green must expose positive work/test counts; no raw-runner or zero-work success is evidence.
- Evidence boundaries: no device kill/relaunch (J6 device arm), no E2E, no native AT, no representative-ARM claim — those remain carried pending obligations.

### Previous Story Intelligence

- Story 3.7's accepted pattern: pure helpers co-located beside their seams, node-testable, never under `app/`; exact export inventories preserved; wrapper counters cited with explicit evidence limitations. Follow the same boundary discipline.
- Capture values are wire ids (`scotch`, `american_single_malt`, …) while visible labels live in `strings/en.ts` — restore/persist wire ids only; labels re-derive from existing options.
- Story 3.6/3.7 records survived remediation by keeping exactly one Completion Notes List, one File List, and truthful checkbox state; carried advisories were never relabeled. Write the record that way from the first pass.
- Story 3.4's preselection is a live-transition behavior with its own frozen announcement copy — restore must not re-trigger it (the seed announces on live selection only).
- Recent commits (3.7 lifecycle/docs) changed no app source; implement from current source, not story snippets.

### Architecture and Technical Context

- AD-4 owns the draft lifecycle: write on every field change → clear on save or restore; a completed capture never leaves a resumable draft. This story implements the write/restore/discard halves; 3.9 executes the clear in its save transaction.
- AD-5⑥ (7.5) also discards the draft on restore — keep the new discard seam reusable from the composition root, but restore-time discard is not this story's wiring.
- AD-13 launch routing (draft resume precedence) and the ＋ action are 2.4-shipped; AD-14's single long-lived connection and no-per-row-I/O rules bind the mount read (one read) and the debounced writes.
- No external version research is required: the only new APIs are React Native platform surfaces (AppState, BackHandler, OS alert) under the pinned Expo SDK 57 — no new dependency, nothing for the constitution/dependency gates to review.
- Purity/boundary gates: `draft-payload.ts` must carry zero Expo/RN/Node-API imports (mobile Node wrapper consumes it); screens never touch Drizzle or raw SQL directly — all draft statements stay behind the data-layer seams.
- The externalized-strings gate and voice rules apply to the three new frozen strings; the network ban and consistency gates re-run in CI as usual.

### References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 3 goal/coverage note, lines 682–686; Story 3.8, lines 830–852]
- [Source: `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md` — FR-9, lines 216–222; FR-10, lines 224–230; FR-12, lines 240–246; FR-18, lines 303–314; draft-resume assumption, line 798]
- [Source: `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md` — AD-3, lines 77–81; AD-4, lines 83–87; AD-5, line 93; AD-11, lines 125–129; AD-13, lines 137–141; AD-14, lines 143–147; draft ER, lines 247–251]
- [Source: `design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md` — exit points, lines 51–55; discard button, lines 164–172; header, lines 150–161; page/component states, lines 426–450; technical notes, lines 467–478]
- [Source: `_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/EXPERIENCE.md` — 1.1 states, lines 28–33; interaction patterns, lines 65–73]
- [Source: `_bmad-output/test-artifacts/test-design-epic-3.md` — risk E3-R3, line 28; reliability rule, line 38; Journeys J6/J7, lines 66–67; L3 guidance, line 50]
- [Source: `_bmad-output/implementation-artifacts/epic-3-context.md` — requirements, technical decisions, dependencies, lines 21–48]
- [Source: `_bmad-output/implementation-artifacts/3-7-derived-entry-naming.md` — record shape, seam discipline, evidence boundaries, lines 48–107]
- [Source: `apps/mobile/src/data/draft-writer.ts`, `draft-read.ts`, `connection.ts`, `runtime-access.ts`, `src/log/intensity-state.ts`, `apps/mobile/app/log/new.tsx`, `apps/mobile/app/(tabs)/_layout.tsx`, `apps/mobile/src/navigation/launch-decision.ts`, `packages/ui-native/src/components/drill-in-header.tsx`, `apps/mobile/src/strings/en.ts` — current implementation seams]
- [Source: `_bmad-output/project-context.md` — data/save rules, single-writer, timestamps, layering, testing, copy freeze]

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

## Change Log

- 2026-09-06: Story context created from sprint auto-discovery (`3-8-draft-continuity-discard`, first backlog story); status set to ready-for-dev.
