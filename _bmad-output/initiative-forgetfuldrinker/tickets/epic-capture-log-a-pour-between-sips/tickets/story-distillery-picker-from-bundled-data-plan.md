---
ticket: 2
type: feature
status: done
baseline_revision: a39514faaf21a1612110866d36709a317323e436
---

# Story 3.2: Distillery Picker from Bundled Data

Original build status: done

## Story

As Drew,
I want to pick the distillery from an offline list that already knows my own records,
so that identity capture takes two taps and never needs a connection.

## Requirements Coverage

- FR-3: optional pick from a bundled, offline, type-filtered `distilleries.json`; own-record distilleries pinned on top; type-to-filter; "Other" opens inline free text ≤80 chars; works at zero connectivity.
- UX-DR9: the distillery picker is built page-local in the log flow until a second use exists; it is not promoted to `packages/ui-native`.
- NFR-3 offline-always: the picker renders from bundled artifacts and the local store with no network wait and no spinner.
- Consistency conventions: distillery free-text cap ≤80 chars (ARCHITECTURE-SPINE consistency table, ratified OQ-9 defaults).
- Story 3.1 dependency: consumes the shipped type cascade (log flow shell, five-mode `ChipGroup`, `entries` table) and the renderless `distilleryFilterKey` dependency seam.
- Story 2.5 dependency: consumes the bundled, validated `distilleries.json` artifact through the existing validation boundary.

## Acceptance Criteria

1. **Given** the type cascade from 3.1 and the bundled artifacts from 2.5, **when** the distillery picker is used after a type selection, **then** it lists the bundled distilleries filtered to the selected type, pins distilleries already present in the user's own `entries` on top, type-to-filter narrows the list live, and selecting a distillery fills the field and dismisses the picker in one tap — all at zero connectivity. **And** choosing "Other" opens an inline free-text input capped at 80 chars, and a type re-key visibly resets the picker selection.

2. **Given** the picker, **when** it is inspected against the extraction rule, **then** it is implemented page-local in the log flow (UX-DR9), not promoted to `packages/ui-native` (no second use exists yet).

**Out of scope:** expression autocomplete (3.3), origin (3.4), save (3.9).

## Tasks / Subtasks

- [x] Task 1 — Write TEA red-phase acceptance scaffolds before production implementation (AC: 1–2)
  - [x] Scaffold failing tests for type-filtered bundled listing, own-record pinning order, live type-to-filter narrowing, one-tap select-and-dismiss, the "Other" inline free-text path with the 80-char cap, visible reset on type re-key, and zero-connectivity operation.
  - [x] Scaffold a failing page-local extraction-rule test proving the picker lives inside the log flow and is not exported from `packages/ui-native`.
  - [x] Reuse the Story 3.1 render lane (`scripts/dev/test-unit.sh --render --filter=mobile`) and hermetic Node lane so every red names only missing Story 3.2 production behavior; zero skips, no false-green guards.

- [x] Task 2 — Deliver the bundled distillery adapter (AC: 1)
  - [x] Add an app-internal adapter under `apps/mobile/src/data/` (mirroring the `origin-options.ts` pattern) that derives the type-filtered distillery list from the statically imported, schema-validated `distilleries.json`. No network import, no runtime file I/O, no direct screen access to raw JSON.
  - [x] Preserve the Story 2.5 validation boundary (`DistilleriesSchema` via `@forgetfuldrinker/validation`); the adapter consumes parsed data, never re-validates ad hoc.
  - [x] Handle types with an empty bundled subset (notably Spirit Type `other`, which has zero bundled records) without dead UI: the picker still offers the "Other" free-text path and any own-record pinned entries.

- [x] Task 3 — Deliver the own-record pinning read seam (AC: 1)
  - [x] Add a narrow app-internal read (following existing `entry-read.ts`/`draft-read.ts` seam rules) that returns the distinct non-null `distillery` values already present in the user's own `entries`; screens never query Drizzle directly.
  - [x] Pin those own-record distilleries above the bundled list in the picker, matching by the stored distillery name; do not duplicate a name that also exists in the bundled list for the selected type.

- [x] Task 4 — Build the page-local distillery picker UI (AC: 1–2)
  - [x] Render the "Distillery or brand" field in the log flow per the page spec (`log-flow-distillery-field`: select-dropdown pattern → bottom-sheet picker, placeholder "Tap to choose — or skip").
  - [x] Implement type-to-filter live narrowing, one-tap selection that fills the field and dismisses the picker, and the "Other" row that opens an inline free-text input capped at 80 chars.
  - [x] Wire the picker to the Story 3.1 type cascade: it consumes the current type filter and resets its selection visibly on type re-key/deselect; keep internal type IDs out of rendered text and accessibility labels (retains the F-7-5/F-7-9 contract).
  - [x] Keep everything page-local in `apps/mobile/app/log/`; export nothing new from `packages/ui-native`; externalize all user-facing copy in `apps/mobile/src/strings/en.ts`; no spinner and no network-capable import.

- [x] Task 5 — Verify the story without false-green evidence (AC: 1–2)
  - [x] Run the required capped lanes with positive package/task/suite/test counts: `scripts/dev/test-unit.sh --render --filter=mobile` and targeted Node runs through `scripts/dev/test-unit.sh`; retain `scripts/dev/test-integration.sh` only as terminal regression.
  - [x] End with targeted lint/typecheck/format verification through project wrappers; a skipped or zero-test arm is never green.

## Dev Notes

### Current State and Required Preservation

- `apps/mobile/app/log/new.tsx` ships the Story 3.1 capture scaffold: `DrillInHeader` (back-only), one `ScrollView` (`testID="log-flow-scroll"`), the Spirit Type `ChipGroup` in single-select mode with `Other (+)` inline expansion, the adaptive Origin shell, and the renderless `distilleryFilterKey` dependency seam (`LogFlowDependencyState`, `updateType` lines 33–73). Preserve the shell, chrome, cascade, seam contract, and the externalized reset announcement; this story adds the real picker in place of the seam-only seam.
- `apps/mobile/src/data/origin-options.ts` is the established adapter pattern for derived, artifact-backed option sets; the distillery adapter must mirror it (static import, validated boundary, no network, no runtime I/O).
- `apps/mobile/src/assets/data/distilleries.json` (bundled Story 2.5 artifact): `{ version, meta?, distilleries: [{ name, types[] }] }`, strict `DistilleriesSchema` in `packages/validation/src/taxonomy.ts:355` with closed-name uniqueness. Per-type record counts: scotch 10, bourbon 8, rye 4, rum 4, irish 3, japanese 3, canadian 3, american_single_malt 2, world_whisky 2 — **`other` has zero bundled records** (decision 3 below).
- The `entries` table (Story 3.1 migration) stores `distillery` as nullable text — the stored fact is the name string; own-record pinning matches on that name.
- `apps/mobile/src/strings/en.ts` owns all user-facing copy (`logTypeLabel`, `logOriginLabel`, type labels, reset announcement). Add new picker copy there; remove no existing keys; hardcode nothing in JSX.
- `packages/ui-native` exports seven of the ten planned components (`ChipGroup`, `DrillInHeader`, `SectionLabel`, etc.); no shared text-field exists yet, and the picker must not create one (AC 2, UX-DR9).

### Technical Guardrails

- Stack is pinned locally (Expo `57.0.12`, React Native `0.86.2`, Drizzle `0.45.2`); add no dependency and change no package version.
- UI dependency direction remains screen → `@forgetfuldrinker/ui-native` → `@forgetfuldrinker/design-tokens`; data access stays behind app-internal seams — a screen never queries Drizzle or touches raw JSON.
- Fully offline: no `fetch`/`XMLHttpRequest`/`WebSocket`/remote SDK, no spinner, no loading state; the bundled list and local reads resolve instantly.
- Token names only; raw dimensions limited to established platform constants (44pt/48dp targets); color is never the sole state signal (NFR-12); meet minimum tap targets and expose role/label/state accessibility.
- Keep Story 3.2 bounded: no expression autocomplete (3.3), no origin behavior changes (3.4), no flavor/sliders (3.5–3.6), no derived naming (3.7), no draft persistence (3.8), no save/repository writes (3.9).
- The free-text cap of 80 chars is a ratified consistency convention; enforce it at the input boundary.
- Epic-level test strategy is already designed and reused by the next loop step: `_bmad-output/test-artifacts/test-design-progress-epic-3.md` (plus 'test-design/test-design-story-3-1.md' house style for the story delta).

### Non-Interactive Decisions Recorded

1. **Own-record pinning data path:** a new narrow read seam over `entries` (distinct non-null `distillery` values), following the existing `entry-read.ts` adapter rules; the screen consumes the seam, never Drizzle. Match key is the stored distillery name string (the only stored identity fact).
2. **Picker presentation:** bottom-sheet picker per the authoritative page spec `log-flow-distillery-field` (select-dropdown → bottom sheet), implemented page-local inside the log flow.
3. **Empty bundled subset:** Spirit Type `other` (and any future type with no bundled records) still opens the picker with own-record pins (if any) and the "Other" free-text path — no dead or empty UI.
4. **Inline free text:** the "Other" input is a page-local React Native `TextInput` styled with design tokens; no shared text-field component is built or promoted in this story (UX-DR9; shared text-field is not Story 3.2 scope).
5. **3.1 seam disposition:** the renderless `distilleryFilterKey` seam is superseded by the real picker state; internal type IDs stay out of rendered text and accessibility trees (F-7-5/F-7-9 contract retained in tests).

### Testing Requirements

- TEA ATDD red-phase scaffolds precede implementation per the epic interleave contract (filtering, pinning, and Other-path tests exist and fail before the picker is built).
- Coverage must be non-vacuous: assert filtered corpus counts against the bundled artifact, pinning order with a seeded own-record set, live narrowing on typed input, one-tap fill+dismiss, the 80-char cap at the boundary, visible reset on type re-key, and positive executed test/suite counts through the capped wrappers (zero-work exit-zero output is red).
- Zero-connectivity proof: reuse the hermetic composed-route pattern from Story 3.1 (`3.1-INT-012` style, fail-on-call network globals) plus static network/import bans.
- Preserve all Story 3.1 regression guards (chrome, cascade, migration, string/token gates); no existing test may be weakened except where Story 3.2 intentionally replaces the seam-only placeholder behavior.

### Project Structure Notes

- Expected UPDATE paths: `apps/mobile/app/log/new.tsx`, its render tests, `apps/mobile/src/strings/en.ts`.
- Expected NEW paths: a distillery adapter module + tests under `apps/mobile/src/data/`, an own-record read seam + tests under `apps/mobile/src/data/` (or a narrow extension of `entry-read.ts`), and the page-local picker under `apps/mobile/src/log/` (remediation wave 1, finding CR-3.2-01: the installed expo-router 57.0.12 registers every nested production file under `app/` as a route, so a named-export-only module there became the broken `/log/distillery-picker` route; `src/log/` is the sanctioned page-local home — feature-owned like `src/data`/`src/navigation`, UX-DR9 preserved: never `packages/ui-native`) with render tests colocated at `apps/mobile/app/log/` (Jest roots).
- No new package, no new `packages/ui-native` export, no new dependency.

### References

- [Source: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` — Epic 3 goal; Story 3.2 requirements, interleave contract, ACs (lines 712–733); UX-DR9 (line 204)]
- [Source: `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md` — FR-3 with testable consequences (§4.1, line 163); NFR-3 offline-always]
- [Source: `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md` — page-local extraction rule (line 111); free-text caps consistency table (line 158); AD-1/AD-3/AD-12 data contracts]
- [Source: `design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md` — authoritative `log-flow-distillery-field` spec: bottom-sheet picker, type-filtered list, own pins, type-to-filter, "Other" ≤80, states]
- [Source: `_bmad-output/initiative-forgetfuldrinker/ux-wds-bridge/EXPERIENCE.md` — 1.1 log flow identity capture narrative (line 29)]
- [Source: `_bmad-output/test-artifacts/test-design-progress-epic-3.md` — epic-level strategy reused for the story-delta test design]
- [Source: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-log-flow-shell-type-cascade-entries-table-plan.md` — shipped cascade, seam contract, review findings F-7-5/F-7-9]
- [Source: `packages/validation/src/taxonomy.ts` — `DistilleriesSchema` strict shape (line 355)]

## Loop State

### Rulings Ledger

- Do-not-merge rulings: 0
- Remediation bounces before a clean step-7 adversarial review: 0
- Per-step ledger:
  - Step 1 Select: clean — auto-discovery read the full sprint-status in file order; first backlog key is `3-2-distillery-picker-from-bundled-data` (epic-3 in-progress, 3.1 done); worktree `agent/E3-S2` at `a39514faaf21a1612110866d36709a317323e436`.
  - Step 2 Specify: clean — specification created with ACs preserved verbatim from epics.md; story promoted to `ready-for-dev`; epic-3 already `in-progress` (no transition, story 3.2 is not the epic's first story).
  - Step 6 Implement: findings — implementation complete (5f455ff production + record commit; frozen step-6 head recorded by the loop step return); story-owned lanes all green (node 245/245; render 20 suites/135 tests; strings gate PASS; lint/typecheck clean); terminal `test-integration.sh` RED only on the attributed 2026-09-02 `@xmldom/xmldom` (GHSA-6gmq-8vp8-gcm6) advisory over the frozen lockfile (clean scratch-CI Quality + Mobile Preview GREEN; F-V2-class founder-owned dependency drift — story guardrail forbids dependency changes); no story-owned red.

### Parallel Probe Registration

- None registered for Story 3.2 at specification time.

## Dev Agent Record

### Agent Model Used

Claude · hf:moonshotai/Kimi-K3 (OpenCode bmad-dev child, implementation-loop step 6; remediation wave 1 by the same model at step 10).

### Remediation Wave 1 (2026-09-02, review packet families F-A…F-H)

All mandatory review-packet families fixed in one consolidated wave on the frozen review head:

- **F-A (CR-3.2-01, MEDIUM)**: picker module relocated `apps/mobile/app/log/distillery-picker.tsx` → `apps/mobile/src/log/distillery-picker.tsx` — outside the expo-router 57.0.12 scanned `app/` surface (verified `getRoutesCore.js` registers nested non-`+` production files; nested `+` names are rejected outright, so no route-excluded placement exists inside `app/`). `new.tsx` import updated; `picker-extraction.atdd.test.ts` re-pinned to `src/log/` plus a negative arm that no picker-shaped production file may remain under `app/`; `wiring-routes.test.ts` census restored to the pinned 8-file exact seed set. UX-DR9 preserved (page-local feature module, never `packages/ui-native`).
- **F-B (A11Y-3.2-01/CR-3.2-03/A11Y-3.2-02, MEDIUM)**: field button label conveys the current selection via the 3.1 chip-group read-mode `<label>: <value>` concat (empty while unset); field Pressable gains `accessibilityState={{ expanded: pickerOpen }}`; corpus rows gain `accessibilityState={{ selected }}` driven by a new `selectedName` prop (`null` while the Other path owns the value); four DISTINCT externalized labels — section `logDistilleryLabel`, field `logDistilleryFieldLabel`, filter `logDistilleryFilterLabel`, Other input `logDistilleryOtherInputLabel`.
- **F-C (CR-3.2-04)**: `mergeDistilleryRows` dedupe keyed by exported `distilleryRowKey` (trim + case-fold) on BOTH sides — own pin `ardbeg` absorbs bundled `Ardbeg` (one row, pin casing preserved, pin wins); narrowing/seam semantics untouched (seam stays first-seen additive).
- **F-D (CR-3.2-02)**: sheet content wrapped in `KeyboardAvoidingView` (iOS `padding`) with rows in a bounded `ScrollView` (`maxHeight` = six 44pt rows, `keyboardShouldPersistTaps="handled"`).
- **F-E (TR-3.2-01/02/03)**: pre-type exclusivity now asserts the FULL unfiltered row census plus a cross-type probe over every non-scotch bundled name (projection-gap closed); COMP-002 narrowing asserted per-keystroke (`G` → `Gl` → `Gle` → `Glen`) AND picker-extraction INT-004 static bans extended with scheduling primitives (`setTimeout`/`setInterval`/`queueMicrotask`/`requestAnimationFrame`) — both arms taken; duplicate scenario IDs renamed to unique b-suffix arms (`3.2-UNIT-003`→`…b`, `3.2-INT-002`→`…b`), mapping recorded in the ATDD checklist.
- **F-H (static portion, A11Y-3.2-04)**: sheet container carries `accessibilityViewIsModal`; opening announces `logDistillerySheetOpenedAnnouncement` through the house `AccessibilityInfo.announceForAccessibility` channel (3.1 reset pattern); the field stays the stable identified focus-return target after one-tap dismiss (all statically proven in 3.2-COMP-003b/004b). DEVICE-ONLY REMAINDER: physical-assistive-tech focus retention/modal trap behavior on real hardware is recorded for the story-owned debug-APK a11y pass — no device evidence faked here; review packet disposition updated accordingly.

Receipts (uncached): render lane `scripts/dev/test-unit.sh --render --filter=mobile` — 20 suites / 142 tests GREEN; node lane `--filter=mobile` — 245/245 GREEN; `check-externalized-strings.sh` PASS (43 files, 42 keyed references); integration lane identical to the step-6 attribution record (all local gates + arms PASS; single terminal RED remains the externally attributed 2026-09-02 `@xmldom/xmldom` GHSA-6gmq-8vp8-gcm6 frozen-lockfile advisory — founder-owned F-V2 class, not a story regression).

### Implementation Plan

- Task 1 (TEA red-phase scaffolds): already shipped at 24c0358 by step 5; verified they still red at baseline and re-bound them to production modules. Two scaffold-repair defects fixed without weakening: jest `expect()` is single-argument (COMP-001 dedupe assertion malformed) and `OWN_PINS` const-tuple `.includes` typing; biome formatter applied to the scaffold files (they were committed format-dirty — the clean scratch-CI probe red `mobile#lint` traced exactly to this; now green).
- Task 2 (`src/data/distillery-options.ts`): mirrors `origin-options.ts` — one static `with { type: "json" }` import, `DistilleriesSchema.parse` at module load; adapter-level boundary additionally rejects an empty corpus (the ratified schema legitimately allows zero-record arrays; ATDD pins the adapter boundary rejecting them). `other`/unknown types resolve `[]`, never an error (decision 3).
- Task 3 (`src/data/entry-distillery-read.ts`): SELECT-only seam `'SELECT "distillery" FROM "entries"'` with zero params — one statement, distinct non-null/non-blank, first-seen order; follows `entry-read.ts`/`draft-read.ts` injectable `RowQuery` rules verbatim.
- Task 4 (`app/log/distillery-picker.tsx` + `new.tsx` wiring + `strings/en.ts`): page-local bottom-sheet picker (UX-DR9; never ui-native). Pins above the type-filtered corpus, exact-name dedupe (pin wins), live lowercase-substring narrowing, one-tap fill+dismiss, "Other" inline `TextInput` sliced at 80 chars at the `onChangeText` boundary (plus `maxLength`), field placeholder/value text both externalized. Type cascade reset (`updateType`) clears selection, filter, Other path, and the open sheet keyed off the same type state; the 3.1 `distilleryFilterKey` observer seam is retained unchanged (decision 5 reads as supersession of the placeholder BEHAVIOR, not removal of the pinned 3.1 regression surface — see Completion Notes). Pins load once on mount via `readOwnDistilleryNames(createStoreQuery())`; a rejected seam (store not booted) resolves to zero pins (2.4 not-found ownership pattern).
- No new dependencies, no package versions touched, no `packages/ui-native` export, no rendered internal type IDs.
- Task 5 (verification): node lane, render lane, externalized-strings gate, mobile lint/typecheck, and the integration lane (see attributed red below).

### Debug Log References

None — no unresolved failures; single-root-cause events were (a) S1 route census intentionally extended additively for the story-pinned non-route picker module and (b) scaffold repairs above.

### Completion Notes List

- ✅ AC1 proven GREEN: 3.2-UNIT-001/002/003 (adapter census incl. `other` zero-record boundary; seam distinct/first-seen/read-only), 3.2-COMP-001..007 (pin order + dedupe, live narrowing + clear-restores, one-tap fill+dismiss, 79/80/81 char boundary, visible reset + externalized announcement, `other`-type pins+Other no dead UI, a11y roles/labels/44pt targets) and 3.2-INT-001 (hermetic composed route with fail-on-call fetch/XMLHttpRequest/WebSocket, zero network calls, no spinner) — 20/20 render suites, 135/135 tests; 245/245 node tests.
- ✅ AC2 proven GREEN: 3.2-INT-002/004 (no distillery/picker/TextField export from `packages/ui-native`, picker page-local under `app/log/`, no deep imports, no network/Drizzle/fs/spinner primitives in any picker module or seam); externalized-strings gate PASS (43 files, 41 keyed references).
- 🔍 Decision recorded — 3.1 seam disposition: the story decision 5 "supersede" was implemented as superseding the PLACEHOLDER behavior while keeping the pinned `distilleryFilterKey` observer contract intact; all Story 3.1 render guards (COMP-009/010/011 incl. observer call shape and the no-rendered-key pins) pass unmodified. Replacing/removing the seam would have weakened 3.1 regression evidence without any 3.2 AC requiring it.
- 🔍 S1 route census (Story 2.4) extended additively: `log/distillery-picker.tsx` is a story-pinned non-route module (pinned by picker-extraction.atdd); the exact-set pin is retained (8→9 files, documented in the test).
- 🔍 No developer-unit tests beyond the ATDD scaffolds were required: the story-delta brief's entire coverage plan (16 scenarios) is the four scaffold files; merging/narrowing helpers (`mergeDistilleryRows`, `narrowDistilleryRows`, cap) are covered end-to-end by the component scaffolds — duplicating them at unit level was explicitly excluded.
- ⚠️ Terminal integration lane `test-integration.sh`: every local gate/arm PASS (12 gates + metadata/toolchain/taxonomy/cold-start arms + all hybrid selftests), but the CI-behavior live-PR arm halts the lane RED on an ATTRIBUTED external cause: day-2026-09-02 advisories flagged `@xmldom/xmldom` (GHSA-6gmq-8vp8-gcm6, moderate, expo transitive) on the FROZEN lockfile — clean scratch PR #371/#372 runs show `Install (frozen)`, `Quality (lint, typecheck, test, build)`, `Hygiene/network/no-secret`, and `Mobile Preview` all GREEN; only `pnpm audit (≥ moderate)` fails on the unchanged dependency bytes. Same class as founder-owned obligation F-V2 (Dependabot 2-HIGH notice on the default branch, recorded Story 2.4 GATE NOTE). Story 3.2's own guardrail forbids dependency tree changes; remediation is out of this story's contract. (Remediation wave 1: re-verified identical attribution post-wave — no story-owned regression introduced.)
- ♻️ Remediation wave 1 (step 10): review packet families F-A through F-H (static portion) all remediated in one wave — picker relocated to `apps/mobile/src/log/` (route census restored to the pinned 8-file seed set), F-B a11y label/state rework with four distinct externalized labels, F-C trim/case-symmetric dedupe, F-D ScrollView + KeyboardAvoidingView sheet ergonomics, F-E full-census exclusivity + per-keystroke narrowing + b-suffix scenario IDs, F-H modal semantics + announce-on-open (device-verified remainder handed to the debug-APK a11y pass). Advisories F-G and the xmldom item intentionally untouched per packet scope. Render 20 suites / 142 tests; node 245/245; strings gate PASS.

### File List

- `apps/mobile/src/data/distillery-options.ts` (NEW) — bundled distillery adapter (Task 2)
- `apps/mobile/src/data/entry-distillery-read.ts` (NEW) — own-record pinning read seam (Task 3)
- `apps/mobile/src/log/distillery-picker.tsx` (NEW; remediation wave 1 RELOCATED from `apps/mobile/app/log/distillery-picker.tsx`, CR-3.2-01) — UX-DR9 page-local bottom-sheet picker: symmetric `distilleryRowKey` dedupe (F-C), `selectedName`-driven row selected state (F-B), ScrollView + KeyboardAvoidingView + `accessibilityViewIsModal` sheet (F-D/F-H static) (Task 4)
- `apps/mobile/app/log/new.tsx` (MODIFIED) — field, picker wiring, cascade reset, mount-time pin seam load (Task 4); wave 1: relocated import, read-mode value-in-label concat, `expanded` state, announce-on-open (F-B/F-H)
- `apps/mobile/src/strings/en.ts` (MODIFIED) — `logDistilleryLabel` / `logDistilleryPlaceholder` / `logDistilleryOtherOption` (Task 4); wave 1: `logDistilleryFieldLabel` / `logDistilleryFilterLabel` / `logDistilleryOtherInputLabel` / `logDistillerySheetOpenedAnnouncement` (F-B/F-H)
- `apps/mobile/src/navigation/wiring-routes.test.ts` (MODIFIED) — additive S1 route census extension (Task 4 placement); wave 1: restored to the pinned 8-file exact seed set (F-A)
- `apps/mobile/app/log/distillery-picker.render.test.tsx` (MODIFIED) — scaffold repairs: single-argument expect, OWN_PINS typing, formatting (Task 1); wave 1: mutable pin fixture, full-census + cross-type probe, per-keystroke narrowing, new arms 3.2-COMP-001c/003b/004b/007c (F-B…F-H proving checks)
- `apps/mobile/src/data/entry-distillery-read.atdd.test.ts` (MODIFIED) — biome formatting only (Task 1); wave 1: `3.2-UNIT-003` → `3.2-UNIT-003b` rename (TR-3.2-03)
- `apps/mobile/src/data/picker-extraction.atdd.test.ts` (MODIFIED) — biome formatting only (Task 1); wave 1: placement re-pin to `apps/mobile/src/log/` + scanned-`app/` negative arm, scheduling-primitive static bans, `3.2-INT-002` → `3.2-INT-002b` rename (F-A/TR-3.2-02/TR-3.2-03)
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-distillery-picker-from-bundled-data-plan.md` (MODIFIED) — this record
- `_bmad-output/test-artifacts/atdd-checklist-3-2-distillery-picker-from-bundled-data.md` (MODIFIED) — wave 1 scenario-ID mapping + validation update
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml` (MODIFIED) — status transitions only

## Change Log

- 2026-09-02 — Remediation wave 1 (step 10): all mandatory review-packet families F-A…F-H (static portion) fixed in one wave — picker relocated out of the scanned `app/` route surface to `apps/mobile/src/log/` (CR-3.2-01), field value-in-label + expanded/corpus-row selected states + four distinct externalized labels (A11Y-3.2-01/02, CR-3.2-03), trim/case-symmetric dedupe (CR-3.2-04), ScrollView + KeyboardAvoidingView sheet (CR-3.2-02), full-census/per-keystroke test hardening + unique b-suffix scenario IDs (TR-3.2-01/02/03), modal semantics + announce-on-open (A11Y-3.2-04 static arm; device remainder recorded for the debug-APK a11y pass). Render 20 suites / 142 tests, node 245/245, strings gate PASS; integration lane unchanged (same externally attributed xmldom advisory, no story-owned regression).
- 2026-09-02 — Story 3.2 implemented (step 6); all ATDD scaffolds GREEN, status advanced to review; terminal integration lane red ONLY on the attributed 2026-09-02 @xmldom/xmldom advisory over the frozen lockfile (founder-owned F-V2 class), every story-owned lane and gate green.
- 2026-09-02 — Story 3.2 specified from epics.md (ACs verbatim), PRD FR-3/NFR-3, ARCHITECTURE-SPINE extraction/cap rules, the 1.1 page spec, Story 3.1 shipped seam, and the epic-level test design; status advanced to ready-for-dev.


## Original story contract

As Drew,
I want to pick the distillery from an offline list that already knows my own records,
so that identity capture takes two taps and never needs a connection.

**Requirements grounded:** FR-3 (optional pick from bundled, type-filtered `distilleries.json`; own-record distilleries pinned on top; type-to-filter; "Other" opens inline free text ≤80 chars; works at zero connectivity) · UX-DR9 (distillery picker built page-local until second use) · NFR-3 · Consistency conventions (distillery free-text cap ≤80).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — filtering, pinning, and Other-path tests exist and fail before the picker is built.

**Acceptance Criteria:**

**Given** the type cascade from 3.1 and the bundled artifacts from 2.5
**When** the distillery picker is used after a type selection
**Then** it lists the bundled distilleries filtered to the selected type, pins distilleries already present in the user's own `entries` on top, type-to-filter narrows the list live, and selecting a distillery fills the field and dismisses the picker in one tap — all at zero connectivity
**And** choosing "Other" opens an inline free-text input capped at 80 chars, and a type re-key visibly resets the picker selection

**Given** the picker
**When** it is inspected against the extraction rule
**Then** it is implemented page-local in the log flow (UX-DR9), not promoted to `packages/ui-native` (no second use exists yet)

**Out of scope:** expression autocomplete (3.3), origin (3.4), save (3.9).
