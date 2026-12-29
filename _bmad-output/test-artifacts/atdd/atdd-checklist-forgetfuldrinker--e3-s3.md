---
runScope: story
runKey: story-forgetfuldrinker--e3-s3
storyId: '3.3'
storyKey: !!str forgetfuldrinker--e3-s3
ticketRef: 3.3 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e3-s3.md
workflowType: testarch-atdd
workflowStatus: completed
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-09-04'
generatedTestFiles:
  - 'apps/mobile/src/data/entry-expression-read.atdd.test.ts'
  - 'apps/mobile/app/log/expression-autocomplete.render.test.tsx'
  - 'apps/mobile/src/data/expression-extraction.atdd.test.ts'
inputDocuments:
  - '_bmad-output/implementation-artifacts/3-3-expression-capture-with-own-catalog-autocomplete.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-3-3.md'
  - '_bmad-output/test-artifacts/atdd-checklist-3-1-log-flow-shell-type-cascade-entries-table.md'
  - '_bmad-output/test-artifacts/atdd-checklist-3-2-distillery-picker-from-bundled-data.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-3-3-expression-capture-with-own-catalog-autocomplete.md
  storyId: '3.3'
  storyKey: 3-3-expression-capture-with-own-catalog-autocomplete
  storyFile: _bmad-output/implementation-artifacts/3-3-expression-capture-with-own-catalog-autocomplete.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-3-3-expression-capture-with-own-catalog-autocomplete.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/3-3-expression-capture-with-own-catalog-autocomplete.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-expression-capture-with-own-catalog-autocomplete-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-3-3.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-3-3.md
  status: resolved
- original: _bmad-output/test-artifacts/atdd-checklist-3-1-log-flow-shell-type-cascade-entries-table.md
  current: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e3-s1.md
  status: resolved
- original: _bmad-output/test-artifacts/atdd-checklist-3-2-distillery-picker-from-bundled-data.md
  current: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e3-s2.md
  status: resolved
---

# ATDD Checklist: Story 3.3 — Expression Capture with Own-Catalog Autocomplete

## Preflight and Context

- Stack: `mobile`; Node test runner for seam/extraction contracts; Jest Expo + RNTL render lane for field/autocomplete interaction and the hermetic composed route.
- Lifecycle prerequisite: story `ready-for-dev` with one acceptance criterion (own-catalog autocomplete source/visibility, Return-keeps-text, ≤80-char cap).
- Approved design: 15 atomic scenarios (P0 8, P1 7; Unit 2, Component 7, Integration 6, E2E 0) covering all nine story-delta risks.
- No-false-green baseline: missing `entry-expression-read` seam, missing page-local expression/autocomplete module, and missing `logExpression*` copy keys are the named red causes; the UX-DR9 negative pins and all Story 3.1/3.2 suites remain green guards.
- Ordering pin resolution (ATDD-time ruling): the brief's Contract Pin-Down A.2 is authoritative — distinct non-null/non-blank own `expression` strings in **first-seen order** (verbatim mirror of `entry-distillery-read.ts`). No authoritative spec pins a recency ordering; none is scaffolded.

## Generation Mode

- Mode: AI generation from the approved story spec, story-delta test design (authoritative ATDD handoff), local source contracts, and the shipped 3.2 scaffolds (`entry-distillery-read.atdd.test.ts`, `picker-extraction.atdd.test.ts`, `distillery-picker.render.test.tsx`).
- Recording is inapplicable: native offline screen, no browser surface, no device-specific boundary.

## Test Strategy

| Acceptance criterion | Scenario IDs | Levels | Priority / red contract |
|---|---|---|---|
| AC1 — own-only autocomplete source, local/instant/no network, empty-catalog-hidden, Return/dismiss keeps text, 80-char cap, cascade reset, page-local | `3.3-UNIT-001`–`002(b)`, `3.3-COMP-001`–`007`, `3.3-INT-001`–`004` | Unit, component, integration | P0/P1; missing seam/module/testIDs/copy keys are the named red causes; seeded presence/absence censuses and full unfiltered row censuses prevent vacuous green. |

- `3.3-INT-003` (externalized-string gate) is enforced by the existing repository gate `scripts/gates/check-externalized-strings.sh` plus the undefined-copy-key reds in `COMP-001/007`; no duplicate harness was authored (3.2 precedent).
- `3.3-INT-005` (positive-count census) is proven by the wrapper totals recorded below.
- `3.3-INT-006` (3.1/3.2 regression guards) holds: all pre-existing Node and render suites pass unchanged.

## Red-Phase Scaffolds

| File | Scenarios | Baseline classification |
|---|---:|---|
| `apps/mobile/src/data/entry-expression-read.atdd.test.ts` | 3 (UNIT-001, UNIT-002, UNIT-002b) | Expected red: `entry-expression-read.ts` absent (`ERR_MODULE_NOT_FOUND` named via `importSeam`); recording RowQuery pins SELECT-`entries`, `"expression"` projection, distinct/non-null/non-blank first-seen order, one statement, no-write, and rejected-seam → empty set. |
| `apps/mobile/app/log/expression-autocomplete.render.test.tsx` | 9 (census guard + COMP-001–007, INT-001) | Expected red: `log-flow-expression-input`/`-suggestions` testIDs and `logExpressionPlaceholder`/`logExpressionInputLabel` copy keys absent; the seeded-census guard is green. Virtual seam mock (census ≥2 presence / 0 absence) supplies fixtures without store writes; fail-on-call network globals falsify the offline claim. |
| `apps/mobile/src/data/expression-extraction.atdd.test.ts` | 3 (INT-002b green pin, INT-002, INT-004) | Mixed: UX-DR9 negative pin on `packages/ui-native` is green; page-local module existence under `apps/mobile/src/log/` (with the `app/log/` CR-3.2-01 leak arm) and the seam/module static bans are named reds. |

- Active scenario census: 12 of 15 designed IDs scaffolded (INT-003 per strategy note above; INT-005/006 are run-evidence obligations, INT-006 verified below). COMP-005 covers both re-key and deselect arms in one test (both transitions pinned).
- Skips/optional assertions/focus markers: zero — the loop's no-false-green contract overrides the generic skill `test.skip()` template (3.1/3.2 precedent).
- Fixtures: virtual own-catalog read-seam mock (`jest.mock(..., { virtual: true })`, mutable per-arm `mockOwnExpressions`); no store writes; fail-on-call network-globals convention for the composed hermetic arm.

## Implementation Handoff

Implement `apps/mobile/src/data/entry-expression-read.ts` (recorded contract: `readOwnExpressions(query: RowQuery)` — exactly one SELECT-only statement over `"entries"` projecting `"expression"`; distinct non-null/non-blank values in first-seen order; empty table → `[]`; rejected seam → `[]`, never an error; the screen consumes this seam, never Drizzle) and the page-local expression field + autocomplete module under `apps/mobile/src/log/` wired into `/log/new` between the distillery section and the Origin shell.

Required contract identifiers (red-authored, keep unweakened): `log-flow-expression-input`, `log-flow-expression-suggestions`; copy keys `logExpressionPlaceholder` ("Which bottling? (optional)") and `logExpressionInputLabel` (a distinct, non-empty string — author the voice-ruled value) in `apps/mobile/src/strings/en.ts`; the input carries `accessibilityLabel` + placeholder from those keys; suggestion rows expose `accessibilityRole="button"` with name labels and ≥44pt targets; rows unmount entirely (zero queryable nodes) when the catalog is empty or nothing matches; narrowing is synchronous per keystroke; Return (`submitEditing`) and keyboard dismiss retain the exact entered text; the 80-char cap is enforced at `onChangeText` (79/80/81, never an error); type re-key AND deselect reset the entered value and any visible row in the same dependent-reset transition (announcement through the existing `logTypeDependentResetAnnouncement`); internal type IDs never enter rendered text or labels.

External mocks/API fixtures: none beyond the virtual seam mock and the fail-on-call network-globals convention. The app is offline-only.

Red→green→refactor: run each scaffold before its production task, confirm the named missing-contract red, implement the minimum contract, keep it green while refactoring, never add skips or optional assertions.

## Validation Results

- `scripts/dev/test-unit.sh --filter=mobile` (Node lane): 251 tests / 12 suites — 246 passed, **5 intended reds** (`3.3-UNIT-001`, `3.3-UNIT-002`, `3.3-UNIT-002b`, `3.3-INT-002`, `3.3-INT-004`), zero skips; pre-existing 245 tests unchanged green; `3.3-INT-002b` green pin passes.
- `scripts/dev/test-unit.sh --render --filter=mobile` (render lane, positive-execution validated): 21 suites / 151 tests — 143 passed, **8 intended reds** in `expression-autocomplete.render.test.tsx` (`3.3-COMP-001`–`007`, `3.3-INT-001`), all naming absent `log-flow-expression-*` testIDs or undefined `logExpression*` copy keys; all 20 pre-existing suites (142 tests) green; the suite census guard passes.
- Reds name the missing contract, not harness errors (both lanes verified in one uncached pass each).
- Static registry re-checked: zero skip/focus/optional-green markers in the three scaffolds.
- DOX closeout: no AGENTS.md contract changed (no new wrapper, lane, or durable workflow); docs left unchanged intentionally.

## Playwright Utils deviations

None — mobile stack, no Playwright surface.
