---
runScope: 'epic-level'
runKey: 'epic-5'
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-09-17T17:51:13Z'
inputDocuments:
  - '_bmad/tea/config.yaml'
  - '_bmad-output/implementation-artifacts/5-1-pure-palate-derivation-engine.md'
  - '_bmad-output/planning-artifacts/epics.md#epic-5'
  - '_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md#fr-29-fr-34-nfr-9-nfr-11'
  - '_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md#6-bundled-data-artifacts'
  - '_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md#8-palate-derivation'
  - '_bmad-output/test-artifacts/test-design-epic-3.md'
  - '_bmad-output/test-artifacts/test-design-epic-4.md'
  - 'packages/domain/src/index.ts'
  - 'apps/mobile/app/(tabs)/palate.tsx'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/risk-governance.md'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/probability-impact.md'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/test-levels-framework.md'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/test-priorities-matrix.md'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/nfr-criteria.md'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/library-integration-mandate.md'
---

# Test Design Progress — Epic 5

- Mode: Epic-level, selected from the explicit invocation and the Epic 5 story input.
- Run identity: `epic-5`.
- Prerequisites: Story 5.1 acceptance criteria and Epic 5 planning context are present; architecture §6/§8 context is available.
- Existing checkpoint: None; this is a fresh create run.

## Step 2 — Loaded Context

- Stack: Native mobile (`test_stack_type: mobile`), Expo/React Native, local encrypted SQLite, no backend or web surface.
- Test layers found: plain-Node domain suites (`scripts/dev/test-unit.sh --filter=domain`), Jest/RNTL render suites (`--render --filter=mobile`), real `node:sqlite` integration, static gates auto-picked by the integration wrapper, and the 2.6 fixture/judge surface (`generateCatalogFixture`/`censusCatalogFixture`, `judgeDerivationBudget` STRICT `< 100 ms`, pinned `DERIVATION_BUDGET_MS = 100` with the verbatim "E5 inherits this verbatim" comment).
- Existing Epic 5 coverage: only the Story 2.4 palate placeholder chrome and the placeholder-body string; `ERR_PALATE_DERIVE_FAILED` already exists in the locked error vocabulary; no palate engine, gate, or state suite exists.
- Known evidence gaps: none blocking — Epic 5 authorizes NO native device/frame lane; derivation is pure headless computation, so the budget gate is development-integrity only. Native AT/spoken-output/representative-ARM obligations stay pending/no-claim and outside this epic.
- Browser exploration: skipped — mobile-only product, no target URL, no Playwright runner. Playwright Utils flags are set but their scope conditions are not met; Pact is irrelevant (`tea_pact_mcp: none`).
- Inputs are sufficient for an Epic 5 strategy; no missing requirement blocks risk analysis.

## Step 3 — Risk and NFR Planning

Risk action follows probability × impact: 1–3 document, 4–5 monitor, 6–8 mitigate, 9 block until covered and green.

| ID | Category | Risk event and consequence | P | I | Score | Action | Mitigation / planned evidence | Owner / deadline |
|---|---|---|---:|---:|---:|---|---|---|
| E5-R01 | DATA | Dishonest derivation: raw tag counts instead of family groupings, or retired/unknown tag ids counted, so old data fabricates claims. | 3 | 3 | 9 | BLOCK | Engine contract tests (family-grouping boundaries, retired/unknown negatives, malformed `TypeError`), output-shape lock consumed unchanged by 5.2–5.4. | DEV + TEA / before 5.1 merge |
| E5-R02 | DATA | Unset sliders counted or `0` treated as unset, corrupting leaning evidence. | 2 | 3 | 6 | MITIGATE | Explicit-null exclusion, `0`-is-a-value controls, answered-set parity with 5.3 fractions. | DEV + TEA / before 5.1 merge |
| E5-R03 | PERF | Derivation exceeds `< 100 ms` or the benchmark passes vacuously (zero rows, equality-as-pass, missing fixture). | 2 | 3 | 6 | MITIGATE | Strict judge semantics, censused v1-volume fixtures, non-vacuous counters, planted-regression arm. | DEV + TEA / before 5.1 merge |
| E5-R04 | TECH | Purity/layering breach: RN/expo/store imports in domain, input mutation, any write or persisted derivation result. | 2 | 3 | 6 | MITIGATE | Purity gate, read-only/mutation negative controls, persist/spinner/refresh negative inventory, public-entry export only. | DEV + TEA / before 5.1 merge |
| E5-R05 | TECH | Recompute drift: caching, spinner/skeleton/RefreshControl, or blank frame during async recompute. | 2 | 2 | 4 | MONITOR | Render-lane recompute tests with display-only hold and loading/refresh negative inventory. | DEV + TEA / before 5.1 merge |
| E5-R06 | OPS | Headless benchmark mislabeled as native/device evidence, or 4.1 retained receipts / `RQ-4.1` machinery touched. | 2 | 2 | 4 | MONITOR | Development-integrity lane only; typed gate receipt; catalog-performance artifacts untouched. | TEA / each gate run |
| E5-R07 | TECH | Shared `derivePalate` output shape drifts after 5.1, breaking later consumers. | 2 | 2 | 4 | MONITOR | Output-shape lock tests; additive-only consumption referenced by story SHA. | DEV + TEA / 5.2–5.4 handoffs |
| E5-R08 | BUS | Placeholder replacement breaks preserved 2.4 chrome or regresses shared tabs/components. | 2 | 2 | 4 | MONITOR | Chrome preservation assertions, existing shell/tab suites, smoke after app-surface changes. | DEV + TEA / before 5.1 merge |
| E5-R09 | SEC | A network/telemetry primitive or dependency enters palate code. | 1 | 3 | 3 | DOCUMENT | Existing dependency/network/import gates and purity scan; no dependency addition planned. | DEV + Security / continuous CI |
| E5-R10 | TECH | Threshold policy or framing copy leaks into engine/page before its owning story. | 1 | 3 | 3 | DOCUMENT | Copy-free domain contract, externalized-strings gate, 5.2 copy gate. | DEV / each story handoff |

### NFR validation plan

| NFR area | Threshold / contract | Planned evidence | Planning status |
|---|---|---|---|
| Performance | Derivation strictly `< 100 ms` at v1 volumes (NFR-11). | Headless benchmark over censused 2.6 fixtures via `judgeDerivationBudget`; planted-regression and invalid-evidence controls. | Defined; development-integrity lane only, never a native claim |
| Reliability | Malformed inputs fail closed; derivation failure renders 5.2's frozen Quiet Error, never a blank page or raw code (NFR-9). | Defensive-input negatives; failure-arm render matrix. | Defined behaviorally |
| Accessibility | Truthful word-form semantics for states and evidence rows (NFR-12). | RNTL role/label/state checks. | Component-level only; native AT stays pending/no-claim |
| Privacy / security / compliance | Zero network/telemetry; offline-always; all data on-device (NFR-13, NFR-3). | Dependency/network/import gates, purity scan, no-loading-state inventory. | Defined |
| Data integrity | Retired values preserved as-is, never migrated (NFR-14); no schema change. | Retained-vs-derived boundary tests; migration suites untouched. | Defined |
| Maintainability | 100% AC/high-risk traceability; positive wrapper task/test counters; no generic line-coverage percentage. | Requirement-to-test IDs, public-entry export checks, capped wrappers. | Coverage-percent threshold UNKNOWN; do not substitute a generic target |

Highest priority is E5-R01 (score 9): the derivation-honesty blocker requires explicit green mitigation before Story 5.1 merges.

## Step 4 — Coverage and Execution Plan

Levels follow the repository's evidence boundaries: plain-Node domain unit, Jest/RNTL component, real-SQLite integration where store reads are involved, and the static/perf gate. 25 scenario families: 6 P0, 17 P1, 2 P2, 0 P3 (full tables in `test-design-epic-5.md`). Story 5.1 carries the current obligation: the six red families (purity, recompute, family-grouping, unset-exclusion, retired-exclusion, budget) must exist and FAIL through the wrappers before the engine is written; the budget family includes strict judge semantics and the planted-regression arm. 5.2–5.5 rows are planned against their epics.md contracts and refined per story without weakening the cross-story contracts (output-shape lock, retired-taxonomy exclusion, unset-slider exclusion, purity, copy-free domain, budget-gate inheritance, threshold non-leakage, locked error vocabulary).

### Execution cadence

- PR: all affected domain/render/gate suites through the capped wrappers with positive task/test counters; `test-e2e.sh smoke` after app-surface changes.
- Nightly/weekly: nothing scheduled — Epic 5 has no device, frame, or long-running lane; do not defer an owned AC to a schedule.

### Estimates

| Priority | Effort |
|---|---:|
| P0 | ~12–20 hours |
| P1 | ~26–46 hours |
| P2 | ~4–8 hours |
| P3 / exploratory evidence | ~0–2 hours |
| Total | ~42–76 hours (about 2–3 weeks for one test engineer with developer pairing) |

### Quality gates

- P0 pass rate: 100%; P1 pass rate: at least 95%, with no known failing acceptance test merged.
- 100% of Epic 5 acceptance criteria and all score-6+ risks map to planned evidence; overall scenario coverage is at least 80%. No generic code-line percentage is invented.
- E5-R01 cannot remain open; every score-6 risk has implemented mitigation and an owner before its owning story closes.
- Budget timing uses the strict shared judge at censused v1 volumes; equality, invalid, empty, planted-regression, or missing evidence cannot pass.
- Each in-scope NFR has a named later evidence artifact. Final NFR PASS/CONCERNS/FAIL remains deferred to `nfr-assess` after implementation.

## Step 5 — Output and Validation

- Canonical output: `_bmad-output/test-artifacts/test-design-epic-5.md`.
- Execution: sequential single-worker, as required for one epic-level artifact; no agent split was needed.
- Validation: 10 unique risk IDs; 25 unique scenario IDs (P0=6, P1=17, P2=2); all Stories 5.1–5.5 appear in the coverage plan; required sections (Executive Summary, Not in Scope, Risk Assessment, cross-story contracts, levels per story family, specialist obligations, ATDD handoff) are present; no unresolved template placeholders.
- Session hygiene: no browser session was opened and no persistent temporary artifact was created outside `_bmad-output/test-artifacts/`.
- DOX closeout: root `AGENTS.md` is the nearest and only applicable contract (no child AGENTS.md exists under `_bmad-output/`). It is intentionally unchanged because these artifacts instantiate existing test-design/evidence rules without changing durable purpose, ownership, structure, workflow, or behavior.

## Story Progress Tracker

| Story | Scope | Status |
|---|---|---|
| 5.1 Pure Palate Derivation Engine | Engine purity/family-grouping/unset-exclusion/retired-exclusion, page recompute discipline, `< 100 ms` budget gate | Planned/in-progress — strategy complete; next step is the ATDD red scaffolds (six families), then the engine. No red scaffold has been executed; no freeze receipt is claimed. |
| 5.2 Locked Thresholds & Five Data-Driven States | Floor 3 / full 10, five states, frozen framing copy, copy gate, failure arm | Not started |
| 5.3 Evidence Honesty & Claim Rows | Fraction evidence, forbidden-ornament gate, page-local claim row | Not started |
| 5.4 Claim-to-Catalog Navigation | Evidence-set filtering, visible-state-only contract, non-tappable intensity rows | Not started |
| 5.5 One-Time Milestone Suggestion | Show-once, meta-flag travel, suppression, deep link, zero-nag gate | Not started |

- Test runs executed for this design pass: none (documentation-only strategy run; no product tests run, so no counters are claimed).
- Next workflow: explicit Story 5.1 ATDD generation/execution via `bmad-testarch-atdd`; this strategy is planning evidence, not a RED receipt.
