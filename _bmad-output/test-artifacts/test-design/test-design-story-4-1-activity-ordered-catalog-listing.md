---
runScope: story-delta
runKey: story-4-1-activity-ordered-catalog-listing
workflowStatus: completed
status: planned-not-executed
sourceHead: 19f1d06adac52a3d25308df8b5532f55937a67c2
storySpec: _bmad-output/implementation-artifacts/4-1-activity-ordered-catalog-listing.md
storySpecSha256: c99338138bdd3b3c9f16ea7052b997c7cb8966c3eebf6e2de0cc53e1fbf00aa8
epicStrategy: _bmad-output/test-artifacts/test-design-epic-4.md
epicStrategySha256: 23fd4181eebaa8d832ba84839c714d03b80d0b0b4ff3d17cd9c0096ecf1fe6b4
specialistTags: [migration-data, accessibility, infrastructure]
acceptanceTestCount: 14
acceptanceInventory: [4.1-U01, 4.1-U02, 4.1-U03, 4.1-I01, 4.1-I02, 4.1-C01, 4.1-C02, 4.1-C03, 4.1-C04, 4.1-C05, 4.1-C06, 4.1-P01, 4.1-B01, 4.1-G01]
---
# Story 4.1 Test Brief — Activity-Ordered Catalog Listing

Inputs are the story specification and Epic 4 strategy bound by the hashes above. This delta elaborates the shared `4.1-UNIT-001/002`, `4.1-INT-001`, `4.1-COMP-001/002`, `4.1-E2E-001`, `E4-REG-001`, and `E4-EVIDENCE-001` families without weakening them. Every case is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict.

Story 4.1 owns the populated Catalog only: one batched ordered read, display-ready row projection, one page-local accessible row, ID-only detail navigation, focus refresh, current-list top-scroll, virtualization, and measured ≥500-row performance. It changes no schema, migration, write path, shared package API, network surface, search/filter/state contract, or detail/edit behavior.

## Risks and boundaries

Probability and impact use the Epic 4 scale (1–3); score = P×I. DEV + TEA own mitigations before story review.

| Risk | Category | P×I | Planned mitigation and boundary |
|---|---|---:|---|
| R41-1: query order/tie semantics drift, or `activity_at` becomes display data | E4-R01 / DATA | 3×3=9 | U01, U03, I01: independently pin exact SQL, every tie level/restored rows, UTC logged-date display, and negative `activity_at` inventory. Score 9 blocks story close until green. |
| R41-2: a row is duplicated for assistive technology, loses the Verdict word, exposes false controls, or clips its target/content | E4-R03 / BUS | 3×2=6 | C01/C02: one whole-row button/exposure, complete present-value label, decorative descendants, ≥44pt/48dp target, wrapping, and native AT obligation. |
| R41-3: the 500+ Catalog stutters, is not virtualized, or performs per-row I/O | E4-R04 / PERF | 3×2=6 | I02, C01, P01, B01: one-read census, real `FlatList`, deterministic ≥500 corpus, strict shared judge, actual-screen frames, and planted/invalid controls. |
| R41-4: focus races or process-lifetime state leave stale rows/callbacks after remount | E4-R08 / TECH | 2×2=4 | C03/C04/C05: deferred-result blur/unmount guards and one-boot cross-mount proof over the same module/store runtime; only the current list callback resolves. |
| R41-5: mock/synthetic or incomplete evidence is promoted as native performance/AT proof | E4-R09 / OPS | 2×2=4 | P01/B01: three-state machine receipt; missing device/hook/corpus is `PRECONDITION-MISSING`, never PASS. Component output proves no native scroll or spoken behavior. |
| R41-6: naming, Verdict, copy, styling, or layer ownership drifts | E4-R10 / TECH | 2×2=4 | U02/U03/G01: public domain entry points, locked vocabulary, externalized copy, token/import/chrome gates, and no persisted presentation fields. |
| R41-7: a dependency, network, or telemetry path enters local Catalog browse | E4-R12 / SEC | 1×3=3 | G01: existing dependency/network gates remain green; no new dependency or service surface is permitted. |

Residual boundaries are explicit: native AT and frame evidence remain pending/no-claim until measured on a named target; emulator performance is not representative-ARM cold-start qualification. The story has no numeric Catalog-load threshold beyond the strict frame budget, so none is invented.

## Test levels and seams

- **L1 — Node unit:** recording `RowQuery`, pure row validation/projection, fixed UTC inputs, independent expected column/type/verdict tables, and existing public fixture/judge helpers. No render, SQLite, or native claim.
- **L2 — Jest/RNTL component:** real Catalog route and tabs composition with injected batched reads, router, focus lifecycle, deferred promises, list ref, and three deliberately ordered rows. It proves rendered structure/semantics and handlers, not SQLite order, native scrolling, or spoken output.
- **L3 — real SQLite integration:** isolated migrated `node:sqlite`, exact persisted values/types/order, recording census, and the production query seam. It proves host persistence behavior, not device rendering.
- **L3-mount — same-runtime cross-mount:** required because Story 4.1 touches the boot-scoped `runtime-access` store holder and module-scoped `tabTopScrollRegistry`. One runtime/module instance survives screen A unmount and screen B mount; fresh-runtime-per-test setup is not sufficient evidence.
- **L4 — instrumented device:** the real virtualized Catalog at ≥500 rows through the public frame hook/judge on a named target. Performance uses instrumentation, not a Maestro timing assertion.

## Acceptance criteria to planned tests

| Acceptance criterion | Planned tests | Coverage intent |
|---|---|---|
| AC1 — exact activity order | U01, U03, I01, I02 | SQL contract, all tie/restore branches, one batched read, selected values/types, and `activity_at` never rendered. |
| AC2 — honest display projection | U02, U03, C01 | Name precedence, every type class, sparse Origin, all Verdicts, UTC date forms, malformed boundary, input-order preservation, and visible row anatomy. |
| AC3 — one accessible doorway | C02 | One button/exposure, complete word-form label, decorative descendants, platform target floors, prohibited gestures/actions absent, and route payload exactly `{ id }`. |
| AC4 — focus refresh and chrome | C03, C04, C05, C06, G01 | One read per focus, stale-result suppression, same-runtime remount, current-list scroll-to-top, sole group chrome/heading, and safe interim non-populated outcomes. |
| AC5 — virtualized 500+ performance | U01, I02, C01, P01, B01, G01 | Stable-key `FlatList`, no nested/plain mapped scroll body or per-row I/O, valid ≥500 fixture, strict judge, real-screen receipt, and CI/static regression arm. |

Coverage is 5/5 ACs (100%) and every score-6+ story risk has a planned mitigation. P0/P1 denote risk/business priority, not execution cadence.

## Planned acceptance inventory

| ID | Priority / level | Falsifiable assertion |
|---|---|---|
| 4.1-U01 | P1 / L1 | `readCatalogRows` issues exactly one read-only, zero-parameter statement projecting only `id`, `type`, optional identity/Origin facts, `verdict`, `logged_at`, and `activity_at`, with exact `ORDER BY activity_at DESC, logged_at DESC, id ASC`; no write token or screen-owned SQL. |
| 4.1-U02 | P1 / L1 | Projection preserves repository order and derives names through the public `deriveEntryName` contract across override/distillery/expression/fallback precedence; all ten active types use display labels, `other` is `Other`, and unknown nonblank types remain verbatim. |
| 4.1-U03 | P1 / L1 | Present-value meta/accessible sequences cover absent Origin without empty punctuation, all four locked Verdict word/icon pairs, UTC boundary dates (`30 Jul` / `30 July`), malformed row rejection, and no visible/spoken `activity_at`, `undefined`, or `null`. |
| 4.1-I01 | P0 / L3 | Real migrated SQLite returns distinct activity times descending, activity ties by logged time descending, full ties by ID ascending, and restored historical rows deterministically; selected SQL values/types and the unchanged logged date are asserted. |
| 4.1-I02 | P1 / L3 | A populated read performs one repository call/one SQL statement for all rows and zero per-row DB/file reads; a newly captured row is first under stored timestamps without reading or displaying `activity_at`. |
| 4.1-C01 | P1 / L2 | The populated body is one `FlatList` with stable ID keys, authoritative input order, light page-local rows, full-width hairline separators, token styling, and wrapping names; no nested `ScrollView`, array-map body, per-row effect/I/O, or unjustified fixed-height `getItemLayout`. |
| 4.1-C02 | P1 / L2 | Each row is exactly one button/exposure with ≥44pt/48dp target and label `name, Verdict word, type, [Origin,] spoken logged date`; descendants/icon are not focus targets; press forwards only the ID to `/entry/[id]`; long-press, swipe, inline action, and external link are absent. |
| 4.1-C03 | P1 / L2 | Each focus starts exactly one read; the newest focused result wins; reads resolving after blur/unmount cannot update state or raise an unhandled rejection. |
| 4.1-C04 | P1 / L3-mount | In one boot, mount/focus A → defer read/register callback → blur/unmount A → mount/focus B on the same store runtime/module → resolve A then B: A cannot paint or scroll, B reads through the same long-lived connection, only B's callback resolves, and a later B re-focus performs exactly one fresh read. |
| 4.1-C05 | P1 / L2 | Catalog composition exposes externalized `Your Record`; `(tabs)` remains the sole `GlobalHeader`/`BottomBar` owner; active-Catalog reselection invokes current `scrollToOffset({ offset: 0 })` once while inactive-tab selection navigates without scrolling. |
| 4.1-C06 | P1 / L2 | Zero rows and rejected reads produce safe non-crashing interim outcomes without spinner/loading copy, pull-to-refresh, invented Quiet Error/retry copy, stale rows, or unhandled promises; no FR-17 completion claim is made. |
| 4.1-P01 | P1 / L1 | The public Story 2.6 generator is adapted deterministically to ≥500 valid rows and census remains non-vacuous; the unmodified judge accepts only finite nonnegative full-series evidence with mean `< 1000/60 ms`; equality, over-budget, empty, NaN/negative, bad exclusions, and a planted regression fail. |
| 4.1-B01 | P1 / L4 | Actual virtualized Catalog render/scroll produces a machine receipt naming target/platform, corpus count, frame count, explicit exclusions, measured mean, and budget; missing hook/device/corpus is `PRECONDITION-MISSING`, not green. |
| 4.1-G01 | P1 / CI/static | Existing route/chrome/tab-scroll, Story 3.7 naming, Story 3.9 post-save landing, store/data, externalized-string, import, token, dependency, and zero-network/telemetry gates remain green; placeholder-era assertions are deliberately re-pinned, not deleted silently. |

## NFR evidence plan

| NFR | Threshold / requirement | Planned evidence for later assessment |
|---|---|---|
| Performance/scalability | Censused ≥500 rows; mean frame duration strictly `< 1000/60 ms`; one batched read and no per-row I/O | I02 query census, P01 strict controls, B01 actual-screen receipt and CI planted-regression result. |
| Accessibility | One row button/exposure; ≥44pt iOS/48dp Android; word-form Verdict; wrapping content; one scroll container | C01/C02 RNTL census plus named native TalkBack/VoiceOver and scaling receipt or pending/no-claim. |
| Reliability | One read per focus; late results cannot win; current registration/runtime remains correct across mounts | C03 and required C04 same-runtime receipt. |
| Privacy/maintainability | Local-only/no telemetry; public boundaries and copy/tokens preserved; positive discovered test counts | G01 gate/wrapper digest. No project-wide line-coverage target is invented. |

## ATDD handoff

Create the 14 named scaffolds before production changes and execute them at least once. Recommended order: U01–U03 and P01 (pure contracts) → I01/I02 (real migrated SQLite) → C01–C06 including C04 in one runtime → G01 → B01 device/instrumentation. The first receipt records exact HEAD, wrapper/probe, environment, positive discovered suite/test counts, and each named behavioral RED.

Accepted REDs are missing/incorrect Catalog behavior: wrong/missing SQL order, absent projection, placeholder/non-virtualized body, duplicate accessibility targets, forwarded row data, missing focus read/stale result winning, stale callback across remount, or absent/failed strict performance gate. Import, compile, harness, skip, zero-work, or unavailable-device failures are not behavioral RED. A committed scaffold counts as frozen only after execution; a green scaffold with no recorded prior RED is not freeze evidence.

Independent oracles come from the story/epic contracts, schema columns, public Verdict/type inventories, fixed UTC expected strings, and a hand-authored tie table—not solely from production helpers. Real SQLite tests replay the production migration chain and clean up in `finally`; C04 deliberately retains one runtime/module across both mounts; component tests reset all other state, spies, and timers.

## Execution and quality gates

Run all L1–L3/component/static cases in PR validation when under 15 minutes through `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/test-utils` only if that package is touched, and `scripts/dev/test-integration.sh`. Run B01 in the project instrumented device/CI harness; refresh native AT and expensive platform evidence nightly/weekly when required. Use `VERBOSE=1` only on the same wrapper when the capped failure digest lacks root cause.

Exit requires I01 P0 = 100%; P1 ≥95% with no known in-scope acceptance failure; 5/5 AC mapping; all R41-1/2/3 mitigations green; positive wrapper task/suite/test totals; complete NFR evidence paths; and no synthetic, skipped, zero-work, or missing-prerequisite result promoted to PASS. Estimated test work: P0 ~4–7 hours, P1 ~14–24 hours, total ~18–31 hours (~0.5–1 week with developer pairing); no P2/P3 work is required. Final NFR status remains owned by the later NFR assessment.

## Specialist obligations and exclusions

- `migration-data`: review exact query/projection, real migrated SQLite tie/restore matrix, timestamps, values/types, one-query/no-per-row-I/O evidence, and absence of schema/write changes.
- `accessibility`: review one-row exposure, word-form Verdict, optional-Origin phrasing, target floors, wrapping, decorative descendants, ID-only doorway semantics, native AT/scaling evidence boundary, and prohibited gestures/actions.
- `infrastructure`: review fixture census/adaptation, actual-screen instrumentation, strict judge/exclusions, planted CI failure, target metadata, and `PRECONDITION-MISSING` handling.
- `shared-api` activates only if implementation changes the public domain/test-utils/UI package surface; `security-privacy` activates if local-only/network/dependency boundaries change; `external-integration` stays inactive because no service exists. Any activation changes this brief and invalidates dependent ATDD/review receipts.

Excluded with owning treatment: search (4.2), Verdict filtering (4.3), final empty/no-results/read-error/query/scroll continuity states (4.4), Detail body/actions (4.5–4.6), edit/reorder writes (4.7–4.8), backup/restore production behavior (Epic 7), schema/migrations, new dependencies, pagination, pull-to-refresh, sort controls, row gestures/actions, network/telemetry, and representative-ARM cold-start qualification. Their owning story/epic or standing release gate remains authoritative; none is waived or reported green here.

DOX pass: root `AGENTS.md` is the nearest owner and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules. The Epic 4 strategy and its progress checkpoint remain byte-for-byte untouched.

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
