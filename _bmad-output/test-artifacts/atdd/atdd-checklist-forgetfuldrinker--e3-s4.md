---
runScope: story
runKey: story-forgetfuldrinker--e3-s4
storyId: '3.4'
storyKey: !!str forgetfuldrinker--e3-s4
ticketRef: 3.4 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e3-s4.md
workflowType: testarch-atdd
workflowStatus: completed
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-09-05'
generatedTestFiles:
  - 'apps/mobile/src/data/origin-preselection.atdd.test.ts'
  - 'apps/mobile/app/log/origin-selection.render.test.tsx'
  - 'apps/mobile/src/data/origin-extraction.atdd.test.ts'
inputDocuments:
  - '_bmad-output/implementation-artifacts/3-4-adaptive-origin-selection.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-3-4.md'
  - '_bmad-output/test-artifacts/atdd-checklist-3-3-expression-capture-with-own-catalog-autocomplete.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-3-4-adaptive-origin-selection.md
  storyId: '3.4'
  storyKey: 3-4-adaptive-origin-selection
  storyFile: _bmad-output/implementation-artifacts/3-4-adaptive-origin-selection.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-3-4-adaptive-origin-selection.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/3-4-adaptive-origin-selection.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-adaptive-origin-selection-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-3-4.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-3-4.md
  status: resolved
- original: _bmad-output/test-artifacts/atdd-checklist-3-3-expression-capture-with-own-catalog-autocomplete.md
  current: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e3-s3.md
  status: resolved
---

# ATDD Checklist: Story 3.4 — Adaptive Origin Selection

## Preflight and Context

- Stack: `mobile`; Node test runner for the preselection seam and extraction/static-ban contracts; Jest Expo + RNTL render lane for the keyed inventory, pre-selection, tap semantics, re-key, and the hermetic composed route.
- Lifecycle prerequisite: story `ready-for-dev` with one acceptance criterion (type-keyed set, pinned pre-selection, re-tap deselect, visible re-key clear + frozen SR announcement).
- Approved design: 15 atomic scenarios (P0 8, P1 7; Unit 2, Component 7, Integration 6, E2E 0) covering all nine story-delta risks; the ATDD handoff names exactly the three scaffold files below.
- No-false-green baseline: the missing `getPreselectedOriginForType` adapter accessor, the missing pre-selection seeding/tap behavior on the rendered screen, the missing re-key announcement path, and the missing `logOriginRekeyAnnouncement` copy key are the named red causes; all Story 3.1/3.2/3.3 suites remain green guards.
- Environment: `pnpm install --frozen-lockfile` once in this worktree (node_modules absent at entry); no manifest or lockfile drift (frozen install verified by the run).

## Generation Mode

- Mode: AI generation from the approved story spec, the story-delta test design (authoritative ATDD handoff), local source contracts (`origin-options.ts`, `taxonomy.ts` `PRESELECT_MAP`, `chip-group.tsx`, `new.tsx`, `strings/en.ts`), and the shipped 3.3 scaffolds (`entry-expression-read.atdd.test.ts`, `expression-extraction.atdd.test.ts`, `expression-autocomplete.render.test.tsx`.
- Recording is inapplicable: native offline screen, no browser surface, no device-specific boundary.

## Test Strategy

| Acceptance criterion | Scenario IDs | Levels | Priority / red contract |
|---|---|---|---|
| AC1 — type-keyed set, pinned pre-selection, re-tap deselect, visible re-key clear + frozen announcement | `3.4-UNIT-001`–`002`, `3.4-COMP-001`–`007`, `3.4-INT-001`–`003` | Unit, component, integration | P0/P1; missing adapter accessor, missing seeding/announcement path, and the missing frozen copy key are the named red causes; artifact-derived corpora and positive per-type chip censuses prevent vacuous green. |

- `3.4-INT-004` (externalized-string gate `check-externalized-strings.sh`) is enforced by the existing repository gate plus the undefined-copy-key reds in `COMP-004/005` and the verbatim `INT-002` arm; no duplicate harness was authored (3.2/3.3 precedent).
- Positive-count census and the 3.1/3.2/3.3 regression guards (`INT-004`/`INT-005` run-evidence obligations) are proven by the wrapper totals recorded below.

## Red-Phase Scaffolds

| File | Scenarios | Baseline classification |
|---|---:|---|
| `apps/mobile/src/data/origin-preselection.atdd.test.ts` | 3 (census guard, UNIT-001, UNIT-002) | Expected red: `getPreselectedOriginForType` absent on the existing adapter (undefined vs `function` in BOTH unit arms); the artifact-derived census guard and disjoint/free-kind inventory pins are green. |
| `apps/mobile/app/log/origin-selection.render.test.tsx` | 8 (census guard + COMP-001–007, INT-001) | Expected red: preselection seeding absent (chip a11y `selected` false vs expected true in COMP-002/003/007/INT-001) and `logOriginRekeyAnnouncement` undefined (Expected the frozen verbatim copy / typeof `"string"`, Received `undefined` in COMP-004/005). Keyed-inventory (COMP-001), gating negative pins, and free-kind zero-chip rows (COMP-006) pass at baseline as preservation guards. |
| `apps/mobile/src/data/origin-extraction.atdd.test.ts` | 2 (INT-002, INT-003) | Expected red: `logOriginRekeyAnnouncement` verbatim key absent in `strings/en.ts`; `logTypeDependentResetAnnouncement` byte-identical, no-removed-keys, and all network/Drizzle/IO/spinner/scheduling/import-direction/CR-3.2-01/ui-native negative pins pass at baseline as green guards. |

- Active scenario census: 13 of 15 designed IDs scaffolded (INT-004 per strategy note above; INT-005 regression guards run through the lanes below — verified green).
- Skips/optional assertions/focus markers: zero — the loop's no-false-green contract overrides the generic skill `test.skip()` template (3.1/3.2/3.3 precedent).
- Asserted corpora derive from the bundled `origin-options.json` through the app adapter (never re-typed literals); `PRESELECT_MAP` is only ever imported by tests and — after implementation — by the app-internal adapter; the screen never imports `packages/validation` (intentionally kept unweakened in `INT-003`).

## Implementation Handoff

Extend the EXISTING adapter `apps/mobile/src/data/origin-options.ts` with a narrow accessor `getPreselectedOriginForType(type: string): string | null` consuming the exported `PRESELECT_MAP` from `@forgetfuldrinker/validation` (EXACTLY irish→Ireland, japanese→Japan, canadian→Canada; null for every other type and unknown keys). Seed the pinned country into the origin selection on type selection in `apps/mobile/app/log/new.tsx` `updateType` (single selected chip, rendered through the shipped `ChipGroup` single-family toggle — selected a11y state + `chip-checkmark-<originId>` checkmark; never a gray placeholder; tap-to-change and re-tap deselect ride the shipped toggle). Re-tap on a selected origin chip clears to none; tap on a different chip moves the selection.

On type change AND deselect with a selected origin: the existing cascade clear (`setSelectedOrigin([])`) already lifts the chip visibly in the same transition; ADD the frozen `AccessibilityInfo.announceForAccessibility(strings.logOriginRekeyAnnouncement)` call once per transition (announce-on-transition idiom — render re-entries, chip taps, and no-clear transitions never fire it; the reset enumeration through `logTypeDependentResetAnnouncement` keeps its wave-1 gating byte-identical). Introduce `logOriginRekeyAnnouncement: "Origin options changed. Previous origin cleared."` as a NEW key in `apps/mobile/src/strings/en.ts` — value verbatim (founder-level change control); remove no existing key; hardcode nothing in JSX.

Required contract identifiers (red-authored, keep unweakened): no new testIDs beyond the shipped `log-flow-origin-chips`/`log-flow-origin-section`/`chip-checkmark-<id>` surfaces; copy key `logOriginRekeyAnnouncement` byte-exact `"Origin options changed. Previous origin cleared."`; free-kind types (`world_whisky`/`other`) keep the enabled zero-chip row with NO text input anywhere under `log-flow-origin-section`; no new `packages/ui-native` export; no production module under `app/log/` (render tests only); no network/Drizzle/IO/spinner/scheduling primitives in `new.tsx` or `origin-options.ts`.

External mocks/API fixtures: none — the render scaffolds render the REAL composed route (fail-on-call `fetch`/`XMLHttpRequest`/`WebSocket` globals falsify the offline claim); the app is offline-only.

Red→green→refactor: run each scaffold before its production task, confirm the named missing-contract red, implement the minimum contract, keep it green while refactoring, never add skips or optional assertions. Preserve every 3.1/3.2/3.3 regression guard (`new.render.test.tsx`, `distillery-picker.render.test.tsx`, `expression-autocomplete.render.test.tsx`, `origin-options.atdd.test.ts`, picker/expression harnesses).

## Validation Results

- `scripts/dev/test-unit.sh --filter=mobile` (Node lane): 260 tests / 15 suites — 257 passed, **3 intended reds** (`3.4-UNIT-001`, `3.4-UNIT-002`: `AssertionError` actual `undefined` expected `function` — "Story 3.4 RED: origin-options.ts exports getPreselectedOriginForType(type): string | null — absent at baseline"; `3.4-INT-002`: Expected `/logOriginRekeyAnnouncement:\s*"Origin options changed\. Previous origin cleared\."/`, Received the current `en.ts` without the key), zero skips, zero cancelled; `Spec Tests: 260 total, 257 passed, 3 failed`.
- `scripts/dev/test-unit.sh --render --filter=mobile` (render lane): 22 suites / 162 tests — 156 passed, **6 intended reds**, all in `origin-selection.render.test.tsx`: `3.4-COMP-002`, `3.4-COMP-003`, `3.4-COMP-007`, `3.4-INT-001` (`expected accessibilityState {... "selected": false} to contain {"selected": true}` — preselection seeding absent), `3.4-COMP-004` (Expected `"Origin options changed. Previous origin cleared."`, Received `undefined` — copy key absent), `3.4-COMP-005` (Expected `"string"`, Received `"undefined"`). All 21 pre-existing suites green; the corpus census guard and COMP-001/006 preservation pins pass.
- Reds name the missing contract, not harness errors (both lanes verified; no suite-level import/compile failure anywhere).
- Static registry re-checked: zero skip/focus/optional-green markers in the three scaffolds.
- DOX closeout: no AGENTS.md contract changed (no new wrapper, lane, or durable workflow); docs left unchanged intentionally.

## Playwright Utils deviations

None — mobile stack, no Playwright surface.
