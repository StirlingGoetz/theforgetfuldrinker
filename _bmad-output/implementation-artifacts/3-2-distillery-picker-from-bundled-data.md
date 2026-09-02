---
baseline_commit: a39514faaf21a1612110866d36709a317323e436
---

# Story 3.2: Distillery Picker from Bundled Data

Status: ready-for-dev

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

- [ ] Task 1 — Write TEA red-phase acceptance scaffolds before production implementation (AC: 1–2)
  - [ ] Scaffold failing tests for type-filtered bundled listing, own-record pinning order, live type-to-filter narrowing, one-tap select-and-dismiss, the "Other" inline free-text path with the 80-char cap, visible reset on type re-key, and zero-connectivity operation.
  - [ ] Scaffold a failing page-local extraction-rule test proving the picker lives inside the log flow and is not exported from `packages/ui-native`.
  - [ ] Reuse the Story 3.1 render lane (`scripts/dev/test-unit.sh --render --filter=mobile`) and hermetic Node lane so every red names only missing Story 3.2 production behavior; zero skips, no false-green guards.

- [ ] Task 2 — Deliver the bundled distillery adapter (AC: 1)
  - [ ] Add an app-internal adapter under `apps/mobile/src/data/` (mirroring the `origin-options.ts` pattern) that derives the type-filtered distillery list from the statically imported, schema-validated `distilleries.json`. No network import, no runtime file I/O, no direct screen access to raw JSON.
  - [ ] Preserve the Story 2.5 validation boundary (`DistilleriesSchema` via `@forgetfuldrinker/validation`); the adapter consumes parsed data, never re-validates ad hoc.
  - [ ] Handle types with an empty bundled subset (notably Spirit Type `other`, which has zero bundled records) without dead UI: the picker still offers the "Other" free-text path and any own-record pinned entries.

- [ ] Task 3 — Deliver the own-record pinning read seam (AC: 1)
  - [ ] Add a narrow app-internal read (following existing `entry-read.ts`/`draft-read.ts` seam rules) that returns the distinct non-null `distillery` values already present in the user's own `entries`; screens never query Drizzle directly.
  - [ ] Pin those own-record distilleries above the bundled list in the picker, matching by the stored distillery name; do not duplicate a name that also exists in the bundled list for the selected type.

- [ ] Task 4 — Build the page-local distillery picker UI (AC: 1–2)
  - [ ] Render the "Distillery or brand" field in the log flow per the page spec (`log-flow-distillery-field`: select-dropdown pattern → bottom-sheet picker, placeholder "Tap to choose — or skip").
  - [ ] Implement type-to-filter live narrowing, one-tap selection that fills the field and dismisses the picker, and the "Other" row that opens an inline free-text input capped at 80 chars.
  - [ ] Wire the picker to the Story 3.1 type cascade: it consumes the current type filter and resets its selection visibly on type re-key/deselect; keep internal type IDs out of rendered text and accessibility labels (retains the F-7-5/F-7-9 contract).
  - [ ] Keep everything page-local in `apps/mobile/app/log/`; export nothing new from `packages/ui-native`; externalize all user-facing copy in `apps/mobile/src/strings/en.ts`; no spinner and no network-capable import.

- [ ] Task 5 — Verify the story without false-green evidence (AC: 1–2)
  - [ ] Run the required capped lanes with positive package/task/suite/test counts: `scripts/dev/test-unit.sh --render --filter=mobile` and targeted Node runs through `scripts/dev/test-unit.sh`; retain `scripts/dev/test-integration.sh` only as terminal regression.
  - [ ] End with targeted lint/typecheck/format verification through project wrappers; a skipped or zero-test arm is never green.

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
- Expected NEW paths: a distillery adapter module + tests under `apps/mobile/src/data/`, an own-record read seam + tests under `apps/mobile/src/data/` (or a narrow extension of `entry-read.ts`), and the page-local picker under `apps/mobile/app/log/` with colocated render tests.
- No new package, no new `packages/ui-native` export, no new dependency.

### References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 3 goal; Story 3.2 requirements, interleave contract, ACs (lines 712–733); UX-DR9 (line 204)]
- [Source: `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md` — FR-3 with testable consequences (§4.1, line 163); NFR-3 offline-always]
- [Source: `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md` — page-local extraction rule (line 111); free-text caps consistency table (line 158); AD-1/AD-3/AD-12 data contracts]
- [Source: `design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md` — authoritative `log-flow-distillery-field` spec: bottom-sheet picker, type-filtered list, own pins, type-to-filter, "Other" ≤80, states]
- [Source: `_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/EXPERIENCE.md` — 1.1 log flow identity capture narrative (line 29)]
- [Source: `_bmad-output/test-artifacts/test-design-progress-epic-3.md` — epic-level strategy reused for the story-delta test design]
- [Source: `_bmad-output/implementation-artifacts/3-1-log-flow-shell-type-cascade-entries-table.md` — shipped cascade, seam contract, review findings F-7-5/F-7-9]
- [Source: `packages/validation/src/taxonomy.ts` — `DistilleriesSchema` strict shape (line 355)]

## Loop State

### Rulings Ledger

- Do-not-merge rulings: 0
- Remediation bounces before a clean step-7 adversarial review: 0
- Per-step ledger:
  - Step 1 Select: clean — auto-discovery read the full sprint-status in file order; first backlog key is `3-2-distillery-picker-from-bundled-data` (epic-3 in-progress, 3.1 done); worktree `agent/E3-S2` at `a39514faaf21a1612110866d36709a317323e436`.
  - Step 2 Specify: clean — specification created with ACs preserved verbatim from epics.md; story promoted to `ready-for-dev`; epic-3 already `in-progress` (no transition, story 3.2 is not the epic's first story).

### Parallel Probe Registration

- None registered for Story 3.2 at specification time.

## Dev Agent Record

### Agent Model Used

(Pending implementation.)

### Implementation Plan

(Pending implementation.)

### Debug Log References

### Completion Notes List

### File List

## Change Log

- 2026-09-02 — Story 3.2 specified from epics.md (ACs verbatim), PRD FR-3/NFR-3, ARCHITECTURE-SPINE extraction/cap rules, the 1.1 page spec, Story 3.1 shipped seam, and the epic-level test design; status advanced to ready-for-dev.
