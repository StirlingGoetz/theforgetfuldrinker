---
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-09-06'
storyId: '3.7'
storyKey: '3-7-derived-entry-naming'
storyFile: '_bmad-output/implementation-artifacts/3-7-derived-entry-naming.md'
atddChecklistPath: '_bmad-output/test-artifacts/atdd-checklist-3-7-derived-entry-naming.md'
generatedTestFiles:
  - 'packages/domain/src/entry-name.test.ts'
  - 'packages/domain/src/index.test.ts'
  - 'apps/mobile/src/data/entry-name.atdd.test.ts'
inputDocuments:
  - '_bmad/tea/config.yaml'
  - '_bmad-output/implementation-artifacts/3-7-derived-entry-naming.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-3-7.md'
  - '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/data-factories.md'
  - '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/component-tdd.md'
  - '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/test-quality.md'
  - '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/test-healing-patterns.md'
---
# ATDD Checklist — Story 3.7 Derived Entry Naming

## Context and generation mode

- Stack: mobile monorepo; this story's executable surface is pure domain logic exercised by plain Node at L1 and real migrated SQLite at L3.
- Preconditions: approved Story 3.7 with six acceptance criteria, registered story-level test design, configured wrapper-only Node harness, and existing migration replay pattern.
- Mode: AI generation from the story, test brief, local contracts, and existing test patterns. Browser recording, API, Pact, component, and device scope are excluded because they add no unique observation.
- Framework: `node:test` with `node:assert/strict`, run only through the repository's capped unit wrappers.

## Acceptance strategy

| IDs | Priority | Level | Acceptance and decisive red seam |
|---|---|---|---|
| 3.7-U01–U04 | P0 | L1 domain | AC1/AC3 precedence, trimming, partial/absent identities, exact type-aware fallback, and authored `Unknown`; dynamically resolve the absent public function so the tests execute and fail behaviorally. |
| 3.7-U05–U06 | P1 | L1 domain | AC3/AC5 deterministic cross-product, repeated-call equality, and frozen-input immutability. |
| 3.7-U07–U08 | P0 | L1 public contract | AC2/AC5/AC6 exact fallbacks for all ten visible labels and exact public runtime export inventory; no wire-key formatting is introduced. |
| 3.7-I01 | P0 | L3 migrated SQLite | AC1–AC6 sparse row inserts through the real migration chain, identity/origin stay SQL NULL, no display-name column exists, and the selected row passes a separately supplied visible label to the missing public helper. |

No scenario is duplicated at L2, browser, API, Pact, or device level. All feature scenarios are armed to fail on the absent `deriveEntryName` public contract while baseline schema/purity guards remain green.

## Generated active RED tests

| File | IDs | Red contract |
|---|---|---|
| `packages/domain/src/entry-name.test.ts` | U01–U07 | Seven active behavior tests resolve the public namespace dynamically, then require `deriveEntryName` before executing independent tables, cross-products, immutable-input, and visible-label assertions. |
| `packages/domain/src/index.test.ts` | U08 | The existing exact runtime-export guard expects only the deliberate `deriveEntryName` addition and requires it to be a function. |
| `apps/mobile/src/data/entry-name.atdd.test.ts` | I01 | One active test first proves a parameter-bound sparse row against real migrated SQLite, four SQL NULL identity/origin columns, and no `display_name`; it then requires the missing public helper and asserts the separately supplied visible-label fallback. |

Execution mode resolved to sequential. The skill's generic skipped API/E2E worker shapes were not generated because the dispatch contract explicitly requires active Node acceptance tests and prohibits invented browser/API/device/Pact scope. No fixture infrastructure or dependency was added.

## Pre-implementation RED evidence

- `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain`: exit 1; 21 tests discovered, 13 passed, 8 failed, 0 skipped. U01–U07 each fail `actual: 'undefined', expected: 'function'` on the missing public function; U08 fails its exact export inventory with only `deriveEntryName` absent. Turbo reports 1 total task and 0 successful.
- `scripts/dev/test-unit.sh --filter=mobile`: exit 1; 278 tests discovered, 277 passed, 1 failed, 0 skipped. I01 completes the real migration, insert, round-trip, NULL, and column-absence assertions before failing `actual: 'undefined', expected: 'function'` on the missing public helper. Turbo reports 1 total task and 0 successful.
- The wrapper digests identify the intended cause, so no `VERBOSE=1` rerun was warranted. No import, compile, harness, skip, or zero-work failure is accepted as Story 3.7 RED evidence.

## Implementation handoff

1. Add the readonly input contract and synchronous pure implementation in `packages/domain/src/entry-name.ts`.
2. Re-export the function and input type from `packages/domain/src/index.ts`; make no other runtime-export change.
3. Run the domain and mobile unit wrappers until U01–U08 and I01 pass with positive counts, then run the repository integration wrapper for regression gates.
4. Keep schema, migrations, writer/repository/UI/search code, dependencies, and all browser/API/Pact/device surfaces unchanged.

## Validation and limitations

- All six acceptance criteria and risks R37-1–R37-5 map to nine named active tests at the planned L1/L3 seams; U05 additionally executes a deterministic 216-case corpus after implementation.
- Both wrapper runs discovered positive test counts and failed only Story 3.7 cases. No test is skipped, focused, conditional, time-based, randomized, networked, or dependent on execution order.
- Domain and mobile TypeScript checks pass after generation. Biome formatted the three changed test files without remaining diagnostics.
- No browser session or random temporary artifact was created. No production file, schema, migration, dependency, fixture framework, or external service was changed.
- The generic skill checklist's skipped API/E2E scaffold clauses are N/A and superseded by the explicit dispatch requirement for active failing Node acceptance tests. This evidence makes no UI, native accessibility, device, API, Pact, writer, catalog, search, or representative-ARM claim.
- DOX pass: root `AGENTS.md` is the nearest owner for all changed paths and remains unchanged because these tests and this story-scoped evidence instantiate existing test/workflow contracts without changing durable structure, ownership, behavior, or operating rules.

RED is complete. Next workflow: `bmad-dev-story` implements the smallest pure naming contract, then proves this same active suite green before the post-implementation automation pass.
