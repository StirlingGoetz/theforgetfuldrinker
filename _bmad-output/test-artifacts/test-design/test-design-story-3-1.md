---
workflowStatus: 'complete'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-09-01'
---

# Test Design: Story 3.1 — Log Flow Shell, Type Cascade & Entries Table

**Date:** 2026-09-01
**Author:** Stirling (TEA story-scoped, Murat role)
**Status:** Approved for ATDD (design only; production implementation has not started)
**Run:** E3-S1 · branch `agent/E3-S1`

## Executive Summary

Story 3.1 introduces three coupled surfaces: the real `/log/new` capture scaffold; the complete shared five-mode `ChipGroup`; and the first append-only `entries` migration. The design keeps proof at the cheapest reliable level: pure corpus/schema checks, React Native component transitions, migration integration replay, and a hermetic composed-route offline contract.

- Risks: 9 total; 7 high (score ≥6), including one score-9 stale-dependent-state blocker.
- Coverage: 29 atomic scenarios — P0 13, P1 16; Unit 4, Component 13, Integration 12, E2E 0.
- Acceptance criteria: AC1–AC3 each map to multiple falsifiable scenarios; all nine risks map to tests.
- Baseline red: `ChipGroup` and `entries` do not exist; `/log/new` still renders the Story 2.4 placeholder; migration chain contains only `0000_melodic_songbird`.
- Interleave contract: step 4 authors the red-phase tests before step 5 production code. A skip or zero-test run is not evidence.

## Not in Scope

| Item | Reason | Boundary / mitigation |
|---|---|---|
| Full distillery picker | Story 3.2 owns picker UI and search. | Story 3.1 exposes only a deterministic type-keyed filter/reset seam. |
| Full Origin selection behavior | Story 3.4 owns completed Origin capture. | This story proves disabled/enabled shell, bundled options, selection reset, and stale-pair exclusion only. |
| Flavor, slider, name, draft, verdict-save, repository writes | Stories 3.3 and 3.5–3.9 own those behaviors. | `ChipGroup` multi/read/edit modes are component-complete but not wired into later screens here. |
| Timestamp mutation behavior | Save/edit stories own writes. | Schema intent and column requiredness are pinned; no trigger or repository behavior is added. |
| Full capture-under-60-seconds measurement | The complete form does not exist yet. | Preserve the NFR-11 target as a forward gate; assert synchronous/no-loading cascade now. |
| Device/OS matrix | Story 3.1 has no radio-, OS-, or native-driver-specific acceptance criterion. | Broader shell/device regression remains release infrastructure scope and is not one of this story's 29 scenarios. |

## Testability and Evidence Model

- **L1 Unit:** bundled Origin adapter, Drizzle table metadata, schema intent. No Expo/native runtime.
- **L2 Component:** the existing `mobile#test:render` Jest Expo + RNTL runner renders real `ChipGroup` and `/log/new`; user-level press transitions, accessibility props, announcement spy, and mocked-router back behavior are observed. Step 4 must expose this existing Turbo task through capped `scripts/dev/test-unit.sh --render --filter=mobile`; an absent dispatch is red, not static evidence.
- **L3 Integration:** public-entry/import/string/token/network gates plus generated/journal/runtime migration parity, SQLite replay/upgrade/rollback, and a hermetic composed-route offline contract. `INT-001`–`011` execute from Node `*.test.ts` harnesses under the real `mobile` workspace through `scripts/dev/test-unit.sh --filter=mobile`; composed `INT-012` executes in the Jest render lane. Test level is determined by the crossed boundaries, not by the wrapper name.
- **No device level:** Story 3.1 has no OS-, radio-, or native-driver-specific acceptance criterion. Offline behavior is completely falsified locally by failing all network APIs on invocation while rendering and exercising route/cascade/back, plus static network/import bans. Device availability is therefore not a prerequisite for this story.
- Every collection has a positive census: modes = 5, Origin fixture types ≥2 with distinct non-empty sets, expected columns = 15, generated/journal/runtime migration counts >0 and equal, executed tests/tasks/files >0.

### Baseline Evidence

| Surface | Baseline fact | Honest ATDD red |
|---|---|---|
| Route | `apps/mobile/app/log/new.tsx` renders `strings.logPlaceholderBody`. | Scaffold assertion fails because placeholder remains and Spirit Type group is absent. |
| Component | No `chip-group.tsx` or public export exists. | Component suites fail with named missing-module/export errors until step 5. |
| Cascade | No screen-owned Type/Origin/filter state or adapter exists. | Transition tests fail on missing scaffold contract, not a skipped native precondition. |
| Schema | `schema.ts` exports only `draft` and `meta`. | Entries metadata assertions fail on missing export/table. |
| Migrations | Journal/runtime/registration contain only migration zero/step one. | Positive appended-step and `entries` introspection assertions fail. |

## Risk Assessment

| ID | Category | Risk | P | I | Score | Mitigation / verification | Owner / due |
|---|---|---|---:|---:|---:|---|---|
| R-3.1-01 | DATA | Type deselection/re-key leaves stale Origin options/selection or distillery filter reachable. | 3 | 3 | 9 | Start populated; clear all three seams in one transition; switch across two distinct corpora and prove old pair unreachable. | Dev + TEA / before review |
| R-3.1-02 | DATA | Drizzle schema, generated SQL/snapshot/journal, runtime chain, and registration disagree. | 2 | 3 | 6 | Enumerate 15 columns; require positive equal counts and exact metadata parity. | Dev + TEA / implementation |
| R-3.1-03 | DATA | Existing migration bytes change, order regresses, or Story 2.3 DB cannot upgrade safely. | 2 | 3 | 6 | Baseline hash, strict append order, fresh replay, prior-schema upgrade, bookkeeping/reapply and rollback-boundary proof. | Dev + TEA / completion |
| R-3.1-04 | BUS | Incomplete five-mode component creates divergent capture/read/edit semantics. | 2 | 3 | 6 | Execute all five modes and every relevant per-chip state; public-entry-only consumption. | UI + TEA / implementation |
| R-3.1-05 | BUS | Route replacement breaks drill-in chrome or first-open/home-`+` reachability. | 2 | 3 | 6 | Retain route render and navigation-wiring regressions; positively assert absent home chrome. | Mobile + TEA / completion |
| R-3.1-06 | TECH | Screen gains network, spinner, direct Drizzle, or runtime artifact I/O. | 2 | 3 | 6 | Static bans, bundled adapter proof, no-loading render, fail-on-call network globals during composed interaction. | Mobile + TEA / completion |
| R-3.1-07 | OPS | Filtered/missing tests or empty corpora yield false green. | 2 | 3 | 6 | Positive file/task/test/mode/corpus/column counts; zero tests and skips fail. | TEA + CI / every run |
| R-3.1-08 | TECH | Color-only/undersized/incorrect accessibility state or silent reset. | 2 | 2 | 4 | Executed role/label/state, checkmark/static distinction, target constants, dimmed label, and reset-announcement assertions. | UI + TEA / component gate |
| R-3.1-09 | PERF | Cascade becomes asynchronous or adds a loading phase. | 2 | 2 | 4 | Assert final enabled/options/reset state immediately after press; ban timers and loading state. | Mobile + TEA / PR gate |

High-risk exit rule: R-3.1-01 must be closed; every score ≥6 mitigation must have executable green evidence before story completion.

## Entry and Exit Criteria

Entry:

- Story status remains `ready-for-dev`; AC1–AC3 and cited local architecture/UX artifacts are available.
- Existing Jest Expo/RNTL (`mobile#test:render`), Node migration, and repository-gate seams are present; Step 4 adds capped render dispatch to the existing unit wrapper before claiming component execution.
- ATDD begins from the named baseline reds below; a missing runner or wrapper dispatch is not accepted as green.

Exit:

- P0 pass rate is 100%; P1 pass rate is ≥95% with no unresolved failed P1 scenario.
- All three ACs retain executable coverage and all score ≥6 mitigations are green.
- `ChipGroup` mode count is 5, expected column count is 15, Origin fixture types are ≥2 with distinct non-empty sets, and migration/test/task/file counts are positive.
- No open P0/P1 defect, no skip/zero-test green, and no regression in the named boot/chrome/taxonomy/store/token/string surfaces.

### High-Risk Mitigation Plans

| Risk | Planned action | Verification | Status |
|---|---|---|---|
| R-3.1-01 | Author populated-state re-tap and cross-type reset scaffolds before implementation. | COMP-011/012 prove every dependent seam and selectable corpus. | Planned for step 4. |
| R-3.1-02 | Drive one expected-column contract through Drizzle metadata and generated/runtime artifacts. | UNIT-002/003 plus INT-005/006/007. | Planned for steps 4–5. |
| R-3.1-03 | Preserve migration zero and exercise fresh/upgrade/reapply/rollback paths. | INT-004 and INT-007–009. | Planned for steps 4–5. |
| R-3.1-04 | Build the component from the five-mode matrix, not only the two modes used by this screen. | COMP-002–008 and INT-002. | Planned for steps 4–5. |
| R-3.1-05 | Extend route tests additively and retain navigation wiring. | COMP-001, INT-001, INT-011. | Planned for steps 4–5. |
| R-3.1-06 | Keep Origin behind bundled adapter; run static bans and hermetic composed-route offline exercise. | UNIT-001, INT-003, INT-012. | Planned for steps 4–5. |
| R-3.1-07 | Require positive discovery/execution counts at every wrapper boundary. | COMP-007, INT-005/006/010. | Planned for every verification run. |

## Contract Pin-Downs for ATDD

### A. Five-Mode `ChipGroup`

1. Modes are exactly `single-select`, `adaptive single-select`, `multi-select`, `read`, and `edit`; the mode census must equal five.
2. Single-select: select, peer-clear, and re-tap-deselect are separate assertions.
3. Adaptive: disabled until a precondition; disabled chips cannot call a change handler; enabled options are keyed to the controlling value.
4. Multi-select: independent toggles, including two simultaneous selections; no selection limit is inferred.
5. Read: grouped static values, filled without checkmark, no button role/press handler/selection-ring affordance.
6. Edit: preselected interactive values; adaptive re-key clears invalid selection visibly and announces it.
7. Interactive selected state is filled + checkmark and exposes selected accessibility state; disabled state includes label dimming. Color alone never carries meaning.
8. Interactive targets use existing platform-minimum constants (44pt/48dp), chip text uses `text-md`, wrap gap uses `space-xs`; no new raw dimension is accepted.
9. Component and types export from `packages/ui-native/src/index.ts`; consumers do not deep-import.

### B. Type → Origin / Distillery Cascade

1. Initial state: Type unset, Origin visibly dimmed + accessibility-disabled + untappable, Origin selection/options unavailable, distillery-filter seam empty.
2. Use at least two Spirit Types whose bundled Origin sets are both non-empty and different. Print type and option counts before assertions.
3. Type selection synchronously derives the exact bundled set, enables Origin, and updates the distillery-filter key without a promise, timer, spinner, or network call.
4. Re-tap selected Type clears Type, Origin options, Origin selection, and distillery filter in the same rendered transition; the externalized screen-reader reset announcement is emitted once.
5. Switching Type after selecting an Origin clears the old selection before exposing the new set. Search the rendered/selectable option set and prove the old value is absent.
6. The screen consumes a narrow app-internal bundled-data adapter. It does not query Drizzle or perform runtime file/network I/O.

### C. Route, Layout, Accessibility, Offline

1. Preserve `/log/new`, the back-only `DrillInHeader`, `router.back()`, first-open destination, and home-level `+` doorway.
2. `BottomBar` and `GlobalHeader` remain absent; the placeholder and every spinner/loading indicator are absent.
3. New user copy and announcement text come from `apps/mobile/src/strings/en.ts`; string/content/voice gates remain positive.
4. The capture body has one scroll container between pinned chrome; no nested scroll region.
5. Offline claim is layered: static no-network/import proof plus `INT-012`, which installs fail-on-call network globals and exercises the composed route, Type→Origin cascade, and back action. This directly proves the story's no-network/no-loading contract without adding an unrequired device boundary.

### D. `entries` Schema and Migration

Expected SQL columns (15): `id`, `type`, `distillery`, `expression`, `name_override`, `origin`, `flavor_tags`, `slider_sweet_dry`, `slider_light_full`, `slider_smooth_punchy`, `verdict`, `notes`, `price_paid`, `logged_at`, `activity_at`.

| Column group | Required contract |
|---|---|
| `id` | text primary key, locally generated UUID intent; no repository generation implemented here. |
| `type`, `verdict`, `logged_at`, `activity_at` | required text; verdict vocabulary remains locked; timestamps are ISO-8601 UTC intent. |
| `distillery`, `expression`, `name_override`, `origin`, `notes`, `price_paid` | nullable text. |
| `flavor_tags` | JSON-array text mode; positive array round-trip/introspection evidence. |
| three sliders | nullable real; NULL means unset. |
| timestamp semantics | `logged_at` immutable/display; `activity_at` ordering-only/not displayed. No trigger is added in this story. |

Migration invariants:

- `0000_melodic_songbird.sql` bytes/hash remain unchanged.
- Drizzle generates one later SQL file plus snapshot/journal entry; journal retains index 0 and appends index 1.
- Runtime chain appends the next strictly ascending step; `migrations.js` registers both in journal order.
- Generated SQL count, journal entry count, runtime step count, and registration count are positive and equal.
- Fresh replay creates all three tables. Upgrade replay starts from Story 2.3 state, preserves existing `draft`/`meta` values, and adds `entries` only.
- Reapply/bookkeeping is idempotent at the migrator boundary; rollback harness failure must not partially advance bookkeeping. Forward-only does not mean editing/down-migrating migration zero.

## Coverage Plan

P0/P1 are business priority, not execution timing. All fast functional scenarios run in PRs.

### P0 — Critical

| Test ID | Requirement | Level | Risk | Baseline |
|---|---|---|---|---|
| 3.1-COMP-001 | Real scaffold + preserved/absent chrome + no placeholder/spinner | Component | R-05 | Red: placeholder remains. |
| 3.1-INT-001 | First-open and home `+` still reach `/log/new` | Integration | R-05 | Green regression guard; must stay green. |
| 3.1-UNIT-001 | Two distinct non-empty bundled Origin corpora | Unit | R-01/R-06/R-07 | Red: adapter absent. |
| 3.1-COMP-009 | Initial disabled Origin and empty dependent seams | Component | R-01 | Red: scaffold absent. |
| 3.1-COMP-010 | Synchronous select → enable/options/filter | Component | R-01/R-09 | Red: cascade absent. |
| 3.1-COMP-011 | Re-tap clears all dependencies + announces | Component | R-01/R-08 | Red: cascade absent. |
| 3.1-COMP-012 | Cross-type switch makes stale pair unreachable | Component | R-01 | Red: cascade absent. |
| 3.1-UNIT-002 | All 15 columns and exact metadata | Unit | R-02 | Red: `entries` absent. |
| 3.1-UNIT-003 | JSON tags, nullable-real sliders, required/nullable split | Unit | R-02 | Red: `entries` absent. |
| 3.1-INT-004 | Migration-zero byte preservation + later generated file | Integration | R-03 | Red: later file absent; hash half is green guard. |
| 3.1-INT-005 | Generated snapshot/journal positive parity | Integration | R-02/R-03/R-07 | Red: count remains one. |
| 3.1-INT-006 | Runtime chain/registration strict parity | Integration | R-02/R-03 | Red: no appended step. |
| 3.1-INT-007 | Fresh replay and exact `entries` introspection | Integration | R-02/R-03 | Red: table absent. |

### P1 — High

| Test ID | Requirement | Level | Risk | Baseline |
|---|---|---|---|---|
| 3.1-COMP-002 | Single-select select/peer-clear/re-tap | Component | R-04 | Red: component absent. |
| 3.1-COMP-003 | Adaptive disabled/enabled behavior | Component | R-04/R-08 | Red: component absent. |
| 3.1-COMP-004 | Multi-select unlimited independent toggle | Component | R-04 | Red: component absent. |
| 3.1-COMP-005 | Read static grouped list; no buttons/checkmarks | Component | R-04/R-08 | Red: component absent. |
| 3.1-COMP-006 | Edit preselection + adaptive re-key clear | Component | R-04/R-08 | Red: component absent. |
| 3.1-COMP-007 | Positive five-mode/per-chip-state census | Component | R-04/R-07/R-08 | Red: component absent. |
| 3.1-INT-002 | Public export only; no deep import | Integration | R-04 | Red: export absent. |
| 3.1-COMP-008 | A11y props, target constants, token-only layout | Component | R-08 | Red: component absent. |
| 3.1-INT-003 | Network/direct-Drizzle/runtime-I/O/spinner/string bans | Integration | R-06 | Green existing guards plus new screen scans. |
| 3.1-COMP-013 | Exactly one capture scroll container | Component | R-08 | Red: real body absent. |
| 3.1-INT-012 | Hermetic offline composed route/cascade/back with fail-on-call network globals | Integration | R-05/R-06/R-08 | Red until real scaffold exists and the composed exercise completes with zero network calls. |
| 3.1-UNIT-004 | UUID/timestamp/display-name schema intent | Unit | R-02 | Red: `entries` absent. |
| 3.1-INT-008 | Existing Story 2.3 DB upgrades and preserves rows | Integration | R-03 | Red: appended migration absent. |
| 3.1-INT-009 | OTA reapply/bookkeeping/rollback boundary | Integration | R-03 | Red: appended step absent. |
| 3.1-INT-010 | Positive wrapper/task/test/file/mode/column counters | Integration | R-07 | Red until new corpora exist; zero remains red. |
| 3.1-INT-011 | Boot/chrome/taxonomy/key/draft/meta/token/string regression | Integration | Regression | Green guard; any attributed red is a defect. |

P2/P3: none. Deferring a required AC or high-risk boundary to best-effort coverage would violate the story contract.

## AC → Risk → Test Traceability

| AC | Risks | Tests | Coverage count |
|---|---|---|---:|
| AC1 | R-04, R-05, R-06, R-07, R-08 | COMP-001–008, INT-001–003, INT-010–012 | 14 |
| AC2 | R-01, R-06, R-08, R-09 | UNIT-001, COMP-003, COMP-006, COMP-009–013, INT-003, INT-012 | 10 |
| AC3 | R-02, R-03, R-07 | UNIT-002–004, INT-004–010 | 10 |

Overlap is intentional only where a scenario proves a different boundary: component transition semantics vs hermetic route/offline composition, or schema metadata vs actual SQLite replay.

## NFR Planning

| Category | Threshold / contract | Planned validation | Evidence for later assessment | Risk |
|---|---|---|---|---|
| Offline reliability | Fully functional at zero connectivity; no network wait/spinner. | Static bans + bundled adapter + hermetic fail-on-network composed-route exercise. | Node/Jest counters and zero-call assertion. | R-06 |
| Performance | Synchronous cascade; full capture <60 s remains forward scope. | Immediate rendered transition assertion; no timer/loading phase. | RNTL event result. | R-09 |
| Accessibility | 44pt/48dp targets; non-color signals; disabled state; reset announcement; one scroll. | Executed RNTL component/state matrix. | RNTL assertions and positive mode/state census. | R-08 |
| Maintainability | Public entry, token-only UI, append-only parity. | Import/token/string/migration gates. | Wrapper reports and parity counts. | R-02/R-03/R-04 |
| Security/privacy | Preserve SQLCipher path; add no network/telemetry. | Existing key/connection/dependency/network regression. | Story harness and repository-regression reports. | R-06 |

Unknown threshold: the product specifies synchronous cascade behavior but no numeric interaction-latency bound. No value is invented. Full capture <60 seconds is a forward requirement because this story intentionally omits later fields/save.

## Execution Strategy and Gates

- **PR Node lane:** Unit scenarios and `INT-001`–`011` run through `scripts/dev/test-unit.sh --filter=mobile`; supporting shared-package regressions run through `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/ui-native`. Step 4 must place these L3 scenarios in executable Node harnesses rather than relying on the globally ordered shell integration wrapper.
- **PR render lane:** Step 4 extends the existing capped `scripts/dev/test-unit.sh` with a `--render` dispatch to the already-registered Turbo task `test:render`, then executes `scripts/dev/test-unit.sh --render --filter=mobile`. The command must report one selected package/task, positive Jest suites/tests, all 13 `COMP` IDs plus `INT-012`, and zero skips; until then rendered/component proof is red/unexecuted.
- **Repository regression:** `scripts/dev/test-integration.sh` remains required at terminal verification, but it is not Story 3.1 AC evidence because its fixed global ordering currently stops at the pre-existing cold-start budget gate before story tests. No Story 3.1 scenario may inherit green from that unexecuted tail.
- **Device lane:** none for Story 3.1. `scripts/dev/test-e2e.sh smoke` remains a broader shell regression when SDK/ADB are available, not an AC prerequisite or one of the 29 scenarios.
- **No-false-green:** P0 pass rate 100%; P1 ≥95% and no failed P1 at story completion; AC coverage 100%; all score ≥6 mitigations complete; mode/type-option/column/migration/test/task counts positive; no `.skip`, conditional green, or missing-precondition green.
- **Expected effort:** P0 ~8–14 hours; P1 ~10–18 hours; total ~18–32 hours (~2–4 focused engineering days). Includes ATDD scaffolding and deterministic fixture/migration harness work; no device-lab setup estimate is hidden here.

## Assumptions and Dependencies

1. Existing Story 2.4 route/render/navigation tests and Story 2.3 migration harnesses remain the owning regression surfaces and may be extended additively.
2. `origin-options.json` remains the validated bundled source; at least two shipped types have different non-empty option sets. ATDD fails by name if that precondition is false.
3. Drizzle generation follows `apps/mobile/drizzle.config.ts`; generated names are tool-owned, so tests pin order/contents rather than guessing a filename before generation.
4. The repository-wide cold-start gate requires a committed machine-produced baseline and measurement. That host-emulator artifact cannot be synthesized by Story 3.1 and remains an honest external prerequisite for the full integration wrapper; targeted Story 3.1 evidence does not use or bypass it.
5. Foreign probes are collision context only and never evidence: PR #292 OPEN, `ci-probe/20260901003523-lockfile-drift`, head `0da5f9deec12017ebdeeba4fddf548d6a1e7f47e`, https://github.com/StirlingGoetz/theforgetfuldrinker/pull/292; local-only `ci-probe/20260901003523-vuln-dep`, no open PR, head `ebd7ddc29470df663d5ae7cd3e70ba459a3653b5`.

## Interworking and Regression

| Component | Impact | Required regression |
|---|---|---|
| Expo route/app shell | Replaces placeholder body while preserving doorway/chrome. | `log/new`, first-open, launch decision, tab layout, chrome wiring, spinner gate. |
| `packages/ui-native` | Adds first five-mode shared input. | Public-entry, import boundaries, token/invariant tests, existing components. |
| Taxonomy loader/assets | Supplies Origin options through a narrow adapter. | Artifact schema/census, loader failure boundary, boot taxonomy journey, network ban. |
| Drizzle/SQLCipher migrations | Appends `entries` to the established encrypted store. | Original hash, journal/chain/registration parity, bookkeeping, replay/rollback, key lifecycle, draft/meta. |
| Strings/accessibility | Adds capture labels and reset announcement. | Content, voice, externalized-string, RNTL accessibility assertions. |

## Knowledge and Source References

- Story: `_bmad-output/implementation-artifacts/3-1-log-flow-shell-type-cascade-entries-table.md`
- PRD: `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md` (FR-1/FR-2; NFR-3/7/11/12)
- Architecture: `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md` (AD-1/2/3/7/8/12/13/14; ER)
- UX: `design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md`
- Component: `design-artifacts/D-Design-System/components/interactive/chip-group.md`
- TEA knowledge: risk governance, probability-impact, test levels, test priorities, NFR criteria, mobile strategy, and evidence integrity.

## Deviation Register

| # | Decision | Reason |
|---|---|---|
| D-01 | Story-scoped artifact uses the repository convention `_bmad-output/test-artifacts/test-design/test-design-story-3-1.md` instead of the generic epic output filename. | Loop §3 step 3 explicitly scopes this run to one ready-for-dev story; prior story records use this sibling naming and ATDD consumes a story artifact. |
| D-02 | Browser/Playwright exploration and Pact are not used. | Native offline app has no browser target or service contract; Playwright Utils package is absent, so its two-gate mandate is inactive. |
| D-03 | Former `3.1-E2E-001` is deliberately reworked as `3.1-INT-012`; the scenario census remains 29. | The AC requires no network, no loading, route/cascade/back behavior—not radio state, OS integration, or device-driver behavior. Fail-on-call network globals plus rendered composition and static bans are equally strong for this contract and autonomously executable. |
| D-04 | The existing `mobile#test:render` runner is exposed through a new `--render` mode on the existing capped unit-wrapper path during ATDD. | Jest Expo, RNTL, config roots, and the Turbo task already exist; only wrapper dispatch is missing. Static discovery cannot substitute for executing 13 component scenarios. |

## Step-4 Handoff Boundary

ATDD must revise the 29 scenario contracts above as failing scaffolds or explicit green regression guards: rename former `E2E-001` to `INT-012`, expose the existing Jest render task through capped `scripts/dev/test-unit.sh --render --filter=mobile`, and move every story L3 scenario to an executable `mobile` Node/Jest-owned harness. Preserve priority/risk mappings and red-state reasons, retire the unrequired Maestro story flow, and stop before production implementation. No red may be converted to skip/optional/zero-test green.

---

Generated by BMad TEA `bmad-testarch-test-design` for implementation-loop step 3.
