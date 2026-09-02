---
runScope: 'epic-level'
runKey: 'epic-3'
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-09-01'
inputDocuments:
  - '_bmad-output/implementation-artifacts/3-1-log-flow-shell-type-cascade-entries-table.md'
  - '_bmad-output/planning-artifacts/epics.md'
  - '_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md'
  - '_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md'
  - '_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md'
  - '_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/DESIGN.md'
  - '_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/EXPERIENCE.md'
  - 'design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md'
  - 'design-artifacts/D-Design-System/components/interactive/chip-group.md'
  - '_bmad/tea/config.yaml'
---

# Epic 3 Test Design Progress

- Mode: Epic-level, constrained to ready-for-development Story 3.1 by loop step 3.
- Prerequisites: Story requirements and acceptance criteria are present; cited architecture, PRD, UX, component, and migration artifacts are available locally.
- Run identity: `epic-3`.

## Step 2 — Loaded Context

- Stack: explicit `mobile` (Expo/React Native); existing Node render/unit, migration integration, and Maestro device-flow patterns were discovered.
- Core requirements: AC1–AC3, FR-1/FR-2, AD-1/2/3/7/8/12/13/14, and NFR-3/7/11/12.
- Existing seams: `/log/new` render regression, first-open and `+` routing, public UI package entry, taxonomy loader/corpus, Drizzle journal/generated/runtime migration parity, rollback/replay harnesses, and offline/network/string/token gates.
- Knowledge loaded: risk governance, probability-impact, test levels, priority matrix, NFR criteria, mobile test strategy, evidence integrity, library mandate, and Playwright CLI guidance.
- Playwright Utils: configured on, package absent, therefore the two-gate mandate is inactive and no Playwright code is planned. Pact artifacts are absent and contract testing is irrelevant to this local-only story.
- Browser exploration: not applicable; the target is a native mobile route with no browser URL. Device coverage is planned only for integration risks that component tests cannot prove.
- Missing inputs: none. Prior system-level design is absent; story, architecture, and existing executable harnesses provide sufficient testability context.

## Step 3 — Risk and Testability

### Risk Register

| ID | Category | Risk | P | I | Score | Action | Mitigation / evidence | Owner | Timeline |
|---|---|---|---:|---:|---:|---|---|---|---|
| R-3.1-01 | DATA | Type deselection/re-key leaves a stale Origin selection, option corpus, or distillery-filter value reachable. | 3 | 3 | 9 | BLOCK | Transition assertions start from populated dependent state and prove all three seams clear in the same interaction; use two types with different non-empty corpora. | Dev + TEA | Before implementation review |
| R-3.1-02 | DATA | `entries` schema differs across Drizzle schema, generated SQL/snapshot/journal, runtime chain, or registration. | 2 | 3 | 6 | MITIGATE | Enumerate all 15 columns and their type/nullability/requiredness; assert generated/journal/runtime non-zero counts and parity. | Dev + TEA | ATDD and implementation |
| R-3.1-03 | DATA | Append-only migration work edits `0000_melodic_songbird`, reorders steps, or cannot replay over an existing Story 2.3 database. | 2 | 3 | 6 | MITIGATE | Byte/hash immutability check, strictly ascending chain assertion, fresh replay plus prior-schema upgrade replay and rollback-boundary evidence. | Dev + TEA | Before story completion |
| R-3.1-04 | BUS | Incomplete five-mode `ChipGroup` behavior produces divergent future capture/read/edit semantics. | 2 | 3 | 6 | MITIGATE | Non-vacuous mode matrix: each of five modes executes behavioral assertions; cover default, pressed, selected, disabled, read/static, edit/preselected and public-entry export. | UI owner + TEA | ATDD and implementation |
| R-3.1-05 | BUS | Capture route regression removes drill-in chrome or breaks first-open / home `+` reachability. | 2 | 3 | 6 | MITIGATE | Preserve route-level render assertions and existing first-open/navigation wiring tests; positively assert absence of home chrome. | Mobile owner + TEA | Before story completion |
| R-3.1-06 | TECH | Screen introduces a network-capable path, spinner, async wait, direct Drizzle access, or runtime artifact I/O. | 2 | 3 | 6 | MITIGATE | Static network/import/spinner gates plus render test with no loading state; adapter-level bundled-corpus assertions and zero-connectivity device smoke. | Mobile owner + TEA | Before story completion |
| R-3.1-07 | OPS | Missing/filtered test files or zero executed cases produce a false green. | 2 | 3 | 6 | MITIGATE | Reconcile discovered files/modes/columns with positive executed counts; zero tests, skips, and missing native preconditions remain red or could-not-measure. | TEA + CI owner | Every verification run |
| R-3.1-08 | TECH | Accessibility state is conveyed only by color, interactive targets are undersized, or reset is silent to screen readers. | 2 | 2 | 4 | MONITOR | Component assertions for role/label/selected/disabled, checkmark/static distinction, platform minimums, dimmed label token, and exact reset announcement; retain real-device contrast follow-up. | UI owner + TEA | Component gate; device follow-up |
| R-3.1-09 | PERF | Type-to-Origin reaction is no longer synchronous or capture-shell changes threaten felt-speed budgets. | 2 | 2 | 4 | MONITOR | Assert updated options/enabled/reset state immediately after the triggering interaction with no timer/loading state; retain existing cold-start budget gate. | Mobile owner + TEA | Component and integration gates |

High risks: 7 total (one score 9 blocker, six score 6 mitigations). The stale-dependent-state transition is the highest-priority implementation gate.

### NFR Planning

| NFR area | Requirement / threshold | Planned evidence | Gap disposition |
|---|---|---|---|
| Offline reliability | Fully functional at zero connectivity; no network wait or spinner. | Static network/import ban, bundled corpus adapter tests, route render checks, one primary-device offline smoke. | No gap. |
| Performance | Cascade updates synchronously; cold start <2 s; complete capture <60 s. Story 3.1 only establishes capture groundwork. | Immediate transition assertions; existing cold-start budget gate. Full <60 s capture remains later-story evidence. | `UNKNOWN`: no numeric cascade-latency threshold; do not invent one. Synchronous/no-loading is the executable contract. |
| Accessibility | 44pt/48dp minimum targets, non-color state signals, disabled state, reset announcement, one scroll container. | Component props/style assertions, screen render hierarchy, string parity, device accessibility smoke. | Disabled text contrast is explicitly AA-exempt/real-device follow-up; track under R-3.1-08. |
| Maintainability | Token-only UI, public package entry, generated/runtime migration parity, append-only ordering. | Existing integration gates plus targeted mode/schema/migration tests. | No gap. |
| Security / privacy | Preserve SQLCipher migration path; no network/telemetry introduced. | Existing connection/key lifecycle and dependency/network gates; migration replay. | No new cryptographic behavior in scope. |
| Scalability / compliance | No new scale or regulatory contract introduced by this story. | Existing corpus-count and migration-count assertions prevent vacuity. | Out of scope, not waived. |

## Step 4 — Coverage Plan

### Atomic Scenario Matrix

| ID | Pri | Level | AC / risk | Scenario and falsifiable evidence |
|---|---|---|---|---|
| 3.1-COMP-001 | P0 | Component | AC1, R-05 | `/log/new` renders real scaffold, Spirit Type group and back-only header; placeholder, `BottomBar`, `GlobalHeader`, and spinner are absent. |
| 3.1-INT-001 | P0 | Integration | AC1, R-05 | First-ever-open and home `+` wiring both resolve to `/log/new`; existing launch routes remain intact. |
| 3.1-COMP-002 | P1 | Component | AC1, R-04 | Single-select selects one, clears its peer, and re-tap deselects; selected state includes checkmark and accessibility selection. |
| 3.1-COMP-003 | P1 | Component | AC1/2, R-04/R-08 | Adaptive single-select is dimmed, disabled, and untappable before its precondition; becomes interactive afterward. |
| 3.1-COMP-004 | P1 | Component | AC1, R-04 | Multi-select independently toggles multiple values with no selection limit. |
| 3.1-COMP-005 | P1 | Component | AC1, R-04/R-08 | Read mode renders filled grouped-list items without checkmarks, buttons, press handlers, or selected affordance. |
| 3.1-COMP-006 | P1 | Component | AC1, R-04/R-08 | Edit mode renders preselected interactive values and visibly/verbally clears invalid adaptive selections on re-key. |
| 3.1-COMP-007 | P1 | Component | AC1, R-04/R-08 | Mode/state matrix positively executes all five modes and default, pressed, selected, read/static, disabled, and edit/preselected states. |
| 3.1-INT-002 | P1 | Integration | AC1, R-04 | `ChipGroup` component and types import only from `@forgetfuldrinker/ui-native`; no deep package import exists. |
| 3.1-COMP-008 | P1 | Component | AC1, R-08 | Interactive chips expose label/role/selected/disabled and meet 44pt/48dp constants; wrapping uses `space-xs`, text uses `text-md`, and state is not color-only. |
| 3.1-UNIT-001 | P0 | Unit | AC2, R-01/R-06 | Bundled adapter returns different non-empty Origin sets for at least two Spirit Types and reports positive corpus counts. |
| 3.1-COMP-009 | P0 | Component | AC2, R-01 | Fresh scaffold exposes disabled Origin row, no option selection, and an empty distillery-filter seam. Press attempt changes nothing. |
| 3.1-COMP-010 | P0 | Component | AC2, R-01/R-09 | Selecting a type synchronously enables Origin, exposes exactly the adapter's options, and re-keys the distillery-filter seam without timer/loading state. |
| 3.1-COMP-011 | P0 | Component | AC2, R-01/R-08 | Re-tapping selected type clears type, Origin options/selection, and distillery-filter seam in one transition and emits externalized reset announcement. |
| 3.1-COMP-012 | P0 | Component | AC2, R-01 | Switching between two types after selecting an Origin proves the prior type/Origin pairing is unreachable and no stale option remains selectable. |
| 3.1-INT-003 | P1 | Integration | AC1/2, R-06 | Screen and adapter contain no network primitive/import, direct Drizzle access, runtime file I/O, spinner, or hardcoded user copy. |
| 3.1-COMP-013 | P1 | Component | AC1/2, R-08 | Capture body owns exactly one scroll container between pinned chrome and exposes disabled/reset state through non-color signals. |
| 3.1-E2E-001 | P1 | E2E | AC1/2, R-05/R-06/R-08 | Primary-device smoke launches `/log/new` at zero connectivity, selects/deselects Type, observes Origin enable/reset, and navigates back without crash or wait. |
| 3.1-UNIT-002 | P0 | Unit | AC3, R-02 | Drizzle `entries` export enumerates all 15 named columns with exact SQLite type, nullability, primary-key, and requiredness contract. |
| 3.1-UNIT-003 | P0 | Unit | AC3, R-02 | `flavor_tags` uses JSON-array text mode; three sliders are nullable real; verdict/type/id/timestamps are required; optional text fields remain nullable. |
| 3.1-UNIT-004 | P1 | Unit | AC3, R-02 | Schema intent records locally generated UUID ID, immutable/display `logged_at`, ordering-only `activity_at`, and no stored display-name column. |
| 3.1-INT-004 | P0 | Integration | AC3, R-03 | Original `0000_melodic_songbird.sql` bytes/hash match the baseline and a strictly later generated migration exists. |
| 3.1-INT-005 | P0 | Integration | AC3, R-02/R-03 | Generated SQL, snapshot, and journal entry counts are positive and equal; journal retains index zero and appends index one. |
| 3.1-INT-006 | P0 | Integration | AC3, R-02/R-03 | Runtime chain and `migrations.js` registration counts equal generated journal count and preserve strict forward order. |
| 3.1-INT-007 | P0 | Integration | AC3, R-03 | Fresh database replay applies both migrations and introspection matches every `entries` column contract. |
| 3.1-INT-008 | P0 | Integration | AC3, R-03 | Story 2.3 database upgrades through only the appended migration; existing `draft` and `meta` facts survive byte-for-byte. |
| 3.1-INT-009 | P1 | Integration | AC3, R-03 | Reapplication/rollback harness proves OTA-safe migration bookkeeping and forward-only boundary without editing or dropping prior schema. |
| 3.1-INT-010 | P1 | Integration | AC1–3, R-07 | Targeted UI/mobile and integration wrappers report positive task/test/file/mode/column counts; skip, zero-test, and missing-precondition paths cannot report green. |
| 3.1-INT-011 | P1 | Integration | AC1–3, regression | Existing boot, first-open, chrome, taxonomy boundary, SQLCipher key, draft, meta, migration bookkeeping, token, string, and spinner tests remain green. |

Planned coverage count: 29 atomic scenarios — P0 13, P1 16, P2 0, P3 0; Unit 4, Component 12, Integration 12, E2E 1. All 3 acceptance criteria and all 9 registered risks map to at least one scenario.

### NFR Evidence and Execution

- PR: all Unit, Component, and Integration scenarios; target <15 minutes through `scripts/dev/test-unit.sh` and `scripts/dev/test-integration.sh` only.
- Nightly/release: primary-device offline/accessibility smoke through `scripts/dev/test-e2e.sh smoke`; retain existing instrumented cold-start evidence. No browser suite applies.
- Evidence artifacts: wrapper counters/log digests, mode/corpus/column parity counts, migration hash and replay output, device hierarchy/screenshot/log on failure. Final NFR ratings remain deferred.
- Estimates: P0 ~8–14 hours; P1 ~10–18 hours; P2/P3 0; total ~18–32 hours across ATDD, implementation support, and verification (about 2–4 focused engineering days).
- Gates: P0 = 100%; P1 ≥95% with no failed P1 scenario; all score ≥6 mitigations complete; AC coverage = 100%; every discovered mode/corpus/migration arm has positive counts; no skip/zero-test green; NFR evidence source present for offline, performance, accessibility, maintainability, and security/privacy preservation.

## Step 5 — Completion

- Execution mode: sequential single-worker (epic-level workflow constrained to Story 3.1 by the implementation loop).
- Output: `_bmad-output/test-artifacts/test-design/test-design-story-3-1.md`.
- Validation: 9 risks, 29 positive atomic scenarios, 3/3 ACs mapped, 5/5 `ChipGroup` modes mapped, 15/15 `entries` columns mapped, and no unresolved design prerequisite.
