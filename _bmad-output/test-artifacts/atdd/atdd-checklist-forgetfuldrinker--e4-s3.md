---
runScope: story
runKey: story-forgetfuldrinker--e4-s3
storyId: '4.3'
storyKey: !!str forgetfuldrinker--e4-s3
ticketRef: 4.3 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e4-s3.md
workflowStatus: completed
workflowType: testarch-atdd
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: step-05-validate-and-complete
lastSaved: '2026-09-14'
generatedTestFiles:
  - 'apps/mobile/src/data/catalog-read.atdd.test.ts'
  - 'apps/mobile/app/(tabs)/catalog.render.test.tsx'
inputDocuments:
  - '_bmad-output/implementation-artifacts/4-3-verdict-filter.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-4-3-verdict-filter.md'
  - '_bmad-output/test-artifacts/atdd-checklist-4-2-live-local-search.md'
  - '_bmad/tea/config.yaml'
  - 'apps/mobile/src/data/catalog-read.ts'
  - 'apps/mobile/src/data/catalog-search.ts'
  - 'apps/mobile/app/(tabs)/catalog.tsx'
  - 'apps/mobile/src/strings/en.ts'
  - 'packages/ui-native/src/components/verdict-selector.tsx'
  - 'packages/domain/src/verdict.ts'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-4-3-verdict-filter.md
  storyId: '4.3'
  storyKey: 4-3-verdict-filter
  storyFile: _bmad-output/implementation-artifacts/4-3-verdict-filter.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-4-3-verdict-filter.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/4-3-verdict-filter.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-verdict-filter-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-4-3-verdict-filter.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-4-3-verdict-filter.md
  status: resolved
- original: _bmad-output/test-artifacts/atdd-checklist-4-2-live-local-search.md
  current: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e4-s2.md
  status: resolved
- original: _bmad/tea/config.yaml
  current: _bmad/custom/config.toml
  status: resolved
- original: apps/mobile/src/data/catalog-read.ts
  current: apps/mobile/src/data/catalog-read.ts
  status: resolved
- original: apps/mobile/src/data/catalog-search.ts
  current: apps/mobile/src/data/catalog-search.ts
  status: resolved
- original: apps/mobile/app/(tabs)/catalog.tsx
  current: apps/mobile/app/(tabs)/catalog.tsx
  status: resolved
- original: apps/mobile/src/strings/en.ts
  current: apps/mobile/src/strings/en.ts
  status: resolved
- original: packages/ui-native/src/components/verdict-selector.tsx
  current: packages/ui-native/src/components/verdict-selector.tsx
  status: resolved
- original: packages/domain/src/verdict.ts
  current: packages/domain/src/verdict.ts
  status: resolved
---

# ATDD Checklist — Story 4.3: Verdict Filter

**Date:** 2026-09-14

**Author:** Stirling / BMad TEA

**Primary levels:** Jest/RNTL component (folded L1), real SQLite integration, static/copy pins, instrumented-device handoff

## Story and acceptance coverage

The Catalog must gain the pinned single-select verdict chip row ("All" default + exactly four locked verdict chips), with instant apply, re-tap-active-returns-to-"All", icon-only chips with byte-exact externalized SR names, `accessibilityState.selected` as the only selection exposure, and AND-combination with Story 4.2's active search over the already-read batch — preserving every 4.1/4.2 contract (single parameterless batched read with zero SQL verdict predicates, authoritative order, array identity on the unfiltered path, callback stability, harness/doorway/chrome paths) without touching `packages/ui-native`, the read seam, or the performance-harness behavior.

| Acceptance criterion | RED scaffolds |
|---|---|
| AC1 pinned single-select chip row, "All" default, NFR-8 icons/order | 4.3-U01, 4.3-C01, 4.3-G01 |
| AC2 instant apply and re-tap reset | 4.3-U01, 4.3-C02 |
| AC3 AND-combination with search, order preserved | 4.3-U02, 4.3-C04, 4.3-I01 |
| AC4 icon-only chips, byte-exact SR names, selected exposure, no extra announcement | 4.3-C01, 4.3-C03, 4.3-G01 |
| AC5 Disliked/Loved parity + calm zero-match | 4.3-U03, 4.3-C04 |
| AC6 Catalog contracts preserved | 4.3-U04, 4.3-C05, 4.3-I01, 4.3-G01 |

Coverage: 6/6 acceptance criteria. All 11 scaffoldable planned cases (4.3-U01–U04, 4.3-C01–C05, 4.3-I01, 4.3-G01) are scaffolded and executed; 4.3-B01 is the pending L4 device obligation with no scaffold by design (see Boundaries).

## L1 seam decision (brief-required handoff)

**L1 folds into L2.** The test brief's seam rule requires the composed projection to be exercised against production logic, not a test-local copy, and gives the ATDD step the host decision. The story fence holds the AND-composition inside the page (`visibleRows` memo — Task 3; "no new files are required beyond test suites"; `catalog-search.ts` stays verdict-free by its 4.2 contract), so no Node-importable production host exists. Per the brief's explicit alternative, the single-select state machine (U01), the composed verdict×search projection (U02), and parity/zero-match (U03) are exercised at L2 against the real `Catalog` route with the mocked batched seam, with explicit per-input negative-control matrices (hand-authored expected ID tables per filter × query cell, symmetric Disliked/Loved outcomes, read-call census) so a stub cannot pass vacuously. The Node lane therefore pins only the read-seam guards (U04, I01) and the copy/API-surface oracle (G01).

## E3-A6 SR matrix acknowledgment

The complete Story 4.3 screen-reader/exposure matrix was frozen before the first RED in the test brief (§ Screen-reader exposure and announcement matrix, `_bmad-output/test-artifacts/test-design/test-design-story-4-3-verdict-filter.md`, head c984a47): "All" chip name/selected state, the four "Filter: {Verdict}" names/selected states, icon-only visual presentation, the single-select/re-tap-reset state machine, row-semantics preservation under filter, calm zero-match with no invented utterance, and the 4.4-scoped rows (frozen no-results copy, recovery CTA) marked out-of-story pending. These scaffolds assert that matrix at the RNTL census level only; native TalkBack/VoiceOver selected-state traversal stays pending/no-claim.

## Active RED scaffolds

The project's freeze-receipt rule (E3-A5) requires an executed behavioral RED. These scaffolds are deliberately active, not skipped, following the 4.1/4.2 sibling convention over the skill template's default `test.skip()` handoff. Each failure is an acceptance assertion against the current 4.2-era behavior (no chip row, no filter state, no AND-combination, no chip copy), not a parser, compiler, fixture, or runner failure.

### Jest/RNTL — `apps/mobile/app/(tabs)/catalog.render.test.tsx` (extended, new 4.3 describe; 4.1/4.2 describes untouched)

- `4.3-U01`: the caller-owned single-select state machine — All selected by default on fresh mount with the full batch rendered; a chip tap stores exactly that verdict; switching replaces (never unions: Liked→Fine shows only Fine rows); re-tapping the active verdict returns to All; tapping All clears any active verdict; exactly one of the five controls carries `selected` at every step.
- `4.3-U02`: the composed verdict×search projection — full filter × query matrix (both inactive / filter-only / query-only / active filter + active query / empty query + active filter via ✕), always an order-preserving prefix of the authoritative sequence; with no filter and no query the FlatList `data` IS the projected rows array (`Object.is` identity — harness byte-compat, the 4.2 fast path); zero store re-reads across the whole walk; the render seam carries only the 6-key display shape and no raw ISO `activity_at` timestamp ever renders.
- `4.3-U03`: symmetric Disliked/Loved parity with explicit per-input outcomes — identical path, predicate shape, and 4.1 row anatomy for both verdicts, plus mirrored AND outcomes for the same query; AND zero-match and filter-only zero-match (corpus without Disliked, fresh mount) resolve to a calm empty sequence with no invented copy and no spinner.
- `4.3-C01`: composition census — byte-exact externalized cells (six additive `catalogFilter*` keys, one per control); the pinned `catalog-verdict-filter` unit beside the search field with exactly one FlatList; locked NFR-8 order (All, Disliked · Fine · Liked · Loved); the shared `VerdictSelector` consumed in `mode="filter"` with `value=null` and four caller-owned options whose visible word is `""` (icon-only) and whose icons/accessible names byte-match the hand-authored NFR-8 oracle; the page-local All chip with visible "All", selected on mount, platform tap floor, no autofocus; chips never dismiss the keyboard.
- `4.3-C02`: instant apply with zero store re-reads (census stays 1 through every chip tap), no submit, no spinner; re-tap-active restores the full list; All clears any active verdict — all in memory.
- `4.3-C03`: selection exposed only through control state — byte-exact accessible names via `getByRole`, exactly-one-selected across select/re-tap/All-clear transitions, and an `AccessibilityInfo.announceForAccessibility` spy (with a vacuity-guard probe proving the spy captures) asserting no utterance fires for select, re-tap reset, All-clear, or zero-match. No color assertions are used anywhere.
- `4.3-C04`: the rendered list is the exact AND-intersection (Loved×"ardbeg" → only the matching Loved row; non-matching and other-verdict rows absent); rows under an active filter keep exact 4.1 semantics (whole-row button label, meta line, icon verdict); AND zero-match renders zero rows calmly with no 4.4 copy/CTA; ✕ restores the Loved-only prefix.
- `4.3-C05`: with an active filter, filter-only updates change `data` but keep `renderCatalogRow`/`catalogRowKey`/momentum identities referentially stable with no repeated projection; param-only instrumentation rerender keeps every FlatList prop stable; the whole row stays the single ID-only doorway; sole `(tabs)` chrome; the 512-row readiness path stays pinned by the untouched 4.1 suites.

### Node read-seam guards — `apps/mobile/src/data/catalog-read.atdd.test.ts` (extended, new 4.3 describe; 4.1/4.2 describes untouched)

- `4.3-U04` (protective, green at scaffold): the read seam is untouched — the `CATALOG_SELECT` capture stays byte-identical to the 4.1/4.2 anchored regex (one zero-parameter read-only statement, unchanged row boundary including `verdict`), with zero verdict predicates (no `WHERE`/`LIKE`/`MATCH`/write); unknown verdict values reject at the read boundary (degenerate inputs never crash); `filterCatalogRows` keeps its verdict-free contract (arity 3; rows differing only in verdict match identically; verdict words stay unsearchable); `VERDICTS` is the locked four-value vocabulary in locked order.
- `4.3-I01` (protective, green at scaffold): real migrated SQLite stores exactly the locked verdict enum — the `entries_verdict_check` constraint rejects non-vocabulary values; the production read delivers stored enum values byte-exactly in authoritative order through exactly one batched query with zero per-row access; per-verdict delivered subsets equal the hand-authored expected table (in locked `VERDICTS` order, pairwise disjoint).
- `4.3-G01` (active RED): the six additive chip cells do not exist yet — `catalogFilterAllLabel`/`catalogFilterAllAccessibilityLabel`/`catalogFilter{Disliked,Fine,Liked,Loved}Label` resolve to `undefined` against the frozen byte oracle; protective arm pins the matcher module's export surface (no verdict-typed export, no composition entry point).

## Test infrastructure and implementation contract

- Production seams pinned by the scaffolds (none exist yet — no production code was written in this pass):
  - `apps/mobile/app/(tabs)/catalog.tsx` gains page-local `Verdict | null` filter state (default `null` = All), the pinned chip row rendered as the `catalog-verdict-filter` unit (page-local All `Pressable` + shared `VerdictSelector mode="filter"`), the caller-side toggle (`setFilter(current => current === tapped ? null : tapped)`), and the AND-intersection inside `visibleRows` — preserving the no-filter/no-query `rows` array identity, callback identities, harness path, ID-only doorway, and `(tabs)` chrome. No announcements are wired for chip taps.
  - `apps/mobile/src/strings/en.ts` gains six additive cells, one key per control, with the byte values pinned by C01/G01: `catalogFilterAllLabel`="All", `catalogFilterAllAccessibilityLabel`="Filter: All", `catalogFilterDislikedLabel`="Filter: Disliked", `catalogFilterFineLabel`="Filter: Fine", `catalogFilterLikedLabel`="Filter: Liked", `catalogFilterLovedLabel`="Filter: Loved". The All accessible-name byte is the one deliberately under-specified surface (the story freezes only the four verdict names); "Filter: All" is the format-consistent oracle frozen here — a diverging implementation byte must re-pin with an explicit reason, never silently.
  - `packages/ui-native` is consumed unmodified (`VerdictSelector` option contract: caller-owned `word`/`icon`/`accessibilityLabel`; `value=null` ⇒ nothing selected among component options — 3.9-C05 intact). Any diff to `packages/ui-native` invalidates this brief and these receipts.
- Re-pin obligation for the implementer: 4.2-C01 asserts `queryByTestId("catalog-verdict-filter")` is null (the 4.2-era absence pin). Composition inverts it — re-pin that assertion with an explicit 4.3 reason; never weaken it silently.
- Factories/oracles: hand-authored ordered multi-verdict fixture (`v-loved-a → v-disliked-a → v-liked-a → v-fine-a → v-loved-b`; "ardbeg" matches exactly the first two) and the hand-authored NFR-8 icon/vocabulary table (👎 😐 👍 ⭐ for Disliked · Fine · Liked · Loved) are the independent oracles; no production helper is trusted as the oracle. The render describe reuses the file's module mocks and `projectFixtureRows` helper.
- External mocks/services: N/A. Catalog is local-only; Playwright/Pact/network fixtures are not relevant.

## RED execution receipt

Frozen pre-scaffold HEAD: `c984a4712a04742398f73e83899e9fc26a39dad1` (branch `agent/4-3-verdict-filter-20260914`; identical to the test brief's registered head). Production source files were not modified in this pass.

| Wrapper | Result | Positive discovery | Named REDs |
|---|---|---|---|
| `scripts/dev/test-unit.sh --filter=mobile` | expected exit 1 | 337 tests, 29 suites; 336 pass, 1 fail | G01 |
| `scripts/dev/test-unit.sh --render --filter=mobile` | expected exit 1 | 319 tests, 31 suites; 311 pass, 8 fail | U01, U02, U03, C01, C02, C03, C04, C05 |

Observed RED reasons (all behavioral, none import/compile/zero-work):

- G01: the six externalized chip cells are absent (`actual: undefined, expected: 'All'`).
- U01/C03: `Unable to find an element with role: button, name: Filter: All`; U02/C04/C05: `name: Filter: Loved`; U03/C02: `name: Filter: Disliked` — no chip row exists in the Catalog route yet.
- C01: the byte-oracle string-cell asserts fire first (`Expected: "All" / Received: undefined`), then the same missing-chip lookup.

Execution notes (recorded honestly):

- First Node run also failed `4.3-I01` — a scaffold oracle defect, not missing behavior: the per-verdict expected table was written in seed order while asserted in locked `VERDICTS` order, and every behavior assertion in the test had already passed. The expected table was corrected in the same pass; the recorded wrapper run above is post-fix. I01 therefore lands green-at-scaffold as protective read-seam evidence (the brief excludes it from the must-FAIL list and bounds L3 to "host persistence behavior only" — the SELECT must gain nothing per AC6), the same protective class as U04.
- First render run additionally showed two one-off 5-second timeouts (`4.1-C01`, `S2-home-chrome`) under this sandbox's CPU quota. Flake-vs-cause was proven before proceeding: the render lane at the frozen HEAD (scaffolds stashed) is fully green (311/311), and the immediate re-run with the scaffolds present shows exactly the 8 named REDs with no timeouts. The authoritative per-test failures are retained in the full wrapper streams at `apps/mobile/.turbo/turbo-test.log` and `apps/mobile/.turbo/turbo-test$colon$render.log` (local run products, not committed evidence artifacts).

Freeze-receipt status (E3-A5): all 11 scaffolded cases were executed at least once through the wrappers above — this checklist is a valid freeze receipt. Nothing is committed-but-never-executed.

## Red → green → refactor handoff

1. Add the six byte-exact cells to `en.ts` (Task 2) — G01's cell arms turn green.
2. Compose the pinned chip row, filter state, caller-owned toggle, and `VerdictSelector mode="filter"` consumption into `catalog.tsx` (Task 2), re-pinning 4.2-C01's absence assertion with an explicit 4.3 reason — U01/C01/C02/C03 turn green.
3. Extend the `visibleRows` memo with the AND-intersection, preserving order-prefix and the unfiltered `rows` identity (Task 3) — U02/U03/C04/C05 turn green.
4. Re-run both recorded wrappers after each bounded group; then run `scripts/dev/test-integration.sh` before completion.
5. Refactor only while all activated acceptance cases remain green; `4.3-E2E-001`, native assistive-technology, representative-ARM, and `RQ-4.1` performance evidence stay pending/no-claim.

## Validation and boundaries

- No `.only`, skip, optional assertion, hard wait, raw network, or tautological expectation is present; positive discovered counts prove both scaffold files executed and all 11 planned IDs are named in runner logs. The C03 announcement spy carries a vacuity-guard probe; U03/C04 zero-match arms assert explicit empty outcomes so a stub cannot pass vacuously.
- Component output is not promoted as native spoken-output, selected-state traversal, frame-timing, or representative-device evidence; chip "pinned while scrolling" is structurally placed (outside the single FlatList) and otherwise stays a pending native obligation.
- 4.3-B01 has no scaffold: it is the pending L4 device obligation (`4.3-E2E-001` native search×verdict intersection; `PRECONDITION-MISSING`-typed receipts; never PASS without named prerequisites).
- Pending/no-claim rows (none waivable): `4.3-E2E-001` native intersection (B01), native assistive-technology selected-state traversal, representative-ARM cold-start qualification, `RQ-4.1` 500+ row 60 fps qualification (`catalog-performance-story-4-1.json` immutable retained history).
- 4.4 fences hold: no frozen no-results copy, no `[Clear search & filters]` CTA — the scaffolds assert their absence; no scaffold asserts filter/query persistence absence — that fence rests on the test-design brief's line-51 determination (boot-scoped persistence arm NOT required; no storage write/serializer introduced) plus U01's fresh-mount default (`null` = "All" on every fresh mount); no read-seam change, no SQL verdict predicate, no `packages/ui-native` diff, no `filterCatalogRows` signature change (all pinned by U04/I01/G01).
- DOX pass: root `AGENTS.md` remains unchanged — these scaffolds instantiate the existing Catalog listing/search/testing contracts; the Catalog listing contract's verdict-filter composition amendment is the story implementation's DOX obligation (its Task 4), not this artifact's. No child AGENTS.md exists under `_bmad-output/`, `apps/mobile/`, or `packages/ui-native/`.

**Generated by:** BMad TEA Agent — `bmad-testarch-atdd`
