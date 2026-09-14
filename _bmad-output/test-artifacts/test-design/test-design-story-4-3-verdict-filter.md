---
runScope: story-delta
runKey: story-4-3-verdict-filter
workflowStatus: completed
status: planned-not-executed
sourceHead: 19f1d06adac52a3d25308df8b5532f55937a67c2
storySpec: _bmad-output/implementation-artifacts/4-3-verdict-filter.md
storySpecSha256: 14025a1b5459683fb670fb8babe3457620e114d7ed6ba25bc5b80e76a6d15e9a
epicStrategy: _bmad-output/test-artifacts/test-design-epic-4.md
epicStrategySha256: 23fd4181eebaa8d832ba84839c714d03b80d0b0b4ff3d17cd9c0096ecf1fe6b4
specialistTags: [migration-data, accessibility, infrastructure, shared-api]
acceptanceTestCount: 12
acceptanceInventory: [4.3-U01, 4.3-U02, 4.3-U03, 4.3-U04, 4.3-C01, 4.3-C02, 4.3-C03, 4.3-C04, 4.3-C05, 4.3-I01, 4.3-G01, 4.3-B01]
---
# Story 4.3 Test Brief — Verdict Filter

Inputs are the Story 4.3 specification (`Status: ready-for-dev`, `baseline_commit` d1267ed) and the Epic 4 strategy bound by the hashes above. The epic strategy hash is byte-identical to the one recorded by the Story 4.1 and 4.2 briefs and its registered head `19f1d06` is still the last commit touching the file, so no strategy re-pin occurred. This delta elaborates the epic's `4.3-UNIT-001`, `4.3-COMP-001`, and `4.3-E2E-001` families plus `E4-REG-001` without weakening them. Every case is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict.

Story 4.3 owns only the verdict-filter surface: the pinned single-select chip row ("All" default + exactly four locked verdict chips), instant apply with re-tap-active-returns-to-"All", icon-only chips with externalized SR names, and AND-combination with Story 4.2's active search over the already-read batch (spec §Dependencies and Scope). It consumes the 3.9-shared `VerdictSelector` in **filter mode — first page usage** without modification, keeps the read seam at one parameterless batched read whose row boundary already includes `verdict`, and leaves filter persistence, frozen no-results copy, and the recovery CTA to Story 4.4.

## Epic-narrowing disclosure (explicit, no silent weakening)

- **4.2 base:** the matcher stays `(rows, query)`-shaped and verdict-free; 4.3 composes the verdict dimension caller-side inside the page's `visibleRows` projection. No verdict parameter, no verdict option, and no toggle logic is added to `filterCatalogRows` or to any `packages/ui-native` component (spec Dev Notes: "consume it as-is").
- **4.4 fence:** the epic's `4.4-COMP-001/002` and `4.4-E2E-001` own query/filter persistence across drill-ins and relaunch, the frozen "No matches — try a different search or clear the filter." copy, the `[Clear search & filters]` CTA, and read-error/loading states. 4.3 renders calm zero rows with no new copy (AC 5); filter state is page-local `useState` only, and a mounted-tab round-trip retaining the selection is an unclaimed side effect, never a tested FR-16 behavior.
- **Device narrowing:** the epic's `4.3-E2E-001` native search×verdict intersection stays a pending device obligation planned as `4.3-B01` pending/no-claim; it is not a 4.3 merge gate. `RQ-4.1` 500+ row performance qualification remains the open pre-release blocker and is untouched here (spec §Dependencies bullet 6).
- **Priority note:** the epic assigns the 4.3 unit/component families P1 and the device arm P2; no P0 upgrade is invented here. E4-R05 (score 6) closes at 4.2–4.3 review per the epic's owner/timeline column; this story is its second half.

## Risks and boundaries

Probability and impact use the Epic 4 scale (1–3); score = P×I. DEV + TEA own mitigations before story review.

| Risk | Category | P×I | Planned mitigation and boundary |
|---|---|---:|---|
| R43-1: the verdict predicate or AND-combination drifts — normalization/case-folding/synonyms widen or narrow results, hidden criteria creep in, or Disliked is privileged over Loved — omitting legitimate memories | E4-R05 / BUS | 3×2=6 | U01, U02, U03, C02, C04: strict exact-equality on the raw enum `verdict`, AND = intersection of the two predicates over the same batch, symmetric Disliked/Loved parity with explicit per-input expected outcomes (4.2's negative-control learning), full filter × query matrix. Score 6 mitigated before story close. |
| R43-2: composed results break order/identity invariants — a re-sort, an exposed `activity_at`, or the unfiltered path losing the `rows` array identity and poisoning the harness byte-compat | E4-R01/R04 adjacency / DATA+PERF | 2×3=6 | U02, I01, C05, G01: result is always an order-preserving prefix of the authoritative 4.1 sequence; no-filter/no-query path returns the `rows` array identity itself; `activity_at` never in scope; one-query census unchanged. |
| R43-3: assistive technology loses the chips — unlabeled icon-only buttons, color-only selection, multi-select ambiguity, invented announcements, or rows losing 4.1 semantics | E4-R03 / BUS | 3×2=6 | SR matrix below (frozen before first RED, E3-A6) + C01, C03: byte-exact "Filter: {Verdict}" names, `accessibilityState.selected` as the only selection exposure, single-select state machine, no-extra-announcement pin, row-semantics preservation; native AT traversal stays pending/no-claim. |
| R43-4: shared-component drift — `VerdictSelector` is modified, its frozen `value=null ⇒ nothing selected` contract (3.9-C05) breaks, or "All" is smuggled in as a component option | shared-api / TECH | 2×2=4 | No `packages/ui-native` diff is permitted (spec Dev Notes); "All" is a page-local control beside the selector; C01 asserts page composition, never component internals; existing 3.9 suites stay green; G01 copy-free gate. |
| R43-5: filter-only updates break 4.1/4.2 performance contracts — unstable callbacks reconciling prepared cells, touched `catalogPerformance*`/receipt/native-marker paths, or trials not starting from the default state | E4-R04 / PERF | 2×2=4 | C05, G01: changing `data` is allowed, callback identities are not (4.1 wave-10 lesson); `catalog-performance-ready`, receipt, and marker paths byte-compatible; `catalog-performance-story-4-1.json` immutable; authorized trials always run no-filter/empty-query. |
| R43-6: mock/synthetic or missing-prerequisite evidence is promoted as native intersection/AT/performance proof | E4-R09 / OPS | 2×2=4 | B01: `PRECONDITION-MISSING` typed receipts; component output never establishes the native intersection, spoken selected states, or frames; no `RQ-4.1` claim. |
| R43-7: copy/ownership drift — hard-coded chip copy, mutated frozen copy, or 4.4's no-results copy/CTA invented early | E4-R10 / TECH | 2×2=4 | G01: one externalized string-table cell per control in `en.ts`, externalized-strings gate green, copy-free `ui-native`, 4.4 copy explicitly not invented or claimed. |

Residual boundaries: native assistive-technology selected-state traversal, representative-ARM cold-start, and 500+ row 60 fps qualification stay pending/no-claim until measured on named targets; filter application has no numeric latency gate (epic: perceptibly instant is UNKNOWN), so only no-submit/no-spinner/no-store-re-read plus diagnostic timing are assertable.

## Test levels and seams

- **L1 — Node unit:** the verdict state machine (single-select, re-tap reset, All-clear) and the composed verdict+search projection over hand-authored fixture rows — parity, order prefix, array identity, no hidden criteria, degenerate inputs never throw. Seam rule: the composed projection must be exercised against production logic, not a test-local copy; the ATDD step owns the host decision (an additive Node-importable pure export reconciled against the story's file fence at review, or — if the fence holds the logic inside the page — the L1 lane folds into L2 with explicit negative-control matrices and the handoff says so). The unchanged read-seam pin extends the existing data ATDD suites. No render, SQLite, or native claim.
- **L2 — Jest/RNTL component:** real Catalog route with the mocked batched seam, deliberately ordered multi-verdict rows, announcement spy, and focus lifecycle. Proves chip-row composition/semantics, toggle behavior, AND-intersection rendering, calm zero-match, callback stability, and untouched harness/doorway/chrome paths — not SQLite persistence, native scrolling, or spoken output.
- **L3 — real SQLite integration:** isolated migrated `node:sqlite` proving the stored enum values drive the intersection over stored rows with the one-query census unchanged. Host persistence behavior only.
- **L4 — instrumented device (pending):** the epic's `4.3-E2E-001` native search×verdict intersection and native AT selected-state pass on a named target; absent prerequisites are `PRECONDITION-MISSING`, never green.

**Boot-scoped-singleton / cross-mount persistence arm: NOT required.** Determination and evidence: the filter lives in page-local `useState` with default `null` (spec Task 2, bullet 1: "no persistence layer, no route param"), `VerdictSelector` is a controlled stateless component consumed unmodified, `catalog-read.ts`/`catalog-search.ts` are consumed verbatim without new module-scoped mutable state, and no storage write/serializer is introduced. 4.1's boot-scoped singletons (`runtime-access` store holder, `tabTopScrollRegistry`) are consumed verbatim and were already proven by 4.1's L3-mount arm. Caveat: if implementation introduces module-scoped mutable filter state or any persistence (4.4 scope), this determination lapses, the L3-mount arm activates, and dependent ATDD/review receipts are invalidated.

## Acceptance criteria to planned tests

| Acceptance criterion | Planned tests | Coverage intent |
|---|---|---|
| AC1 — pinned single-select chip row, "All" default, NFR-8 icons/order (spec line 26) | U01, C01, G01 | One control unit: page-local "All" chip + shared `VerdictSelector mode="filter"` with four caller-owned options; locked icons 👎 😐 👍 ⭐ in locked order `Disliked · Fine · Liked · Loved` byte-parity-pinned; at most one verdict active ever; "All" default on every fresh mount; token styling, ≥44pt/48dp, pinned while scrolling, no keyboard/focus change. |
| AC2 — instant apply and re-tap reset (spec line 27) | U01, C02 | Chip tap filters instantly over the already-read batch — no submit, no spinner, no store re-read (read-call census zero); re-tapping the active verdict returns to "All"; tapping "All" clears any active verdict; toggle logic is caller-owned. |
| AC3 — AND-combination with search, order preserved (spec line 28) | U02, C04, I01 | Intersection of verdict AND query predicates; order-preserving prefix of the authoritative sequence; `activity_at` never exposed; empty query + active filter and active filter + active query covered; unfiltered/unqueried path returns the `rows` array identity unchanged (harness byte-compat). |
| AC4 — icon-only chips with byte-exact SR names and selected exposure (spec line 29) | C01, C03, G01 | Icon-only visually (empty caller-owned visible word), accessible names exactly "Filter: Disliked"/"Filter: Fine"/"Filter: Liked"/"Filter: Loved" plus the "All" word/name from `en.ts`; `accessibilityState.selected` exposed; never color-only; no announcement utterance added for filter changes. |
| AC5 — Disliked/Loved parity + calm zero-match (spec line 30) | U03, C04, B01-pending | Disliked retrievable through exactly the same path, predicate, and rendering as Loved, proven with explicit per-input expected outcomes; filter-only and AND zero-match render zero rows calmly — never an error, crash, or new copy; 4.4's frozen copy/CTA not invented. |
| AC6 — Catalog contracts preserved (spec line 31) | U04, C05, I01, G01 | One parameterless read per focus with stale suppression re-applying the active filter; zero SQL verdict predicates and unchanged row boundary; `FlatList` row-render/key/momentum identities stable across filter-only updates; `catalogPerformance*`/gate/receipt/marker paths byte-compatible on the authorized default-state seed path; whole-row ID-only doorway; sole `(tabs)` chrome; no schema/migration/index/dependency/network; page-local state only. |

Coverage is 6/6 ACs (100%) and every score-6 story risk has a planned mitigation. P0/P1/P2 denote risk/business priority, not execution cadence.

## Planned acceptance inventory

| ID | Priority / level | Falsifiable assertion |
|---|---|---|
| 4.3-U01 | P1 / L1 | The caller-owned state machine holds: `null` (All) is the initial state; selecting a verdict stores exactly that locked value; re-tapping the active verdict returns to `null`; tapping "All" sets `null`; at most one verdict is ever active; the state machine never mutates the shared component or adds internal toggle state. |
| 4.3-U02 | P1 / L1 | The composed projection intersects the strict-equality verdict predicate with `filterCatalogRows` output for every filter × query combination (including empty query + active filter, active filter + active query, both inactive); results are always an order-preserving prefix of the authoritative input order; with no filter and no query the returned data is the input array identity itself; `activity_at` and raw ids never participate; no normalization, case folding, or synonym widens/narrows the verdict match. |
| 4.3-U03 | P1 / L1 | Disliked and Loved are retrievable through the identical path with identical predicates and identical projected rendering (explicit per-input expected outcomes for both, plus Fine/Liked); a filter or AND combination matching zero entries resolves to an empty sequence without throwing; degenerate/unknown verdict values never crash. |
| 4.3-U04 | P1 / L1 | The read seam is untouched: `CATALOG_SELECT` remains one read-only, zero-parameter statement in authoritative order with zero verdict predicates and the 4.1/4.2 row boundary; `filterCatalogRows` keeps its `(rows, query)`-shaped verdict-free contract. Protective regression pin — may be green at scaffold time; it guards against implementation drift, not a missing feature. |
| 4.3-C01 | P1 / L2 | The Catalog renders the pinned chip row inside the same control unit as the search field: the page-local "All" chip (visible externalized word "All", `accessibilityState.selected` true exactly when the filter is `null`) beside the shared `VerdictSelector mode="filter"` with four caller-owned icon-only options in locked NFR-8 order, byte-parity icons with the display projection's `VERDICT_ICONS` and the capture map; "All" default on fresh mount; no keyboard/focus change; token styling and ≥44pt/48dp targets. |
| 4.3-C02 | P1 / L2 | Tapping a verdict chip filters the list instantly with zero store re-reads (read-call census), no submit, no spinner, no network; re-tapping the active chip restores the full list ("All"); tapping "All" clears any active verdict; selection never requires a second confirmation. |
| 4.3-C03 | P1 / L2 | The four verdict chips are icon-only visually (icon renders, no visible verdict word) with byte-exact accessible names "Filter: Disliked" / "Filter: Fine" / "Filter: Liked" / "Filter: Loved" from the string table; `accessibilityState.selected` is true on exactly the active chip (or exactly "All" when none), never color-only; an announcement spy asserts no utterance fires for select, re-tap reset, or All-clear. |
| 4.3-C04 | P1 / L2 | The rendered list is the exact AND-intersection for the filter × query matrix; zero-match (filter-only and AND) renders zero rows calmly with no error UI, no invented copy, and no `[Clear search & filters]` CTA; rows under an active filter keep exact 4.1 semantics (name button, Verdict word, type, optional Origin, spoken logged date). |
| 4.3-C05 | P1 / L2 | With an active filter, `renderCatalogRow`, `catalogRowKey`, and momentum callback identities are referentially stable and display projection does not repeat for filter-only `data` changes; `catalogPerformance*` param wiring, `catalog-performance-ready`, receipt/native-marker paths, the whole-row ID-only doorway, sole `(tabs)` chrome/`Your Record` heading, and focus re-read with stale suppression re-applying the active filter hold unchanged. |
| 4.3-I01 | P1 / L3 | Real migrated SQLite round-trips the verdict dimension: stored enum values drive the intersection over stored rows for filter-only and AND combinations; each read performs exactly one batched query with zero per-row access; the authoritative order survives the composed projection. |
| 4.3-G01 | P1 / CI/static | Externalized-strings gate (new chip copy only in `en.ts`, one key per control), copy-free `packages/ui-native` with no diff at all, NFR-8 icon/vocabulary byte-parity pins, page/import purity (no new RN/store imports beyond the page), offline/zero-network and dependency gates, schema/migration/index absence, wiring/taxonomy gates, and existing 4.1/4.2/Epic-3 catalog, naming, and save suites stay green; any inherited assertion touched by chip composition is re-pinned with an explicit 4.3 reason, never silently weakened. |
| 4.3-B01 | P2 / L4-pending | The epic's `4.3-E2E-001` native search plus each verdict yields the exact intersection and All restores search-only results on the named device target; native AT selected-state traversal and representative-ARM evidence stay pending/no-claim; absent prerequisites are `PRECONDITION-MISSING`, never PASS; `RQ-4.1` and `catalog-performance-story-4-1.json` remain untouched. |

## Screen-reader exposure and announcement matrix (Story 4.3 — E3-A6 freeze)

This enumerates the epic's row-4.3 matrix per story as required before the first RED. Selection is conveyed by control state only; where no bespoke announcement is specified, none is invented.

| Element / state | Required exposure / accessible naming | State-change behavior | Prohibited semantics |
|---|---|---|---|
| "All" chip | Real button; visible externalized word "All" plus its own externalized accessible name (byte-exact from `en.ts`); `accessibilityState.selected` true exactly when the filter is `null`. | Selected by default on every fresh mount; tapping clears any active verdict and takes the selected state itself. | Icon-only "All", selected while a verdict is active, fabricated checkmark affordance. |
| Four verdict chips (Disliked · Fine · Liked · Loved) | Real buttons; icon-only visually — locked icons 👎 😐 👍 ⭐ in locked vocabulary order, empty caller-owned visible word; byte-exact accessible names "Filter: Disliked" / "Filter: Fine" / "Filter: Liked" / "Filter: Loved"; `accessibilityState.selected` true exactly on the active verdict. | Tap applies instantly; re-tapping the active chip returns selection to "All". | Visible verdict word, unlabeled icon button, color-only selection, order/icon drift across surfaces. |
| Single-select state | Exactly one of {All, Disliked, Fine, Liked, Loved} carries `selected=true` at any moment — All XOR one verdict. | State flips only through the caller-owned toggle; never two selected chips, never zero selected chips. | Multi-select, ambiguous none-selected state, selection invented inside the shared component. |
| State-change announcements | None specified: select, re-tap reset, and All-clear are conveyed solely by control state (`accessibilityState.selected`); the page announcement serializer is not wired for chip taps. | No utterance on apply/reset/clear. | Extra custom utterance for filter changes (contradicts the frozen epic matrix), focus theft, keyboard invocation. |
| Result rows under an active filter | Exactly 4.1 row semantics: one button labeled name, Verdict word, type, optional Origin, spoken logged date (NFR-12 word-form Verdict in row context is unchanged). | Filtering changes which rows render, never their anatomy or labels. | Icon-only Verdict in rows, row anatomy change, exposed `activity_at`. |
| Zero-match under filter | Calm zero-row list; no announcement is invented for match count or emptiness. | Visible list simply empties. | Invented "no results" copy/utterance, error speech, `[Clear search & filters]` CTA. |
| 4.4-scoped announcements (frozen no-results copy, recovery CTA, read-error copy) | **Out-of-story pending/no-claim in 4.3** — marked here per Task 1 so they are not invented; their owning matrix rows live with 4.4. | Not rendered in 4.3. | Pre-empting the founder-frozen copy or CTA. |

Evidence boundary: RNTL role/label/state census now (C01, C03); native TalkBack/VoiceOver selected-state traversal is the pending L4 obligation (B01) and is never satisfied by component output.

## Specialist obligations (activate at later review)

- `accessibility`: review the frozen SR matrix above, byte-exact chip names, `accessibilityState.selected` exclusivity, the no-extra-announcement pin, row-semantics preservation, and the native-AT pending/no-claim boundary (E3-A6 continuation).
- `migration-data`: review zero SQL verdict predicates, unchanged row boundary and one-query census, exact-equality on the stored enum, and absence of schema/migration/index changes.
- `infrastructure`: review untouched `catalogPerformance*`/harness/receipt/native-marker paths, default-state trial authorization, `PRECONDITION-MISSING` handling, `RQ-4.1` immutability, and callback-stability evidence.
- `shared-api`: review the unmodified consumption of `VerdictSelector` filter mode (no `packages/ui-native` diff, frozen 3.9-C05 `value=null ⇒ nothing selected` contract intact, caller-owned options/copy/toggle) — the component must not change; any diff to it invalidates this brief and dependent receipts.
- `security-privacy` activates only if the local-only/network/dependency boundary changes (it must not); `external-integration` stays inactive (no service exists). Any activation changes this brief and invalidates dependent ATDD/review receipts.

## Explicit exclusions

- **4.4:** filter/query persistence across drill-ins and relaunch and any storage/context/serializer/route param, the frozen "No matches — try a different search or clear the filter." copy, the `[Clear search & filters]` CTA, read-error/empty/loading states, pull-to-refresh, `4.4-COMP-001/002`, `4.4-E2E-001`.
- **Later stories:** Entry Detail (4.5–4.6), edit behavior (4.7–4.8), backup/restore (Epic 7).
- **Boundaries:** read-seam changes or SQL verdict predicates, schema/migrations/indexes, new dependencies, `packages/ui-native` diffs, `filterCatalogRows` signature changes, sort controls, row-anatomy changes, row-level announcement changes, network/telemetry, numeric filter-latency gate (UNKNOWN — diagnostic only).
- **Pending/no-claim obligations:** `4.3-E2E-001` native intersection, native assistive-technology selected-state traversal, representative-ARM cold-start qualification, 500+ row 60 fps qualification (`RQ-4.1`). Component, emulator, and synthetic output never establish them; none is waived.

## ATDD handoff (step 5 red-phase scope)

Create the scaffolds below before any production change and execute every one at least once (E3-A5: committed-but-never-run is not a freeze receipt). Planned artifacts per the story: `_bmad-output/test-artifacts/atdd-checklist-4-3-verdict-filter.md` (checklist + executed RED receipt), extension of `apps/mobile/app/(tabs)/catalog.render.test.tsx`, Node-level pins of the composed projection per the L1 seam rule above, and extension of the existing `apps/mobile/src/data/*.atdd.test.ts` read-seam guards only where the AND-combination needs a Node-level pin.

**Interleave-contract-required tests that must exist and FAIL before implementation** (behavioral REDs, not import/compile/zero-work failures):

1. **State machine** (U01): single-select exclusivity, re-tap-active-returns-to-"All", All-clear, fresh-mount default — RED because no filter state or chips exist in `catalog.tsx`.
2. **AND-intersection** (U02): the filter × query matrix with order-prefix and full-batch identity — RED because no composed projection exists.
3. **Parity + zero-match** (U03): symmetric Disliked/Loved per-input outcomes and calm empty results — RED until the predicate exists (guards a Loved-privileged or throwing stub).
4. **Render composition** (C01–C04): chip row/labels/selected-state/toggle/intersection/zero-match assertions — RED because no chip row exists in `catalog.tsx`.

Remaining planned cases (U04, C05, G01) are largely protective guards created in the same pass — C05's filter-specific stability arms are RED until the chips exist, and its inherited 4.2 assertions must not be weakened; B01 has no scaffold (pending/no-claim, no device prerequisite assumed). Recommended order: U01–U03 (state machine + composed projection) → U04 (seam guard) → C01–C05 (render) → I01 (real SQLite) → G01 (gates). The first receipt records exact HEAD, wrapper/probe, environment, positive discovered suite/test counts, and each named behavioral RED; accepted REDs are missing/incorrect filter behavior, and import, compile, harness, skip, or zero-work failures are not. Independent oracles come from the NFR-8 locked icon/vocabulary mapping, the PRD FR-15 testable consequences, the story spec's exact SR strings, and hand-authored expected tables — not solely from production helpers.

## Execution and quality gates

Run L1/L2/L3/static cases in PR validation through `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/test-utils` only if that package is touched, and `scripts/dev/test-integration.sh` (spec Task 4 lanes); require positive task/suite/test counters and escalate once with `VERBOSE=1` on the same wrapper when the capped digest lacks root cause. B01 device work waits for named prerequisites and records `PRECONDITION-MISSING` otherwise.

Exit requires: 6/6 AC mapping with planned evidence; R43-1/R43-2/R43-3 mitigations green before story close; no known failing in-scope acceptance test may merge; positive wrapper totals; `4.3-E2E-001`, native AT, representative-ARM, and `RQ-4.1` performance evidence named pending/no-claim; and no synthetic, skipped, zero-work, or missing-prerequisite result promoted to PASS. Estimated test work: ~12–20 hours total (P1 ~10–16, P2-pending B01 ~2–4 when infrastructure exists), roughly 2–3 days with developer pairing. Final NFR status remains owned by the later NFR assessment.

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the Catalog listing contract's verdict-filter composition amendment is the story implementation's DOX obligation, not this planning artifact's. The Epic 4 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
