---
baseline_commit: 74c3e76206f52838a7aafd8c7dd9fcf0aad61409
---
# Story 3.9: Verdict-as-Save & Write-Failure Handling

Status: review

## Story

As Drew,
I want tapping my verdict to be the whole act of saving,
so that logging a pour ends the moment I've judged it.

## Dependencies and Scope

- Complete sprint-status auto-discovery selected `3-9-verdict-as-save-write-failure-handling`, the first backlog story reading top-to-bottom. Stories 3.1–3.8 are done and Epic 3 is already in-progress — no epic activation transition occurred; the sprint ledger, GATE NOTE blocks, and retrospective action items are preserved verbatim.
- Consumes, all already shipped: the complete capture state (type cascade 3.1, distillery picker 3.2, expression autocomplete 3.3, adaptive origin 3.4, flavor tagging 3.5, intensity sliders 3.6), read-time entry naming (3.7), the draft engine (payload projection, ≤500 ms scheduler, restore, discard seam, `beginDraftSession` re-arm — 3.8), the `entries` table with verdict CHECK (3.1, whose schema comment already names 3.9 as the UUID/write owner), the single-writer `StoreRuntime.writeQueue` (2.3/3.8 — its comment already reserves "3.9 atomic capture"), the `QuietError` component (2.2), the seeded frozen `errorEntryWriteLog` string (2.2), and the `(tabs)/catalog` route (2.4).
- Owns: the `VerdictSelector` component (`packages/ui-native`, full capture/filter/display/edit mode matrix per UX-DR2/AD-8 — first use must not shrink it), the capture save transaction (entry INSERT + draft-row DELETE atomic in ONE transaction through the single-writer queue), the pinned verdict bar wiring (haptic tick → write → ✓ Saved morph → navigate), the inline `ERR_ENTRY_WRITE_FAILED` Quiet Error arm, and the < 60 s capture-budget measurement attempt.
- Not owned: catalog rendering beyond arrival-at-top (4.1), edit-save semantics (4.8 — the component ships its edit mode now but no screen consumes it yet), verdict filter/display consumers (4.2/4.3), backup snapshot trigger (7.2 — E7 treats a successful entry write as the save event; nothing to wire here), notes/price collection (4.4), no schema/migration change, no new error code (extending the locked seven is founder-level).
- Evidence boundaries: the J8 device arm (machine-timed complete capture) is attempted through the standing harness and recorded honestly — missing device prerequisites = could-not-measure, never a pass; native assistive-technology evidence and representative ARM qualification remain pending/no-claim obligations this story neither satisfies nor blocks.

## Acceptance Criteria

1. **Verdict tap IS the save (FR-8; NFR-8; UX-DR2 capture mode).** Given the complete log flow with naming (3.7) and draft continuity (3.8), when a verdict is tapped, the sequence haptic tick → local write (entry persisted — identity columns only; the display name is derived at read, never stored, per AD §4.3 / 3.7; `logged_at` set once, `activity_at` set) → ✓ Saved morph on the tapped verdict button → navigation to the catalog with the new entry at top executes as one gesture. No Save button, confirmation dialog, or summary screen exists anywhere in the flow. Screen-reader labels read "Save entry as Liked" etc.; the verdict vocabulary/order/icons are the locked `Disliked · Fine · Liked · Loved` / 👎 😐 👍 ⭐ set.
2. **Atomic draft clear (AD-4).** The draft singleton row is cleared in the SAME transaction as the entry write — a completed capture never leaves a resumable draft behind; restore never fires after save. A pending or in-flight debounced draft write can never resurrect the cleared row: the save delivers-or-cancels the pending payload, sequences the transaction after it through the single-writer FIFO queue, and suppresses further scheduling and the unmount flush for the saving session (the 3.8 `beginDraftSession` re-arm semantics are preserved for later sessions).
3. **Full verdict-selector mode matrix ships now (UX-DR2; AD-8).** The component is project-owned in `packages/ui-native` with its complete capture/filter/display/edit mode matrix and tests: capture = pinned save gesture; filter = chip-style single-select with "All" default semantics; display = read-only word/icon rendering; edit = pre-selected at the recorded value, single tap changes, independent of any page Save. The component is copy-free (the externalized-strings gate scans `packages/ui-native/src`): vocabulary words, icons, and all accessible wording arrive from callers; states cover default/selected/pressed; words are never icon-only; tap targets meet platform minimums.
4. **Reduced motion (UX-DR4; NFR-12).** The ✓ Saved morph degrades to an instant swap when the OS prefers reduced motion; no other animation is introduced.
5. **Write failure is the page's only error (FR-12; NFR-9; AD-11).** When the local write fails, `ERR_ENTRY_WRITE_FAILED` surfaces as an inline Quiet Error notice on the verdict bar: "Couldn't save — free up space and tap again." (frozen copy — verbatim, founder-level change control; the already-seeded `errorEntryWriteLog` cell, byte-exact). The entry is held in memory; the verdict tap retries the write; an explicit recovery action re-attempts the held write; discard (3.8 arms) stays available; the draft stays intact. No other error can be raised on this page; draft-write failures stay silent, observed, and counted (3.8).
6. **Capture budget (NFR-11; E3-R8).** The end-to-end capture path (open → type → verdict) is measured under the < 60 s budget with the result recorded; if the device prerequisite is absent the outcome is recorded as could-not-measure with the named missing prerequisite — never a pass from absence.

## Tasks / Subtasks

- [x] Task 1 — TEA ATDD red scaffolds before production changes (AC: 1–6; interleave contract).
  - [x] Save-transaction, draft-clear atomicity, reduced-motion, and failure-retry tests exist and FAIL first (J8/J9 oracles; risks E3-R4/E3-R6; L1/L2 per the 3.8 freeze pattern, L3 on the real migrated SQLite harness).
- [x] Task 2 — VerdictSelector component (AC: 3).
  - [x] Add `verdict-selector.tsx` to `packages/ui-native` with all four modes, copy-free props (values, icons, labels, SR wording from callers), default/selected/pressed states, platform tap targets, and its render suite.
- [x] Task 3 — Capture save transaction (AC: 1, 2).
  - [x] Add the entry INSERT projection (identity columns only; `name_override`/`notes`/`price_paid` NULL; sliders NULL when unanswered; `flavor_tags` closed-lexicon ids; local UUID via the already-present `expo-crypto`; `logged_at` + `activity_at` ISO 8601 UTC set once) and the atomic transaction (INSERT entry + DELETE draft singleton id=1) behind a node-testable data-layer seam.
  - [x] Sequence it through `StoreRuntime.writeQueue` after deliver-or-cancel of any pending draft payload; suppress further scheduling and the unmount flush for the saving session; preserve `beginDraftSession` re-arm semantics.
- [x] Task 4 — Verdict bar wiring (AC: 1, 4).
  - [x] Pin the verdict bar as chrome (hairline, flush) below the scroll; haptic tick on tap (RN core `Vibration` — zero-dependency choice, see guardrails); ✓ Saved morph on the tapped button (amber commitment moment); instant swap under prefers-reduced-motion; navigate to the catalog after the morph so the new entry (newest `activity_at`) is at top.
- [x] Task 5 — Failure arm (AC: 5).
  - [x] Render the inline Quiet Error on the verdict bar with the frozen `errorEntryWriteLog` copy byte-exact; hold the composed capture state; make the verdict tap (and the recovery action) retry the held write; keep both 3.8 discard arms available; prove no other error path exists on this page.
- [x] Task 6 — Strings and gates (AC: 1, 3, 5).
  - [x] Additive string keys: four "Save entry as {Verdict}" SR labels, the ✓ Saved morph copy, the recovery action label; frozen-copy pins byte-exact; externalized-strings gate green.
- [x] Task 7 — Verify and complete records (AC: 1–6).
  - [x] Run the capped mobile Node and render wrappers plus integration/quality gates with positive task/test counters; attempt the machine-timed < 60 s capture measurement through the standing harness and record the result or the explicit could-not-measure (recorded: could-not-measure — named prerequisite missing); perform the DOX pass; keep exactly one Completion Notes List and one File List with truthful checkbox state.

## Dev Notes

### Decisions and Guardrails

- **Save transaction contract (pinned for ATDD).** Sequence: (1) deliver-or-cancel the pending debounced draft payload, (2) enqueue the atomic transaction — one transaction containing the entry INSERT and the draft DELETE — after it through the single-writer FIFO `writeQueue`, (3) suppress further draft scheduling and the unmount flush for the saving session, (4) morph, (5) navigate. Failure inside the transaction rolls back both statements: no entry row, draft intact, `ERR_ENTRY_WRITE_FAILED`. This mirrors 3.8's discard race discipline — an upsert delivering before the transaction is harmless (the transaction deletes the row); nothing may deliver after it.
- **Entry projection.** Identity columns only: `type` (required), `origin?`, `flavorTags` (array of closed-lexicon ids, JSON-validated by the 3.1 CHECK), the three slider reals (NULL when unanswered — 3.6 semantics), `distillery?` (named selection or Other text ≤80), `expression?`; `name_override` stays NULL (naming is read-time per 3.7 — never store a display name); `notes`/`price_paid` stay NULL (not collected on this page); `verdict` required (CHECK-enforced); `id` = local UUID (`expo-crypto` `randomUUID` is already a dependency — no new package); `logged_at` and `activity_at` set once at save, ISO 8601 UTC (AD-12). Zod never blocks the save (form input never blocks; validation lives at system boundaries only).
- **Haptics choice.** Use React Native core `Vibration` for the tick: zero new dependency, offline-safe, no constitution/dependency-review surface. Escalating to `expo-haptics` is permitted only through the AD-10 constitution check + dependency gates; default to the zero-dependency path and record the choice.
- **Reduced-motion detection.** Resolve prefers-reduced-motion through React Native's accessibility APIs — verify the exact surface (`AccessibilityInfo.isReduceMotionEnabled`/event or equivalent) against the pinned RN 0.86 local declarations FIRST (context-resolution hierarchy: local .d.ts before any web source). The morph is the only animation this story introduces.
- **Copy ownership.** `VerdictSelector` is copy-free like every `packages/ui-native` component (the externalized-strings gate scans that tree): the capture screen passes the locked words (from `packages/domain` `VERDICTS`), icons 👎 😐 👍 ⭐ (NFR-8 — never icon-only), and SR labels "Save entry as {Verdict}". The morph copy and the failure action label are additive string keys; the failure notice reuses the seeded frozen `errorEntryWriteLog` cell byte-exact (em dash, ASCII apostrophe) — any change is founder-level.
- **Recovery affordance.** FR-12's recovery is the verdict tap itself (page spec: "Retry verdict tap; discard available"). `QuietError` requires exactly one recovery action: add an additive action key following the established "Try again" pattern whose handler re-attempts the held write with the last tapped verdict; verdict buttons stay active regardless. TEA's delta pins the observable behavior either way.
- **Navigation mechanics.** After the morph, land on the catalog surface so the new entry is visible at top. The new entry carries the newest `activity_at`, so 4.1's ordering (AD-12) places it at top with zero catalog work (arrival-at-top only is in scope). Ground the exact Expo Router call against the pinned SDK 57 router declarations and the 2.4 tabs/stack shape, covering BOTH arms: normal ＋/resume entry (return to the tabs surface) and first-ever-open launch (catalog must be reachable). Do not invent a new route.
- **Single error surface.** `ERR_ENTRY_WRITE_FAILED` is the only error this page can raise (NFR-9): no new code, no toast, no blank page. Draft-write failures stay silent, observed, counted (3.8); the 2.5 taxonomy-load arm keeps its existing behavior; canceled pickers/sheets are never errors.
- **No schema/migration change.** The `entries` table exists (3.1) with the verdict CHECK; the schema comment already names 3.9 as the UUID/write owner. Writes flow through the data-layer seams only — screens never touch Drizzle or raw SQL directly.
- **Leave the system working end-to-end.** Every 3.1–3.8 behavior (cascade resets and announcements, picker, autocomplete, intensity NULL semantics, restore, discard arms, `beginDraftSession` re-arm, census reads, the 3.1 observer seam) must survive unchanged alongside the save path.

### Existing Files and Change Seams

| Path | Current state | Change / preserve |
|---|---|---|
| `apps/mobile/app/log/new.tsx` | Complete capture state; ✕/back discard arms; silent restore; ≤500 ms persist; census reads; NO verdict bar. | Add the pinned verdict bar, save orchestration (haptic → transaction → morph → navigate), failure arm. Preserve all cascade/reset/announcement/discard/session behavior. |
| `packages/ui-native/src/components/` | 9 DS components present; no verdict-selector. | Add `verdict-selector.tsx` (+ render suite) — copy-free, 4 modes. |
| `packages/domain/src/verdict.ts` | Locked `VERDICTS` runtime vocabulary. | Reuse unchanged. |
| `apps/mobile/src/data/schema.ts` | `entries` table (3.1) with verdict CHECK + flavor JSON CHECK; comment names 3.9 as UUID/write owner. | No migration; consume as-is. |
| `apps/mobile/src/data/connection.ts` | `StoreRuntime.writeQueue` (single-writer seam, commented for 3.9 atomic capture); `DraftRuntime` with discard/session seams. | Additive: the save-transaction seam beside the existing seams; preserve discard/session semantics and failure-channel parity. |
| `apps/mobile/src/data/writer.ts` | FIFO promise-chained write queue. | Reused unchanged. |
| `apps/mobile/src/data/draft-writer.ts` / `draft-read.ts` | Upsert + delete builders, 500 ms scheduler; read seam. | Reuse `buildDraftDeleteStatement` inside the transaction; otherwise untouched. |
| `apps/mobile/src/data/entry-read.ts` (+ distillery/expression reads) | SELECT-only read seams over `entries`. | Unchanged (3.7/3.3 consumers). |
| `apps/mobile/src/strings/en.ts` | Frozen error cells seeded incl. `errorEntryWriteLog`; typed keyed lookup. | Additive keys only (SR labels, morph copy, action label); frozen cells byte-exact. |
| `packages/ui-native/src/components/quiet-error.tsx` | Copy-free Quiet Error, full-page/inline, exactly one action. | Reuse inline variant on the verdict bar; no component change expected. |
| `apps/mobile/app/(tabs)/catalog.tsx` | Tab route from 2.4; rendering owned by 4.1. | Arrival target only; unchanged. |
| `apps/mobile/package.json` | `expo-crypto` present; no haptics dependency. | No new dependency under the default haptics choice. |
| Existing tests | `new.render.test.tsx` (L2), draft L1/L3 suites, real-SQLite ATDD harness pattern, ui-native render suites. | Extend/add focused suites; never weaken existing pins; dirty-exit render arms already spy `Alert` (3.8). |

Suggested new paths: `packages/ui-native/src/components/verdict-selector.tsx` (+ `verdict-selector.render.test.tsx`); a node-testable save/entry-write module co-located with the other data seams (e.g. beside `draft-writer.ts`); keep helper files out of `apps/mobile/app/` — Expo Router treats that tree as routes.

### Testing Requirements

- **Interleave (binding):** TEA ATDD red scaffolds exist and fail BEFORE implementation — save-transaction, draft-clear atomicity, reduced-motion, failure-retry (J8/J9; E3-R4). Implementation then flips them green; a green scaffold that never proved red is not evidence.
- L1 (mobile Node wrapper): transaction statement shape (single transaction; INSERT targets all identity columns with verdict CHECK; DELETE singleton id=1, no payload); projection matrix over every field class (unanswered sliders → NULL, identity-only, `name_override`/`notes`/`price_paid` absent, timestamps ISO 8601 UTC); retry cardinality (failed transaction, then retry ⇒ exactly one entry); ordering guarantees (deliver-or-cancel before the transaction; suppression after).
- L2 (mobile render wrapper): ordered sequence arms (haptic → write → morph → navigate) with the morph pinned to the TAPPED button; reduced-motion instant swap; SR labels "Save entry as Liked" etc.; failure arm (frozen notice byte-exact, form retained, retry + discard available); absence proofs (no Save button, no confirmation, no summary); positive counters — zero-work green is never evidence.
- L3 (mobile Node wrapper, real migrated SQLite per the 2.3/3.1 harness pattern): after save, exactly one entry row + cleared draft row; failure injected before commit leaves no entry and the draft intact; SQL evidence selects stored values, types, and null predicates — component simulations never establish database facts.
- Budget (E3-R8): machine-timed end-to-end capture through the standing harness (2.6 + the e2e smoke lane and standing emulator strategy); record elapsed time + artifacts; absent device prerequisites ⇒ explicit could-not-measure, never a pass. Native AT and representative-ARM claims remain out of bounds.
- Wrappers: `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, then `scripts/dev/test-integration.sh`; every green must expose positive work/test counts; escalate with `VERBOSE=1` on the same wrapper instead of blind re-runs.

### Previous Story Intelligence

- Story 3.8's session-scoped suppression is the composition partner: the save seam's suppression must scope to the saving session exactly like `discardDraft()`, with `beginDraftSession()` re-arming at the next mount — a saved capture must not kill persistence for a later session in the same boot (the CR-3.8-01 defect class).
- 3.8's accepted patterns survived review by keeping exactly one Completion Notes List, one File List, truthful checkbox state, and honest evidence boundaries — write the record that way from the first pass.
- Capture values are wire ids with visible labels in `strings/en.ts`; the entry stores ids, never labels or derived names.
- 3.8's re-pinning precedent: render arms that asserted old behavior get re-pinned to the new contract explicitly (never silently weakened) — expect dirty-exit arms to compose with the save path.
- Recent commits (3.8 remediation + lifecycle/docs) — implement from current source, not story snippets.

### Architecture and Technical Context

- AD-4 owns the save semantics: verdict tap IS the capture save; a successful capture save atomically clears the draft singleton row; the save is never blocked by validation, backup health, or network.
- AD-11/NFR-9 pin the error vocabulary; UX-DR8 pins the Quiet Error style (inline variant on the verdict bar; never blank pages, never crashes, never toasts as sole confirmation).
- AD-12 timestamps (`logged_at` set once, displayed later; `activity_at` ordering-only) and the ordering convention make "new entry at top" a natural consequence of 4.1's ordering, not extra work here.
- AD-13 navigation contracts (single doorway, parents re-read on return) govern the post-save navigation; AD-14 binds one long-lived connection and the single-writer queue (no per-row I/O).
- AD-8/UX-DR2 pin the component build (full mode matrix at first use, tokens only, dark baseline; amber spent on the save morph as a commitment moment — UX-DR5); the externalized-strings gate and network/import bans re-run in CI as usual.
- No external version research is required: the only new APIs are React Native platform surfaces (Vibration, AccessibilityInfo) under the pinned Expo SDK 57 / RN 0.86 — no new dependency, nothing for the constitution/dependency gates to review under the default haptics choice.

### References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 3 goal/coverage note, lines 273–278; Story 3.9, lines 854–876]
- [Source: `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md` — FR-8, lines 206–214; FR-12, lines 240–248; NFR-8, lines 656–658; NFR-9, lines 660–674; NFR-11, lines 680–682; NFR-12, lines 684–686]
- [Source: `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md` — AD-4, lines 83–87; AD-5, line 93; AD-8, lines 107–111; AD-11, lines 125–129; AD-12, lines 131–135; AD-13, lines 137–141; AD-14, lines 143–147; consistency conventions, lines 149–160]
- [Source: `design-artifacts/D-Design-System/components/interactive/verdict-selector.md` — locked vocabulary/icons, lines 14–23; mode matrix, lines 25–31; states, lines 33–46; usage table, lines 48–59]
- [Source: `design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md` — verdict bar section, lines 331–390; page states incl. write error, lines 426–435; a11y/technical notes, lines 458–462]
- [Source: `_bmad-output/test-artifacts/test-design-epic-3.md` — risks E3-R4/E3-R6/E3-R8, lines 26–33; performance guidance, line 40; journeys J8/J9, lines 68–69; evidence rules, lines 44–51]
- [Source: `_bmad-output/implementation-artifacts/epic-3-context.md` — verdict/save requirements, line 28; entries schema facts, line 36; component mode families, line 39; save/backup boundary, line 48]
- [Source: `_bmad-output/implementation-artifacts/3-8-draft-continuity-discard.md` — record shape, seam discipline, session-scoped suppression, lines 51–121]
- [Source: `_bmad-output/project-context.md` — locked vocabulary/error codes, lines 52–57; data/save/timestamp rules, lines 59–69; design-system/testing rules, lines 91–113]
- [Source: `apps/mobile/src/data/connection.ts`, `writer.ts`, `draft-writer.ts`, `draft-read.ts`, `schema.ts`, `runtime-access.ts`, `apps/mobile/app/log/new.tsx`, `apps/mobile/src/strings/en.ts`, `packages/ui-native/src/components/quiet-error.tsx`, `packages/domain/src/verdict.ts` — current implementation seams]

## Dev Agent Record

### Agent Model Used

opencode child agent (bmad-dev-story), GLM-5.3-Flash — 2026-09-07.

### Debug Log References

- ATDD freeze (RED, TEA): `/workspace/.worktrees/loop-control/3-9-verdict-as-save-write-failure-handling-20260907/atdd-node-full.log` (312 tests, 300 passed, 12 expected-failed) and `atdd-render-full.log` (31 suites / 290 tests, 280 passed, 10 expected-failed).
- Implementation runs: `dev-node-impl.log` / `dev-node-impl2.log` (staged flips), final green runs in the receipt; `dev-integration.log` … `dev-integration7.log` (gates + scripts/tests + CI-behavior arm, terminal PASS); `dev-render-impl.log` (31/31 suites, 290/290 tests).
- CI probe runs: main baseline SUCCESS (run 34079135441), TEA-scaffold-only typecheck FAILURE (run 34079062442), story-head scratch runs 34077884740 / 34078067461 / 34078758876 (failures analyzed and fixed), terminal green probe 34079963744 + Mobile Preview 34079963812.

### Completion Notes List

- **Red → green (all 22 witnesses flipped, none weakened).** The 12 node expected-failures (3.9-U01×2, U02×2, U03×2, U04, U05, I01–I04) and 10 render expected-failures (3.9-C01–C05 per the checklist) now pass inside the SAME suites: node lane `scripts/dev/test-unit.sh --filter=mobile` → 312/312 (25 suites); render lane `scripts/dev/test-unit.sh --render --filter=mobile` → 31/31 suites, 290/290 tests. Pre-existing suites stayed green in the same runs.
- **Save seam (AC1/AC2, AD-4).** `entry-write.ts` replaced (not extended): identity-only INSERT projection (UUID id, NULL name_override/notes/price_paid, sliders NULL when unanswered, closed-lexicon flavor JSON, ISO 8601 UTC `logged_at`=`activity_at` set once) + `createEntrySaveRuntime` — deliver-or-cancel + save-session suppression via the new additive `DraftRuntime.suppressForSave()`, then ONE FIFO transaction (BEGIN → INSERT → `buildDraftDeleteStatement` singleton DELETE → COMMIT) on the single-writer queue; any failure ROLLBACKs both statements, re-arms the session (the failed save never clears the draft), reports through the draft-parity failure channel, and holds the input for retry (`retryEntry`; a successful save holds nothing — U05).
- **Component (AC3, UX-DR2/AD-8).** `verdict-selector.tsx` replaced (not extended): copy-free capture/filter/display/edit matrix — capture = immediate pinned save gesture + caller-owned ✓ Saved morph with reduced-motion instant swap (`savedValue`/`savedLabel`/`savedAnimated`), filter = chip single-select with the caller's All default (null ⇒ none), display = read-only word/icon, edit = pre-selected single-tap change; default/selected/pressed states; 44pt/48dp tap floors via `platformConstants`; the externalized-strings and token-only-styling gates pass over the shared tree.
- **Verdict bar (AC1/AC4/AC5).** `new.tsx`: pinned chrome bar (hairline, flush) below the scroll; haptic tick via RN core `Vibration` (zero-dependency choice recorded per guardrails — no `expo-haptics`); tap → save → ✓ Saved morph on the TAPPED button → `router.navigate("/(tabs)/catalog")` (arrival-at-top via AD-12; both arms covered — navigate is reachable from push and first-ever-open). Failure arm: inline `QuietError` with the frozen `errorEntryWriteLog` cell byte-exact, additive `logEntryWriteRetryAction` "Try again" re-attempting the held write, both 3.8 discard arms intact, no Alert anywhere on the page (C01/C03 absence proofs pass).
- **Reduced motion (AC4).** Resolved via `AccessibilityInfo.isReduceMotionEnabled()` + `reduceMotionChanged` subscription (RN 0.86 verified surface); a rejecting platform query never raises (falls back to the animated arm). Only the morph animates; reduced-motion = instant swap (C04).
- **Haptics/UUID choices.** RN core `Vibration.vibrate(10)` (zero new dependency, no constitution surface); entry UUIDs via `expo-crypto randomUUID` through a new `key.ts mintEntryUuidAsync()` seam (the sanctioned expo-crypto resolution site — §A ledger unchanged), awaited inside the FIFO transaction job.
- **Strings (AC1/AC5).** Additive keys only: `logVerdictSave{Disliked,Fine,Liked,Loved}`, `logVerdictSavedMorph` ("✓ Saved"), `logEntryWriteRetryAction` ("Try again"); the frozen `errorEntryWriteLog` cell byte-exact; voice/content suites auto-covered the new keys.
- **TEA-scaffold harness repairs (pins unchanged, evidence in Debug Log).** The RED scaffolds shipped four never-executed defects that surfaced as my implementation flipped the witnesses: (1) U01 called `buildEntryInsertStatement` without importing it (ReferenceError + baseline typecheck errors) — import added; (2) U01's slider loop asserted `params[index]` from `[7,8,9].entries()` destructure while naming `axis` — now `params[axis]`; (3) I03 compared `readDraftRow().draftEntry` against the raw JSON string while the 3.8-pinned seam returns the parsed payload — deepEqual against the parsed shape; (4) the selector render test's tap-floor helper violated `exactOptionalPropertyTypes` — return type widened. No pinned assertion weakened.
- **CI-inherited defect fixed (evidence: scratch-probe bisection).** The TEA scaffold commit (247cdbd, never CI-proven) also carried the ui-native export-contract drift (Quality job red; fixed by extending `index.test.ts` contract additively) and — proven by probes (main+marker SUCCESS run 34079135441 vs story-head failures) — the 2.2-era `{ virtual: true }` mock registration in `secure-store-options.render.test.tsx`: with both SDK packages real manifest dependencies since 2.3, the virtual keying diverged between registration and require time in CI workers, letting the real expo-crypto module's auto-generated native mock return all-zero entropy. Explicit non-virtual registration (factory doubles and every pin byte-identical) + one Biome format pass → full `ci.yml` SUCCESS (probe 34079963744) and Mobile Preview SUCCESS (34079963812).
- **Capture budget (AC6, E3-R8): COULD-NOT-MEASURE.** `scripts/dev/test-e2e.sh smoke` was attempted through the standing harness and failed at its precondition: "local Maestro ADB bridge does not expose Pixel_9_Pro_XL_015 at emulator-5554" (connection refused to the Windows-host ADB surface from this execution environment). Named missing prerequisite: the owned emulator/ADB bridge. Never a pass; native AT and representative-ARM qualification remain pending/no-claim.
- **Validation summary.** Wrappers only, positive totals: node 312/312; render 31 suites / 290 tests; `scripts/gates/check-externalized-strings.sh` PASS (also token-only-styling, import-boundaries, network-ban, purity, no-secrets, consistency, circular-deps, skeleton-shape, taxonomy-version, cold-start-budget, workspace-protocol — all PASS); lint 0 errors (49 pre-existing test-idiom warnings, unchanged from baseline) + typecheck clean on apps/mobile and packages/ui-native; `scripts/dev/test-integration.sh` → **INTEGRATION: PASS** (all 12 gates + all 56 scripts/tests arms incl. the CI-behavior arm: clean scratch PR ci.yml + Mobile Preview proven, planted arms failed their exact intended jobs; scratch state cleaned on exit). Full receipt: `_bmad-output/test-artifacts/verification-story-3-9-implementation.md`.

### File List

- apps/mobile/app/log/new.tsx
- apps/mobile/src/strings/en.ts
- apps/mobile/src/data/connection.ts
- apps/mobile/src/data/entry-write.ts
- apps/mobile/src/data/key.ts
- apps/mobile/src/data/entry-write.atdd.test.ts
- apps/mobile/src/data/entry-save-sqlite.atdd.test.ts
- apps/mobile/src/data/secure-store-options.render.test.tsx
- packages/ui-native/src/components/verdict-selector.tsx
- packages/ui-native/src/components/verdict-selector.render.test.tsx
- packages/ui-native/src/index.test.ts
- AGENTS.md

## Change Log

- 2026-09-07: Story context created from sprint auto-discovery (`3-9-verdict-as-save-write-failure-handling`, the first backlog story; Epic 3 already in-progress — no activation transition); status set to ready-for-dev.
- 2026-09-07: Implemented story 3.9 (dev-story): replaced both declared RED scaffolds with the real identity-only save projection + atomic FIFO transaction and the copy-free four-mode VerdictSelector; wired the pinned verdict bar (haptic → transaction → ✓ Saved morph → catalog) and the inline ERR_ENTRY_WRITE_FAILED Quiet Error with held-write retry; added the additive strings and the additive `DraftRuntime.suppressForSave()` seam; repaired four never-executed TEA-scaffold harness defects and the CI-inherited secure-store virtual-mock drift with probe-proven evidence; all 22 ATDD witnesses flipped green (node 312/312, render 290/290), integration PASS; capture budget recorded could-not-measure (missing emulator prerequisite); status ready-for-dev → review.
