---
runScope: story-delta
runKey: story-4-4-query-state-continuity-catalog-states
workflowStatus: completed
status: planned-not-executed
sourceHead: 601c7adf8e52d62c65f2e83d4ff21fa1b4b721a0
storySpec: _bmad-output/implementation-artifacts/4-4-query-state-continuity-catalog-states.md
storySpecSha256: d57e84a594991292196039f3d031b7009a90f1840cf1192adba168b68756ae21
epicStrategy: _bmad-output/test-artifacts/test-design-epic-4.md
epicStrategySha256: 23fd4181eebaa8d832ba84839c714d03b80d0b0b4ff3d17cd9c0096ecf1fe6b4
specialistTags: [accessibility, shared-api, infrastructure, migration-data]
acceptanceTestCount: 15
acceptanceInventory: [4.4-U01, 4.4-U02, 4.4-U03, 4.4-C01, 4.4-C02, 4.4-C03, 4.4-C04, 4.4-C05, 4.4-C06, 4.4-C07, 4.4-C08, 4.4-C09, 4.4-I01, 4.4-G01, 4.4-B01]
---
# Story 4.4 Test Brief — Query-State Continuity & Catalog States

Inputs are the Story 4.4 specification (`Status: ready-for-dev`, `baseline_commit` 35e5ff1, state-transition table T1–T9 produced before ATDD) and the Epic 4 strategy bound by the hashes above. The epic strategy hash is byte-identical to the one recorded by the Story 4.1–4.3 briefs and `19f1d06` is still the last commit touching it, so no strategy re-pin occurred. This delta elaborates the epic's pre-planned families `4.4-UNIT-001`, `4.4-COMP-001`, `4.4-COMP-002`, and `4.4-E2E-001` (epic §129–131, §156) plus risks E4-R08/R09/R11 and SR-matrix row 4.4 (epic §60–63, §171) — refined, not duplicated, and never weakening them. Every case is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict.

Story 4.4 owns FR-16 in-session continuity (query, verdict filter, and scroll offset survive drill-in round trips in page-local memory, die with the process) and FR-17's Catalog states (no-results, empty catalog, read error via the 2.2-shared `QuietError`, and the contractual no-loading / no-pull-to-refresh absence), plus the DS-spec'd `cta-button`'s first use. It consumes 4.1/4.2/4.3's shipped page verbatim (`catalog.tsx` 468 lines: page-local `searchText`/`verdictFilter`, focus re-read + stale suppression, interim silent `.catch` at line 217, ID-only doorway, tab-top-scroll registry, harness wiring) and leaves the read seam (`catalog-read.ts`/`catalog-search.ts`), row anatomy, and chrome untouched.

## Epic-narrowing disclosure (explicit, no silent weakening)

- **4.2/4.3 fence:** 4.4 adds the frozen no-results copy and `[Clear search & filters]` exactly where 4.2/4.3 deliberately refused to invent them; the 4.3 chip row's page-local `Verdict | null` state becomes FR-16's claimed continuity subject instead of an unclaimed side effect. The `rows`-identity fast path, 120-char double cap, AND-intersection, toggle machine, and calm zero-match behavior are inherited, never re-specified.
- **4.5–4.8 fence:** Entry Detail body (4.5), detail actions/entry-missing (4.6), and edit (4.7–4.8) are out. Drill-in restoration is proven **only through the existing ID-only doorway** (`router.push("/entry/{id}")` → `/entry/[id].tsx`, unchanged); no detail surface is rendered or asserted here.
- **E7 fence:** the quiet link is navigation only — `push("/settings")`, no params, no `settings.tsx` diff; the restore surface is future epic work and its absence is asserted (no invented restore UI).
- **RQ-4.1 fence:** performance qualification stays the open pre-release blocker; `catalog-performance-story-4-1.json` immutable; this brief makes no performance claim and requires the harness path byte-compatible (T9).
- **Priority note:** the epic assigns 4.4-COMP-001/002 P1, 4.4-UNIT-001 P2, 4.4-E2E-001 P2; no P0 upgrade is invented here (epic P0 families remain 4.1-INT-001, 4.8-INT-001, E4-JOURNEY-001).

## Risks and boundaries

Probability and impact use the Epic 4 scale (1–3); score = P×I; ≥6 is HIGH and must be mitigated green before story close (story-introduced HIGH/MEDIUM remediation rule).

| Risk | Category | P×I | Planned mitigation and boundary |
|---|---|---:|---|
| R44-1: continuity restore races the re-read lifecycle or fights newer user actions — restoring before the stale-suppressed re-read commits loses the offset; restore firing during trials, tab-top-scroll, read-error, or an empty list corrupts honest presentation | E4-R08 / TECH | 2×2=4 | C01 (restore-after-commit ordering), U02 (decision-logic ordering pins), C08 (trial no-op + registry precedence). Restore rides ONLY return focus; newest explicit user action wins. |
| R44-2: continuity accidentally persists or leaks module-scoped — storage write, route param, serializer, context, or a module singleton that survives remount — violating FR-16's relaunch reset | E4-R08 / DATA | **2×3=6 HIGH** | C02 (same-runtime unmount→remount starts calm default), U03 (no-storage/module-census invariant), B01 native relaunch pending. Nothing persisted anywhere, by construction. Mitigated green before close. |
| R44-3: four-state precedence errors — no-results shown on an empty store (dishonest "No matches" for a nonexistent record), read-error not dominating, or state transitions silently mutating controls | E4-R11 / BUS | 2×2=4 | U01 (precedence matrix: read-error > empty-catalog > no-results > active-query/populated; controls never mutated), C04 (empty-dominates-active-query), C05 (controls retained through read-error). Only ✕, re-tap toggle, and [Clear search & filters] clear controls. |
| R44-4: contractual absences violated — a loading state, pull-to-refresh, skeleton, toast, or rendered internal code appears, breaking offline honesty (UX-DR8/NFR-9) | E4-R11 / BUS | 2×2=4 | C06: negative census across ALL four states (no `ActivityIndicator`, no `RefreshControl`, no skeleton, no toast, no raw code, no fabricated announcements); C05 quiet-error reuse with the code never rendered. |
| R44-5: cta-button drift — component owns copy, wrong variant anatomy, a second primary on screen, or spec inventions (icons/urgency) | E4-R10 / TECH | 2×2=4 | C09: component render test implementing the DS spec verbatim (copy-free, both variants, ≥44pt/48dp, exactly-one-primary); C04 pins the empty-state consumption; G01 copy-free gate. |
| R44-6: the new scroll listener breaks FlatList stability or the harness — unstable `onScroll` reconciles prepared cells and poisons frame series (4.1 wave-10 regression) or continuity machinery perturbs authorized trials | E4-R04 adjacency / PERF | **2×3=6 HIGH** | C07 (callback-stability arms with an active query AND scroll listener across query-only, filter-only, offset-restore, state-only updates), C08 (harness path + default-state trial precondition), existing 4.1/4.2/4.3 suites stay green. Mitigated green before close. |
| R44-7: copy/ownership drift — frozen copy mutated, hard-coded copy in page or `ui-native`, one shared key across two controls (A11Y-3.2-01), or `catalogPlaceholderBody`'s fate drifting silently | E4-R10 / TECH | 2×2=4 | G01: six additive `en.ts` cells, one key per control, consume the existing `errorStoreRead`/`errorStoreReadAction` pair, copy gate green, explicit recorded fate for the orphaned key; re-pin of the placeholder-absent pin (render suite line 313) with an explicit 4.4 reason. |
| R44-8: mock/synthetic or missing-prerequisite output promoted as native round-trip/relaunch/AT/performance proof | E4-R09 / OPS | 2×2=4 | B01: typed `PRECONDITION-MISSING`; component/emulator/synthetic output never establishes the native round trip, process-death relaunch, spoken exposure, or frames; `RQ-4.1` untouched. |

Residual boundaries: native round-trip/relaunch (B01), native assistive-technology traversal, representative-ARM cold-start, and 500+ row 60 fps qualification stay pending/no-claim until measured on named targets; no numeric latency gate exists for any state render (only absence-of-loading is contractual).

## Test levels and seams

- **L1 — Node unit:** derived-state precedence and continuity decision logic over fixture rows/offsets. Seam rule (host decision at ATDD step): the story's growth-watch explicitly defers pure-module extraction to review time ("not before"), so the **default host is the L2 fold** with explicit negative-control matrices; if review extracts a pure derived-state/continuity module, the lane lands in a NEW `apps/mobile/src/data/catalog-states.atdd.test.ts` and U01–U03 move there without changing their assertions. No render, SQLite, or native claim.
- **L2 — Jest/RNTL component:** real Catalog route, mocked batched seam (`readCatalogRows` jest.fn resolvable/rejectable), `__control` focus/blur + `routerCalls` recording, `FlatList.prototype.scrollToOffset` spy, `Keyboard`/`AccessibilityInfo` spies. Proves round-trip restoration, remount reset, four-state copy/actions, negatives, callback stability, harness/doorway/chrome — not SQLite persistence, native scrolling, or spoken output.
- **L3 — real SQLite integration:** migrated `node:sqlite` fault injection proves `readCatalogRows` rejects with the `ERR_STORE_READ_FAILED` identity from `@forgetfuldrinker/domain` (never re-declared) and the one-query census unchanged; the page's rendering of that rejection is C05's mocked-rejection arm — component output never establishes SQLite behavior, and L3 never asserts presentation.
- **L4 — instrumented device (pending):** the epic's `4.4-E2E-001` native round trip + relaunch arm on the owned target (`Pixel_9_Pro_XL_015` at `emulator-5554`); absent prerequisites are `PRECONDITION-MISSING`, never green.

## Cross-mount persistence arm (REQUIRED — same-runtime)

**Why required:** this story's defects (module-scoped state leak, persistence drift, restore machinery) are masked by fresh-runtime-per-test harnesses. Two same-runtime arms in `apps/mobile/app/(tabs)/catalog.render.test.tsx` (Story 4.4 describe), using the existing `__control` expo-router double (faithful focus model, `routerCalls` recording) and the `FlatList.prototype.scrollToOffset` spy, **without `jest.resetModules()`**:

- **(a) Round-trip preservation — 4.4-C01:** mount once → set query (type into the field), set verdict filter (chip tap), fire `onScroll` with a synthetic contentOffset → press a row (doorway: assert `router.push("/entry/{id}")` recorded, ID-only, no params) → `__control.blur("root")` → `__control.focus("root")` (Back return) → assert re-read fired under stale suppression, query text verbatim, active chip still selected, and `scrollToOffset` called with the captured offset (non-animated) **after** the re-read commits.
- **(b) Fresh-launch reset in the same runtime — 4.4-C02:** `view.unmount()` → `render(<Catalog />)` again (module registry intact, no `resetModules`) → fresh mount starts empty query, `null` filter (All chip selected), offset top. If any module-scoped singleton held state, the remount would restore it — this arm catches exactly that defect class. Genuine process death cannot be proven in Jest: it stays 4.4-B01's pending L4 relaunch arm; C02 is the by-construction component-level proof only and is never labeled a relaunch qualification.

Complementary Node arm: U03's no-storage/module-census invariant (hosted in `catalog-states.atdd.test.ts` if extraction occurs, else folded into C02's negative-control assertions). The L3 real-SQLite suites and `runtime-access` boot singletons consumed verbatim were already proven by 4.1's L3-mount arm and are regression-pinned here, not re-proven.

## Acceptance criteria to planned tests

Frozen-copy inventory (8 cells; key names are PROPOSED — additive-only and one-key-per-control are binding, exact key names are the DEV step's to finalize):

| Frozen string | Fate / proposed key | Planned proof |
|---|---|---|
| "No matches — try a different search or clear the filter." | NEW `catalogNoResultsBody` | C03 byte-exact from `strings` table |
| "Clear search & filters" | NEW `catalogNoResultsClearAction` (distinct accessible name, A11Y-3.2-01) | C03 name + one-tap recovery |
| "Nothing here yet" | NEW `catalogEmptyHeading` | C04 byte-exact, first in reading order |
| "Log your first pour — it takes less than a minute." | NEW `catalogEmptyBody` | C04 byte-exact |
| "Log a pour" (empty-state CTA) | NEW `catalogEmptyLogCta` (byte-identical visible copy to bottom-bar `logActionLabel`, distinct control AND distinct key) | C04 + C09 cta-button |
| "Restoring from a backup? Open Settings →" | NEW `catalogEmptyRestoreLink` | C04 deep-link target |
| "Couldn't load your record." | EXISTS `errorStoreRead` (`en.ts:183`) — consume | C05 byte-exact, no re-add |
| "Try again" | EXISTS `errorStoreReadAction` (`en.ts:184`) — consume | C05 single re-read |

| AC clause | Planned tests | Coverage intent |
|---|---|---|
| AC1a — search text + filter restored exactly after drill-in round trip | C01, B01-pending | Same-runtime doorway round trip restores both controls verbatim through return focus; native arm pending/no-claim. |
| AC1b — scroll position restored exactly on Back | C01, U02 | Offset captured via stable `onScroll` → ref; restored after the suppressed re-read commits; native clamping acceptable; restore suppressed during trials/tab-top-scroll/read-error/empty list. |
| AC1c — relaunch starts from calm default (nothing persisted) | C02, U03, B01-pending | Same-runtime remount starts empty/All/top (no module leak); no-storage invariant; native relaunch arm pending. |
| AC2 — no-results state + one-tap full recovery + ＋ present | C03, C06 | Frozen body byte-exact; [Clear search & filters] clears query AND filter AND keyboard AND scroll in one tap → populated default; ＋ log action present; no announcement invented. |
| AC3 — empty-catalog state + cta-button first use + quiet deep link + ＋ present | C04, C09, G01 | Frozen heading/body byte-exact in order; [Log a pour] is the cta-button empty-state variant (centered, below statement, primary, ≥44pt/48dp) → log flow; quiet link → `/settings` navigation only; empty-catalog dominates an active query/filter with controls retained; ＋ chrome present; page-action variant proven at component level (5.1 consumer out of scope). |
| AC4a — read error as "Couldn't load your record." + [Try again]; code never rendered | C05, I01 | Shared `QuietError` consumed (variant/message/action, no `code` prop); [Try again] = exactly one user-initiated re-read; success resumes normal precedence with controls intact, failure persists calmly, no auto-retry; L3 fault injection proves the rejection identity over real SQLite. |
| AC4b — log action still available in read-error | C05, C06 | ＋ chrome present in every non-populated state. |
| AC4c — no loading state and no pull-to-refresh anywhere | C06 | Negative census in all four states: no `ActivityIndicator`, no `RefreshControl`, no skeleton, no toast, no fabricated announcement, no raw code. |

Coverage is 4/4 AC clauses + 8/8 frozen strings + both cta-button variants (empty-state consumed at page level, page-action at component level). P0/P1/P2 denote risk/business priority, not execution cadence.

## State-transition mapping (T1–T9 → proving tests)

| T | Event → next state | Proving test(s) and suite file |
|---|---|---|
| T1 | Drill-in push; Catalog stays mounted holding controls+offset | **4.4-C01** (`catalog.render.test.tsx` doorway arm: `routerCalls` records ID-only push; screen not unmounted) + **4.4-B01** native round trip (pending) |
| T2 | Back/return focus → re-read with stale suppression → restore after commit | **4.4-C01** (restore-after-commit ordering, offset verbatim) + **4.4-U02** (ordering pins; default host = C01 negative-control fold) + regression: existing 4.1 focus/`scrollToOffset(0)` registry arms stay green |
| T3 | Filter toggle → instant re-filter, no scroll reset (native clamp if list shortens) | Existing **4.3 suites** (`catalog.render.test.tsx` "Story 4.3…" describe + `catalog-read.atdd.test.ts` 4.3 describe) stay green + **4.4-C01** (filter survives round trip) |
| T4 | Search edit → live filter, offset preserved, ✕ visibility | Existing **4.2 suites** stay green + **4.4-C01** (query survives round trip) |
| T5 | [Clear search & filters] → full recovery: controls cleared AND top | **4.4-C03** (query+filter+keyboard+scroll cleared in one tap; populated default; ＋ present) |
| T6 | Store count >0 → 0 in-session → empty-catalog dominates, controls retained | **4.4-C04** (Settings-restore simulation: re-read lands zero rows with active query/filter → empty-catalog renders, controls verbatim, CTA/link/＋ present) + **4.4-U01** (precedence matrix) |
| T7 | Read failure → read-error dominates; [Try again] one re-read; no auto-retry | **4.4-C05** (mocked rejection; controls retained; exactly one re-read on retry; success/failure paths) + **4.4-I01** (real-SQLite fault injection, rejection identity) + **4.4-C06** (negatives) |
| T8 | App relaunch → fresh mount empty/All/top; nothing persisted | **4.4-C02** (same-runtime unmount→remount calm default) + **4.4-U03** (no-storage census) + **4.4-B01** native relaunch (pending; process death not provable in Jest) |
| T9 | Authorized trial from default state; continuity never fires during trials | **4.4-C08** (harness wiring byte-compatible, offset 0/empty query/null-filter precondition, restore suppressed in trials) + existing 4.1/4.2/4.3 harness suites + `check-catalog-performance.sh` contract regression |

## Planned acceptance inventory

| ID | Priority / level | Falsifiable assertion |
|---|---|---|
| 4.4-U01 | P2 / L1 (host per seam rule) | Derived precedence holds for every (read outcome × store count × controls) combination: read-error > empty-catalog > no-results > active-query/populated; empty store + active query renders empty-catalog (never "No matches"); no state transition mutates `searchText`, `verdictFilter`, or the captured offset; degenerate combinations never throw. |
| 4.4-U02 | P2 / L1 (host per seam rule) | Continuity ordering: restore fires only after the stale-suppressed re-read commits, only on return focus, and is suppressed during authorized trials, tab-top-scroll, read-error, and empty list; the newest explicit user action wins; native clamping is the acceptable "exact" restoration. |
| 4.4-U03 | P2 / L1 | No-storage invariant: the continuity/state-machinery diff adds no storage write, route param, serializer, context, or module-scoped mutable state; fresh-runtime default is empty/All/top. Protective pin — guards against implementation drift, not a missing feature. |
| 4.4-C01 | P1 / L2 | Same-runtime doorway round trip (mechanism above): ID-only push recorded; on return focus exactly one re-read fires under stale suppression; query text, active chip, and scroll offset restored verbatim after commit; restoration never fires during trials, tab-top-scroll, read-error, or empty list; focus is not lost on Back. |
| 4.4-C02 | P1 / L2 | Same-runtime unmount→remount (no `resetModules`): fresh mount renders calm default (empty query, `null` filter selected, top); proves page-local memory dies with the instance and no module singleton holds state. Component-level by-construction proof only — never labeled a relaunch qualification. |
| 4.4-C03 | P1 / L2 | Zero-match query/filter renders the no-results container: body byte-exact from the string table; [Clear search & filters] with its distinct accessible name; one tap clears query + filter + keyboard + scroll and restores the populated default; ＋ log action present; no announcement utterance; the CTA is absent in populated/active-query states. |
| 4.4-C04 | P1 / L2 | Zero-row store renders the empty-catalog container: "Nothing here yet" / "Log your first pour — it takes less than a minute." byte-exact in reading order; [Log a pour] is the cta-button empty-state variant and pushes the log flow; quiet "Restoring from a backup? Open Settings →" pushes `/settings` exactly (no params, no restore UI, no `settings.tsx` diff); empty-catalog dominates an active query/filter with controls retained; ＋ chrome present. |
| 4.4-C05 | P1 / L2 | Mocked seam rejection renders the shared `QuietError` read-error state: message byte-exact `errorStoreRead`, action byte-exact `errorStoreReadAction`, `ERR_STORE_READ_FAILED` never rendered; controls retained; [Try again] performs exactly one re-read (call census) — success resumes normal precedence with controls intact, failure persists calmly; no auto-retry loop; interim silent catch replaced. |
| 4.4-C06 | P1 / L2 | Negative census across populated, no-results, empty-catalog, and read-error: no `ActivityIndicator`, no `RefreshControl`/pull-to-refresh, no skeleton, no toast, no raw internal code, no fabricated heading announcement or loading chatter; list region swaps honestly with instant render. Protective guard — becomes load-bearing as the containers land. |
| 4.4-C07 | P1 / L2 | With an active query AND an attached scroll listener: `renderCatalogRow`, `catalogRowKey`, momentum handlers, and the new `onScroll` stay referentially stable across query-only, filter-only, offset-restore, and state-only updates; display projection does not repeat (4.1 wave-10 lesson extended to the scroll listener). Inherited 4.2/4.3 stability assertions not weakened. |
| 4.4-C08 | P1 / L2 | Harness/doorway/chrome preservation: `catalogPerformance*` params, `catalog-performance-ready` marker, receipt path, seed/reread wiring byte-compatible; authorized trials always start offset 0/empty query/`null` filter and continuity is a no-op there; ID-only doorway unchanged; sole `(tabs)` chrome; `catalog-performance-story-4-1.json` untouched. Protective guard for T9. |
| 4.4-C09 | P1 / L2 | New `packages/ui-native/src/components/cta-button.render.test.tsx` proves the DS spec verbatim: copy-free (no wording owned), empty-state (centered, below the statement) and page-action (in-flow) variants, token styling, ≥44pt/48dp target, exactly-one-primary-per-screen rule, no invented variants/icons/urgency. |
| 4.4-I01 | P1 / L3 | Real migrated `node:sqlite` fault injection: `readCatalogRows` rejects with the `ERR_STORE_READ_FAILED` identity from `@forgetfuldrinker/domain`; the SELECT gains nothing (zero new predicates/columns) and the one-query census is unchanged. Host: `apps/mobile/src/data/catalog-read.atdd.test.ts` (4.4 describe). Never asserts presentation. |
| 4.4-G01 | P1 / CI+static | Six additive `en.ts` cells (one key per control), zero mutation of frozen copy, existing pair consumed not re-added, copy-free `packages/ui-native`, `check-externalized-strings.sh` green, purity/import/token/offline/network gates green, schema/migration/index/dependency absence, and all existing 4.1/4.2/4.3 + Epic-3 catalog/naming/save suites green; the placeholder-absent pin's re-pin carries an explicit 4.4 reason; `catalogPlaceholderBody`'s fate recorded. |
| 4.4-B01 | P2 / L4-pending | Epic `4.4-E2E-001`: native round trip preserves query/scroll while process relaunch resets query state without disturbing entries, on the owned target; native AT traversal and representative-ARM evidence stay pending/no-claim; absent prerequisites are `PRECONDITION-MISSING`, never PASS. |

## Screen-reader exposure and announcement matrix (Story 4.4 — E3-A6 freeze)

Elaborates the epic's row-4.4 matrix (epic §171) before the first RED. Where no bespoke announcement is specified, none is invented.

| Element / state | Required exposure / accessible naming | State-change behavior | Prohibited semantics |
|---|---|---|---|
| No-results container | Body text readable; [Clear search & filters] a real button with visible word AND distinct accessible name (own key — never shares `catalogSearchClearLabel`). | One tap restores the populated default; visible state changes without loading chatter. | Loading utterance, result-count speech, shared key with the search ✕, CTA visible when state is not no-results. |
| Empty-catalog container | Reading order: heading → body → [Log a pour] → quiet restore link, each a distinct control with its own externalized name; the CTA and the bottom-bar ＋ are separate controls with byte-identical visible copy but distinct keys. | Quiet link is a real button (not a heading) navigating to `/settings`. | Heading-like link role, restore-UI invention, second primary violating exactly-one-primary, fabricated checkmark. |
| Read-error container | Shared `QuietError` semantics: message then exactly one action, [Try again], pressable at tap-target minimum. | Retry re-reads once; failure persists calmly; controls behind the error remain retained, not hidden-stale. | Raw code speech, toast as sole confirmation, blank page, crash, auto-retry chatter. |
| Restored controls/list on Back | Query field text, chip selection state, and list context stay logical and reachable; focus lands on the catalog screen, not a lost node. | Restoration is silent — no bespoke announcement is specified for return, so none is fabricated. | Focus loss on Back, stale hidden state, fabricated "restored" utterance. |
| State changes generally | Every transition renders instantly from already-read data. | Recovery updates visible state without loading chatter. | Spinner, pull-to-refresh, skeleton, toast, unspecified heading announcement. |

Evidence boundary: RNTL role/label/state/focus census now (C01, C03–C06); native TalkBack/VoiceOver traversal is the pending L4 obligation (B01) and is never satisfied by component output.

## Specialist obligations (activate at later review)

- `accessibility`: freeze and review the SR matrix above, [Clear search & filters]'s distinct name, empty-state reading order and one-primary rule, [Try again] semantics, the no-fabricated-announcement pins, focus-on-Back preservation, and the native-AT pending/no-claim boundary (E3-A6 continuation).
- Copy externalization (via `accessibility` + `shared-api` reviewers): the six additive cells and two consumed cells per the inventory table, one-key-per-control (A11Y-3.2-01), `catalogPlaceholderBody` fate decision, copy gate green, byte-identical-but-distinct "Log a pour" controls.
- `shared-api`: `cta-button` NEW per `design-artifacts/D-Design-System/components/interactive/cta-button.md` verbatim (copy-free, both variants); `quiet-error.tsx` and `verdict-selector.tsx` consumed UNMODIFIED — any diff to either invalidates this brief and dependent receipts.
- `infrastructure`: untouched `catalogPerformance*`/harness/receipt/native-marker paths, default-state trial precondition, `PRECONDITION-MISSING` handling, `RQ-4.1`/`catalog-performance-story-4-1.json` immutability, callback-stability evidence with the scroll listener.
- `migration-data`: zero read-seam/`catalog-read.ts`/`catalog-search.ts` changes, no schema/migration/index/dependency, one-query census, L3 fault-injection identity.
- `security-privacy` activates only if the local-only/network boundary changes (it must not); `external-integration` stays inactive.

## Explicit exclusions

- **Later stories:** Entry Detail body (4.5), detail actions/entry-missing (4.6), edit (4.7–4.8), the Settings/Data restore surface itself (E7), the page-action variant's first page consumer (5.1).
- **Boundaries:** read-seam shape/row-boundary changes, schema/migrations/indexes, new runtime dependencies, loading/spinner states, pull-to-refresh, sort controls, row-anatomy changes, `settings.tsx` changes, launch routing (FR-18 already shipped), analytics/network, storage/route-param/serializer persistence.
- **Pending/no-claim obligations:** `4.4-E2E-001` native round trip + relaunch, native assistive-technology traversal, representative-ARM cold-start, 500+ row 60 fps qualification (`RQ-4.1`). Component, emulator, and synthetic output never establish them; none is waived.

## ATDD handoff (step 5 red-phase scope)

Create scaffolds before any production change and execute every one at least once (E3-A5: committed-but-never-run is not a freeze receipt). Planned artifacts: `_bmad-output/test-artifacts/atdd-checklist-4-4-query-state-continuity-catalog-states.md` (checklist + executed RED receipt), extension of `apps/mobile/app/(tabs)/catalog.render.test.tsx` (new "Story 4.4 query-state continuity & catalog states acceptance" describe), `packages/ui-native/src/components/cta-button.render.test.tsx`, a 4.4 describe in `apps/mobile/src/data/catalog-read.atdd.test.ts`, and (only if extraction occurs) `apps/mobile/src/data/catalog-states.atdd.test.ts`.

**Interleave-contract-required behavioral REDs** (must exist and FAIL before implementation; import/compile/skip/zero-work failures are not accepted REDs):

1. **Round-trip restoration** (C01): set query/filter/offset → doorway round trip → assert restoration after commit — RED because `catalog.tsx` has no `onScroll` capture, no offset ref, and no restore-on-return.
2. **No-results + clear-all** (C03): zero-match renders frozen body + CTA; one tap recovers fully — RED because 4.3 deliberately renders calm zero rows with no copy and no CTA exists.
3. **Empty-catalog consumption** (C04): zero-row store renders heading/body/cta-button/quiet link with precedence over active controls — RED because no empty-state container, no cta-button, and no deep link exist (RNTL absence/role queries keep this a behavioral RED, not an import failure).
4. **Read-error state** (C05): rejection renders QuietError with retained controls and single-retry re-read — RED because the interim `.catch` (catalog.tsx line 217) silently swallows failures.

**Protective guards created in the same pass — may be green at scaffold time, recorded as guards, never faked into REDs:** C02's remount-reset half (state is already page-local today; the combined C01/C02 family is RED via C01's restoration half — this honestly satisfies the interleave contract's "relaunch-reset" family), C02's no-leak arm (load-bearing only once machinery exists), C06 (no loading exists yet), C07's inherited stability arms (the new `onScroll` arm is RED until the listener exists), C08, U01–U03, I01, G01.

**Component suite timing:** `cta-button.render.test.tsx` cannot behaviorally fail before the component exists (an import failure is not an accepted RED); it is created in the DEV step alongside the component per the repo convention that all ten DS components ship component+render-test together, and its first execution is part of Task 3's freeze — the pre-implementation RED gate for AC3 is C04's behavioral absence. The ATDD leaf records this timing decision in the checklist receipt instead of manufacturing a RED.

Recommended order: C01 (restoration) → C02 (remount/no-leak) → C03 → C04 → C05 → C06 → C07 → C08 → I01 → U01–U03 per seam-rule host → C09 with DEV Task 3 → G01. The first receipt records exact HEAD, wrapper/probe, environment, positive discovered suite/test counts, and each named behavioral RED. Independent oracles: the frozen copy inventory table (byte-exact), the DS hub's cta-button spec, the story spec's T1–T9 table, and the epic SR matrix — never solely production helpers.

## Execution and quality gates

Run L1/L2/L3/static cases in PR validation through `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, and `scripts/dev/test-integration.sh` (spec Task 5 lanes; the `@forgetfuldrinker/test-utils` lane only if that package is touched); require positive task/suite/test counters and escalate once with `VERBOSE=1` on the same wrapper when the capped digest lacks root cause. B01 device work waits for named prerequisites and records `PRECONDITION-MISSING` otherwise; the 4.2/4.3 precedent (post-merge host-side AVD work) applies.

Exit requires: 4/4 ACs + 8/8 frozen strings + both cta-button variants mapped with planned evidence; score-6 risks R44-2 and R44-6 mitigated green before story close; no known failing in-scope acceptance test may merge; positive wrapper totals; `4.4-E2E-001`, native AT, representative-ARM, and `RQ-4.1` evidence named pending/no-claim; no synthetic, skipped, zero-work, or missing-prerequisite result promoted to PASS. Estimated test work: ~10–18 hours total (P1 ~7–12, P2 ~3–6), roughly 1.5–2.5 days with developer pairing. Final NFR status remains owned by the later NFR assessment.

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`, verified) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the Catalog listing contract's continuity + four-state amendment and the cta-button first-use note are the story implementation's DOX obligation, not this planning artifact's. The Epic 4 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
