---
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-12-31'
---

# Test Design: Epic maintain-the-implementation-loop-with-synthetic-aliases-and-reas - Synthetic aliases and reasoning levels

**Date:** 2026-12-31
**Author:** BMad TEA Agent
**Status:** Draft

---

## Executive Summary

**Scope:** Epic-level test design for one standalone implementation-loop maintenance story.

**Risk Summary:**

- Total risks identified: 1
- High-priority risks (≥6): 1
- Critical categories: TECH

**Coverage Summary:**

- P0 scenarios: 0 (~0 hours)
- P1 scenarios: 5 rows / 30 planned checks (~4–8 hours)
- P2/P3 scenarios: 0 (~0 hours)
- **Total effort**: ~4–8 hours (~0.5–1 day)

---

## Not in Scope

| Item | Reasoning | Mitigation |
| --- | --- | --- |
| **Application behavior, schemas and dependencies** | The approved story is limited to implementation-loop tooling. | Keep diffs scoped and run existing regression suites. |
| **Store materials and release status** | The story grants no release authority. | Preserve all store and release gates unchanged. |
| **Quota savings and internal reasoning budgets** | Neither catalog metadata nor accepted requests proves these values. | Keep savings and unobserved effort null; never infer them. |
| **GitHub Actions enablement** | The owner-approved Actions pause remains active. | Use capped local wrappers only. |

---

## Risk Assessment

### High-Priority Risks (Score ≥6)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner | Timeline |
| --- | --- | --- | ---: | ---: | ---: | --- | --- | --- |
| R-001 | TECH | Carries concrete Synthetic hosted model IDs and capability assumptions that become stale, permitting unsupported effort requests, unexpected substitution, or dispatch on obsolete routing evidence. | 3 | 3 | 9 | Replace active bindings with aliases; validate alias identity and effort metadata; freeze exact-source routes; prove compiled configuration and harmless native dispatch before product work. | Story implementation | Before product dispatch |

### Medium-Priority Risks (Score 3-4)

None identified.

### Low-Priority Risks (Score 1-2)

None identified.

### Risk Category Legend

- **TECH**: Technical/Architecture (flaws, integration, scalability)
- **SEC**: Security (access controls, auth, data exposure)
- **PERF**: Performance (SLA violations, degradation, resource limits)
- **DATA**: Data Integrity (loss, corruption, inconsistency)
- **BUS**: Business Impact (UX harm, logic errors, revenue)
- **OPS**: Operations (deployment, config, monitoring)

---

## NFR Planning

**Purpose:** Plan evidence only; this is not a final NFR assessment.

| NFR Category | Requirement / Threshold | Risk Link | Planned Validation | Evidence Needed |
| --- | --- | --- | --- | --- |
| Security/boundaries | Existing ten-role permissions and independent-review separation remain intact. | - | Static configuration census and existing loop suites. | Focused report and scoped diff. |
| Reliability | Stale, missing, unsupported, contradictory or substituted routes fail closed. | R-001 | Planted static/runtime faults and harmless native canary. | Named issue output and source-bound qualification receipts. |
| Maintainability | Every active Synthetic route uses a provider-owned alias; concrete targets are dated evidence only. | R-001 | AST census against tracked native configuration and catalog fixtures. | Alias census and dated capability artifact. |
| Compatibility | Zero application, dependency, store-material or release-status changes. | - | Scoped diff plus capped loop and full integration. | Wrapper summaries with positive totals. |
| Performance/quota | No threshold or savings claim. | - | No performance test; inspect telemetry only when provider supplies it. | Unknown/null remains explicit. |

**Unknown thresholds:** Subscription quota savings and internal reasoning effort are UNKNOWN. No value is invented.

---

## Entry Criteria

- [x] Approved standalone story and acceptance criteria are available.
- [x] Current alias and reasoning capabilities were inventoried on 2026-12-31.
- [x] Pre-change static/runtime test fixtures are available.
- [ ] Alias-migration ATDD red evidence is captured.
- [ ] Exact changed source is ready for capped runtime and native qualification.

## Exit Criteria

- [ ] All planned P1 checks pass with positive totals and zero skipped required tests.
- [ ] R-001 has no open high-severity implementation defect.
- [ ] Every acceptance criterion has passing evidence.
- [ ] Independent high-depth review has no unresolved HIGH/MEDIUM or consequence-blocking LOW finding.
- [ ] Application and release boundaries remain unchanged.

---

## Test Coverage Plan

P0/P1/P2/P3 express priority, not execution timing.

### P0 (Critical)

**Criteria**: Critical business, security, data-integrity, or compliance impact with no safe workaround.

No P0 row is planned: this internal tooling story has no source-supported critical application-user or data-integrity consequence.

**Total P0**: 0 tests, ~0 hours

### P1 (High)

**Criteria**: Core, frequent, or complex behavior with material user reach and a limited workaround.

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| --- | --- | --- | ---: | --- | --- |
| AC1/AC3/AC4 — accept current alias routes and reject concrete, missing, unknown, unsupported or substituted selections. | Integration | R-001 | 12 | DEV | The missing control crosses tracked configuration and preflight/catalog boundaries. Scenarios: ten-role census, eight route classes, supported efforts, concrete binding plant, unknown alias, unsupported effort, missing variant, substituted route, stale capability, source mismatch, no-product-input refusal. The safe workaround is to stop dispatch, which leaves delivery unresolved rather than recovering it. |
| AC2 — explicit provider-default handling never silently substitutes a route or retains an adapter effort control. | Unit | - | 4 | DEV | Supported explicit effort, unsupported-effort provider-default mapping, missing metadata refusal and fallback immutability. |
| AC4 — compiled metadata and harmless native three-level canary agree with the frozen alias route. | E2E | - | 5 | DEV | Harmless read-only root → story → leaf; distinct sessions, parentage and non-delegation; no product input. Alias/variant/hierarchy assertions must agree with source-bound compiled metadata. |
| AC3 — upstream target turnover needs no tracked model-ID migration and invalidates stale target evidence. | Integration | - | 3 | DEV | Two catalog fixtures resolve one alias differently: configuration bytes remain unchanged, stale concrete-target evidence is rejected, and fresh resolution is required before dispatch. |
| AC5 — hierarchy, permissions, frozen-route and independent-review controls remain intact. | Unit | - | 6 | DEV | Compare all fields outside intended routing/capability edits; plant a permission, parent/leaf allowlist, role-family or independent-route substitution and require failure. |

**Total P1**: 30 planned checks, ~4–8 hours

### P2 (Medium)

**Criteria**: Secondary behavior with narrower user reach and an acceptable workaround. None planned.

### P3 (Low)

**Criteria**: Rare, cosmetic, or experimental behavior with minimal impact and an easy workaround. None planned.

---

## Execution Strategy

**Philosophy:** Run local functional scenarios through the capped PR wrappers when they remain practical; defer only live/external or materially expensive qualification.

- **ATDD red:** run the focused alias-migration fixtures against the pre-change source and retain first-failing assertions before implementation.
- **Pull request:** run `scripts/dev/test-loop.sh` and, after the final edit, `scripts/dev/test-integration.sh`. Require positive totals and zero skipped required tests.
- **Nightly:** no new recurring suite.
- **Weekly:** no new recurring suite.
- **Changed source/catalog/runtime:** run read-only exact-source preflight and one bounded harmless native canary per distinct alias/control route before product dispatch. GitHub Actions remain paused.

---

## Resource Estimates

### Test Development Effort

| Priority | Count | Hours/Test | Total Hours | Notes |
| --- | ---: | --- | --- | --- |
| P0 | 0 | N/A | ~0 | No qualifying business consequence. |
| P1 | 30 | N/A | ~4–8 | Includes fixtures, runtime/native proof and review. |
| P2 | 0 | N/A | ~0 | None planned. |
| P3 | 0 | N/A | ~0 | None planned. |
| **Total** | **30** | **-** | **~4–8** | **~0.5–1 day** |

### Prerequisites

**Test Data:**

- Existing implementation-loop configuration and native-catalog fixtures with automatic scratch cleanup.
- Two dated catalog resolutions for the same alias; concrete targets appear only in evidence.

**Tooling:**

- Existing Node-based preflight suites and `scripts/dev/test-loop.sh`.
- `scripts/dev/test-integration.sh` for full regression.
- Installed OpenCode native launcher/canary for harmless hierarchy proof.

**Environment:**

- Exact changed worktree and installed OpenCode runtime.
- Live Synthetic capability access for dated qualification only; static tests remain offline.

---

## Quality Gate Criteria

### Pass/Fail Thresholds

- **P0 pass rate**: 100% (no P0 scenarios).
- **P1 pass rate**: 100% for this story; no waiver for a required alias, route or hierarchy defect.
- **High-risk mitigations**: R-001 complete before product dispatch.
- **Final NFR assessment**: deferred until implementation evidence exists.

### Coverage Targets

- **Acceptance criteria**: 100% mapped to planned evidence.
- **Active Synthetic roles**: 100% alias-bound with supported or explicit provider-default effort.
- **Required negative controls**: 100% named and red before dispatch.

### Non-Negotiable Requirements

- [ ] No high-risk item remains unmitigated.
- [ ] Every permission/security census passes.
- [ ] Planned reliability and maintainability evidence exists; no unearned final NFR judgment is recorded.

---

## Mitigation Plans

### R-001: Stale concrete model IDs and capability assumptions (Score: 9)

**Mitigation Strategy:**
1. Replace all active Synthetic role bindings with provider-owned aliases while preserving route distinctions.
2. Validate aliases and requested efforts against current capability evidence and native variants.
3. Refuse missing, unknown, unsupported, contradictory or substituted routes.
4. Requalify exact-source compiled metadata and the harmless native hierarchy before product work.

**Owner:** Story implementation
**Timeline:** Before product dispatch
**Status:** Planned
**Verification:** P1-01 static/catalog fixtures, exact-source runtime preflight, native canary and independent review.

---

## Assumptions and Dependencies

### Assumptions

1. The live 2026-12-31 capability response is evidence for this story's starting route selection, not permanent proof.
2. Provider-internal effort and subscription savings remain unavailable unless explicitly observed.
3. Aliases may change concrete targets between stories; requalification remains mandatory.

### Dependencies

1. Synthetic live capability API — required for fresh dated route qualification.
2. Existing native OpenCode installation — required for exact-source hierarchy and compiled-metadata proof.
3. Existing BMAD red/expand and capped verification workflows — required before completion.

### Risks to Plan

- **Risk**: Alias capabilities or concrete targets change during delivery.
  - **Impact**: A frozen route may become unsupported or its earlier target evidence stale.
  - **Contingency**: Stop dispatch, refresh evidence and select only a currently supported explicit or documented provider-default route without editing in a concrete model ID.

---

## Interworking & Regression

| Service/Component | Impact | Regression Scope |
| --- | --- | --- |
| `.opencode/opencode.json` | Alias model and variant metadata only. | Static role/permission/hierarchy and compiled-metadata checks. |
| `scripts/implementation-loop-preflight.mjs` | Alias inventory, effort and substitution validation. | Focused preflight static/native/runtime/catalog/readiness suites. |
| Loop contracts and source bindings | Remove stale concrete routing assumptions and bind exact source. | Loop self-test, source-security receipts and full integration. |
| Native canary/launcher | Prove the changed route classes without product work. | Harmless three-level hierarchy qualification. |

---

## Appendix

### Knowledge Base References

- `risk-governance.md` — risk classification and gates
- `probability-impact.md` — 1–3 scoring methodology
- `test-levels-framework.md` — test-level selection
- `test-priorities-matrix.md` — P0–P3 prioritization
- `nfr-criteria.md` — planned evidence boundary

### Related Documents

- Story: `_bmad-output/backlog/story-codex-0167-scoped-executor-plan.md`
- Architecture: `_bmad-output/planning-artifacts/implementation-loop.md`
- Contract: `AGENTS.md`
- Live starting evidence: `/tmp/synthetic-models-20261231.json` (local dated evidence, not a tracked active binding)

---

**Generated by**: BMad TEA Agent - Test Architect Module
**Workflow**: `bmad-tea-test-design`
**Version**: 4.0 (BMad v6)
