---
runScope: story
runKey: story-forgetfuldrinker--e3-s7
storyId: '3.7'
storyKey: !!str forgetfuldrinker--e3-s7
ticketRef: 3.7 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e3-s7.md
workflowType: testarch-atdd
workflowStatus: completed
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-09-06'
candidateHead: 'f1250ad96f55e42aef011528fbdf99f970e0bc64'
sourceTestHead: 'a3661230366a10936b7b8273d92c78d53916a71b'
storySpecSha256: 'c0bc2b23f4fce88f7b7a7e06d9399a162187f69ffcc95d71fc09957c7266233c'
testDesignSha256: '55ef58183e33e5360d15641de1a5c15802222ac134f93959bc17e470e9ff5442'
acceptanceTestCount: 16
acceptanceInventory: [3.7-U01, 3.7-U02, 3.7-U03, 3.7-U04, 3.7-U05, 3.7-U06, 3.7-U07, 3.7-U08, 3.7-U09, 3.7-U10, 3.7-U11, 3.7-U12, 3.7-I01, 3.7-I02, 3.7-I03, 3.7-I04]
generatedTestFiles:
  - 'packages/domain/src/entry-name.test.ts'
  - 'packages/domain/src/index.test.ts'
  - 'apps/mobile/src/data/entry-name.atdd.test.ts'
inputDocuments:
  - '_bmad/tea/config.yaml'
  - '_bmad-output/implementation-artifacts/3-7-derived-entry-naming.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-3-7.md'
  - &citation3 '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/data-factories.md'
  - &citation4 '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/component-tdd.md'
  - &citation5 '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/test-quality.md'
  - &citation6 '/workspace/.agents/skills/bmad-testarch-atdd/resources/knowledge/test-healing-patterns.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-3-7-derived-entry-naming.md
  storyId: '3.7'
  storyKey: 3-7-derived-entry-naming
  storyFile: _bmad-output/implementation-artifacts/3-7-derived-entry-naming.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-3-7-derived-entry-naming.md
resolvedSources:
- original: _bmad/tea/config.yaml
  current: _bmad/custom/config.toml
  status: resolved
- original: _bmad-output/implementation-artifacts/3-7-derived-entry-naming.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-derived-entry-naming-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-3-7.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-3-7.md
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
---
# ATDD Checklist — Story 3.7 Derived Entry Naming

## Context and generation mode

- Stack: mobile monorepo; this story's executable surface is pure domain logic exercised by plain Node at L1, plus sparse-row observations exercised against real migrated SQLite at L3.
- Preconditions: approved Story 3.7 with six acceptance criteria, registered story-level test design, configured wrapper-only Node harness, and existing migration replay pattern.
- Mode: AI generation from the story, test brief, local contracts, and existing test patterns. Browser recording, API, Pact, component, and device scope are excluded because they add no unique observation.
- Framework: `node:test` with `node:assert/strict`, run only through the repository's capped unit wrappers.

## Acceptance strategy

| IDs | Priority | Level | Acceptance and decisive seam |
|---|---|---|---|
| 3.7-U01–U04 | P0 | L1 domain | AC1/AC3 precedence, trimming, partial/absent identities, authored `Unknown`, and fallback insertion: the caller-owned `⟦{type}⟧` template is language-neutral, `American Single Malt` is caller-supplied English display data, and the exact result is `⟦American Single Malt⟧`. The historical RED dynamically resolved the absent public function so the tests executed and failed behaviorally. |
| 3.7-U05–U06 | P1 | L1 domain | AC3/AC5 deterministic cross-product, repeated-call equality, and frozen-input immutability. |
| 3.7-U07–U09 | P0 | L1 public contract | AC2/AC5/AC6 caller-owned localized fallback templates for all ten visible labels, direct explicit-`undefined` public typing, and exact runtime export inventory; no wire-key formatting is introduced. |
| 3.7-U10 | P0 | L1 public contract | AC2/AC3/AC5 literal-safe insertion preserves `$&`, ``$` ``, and `$'` in caller-supplied labels without replacement-string interpretation. |
| 3.7-U11–U12 | P0 | L1 public contract | AC1–AC3/AC5 token-bearing compile-time typing, all-token literal replacement, malformed dynamic-template rejection, and nonblank type-label enforcement. |
| 3.7-I01–I03 | P0 | L3 migrated SQLite | Focused tests separately prove no display-name column, sparse SQL NULL round-trip, and exact sparse-row fallback derivation through the public helper with the English caller-owned template. |
| 3.7-I04 | P0 | L1 database-free public/caller seam | A direct public-helper call proves reordered non-English caller interpolation without any database open, migration, query, or write. |

No scenario is duplicated at L2, browser, API, Pact, or device level. Before implementation, all feature scenarios were armed to fail on the absent `deriveEntryName` public contract while baseline schema/purity guards remained green.

## Generated acceptance tests

| File | IDs | Current seam and historical RED contract |
|---|---|---|
| `packages/domain/src/entry-name.test.ts` | U01–U07, U09–U12 | Eleven active behavior tests import the public contract directly and execute a typed input builder, cross-products, immutable-input, visible-label/localization, literal/repeated interpolation, malformed-input guards, and explicit-`undefined` assertions. |
| `packages/domain/src/index.test.ts` | U08 | The existing exact runtime-export guard expects only the deliberate `deriveEntryName` addition and requires it to be a function. |
| `apps/mobile/src/data/entry-name.atdd.test.ts` | I01–I03 | Three L3 tests independently prove migrated schema absence, parameter-bound sparse SQL NULL storage, and public derivation with `strings.entryNameFallback`. |
| `apps/mobile/src/data/entry-name.atdd.test.ts` | I04 | One database-free L1 public/caller seam proves reordered non-English caller interpolation. |

Execution mode resolved to sequential. The skill's generic skipped API/E2E worker shapes were not generated because the dispatch contract explicitly requires active Node acceptance tests and prohibits invented browser/API/device/Pact scope. No fixture infrastructure or dependency was added.

## Pre-implementation RED evidence

- `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain`: exit 1; 21 tests discovered, 13 passed, 8 failed, 0 skipped. U01–U07 each fail `actual: 'undefined', expected: 'function'` on the missing public function; U08 fails its exact export inventory with only `deriveEntryName` absent. Turbo reports 1 total task and 0 successful.
- `scripts/dev/test-unit.sh --filter=mobile`: exit 1; 278 tests discovered, 277 passed, 1 failed, 0 skipped. I01 completes the real migration, insert, round-trip, NULL, and column-absence assertions before failing `actual: 'undefined', expected: 'function'` on the missing public helper. Turbo reports 1 total task and 0 successful.
- The wrapper digests identify the intended cause, so no `VERBOSE=1` rerun was warranted. No import, compile, harness, skip, or zero-work failure is accepted as Story 3.7 RED evidence.

## Post-implementation disposition

1. The readonly input contract and synchronous pure implementation are present in `packages/domain/src/entry-name.ts`.
2. The function and input type are re-exported from `packages/domain/src/index.ts`; no other runtime export changed.
3. U01–U12 and I01–I04 are GREEN with positive domain `25/25` and mobile `281/281` receipts at source/test snapshot `a3661230366a10936b7b8273d92c78d53916a71b`; targeted typecheck is `2/2`, quality is `19/19`, externalized copy is 49 files/62 keyed references, and integration is `56/56`.
4. Schema, migrations, writer/repository/UI/search code, dependencies, and browser/API/Pact/device surfaces remain unchanged. Wave 7 updates the public type/runtime contract, tests, root DOX naming contract, and the existing externalized English copy property's literal typing; implementation is complete and status remains review.

## Validation and limitations

- Remediation wave 1 RED isolated one intended caller-copy failure; targeted domain/mobile typecheck rejected the absent `fallbackTemplate`, missing English catalog key, and explicit `undefined` under `exactOptionalPropertyTypes`. Its interim green receipt and the later wave-2 totals are superseded by the current wave-7 receipt below.
- The final contract requires a caller-owned token-bearing `fallbackTemplate`, accepts explicit `undefined` for every optional fact, and contains no visible English in production domain code. `U07` includes a non-English reordered sentinel; U11–U12 cover repeated and malformed templates; `I03` binds the English template to the mobile string catalog and forwards selected SQL NULLs.

- All six acceptance criteria and risks R37-1–R37-5 map to exactly sixteen named active tests at their actual seams: L1 U01–U12/I04 and L3 I01–I03. AC4 is witnessed by I01, I02, I03, and G01. U05 additionally executes a deterministic 216-case corpus.
- Earlier remediation receipts are superseded for readiness by the wave-7 exact-snapshot receipt below; targeted typecheck is 2/2 tasks, terminal lint/typecheck/build is 19/19 tasks, and integration is 56/56 checks (12 gates + 44 regression scripts), including the externalized-copy gate.
- Remediation wave 7 GREEN at committed source/test snapshot `a3661230366a10936b7b8273d92c78d53916a71b`: domain 25/25 and mobile 281/281. Candidate metadata names the latest commit available before record finalization; the final record-only commit necessarily follows it and changes no source or tests.
- Both wrapper runs discovered positive test counts and failed only Story 3.7 cases. No test is skipped, focused, conditional, time-based, randomized, networked, or dependent on execution order.
- Domain and mobile TypeScript checks pass after generation. Biome formatted the three changed test files without remaining diagnostics.
- No browser session or random temporary artifact was created. Production domain code and the literal typing of the existing mobile fallback-copy property changed; no schema, migration, dependency, fixture framework, or external service changed.
- The generic skill checklist's skipped API/E2E scaffold clauses are N/A and superseded by the explicit dispatch requirement for active failing Node acceptance tests. This evidence makes no UI, native accessibility, device, API, Pact, writer, catalog, search, or representative-ARM claim.
- DOX pass: root `AGENTS.md` is the nearest owner and was updated to record token-bearing fallback templates, repeated-token behavior, and defensive runtime rejection. The existing `entryNameFallback` copy remains externalized in `apps/mobile/src/strings/en.ts` and now retains its literal type for the public contract.

The pre-implementation RED evidence above remains historical proof of test sensitivity. The current bounded verdict is GREEN at the exact wave-7 source/test snapshot and receipts recorded above. Next disposition: final impact-targeted revalidation.
