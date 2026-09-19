---
runScope: 'epic-level'
runKey: 'epic-6'
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-09-19T00:00:00Z'
sourceHead: c7ea68f36dec1e1b7de66f1098cd57dd84ac4515
inputDocuments:
  - '_bmad/tea/config.yaml'
  - '_bmad-output/implementation-artifacts/6-1-share-entry-point-three-targets.md'
  - '_bmad-output/planning-artifacts/epics.md @ 8fe6ad5b1c400d7b0d84c47220711ed5fa33acab#epic-6'
  - '_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md#fr-35-fr-40-nfr-8-nfr-9-nfr-13'
  - '_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md#9-share-out'
  - '_bmad-output/test-artifacts/test-design-epic-3.md'
  - '_bmad-output/test-artifacts/test-design-epic-4.md'
  - '_bmad-output/test-artifacts/test-design-epic-5.md'
  - 'apps/mobile/app/entry/[id]/share.tsx'
  - 'apps/mobile/src/data/entry-read.ts'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/risk-governance.md'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/probability-impact.md'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/test-levels-framework.md'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/test-priorities-matrix.md'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/nfr-criteria.md'
  - '/workspace/.agents/skills/bmad-tea/resources/knowledge/library-integration-mandate.md'
---

# Test Design Progress — Epic 6

- Mode: Epic-level, selected from the explicit invocation and the Epic 6 story input.
- Run identity: `epic-6`.
- Prerequisites: Story 6.1 acceptance criteria (binding, ready-for-dev) and Epic 6 planning context from the pinned epics blob `8fe6ad5b` are present; ARCHITECTURE §9 context is available.
- Existing checkpoint: None; this is a fresh create run.

## Step 2 — Loaded Context

- Stack: Native mobile (`test_stack_type: mobile`), Expo/React Native, local encrypted SQLite, no backend or web surface.
- Test layers found: plain-Node app-decision suites (`scripts/dev/test-unit.sh --filter=mobile`), plain-Node domain suites (`--filter=domain`), Jest/RNTL render suites (`--render --filter=mobile`), real `node:sqlite` integration, static gates auto-picked by the integration wrapper, and the smoke runner.
- Existing Epic 6 coverage: only the 4.6 placeholder stub (`share.tsx`, 34 lines) with `entrySharePlaceholderBody`, the 4.6-C05 stub pins in `share.render.test.tsx`, and the pre-provisioned `errorShareCompose`/`errorShareComposeAction` pair (unconsumed). No share body, composer, preview, or send suite exists.
- Known evidence gaps: none blocking — Epic 6 authorizes NO native device/browser lane; the OS sheet is invoked at a render-provable seam, and native sheet presentation, AT traversal, spoken output, and representative-ARM stay pending/no-claim and outside this epic.
- Browser exploration: skipped — mobile-only product, no target URL, no Playwright runner. Playwright Utils flags are set but their scope conditions are not met; Pact is irrelevant (`tea_pact_mcp: none`).
- Inputs are sufficient for an Epic 6 strategy; no missing requirement blocks risk analysis.

## Step 3 — Risk and NFR Planning

Risk action follows probability × impact: 1–3 document, 4–5 monitor, 6–8 mitigate, 9 block until covered and green.

| ID | Category | Risk event and consequence | P | I | Score | Action | Mitigation / planned evidence | Owner / deadline |
|---|---|---|---:|---:|---:|---|---|---|
| E6-R01 | SEC | The payload leaks private data (notes, price, app fingerprints) or telemetry fires on target choice. | 3 | 3 | 9 | BLOCK | Forbidden-content gate at composition re-asserted at preview/send; zero-write and no-analytics negatives; snapshot-fields-explicit composition. | DEV + TEA / before 6.2 merge |
| E6-R02 | TECH | Preview differs from sent bytes, or send-time appends mutate the payload. | 2 | 3 | 6 | MITIGATE | Byte-identity contract test from one composed string; send-time-transformation negative. | DEV + TEA / 6.3–6.4 |
| E6-R03 | TECH | Read-only breach: store writes or instrumentation enter the flow. | 2 | 3 | 6 | MITIGATE | Zero-write negatives across the flow; import gates; read seam consumed as-is. | DEV + TEA / before 6.1 merge |
| E6-R04 | TECH | Entry-point drift: second push site or passed-in data trusted. | 2 | 3 | 6 | MITIGATE | Single-push-site census; route-param-only consumption; re-read assertion. | DEV + TEA / before 6.1 merge |
| E6-R05 | TECH | Template/copy drift: frozen verbatim reworded or NFR-8 vocabulary divergence. | 2 | 3 | 6 | MITIGATE | Byte-pins; externalized-strings gate; distinct additive keys; locked verdict set consumed. | DEV + TEA / before 6.2 merge |
| E6-R06 | TECH | Session-edit leak: edits carry across target switch or survive the screen. | 2 | 2 | 4 | MONITOR | Structural-reset proof at the 6.1 seam; 6.3 editor rides it; remount-reset probes. | DEV + TEA |
| E6-R07 | TECH | Error-surface drift: `errorShareCompose` consumed early; `ERR_*` rendered; second code per surface. | 2 | 2 | 4 | MONITOR | Ownership partition asserted per story; error-arm render matrices; code non-rendering negatives. | DEV + TEA |
| E6-R08 | BUS | Stub replacement regresses 4.6 chrome/doorway or freeze suites. | 2 | 2 | 4 | MONITOR | Chrome preservation assertions; freeze suites byte-green or re-pinned with explicit reasons; smoke. | DEV + TEA |
| E6-R09 | INFRA | Evidence overreach: seam probe mislabelled as native sheet evidence. | 1 | 3 | 3 | DOCUMENT | Evidence-boundary discipline; native sheet behaviour pending/no-claim. | TEA |
| E6-R10 | TECH | Unnamed misclassification: whitespace facts counted; `Untitled {Type}` satisfies the buy gate. | 2 | 2 | 4 | MONITOR | Trimmed-non-blank predicate tests; fallback-never-qualifies negative; real-stored-shape integration rows. | DEV + TEA |

### NFR validation plan

| NFR area | Threshold / contract | Planned evidence | Planning status |
|---|---|---|---|
| Privacy / security / compliance | Zero telemetry (incl. target choice); read-only flow; forbidden-content payloads (NFR-13, PRD §4.6, FR-35/FR-37). | Zero-write/no-analytics negatives; forbidden-content gate; import gates. | Defined |
| Reliability | One calm surface per outcome (NFR-9): 6.1's QuietError funnel; 6.4's compose-failure Quiet Error; dismissal never an error; `ERR_SHARE_SEND_FAILED` never added. | Per-story error-arm matrices; vocabulary absence assertion. | Defined behaviorally |
| Accessibility | Component-level truthful semantics; native AT/spoken output pending/no-claim. | RNTL role/label/state checks. | Component-level only |
| Data integrity | No schema change; store read-only; session state never persists. | Zero-write probes; remount-reset probes; migration suites untouched. | Defined |
| Performance | No new budget; RQ-4.1 machinery untouched. | None planned; no performance claim made. | Defined (absence) |
| Maintainability | 100% AC/high-risk traceability; positive wrapper counters; no generic line-coverage target. | Requirement-to-test IDs, byte-pin reviews, capped wrappers. | Coverage-percent threshold UNKNOWN; do not substitute a generic target |

Highest priority is E6-R01 (score 9): the payload-privacy blocker requires explicit green mitigation before Story 6.2 merges.

## Step 4 — Coverage and Execution Plan

Levels follow the repository's evidence boundaries: plain-Node unit (app decisions and the 6.2 domain composer), Jest/RNTL component, real-SQLite integration where store rows feed the share decisions (6.1-I01 only), targeted static checks for entry-point integrity, and the smoke runner. 22 scenario families: 13 P0, 8 P1, 1 P2, 0 P3 (full tables in `test-design-epic-6.md`). Story 6.1 carries the current obligation: the four red families (entry-point integrity, read-only, default-target, disabled-reason) must exist, execute ≥1 time, and FAIL through the wrappers before the body is written; 6.1 asserts recompose behaviour and never template content. 6.2–6.4 rows are planned against their epics.md contracts and refined per story without weakening the cross-story contracts (recomposition seam, unnamed definition, forbidden-content invariant, frozen-copy discipline, read-only/zero-telemetry, error-surface ownership, session-local state, byte-identity chain).

### Execution cadence

- PR: all affected unit/render/gate suites through the capped wrappers with positive task/test counters; `test-e2e.sh smoke` after app-surface changes.
- Nightly/weekly: nothing scheduled — Epic 6 has no device, frame, or long-running lane; do not defer an owned AC to a schedule.

### Estimates

| Priority | Effort |
|---|---:|
| P0 | ~20–34 hours |
| P1 | ~12–20 hours |
| P2 | ~2–4 hours |
| P3 / exploratory evidence | ~0–2 hours |
| Total | ~34–58 hours (about 2 weeks for one test engineer with developer pairing) |

### Quality gates

- P0 pass rate: 100%; P1 pass rate: at least 95%, with no known failing acceptance test merged.
- 100% of Epic 6 acceptance criteria and all score-6+ risks map to planned evidence; overall scenario coverage is at least 80%. No generic code-line percentage is invented.
- E6-R01 cannot remain open; every score-6 risk has implemented mitigation and an owner before its owning story closes.
- No zero-work, skipped, mock-only, or synthetic result is promoted beyond its evidence boundary; native gaps stay pending/no-claim.
- Each in-scope NFR has a named later evidence artifact. Final NFR PASS/CONCERNS/FAIL remains deferred to `nfr-assess` after implementation.

## Step 5 — Output and Validation

- Canonical output: `_bmad-output/test-artifacts/test-design-epic-6.md`.
- Execution: sequential single-worker, as required for one epic-level artifact; no agent split was needed.
- Validation: 10 unique risk IDs; 22 unique scenario IDs (P0=13, P1=8, P2=1); all Stories 6.1–6.4 appear in the coverage plan; required sections (Executive Summary, Not in Scope, Risk Assessment, cross-story contracts, levels per story family, specialist obligations, ATDD handoff) are present; no unresolved template placeholders.
- Session hygiene: no browser session was opened and no persistent temporary artifact was created outside `_bmad-output/test-artifacts/`.
- DOX closeout: root `AGENTS.md` is the nearest and only applicable contract (no child AGENTS.md exists under `_bmad-output/`). It is intentionally unchanged because these artifacts instantiate existing test-design/evidence rules without changing durable purpose, ownership, structure, workflow, or behavior.

## Story Progress Tracker

| Story | Scope | Status |
|---|---|---|
| 6.1 Share Entry Point & Three Targets | Entry-point integrity (single push site, route-param-only), read-only/zero-telemetry negatives, default-target/pre-selected-every-open, unnamed/buy-disabled decision with frozen reason, recompose seam (trigger/inputs/reset) | Planned — strategy complete; next step is the ATDD red scaffolds (four families), then the body. No red scaffold has been executed; no freeze receipt is claimed. |
| 6.2 Locked Payload Composition | `packages/domain` pure composer (AD-9), frozen verbatim templates incl. anti-fraud instructions, forbidden-content gate, `{category}`/degenerate degradation, sparse-name Edit link + recompose-on-return | Pending its story phase |
| 6.3 Preview-Is-the-Promise | Byte-identity contract ("EXACTLY WHAT SENDS:"), session-local multiline edit, discard-on-exit, whitespace revert, page-local bubble riding the structural reset | Pending its story phase |
| 6.4 Share Mechanics & Compose-Failure Handling | OS-sheet-only send via the seam, never-disabled Share…, dismissal-not-error, compose-failure Quiet Error, negative inventory, absent `ERR_SHARE_SEND_FAILED` | Pending its story phase |

- Test runs executed for this design pass: none (documentation-only strategy run; no product tests run, so no counters are claimed).
- Next workflow: explicit Story 6.1 ATDD generation/execution via `bmad-testarch-atdd`; this strategy is planning evidence, not a RED receipt.
