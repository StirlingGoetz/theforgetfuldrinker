---
runScope: story
runKey: story-forgetfuldrinker--e3-s2
storyId: '3.2'
storyKey: !!str forgetfuldrinker--e3-s2
ticketRef: 3.2 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e3-s2.md
workflowType: testarch-atdd
workflowStatus: completed
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-09-02'
generatedTestFiles:
  - 'apps/mobile/src/data/distillery-options.atdd.test.ts'
  - 'apps/mobile/src/data/entry-distillery-read.atdd.test.ts'
  - 'apps/mobile/app/log/distillery-picker.render.test.tsx'
  - 'apps/mobile/src/data/picker-extraction.atdd.test.ts'
inputDocuments:
  - '_bmad-output/implementation-artifacts/3-2-distillery-picker-from-bundled-data.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-3-2.md'
  - '_bmad-output/test-artifacts/atdd-checklist-3-1-log-flow-shell-type-cascade-entries-table.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-3-2-distillery-picker-from-bundled-data.md
  storyId: '3.2'
  storyKey: 3-2-distillery-picker-from-bundled-data
  storyFile: _bmad-output/implementation-artifacts/3-2-distillery-picker-from-bundled-data.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-3-2-distillery-picker-from-bundled-data.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/3-2-distillery-picker-from-bundled-data.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-distillery-picker-from-bundled-data-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-3-2.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-3-2.md
  status: resolved
- original: _bmad-output/test-artifacts/atdd-checklist-3-1-log-flow-shell-type-cascade-entries-table.md
  current: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e3-s1.md
  status: resolved
---

# ATDD Checklist: Story 3.2 — Distillery Picker from Bundled Data

## Preflight and Context

- Stack: `mobile`; Node test runner for data/extraction contracts; Jest Expo + RNTL render lane for picker interaction and the hermetic composed route.
- Lifecycle prerequisite: `ready-for-dev` with two acceptance criteria (picker behavior; UX-DR9 page-local extraction).
- Approved design: 16 atomic scenarios (P0 9, P1 7; Unit 3, Component 7, Integration 6, E2E 0) covering all eight story-delta risks.
- No-false-green baseline: missing `distillery-options` adapter, missing own-record read seam, missing picker UI/copy keys, and absent page-local picker module are named red causes; the bundled-artifact census, the UX-DR9 negative pins, and all Story 3.1 suites remain green guards.
- Bundled artifact census verified against `distilleries.json` at generation time: scotch 10, bourbon 8, rye 4, rum 4, irish 3, japanese 3, canadian 3, american_single_malt 2, world_whisky 2, other 0 — matching the ratified Story 2.5 counts.

## Generation Mode

- Mode: AI generation from the approved story spec, story-delta test design (authoritative ATDD handoff), local source contracts, and installed type declarations. House style mirrored from the shipped Story 3.1 scaffolds.
- Recording is inapplicable: native offline screen, no browser surface, no device-specific boundary.

## Test Strategy

| Acceptance criterion | Scenario IDs | Levels | Priority / red contract |
|---|---|---|---|
| AC1 — filtered/pinned/filter/select/Other/reset/offline picker | `3.2-UNIT-001`–`003`, `3.2-COMP-001`–`007`, `3.2-INT-001`, `004` | Unit, component, and integration | P0/P1; missing adapter/seam/picker/copy keys are the named red causes; artifact-census and per-keystroke immediacy prevent vacuous green. |
| AC2 — UX-DR9 page-local extraction | `3.2-INT-002`, `003`, `004` | Integration | P1/P0; negative-assertion pins on `packages/ui-native` stay green; the page-local module existence check is the named red. |

- `3.2-INT-003` (externalized-string gate) is enforced by the existing repository gate `scripts/gates/check-externalized-strings.sh` plus the undefined-copy-key reds in `COMP-001/004`; no duplicate harness was authored.
- `3.2-INT-005` (positive-count census) is proven by the wrapper totals recorded below.
- `3.2-INT-006` (3.1 regression guards) holds: all pre-existing Node and render suites pass unchanged.

## Red-Phase Scaffolds

| File | Scenarios | Baseline classification |
|---|---:|---|
| `apps/mobile/src/data/distillery-options.atdd.test.ts` | 2 (UNIT-001/002) + census preconditions | Expected red: adapter module absent (`ERR_MODULE_NOT_FOUND` named); census precondition test is a green guard on the ratified per-type counts. |
| `apps/mobile/src/data/entry-distillery-read.atdd.test.ts` | 2 (UNIT-003 arms) | Expected red: `readOwnDistilleryNames` seam module absent; recording RowQuery pins SELECT-`entries`, distinct/non-null ordering, no-write. |
| `apps/mobile/app/log/distillery-picker.render.test.tsx` | 8 (COMP-001–007, INT-001) + corpus guard | Expected red: `log-flow-distillery-field`/picker/filter/Other testIDs and `logDistillery*` copy keys absent; the Scotch-corpus guard is green. Fail-on-call network globals (3.1-INT-012 pattern) falsify the offline claim. |
| `apps/mobile/src/data/picker-extraction.atdd.test.ts` | 3 (INT-002 two arms, INT-004) | Mixed: UX-DR9 negative pins on `packages/ui-native` are green; page-local module existence and seam static bans are named reds. |

- Active scenario census: 15 of 16 designed IDs scaffolded (INT-003 per strategy note above; INT-005/006 are run-evidence obligations, INT-006 verified below).
- Skips/optional assertions/focus markers: zero. Deviation from the generic skill template retained from Story 3.1 per the loop's no-false-green contract.
- Fixtures: committed bundled artifact as census source; one virtual own-record seam mock (`Glenfiddich` colliding with bundled Scotch + `FIXT Own Croft Distillery`) proving pin-top ordering and dedupe without store writes.

## Implementation Handoff

Implement the `distillery-options.ts` adapter (mirroring `origin-options.ts`: static import, `DistilleriesSchema` boundary via `parseDistilleriesArtifact`, `getDistilleriesForType(type)` in artifact order), the `readOwnDistilleryNames(query)` entry-distillery read seam (recorded contract: single SELECT over `"entries"."distillery"`, distinct non-null/non-blank, first-seen order, never writes), and the page-local picker under `apps/mobile/app/log/`.

Required contract identifiers (red-authored, keep unweakened): `log-flow-distillery-field`, `log-flow-distillery-picker`, `log-flow-distillery-filter`, `log-flow-distillery-other`, `log-flow-distillery-other-input`; copy keys `logDistilleryLabel` ("Distillery or brand"), `logDistilleryPlaceholder` ("Tap to choose — or skip"), `logDistilleryOtherOption` ("Other") in `apps/mobile/src/strings/en.ts`; picker rows expose `accessibilityRole="button"` with name labels; 44pt minimum target on the field; re-key announces through the existing `logTypeDependentResetAnnouncement`; internal type IDs never enter rendered text or labels.

External mocks/API fixtures: none beyond the virtual seam mock and the fail-on-call network-globals convention. The app is offline-only.

Red→green→refactor: run each scaffold before its production task, confirm the named missing-contract red, implement the minimum contract, keep it green while refactoring, never add skips or optional assertions.

## Validation Results

- `scripts/dev/test-unit.sh --filter=mobile` (Node lane): 245 tests — 239 passed, **6 intended reds**: `3.2-UNIT-001`, `3.2-UNIT-002`, both `3.2-UNIT-003` arms, `3.2-INT-002` (page-local module), `3.2-INT-004`; zero skips; pre-existing corpus green.
- `scripts/dev/test-unit.sh --render --filter=mobile` (render lane): 20 suites / 135 tests — 19 suites pass, **8 intended reds** in `distillery-picker.render.test.tsx` (`3.2-COMP-001`–`007`, `3.2-INT-001`), reds name absent `log-flow-distillery-*` testIDs and undefined `logDistillery*` copy keys; all Story 3.1 suites green.
- A first Node-lane run caught a scaffolding slip (repo-root resolution off by one level in `picker-extraction.atdd.test.ts`, surfacing as `ENOENT` instead of a named missing-module red); corrected and re-verified — reds must name the missing contract, never a harness error.
- Static registry re-checked: zero skip/focus/optional-green markers in the four scaffolds.
- DOX closeout: no AGENTS.md contract changed (no new wrapper, lane, or durable workflow); docs left unchanged intentionally.

## Remediation Wave 1 Update (2026-09-02)

- Scenario-ID mapping (TR-3.2-03 — duplicate IDs renamed to unique b-suffix arms; original IDs preserved in this table's history): `3.2-UNIT-003` (empty-entries arm) → `3.2-UNIT-003b` in `entry-distillery-read.atdd.test.ts`; `3.2-INT-002` (ui-native negative pin) → `3.2-INT-002b` in `picker-extraction.atdd.test.ts`. The remaining single-arm tests keep their base IDs (`3.2-INT-002` page-local module existence, `3.2-UNIT-003` distinct/dedupe arm).
- Placement re-pin (CR-3.2-01): the page-local picker module's sanctioned home is `apps/mobile/src/log/` (outside the expo-router-scanned `app/` surface); `3.2-INT-002` existence check and `3.2-INT-004` static bans now scan `src/log/`, plus a negative arm proving no picker-shaped production file remains under `app/log/`. `3.2-INT-004` additionally bans scheduling primitives (`setTimeout`/`setInterval`/`queueMicrotask`/`requestAnimationFrame`) as the static arm of TR-3.2-02.
- New proving arms in `distillery-picker.render.test.tsx`: `3.2-COMP-001c` (case/trim-symmetric dedupe), `3.2-COMP-003b` (read-mode value-in-label + expanded state + announce-on-open), `3.2-COMP-004b` (modal semantics + bounded ScrollView + KeyboardAvoidingView), `3.2-COMP-007c` (four distinct labels + corpus-row selected state); `3.2-COMP-002` hardened to per-keystroke assertions; pre-type exclusivity hardened to a full unfiltered census plus a cross-type probe.
- Post-wave validation (uncached): node lane 245/245 green; render lane 20 suites / 142 tests green; `check-externalized-strings.sh` PASS.
