---
ticket: 1
type: feature
status: done
baseline_revision: f1e105993dadb5556453bdb746eea033b4e3810c
---

# Story 4.1: Activity-Ordered Catalog Listing

Original build status: done

Implementation outcome: **completed under the founder-approved performance qualification deferral of 2026-09-13**. Required non-performance checks and native functional smoke passed; this done stamp lands with PR #640's merge close. The original ten-wave loop terminated fail-closed and its receipts remain unchanged. AC5's performance qualification remains the open pre-release blocker **RQ-4.1** (`docs/catalog-performance-release-requirement.json`); performance is unverified, not passed. The architectural/functional parts of AC5 passed.

## Story

As Cole,
I want my catalog ordered by what I touched most recently, rendered fast no matter how large it grows,
so that my latest pour is always at the top and scrolling never stutters.

## Dependencies and Scope

- Complete sprint-status auto-discovery selected `4-1-activity-ordered-catalog-listing`, the first backlog story reading top-to-bottom. This is Epic 4's first story, so `epic-4` transitions `backlog` → `in-progress` while this story transitions `backlog` → `ready-for-dev`.
- Consumes completed Epic 3 behavior: the migrated `entries` table; Story 3.9 capture writes with nonblank `type`, immutable `logged_at`, and initial `activity_at`; Story 3.7's public `deriveEntryName`; the single long-lived store/query seam; the existing Catalog route, global home chrome, and active-tab scroll registry; the locked Verdict vocabulary; and Story 2.6's deterministic 512-entry fixture plus closed 60 fps judge.
- Epic 3 prerequisite E3-A2 is complete (`verification-epic3-device-pass.md`). E3-A5 and E3-A6 are kickoff obligations for this story's TEA step: execute the first RED scaffold before treating it as a freeze receipt, and create the complete Epic 4 screen-reader announcement/exposure matrix before that first RED.
- Owns only the populated Catalog state: one batched activity-ordered read, display-ready row projection, the page-local composite row, row-to-detail ID handoff, virtualized rendering, active-tab scroll-to-top composition, and the measured 500+ entry 60 fps gate.
- Not owned: live search (4.2), Verdict filter (4.3), query/scroll round-trip continuity and final empty/no-results/read-error states (4.4), Entry Detail body (4.5–4.6), edit behavior that later bumps `activity_at` (4.7–4.8), new schema/migrations, new dependencies, pull-to-refresh, sort controls, swipe/long-press actions, cards, badges, recommendations, or any network work.
- Until 4.4 replaces non-populated states, preserve a safe non-crashing interim outcome for zero rows/read rejection without claiming FR-17 complete. Do not add a spinner, loading copy, pull-to-refresh, or new Quiet Error wording in 4.1.

## Acceptance Criteria

1. **Exact activity ordering (FR-13; AD-12).** Given persisted entries, when the Catalog read runs, then it issues one read-only batched query and returns rows ordered `activity_at DESC`, then `logged_at DESC`, then `id ASC`. Creation therefore lands at the top now; a later real edit save will bump the entry without changing the displayed date. `activity_at` is never rendered. Equal activity timestamps, equal activity+logged timestamps, and restored rows are deterministic under the full three-key order.
2. **Complete, honest row projection (FR-13; Story 3.7).** Each populated row shows the display name from `deriveEntryName` using a nonblank display-ready Spirit Type label and caller-owned `strings.entryNameFallback`; it never stores or re-implements the derived name. The meta line is the present-value join of Spirit Type, optional Origin, and the original `logged_at` date (`30 Jul` form), with no `undefined`, blank segment, or doubled separator when Origin is absent. The row shows the locked Verdict icon. Stored wire ids never leak as visible type labels; the sanctioned `other` id renders `Other` (not the capture-only `Other (+)` affordance), and retired/unknown nonblank type values render verbatim rather than crash or silently migrate.
3. **One accessible detail doorway (FR-13; NFR-12; AD-13).** The whole row is one ≥44pt/48dp tappable unit that passes only the entry ID to `/entry/[id]`; no entry data is forwarded. It has one screen-reader exposure in row context: display name, Verdict as a word from the locked vocabulary, Spirit Type, optional Origin, and the original logged date in spoken long-month form (for example, `Ardbeg Wee Beastie, Loved, Scotch, Islay, 30 July`). The icon is never the only accessible Verdict signal. Descendant text does not become duplicate focus targets. No row long-press, swipe, inline action, or external link exists.
4. **Focus refresh and chrome composition (FR-13; FR-18).** The existing `(tabs)` group remains the sole owner of `GlobalHeader` and `BottomBar`; Catalog uses the externalized heading `Your Record`. The Catalog route re-reads once per focus through the single long-lived store query seam so Story 3.9's post-save navigation shows the new row and future edits can reorder on return. Late results after blur/unmount cannot overwrite current state. Active-Catalog reselection uses the existing registry to call the virtualized list's top-scroll API; no nested `ScrollView` and no second chrome instance is introduced.
5. **Virtualized 500+ entry performance (FR-13; NFR-11; AD-14).** The populated body is a React Native `FlatList` (or an already-installed equivalent; no dependency addition), never an array `.map` inside a `ScrollView`. Stable entry IDs are keys; reads are batched with no per-row database/file access; row rendering stays light and page-local. The Story 2.6 fixture is consumed without weakening its deterministic/census contract, adapted into ≥500 valid Catalog rows, and the frame series is judged by the existing public `judgeFps`/`FPS_FRAME_BUDGET_MS` contract: the full series is used unless an exclusion is explicit, finite, nonnegative, and recorded; mean `< 1000/60 ms` passes and equality/over-budget/empty or invalid evidence fails closed. The measured gate runs in the project harness and CI fails on a planted regression. Device evidence names target, corpus count, frame count, exclusions, measured mean, and budget; absent prerequisites are `PRECONDITION-MISSING`, never green.

## Tasks / Subtasks

**Approved AC5 scheduling amendment (2026-09-13):** Retain the complete requirement and strict budget above. Move only performance qualification from Story 4.1's merge gate to RQ-4.1 before release. Valid pinned failed diagnostics may satisfy development evidence integrity under the explicit decision; malformed evidence still fails, strict native diagnostics still fail over budget, and release remains blocked. No functional, security, accessibility, or other release acceptance is waived.

- [x] Task 1 — TEA ATDD freeze before production changes (AC: 1–5; E3-A5/E3-A6).
  - [x] Create the Epic 4 test design with the full per-story screen-reader matrix before the first 4.1 RED. For 4.1, pin single-row exposure, Verdict word, optional-Origin phrasing, no duplicate child focus, whole-row button semantics, and entry-ID-only navigation.
  - [x] Add RED witnesses for exact SQL ordering/ties, projection/date/name cases, focus re-read, virtualized row rendering/navigation/a11y, one-query/no-per-row-I/O, and the ≥500-row performance gate. Execute the scaffold at least once through the appropriate wrapper/probe and record positive discovered-test counts plus the named REDs; committed-but-never-run is not a freeze receipt.
- [x] Task 2 — Add the typed batched Catalog repository seam (AC: 1, 5).
  - [x] Add a co-located read module under `apps/mobile/src/data/` that projects only row-needed columns from `entries` and executes exactly one parameterless `SELECT ... ORDER BY activity_at DESC, logged_at DESC, id ASC`; screens never issue raw SQL or query Drizzle directly.
  - [x] Define/validate the row boundary explicitly (`id`, `type`, optional identity facts/Origin, `verdict`, `logged_at`, `activity_at`). Keep the read seam read-only and deterministic; do not add schema, migration, write, pagination, search, or filter behavior.
- [x] Task 3 — Build the display-ready row projection (AC: 2, 3).
  - [x] Reuse `deriveEntryName` from `@forgetfuldrinker/domain`; supply the externalized fallback template and a Catalog display label for every current Spirit Type id. Keep capture's `Other (+)` affordance out of read mode; preserve unknown/retired ids verbatim.
  - [x] Format stored UTC timestamps at render/projection time with deterministic EN Catalog forms: visible abbreviated month (`30 Jul`), accessible full month (`30 July`). Join optional meta/a11y facts without empty punctuation. Reuse the locked Verdict vocabulary/icons; do not create synonyms or persist presentation fields.
- [x] Task 4 — Replace the Catalog placeholder's populated body (AC: 3, 4, 5).
  - [x] Replace the route's `ScrollView` with one `FlatList`, a typed ref, stable `keyExtractor`, a page-local lightweight composite row, token-based full-width spacing, and flush hairline separators. Names wrap; never truncate solely to force a fixed row height.
  - [x] Load once per screen focus with a stale-result guard. Keep the existing focused registration/unregistration, but route active-tab top-scroll to `scrollToOffset({ offset: 0 })`. Preserve the group-owned chrome and Settings/Log/Palate behavior; make the group heading `Your Record` on Catalog through externalized copy.
  - [x] Route row press to the existing detail doorway using only `id`; preserve the current detail placeholder until Stories 4.5–4.6 replace it.
- [x] Task 5 — Wire the existing volume/performance handoff (AC: 5).
  - [x] Consume `generateCatalogFixture`/`censusCatalogFixture` and `installFrameTimingHook`/`judgeFps` from `@forgetfuldrinker/test-utils`; adapt fixture records deterministically to valid entry rows without changing or copying those helpers.
  - [x] Measure the real virtualized list at ≥500 rows in the existing harness, store machine-readable evidence, and add the CI regression arm. Tune `FlatList` batching/window props only from recorded measurements. Use `getItemLayout` only if rows are demonstrably fixed height; the project-wide wrap-never-truncate rule otherwise forbids a false fixed-height assumption.
- [x] Task 6 — Verify and complete records (AC: 1–5).
  - [x] L1: query recording double + pure row projection/date/name/type/verdict edge matrix. L2: real Catalog route with mocked batched seam, focus refresh, list/ref scroll, row anatomy, single a11y exposure, ID-only navigation, no long-press/swipe/plain-map/nested-scroll behavior. L3: real migrated SQLite ordering across all tie levels and one-query census. L4/device: measured ≥500 row frame series through the Story 2.6 judge, plus a planted over-budget/invalid-evidence regression that makes the gate fail.
  - [x] Run only `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, the targeted `@forgetfuldrinker/test-utils` lane through `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/test-utils` when touched, and `scripts/dev/test-integration.sh`; require positive test/task counters. Escalate once with `VERBOSE=1` on the same wrapper when the capped failure digest lacks root cause.
  - [x] Run the DOX pass and preserve one truthful Completion Notes List and File List. Native performance or assistive-technology gaps remain named pending/no-claim evidence; representative ARM cold-start qualification remains the independent publication gate.

## Dev Notes

### Decisions and Guardrails

- **Read contract.** Prefer a narrow `readCatalogRows(query)` seam beside `entry-read.ts`; one call returns the whole v1 Record in authoritative SQL order. The screen owns display projection and rendering, while the data seam owns neither copy nor React Native. Do not sort only in JavaScript: the repository order must be proven independently, and the UI must preserve it unchanged.
- **Focus is the freshness boundary.** Story 3.9 navigates to the already-mounted Catalog tab after commit. A mount-only read can leave the placeholder/stale list visible, so the populated Catalog read must be focus-triggered. This also composes with AD-13's future edit-return re-read contract without implementing edit now.
- **Naming contract.** Call `deriveEntryName({ typeLabel, fallbackTemplate: strings.entryNameFallback, nameOverride, distillery, expression })`. Never call it with the stored type id when a display label exists; never add a blank-type fallback (Story 3.9 guarantees `other` for verdict-only capture). `name_override` remains read input, not a separate stored display-name column.
- **Date contract.** `activity_at` decides order only. `logged_at` supplies both visible and spoken date variants and never changes after edit. Pin UTC explicitly so device timezone cannot move the calendar day. Catalog form omits the year per the canonical 2.1 page spec; Entry Detail's later `Logged 30 Jul 2026` format is a different surface.
- **Sparse row contract.** Origin is optional. Build visible and spoken sequences from present values; do not render placeholders, empty furniture, doubled separators, `null`, or `undefined`. Type and logged date are always present under the current schema/write/restore contracts.
- **Composite row stays page-local.** UX-DR9 explicitly defers promotion until second use. It may be a private memoized component within the Catalog implementation, but it does not enter `packages/ui-native` and must contain no per-row store access, async effect, image, or heavy computation.
- **Virtualization without false optimization.** React Native 0.86.2 is already pinned, so use its built-in `FlatList`; do not add FlashList. Official RN guidance supports stable keys, light/memoized rows, measured batch/window tuning, and `getItemLayout` only for known fixed-size items. Since display names wrap and never truncate, do not claim fixed height unless the rendered contract proves it.
- **Header ownership.** `apps/mobile/app/(tabs)/_layout.tsx` owns home chrome and currently always passes `strings.appHeading`. Add Catalog-specific externalized `Your Record` selection there; the Catalog route must continue importing neither `GlobalHeader` nor `BottomBar`. Preserve the static chrome-placement and sole-Settings-door tests.
- **Interim states are not FR-17.** Story 4.4 owns final empty, no-results, read-error, retry, query continuity, and scroll restoration. 4.1 still must catch read rejection and avoid stale async writes/unhandled promises, but it must not invent future copy or claim those states complete.
- **Evidence honesty.** A Jest tree proving `FlatList` exists is not 60 fps evidence. A synthetic frame series only proves the judge. The performance claim requires machine-produced timing from the actual ≥500-row virtualized screen; missing device/harness prerequisites remain named red/pending.
- **No scope drift.** No search field/filter row, query state, final empty/error UX, pull-to-refresh, pagination, new sort choice, row actions, network layer, telemetry, or dependency upgrade. All visible and accessible copy stays in `apps/mobile/src/strings/en.ts`; shared packages remain copy-free.

### Existing Files and Change Seams

| Path | Current state | Change / preserve |
|---|---|---|
| `apps/mobile/app/(tabs)/catalog.tsx` | Story 2.4 placeholder inside a `ScrollView`; focus registers `scrollTo({ y: 0 })`. | Replace the populated body with one `FlatList`; focus-read once; keep registry lifecycle and route-level no-chrome invariant. |
| `apps/mobile/app/(tabs)/catalog.render.test.tsx` | Proves placeholder and no route-owned chrome only. | Re-pin deliberately to populated 4.1 behavior; retain the no-chrome assertion rather than weakening/removing it. |
| `apps/mobile/app/(tabs)/_layout.tsx` | Sole home `GlobalHeader`/`BottomBar` owner; fixed `appHeading`; Settings dedupe and tab routing proven. | Add Catalog's externalized `Your Record` heading selection only; preserve all navigation/chrome mechanics. |
| `apps/mobile/src/navigation/scroll-registry.ts` | Stable focus-owned callback registry for active-tab top-scroll. | Reuse unchanged unless typing alone requires an additive ref shape; stale callbacks must remain impossible. |
| `apps/mobile/src/data/runtime-access.ts` | `createStoreQuery()` wraps the one booted long-lived connection in the injectable `RowQuery` shape. | Reuse; no second connection and no query from each row. |
| `apps/mobile/src/data/schema.ts` | `entries` has every required read column and timestamp contract. | Consume unchanged; no migration/index is required for v1 volume unless measured evidence proves otherwise. |
| `apps/mobile/src/data/entry-read.ts` | ID-only single-row SELECT seam for the existing detail doorway. | Preserve; add a sibling Catalog list seam rather than overloading the detail contract. |
| `packages/domain/src/entry-name.ts` | Pure public identity precedence with caller-owned display label/fallback. | Reuse unchanged for every Catalog row. |
| `packages/domain/src/verdict.ts` | Locked runtime vocabulary `Disliked · Fine · Liked · Loved`. | Reuse unchanged; page maps the locked icons and spoken word. |
| `apps/mobile/src/strings/en.ts` | Typed externalized copy, including `entryNameFallback`; Catalog still has placeholder copy only. | Add Catalog title/type-display/a11y cells as needed; do not mutate frozen unrelated copy. |
| `packages/test-utils/src/catalog-fixture.ts` | Deterministic seeded generator, default 512, non-vacuous census; forward-consumer pin for E4. | Consume unchanged and adapt into valid entry rows in the 4.1 harness. |
| `packages/test-utils/src/frame-timing.ts` + `perf-scaffold.ts` | Frame buffer plus closed `FPS_FRAME_BUDGET_MS`/judge; invalid/empty/exact-boundary evidence fails. | Import from public entry; never re-derive, copy, or weaken thresholds/exclusion rules. |
| `apps/mobile/src/data/entry-write.ts` | Capture sets `logged_at === activity_at` once and saves `other` when type unset. | Unchanged; this is the producer contract 4.1 proves end-to-end. |

### ATDD Artifacts

- Checklist and executed RED receipt: `_bmad-output/test-artifacts/atdd-checklist-4-1-activity-ordered-catalog-listing.md`
- Node/SQLite/static scaffolds: `apps/mobile/src/data/catalog-read.atdd.test.ts`
- Component/instrumentation scaffolds: `apps/mobile/app/(tabs)/catalog.render.test.tsx`
- Frozen pre-scaffold HEAD: `af96a69fd7ab8a5903b2b81ef73ba877f07fa71e`

Suggested new paths: `apps/mobile/src/data/catalog-read.ts` + focused Node tests; if pure display projection needs its own file, place it under `apps/mobile/src/catalog/` (never under `app/`, where Expo Router treats files as routes). Keep the composite row private/page-local.

### Previous Story Intelligence

- Story 3.9's successful save navigates to `/(tabs)/catalog` only after the Saved morph settles; the Catalog tab may already be mounted. Focus re-read, not mount-only state, is required for the new row to appear.
- Every 3.9 entry has a nonblank stored type: verdict-only saves normalize to the sanctioned `other` id. 4.1 must not introduce a blank-type special case; it must translate `other` to a display-ready label before calling `deriveEntryName`.
- Capture stores raw type/origin/value ids and never stores display names. 4.1 is the first full list consumer and must preserve the read-time naming boundary.
- Epic 3's dominant review defect class was accessibility timing/exposure. E3-A6 therefore requires the complete Epic 4 screen-reader matrix before 4.1's first RED, and E3-A5 requires executing the scaffold before it counts as frozen.
- The 2026-09-07 consolidated device pass restored the owned Maestro bridge and proved capture/J6/smoke on `Pixel_9_Pro_XL_015` at `emulator-5554`; reuse the owned-device contract for performance evidence without claiming representative-ARM publication qualification.
- Recent commits after 3.9 are evidence/dependency maintenance, not alternative Catalog patterns. Implement from current source and the authoritative 4.1 contracts, not stale snippets.

### Testing Requirements

- **L1 data/projection:** recording query proves one SELECT, exact projected columns, zero params, exact three-key order, no write token; projection covers all ten active type ids, `other`, an unknown retired id, name precedence/fallback, absent Origin, every Verdict/icon, UTC boundary dates, malformed row rejection, and stable input-order preservation.
- **L2 render:** mock the batched seam with ≥3 deliberately unsorted-looking rows already returned in authoritative order; prove `FlatList`, stable IDs, full-width hairline rows, visible anatomy, one accessible label/role per row, icon+word parity, ID-only route handoff, focus re-read, stale-result suppression, and `scrollToOffset(0)` on active-tab callback. Preserve the existing no-route-owned-chrome arm.
- **L3 real SQLite:** migrate a test database, insert rows covering distinct activity times, tied activity with distinct logged times, and full ties resolved by ascending ID; assert selected SQL values/types and order. Verify exactly one batched query and no per-row reads. Capture insertion should appear first without reading or displaying `activity_at`.
- **L4 performance/device:** deterministic seed and ≥500 corpus census; actual Catalog render/scroll frame timings; existing full-series judge and strict threshold; recorded target/corpus/frame/exclusion/mean/budget fields; planted over-budget, empty, NaN/negative, and threshold-equality evidence must fail. Component simulation is not native scroll proof.
- **Regression:** existing shell route/chrome/tab-top-scroll, Story 3.7 naming, Story 3.9 post-save landing, externalized strings, import boundaries, token styling, offline/network ban, and data/store suites remain green. Do not weaken Story 2.4 placeholder-era assertions silently; re-pin them with an explicit 4.1 reason.

### Architecture and Technical Context

- AD-12 is authoritative for order and timestamp meaning; AD-13 supplies the tab/detail/focus contracts; AD-14 requires virtualization, one long-lived connection, batched reads, and no per-row I/O.
- The system is a local-first layered monolith: UI → data/domain. Screens call the repository/read seam and the public domain entry point; they do not query Drizzle, persist presentation fields, or import deep package paths.
- Pinned runtime stack for this story: Expo SDK 57.0.12, React Native 0.86.2, Expo Router 57.0.12, expo-sqlite 57.0.1, Drizzle ORM 0.45.2, React 19.2.3. No upgrade or new dependency is needed.
- Official React Native `FlatList` guidance: it is a `PureComponent`; use stable `keyExtractor`/data identity, light memoized rows, and measured configuration. `getItemLayout` is valid only when item dimensions are known, and batch/window choices trade responsiveness against blank areas.

### References

- [Source: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` — Epic 4 goal/dependencies, lines 279–285; Story 4.1, lines 878–904]
- [Source: `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md` — FR-13, lines 252–265; FR-18, lines 304–321; NFR-11/12/14, lines 680–688]
- [Source: `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md` — AD-12, lines 131–135; AD-13, lines 137–141; AD-14, lines 143–147; consistency conventions, lines 149–160; capability map, lines 260–269]
- [Source: `design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md` — layout/row spec, lines 41–70 and 229–250; states, lines 330–354; technical notes, lines 369–377]
- [Source: `design-artifacts/D-Design-System/00-design-system.md` — token scales, color rules, space-zero list-row pattern, and composite-row extraction status]
- [Source: `_bmad-output/initiative-forgetfuldrinker/ux-wds-bridge/DESIGN.md` + `EXPERIENCE.md` — Catalog visual/component and interaction/a11y summary]
- [Source: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-verdict-as-save-write-failure-handling-plan.md` — save producer, navigation, nonblank type, and evidence boundaries]
- [Source: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/epic-capture-log-a-pour-between-sips-retrospective.md` — Epic 4 preview and E3-A5/E3-A6 kickoff obligations]
- [Source: `packages/test-utils/src/catalog-fixture.ts` + `frame-timing.ts` + `perf-scaffold.ts` — E4 forward-consumer fixture/timing/judge contracts]
- [Source: `apps/mobile/app/(tabs)/catalog.tsx`, `(tabs)/_layout.tsx`, `src/data/runtime-access.ts`, `src/data/schema.ts`, `src/data/entry-read.ts`, `src/strings/en.ts`, `packages/domain/src/entry-name.ts`, `packages/domain/src/verdict.ts` — current implementation seams]
- [Source: React Native 0.86-compatible official docs — `https://reactnative.dev/docs/flatlist` and `https://reactnative.dev/docs/optimizing-flatlist-configuration`]

## Dev Agent Record

### Agent Model Used

Codex child agent (`bmad-create-story`), frozen route `primary-high = gpt-5.6-sol high` — 2026-09-08.

Codex child agent (`bmad-testarch-atdd`), frozen route `primary-high = gpt-5.6-sol high` — 2026-09-08.

Codex child agent (`bmad-dev-story`), frozen route `primary-high = gpt-5.6-sol high` — 2026-09-08.

### Debug Log References

- `_bmad-output/test-artifacts/atdd-checklist-4-1-activity-ordered-catalog-listing.md` — 14/14 named active REDs, wrapper counts, and expected failure reasons.
- `scripts/dev/test-unit.sh --filter=mobile` — 324/324 green after implementation.
- `scripts/dev/test-unit.sh --render --filter=mobile` — 31/31 suites and 303/303 tests green after implementation.
- `scripts/dev/test-integration.sh` — all code-quality gates green; terminal device arm halted fail-closed because `emulator-5554` reported AVD `unknown` instead of `Pixel_9_Pro_XL_015`.
- `scripts/dev/test-e2e.sh smoke` — `PRECONDITION-MISSING`: the local Maestro ADB bridge did not expose `Pixel_9_Pro_XL_015` at `emulator-5554`; no device mutation occurred.
- `_bmad-output/test-artifacts/automation-summary-4-1-activity-ordered-catalog-listing.md` — the initial post-implementation automation pass strengthened direct component assertions without changing the native/ADB evidence state.
- Remediation wave 1 exact candidate `25c4d3b9ee8cdef454a449df49a80ff82463a6fc`: mobile Node 326/326 and render 31 suites / 303 tests green; 13/13 integration code gates plus adb connectivity green before the pre-existing missing `.opencode/commands` materialization halted the wrapper. Native smoke/shell/performance remained `PRECONDITION-MISSING` on the unavailable assigned bridge; Epic-3 capture named unavailable Metro port 8015.
- Remediation wave 2 exact candidate `eb28ecf12487a03cd0a452f7d57321ff52ada2dc`: mobile Node 327/327 and render 31 suites / 304 tests green; 13/13 integration code gates plus adb connectivity green before the pre-existing missing `.opencode/commands` materialization halted the wrapper. The unexecuted integration tail is not claimed green; native Catalog performance remains `PRECONDITION-MISSING` because Metro port 8015 is unavailable.
- Remediation wave 3: the C2 generator contract evaluated RED as `0:2:0`, then GREEN as `1:2:2`; shell syntax and `test-project-android-isolation.sh` passed through the token-capped harness. The integration wrapper again passed 13/13 code gates plus adb connectivity before the pre-existing missing `.opencode/commands` materialization halted it. `scripts/dev/test-e2e.sh shell-arms` retained `PRECONDITION-MISSING` because Metro was unavailable through host port 8015; no native result is claimed.
- Remediation wave 4: the ordered C2 checkpoint contract evaluated RED as `1:0:0:2:2`, then GREEN as `1:1:1:0:0`; its duplicate-first/delete-second mutant retained the retired aggregate contract `1:2:2` but was rejected by the new state machine. Shell syntax plus the targeted isolation, consistency, CI-structure, cold-start-budget, and Catalog-performance guards passed through the token-capped harness. The integration wrapper passed 13/13 code gates plus adb connectivity before the pre-existing missing `.opencode/commands` materialization halted it; native evidence remains `PRECONDITION-MISSING`.
- Remediation wave 5: the C2 source contract passed as `1:1:1:1:1:1:1:1:0:0`, binding the ordered Discard return → Palate body → Catalog re-entry → Settings body → Back return chain. Three deletion mutants and two adjacent-step misordering mutants were rejected by the targeted capped isolation guard. The integration wrapper passed 13/13 code gates plus adb connectivity before the pre-existing missing `.opencode/commands` materialization halted it; native C2 was not executed and no native route or accessibility claim is made.
- Remediation wave 6: source security 30/30, supply-chain ratchet, unit 405/405, render 31 suites / 304 tests, and quality 19/19 passed after pinning the first fixed js-yaml 3.x/4.x and csv-parse releases. `pnpm audit` reports no actionable advisory. The integration wrapper passed its first 18 named arms, then correctly halted because its clean scratch branch is based on vulnerable `main` and therefore cannot pass the newly published dependency audit until this remediation lands; no planted arm or full-integration green is claimed.
- Remediation wave 7: OpenVEX revision 2 advances the document issue timestamp for wave 6's lock binding while preserving both unchanged vulnerability statements' inherited September 5 timestamp. The focused source-security suite passes 30/30 with exact revision metadata assertions.
- Remediation wave 8 exact evidence source `f81eb21d77b7346fa75a6e618ea8fda8d9eeaf57`: Maestro 2.10.0 accepted the corrected `extendedWaitUntil.visible.id` selector, seeded and reread 512 entries on `Pixel_9_Pro_XL_015` at `emulator-5554`, and exported 13 native frame durations averaging 16.306784615422096 ms against the strict 16.666666666666668 ms budget. The targeted E2E wrapper passed; the integration wrapper passed the Catalog gate and its preceding arms, then halted on an unrelated clean-scratch `ci.yml` failure before planted CI probes.

### Implementation Plan

- Land the validated one-query data seam and display projection first, then compose the page-local virtualized row/focus lifecycle, and finally bind the existing fixture/frame judge into a three-state evidence receipt.

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created.
- Auto-discovery selected the first backlog story and activated Epic 4; no production code was implemented.
- Checklist validation incorporated current code seams, prior-story/retro learning, UX/architecture sources, test-layer boundaries, and the Story 2.6 performance handoff.
- ATDD froze and executed all 14 planned Story 4.1 cases: 7 Node/SQLite/static and 7 component/instrumentation cases, each red for missing Catalog behavior with positive discovered counts.
- Implemented one validated activity-ordered Catalog query, UTC/name/type/Verdict projection, and a virtualized single-doorway row without schema, dependency, search, filter, or final-state scope drift.
- Catalog now re-reads once per focus, suppresses stale results, composes active-tab offset scrolling with the existing registry, and uses the group-owned externalized `Your Record` heading.
- Bound the deterministic 512-entry fixture and public frame hook/judge into a fail-closed receipt; planted threshold/invalid-evidence controls run in the CI unit lane.
- Native frame capture was initially `PRECONDITION-MISSING` because the assigned target was unavailable. The restored target now provides complete failing performance evidence through wave 10; assistive-technology and representative ARM cold-start qualification remain independently pending, with no native 60 fps or spoken-output claim.
- DOX pass updated the root Catalog listing contract; no child index changed because no durable child boundary was introduced.
- Initial post-implementation automation strengthened `4.1-C01`–`C03` for separator/wrapping configuration, exact platform target floors, decorative descendants, resolved-late read suppression, and stale registry cleanup; the render lane remains green.
- Remediation wave 1 closed all seven consolidated obligations: owned native seed/scroll/frame-export/gate path; real same-runtime cross-mount evidence; exact-candidate receipts; validated Origin slug-to-label projection; current device assertions; own-property-safe type lookup; and complete SQLite tie plus production writer-reader coverage.
- Wave 1 initially retained a zero-frame receipt for the unavailable assigned target/bridge. The final wave-10 receipt supersedes that precondition state with three complete failing native trials; no native 60 fps, spoken-output, or representative-ARM claim is made.
- Step 10 closeout reconciled the story File List against every path changed since `baseline_commit`; four existing Story 4.1 strategy/design artifacts were restored to the record with no implementation-byte change.
- Remediation wave 2 made native readiness deterministic after the authorized 512-row seed and reread, made seeding empty-store-only without delete behavior, bound receipts to reachable byte-equivalent evidence paths with planted stale/record-only controls, and corrected device-flow evidence wording so static assertions are not presented as native executions.
- Remediation wave 3 corrected the generated C2 airplane walk to use the current `Discard entry` control and added a deterministic source-level tripwire requiring its two downstream `Your Record` assertions.
- Remediation wave 4 bound those assertions to distinct ordered checkpoints: exactly one after Discard-before-Palate and exactly one after Settings-to-Back. A duplicate-checkpoint mutant proves the retired aggregate count could miss the defect, while the runner header now describes the current controls and checkpoints.
- Remediation wave 5 closed TQ-4.1-02 / ET-4.1-C2-01 by extending the static C2 state machine across the Palate body assertion, Catalog tap, and Settings body assertion in their executable order; deletion and misordering controls prove the added bindings fail closed without changing the C2 runner.
- Wave 2's DOX pass updated the root Catalog performance contract; no child index or child DOX changed because the existing ownership boundary is unchanged.
- Wave 3's DOX pass left the root and child documents unchanged because the repair enforces the already-recorded discard and device-flow contracts without changing ownership, structure, or operating rules.
- Wave 4's DOX pass left the root and child documents unchanged because the state-machine guard and header correction enforce existing discard/evidence contracts without changing ownership, structure, or operating rules.
- Wave 6 closed GHSA-2883-xcg3-v3hh and GHSA-8cw4-87c7-c6xx with exact transitive overrides, frozen-lock evidence, attack-path regressions, and ordinary BMAD resolution checks. The DOX pass updated the root dependency contract, the security child ownership index, and CI operations documentation.
- Wave 7 closed the OpenVEX revision-integrity finding by advancing document metadata, preserving inherited statement timing, and pinning both in the existing source-security regression. The security child DOX now makes that revision rule durable.
- Wave 8 closed the native receipt blocker with the Maestro selector shape documented by the current command schema, added a planted direct-`id` mutation guard to the CI gate, and produced an honest 512-row x86_64 native PASS receipt. The root and child DOX remain unchanged because this repair enforces the existing Catalog performance contract without changing ownership, workflow, or evidence semantics; representative-ARM and assistive-technology claims remain pending.
- Remediation wave 9 invalidated wave 8's unstable 6–13-callback sample, replaced it with three independently judged Android whole-series trials, and preserved every failed/precondition result in `_bmad-output/test-artifacts/catalog-performance-stability-story-4-1.md`. Product tuning serialized row refills, prepared a bounded look-ahead window, and removed clipped-view churn; the canonical 499-task build remained green. Final device runs still fail strictly (11/10/11 intervals at `21.212120363636355` / `21.666665799999997` / `21.21262463636364 ms`; aggregate 32 at `21.354339156250006 ms`), so no stable 60 fps claim or merge authorization is recorded. The DOX pass updated the root Catalog evidence workflow; no child boundary/index changed.
- Final remediation wave 10 committed stable `FlatList` callback identities and regression C08 at `c3d6457d83b9343f47da29e16523ec1b89fc8728`. Post-rebuild mobile Node `327/327`, render `31` suites / `305` tests, lint/typecheck `2/2`, and canonical Android assembly `499` tasks passed after recovering a zero-byte generated native cache. Three independent whole-series native trials failed: `10/14/10` intervals at `25.000553699999998` / `17.856349142857137` / `26.666665599999998 ms`; aggregate `34` at `22.54885532352941 ms`, zero exclusions. AC5 remains open and the tenth-wave limit terminates the loop without merge. Root DOX records callback stability; child docs/indexes remain unchanged because ownership and boundaries did not change.
- Wave 10's targeted capped Catalog guard is RED for the committed over-budget receipt plus an existing planted-case diagnostic mismatch (`upward fling` expected versus `UP fling` emitted). No integration-green result or further remediation is claimed.
- Approved course correction, 2026-09-13: the founder moved performance qualification to open pre-release blocker RQ-4.1 and authorized merge after other checks pass. This supersedes only the historical no-merge decision above, not its failed results. PR #640 retains the observer repair, restores paused-workflow test paths, separates immutable failed evidence from fresh diagnostics, and keeps release fail-closed. Current close evidence is `story-4-1-approved-close-2026-09-13.md`; native spoken-output and representative ARM obligations remain unchanged.

### File List

- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-activity-ordered-catalog-listing-plan.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml`
- `_bmad-output/test-artifacts/atdd-checklist-4-1-activity-ordered-catalog-listing.md`
- `_bmad-output/test-artifacts/test-design-epic-4.md`
- `_bmad-output/test-artifacts/test-design-progress-epic-4.md`
- `_bmad-output/test-artifacts/test-design-progress-story-4-1-activity-ordered-catalog-listing.md`
- `_bmad-output/test-artifacts/test-design/test-design-story-4-1-activity-ordered-catalog-listing.md`
- `apps/mobile/src/data/catalog-read.atdd.test.ts`
- `apps/mobile/app/(tabs)/catalog.render.test.tsx`
- `AGENTS.md`
- `_bmad-output/test-artifacts/catalog-performance-story-4-1.json`
- `apps/mobile/app/(tabs)/_layout.render.test.tsx`
- `apps/mobile/app/(tabs)/_layout.tsx`
- `apps/mobile/app/(tabs)/catalog.tsx`
- `apps/mobile/src/__mocks__/expo-router.ts`
- `apps/mobile/src/data/catalog-read.ts`
- `apps/mobile/src/strings/en.ts`
- `_bmad-output/test-artifacts/automation-summary-4-1-activity-ordered-catalog-listing.md`
- `.github/workflows-disabled/ci.yml`
- `.maestro/catalog-performance.yaml`
- `.maestro/catalog-performance-scroll.yaml`
- `.maestro/epic3-capture-budget.yaml`
- `.maestro/shell-smoke.yaml`
- `apps/mobile/src/data/catalog-performance-device.ts`
- `apps/mobile/src/data/origin-options.atdd.test.ts`
- `apps/mobile/src/data/origin-options.ts`
- `apps/mobile/app/log/new.tsx`
- `scripts/dev/test-e2e.sh`
- `scripts/e2e/run-catalog-performance-arm.sh`
- `scripts/e2e/lib/parse-android-framestats.mjs`
- `scripts/e2e/run-shell-cold-start-arms.sh`
- `scripts/tests/test-project-android-isolation.sh`
- `scripts/gates/check-catalog-performance.sh`
- `scripts/gates/lib/check-catalog-performance.mjs`
- `scripts/tests/test-check-catalog-performance.sh`
- `_bmad-output/test-artifacts/catalog-performance-stability-story-4-1.md`
- `apps/mobile/src/navigation/wiring-lockfile.test.ts`
- `docs/ci-cd.md`
- `pnpm-lock.yaml`
- `pnpm-workspace.yaml`
- `scripts/tests/source-security-regression.test.cjs`
- `scripts/tests/test-supply-chain-ratchet.sh`
- `security/AGENTS.md`
- `security/dependency-change-story4-1-wave6.json`
- `security/project015.openvex.json`
- `.github/workflows-disabled/release.yml`
- `docs/catalog-performance-release-requirement.json`
- `docs/catalog-performance-release-requirement.md`
- `_bmad-output/initiative-forgetfuldrinker/sprint-change-proposal-2026-09-13/sprint-change-proposal-2026-09-13.md`
- `_bmad-output/test-artifacts/story-4-1-approved-close-2026-09-13.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`
- `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md`
- `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md`
- `_bmad-output/project-context.md`
- `apps/mobile/src/navigation/wiring-consumers.test.ts`
- `apps/mobile/src/navigation/wiring-taxonomy-gate.test.ts`
- `scripts/e2e/lib/catalog-native-markers.sh`
- `scripts/tests/test-catalog-native-markers.sh`
- `scripts/tests/test-catalog-performance-receipt-isolation.sh`
- `scripts/tests/test-cold-start-fresh-paint.sh`
- `_bmad-output/test-artifacts/story-4-1-close-smoke-2026-09-13.txt`

## Change Log

- 2026-09-13: Founder-approved close through PR #640: performance qualification deferred to open RQ-4.1 without changing the target; independent review clear, Node 405/405, render 305/305, quality 19/19, full integration/security and native functional smoke pass. Fresh-capture repair prevents stale startup evidence. Story/sprint done stamps are committed for merge close; release remains blocked.

- 2026-09-08: Story context created from sprint auto-discovery; Epic 4 activated and Story 4.1 marked ready-for-dev.
- 2026-09-08: Added and executed the 14-case Story 4.1 ATDD RED freeze; production implementation remains pending.
- 2026-09-08: Implemented the activity-ordered virtualized Catalog, completed lower-layer acceptance coverage, and recorded the unavailable native frame target as `PRECONDITION-MISSING`; story moved to review.
- 2026-09-08: Completed the initial post-implementation automation pass by tightening direct component evidence; native/ADB evidence remains `PRECONDITION-MISSING`.
- 2026-09-08: Remediation wave 1 closed all seven HIGH/MEDIUM review obligations at exact implementation candidate `25c4d3b9ee8cdef454a449df49a80ff82463a6fc`; native performance remains `PRECONDITION-MISSING` with no compliance claim.
- 2026-09-08: Step 10 record audit reconciled the File List to the baseline diff; implementation and native evidence dispositions are unchanged.
- 2026-09-08: Remediation wave 2 closed CR-4.1-04, CR-4.1-05/TRC-4.1-01, MD-4.1-04, and A11Y-4.1-03 at exact implementation candidate `eb28ecf12487a03cd0a452f7d57321ff52ada2dc`; INT-4.1-01 remains an advisory and native performance remains `PRECONDITION-MISSING` with no compliance claim.
- 2026-09-08: Remediation wave 3 corrected the incomplete A11Y-4.1-03 C2 route by targeting `Discard entry` and pinning both downstream `Your Record` assertions; native shell execution remains `PRECONDITION-MISSING` on unavailable Metro port 8015.
- 2026-09-08: Remediation wave 4 closed TQ-4.1-01 and DOC-4.1-01 with ordered C2 checkpoint validation, a duplicate-checkpoint mutation control, and current runner contract wording; native evidence remains `PRECONDITION-MISSING` with no compliance claim.
- 2026-09-08: Remediation wave 5 closed TQ-4.1-02 / ET-4.1-C2-01 with the complete ordered C2 static route contract and deletion/misordering mutation controls; the executable C2 flow is unchanged and no native result is claimed.
- 2026-09-10: Remediation wave 6 closed the new js-yaml and csv-parse advisories with fixed-release overrides, bound lock/security evidence, and exploit plus compatibility regressions; targeted/unit/render validation is green, while the clean-main scratch integration arm remains expected-red until the mitigation lands.
- 2026-09-10: Remediation wave 7 advanced the changed OpenVEX document to revision 2 with a new issue timestamp, preserved the original inherited statement timestamps, and added an exact regression guard; source security is 30/30 green.
- 2026-09-10: Remediation wave 8 corrected the Maestro `extendedWaitUntil` selector schema, added a mutation-sensitive flow-shape guard, and recorded a 512-row native x86_64 PASS at 16.306784615422096 ms mean frame time; no representative-ARM or assistive-technology claim is added.
- 2026-09-10: Remediation wave 9 invalidated the unstable JavaScript sample, added native whole-series/census evidence and product virtualization tuning, and failed closed after the final three Android trials remained over budget at a 21.354339156250006 ms aggregate mean; no merge or native 60 fps claim is authorized.
- 2026-09-12: Final remediation wave 10 preserved list callback identities and added C08; lower-layer checks and the rebuilt 499-task APK passed. All three strict native trials failed, with a `22.54885532352941 ms` aggregate mean across `34` intervals. The allowed remediation count is exhausted; story remains `review` and merge is not authorized.


## Original story contract

As Cole,
I want my catalog ordered by what I touched most recently, rendered fast no matter how large it grows,
so that my latest pour is always at the top and scrolling never stutters.

**Requirements grounded:** FR-13 (most-recent-activity-first — create or edit save bumps to top; row anatomy: name, meta `{Type} · {Origin} · {Date}`, verdict icon; displayed date is the original Logged Timestamp; row is one tappable unit to Entry Detail; ties break by Logged Timestamp; 60 fps at 500+ entries, virtualized list) · Timestamps/ordering (ordering `activity_at` desc → `logged_at` desc → `id` asc — AD-12) · Performance engineering rules (virtualized list — FlashList/FlatList, never plain map; batched repository reads; no per-row store access in render paths — AD-14) · NFR-11 (catalog scroll budget — gate wired via the 2.6 harness) · UX-DR9 (composite entry row built page-local until second use).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — ordering, tie-break, row-anatomy, and 60 fps budget tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** entries created by Epic 3
**When** the catalog renders
**Then** entries list most-recent-activity-first (create or edit save bumps to top), ties break `logged_at` desc then `id` asc, each row shows name, meta `{Type} · {Origin} · {Date}` with the original Logged Timestamp as the displayed date, and a verdict icon — and the whole row is one tappable unit to Entry Detail, with no long-press or swipe actions existing on the row
**And** each row's verdict is announced to screen readers as a word from the locked vocabulary in row context (e.g. "Ardbeg Wee Beastie, loved, Scotch, Islay, 30 July") — never as an icon alone (NFR-12)
**And** the list is virtualized (never a plain map), reads are batched with no per-row store access in render, and the composite entry row is page-local (UX-DR9)

**Given** the 500+-entry fixture from 2.6
**When** the scroll performance test runs in the harness
**Then** scrolling holds the 60 fps budget and the CI gate fails on regression

**Founder scheduling amendment (2026-09-13):** Story 4.1 may merge/complete after its other checks pass, with performance qualification tracked as open pre-release blocker **RQ-4.1** in `docs/catalog-performance-release-requirement.json`. The performance target and honest failing evidence remain unchanged; development integrity is distinct from qualification, and release remains blocked. This does not resequence subsequent epics or waive their acceptance requirements.

**Out of scope:** search (4.2), verdict filter (4.3), empty/error states (4.4), Entry Detail body (4.5).
