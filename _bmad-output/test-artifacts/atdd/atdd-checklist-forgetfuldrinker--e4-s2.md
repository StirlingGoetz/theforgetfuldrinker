---
runScope: story
runKey: story-forgetfuldrinker--e4-s2
storyId: '4.2'
storyKey: !!str forgetfuldrinker--e4-s2
ticketRef: 4.2 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e4-s2.md
workflowStatus: completed
workflowType: testarch-atdd
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: step-05-validate-and-complete
lastSaved: '2026-09-14'
generatedTestFiles:
  - 'apps/mobile/src/data/catalog-search.atdd.test.ts'
  - 'apps/mobile/src/data/catalog-read.atdd.test.ts'
  - 'apps/mobile/app/(tabs)/catalog.render.test.tsx'
inputDocuments:
  - '_bmad-output/implementation-artifacts/4-2-live-local-search.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-4-2-live-local-search.md'
  - '_bmad/tea/config.yaml'
  - 'apps/mobile/src/data/catalog-read.ts'
  - 'apps/mobile/app/(tabs)/catalog.tsx'
  - 'apps/mobile/src/strings/en.ts'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-4-2-live-local-search.md
  storyId: '4.2'
  storyKey: 4-2-live-local-search
  storyFile: _bmad-output/implementation-artifacts/4-2-live-local-search.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-4-2-live-local-search.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/4-2-live-local-search.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-live-local-search-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-4-2-live-local-search.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-4-2-live-local-search.md
  status: resolved
- original: _bmad/tea/config.yaml
  current: _bmad/custom/config.toml
  status: resolved
- original: apps/mobile/src/data/catalog-read.ts
  current: apps/mobile/src/data/catalog-read.ts
  status: resolved
- original: apps/mobile/app/(tabs)/catalog.tsx
  current: apps/mobile/app/(tabs)/catalog.tsx
  status: resolved
- original: apps/mobile/src/strings/en.ts
  current: apps/mobile/src/strings/en.ts
  status: resolved
---

# ATDD Checklist — Story 4.2: Live Local Search

**Date:** 2026-09-14

**Author:** Stirling / BMad TEA

**Primary levels:** Node unit, real SQLite integration, Jest/RNTL component, instrumented-device handoff

## Story and acceptance coverage

The Catalog must live-filter the already-read batch in memory across every user-visible recall fact, with NFD/case-fold normalization on both sides, literal `%`/`_`, a load-bearing 120-character cap, a pinned page-local search field with a conditional ✕, calm zero-match degradation, and every 4.1 contract (single batched read, authoritative order, callback stability, harness paths) preserved with an additively widened row boundary.

| Acceptance criterion | RED scaffolds |
|---|---|
| AC1 live in-memory scope across every recall fact | 4.2-U01, 4.2-I01, 4.2-C02, 4.2-C05 |
| AC2 case/diacritic-insensitive, literal wildcards | 4.2-U02 |
| AC3 120-character cap, load-bearing | 4.2-U03, 4.2-C01 |
| AC4 pinned search field presentation | 4.2-C01, 4.2-G01 |
| AC5 ✕ clear button | 4.2-C03 |
| AC6 calm no-results degradation | 4.2-U02b, 4.2-C02 |
| AC7 Catalog contracts preserved, widened boundary | 4.2-U04, 4.2-I01, 4.2-C04, 4.2-C05, 4.2-G01 |

Coverage: 7/7 acceptance criteria. All 11 planned scaffoldable cases (4.2-U01–U04, 4.2-C01–C05, 4.2-I01, 4.2-G01) are scaffolded and executed; 4.2-B01 is the pending L4 device obligation with no scaffold by design (see Boundaries).

## Active RED scaffolds

The project's freeze-receipt rule (E3-A5) requires an executed behavioral RED. These scaffolds are deliberately active, not skipped: the execution requirement and the Story 4.1 sibling convention override the skill template's default `test.skip()` handoff. Each failure is an acceptance assertion against the current 4.1-era behavior (no matcher, unwidened boundary, no search field), not a parser, compiler, fixture, or runner failure.

### Node matcher — `apps/mobile/src/data/catalog-search.atdd.test.ts` (new)

- `4.2-U01`: every scoped fact matches independently (name_override; distillery/expression findability under an override; `other` → `Other` label; `single malt` label vs non-matching raw `single_malt` id; verbatim retired type; Origin label; flavor labels vs non-matching raw/unknown tag ids; notes), Verdict words/`activity_at`/ids never match, one-appearance dedup, authoritative input order preserved, empty query returns the full sequence unchanged.
- `4.2-U02`: NFD + mark-strip + case-fold proven precomposed-vs-decomposed in both directions (`â`/`a\u0302`, `é`/`e\u0301`, `SKYE`/`skye`); literal `%`/`_` match only literal characters and `%_%` has no wildcard semantics.
- `4.2-U02b` (added wave 2, 2026-09-14, step-10 — the U02 freeze loop promoted to its own pinned case; suite is now 12 executed 4.2 cases): degenerate/control/regex-significant/emoji/whitespace/quote/SQL-comment/oversized input gets an explicit per-input expected outcome (no match over the fixture set), never a throw — a matcher returning invented rows for `.*` or `[a-z]+` fails.
- `4.2-U03`: pinned `CATALOG_QUERY_MAX_LENGTH === 120`; `truncateCatalogQuery` at 119/120/121/1000 boundaries; the 121st character is unobservable through the matcher path and no code path can observe a longer query.
- `4.2-G01`: the matcher source stays free of React Native, Expo, store, taxonomy-validation, strings, and network boundaries and owns no user-facing copy.

### Node boundary/SQLite — `apps/mobile/src/data/catalog-read.atdd.test.ts` (extended, new 4.2 describe; 4.1 describe untouched)

- `4.2-U04`: the batched SELECT widens additively with `notes` and `flavor_tags` (exact-column regex), stays one zero-parameter read-only statement with zero search predicates (no `LIKE`/`WHERE`), returns `notes` as a nullable string and `flavor_tags` parsed from JSON text into a string array, rejects malformed rows (`not-json`, `{}`, non-strings, JSON null, null element, non-string notes) exactly as 4.1's boundary, keeps display projection untouched (exact 4.1 shape, no notes/flavor_tags leakage), and gives `adaptCatalogFixture` rows the widened defaults.
- `4.2-I01`: real migrated SQLite round-trips `notes` (null and populated) and `flavor_tags` JSON arrays through exactly one batched query per read with zero per-row access, in unchanged authoritative order.

### Jest/RNTL — `apps/mobile/app/(tabs)/catalog.render.test.tsx` (extended, new 4.2 describe; 4.1 describe untouched)

- `4.2-C01`: byte-exact externalized placeholder cell `catalogSearchPlaceholder` = "Search name, origin, flavor…", field accessible name `catalogSearchFieldLabel` = "Search your record" (SR-matrix pin, distinct from the placeholder), ✕ label `catalogSearchClearLabel` = "Clear search"; page-local `TextInput` with `maxLength` 120, no autofocus/submit/multiline, 44pt/48dp floor, decorative non-focusable 🔍, one FlatList, no 4.3 verdict chips.
- `4.2-C02`: typing live-filters on the keystroke with a zero store re-read census, no spinner; malformed/emoji zero-match input renders zero rows calmly with no invented "No matches" copy or `[Clear search & filters]` CTA.
- `4.2-C03`: the ✕ exists only with text as a real "Clear search" button; tap empties the field, restores the full catalog, and dismisses the keyboard asserted at the `Keyboard` seam.
- `4.2-C04`: a refocus re-read lands fresh rows with the active query re-applied; a stale post-blur result cannot update state.
- `4.2-C05`: with an active query, `renderCatalogRow`/`catalogRowKey`/momentum identities stay referentially stable across query-only data changes with no repeated projection; the `catalogPerformance*` rerender wiring, ID-only doorway, and group-owned `Your Record` chrome hold.

## Test infrastructure and implementation contract

- Production seam pinned by the scaffolds (none of it exists yet — no production code was written in this pass):
  - New pure module `apps/mobile/src/data/catalog-search.ts` exporting `filterCatalogRows(rows, query, options)`, `truncateCatalogQuery(input)`, and `CATALOG_QUERY_MAX_LENGTH = 120`; `options` carries the injected display mappings (`typeLabels`, `originLabelFor`, `flavorLabelFor`) per Task 3's "raw row plus injected display mappings" — the matcher itself stays `(rows, query)`-shaped with no verdict state for 4.3 to compose.
  - `catalog-read.ts` widens `CATALOG_SELECT`/`CatalogRawRow`/`parseCatalogRow` additively with `notes` (nullable string) and `flavor_tags` (JSON text parsed defensively); `adaptCatalogFixture` gains the widened defaults (`null` / `[]`).
  - `en.ts` gains three additive cells: `catalogSearchPlaceholder`, `catalogSearchFieldLabel`, `catalogSearchClearLabel` (byte-exact values pinned by C01).
- Factories: hand-authored `searchRow`/`searchOptions` tables are the independent oracles (AD-13 contract + 2.1 spec strings); no production helper is trusted as the oracle. No duplicate fixture factory was added.
- The render describe reuses the file's module mocks and adds a widened-shape fixture (`notes`/`flavor_tags` present) so the green implementation receives correctly shaped raw rows.
- External mocks/services: N/A. Catalog is local-only; Playwright/Pact/network fixtures are not relevant.

## RED execution receipt

Frozen pre-scaffold HEAD: `ee169113032c2a28ad47bee5a18323b7cc1b914b` (branch `agent/4-2-live-local-search-20260914`; the story-pinned pre-scaffold baseline `6c61642409842bac1ce356e49cf72c1654897a41` predates the test brief commit).

| Wrapper | Result | Positive discovery | Named REDs |
|---|---|---|---|
| `scripts/dev/test-unit.sh --filter=mobile` | expected exit 1 | 333 tests, 28 suites; 327 pass, 6 fail | U01, U02, U03, G01, U04, I01 |
| `scripts/dev/test-unit.sh --render --filter=mobile` | expected exit 1 | 310 tests, 31 suites; 305 pass, 5 fail | C01, C02, C03, C04, C05 |

Observed RED reasons (all behavioral, none import/compile/zero-work):

- U01/U02/U03: `catalog-search.ts` is absent, reported through the explicit acceptance assertion after the safe optional-module probe (`actual: null`).
- G01: the matcher source file does not exist yet.
- U04: the live `CATALOG_SELECT` still selects exactly the 4.1 columns (actual string captured against the widened-column regex); I01: read rows return `[undefined, undefined]` for `[notes, flavor_tags]` against the round-trip table.
- C01: the three externalized string cells are absent (`Received: undefined`).
- C02–C05: the Catalog route exposes no search field (`Unable to find an element with placeholder: Search name, origin, flavor…`).

A `VERBOSE=1` escalation on the render wrapper was used once only to widen the capped digest; the authoritative per-test failures are retained in the full stream at `apps/mobile/.turbo/turbo-test.log` and `apps/mobile/.turbo/turbo-test$colon$render.log` (local run products, not committed evidence artifacts).

Freeze-receipt status (E3-A5): all 11 scaffolded cases were executed at least once through the wrappers above — this checklist is a valid freeze receipt. Nothing is committed-but-never-executed.

## Red → green → refactor handoff

1. Widen the `catalog-read.ts` boundary (Task 2) until U04 is green; I01 follows against the unchanged migration chain.
2. Implement the pure matcher (Task 3) until U01–U03 are green; keep it copy-free and store-free so G01 stays green.
3. Compose the pinned field, ✕, and query state into `catalog.tsx` (Task 4) until C01–C03 are green.
4. Ride the focus re-read and callback-stability invariants until C04/C05 are green without touching the harness path.
5. Re-run both recorded wrappers after each bounded group; then run `scripts/dev/test-integration.sh` before completion.
6. Refactor only while all activated acceptance cases remain green; native AT, representative-ARM, and `RQ-4.1` performance evidence stay pending/no-claim.

## Validation and boundaries

- No `.only`, skip, optional assertion, hard wait, raw network, or tautological expectation is present; positive discovered counts prove all three scaffold files executed and all 11 planned IDs are named in runner logs.
- Component output is not promoted as native spoken-output, frame-timing, or representative-device evidence.
- 4.2-B01 has no scaffold: it is the pending L4 device obligation (`PRECONDITION-MISSING` typed receipts; never PASS without named prerequisites) and owns no wrapper-runnable behavior.
- 4.3/4.4 fences hold: no chip state, no AND-combination, no frozen no-results copy, no `[Clear search & filters]` CTA, no query persistence — the scaffolds assert their absence.
- DOX pass: root `AGENTS.md` remains unchanged — these scaffolds instantiate the existing Catalog/testing contracts; the Catalog listing contract's search-seam amendment is implementation Task 5's obligation, not this artifact's.

**Generated by:** BMad TEA Agent — `bmad-testarch-atdd`
