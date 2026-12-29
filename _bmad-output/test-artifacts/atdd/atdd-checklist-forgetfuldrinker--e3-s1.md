---
runScope: story
runKey: story-forgetfuldrinker--e3-s1
storyId: '3.1'
storyKey: !!str forgetfuldrinker--e3-s1
ticketRef: 3.1 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e3-s1.md
workflowType: testarch-atdd
workflowStatus: completed
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-09-01'
generatedTestFiles:
  - 'apps/mobile/src/data/origin-options.atdd.test.ts'
  - 'apps/mobile/src/data/entries-migration.atdd.test.ts'
  - 'apps/mobile/src/story-3-1-contract.atdd.test.ts'
  - 'apps/mobile/app/log/new.render.test.tsx'
  - 'packages/ui-native/src/components/chip-group.atdd.render.test.tsx'
inputDocuments:
  - '_bmad/tea/config.yaml'
  - '_bmad-output/implementation-artifacts/3-1-log-flow-shell-type-cascade-entries-table.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-3-1.md'
  - &citation3 '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/data-factories.md'
  - &citation4 '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/component-tdd.md'
  - &citation5 '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/test-quality.md'
  - &citation6 '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/test-healing-patterns.md'
  - &citation7 '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/mobile-test-strategy.md'
  - &citation8 '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/evidence-integrity.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-3-1-log-flow-shell-type-cascade-entries-table.md
  storyId: '3.1'
  storyKey: 3-1-log-flow-shell-type-cascade-entries-table
  storyFile: _bmad-output/implementation-artifacts/3-1-log-flow-shell-type-cascade-entries-table.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-3-1-log-flow-shell-type-cascade-entries-table.md
resolvedSources:
- original: _bmad/tea/config.yaml
  current: _bmad/custom/config.toml
  status: resolved
- original: _bmad-output/implementation-artifacts/3-1-log-flow-shell-type-cascade-entries-table.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-log-flow-shell-type-cascade-entries-table-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-3-1.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-3-1.md
  status: resolved
- original: *citation3
  current: .agents/skills/bmod-tea/knowledge/data-factories.md
  status: resolved
- original: *citation4
  current: .agents/skills/bmod-tea/knowledge/component-tdd.md
  status: resolved
- original: *citation5
  current: .agents/skills/bmod-tea/knowledge/test-quality.md
  status: resolved
- original: *citation6
  current: .agents/skills/bmod-tea/knowledge/test-healing-patterns.md
  status: resolved
- original: *citation7
  current: .agents/skills/bmod-tea/knowledge/mobile-test-strategy.md
  status: resolved
- original: *citation8
  current: .agents/skills/bmod-tea/knowledge/evidence-integrity.md
  status: resolved
---

# ATDD Checklist: Story 3.1 — Log Flow Shell, Type Cascade & Entries Table

## Preflight and Context

- Stack: `mobile` (explicit TEA configuration; Expo/React Native manifests present).
- Lifecycle prerequisite: `ready-for-dev` with three clear acceptance criteria.
- Frameworks: Node test runner for source/data/integration contracts; Jest Expo + React Native Testing Library for component/screen interaction and the composed offline route.
- Development environment: workspace dependencies and repository test wrappers are available.
- Approved design: 29 atomic scenarios (P0 13, P1 16), covering AC1–AC3 and all nine risks.
- Browser/Pact profiles: not relevant; this is a native offline screen with no browser or service contract.
- No-false-green baseline: missing `ChipGroup`, missing real `/log/new` scaffold/cascade, and missing `entries` migration remain named red causes; navigation and regression boundaries are explicit green guards.

## Generation Mode

- Mode: AI generation from the approved story, test design, local source contracts, and installed type declarations.
- Recording is inapplicable: the target is a native mobile app, not a browser surface. Story 3.1 has no device-specific acceptance boundary.

## Test Strategy

| Acceptance criterion | Scenario IDs | Levels | Priority / red contract |
|---|---|---|---|
| AC1 — real route scaffold and complete shared five-mode family | `3.1-COMP-001`–`008`, `3.1-INT-001`–`003`, `010`–`012` | Component and integration | P0/P1; route/component assertions are red on the placeholder/missing export; navigation and existing boundary arms are named green regression guards. |
| AC2 — synchronous Type→Origin/filter cascade and complete reset | `3.1-UNIT-001`, `3.1-COMP-003`, `006`, `009`–`013`, `3.1-INT-003`, `012` | Unit, component, and integration | P0/P1; missing adapter/scaffold is the named red cause; two distinct non-empty corpora and stale-pair exclusion prevent vacuous green. |
| AC3 — exact 15-column entries schema and append-only migration | `3.1-UNIT-002`–`004`, `3.1-INT-004`–`010` | Unit and integration | P0/P1; missing `entries` export/generated migration/runtime append is the named red cause; migration-zero preservation remains a green sub-guard. |

- Total scenario census: 29 (`P0=13`, `P1=16`; `Unit=4`, `Component=13`, `Integration=12`, `E2E=0`).
- Duplicate-coverage rule: each repeated requirement is observed at a distinct boundary (pure corpus/schema, rendered transition, artifact/replay integration, or app/OS offline journey).
- Every expected-red scenario names the missing production contract that turns it red; only `INT-001`, the preservation half of `INT-004`, the existing portions of `INT-003`, and `INT-011` are classified as green regression guards.

## Red-Phase Scaffolds

| File | Scenarios | Baseline classification |
|---|---:|---|
| `packages/ui-native/src/components/chip-group.atdd.render.test.tsx` | 7 | Expected red: package-root `ChipGroup` export/implementation absent. |
| `apps/mobile/app/log/new.render.test.tsx` | 7 | Expected red: placeholder/cascade/scaffold remain; `INT-012` composes route, cascade/reset, mocked-router back, and fail-on-call network globals. Existing drill-in chrome assertions remain green sub-guards. |
| `apps/mobile/src/data/origin-options.atdd.test.ts` | 1 | Expected red after positive two-corpus proof: app-internal adapter absent. |
| `apps/mobile/src/data/entries-migration.atdd.test.ts` | 10 | Expected red: `entries` and migration step 2 absent. Migration-zero hash is a green sub-guard. |
| `apps/mobile/src/story-3-1-contract.atdd.test.ts` | 4 | Mixed executable integration harness: `INT-002` is red on the missing public export; `INT-001`, `003`, and `011` are explicit green regression guards. |

- Active scenario census: 29 unique executable IDs (`Unit=4`, `Component=13`, `Integration=12`, `E2E=0`; `P0=13`, `P1=16`).
- Skips/optional assertions/focus markers: zero. This deliberate deviation from the generic skill scaffold template is required by the loop's stricter no-false-green contract.
- Fixtures are local and deterministic: two shipped Origin corpora, RNTL accessibility announcement spy, and a fault-injecting migration driver. No HTTP/Pact fixture is relevant.
- Playwright Utils deviation: none; browser automation is outside this native mobile story.

## Implementation Handoff

Implement the public five-mode `ChipGroup`, replace only the `/log/new` placeholder body, add the bundled Origin adapter and synchronous reset seam, then generate/register/mirror the append-only `entries` migration. Keep every scenario active and make the expected reds green without weakening counters or regression guards.

Required accessibility/test identifiers: `chip-group`, `chip-checkmark-{id}`, `log-flow-type-chips`, `log-flow-origin-chips`, and `log-flow-scroll`; retain `drill-in-header` and `drill-in-header-exit`. The page-local distillery-filter dependency remains observable only through the renderless `onDependencyStateChange` seam; its internal key must not enter rendered text or the accessibility tree.

External mocks/API fixtures: N/A. The app is offline-only; the Origin fixture is the committed bundled artifact and the migration fault driver is local/self-cleaning.

Red→green→refactor: run the active scenario before each production task, confirm its named missing-contract red, implement the minimum contract, keep it green while refactoring, and never add skips/optional assertions. Approved implementation/test effort remains the test design estimate of 18–32 hours.

## Validation Results

- Lifecycle remained `ready-for-dev` in both story and sprint status; sprint `action_items` block hash stayed `3cc0c52920486eef350a35b829aa9faa83d417a4f4021b4ae265092075fc9e0a`.
- Migration zero stayed byte-identical at SHA-256 `d2c715d209639b631d079128c5419f117d00d0c2571c3a2a95cbc04def0024cd`.
- Static discovery found all 29 unique IDs and zero skip/focus/optional-green markers. Targeted Biome validation and `git diff --check` passed.
- `scripts/dev/test-unit.sh --filter=mobile`: one selected Turbo task and 214 positive Node tests (`203 passed`, `11 intended red`). The reds are named Story 3.1 gaps (missing adapter, public export, entries schema, and appended migration); `INT-001`, `003`, `010`, and `011` execute as green guards alongside the existing mobile Node corpus.
- `scripts/dev/test-unit.sh --render --filter=mobile`: one selected Turbo task, 19 positive Jest suites and 122 positive tests; 14 intended-red Story 3.1 tests are exactly all 13 `COMP` IDs plus `INT-012`; 108 existing tests pass and skips are zero.
- `scripts/dev/test-integration.sh`: the fixed global order stops at the unrelated cold-start measurement baseline before any Story 3.1 evidence; this run is recorded non-green and never substitutes for the targeted package-owned integration harnesses.
- Static census found all 29 unique executable IDs with `Unit=4`, `Component=13`, `Integration=12`, `E2E=0`; zero skip/focus/optional-green markers.
- DOX closeout: root `AGENTS.md` now records the durable `--render` wrapper contract; no child DOX boundary exists for `scripts/` or `apps/mobile/`.
