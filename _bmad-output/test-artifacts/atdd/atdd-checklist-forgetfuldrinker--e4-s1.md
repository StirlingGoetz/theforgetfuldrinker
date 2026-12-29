---
runScope: story
runKey: story-forgetfuldrinker--e4-s1
storyId: '4.1'
storyKey: !!str forgetfuldrinker--e4-s1
ticketRef: 4.1 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e4-s1.md
workflowStatus: completed
workflowType: testarch-atdd
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-04a-subagent-api-failing', 'step-04b-subagent-e2e-failing', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: step-05-validate-and-complete
lastSaved: '2026-09-08'
generatedTestFiles:
  - 'apps/mobile/src/data/catalog-read.atdd.test.ts'
  - 'apps/mobile/app/(tabs)/catalog.render.test.tsx'
inputDocuments:
  - '_bmad-output/implementation-artifacts/4-1-activity-ordered-catalog-listing.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-4-1-activity-ordered-catalog-listing.md'
  - '_bmad/tea/config.yaml'
  - 'resources/knowledge/fixture-architecture.md'
  - 'resources/knowledge/data-factories.md'
  - 'resources/knowledge/component-tdd.md'
  - 'resources/knowledge/network-first.md'
  - 'resources/knowledge/test-quality.md'
  - 'resources/knowledge/test-healing-patterns.md'
  - 'resources/knowledge/mobile-test-strategy.md'
  - 'resources/knowledge/evidence-integrity.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-4-1-activity-ordered-catalog-listing.md
  storyId: '4.1'
  storyKey: 4-1-activity-ordered-catalog-listing
  storyFile: _bmad-output/implementation-artifacts/4-1-activity-ordered-catalog-listing.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-4-1-activity-ordered-catalog-listing.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/4-1-activity-ordered-catalog-listing.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-activity-ordered-catalog-listing-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-4-1-activity-ordered-catalog-listing.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-4-1-activity-ordered-catalog-listing.md
  status: resolved
- original: _bmad/tea/config.yaml
  current: _bmad/custom/config.toml
  status: resolved
- original: resources/knowledge/fixture-architecture.md
  current: .agents/skills/bmod-tea/knowledge/fixture-architecture.md
  status: resolved
- original: resources/knowledge/data-factories.md
  current: .agents/skills/bmod-tea/knowledge/data-factories.md
  status: resolved
- original: resources/knowledge/component-tdd.md
  current: .agents/skills/bmod-tea/knowledge/component-tdd.md
  status: resolved
- original: resources/knowledge/network-first.md
  current: .agents/skills/bmod-tea/knowledge/network-first.md
  status: resolved
- original: resources/knowledge/test-quality.md
  current: .agents/skills/bmod-tea/knowledge/test-quality.md
  status: resolved
- original: resources/knowledge/test-healing-patterns.md
  current: .agents/skills/bmod-tea/knowledge/test-healing-patterns.md
  status: resolved
- original: resources/knowledge/mobile-test-strategy.md
  current: .agents/skills/bmod-tea/knowledge/mobile-test-strategy.md
  status: resolved
- original: resources/knowledge/evidence-integrity.md
  current: .agents/skills/bmod-tea/knowledge/evidence-integrity.md
  status: resolved
---

# ATDD Checklist — Story 4.1: Activity-Ordered Catalog Listing

**Date:** 2026-09-08

**Author:** Stirling / BMad TEA

**Primary levels:** Node unit, real SQLite integration, Jest/RNTL component, instrumented-device handoff

## Story and acceptance coverage

The populated Catalog must perform one activity-ordered batched local read, project honest display rows, expose one accessible ID-only detail doorway, refresh safely on focus, compose with the existing chrome/scroll registry, and virtualize a measured corpus of at least 500 rows.

| Acceptance criterion | RED scaffolds |
|---|---|
| AC1 exact activity order | 4.1-U01, 4.1-I01, 4.1-I02 |
| AC2 honest row projection | 4.1-U02, 4.1-U03, 4.1-C01 |
| AC3 one accessible doorway | 4.1-C02 |
| AC4 focus/chrome composition | 4.1-C03, 4.1-C04, 4.1-C05, 4.1-C06 |
| AC5 virtualized 500+ performance | 4.1-P01, 4.1-B01, 4.1-G01 |

Coverage: 5/5 acceptance criteria; 14/14 planned named cases scaffolded and executed.

## Active RED scaffolds

The project’s freeze-receipt rule requires an executed behavioral RED. These scaffolds are deliberately active, not skipped: the user’s explicit execution requirement overrides the skill template’s default `test.skip()` handoff. Each failure is an acceptance assertion against the current Story 2.4 placeholder, not a parser, compiler, fixture, or runner failure.

### Node / SQLite / static — `apps/mobile/src/data/catalog-read.atdd.test.ts`

- `4.1-U01`: one exact read-only, zero-parameter, three-key ordered SQL statement.
- `4.1-U02`: stable projection order and name/type precedence, including `other` and retired values.
- `4.1-U03`: sparse metadata, locked Verdict/icon words, UTC dates, malformed rejection, no activity display.
- `4.1-I01`: real migrated SQLite ordering across distinct activity, logged-time tie, and ID tie arms.
- `4.1-I02`: one batched call for 512 rows and no per-row database/file reads.
- `4.1-P01`: deterministic 512-row adapter plus the public strict full-series frame judge.
- `4.1-G01`: FlatList, copy/chrome/token, and local-only static boundaries.

### Jest/RNTL / device handoff — `apps/mobile/app/(tabs)/catalog.render.test.tsx`

- `4.1-C01`: one FlatList, authoritative order, stable keys, wrapping rows, and no fixed-layout shortcut.
- `4.1-C02`: one whole-row button/exposure with word Verdict, target floor, and ID-only navigation.
- `4.1-C03`: one read per focus and cleanup after blur/unmount.
- `4.1-C04`: same-runtime A-unmount/B-mount race, fresh refocus read, and current callback ownership.
- `4.1-C05`: externalized `Your Record`, sole group chrome, and `scrollToOffset({ offset: 0 })`.
- `4.1-C06`: safe zero/rejected read outcomes without future-state copy or unhandled work.
- `4.1-B01`: 512-row actual-screen instrumentation receipt with explicit PASS/FAIL/PRECONDITION-MISSING state.

The retained no-route-owned-chrome regression arm passes and is not counted among the 14 planned cases.

## Test infrastructure and implementation contract

- Factories: the existing public deterministic `generateCatalogFixture`/`censusCatalogFixture` are reused; no duplicate or random factory was added.
- Fixtures: local recording query doubles, a migrated in-memory SQLite database, controlled deferred reads, and the existing Expo Router focus mock. SQLite cleanup is in `finally`.
- External mocks/services: N/A. Catalog is local-only; Playwright/Pact/network fixtures are not relevant.
- Stable selectors: rows use accessibility role/name for the doorway. `catalog-performance-receipt` is the instrumented receipt seam; stable entry IDs are FlatList keys.
- Production seam pinned by the scaffold: `readCatalogRows`, `projectCatalogRows`, and `adaptCatalogFixture` in `apps/mobile/src/data/catalog-read.ts`; the route consumes the seam through the existing long-lived runtime query.
- No production implementation, migration, dependency, network, telemetry, search/filter, or final 4.4 state copy is included.

## RED execution receipt

Frozen pre-scaffold HEAD: `af96a69fd7ab8a5903b2b81ef73ba877f07fa71e`

| Wrapper | Result | Positive discovery | Named REDs |
|---|---|---|---|
| `scripts/dev/test-unit.sh --filter=mobile` | expected exit 1 | 324 tests, 26 suites; 317 pass, 7 fail | U01, U02, U03, I01, I02, P01, G01 |
| `scripts/dev/test-unit.sh --render --filter=mobile` | expected exit 1 | 303 tests, 31 suites; 296 pass, 7 fail | C01, C02, C03, C04, C05, C06, B01 |

Observed RED reasons:

- U01/U02/U03/I01/I02/P01: the Catalog read/projection/volume seam is absent, reported through explicit acceptance assertions after safe optional-module probing.
- G01: the live route remains the Story 2.4 `ScrollView` placeholder and contains no `FlatList`.
- C01/C02: populated virtualized rows and their single accessible doorway do not exist.
- C03/C04: focus does not invoke the batched read, including the same-runtime remount arm.
- C05: Catalog-specific heading and FlatList offset-scroll composition do not exist.
- C06: the placeholder remains instead of the bounded safe interim outcome.
- B01: the actual virtualized screen exposes no machine performance receipt.

Full wrapper logs are retained at `apps/mobile/.turbo/turbo-test.log` and `apps/mobile/.turbo/turbo-test$colon$render.log`; they are local run products, not committed evidence artifacts.

## Red → green → refactor handoff

1. Implement the narrow Catalog read/projection seam until U01–U03 are green.
2. Make I01/I02 green against the unchanged migration chain and single long-lived query seam.
3. Replace the placeholder with the page-local FlatList row and make C01/C02 green.
4. Implement focus/race/registry/chrome composition and make C03–C06 green.
5. Wire the existing fixture/frame helpers and produce truthful B01 machine evidence; PRECONDITION-MISSING is not PASS.
6. Run the two recorded wrappers after each bounded group; then run the story’s integration wrapper before completion.
7. Refactor only while all activated acceptance cases remain green; preserve native AT and representative-device evidence boundaries.

Estimated implementation/testing effort remains the test brief’s 18–31 hours. The next workflow is `bmad-dev-story`; post-implementation expansion belongs to `bmad-testarch-automate`.

## Validation and boundaries

- No `.only`, skip, optional assertion, hard wait, raw network, or tautological expectation is present.
- Positive discovered counts prove both scaffold files executed; 14/14 planned IDs are named in runner logs.
- Component output is not promoted as native spoken-output or frame evidence.
- B01 stays RED until an actual named-target receipt exists; absent prerequisites must resolve to PRECONDITION-MISSING, never PASS.
- CLI/browser sessions: N/A; none opened.
- DOX pass: root `AGENTS.md` remains unchanged because these tests and this receipt instantiate existing Story 4.1/testing contracts without changing durable ownership, structure, workflow, or operating rules.

**Generated by:** BMad TEA Agent — `bmad-testarch-atdd`
