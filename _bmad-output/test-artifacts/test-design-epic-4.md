---
epic: 4
runKey: epic-4
scope: shared-epic-strategy
status: design-complete
updated: '2026-09-08'
sourceHead: 84dbeebcbdb4ad76142f8e200036808e83413d5e
workflowMode: create
executionMode: sequential-single-worker
---
# Test Design: Epic 4 — Recall & Correction

**Date:** 2026-09-08
**Author:** Stirling
**Mode:** Epic-level

## Executive Summary

This is the shared risk and coverage strategy for Stories 4.1–4.8: activity-ordered Catalog, live local search, Verdict filtering, calm query continuity and catalog states, fresh Entry Detail, and safe full-record editing. Story-level ATDD plans own exact executable cases and evidence; they must reference this strategy rather than silently weakening its cross-story contracts.

- Risks: 12 total; 7 high (score ≥6), including two score-9 data-integrity blockers.
- Coverage: 35 atomic scenario families — 3 P0, 29 P1, 3 P2, 0 P3.
- Critical categories: DATA, BUS/accessibility, and PERF.
- Estimated test-development effort: ~94–158 hours, or roughly 3–5 weeks for one test engineer with developer pairing.
- Immediate prerequisite: the screen-reader matrix below is frozen before Story 4.1's first RED scaffold; that scaffold must be executed before it counts as a freeze receipt.

Inputs: `_bmad-output/implementation-artifacts/4-1-activity-ordered-catalog-listing.md`; `_bmad-output/planning-artifacts/epics.md` Epic 4; PRD FR-13–FR-28 and NFR-1–NFR-14; Architecture AD-11–AD-14; the WDS Catalog, Entry Detail, and Edit Entry specifications; `_bmad/tea/config.yaml`; current source/test seams at `sourceHead`.

## Not in Scope

| Item | Reason | Risk treatment |
|---|---|---|
| Epic 5 Palate, Epic 6 Share, Epic 7 backup/restore | Epic 4 consumes only their named doorway or event contracts. | Preserve ID-only navigation, visible-filter, and real-save hook contracts; test later behavior in its owning epic. |
| Production implementation or ATDD generation | This workflow creates the strategy only. | Run the separate Story 4.1 ATDD workflow next; no production lifecycle state is changed here. |
| Web, API, Pact, or Playwright suites | The app is native, local-only, and has no service or browser surface. | Use Node, RNTL, real SQLite, static gates, and Maestro/device evidence; do not install an irrelevant stack. |
| Final NFR verdict | Implementation evidence does not exist yet. | `nfr-assess` later consumes the named artifacts; this document makes no PASS/CONCERNS/FAIL claim. |
| Representative-ARM cold-start qualification | It is an independent publication gate, not Epic 4's catalog/edit scope. | Preserve its fail-closed release rule; never relabel x86_64 or catalog timing as cold-start qualification. |
| Numeric search/detail latency gate | The source says “perceptibly instant”/“instant” but supplies no number. | Record diagnostic timing and enforce no submit/spinner/network; keep the numeric threshold UNKNOWN. |

## Risk Assessment and Mitigation Plans

Probability and impact use 1–3; score = P×I. Scores 1–3 are documented, 4–5 monitored, 6–8 mitigated, and 9 blocks the affected scope until covered and green. Owners are role owners; timelines are story gates, not calendar guesses.

### High-Priority Risks (Score ≥6)

| ID | Category | Risk event and consequence | P | I | Score | Mitigation and verification | Owner / timeline |
|---|---|---|---:|---:|---:|---|---|
| E4-R01 | DATA | Ordering/tie/restore semantics drift or `activity_at` is displayed, so the wrong row appears first and the visible date lies. | 3 | 3 | 9 | Exact recording-query contract; migrated-SQLite tests at every tie level; create/edit/restore journeys; negative display inventory. Verify with 4.1-UNIT-001, 4.1-INT-001, 4.8-INT-001, E4-JOURNEY-001. | DEV + TEA / 4.1 and 4.8 review |
| E4-R02 | DATA | Edit writes untouched facts, treats a no-op as real, changes `logged_at`, or partially commits, corrupting the record and its ordering/backup signal. | 3 | 3 | 9 | Value-diff table; selected SQL values/types/nulls; write/hook census; failure rollback/retry; no-op/cancel negative controls. Verify with 4.8-UNIT-001, 4.8-INT-001, 4.8-COMP-001, E4-JOURNEY-001. | DEV + TEA / 4.8 review |
| E4-R03 | BUS | Screen-reader users get duplicate rows, icon-only Verdicts, false controls, silent re-key loss, or clipped scaled content. | 3 | 2 | 6 | Freeze the per-story matrix below; RNTL role/exposure/announcement checks; native TalkBack/VoiceOver and 130% scaling receipts without synthetic substitution. | UX + DEV + TEA / matrix before 4.1 RED; evidence at each owning story |
| E4-R04 | PERF | Catalog scroll stutters or performs per-row I/O at 500+ entries, defeating recall at depth. | 3 | 2 | 6 | Censused deterministic 512-row corpus; one-query census; actual virtualized-screen frames; strict shared judge; planted/invalid-evidence failure controls. | DEV + TEA / 4.1 review |
| E4-R05 | BUS | Search scope/normalization/wildcard/cap or Verdict AND logic omits legitimate memories or privileges Loved over Disliked. | 3 | 2 | 6 | Pure boundary table across all fields and normalization edges; composed search×Verdict parity; 500+ corpus retrieval journey. | DEV + TEA / 4.2–4.3 review |
| E4-R06 | DATA | Detail/Edit trusts passed facts or fails to re-read, showing stale/wrong data; missing rows blank or crash. | 2 | 3 | 6 | ID-only handoff, call census and fresh read on every open/return, stale-payload negative control, missing/corrupt Quiet Error paths. | DEV + TEA / 4.5–4.7 review |
| E4-R07 | DATA | Re-key or interruption clears/fabricates edits, including turning unset sliders into values or losing dirty state. | 2 | 3 | 6 | Type/Origin decision table, nullable-slider preservation, same-instance lifecycle simulation, native interruption pass, shared cancel/back gate. | DEV + TEA / 4.7–4.8 review |

### Monitored and Documented Risks (Score 3–4)

| ID | Category | Risk event and consequence | P | I | Score | Mitigation | Owner |
|---|---|---|---:|---:|---:|---|---|
| E4-R08 | TECH | Focus/read races or misplaced state ownership overwrite current data or lose query/scroll continuity. | 2 | 2 | 4 | Deferred-result, blur/unmount, round-trip, relaunch-reset, and active-tab top-scroll tests. | DEV + TEA |
| E4-R09 | OPS | Device prerequisites are unavailable and mock/synthetic output is mislabeled as native performance or AT proof. | 2 | 2 | 4 | Typed evidence receipt and `PRECONDITION-MISSING`; keep component, emulator, and representative-device claims separate. | TEA + DevOps |
| E4-R10 | TECH | Locked copy/vocabulary drifts or Catalog/Detail/Edit logic crosses public/package ownership boundaries. | 2 | 2 | 4 | Copy/import/token/static gates, byte-parity tests, page-local row until second use, affected regression wrappers. | DEV |
| E4-R11 | BUS | Catalog states introduce loading/pull-to-refresh, hide recovery, or expose internal errors, breaking offline honesty. | 2 | 2 | 4 | Five-state exact-copy/action matrix and negative inventory for spinner, refresh, raw code, and dead-end states. | DEV + TEA |
| E4-R12 | SEC | A network/telemetry primitive or dependency enters browse/edit code and invalidates the privacy promise. | 1 | 3 | 3 | Existing dependency/network gates and offline journey; no Epic 4 dependency addition is planned. | DEV + Security |

No score-1/2 risk was identified. Residual risk is explicit: unavailable native AT/performance infrastructure remains pending/no-claim, never green; qualitative search/detail speed has no numeric release assertion until the product contract supplies one.

## NFR Planning

This section plans later evidence; it does not assign an NFR verdict.

| NFR category | Requirement / threshold | Risk | Planned validation | Evidence expected |
|---|---|---|---|---|
| Performance | Catalog mean frame duration strictly `< 1000/60 ms` over valid recorded frames at ≥500 rows; single-field correction `<15 s`. | E4-R04/R09 | Actual Catalog scroll through the existing hook/judge and timed edit journey; boundary and planted-regression controls. | Machine receipt naming target/platform/corpus/frame count/exclusions/mean/budget; wrapper/CI result. |
| Performance | Search is “perceptibly instant”; Detail loads “instantly.” Numeric limit is UNKNOWN. | E4-R05 | Assert local/no-submit/no-spinner/no-network; record diagnostic timing only. | Diagnostic timing labeled non-qualifying; clarification remains open. |
| Accessibility | ≥44pt iOS/48dp Android; 4.5:1 interactive contrast; 130% scaling; one scroll container; word-form Verdict and truthful roles/announcements. | E4-R03/R09 | Token/static and RNTL semantic checks; native AT, scaling, keyboard, and target pass. | Per-story semantic report plus named native platform receipt or pending/no-claim. |
| Reliability | Store/missing-entry failures recover without crash; late reads cannot overwrite current state; edit state survives rotation/keyboard/background. | E4-R06/R07/R08/R11 | Fault injection, deferred promises, real SQLite, same-runtime lifecycle tests, native interruption. | Selected DB/call census; render result; device flow output. |
| Scalability | ≥500 rows, one batched repository read, virtualized list, no per-row I/O. | E4-R04 | Deterministic 512 fixture census, query census, real FlatList render and native frames. | Fixture census, query log, timing receipt. |
| Privacy/security/compliance | Zero app telemetry/network; all data remains on-device; internal codes never render. | E4-R12 | Existing dependency/network/import gates, offline journey, error-copy inventory. | CI gate output and device offline record. |
| Maintainability | 100% AC/high-risk traceability and positive test/task counts; no project-wide line-coverage percentage is defined. | E4-R09/R10 | Story test IDs, public-boundary/copy/token checks, capped wrappers with non-zero counters. | Story plan/evidence artifacts and wrapper digests. Generic line coverage stays UNKNOWN. |

## Testability, Environments, and Fixtures

| Level | Environment / seam | Data and fault controls | Evidence limit |
|---|---|---|---|
| Unit | Node; pure query/projection/search/diff/state modules | Recording `RowQuery`; fixed UTC clock; active/other/retired type rows; optional/null facts; literal wildcard and diacritic corpus | No rendered, DB, OS, or native claim |
| Component | Existing Jest Expo/RNTL route and shared-component suites | Injected reads/writes/router/focus/announcer; deferred promises; three-row deliberate order; all five Catalog states; long/sparse Detail; full Edit form | Props/events/semantics, not real SQLite, native scrolling, OS copy, or spoken output |
| Integration | Real migrated `node:sqlite` plus composed runtime/static gates | Isolated DB; fixed UUID/time; all ordering ties; no-op/real/failure transactions; call/write/hook census | Host SQLite and static behavior, not device rendering |
| E2E/device | Existing Maestro/Android ownership and any available iOS/native AT lane | Dedicated synthetic app data; deterministic 512-row adapter; frame hook; rotation/background/keyboard; project app-data reset only after ownership proof | Missing prerequisite = `PRECONDITION-MISSING`; emulator output is not representative ARM qualification |

Playwright Utils do not apply: there is no Playwright dependency or web/API test runner. Pact does not apply: Epic 4 has no service contract. The browser exploration step is unavailable and irrelevant to the mobile-only surface.

## Entry Criteria

- Story requirements and architecture seams are frozen against this strategy's `sourceHead`.
- The screen-reader matrix below is referenced by the Story 4.1 ATDD plan before its first RED.
- Story 2.6 `generateCatalogFixture`/`censusCatalogFixture`, `installFrameTimingHook`, `judgeFps`, and `FPS_FRAME_BUDGET_MS` remain public and unchanged unless a same-pass reviewed re-pin is recorded.
- The relevant story has a deterministic fixture/fault seam and the project wrapper discovers a positive test count.
- Device work proves the owned target and bridge before touching app data; missing platform capability is recorded rather than bypassed.

## Test Coverage Plan

P0/P1/P2/P3 are business/risk priority, not execution timing. Each row is one atomic scenario family; its boundary table may compile to multiple executable tests. Higher-level cases cover only native, persistence, or cross-story behavior unavailable below, avoiding duplicate assertions.

### P0 — Critical

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| 4.1-INT-001 | Real migrated SQLite proves distinct activity, activity ties, full ties/restores, selected values/types, and one authoritative ordered read. | Integration | E4-R01 | DEV + TEA |
| 4.8-INT-001 | Real/no-op/failure Edit saves prove touched-only atomic persistence, immutable logged time, activity reorder, real-save hook cardinality, rollback, and retry. | Integration | E4-R01/R02 | DEV + TEA |
| E4-JOURNEY-001 | Capture → Catalog top → search/filter → ID-only Detail → real Edit → fresh Detail → reordered Catalog with continuity preserved. | E2E/device | E4-R01/R02/R05/R06/R08 | TEA |

**Total P0:** 3 scenario families, ~16–28 hours.

### P1 — High

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| 4.1-UNIT-001 | One read-only, zero-parameter statement projects needed columns in exact three-key order. | Unit | E4-R01/R04 | DEV |
| 4.1-UNIT-002 | Row projection covers name precedence, type mapping, optional Origin, every Verdict, UTC visible/spoken dates, malformed rows, and no activity display. | Unit | E4-R01/R10 | DEV |
| 4.1-COMP-001 | FlatList preserves order; each full row is one target/exposure with ID-only press; child/icon/gesture/chrome negatives hold. | Component | E4-R03/R06 | DEV + TEA |
| 4.1-COMP-002 | Focus reads once, late blur/unmount results lose, and active-tab selection calls `scrollToOffset(0)` through the registry. | Component | E4-R08 | DEV + TEA |
| 4.1-E2E-001 | Censused 512-row Catalog meets the strict shared frame judge; equality/over/empty/non-finite/negative/planted evidence fails. | E2E/device | E4-R04/R09 | TEA |
| 4.2-UNIT-001 | Search covers every field, case/diacritics, literal `%`/`_`, malformed/empty input, and 119/120/121 boundaries. | Unit | E4-R05 | DEV |
| 4.2-COMP-001 | Typing filters without submit/spinner/network; conditional clear restores filter-only results and dismisses keyboard. | Component | E4-R05/R12 | DEV + TEA |
| 4.3-UNIT-001 | Verdict state is single-select, re-tap resets All, and the predicate AND-combines with search without hidden criteria. | Unit | E4-R05 | DEV |
| 4.3-COMP-001 | All/four Verdict chips expose locked labels and selected state; Disliked/Loved paths are symmetric and non-color-only. | Component | E4-R03/R10 | DEV + TEA |
| 4.3-E2E-001 | Search plus each Verdict yields the exact native intersection; All restores search-only results. | E2E/device | E4-R05 | TEA |
| 4.4-COMP-001 | Drill-in/back restores exact search/filter/offset; full recovery clears controls and returns to top. | Component | E4-R08 | DEV + TEA |
| 4.4-COMP-002 | Five Catalog states expose exact copy/actions; Retry re-reads; log stays available; loading/refresh/raw-code negatives hold. | Component | E4-R11 | DEV + TEA |
| 4.4-E2E-001 | Native round trip preserves query/scroll while process relaunch resets query state without disturbing entries. | E2E/device | E4-R08/R09 | TEA |
| 4.5-INT-001 | ID-only Detail fresh-reads all fields on every open/return from real SQLite; stale passed facts cannot win. | Integration | E4-R06 | DEV + TEA |
| 4.5-UNIT-001 | Detail formats identity/date/price and emits only present flavor/intensity/notes/details sections. | Unit | E4-R06/R10 | DEV |
| 4.5-COMP-001 | Reading order, grouped flavors, non-adjustable plain-language sliders, decorative Verdict icon, one scroll, and untruncated identity hold. | Component | E4-R03 | DEV + TEA |
| 4.5-E2E-001 | Long/sparse entries remain readable at 130% scaling and native AT reports truthful roles/values. | E2E/device | E4-R03/R09 | TEA |
| 4.6-COMP-001 | Exactly Back/Share/Edit plus notes copy; ID-only handoffs, read-only controls, and return re-read. | Component | E4-R06/R10 | DEV + TEA |
| 4.6-COMP-002 | Missing/corrupt row renders the contractual Quiet Error and Back only—never blank, crash, or internal code. | Component | E4-R06 | DEV + TEA |
| 4.7-INT-001 | Edit ID fresh-read pre-fills every stored value/null and retains immutable logged time. | Integration | E4-R06/R07 | DEV + TEA |
| 4.7-UNIT-001 | Type re-key clears only invalid Origin, preserves valid/empty facts, keeps unset sliders null, and accepts cleared fields. | Unit | E4-R07 | DEV |
| 4.7-COMP-001 | Full form order/roles/values, Detail/Edit copy parity, noneditable date, and exact visible+announced re-key consequence hold. | Component | E4-R03/R07/R10 | DEV + TEA |
| 4.7-E2E-001 | Native AT traverses the form and re-key announcement; 130% scaling/keyboard focus keep Save reachable. | E2E/device | E4-R03/R07/R09 | TEA |
| 4.8-UNIT-001 | Value-diff/touched projection distinguishes real change from touch-without-change and emits changed fields only. | Unit | E4-R02 | DEV |
| 4.8-COMP-001 | Save stays enabled; success is fresh Detail/no toast; exit/dialog/failure/retry retain exact state and focus semantics. | Component | E4-R02/R03/R07 | DEV + TEA |
| 4.8-E2E-001 | Single-field correction completes `<15 s`, returns to fresh Detail, and moves Catalog row without changing displayed logged date. | E2E/device | E4-R01/R02 | TEA |
| 4.8-E2E-002 | Rotation, keyboard toggle/dismiss, background, and system back preserve values/focus and match the cancel gate. | E2E/device | E4-R07/R09 | TEA |
| E4-REG-001 | Copy/vocabulary, imports, tokens, route/chrome, zero-network/telemetry, and Epic 3 save regressions remain green. | CI/static | E4-R10/R12 | DEV + TEA |
| E4-EVIDENCE-001 | Device receipt requires target/platform/corpus/frames/exclusions/mean/budget; absent prerequisites cannot yield PASS. | Integration/CI | E4-R04/R09 | TEA + DevOps |

**Total P1:** 29 scenario families, ~70–110 hours.

### P2 — Medium

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| 4.2-E2E-001 | A half-memory query retrieves the intended row from 500+ local rows; latency is diagnostic, not a fabricated gate. | E2E/device | E4-R05 | TEA |
| 4.4-UNIT-001 | State lifetime is session-only: in-app return restores; fresh runtime starts empty/All/top. | Unit | E4-R08 | DEV |
| 4.6-E2E-001 | Catalog/future-claim parents use the same Detail doorway; Back preserves parent state and OS notes copy works. | E2E/device | E4-R06 | TEA |

**Total P2:** 3 scenario families, ~8–16 hours.
**P3:** none required; optional exploratory evidence is capped at ~0–4 hours.

## Screen-Reader Exposure and Announcement Matrix

This matrix is the E3-A6 prerequisite. Where the source specifies no bespoke announcement, none is invented; visible state and truthful control semantics remain required.

| Story | Required exposure / order | State-change behavior | Prohibited semantics | Evidence boundary |
|---|---|---|---|---|
| 4.1 | `Your Record`; each row is one button labeled name, Verdict word, type, optional Origin, spoken logged date; existing Settings/tabs retain names. | No bespoke row-load utterance specified. | Focusable child/icon, icon-only Verdict, duplicate chrome, row gesture, activity time. | RNTL role/label/focus census + native AT traversal. |
| 4.2 | Search purpose/placeholder; conditional `Clear search`; result rows retain 4.1 semantics. | Live filtering does not steal field focus; no result-count utterance is invented. | Submit/loading focus, unlabeled clear icon, hidden query. | RNTL focus/control + native typing/clear. |
| 4.3 | All and locked Verdict chips expose word labels (`Filter: Disliked`, etc.) and selected state. | Selection/re-tap reset is conveyed by control state. | Icon-only name, multi-select, color-only selection, unequal Verdict path. | Shared-selector and composed RNTL + native selected-state. |
| 4.4 | Restored controls/list context stay logical; empty/no-results/read-error copy and recovery actions are reachable. | Recovery updates visible state without loading chatter; no unspecified heading announcement is fabricated. | Spinner, pull-to-refresh, raw code, stale hidden state, focus loss on Back. | RNTL state/focus + native round-trip/relaunch. |
| 4.5 | Back → Verdict word → name → type/origin → date → grouped flavors → plain-language intensity → notes → details → Share → Edit. | Fresh values are exposed on reopen; no toast. | Decorative icon exposed; chips/sliders as buttons/adjustable; percentages; empty sections; nested scroll. | RNTL order/role + native AT/130% scaling. |
| 4.6 | Exactly Back, Share, Edit interactive; notes supports OS copy; missing state exposes message then Back. | Return from Edit exposes refreshed Detail. | Delete/inline/related/external action, other long-press, interactive read objects. | RNTL inventory + native navigation/copy. |
| 4.7 | Cancel → Verdict → name → type → Origin → `Logged 30 July 2026, not editable` → flavors → adjustable plain-language sliders → notes → price → Save. | Exact re-key utterance: `Origin options changed. Previous origin cleared.` Dirty dialog traps focus with verb labels. | Placeholder-as-label, fabricated slider value, editable date, clipped text, silent clear. | RNTL role/value/order/announcer + native AT/keyboard/scaling. |
| 4.8 | Save always reachable; failure text and Try again reachable; dirty dialog retains 4.7 semantics. | Failure exposes frozen error and retains values; success is fresh Detail, with no invented toast/utterance. | Disabled-until-dirty, bare OK/Cancel, lost lifecycle state, spoken internal code. | RNTL state/dialog + native save/interruption. |

## Execution Strategy

Philosophy: run everything in PRs if the affected suite stays under 15 minutes; defer only device-, performance-, platform-, or long-running work with material infrastructure overhead.

- PR: all affected L1–L3 scenarios, static regressions, deterministic fixture/judge controls, and any story-owned device acceptance lane available in CI. Use only project wrappers and require positive task/test counts.
- Nightly: full 512-row native scroll measurement, Epic journey, query/relaunch, 130% scaling, interruption, and available native AT passes on named targets.
- Weekly / release refresh: iOS/Android platform matrix where infrastructure exists, longer corpus repetition/burn-in, privacy/dependency scans, and unresolved `PRECONDITION-MISSING` audit. Never relabel diagnostic hardware as representative qualification.

Targeted commands are selected by each story plan from:

```bash
scripts/dev/test-unit.sh --filter=mobile
scripts/dev/test-unit.sh --render --filter=mobile
scripts/dev/test-unit.sh --filter=@forgetfuldrinker/test-utils
scripts/dev/test-integration.sh
scripts/dev/test-e2e.sh smoke
```

Use `VERBOSE=1` on the same wrapper only when the capped red digest lacks the root cause; do not blind-retry a full suite.

## Resource Estimates

Ranges include fixture/fault-seam setup, implementation, stabilization, and evidence packaging.

| Priority | Scenario families | Effort |
|---|---:|---:|
| P0 | 3 | ~16–28 hours |
| P1 | 29 | ~70–110 hours |
| P2 | 3 | ~8–16 hours |
| P3 / exploratory | 0 required | ~0–4 hours |
| **Total** | **35** | **~94–158 hours; ~3–5 weeks** |

## Exit and Quality Gates

- P0 pass rate = 100%; P1 pass rate ≥95%, and no known failing in-scope acceptance test may merge; P2/P3 ≥90% when executed.
- Every Epic 4 acceptance criterion and every score-6+ risk has mapped planned evidence; overall mapped scenario coverage is ≥80%. This is requirement coverage, not an invented code-line target.
- E4-R01 and E4-R02 have complete green mitigation evidence; every other score-6 risk is mitigated with an owner before its owning story closes.
- The Catalog performance gate uses a censused ≥500 corpus and the shared strict judge; equality, invalid, empty, planted-regression, or missing evidence cannot pass.
- Each in-scope NFR has a named evidence artifact. A final NFR decision is deferred to `nfr-assess` after implementation.
- No zero-work, skipped, mock-only, or synthetic result is promoted beyond its evidence boundary. Native gaps remain pending/no-claim.
- All story-introduced HIGH/MEDIUM and consequence-blocking LOW findings are remediated under the standing implementation loop.

## Assumptions and Dependencies

### Assumptions

1. Story 3.9 remains the authoritative capture producer: nonblank type, immutable `logged_at`, initial `activity_at`, ID navigation after save.
2. Epic 4 adds no network surface, backend, migration, or dependency; the single long-lived store/query and write-queue contracts remain available.
3. Qualitative search/detail speed is testable as local/no-wait behavior, but a numeric gate remains UNKNOWN until explicitly approved.
4. Native AT and device performance claims are platform-specific; one platform's receipt does not silently satisfy another.

### Dependencies

1. Story 2.6 deterministic fixture/frame hook/judge public surface — required by Story 4.1 performance ATDD.
2. Epic 3 naming, Verdict, intensity, draft/save, migrated entries, and consolidated device evidence — regression inputs for 4.1, 4.5, 4.7, and 4.8.
3. Project-owned wrappers, real SQLite harness, Jest/RNTL, and Maestro/ADB ownership contract — required at their stated evidence layers.
4. Story sequence 4.1 → 4.8 — later scenarios may plan against prior story behavior but cannot report it green before implementation.

### Risks to the Plan

- Native target unavailable: record `PRECONDITION-MISSING`, complete lower-boundary evidence, and retain the native obligation without claiming compliance.
- Search/detail timing threshold remains qualitative: capture diagnostics and escalate a product clarification only if an objective release gate is later requested.
- Story source or architecture changes: re-score affected risks and invalidate only dependent scenarios/evidence, preserving unrelated receipts.

## Interworking and Regression

| Component | Impact | Required regression scope |
|---|---|---|
| `apps/mobile/app/(tabs)/catalog.tsx` and tabs layout | Placeholder becomes the activity/search/filter/state surface while group chrome stays sole owner. | Existing shell/chrome/settings/tab-top-scroll and no-route-owned-chrome suites; Stories 4.1–4.4 scenarios. |
| Data repository/runtime and entries schema | Adds batched reads and later touched-only edit writes without new connection/schema. | Migration chain, runtime access, entry read/write, writer queue, selected SQL value/type/null suites. |
| `packages/domain` naming/Verdict and bundled taxonomy | Read/edit presentation consumes locked public facts. | Entry-name, Verdict inventory, taxonomy/unknown-retired, public-entry/import-boundary tests. |
| `packages/ui-native` controls | Existing Verdict/chip/slider modes are composed in filter/read/edit contexts. | Full mode matrices, accessibility roles/states, copy-free shared-package gate. |
| Test-utils/performance harness | Story 4.1 becomes the first real 500+ Catalog consumer. | Generator determinism/census, independent witness, frame-buffer lifecycle, strict judge boundary/invalid controls. |
| Epic 3 capture save | New row must appear at top after saved-morph navigation. | Story 3.9 save transaction/navigation and new E4 cross-story journey. |
| Strings/tokens/privacy gates | New Catalog/Detail/Edit copy and visuals must remain externalized and local-only. | Externalized strings, voice/content, token/contrast, zero-network/dependency/static gates. |

## Follow-on Workflows

- Run `bmad-testarch-atdd` explicitly for Story 4.1 to generate and execute the first failing scaffold; do not treat this strategy as RED evidence.
- Run `bmad-testarch-automate` after each story implementation for the initial coverage expansion, then later `nfr-assess` and traceability against actual evidence.

## Appendix

### Knowledge References

- `risk-governance.md` and `probability-impact.md` — scoring and mitigation thresholds.
- `test-levels-framework.md` — smallest sufficient evidence boundary.
- `test-priorities-matrix.md` — priority independent of execution cadence.
- `nfr-criteria.md` — objective NFR planning and UNKNOWN-threshold rule.
- `playwright-utils-mandate.md` and `playwright-cli.md` — consulted; scope conditions are not met by this native app.

### Canonical Product References

- `_bmad-output/planning-artifacts/epics.md` — Epic 4 Stories 4.1–4.8.
- `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md` — FR-13–FR-28, NFR-1–NFR-14.
- `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md` — AD-11–AD-14.
- `design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/` — Catalog, Entry Detail, and Edit Entry source specifications.
- `_bmad-output/implementation-artifacts/4-1-activity-ordered-catalog-listing.md` — current first-story contract and evidence boundaries.

DOX pass: root `AGENTS.md` is the nearest owner for both generated artifacts. It remains unchanged because this run instantiates existing workflow and evidence contracts without changing durable repository purpose, ownership, structure, or operating rules.

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design`
