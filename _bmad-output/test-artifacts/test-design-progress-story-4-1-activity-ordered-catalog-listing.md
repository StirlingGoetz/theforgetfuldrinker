---
runScope: 'story-delta'
runKey: 'story-4-1-activity-ordered-catalog-listing'
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-09-08'
inputDocuments:
  - '_bmad-output/test-artifacts/test-design-epic-4.md'
  - '_bmad-output/implementation-artifacts/4-1-activity-ordered-catalog-listing.md'
  - '_bmad/tea/config.yaml'
  - 'resources/knowledge/risk-governance.md'
  - 'resources/knowledge/probability-impact.md'
  - 'resources/knowledge/test-levels-framework.md'
  - 'resources/knowledge/test-priorities-matrix.md'
  - 'resources/knowledge/nfr-criteria.md'
  - 'resources/knowledge/mobile-test-strategy.md'
  - 'resources/knowledge/evidence-integrity.md'
  - 'resources/knowledge/library-integration-mandate.md'
  - 'resources/knowledge/playwright-cli.md'
---

# Story 4.1 Test-Design Delta Progress

- Adapter: unattended story delta
- Epic strategy: `_bmad-output/test-artifacts/test-design-epic-4.md`
- Story specification: `_bmad-output/implementation-artifacts/4-1-activity-ordered-catalog-listing.md`
- Output: `_bmad-output/test-artifacts/test-design/test-design-story-4-1-activity-ordered-catalog-listing.md`

## Loaded Context

- Stack: native mobile (Expo/React Native), local-only SQLite; Node, Jest/RNTL, real SQLite, static gates, and instrumented device evidence apply.
- Existing coverage: Story 2.4 placeholder/chrome and scroll-registry lifecycle; Story 2.6 fixture/frame judge; Epic 3 naming/save producer and regression suites.
- Gaps: Story 4.1 has no catalog read/projection/list/performance acceptance suite yet.
- Browser/API/contract exploration: not applicable; no Playwright/Pact package or web/service surface exists, so enabled integration flags do not bind.

## Story Risk and Testability Assessment

| Risk | Category | P | I | Score | Required mitigation |
|---|---|---:|---:|---:|---|
| E4-R01: three-key order, restore ties, or display-time semantics drift | DATA | 3 | 3 | 9 | Recording query plus real migrated SQLite tie matrix; block story close until green. |
| E4-R03: duplicate/false row exposure or icon-only Verdict | BUS | 3 | 2 | 6 | RNTL exposure census plus named native AT obligation. |
| E4-R04: 500+ rows stutter or issue per-row I/O | PERF | 3 | 2 | 6 | Censused fixture, one-query proof, real-screen instrumented frames, strict judge controls. |
| E4-R08: focus races or process-lifetime registry/store state survives incorrectly | TECH | 2 | 2 | 4 | Deferred reads and a same-runtime cross-mount arm over one module/runtime instance. |
| E4-R09: mock or synthetic output is promoted as native evidence | OPS | 2 | 2 | 4 | Typed three-state device receipt; missing prerequisite is `PRECONDITION-MISSING`. |
| E4-R10: copy, vocabulary, presentation persistence, or package ownership drifts | TECH | 2 | 2 | 4 | Public-boundary, string, token, and regression gates. |
| E4-R12: network/telemetry/dependency enters local browse | SEC | 1 | 3 | 3 | Existing network/dependency/static gates; no new dependency. |

NFR thresholds: mean frame duration is strictly `< 1000/60 ms` at a censused ≥500 rows; equality/invalid/empty evidence fails. Touch target is ≥44pt iOS/48dp Android, with one accessible button exposure and one virtualized scroll container. Reliability requires stale read suppression and same-runtime cross-mount correctness. This step plans evidence only and assigns no final NFR verdict.

## Coverage Plan

| Test family | Priority | Level | Primary contract |
|---|---|---|---|
| 4.1-UNIT-001 | P1 | Unit | Exact read-only zero-parameter SQL projection/order and no write token. |
| 4.1-INT-001 | P0 | Integration | Real migrated SQLite distinct/tied/restored ordering, values/types, one batched read. |
| 4.1-UNIT-002 | P1 | Unit | Display projection: name/type/origin/Verdict/UTC dates/malformed rows/no activity display. |
| 4.1-COMP-001 | P1 | Component | FlatList order, stable IDs, row anatomy, one accessible button, ID-only navigation, gesture/chrome negatives. |
| 4.1-COMP-002 | P1 | Component | One read per focus, late-result suppression, current-list `scrollToOffset(0)`. |
| 4.1-COMP-003 | P1 | Component/integration | Same boot/runtime across unmount→remount: fresh read remains live; stale result/callback cannot win; only current callback scrolls. |
| 4.1-COMP-004 | P1 | Component | Zero rows/read rejection are non-crashing interim outcomes with no spinner/new error copy/unhandled rejection. |
| 4.1-E2E-001 | P1 | Instrumented device | Censused ≥500 real Catalog scroll satisfies strict frame judge; planted and invalid evidence fail. |
| E4-REG-001 / E4-EVIDENCE-001 | P1 | CI/static | Existing boundaries remain green and device receipt is complete or explicitly precondition-missing. |

Execution: L1–L3 and static gates in PR through repository wrappers; native frame and AT evidence on the named available target, with nightly/weekly refresh where infrastructure cost requires. P0 must be 100%, P1 ≥95% with no known in-scope failure, AC mapping 100%, and every score-6+ mitigation complete before story close. Estimated Story 4.1 test work: P0 ~4–7 h; P1 ~14–24 h; total ~18–31 h. No P2/P3 work is required.

## Completion

- Final brief: `_bmad-output/test-artifacts/test-design/test-design-story-4-1-activity-ordered-catalog-listing.md`
- Mode: unattended sequential story-delta adapter.
- Result: 5/5 acceptance criteria mapped to 14 planned acceptance cases; migration-data, accessibility, and infrastructure specialist obligations activated.
