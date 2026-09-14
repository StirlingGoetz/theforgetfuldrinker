---
runScope: story-delta
runKey: story-4-2-live-local-search
workflowStatus: completed
status: planned-not-executed
sourceHead: fcdbd317c52671a40e3ece5e7a44a3731d837fc7
storySpec: _bmad-output/implementation-artifacts/4-2-live-local-search.md
storySpecSha256: 28b3a5051c9981c2710330c69fc39d14d7b6d4a4d1bacdcb665f6437436c960f
epicStrategy: _bmad-output/test-artifacts/test-design-epic-4.md
epicStrategySha256: 23fd4181eebaa8d832ba84839c714d03b80d0b0b4ff3d17cd9c0096ecf1fe6b4
specialistTags: [migration-data, accessibility, infrastructure]
acceptanceTestCount: 12
acceptanceInventory: [4.2-U01, 4.2-U02, 4.2-U03, 4.2-U04, 4.2-C01, 4.2-C02, 4.2-C03, 4.2-C04, 4.2-C05, 4.2-I01, 4.2-G01, 4.2-B01]
---
# Story 4.2 Test Brief — Live Local Search

Inputs are the Story 4.2 specification (`Status: ready-for-dev`, `baseline_commit` 6c616424) and the Epic 4 strategy bound by the hashes above. The epic strategy hash is byte-identical to the one recorded by the Story 4.1 brief, so no strategy re-pin occurred. This delta elaborates the shared `4.2-UNIT-001`, `4.2-COMP-001`, `4.2-E2E-001`, and `E4-REG-001` families without weakening them. Every case is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict.

Story 4.2 owns only the live search surface: the pinned field, the pure in-memory matcher over Story 4.1's already-read batch, the 120-char cap, the ✕ clear control, and calm zero-match degradation (spec §Dependencies and Scope). It builds on 4.1's shipped seam — one parameterless batched read, authoritative order, ID-only doorway, focus re-read with stale suppression — and widens the row boundary additively with `notes` (nullable) and `flavor_tags` (JSON text parsed defensively) (AC 7).

## Epic-narrowing disclosure (explicit, no silent weakening)

- **4.3 fence:** the epic's E4-R05 mitigation names "composed search×Verdict parity" and rows `4.3-UNIT-001`/`4.3-COMP-001`/`4.3-E2E-001`; Story 4.2 builds no chip state, no AND-combination, and no filter row (spec Dev Notes "AND-combination … is 4.3's concern — noted, not built"). The matcher contract is pinned as `(rows, query)` only so 4.3 can compose later without re-designing this seam.
- **4.4 fence:** the epic's `4.4-COMP-001/002` and `4.4-E2E-001` own query persistence, the frozen no-results copy ("No matches — try a different search or clear the filter."), the `[Clear search & filters]` CTA, and read-error state; 4.2 renders a calm zero-row list with no new copy (AC 6). Query state is page-local `useState` only; a mounted-tab round-trip retaining text is an unclaimed side effect, never a tested FR-16 behavior (Dev Notes "Query-state persistence is 4.4's concern").
- **Device narrowing:** the epic's `4.2-E2E-001` half-memory retrieval over 500+ rows stays a pending device obligation with diagnostic-only latency (epic "Not in Scope": numeric search gate UNKNOWN); it is planned as `4.2-B01` pending/no-claim and is not a 4.2 merge gate. `RQ-4.1` performance qualification is untouched (spec §Dependencies bullet 6).
- **Priority note:** the epic assigns 4.2 families P1 (unit/component) and P2 (device); no P0 upgrade is invented here. E4-R05 (score 6) is mitigated at 4.2–4.3 review per the epic's owner/timeline column.

## Risks and boundaries

Probability and impact use the Epic 4 scale (1–3); score = P×I. DEV + TEA own mitigations before story review.

| Risk | Category | P×I | Planned mitigation and boundary |
|---|---|---:|---|
| R42-1: scope/normalization/wildcard/cap omits legitimate memories — e.g. an override hides its distillery, a decomposed `é` misses, `%` acts as a wildcard, or a >120-char query leaks | E4-R05 / BUS | 3×2=6 | U01, U02, U03: full scoped-fact matrix with override-set distillery/expression findability (AD-13's warning), NFD both sides, literal `%`/`_`, 119/120/121 boundaries, defensive double cap. Score 6 mitigated before story close. |
| R42-2: search corrupts the shared read seam — a SQL predicate, second query, per-row access, lax widened-boundary validation, or malformed row crashing instead of rejecting like 4.1 | E4-R01 adjacency / DATA | 2×3=6 | U04, I01, C04: one parameterless read-only `SELECT` with zero search predicates, defensive `notes`/`flavor_tags` validation, malformed-row rejection through 4.1's existing catch, one-query census, focus re-read re-applying the query under stale suppression. |
| R42-3: assistive technology loses the field — unlabeled/unreachable ✕, focus stolen while filtering, invented announcements, or rows losing 4.1 semantics | E4-R03 / BUS | 3×2=6 | SR matrix below (frozen before first RED, E3-A6) + C01, C02, C03: accessible name/exposure, conditional ✕ visibility and label, focus retention, row-semantics preservation; native AT typing/clear stays pending/no-claim. |
| R42-4: filtering breaks 4.1's performance contracts — unstable callbacks reconciling prepared cells, per-keystroke store reads, or a touched performance harness | E4-R04 / PERF | 2×2=4 | C05, I01, G01: `data` changes are allowed but `renderCatalogRow`/`catalogRowKey`/momentum identities stay stable (4.1 wave-10 learning), keystroke read-census zero, harness paths byte-compatible, `catalog-performance-story-4-1.json` immutable. |
| R42-5: mock/synthetic or missing-prerequisite evidence is promoted as native search/AT/performance proof | E4-R09 / OPS | 2×2=4 | B01: `PRECONDITION-MISSING` typed receipts; component output never establishes native typing/clear, spoken behavior, or 60 fps; no RQ-4.1 claim. |
| R42-6: copy/ownership drift — hard-coded copy, premature `ui-native` extraction, impure matcher importing RN/store, mutated frozen copy | E4-R10 / TECH | 2×2=4 | G01: externalized-strings gate, copy-free `ui-native` (UX-DR9 page-local first use), matcher purity/import boundary, no frozen-copy mutation. |
| R42-7: a dependency, network, or telemetry path enters search | E4-R12 / SEC | 1×3=3 | G01: existing dependency/network/offline gates green; no new dependency (spec: none needed). |

Residual boundaries: native assistive-technology (typing/clear/announcement), representative-ARM cold-start, and 500+ row 60 fps qualification stay pending/no-claim until measured on named targets; search latency has no numeric gate (UNKNOWN per epic), so only no-submit/no-spinner/no-network plus diagnostic timing are assertable.

## Test levels and seams

- **L1 — Node unit:** pure `catalog-search.ts` matcher (no React Native, no store, no I/O imports) over hand-authored rows plus injected display mappings; widened `catalog-read.ts` boundary validation; literal normalization/cap/wildcard tables. No render, SQLite, or native claim.
- **L2 — Jest/RNTL component:** real Catalog route with the mocked batched seam, deliberately ordered rows, `Keyboard` seam spy, deferred promises, and focus lifecycle. Proves rendered structure/semantics and handlers, not SQLite persistence, native scrolling, or spoken output.
- **L3 — real SQLite integration:** isolated migrated `node:sqlite` proving the widened selection round-trip and the unchanged one-query census. Host persistence behavior only.
- **L4 — instrumented device (pending):** the epic's `4.2-E2E-001` retrieval journey and native AT typing/clear pass on a named target; absent prerequisites are `PRECONDITION-MISSING`, never green.

**Boot-scoped-singleton / cross-mount persistence arm: NOT required.** Determination and evidence: the query lives in page-local `useState` (spec Task 4, bullet 3; Dev Notes "Page-local `useState` is the only home for the query"), `catalog-search.ts` is a stateless pure module (Task 3: "no React Native, no store, no I/O imports"), and Task 2 changes `catalog-read.ts` additively without new module-scoped mutable state. 4.1's boot-scoped singletons (`runtime-access` store holder, `tabTopScrollRegistry`) are consumed verbatim and were already proven by 4.1's L3-mount arm; no new singleton, serializer, or storage write is introduced. Caveat: if implementation introduces module-scoped mutable state or a second long-lived holder, this determination lapses, the L3-mount arm activates, and dependent ATDD/review receipts are invalidated.

## Acceptance criteria to planned tests

| Acceptance criterion | Planned tests | Coverage intent |
|---|---|---|
| AC1 — live in-memory scope across every recall fact (spec line 25) | U01, I01, C02, C05 | Every scoped fact matches independently (override-set distillery/expression, `Other` label, verbatim retired type, origin label, flavor labels, unknown tag ids ignored, notes); non-scope facts (raw ids, slugs, `activity_at`) never match; authoritative order preserved as a pure prefix; no per-keystroke store access; `activity_at` never exposed. |
| AC2 — case/diacritic-insensitive, literal wildcards (spec line 26) | U02 | NFD + mark-strip + case-fold both sides proven precomposed-vs-decomposed in both directions; `%`/`_` literal by test, not assumption. |
| AC3 — 120-char cap, load-bearing (spec line 27) | U03, C01 | Truncation at the input surface (`maxLength` 120) and defensively in query state; 119/120/121 boundaries; never an error; no programmatic bypass. |
| AC4 — pinned search field presentation (spec line 28) | C01, G01 | Byte-exact externalized placeholder, leading decorative 🔍, page-local composition (no `ui-native` extraction), token styling, ≥44pt/48dp, no autofocus/submit/spinner, all copy in `en.ts`. |
| AC5 — ✕ clear button (spec line 29) | C03 | Conditional visibility (hidden on empty), real button with "Clear search" SR label, tap empties/restores full list/dismisses keyboard at the `Keyboard` seam. |
| AC6 — calm no-results degradation (spec line 30) | U02, C02 | Malformed/control/regex-significant input never throws and renders zero rows calmly; no error UI, no invented copy or CTA (4.4's frozen copy is not claimed). |
| AC7 — Catalog contracts preserved (spec line 31) | U04, I01, C04, C05, G01 | One parameterless read with stale suppression, additive widened boundary with 4.1 malformed-row semantics, callback stability across query-only changes, untouched performance harness paths, ID-only doorway, sole group chrome, no schema/migration/index/dependency/network. |

Coverage is 7/7 ACs (100%) and every score-6 story risk has a planned mitigation. P0/P1/P2 denote risk/business priority, not execution cadence.

## Planned acceptance inventory

| ID | Priority / level | Falsifiable assertion |
|---|---|---|
| 4.2-U01 | P1 / L1 | The matcher matches every scoped fact independently — `name_override`, `distillery`, `expression` (each findable when an override is set), display-ready type label (`other` → `Other`; unknown/retired values verbatim), display-ready Origin label, flavor-tag labels from the bundled lexicon (unknown/retired stored ids contribute nothing, never crash), and `notes` — while raw type/origin/flavor ids, slugs, and `activity_at` never match; result order is exactly the authoritative input order (pure prefix selection); an empty query returns the full sequence unchanged. |
| 4.2-U02 | P1 / L1 | Both haystack and query are NFD-normalized with combining marks stripped and case-folded (precomposed matches decomposed in both directions, e.g. `é` forms, `Skye`/`skye`); literal `%` and `_` match only literal characters; malformed, control-character, and regex-significant inputs resolve to no matches and never throw. |
| 4.2-U03 | P1 / L1 | Query state is truncated to 120 characters defensively wherever it is set: 119 chars match, exactly 120 chars are observed, a 121+ char input is capped (never an error), and no code path can observe a longer query. |
| 4.2-U04 | P1 / L1 | The widened `CatalogRawRow` boundary accepts a nullable string `notes` and `flavor_tags` parsed defensively from JSON text into a string array; a malformed row rejects the read exactly as 4.1's boundary does (no new error UI); `CATALOG_SELECT` remains one read-only, zero-parameter statement in authoritative order with zero search predicates and no SQL `LIKE`; display projection is untouched (notes/flavor tags are not rendered in rows). |
| 4.2-C01 | P1 / L2 | The Catalog renders one page-local single-line `TextInput` with a leading decorative (non-focusable) 🔍 and the byte-exact externalized placeholder "Search name, origin, flavor…", pinned above the `FlatList` without the 4.3 verdict chips, token-styled, ≥44pt/48dp target, `maxLength` 120, no autofocus, no submit action, no loading affordance. |
| 4.2-C02 | P1 / L2 | Typing live-filters the visible list on the keystroke with zero store re-reads (read-call census), no submit, no spinner, no network; a zero-match query (including malformed input) renders zero rows calmly with no error UI, no invented copy, and no `[Clear search & filters]` CTA. |
| 4.2-C03 | P1 / L2 | The ✕ control is absent while the field is empty and appears exactly when text is present as a real button with the externalized SR label "Clear search"; tapping empties the field, restores the full catalog (filter-only in 4.2), and dismisses the keyboard asserted at the `Keyboard` seam, not inferred from text state. |
| 4.2-C04 | P1 / L2 | Each focus starts exactly one read; the active query re-applies to whatever fresh read lands; late/stale results cannot win under the existing suppression; a query typed before a deferred read resolves still filters the resolved rows. |
| 4.2-C05 | P1 / L2 | With an active query, `renderCatalogRow`, `catalogRowKey`, and momentum callback identities are referentially stable and display projection does not repeat for query-only `data` changes; `catalogPerformance*` param wiring, `catalog-performance-ready`, receipt/native-marker paths, the ID-only doorway, and sole `(tabs)` chrome/`Your Record` heading hold unchanged. |
| 4.2-I01 | P1 / L3 | Real migrated SQLite round-trips the widened selection (`notes` null and populated; `flavor_tags` JSON array), performs exactly one batched query per read with zero per-row access, and returns the authoritative order with the filter applied above the unchanged read. |
| 4.2-G01 | P1 / CI/static | Externalized-strings gate (new copy only in `en.ts`), copy-free `packages/ui-native`, matcher purity/import boundary (no React Native/Expo/store imports), offline/zero-network and dependency gates, taxonomy/wiring gates, and existing 4.1/Epic-3 catalog, naming, and save suites stay green; any 4.1-era assertion touched by search composition is re-pinned with an explicit 4.2 reason, never silently weakened. |
| 4.2-B01 | P2 / L4-pending | The epic's `4.2-E2E-001` half-memory query retrieves the intended row from 500+ local rows on the named device target with diagnostic-only latency (no numeric gate, no fabricated threshold); native AT typing/clear/announcement pass and representative-ARM evidence stay pending/no-claim; absent prerequisites are `PRECONDITION-MISSING`, never PASS; `RQ-4.1` and `catalog-performance-story-4-1.json` remain untouched. |

## Screen-reader exposure and announcement matrix (Story 4.2 — E3-A6 freeze)

This enumerates the epic's row-4.2 matrix per story as required before the first RED. Where no bespoke announcement is specified, none is invented; visible state and truthful control semantics remain required.

| Element / state | Required exposure / accessible naming | State-change behavior | Prohibited semantics |
|---|---|---|---|
| Search field (empty, focused, filled) | Text-input role with an externalized accessible name pinned by this matrix (spec Task 1: "field accessible name if the SR matrix pins one" — pinned here as the search purpose cell, distinct from the placeholder) and the byte-exact placeholder "Search name, origin, flavor…" as its visible hint; the field's current text is always the SR-visible query value. | Focusing raises the keyboard with no invented announcement; typing updates the value live; focus never leaves the field during filtering. | Hidden query, fabricated announcement on focus, submit/loading focus, autofocus. |
| Leading 🔍 icon | Decorative only — not focusable, no accessible label. | Static. | Focusable icon, icon-as-button semantics. |
| ✕ clear control | Real button, externalized SR label "Clear search" (byte-exact from the 2.1 spec); exists in the tree only when text is present. | Appears with text, disappears when cleared; activation empties/restores/dismisses per AC 5. | Unlabeled clear icon, permanently present dead control, hidden-but-focusable residue. |
| Result rows under an active query | Exactly 4.1 row semantics: one button labeled name, Verdict word, type, optional Origin, spoken logged date. | Filtering changes which rows render, never their anatomy or labels. | Duplicate targets, icon-only Verdict, exposed `activity_at`, row anatomy change. |
| Zero-match state | Calm zero-row list; no announcement is invented for match count or emptiness. | Visible list simply empties. | Invented "no results" copy/utterance, error speech, result-count chatter. |
| 4.4-scoped announcements (frozen no-results copy, `[Clear search & filters]` CTA, read-error copy) | **Out-of-story pending/no-claim in 4.2** — marked here per Task 1 so they are not invented; their owning matrix rows live with 4.4. | Not rendered in 4.2. | Pre-empting the founder-frozen copy or CTA. |

Evidence boundary: RNTL role/label/focus/control census now (C01–C03); native TalkBack/VoiceOver typing/clear traversal is the pending L4 obligation (B01) and is never satisfied by component output.

## Specialist obligations (activate at later review)

- `migration-data`: review the additive widened boundary (`notes`/`flavor_tags` defensive parse), malformed-row rejection parity with 4.1, one-query/no-per-row-I/O census, and absence of schema/migration/index changes.
- `accessibility`: review the frozen SR matrix above, RNTL focus/control/visibility census, ✕ conditional exposure, focus retention, row-semantics preservation, and the native-AT pending/no-claim boundary (E3-A6 continuation).
- `infrastructure`: review untouched `catalogPerformance*`/harness/receipt/native-marker paths, `PRECONDITION-MISSING` handling, `RQ-4.1` immutability, and callback-stability evidence.
- `shared-api` activates only if `packages/ui-native` or domain surfaces change (they must not — UX-DR9 keeps the field page-local); `security-privacy` activates only if the local-only/network/dependency boundary changes (it must not); `external-integration` stays inactive (no service exists). Any activation changes this brief and invalidates dependent ATDD/review receipts.

## Explicit exclusions

- **4.3:** verdict chips, chip SR matrix, AND-combination logic, `4.3-UNIT-001`/`4.3-COMP-001`/`4.3-E2E-001` — noted, not built; the matcher stays `(rows, query)` only.
- **4.4:** query persistence across navigation/relaunch and any storage/context/serializer, the frozen "No matches — try a different search or clear the filter." copy, the `[Clear search & filters]` CTA, read-error/empty/loading states, pull-to-refresh, `4.4-COMP-001/002`, `4.4-E2E-001`.
- **Later stories:** Entry Detail (4.5–4.6), edit behavior (4.7–4.8), backup/restore (Epic 7).
- **Boundaries:** schema/migrations/indexes, new dependencies, sort controls, row-anatomy changes, network/telemetry, numeric search-latency gate (UNKNOWN — diagnostic only), debouncing/deferred scheduling (not named by the spec; none invented).
- **Pending/no-claim obligations:** native assistive-technology traversal, representative-ARM cold-start qualification, 500+ row 60 fps qualification (`RQ-4.1`). Component, emulator, and synthetic output never establish them; none is waived.

## ATDD handoff (step 5 red-phase scope)

Create the scaffolds below before any production change and execute every one at least once (E3-A5: committed-but-never-run is not a freeze receipt). Planned artifacts per the story: `_bmad-output/test-artifacts/atdd-checklist-4-2-live-local-search.md` (checklist + executed RED receipt), `apps/mobile/src/data/catalog-search.atdd.test.ts` (new), extension of `apps/mobile/src/data/catalog-read.atdd.test.ts`, and extension of `apps/mobile/app/(tabs)/catalog.render.test.tsx`.

**Interleave-contract-required tests that must exist and FAIL before implementation** (behavioral REDs, not import/compile/zero-work failures):

1. **Scope matrix** (U01): every scoped fact matches per the AC-1 table, including distillery/expression findability under a name override, `Other` label, verbatim retired type, unknown tag id ignored, and notes — RED because `catalog-search.ts` does not exist.
2. **Diacritics** (U02): precomposed vs decomposed forms match in both directions with marks stripped both sides — RED with the module absent (guards a one-side-only normalization accident after implementation).
3. **Wildcard escape** (U02): literal `%`/`_` match only literal characters — explicit tests demanded by AD-13's load-bearing clause even though the in-memory matcher has no `LIKE` engine.
4. **Cap** (U03): 119/120/121 boundaries with defensive truncation and no bypass — RED until the cap exists.
5. **Widened boundary** (U04, extends `catalog-read.atdd.test.ts`): `notes`/`flavor_tags` validation and unchanged malformed-row rejection — RED because the columns are absent from `CatalogRawRow`/`CATALOG_SELECT`.
6. **Render composition** (C01–C05): placeholder/✕/live-filter/keyboard/focus-reapply/stability assertions — RED because no search field exists in `catalog.tsx`.

Remaining planned cases (I01, G01) are created in the same pass; B01 has no scaffold (pending/no-claim, no device prerequisite assumed). Recommended order: U01–U03 (pure matcher) → U04 (boundary) → C01–C05 (render) → I01 (real SQLite) → G01 (gates). The first receipt records exact HEAD, wrapper/probe, environment, positive discovered suite/test counts, and each named behavioral RED; accepted REDs are missing/incorrect search behavior, and import, compile, harness, skip, or zero-work failures are not. Independent oracles come from the AD-13 contract, the 2.1 spec strings, the bundled lexicon, and hand-authored expected tables — not solely from production helpers.

## Execution and quality gates

Run L1/L2/L3/static cases in PR validation through `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/test-utils` only if that package is touched, and `scripts/dev/test-integration.sh` (spec Task 5 lanes); require positive task/suite/test counters and escalate once with `VERBOSE=1` on the same wrapper when the capped digest lacks root cause. B01 device work waits for named prerequisites and records `PRECONDITION-MISSING` otherwise.

Exit requires: 7/7 AC mapping with planned evidence; R42-1/R42-2/R42-3 mitigations green before story close; no known failing in-scope acceptance test may merge; positive wrapper totals; native AT, representative-ARM, and `RQ-4.1` performance evidence named pending/no-claim; and no synthetic, skipped, zero-work, or missing-prerequisite result promoted to PASS. Estimated test work: ~14–24 hours total (P1 ~12–20, P2-pending B01 ~2–4 when infrastructure exists), roughly 2–4 days with developer pairing. Final NFR status remains owned by the later NFR assessment.

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the Catalog listing contract's search-seam amendment is implementation Task 5's obligation, not this planning artifact's. The Epic 4 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
