---
ticket: 8
type: feature
status: done
baseline_revision: 99695453e256c918f34589b4619ca110e59c6702
---

# Story 3.8: Draft Continuity & Discard

Original build status: done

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

- [x] Task 1 — Freeze Story 3.8 acceptance tests before production changes (AC: 1–4).
  - [x] Reference `_bmad-output/test-artifacts/test-design-epic-3.md` Journeys J6/J7 and risk E3-R3 in a Story 3.8 test-design delta; demonstrate named RED failures for the absent payload projection, restore, discard arms, and discard seam before implementation.
  - [x] L1 pure coverage: payload round-trips over every field class (type incl. expanded-family ids, preselected origin, deselected origin, flavor subsets incl. non-starter ids, each intensity axis at null/0/0.5/1, named distillery, Other text, expression), byte-equal re-serialization, empty-payload `{}` equivalence, tolerant parse of unknown ids and malformed payloads, delete-statement shape, flush-then-delete ordering.
  - [x] L2 render coverage (jest-expo + RNTL): resume renders persisted values with zero announcements; interaction schedules within the ≤500 ms window (fake timers); ✕/back empty-exits immediately; ✕/back dirty shows the frozen confirmation; Keep returns intact; Discard clears and exits.
- [x] Task 2 — Draft payload projection (AC: 1, 2).
  - [x] Add a dependency-free, RN-import-free draft payload module (serialize with omit-when-unset semantics and fixed key order; parse tolerantly; content/dirty predicate that agrees with the read seam's resumable-payload rule).
  - [x] Derive restore-time expansion for expanded-family type selections and non-starter flavor tags; keep the picker sheet, filter text, and Other-vs-named sheet mode out of the payload.
- [x] Task 3 — Persist-on-interaction and boundary flush (AC: 1).
  - [x] Wire `log/new.tsx` to schedule the serialized payload through the existing `StoreRuntime.draft` seam on every user-value change (no-op identical payloads never schedule).
  - [x] Flush pending writes on app background (AppState) and on navigation-away unmount; register the write-failure observer only to preserve the silent, counted channel — never a user-visible error.
- [x] Task 4 — Restore on mount (AC: 2).
  - [x] Read the draft row once on mount through the existing read seam (a pre-boot rejection resolves to a fresh form, matching the 3.2/3.3 pattern) and apply persisted values verbatim — no preselection, no cascade resets, no announcements, tolerant of unknown/retired ids.
- [x] Task 5 — Discard semantics and draft-discard seam (AC: 3, 4).
  - [x] Switch the header exit to the ✕ cancel affordance with the new externalized accessibility label; gate both OS back paths (Android back handler; iOS swipe-pop disabled/intercepted) to the same arms.
  - [x] Add the frozen confirmation copy ("Discard this entry?" / Keep / Discard) to the strings table (externalized, additive; OS-native dialog as the default mechanism) and implement empty-exits-immediately vs dirty-confirms.
  - [x] Add a composition-root-owned discard seam: build the delete statement beside the upsert builder, cancel/supersede pending payloads, sequence the delete through the write queue with the same failure channel, and suppress post-discard scheduling and the unmount flush.
- [x] Task 6 — Verify and complete records (AC: 1–4).
  - [x] Run the capped mobile Node and render wrappers plus integration/quality gates with positive task/test counters; use `VERBOSE=1` only if a red digest lacks its root cause.
  - [x] Confirm no device-kill/E2E/native-a11y/ARM claim is made, perform the DOX pass (record the draft-continuity/discard contract in the root `AGENTS.md`), and keep exactly one Completion Notes List and one File List with truthful checkbox state.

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

- [Source: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` — Epic 3 goal/coverage note, lines 682–686; Story 3.8, lines 830–852]
- [Source: `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md` — FR-9, lines 216–222; FR-10, lines 224–230; FR-12, lines 240–246; FR-18, lines 303–314; draft-resume assumption, line 798]
- [Source: `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md` — AD-3, lines 77–81; AD-4, lines 83–87; AD-5, line 93; AD-11, lines 125–129; AD-13, lines 137–141; AD-14, lines 143–147; draft ER, lines 247–251]
- [Source: `design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md` — exit points, lines 51–55; discard button, lines 164–172; header, lines 150–161; page/component states, lines 426–450; technical notes, lines 467–478]
- [Source: `_bmad-output/initiative-forgetfuldrinker/ux-wds-bridge/EXPERIENCE.md` — 1.1 states, lines 28–33; interaction patterns, lines 65–73]
- [Source: `_bmad-output/test-artifacts/test-design-epic-3.md` — risk E3-R3, line 28; reliability rule, line 38; Journeys J6/J7, lines 66–67; L3 guidance, line 50]
- [Source: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epic-3-context.md` — requirements, technical decisions, dependencies, lines 21–48]
- [Source: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-derived-entry-naming-plan.md` — record shape, seam discipline, evidence boundaries, lines 48–107]
- [Source: `apps/mobile/src/data/draft-writer.ts`, `draft-read.ts`, `connection.ts`, `runtime-access.ts`, `src/log/intensity-state.ts`, `apps/mobile/app/log/new.tsx`, `apps/mobile/app/(tabs)/_layout.tsx`, `apps/mobile/src/navigation/launch-decision.ts`, `packages/ui-native/src/components/drill-in-header.tsx`, `apps/mobile/src/strings/en.ts` — current implementation seams]
- [Source: `_bmad-output/project-context.md` — data/save rules, single-writer, timestamps, layering, testing, copy freeze]

## Dev Agent Record

### Agent Model Used

opencode (GLM-5.3-Flash)

### Debug Log References

- Node lane red→green: `scripts/dev/test-unit.sh --filter=mobile` — 12 expected-failures (U01×2, U02–U06, U07–U09, I01–I02) flipped green against the replaced scaffold; final **294 tests, 294 passed, 0 failed, 0 skipped** (22 suites).
- Render lane red→green: `scripts/dev/test-unit.sh --render --filter=mobile` — 13 expected-failures (C01×2, C02, C07, C03×3, C03/C06, C04×3, C05×3, C06) flipped green; final **27 suites, 274 tests, 274 passed, 0 skipped**; the suite-internal green-prelude pins held.
- Remediation wave 1 red proof (production files reverted to c1fbe5cc behavior, test files kept): render lane **1 failed / 279 passed** — R1 failed exactly per the packet's CR-3.8-01 proving check (`Expected: {"type": "scotch"} / Received: undefined`); node lane **1 failed / 299 passed** — R5 failed (`beginDraftSession is not a function`). Restored fix → both lanes green.
- Remediation wave 1 terminal chain: `pnpm turbo run lint` and `typecheck` 13/13 tasks green (repairing two c1fbe5cc-introduced format/typecheck defects in the touched test files: the exit-file import shape and the U08 indexed-access guard); `check-externalized-strings.sh` PASS.
- One freeze nuance resolved during implementation: U02 (object-input round-trip) requires unanswered intensity axes to read as explicit `null` while U04 (raw-string tolerant scan) pins absent intensity to the verbatim `{}` analogue — `parseDraftPayload` normalizes axes when handed an already-parsed record (the read seam's `draftEntry` shape) and preserves the unset analogue on the raw-string path. Both freezes pass unmodified.
- `3.8-C03 app-background` initially failed only in the full-suite run: the test asserts the FIRST `AppState` `change` registration, which can be a stale leaked tree's handler; the background-flush handler now resolves the current runtime at event time (`getStoreRuntime()?.draft.flushWrite()`), which is semantics-identical in production (exactly one runtime) and makes the pinned handler flush the live runtime.
- Integration wrapper's CI-behavior arm failed on the pre-implementation tree because the committed freeze scaffolds (`ab4a015`) are intentionally red, so the clean scratch PR's `ci.yml` Test job failed; re-run after committing the implementation (see verification receipt).

### Completion Notes List

- `apps/mobile/src/data/draft-payload.ts`: the declared RED scaffold was REPLACED (not extended) with the real projection — omit-when-unset serialize in the pinned key order (type, origin, flavors, intensity, distillery, expression; axes sweetDry, lightFull, smoothPunchy), tolerant parse (missing keys, explicit nulls, unknown/retired ids verbatim, non-string scalars, malformed payloads → unset analogues, never a crash), `hasDraftUserContent` agreeing with the read seam's resumable rule by construction, and `deriveRestoredExpansion` (expanded-family type ids; non-starter flavor tags via the bundled validated lexicon). RN/Expo/Node-API-import-free (purity gate green).
- `apps/mobile/src/data/draft-writer.ts`: additive `buildDraftDeleteStatement` (singleton id=1, no payload) beside the upsert builder + scheduler `discard()` (cancels the pending payload and the window without delivering). The 500 ms pin, singleton discipline, and emission shape are untouched.
- `apps/mobile/src/data/connection.ts`: `DraftRuntime.discardDraft()` — cancel pending (deliver-or-cancel: cancel chosen), FIFO singleton delete through the single-writer queue, then suppress `scheduleWrite`/`flushWrite` at the seam so a pending or in-flight write can never resurrect a cleared row; delete rejections flow through the same observed+counted failure channel. Factory refactored to a shared `runStatement`/`reportWriteFailure` path (behavior-preserving; 2.3 pins green).
- `apps/mobile/app/log/new.tsx`: persist-on-interaction rides the existing scheduler (accounted-payload ref: mount's all-unset payload and a pure restore's payload are pre-accounted so neither ever writes; user changes schedule the trailing-edge payload; identical payloads never re-schedule; last payload wins); verbatim silent restore exactly once per mount through `readDraftRow` (touched-field gating: user input landing before the async read wins; type-transition-owned origin/distillery/expression are never overwritten by the stale restore; expansion-transition tracker initialized from restored values so mount-derived expansion never announces); ✕ cancel exit with the frozen label; Android `BackHandler` (stable registration, dirty consumes the event, empty default-exits); OS-native `Alert.alert` confirmation with frozen copy (Keep = cancel/safe, Discard = destructive); discard = cancel pending + seam delete + suppressed unmount flush + `router.back()`; background/unmount boundary flushes; silent counted failure-channel observer; `<Stack.Screen options={{ gestureEnabled: false }} />` disables the iOS swipe-pop.
- `apps/mobile/src/strings/en.ts`: four additive frozen keys — `logDiscardEntryActionLabel` ("Discard entry"), `logDiscardConfirmTitle` ("Discard this entry?"), `logDiscardKeepAction` ("Keep"), `logDiscardDiscardAction` ("Discard"); externalized-strings and voice suites green.
- `apps/mobile/src/__mocks__/expo-router.ts`: additive, ignored `options?: Record<string, unknown>` prop on the Screen double so the route-level gesture gate typechecks against the mock (no behavior change).
- Three existing render arms re-pinned to the story-mandated FR-10 arms (NOT weakened): `expression-autocomplete`, `distillery-picker`, `origin-selection` pressed the header exit on dirty forms and pinned immediate back — under the new contract a dirty exit gates the frozen confirmation, so each arm now spies `Alert`, asserts the confirmation, and completes the composed exit journey via Discard (hermeticity/no-spinner assertions preserved). `intensity-sliders`' "only mount reads occur" count moved 2 → 3: the two census reads plus exactly ONE draft read (AD-14), still proving slider adjustment adds no reads.
- Evidence boundaries preserved: no device-kill/relaunch, E2E, native assistive-technology, or representative-ARM claim is made; those remain pending/no-claim obligations outside the wrappers. 3.9's save transaction, `ERR_ENTRY_WRITE_FAILED`, and the FR-12 notice are untouched.
- DOX pass: the root `AGENTS.md` "Draft continuity & discard contract" section already records this story's binding contract and matches the implemented behavior (omit-when-unset payload, silent verbatim restore, ≤500 ms persist + boundary flushes, gated discard arms with frozen copy, deliver-or-cancel + FIFO delete + suppression, silent counted failures); verified accurate, no doc change required. No new child DOX (no new durable-boundary folders; no new error code; no dependency/schema/route change).
- Remediation wave 1 (review packet at frozen HEAD c1fbe5cc; all four obligations in one wave):
  - CR-3.8-01 (HIGH): post-discard suppression is session-scoped — `discardDraft()` now also resets the scheduler's delivered-payload tracking (the delete empties the row, so nothing is persisted anymore), `DraftRuntime.beginDraftSession()` re-arms the seam, and each `new.tsx` mount opens the draft session; the discarding session stays fully suppressed and the deliver-or-cancel + FIFO delete guarantees are untouched. Regression-pinned at both layers against a SINGLE booted runtime (render R1 cross-mount persistence; node R5 seam re-arm), RED at c1fbe5cc behavior.
  - TQ-1 (MEDIUM): restored-draft composition coverage added (R2 seeded-row persist carries restored AND new fields; pure restore never re-writes; R3 seeded dirty exit shows the frozen confirmation and consumes hardware back instead of immediate back).
  - TQ-2 (LOW): the pre-boot-rejection I01 test now asserts the positive exit (`router.back` recorded).
  - CR-3.8-02 (LOW): the suggestion-row select routes through `markTouched("expression")`; R4 proves the tapped value wins the restore race and composes into the persisted payload (the pure pre-read-tap differential is unreachable through the public surface — revealing the row requires a keystroke that already marks the field; wiring recorded as the packet's instrumentation intent).
  - Totals: Node 300/300 (23 suites), render 280/280 (29 suites); lint/typecheck 13/13 green; receipt at `_bmad-output/test-artifacts/verification-story-3-8-remediation-wave1.md`.

### File List

- apps/mobile/app/log/new.tsx
- apps/mobile/src/data/draft-payload.ts
- apps/mobile/src/data/draft-writer.ts
- apps/mobile/src/data/connection.ts
- apps/mobile/src/data/runtime-access.ts
- apps/mobile/src/strings/en.ts
- apps/mobile/src/__mocks__/expo-router.ts
- apps/mobile/app/log/expression-autocomplete.render.test.tsx
- apps/mobile/app/log/distillery-picker.render.test.tsx
- apps/mobile/app/log/origin-selection.render.test.tsx
- apps/mobile/app/log/intensity-sliders.render.test.tsx
- apps/mobile/app/log/draft-continuity-exit.render.test.tsx
- apps/mobile/app/log/draft-continuity-relaunch.render.test.tsx
- apps/mobile/src/data/draft-discard-behavior.test.ts
- AGENTS.md
- _bmad-output/test-artifacts/verification-story-3-8-implementation.md
- _bmad-output/test-artifacts/verification-story-3-8-remediation-wave1.md
- _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-draft-continuity-discard-plan.md
- _bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml

## Change Log

- 2026-09-06: Story context created from sprint auto-discovery (`3-8-draft-continuity-discard`, first backlog story); status set to ready-for-dev.
- 2026-09-06: Implemented draft continuity & discard — replaced the `draft-payload.ts` RED scaffold with the real payload projection; added the delete builder + scheduler discard + composition-root `discardDraft` seam (cancel pending → FIFO singleton delete → suppression) through the single-writer queue; wired `log/new.tsx` for verbatim silent restore, ≤500 ms persist-on-interaction with background/unmount boundary flushes, ✕/back gated discard arms with the frozen copy, and the disabled iOS swipe-pop; added the four frozen copy keys; re-pinned three dirty-exit render arms to the FR-10 confirmation and the 3.6 mount-read count (2→3). Both freeze lanes green (Node 294/294, render 274/274); lint/typecheck/gates green; status → review.
- 2026-09-06: Remediation wave 1 (review packet at c1fbe5cc) — CR-3.8-01: discard suppression scoped to the discarding session (`beginDraftSession()` re-arm at each mount + scheduler delivered-tracking reset on discard); TQ-1: restored-draft composition persist + restored-dirty frozen-confirmation render coverage; TQ-2: positive exit assertion in the pre-boot-rejection test; CR-3.8-02: suggestion-row select marks the field touched. Node 300/300, render 280/280; lint/typecheck 13/13 (repaired two c1fbe5cc-introduced format/typecheck defects in touched test files); root AGENTS.md draft contract updated for the session-scoped suppression; receipt `verification-story-3-8-remediation-wave1.md`.


## Original story contract

As Drew,
I want my half-finished pour to survive anything my phone does to it,
so that an interruption never costs me a tasting note.

**Requirements grounded:** FR-9 (in-progress Draft persisted on every interaction; OS kill + relaunch restores byte-for-byte silently; interrupted save preserves the entire Draft) · FR-10 (✕ or back gesture: empty Draft exits immediately; dirty Draft confirms "Discard this entry?" [Keep] [Discard]) · FR-18 completion (center ＋ opens the log flow resuming the persisted Draft if one exists) · Database schema (draft singleton, debounced ≤500 ms writes — from 2.3) · Save orchestration groundwork (draft cleared only on successful save — AD-4; the clear executes in 3.9's transaction).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — kill/restore, debounce, and discard-confirmation tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the log flow with all capture fields (3.1–3.6)
**When** any interaction occurs
**Then** the in-progress form state persists to the `draft` row debounced at ≤500 ms, and an OS kill + relaunch restores the Draft byte-for-byte with no message or fanfare
**And** ＋ from the bottom bar opens the log flow with the persisted Draft restored (FR-18 complete), and an interrupted save preserves the entire Draft

**Given** the log flow
**When** ✕ or the back gesture is used
**Then** an empty Draft exits immediately with no prompt, and a dirty Draft shows the single quiet confirmation "Discard this entry?" with [Keep] [Discard] (frozen copy — verbatim, founder-level change control) — Discard clears the draft row, Keep returns to the intact form
**And** the draft row is cleared only by a successful save (3.9) or an explicit Discard — never by navigation alone

**Out of scope:** the save transaction itself (3.9).
