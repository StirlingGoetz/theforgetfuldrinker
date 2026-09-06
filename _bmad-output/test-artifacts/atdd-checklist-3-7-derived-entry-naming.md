---
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-09-06'
storyId: '3.7'
storyKey: '3-7-derived-entry-naming'
storyFile: '_bmad-output/implementation-artifacts/3-7-derived-entry-naming.md'
atddChecklistPath: '_bmad-output/test-artifacts/atdd-checklist-3-7-derived-entry-naming.md'
candidateHead: 'aa32860edc84727595059dd4c147ddfc667b2359'
sourceTestHead: '71ee39d9372f855ca3f70cf8c4872d187b2ce092'
storySpecSha256: '24a7c6dd2db11d5f6a79e7edcac9838c9b3b3166a9a7714775771509ee707e31'
testDesignSha256: '38217bc0fedd1a021ec55d3868f7ad17c898e80fbcb7ac9f54f2648db88a4770'
acceptanceTestCount: 14
acceptanceInventory: [3.7-U01, 3.7-U02, 3.7-U03, 3.7-U04, 3.7-U05, 3.7-U06, 3.7-U07, 3.7-U08, 3.7-U09, 3.7-U10, 3.7-I01, 3.7-I02, 3.7-I03, 3.7-I04]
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
| 3.7-I01–I03 | P0 | L3 migrated SQLite | Focused tests separately prove no display-name column, sparse SQL NULL round-trip, and exact sparse-row fallback derivation through the public helper with the English caller-owned template. |
| 3.7-I04 | P0 | L1 database-free public/caller seam | A direct public-helper call proves reordered non-English caller interpolation without any database open, migration, query, or write. |

No scenario is duplicated at L2, browser, API, Pact, or device level. Before implementation, all feature scenarios were armed to fail on the absent `deriveEntryName` public contract while baseline schema/purity guards remained green.

## Generated acceptance tests

| File | IDs | Current seam and historical RED contract |
|---|---|---|
| `packages/domain/src/entry-name.test.ts` | U01–U07, U09–U10 | Nine active behavior tests import the public contract directly and execute a typed input builder, cross-products, immutable-input, visible-label/localization, literal-safe interpolation, and explicit-`undefined` assertions without cast bypasses. |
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
3. U01–U10 and I01–I04 are GREEN with positive domain `23/23` and mobile `281/281` receipts at source/test snapshot `71ee39d9372f855ca3f70cf8c4872d187b2ce092`; targeted typecheck is `2/2`, quality is `19/19`, and integration is `56/56`.
4. Schema, migrations, writer/repository/UI/search code, dependencies, and browser/API/Pact/device surfaces remain unchanged. The next action is impact-targeted record revalidation; implementation is not pending.

## Validation and limitations

- Remediation wave 1 RED isolated one intended caller-copy failure; targeted domain/mobile typecheck rejected the absent `fallbackTemplate`, missing English catalog key, and explicit `undefined` under `exactOptionalPropertyTypes`. Its interim green receipt is superseded by the exact wave-2 totals below.
- The final contract requires caller-owned `fallbackTemplate`, accepts explicit `undefined` for every optional fact, and contains no visible English in production domain code. `U07` includes a non-English reordered sentinel; `I03` binds the English template to the mobile string catalog.

- All six acceptance criteria and risks R37-1–R37-5 map to exactly fourteen named active tests at their actual seams: L1 U01–U10/I04 and L3 I01–I03. AC4 is witnessed by I01, I02, I03, and G01. U05 additionally executes a deterministic 216-case corpus.
- The earlier remediation receipt is superseded for readiness by the wave-2 exact-snapshot receipt below; targeted typecheck remained 2/2 tasks, terminal lint/typecheck/build remained 19/19 tasks, and integration remained 56/56 checks (12 gates + 44 regression scripts), including the externalized-copy gate.
- Remediation wave 2 GREEN at committed source/test snapshot `71ee39d9372f855ca3f70cf8c4872d187b2ce092`: domain 23/23 and mobile 281/281. Candidate record HEAD `aa32860edc84727595059dd4c147ddfc667b2359` adds evidence only and binds canonical story SHA-256 `24a7c6dd2db11d5f6a79e7edcac9838c9b3b3166a9a7714775771509ee707e31`; no source or test change follows that snapshot.
- Both wrapper runs discovered positive test counts and failed only Story 3.7 cases. No test is skipped, focused, conditional, time-based, randomized, networked, or dependent on execution order.
- Domain and mobile TypeScript checks pass after generation. Biome formatted the three changed test files without remaining diagnostics.
- No browser session or random temporary artifact was created. No production file, schema, migration, dependency, fixture framework, or external service was changed.
- The generic skill checklist's skipped API/E2E scaffold clauses are N/A and superseded by the explicit dispatch requirement for active failing Node acceptance tests. This evidence makes no UI, native accessibility, device, API, Pact, writer, catalog, search, or representative-ARM claim.
- DOX pass: root `AGENTS.md` is the nearest owner for all changed paths and remains unchanged because these tests and this story-scoped evidence instantiate existing test/workflow contracts without changing durable structure, ownership, behavior, or operating rules.

The pre-implementation RED evidence above remains historical proof of test sensitivity. The current bounded verdict is GREEN at the exact source/test snapshot and receipts recorded above; implementation and the post-implementation automation pass are complete. Next disposition: impact-targeted record revalidation.
