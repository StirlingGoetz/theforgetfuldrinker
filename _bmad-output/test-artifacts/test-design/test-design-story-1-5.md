---
workflowStatus: 'complete'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
lastSaved: '2026-08-14'
inputDocuments:
  - _bmad-output/implementation-artifacts/1-5-security-posture-completion-alex-validation-gate.md
  - _bmad-output/planning-artifacts/epics.md
  - _bmad-output/planning-artifacts/implementation-loop-manual.md
  - _bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/addendum.md
  - .agents/skills/bmad-agent-devops/references/data/infrastructure-checklist.md
  - docs/repo-setup.md
  - docs/ci-cd.md
  - docs/devcontainer.md
  - docs/monorepo.md
---

# Test Design: Story 1.5 — Security Posture Completion & Alex Validation Gate

**Date:** 2026-08-14
**Author:** Stirling (TEA story-scoped, executed by Kilo per manual loop §3 step 3)
**Status:** Approved (story-scoped; E1 no-skip ATDD rule applies — party-review condition 2026-08-03)

---

## Executive Summary

**Scope:** Story-scoped test design for Story 1.5. The system under test is NOT a code component — it is the *record set produced by the Alex validation*: the validation report (`_bmad-output/infra-artifacts/validation-report-story-1-5.md`), its plan-tier audit table, the DevOps-gate record in `docs/repo-setup.md` and `sprint-status.yaml`, and the supply-chain ratchet state in `pnpm-workspace.yaml`. The epics interleave contract is explicit: **the observable behavior is the validation report itself — the ATDD scaffold asserts "validation report exists with zero open findings" and fails until Alex's review + remediation completes.** Strategy: (a) **content/structure tests** parse the record set with a frozen contract (front-matter shape, section coverage, verdict grammar, evidence-forcing on every COMPLIANT row, zero open findings); (b) **cross-consistency tests** assert the single gate decision is recorded identically in its three records (report front-matter, docs, sprint-status); (c) **ratchet tests** exercise the time-sensitive supply-chain invariants (no stale-dated exclusions, minimal build allowlist, dated image-size halves) against `pnpm-workspace.yaml`; (d) **physical-existence arms** re-assert that named compensating controls exist in their files (release-gate ordering in `release.yml`), not merely in prose. Live commands (`pnpm audit`, `osv-scanner`, `gh api` reads) are executed by the validation itself and recorded in the report as evidence — the tests assert the *records* and re-runnable evidence references, never fake green output.

**Risk Summary:**

- Total risks identified: 7
- High-priority (≥6): 4
- Critical categories: SEC (a validation that half-audits the security posture *is* a security hole), PROC (checklist theater: compliance claimed without evidence; honest-self-review framing lost)

**Coverage Summary:**

- P0: 8 (report existence+shape, evidence-forcing parse, zero open findings, 16-section coverage, spine-row coverage, gate triple-consistency, stale-exclusion prune, compensating-controls physically present)
- P1: 6 (verdict grammar, N/A justification presence, findings register closed-with-evidence, ratchet invariants 10080/allowlist/override preservation, audit+OSV green evidence recorded, sprint-status schema preservation)
- P2: 2 (method honesty string verbatim, founder-step records present where API-403)

---

## Test Strategy

### Risk Assessment

| ID | Risk | Cat | Prob | Impact | Score | Approach |
|---|---|---|---|---|---|---|
| R1 | Compliance theater — rows marked compliant with no evidence (module's own evidence-forcing rule violated) | SEC | 2 | 9 | 18 | Test: every `COMPLIANT` verdict line MUST contain `evidence:` (parser-enforced) + AA spot-verification of a sample |
| R2 | Findings silently dropped — report ships with open findings or a findings register without closing evidence | SEC/PROC | 2 | 9 | 18 | Test: `open_findings: 0`, zero `OPEN` rows, every F-n has remediation + re-validation evidence |
| R3 | Plan-tier boundary mis-stated — a Free-gated control listed as available (false positive) or a Free-available control listed as gated (false negative) | OPS | 2 | 7 | 14 | Test: fixed enumerated catalog (9 controls) each present with posture label + named compensating control or active-record |
| R4 | Gate decision recorded in one place only (docs says PASSED, sprint-status silent) or inconsistent across records | PROC | 2 | 7 | 14 | Test: triple-record consistency (report front-matter ↔ docs/repo-setup.md ↔ sprint-status.yaml) |
| R5 | Stale-dated `minimumReleaseAgeExclude` entries rot past their removal dates and silently weaken minimumReleaseAge governance | SEC | 3 | 6 | 18 | Test: no exclusion whose recorded date ≤ today remains; entries dated in the future kept; `minimumReleaseAge: 10080` intact |
| R6 | Scope creep into vendored checklist/structured skill trees or app code during remediation | PROC | 2 | 5 | 10 | Story-file DO-NOT rules + adversarial review layer |
| R7 | `gh api` 403 under fine-grained PAT misread as "control unavailable" without user-verifiable founder steps | OPS | 2 | 5 | 10 | Test: founder-step records required for every 403-recorded item; live arms attempted and recorded verbatim |

### Coverage Plan

| AC | Scenario | Test arm | Priority | Level |
|---|---|---|---|---|
| AC1/AC2 | Report exists at canonical path with frozen front-matter shape | `test-validation-report.sh` — file exists; `open_findings: 0`; `gate: PASSED`; `sections_covered: 16`; `method` verbatim "structured self-review against external checklist — not an independent audit" | P0 | record |
| AC1 | All 16 checklist sections present | same — `## Section <n>` markers for 1..16 (source ordinal grid over the vendored checklist) | P0 | record |
| AC1 | Evidence-forcing enforced | same — every `COMPLIANT` line carries `evidence:`; violation fails naming the line | P0 | record |
| AC1 | Every spine row cited by 1.1–1.4 covered | same — report contains the named rows: Repo security conventions · GitHub remote · Stack toolchain · Stack CI · Monorepo conventions · Constitution dependency policy | P0 | record |
| AC2 | Findings register closed with evidence | same — zero lines matching OPEN verdict; every `F-<n>` row shows remediation + re-validation reference | P0 | record |
| AC1/3 | N/A rows justified (not blank) | same — every `N/A` verdict carries `N/A —` + justification text | P1 | record |
| AC1 | Verdict grammar stable | same — verdict vocabulary restricted to COMPLIANT / NON-COMPLIANT / N/A (+ CLOSED findings), no ad-hoc statuses sneaking into rows | P1 | record |
| AC2 | Remediation runs sustainable | same — test re-runnable post-remediation; assert against final report only | P1 | process |
| AC3 | Plan-tier audit table: fixed control catalog | `test-plan-tier-audit.sh` — 9 gated controls each present with `deferred-with-trigger` + mitigating-control column: branch-protection rulesets; required checks; auto-merge; CODEOWNERS enforcement; secret scanning; push protection; dependency review; CodeQL; environment required-reviewers | P0 | record |
| AC3 | Free-available controls verified active | same — Dependabot (config file + evidence ref) and Actions (enabled, evidence ref) marked ACTIVE with evidence | P0 | record |
| AC3/1.4 | Compensating controls physically present, not just documented | same — `release.yml` contains `workflow_dispatch` + exact-literal typed confirmation + publish-gate ordering (cross-assert; test-release-gate.sh stays authoritative); `dependency-review.yml`/`codeql.yml` gate-off mechanism + verbatim GHAS comment; `ci.yml` deps job (pnpm audit + OSV) + Semgrep job present | P0 | cross-file |
| AC3/SEC | API-403 items carry verbatim founder steps | same — any `403`/`UI-only` record in the audit table implies a `founder steps:` entry in the docs record | P2 | record |
| AC4 | Triple-record gate consistency | `test-devops-gate.sh` — report front-matter `gate: PASSED` ↔ `docs/repo-setup.md` contains "DevOps gate: PASSED" + report path ↔ `sprint-status.yaml` contains the gate note line | P0 | cross-record |
| Ratchet | No stale-dated exclusions | `test-supply-chain-ratchet.sh` — parse every `remove after D` date in `minimumReleaseAgeExclude`; fail naming any D ≤ run date | P0 | config |
| Ratchet | Cooling period + minimal allowlist + patch overrides preserved | same — `minimumReleaseAge: 10080`; `allowBuilds` contains only `esbuild`; 1.4 patch `overrides:` block still pins the four remediated advisories | P1 | config |
| Ratchet | image-size halves consistent + unexpired | same — `auditConfig.ignoreGhsas` entries carry `REMOVE 2026-09-12` markers; `osv-scanner.toml` carries `ignoreUntil` 2026-09-12 | P1 | config |
| Ratchet | Lockline-level audits green (evidence) | same — report records `pnpm audit` + `osv-scanner` green with run evidence (command + date); re-run executed by validation arm in check-all flow | P1 | record+live |

### Test Environment & Data

- Pure local repo-content tests — no fixtures, no scratch state, no network **except** the validation-arm `pnpm audit`/`osv-scanner` invocations, which run only in the authenticated loop session and whose outcomes are recorded in the report (never run inside GitHub CI — mirrors 1.4's live-arms-out-of-CI curation rule).
- `gh api` reads: attempted live, outcomes (success/403) recorded verbatim in the audit table; tests assert the *record*, not the API.
- The ATDD red phase proves: report absent, gate records absent, stale exclusions present — a meaningful red, not a tautology (stale-exclusion test fails TODAY on committed state: 2026-08-12/13/14-dated entries exist in `pnpm-workspace.yaml`).

### Deviations & Honesty Records

- The module's checklist is cloud-shaped (§§3,4,6,9,13,14,15 largely inapplicable to a private Free-class repo): N/A-with-justification per the checklist's own preamble — recorded honestly, not covered by fabrication.
- Validation *authorship* is Alex-as-persona executed by Kilo in this loop — the story's own wording ("structured self-review against an external checklist, not an independent audit") is the `method` front-matter value, verbatim.
- GitHub-side settings requiring UI writes (GHAS toggles, Dependabot enablement if off) are recorded as verbatim founder steps; the agent never mutates repo settings.

### Execution Order

1. Red phase: the 4 test scripts (`test-validation-report.sh`, `test-plan-tier-audit.sh`, `test-devops-gate.sh`, `test-supply-chain-ratchet.sh`) fail pre-implementation for named reasons (report absent; audit table absent; gate records absent; stale-dated exclusions present), recorded in the ATDD checklist.
2. Implementation: Alex validation execution → report → remediation → ratchet prune → plan-tier audit → gate record.
3. Green phase: all 4 scripts pass against the final record set; lockfile-neutral proof (`test-frozen-lockfile.sh`, full `check-all.sh` after prune).
4. Traceability (step 9) binds the ACs to these P0/P1 scenarios; the quality-gate decision is recorded in `traceability-story-1-5.md` and mirrored in the report's gate decision block.
