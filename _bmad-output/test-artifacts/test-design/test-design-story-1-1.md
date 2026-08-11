---
workflowStatus: 'complete'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
lastSaved: '2026-08-10'
---

# Test Design: Story 1.1 — Repository Initialization & Secret/PII Hygiene Gates

**Date:** 2026-08-10
**Author:** Stirling (TEA story-scoped, executed by Kilo per manual loop §3 step 3)
**Status:** Approved (story-scoped; E1 no-skip ATDD rule applies — party-review condition 2026-08-03)

---

## Executive Summary

**Scope:** Story-scoped test design for Story 1.1 (`1-1-repository-initialization-secret-pii-hygiene-gates`). No app code exists; the system under test is the repository's git configuration, hooks, and history. All tests are bash assertion scripts against observable git/filesystem behavior (jest-expo/RNTL land in Epic 2; Maestro stubs in 1.4).

**Risk Summary:**

- Total risks identified: 6
- High-priority risks (≥6): 2
- Critical categories: SEC (secret/PII leakage into publishable history), OPS (auth bridge fragility)

**Coverage Summary:**

- P0 scenarios: 5 (AC3, AC4, AC5, AC6, AC1-auth) — every gate behavior
- P1 scenarios: 3 (AC2 config assertions, AC7 doc record, edge cases)
- P2/P3 scenarios: 2 (hook performance sanity, idempotent re-run)
- **Total effort**: ~2–4 hours (script authoring + execution, folded into ATDD/DEV)

---

## Not in Scope

| Item | Reasoning | Mitigation |
|---|---|---|
| **CI wiring of the gate scripts** | Story 1.4 owns `.github/workflows` | Scripts live in `scripts/tests/` so 1.4 wires them verbatim |
| **Devcontainer durability of the bridge** | Story 1.3 owns durable config | Manual steps recorded verbatim in `docs/repo-setup.md` as 1.3 input |
| **App-level test frameworks** | No app code until Epic 2 | Plain bash; no jest/RNTL dependency |
| **GitHub-side secret scanning verification** | GHAS-gated on private repos (deferred-with-trigger) | AC7 records the classification; gitleaks layers compensate |

---

## Risk Assessment

### High-Priority Risks (Score ≥6)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner | Timeline |
|---|---|---|---|---|---|---|---|---|
| R-001 | SEC | A secret or personal email enters git history before the hook is effective (hook installed after commits, or planted fixtures accidentally committed) | 2 | 3 | 6 | Hook installed and proven (AC3–5) before any real content lands beyond initial commit; planted fixtures live only in temp/index during tests, never in tree; full-history scan (AC6) is the backstop; pre-initial-commit sweep of existing workspace docs | Kilo | 2026-08-10 |
| R-002 | OPS | Credential bridge silently breaks (helper path is VS Code-session-ephemeral) and pushes fail mid-story or for later stories | 2 | 3 | 6 | `test-git-auth-bridge.sh` asserts non-interactive auth; manual steps recorded for 1.3 durable config; failure mode is loud (auth error), never falls back to embedded credentials | Kilo | 2026-08-10 |

### Medium-Priority Risks (Score 3-4)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner |
|---|---|---|---|---|---|---|---|
| R-003 | SEC | PII rule false-negatives: obfuscated/alias emails (e.g. `name+tag@domain`, display-name formats) bypass the hook | 2 | 2 | 4 | Fixture matrix covers plain + plus-aliased + subdomain variants; noreply allowlist is exact-suffix `@users.noreply.github.com` | Kilo |
| R-004 | TECH | PII rule false-positives on legitimate doc content (example emails in planning docs) blocking commits | 2 | 2 | 4 | Pre-initial-commit sweep identifies existing occurrences; allowlist entries only with documented justification; fixture includes noreply-positive control | Kilo |

### Low-Priority Risks (Score 1-2)

| Risk ID | Category | Description | Probability | Impact | Score | Action |
|---|---|---|---|---|---|---|
| R-005 | OPS | gitleaks version drift changes CLI flags (`protect --staged` is v8) | 1 | 2 | 2 | Pin expected major version in hook (fail loud on gitleaks < 8) |
| R-006 | BUS | Repo-creation API call creates repo with wrong visibility/name | 1 | 2 | 2 | Assert `private:true` + exact full_name after creation before any push |

---

## NFR Planning

| NFR Category | Requirement / Threshold | Risk Link | Planned Validation | Evidence Needed |
|---|---|---|---|---|
| Security | No secret/PII in history from commit zero (spine: Repo security row) | R-001, R-003 | Full-history gitleaks scan + author-email check (AC6) | `test-history-hygiene.sh` output |
| Compliance | GHAS-gating classification recorded deferred-with-trigger (AC7) | — | Doc assertion: `docs/repo-setup.md` contains the classification block | grep assertion in `test-history-hygiene.sh` |
| Reliability | Git auth works non-interactively via bridge (AC1) | R-002 | `git ls-remote` exit-0 assertion | `test-git-auth-bridge.sh` output |

**Unknown thresholds:** none — all gates are binary observable behaviors.

---

## Entry Criteria

- [x] Story file authored and status `ready-for-dev` (`_bmad-output/implementation-artifacts/1-1-repository-initialization-secret-pii-hygiene-gates.md`)
- [x] Environment facts verified (gitleaks 8.30.1, git 2.39.5, bridge credential works, remote 404)
- [ ] ATDD red-phase scaffolds exist and fail (loop step 4)

## Exit Criteria

- [ ] All P0 tests passing (100% — no exceptions; security category passes 100%)
- [ ] All P1 tests passing
- [ ] AC6 history scan clean; noreply-only author emails
- [ ] `docs/repo-setup.md` records manual bridge steps + GHAS classification

---

## Test Coverage Plan

### P0 (Critical) — run on every relevant commit; ATDD red-phase first

| Requirement | Test Level | Risk Link | Test Count | Test Script | Observable Behavior |
|---|---|---|---|---|---|
| AC3 planted secret rejected | E2E (git behavior) | R-001 | 1 | `scripts/tests/test-precommit-secret-gate.sh` | Stage file w/ gitleaks fixture secret → `git commit` fails, output names finding, `git rev-parse HEAD` unchanged (no commit object) |
| AC4 planted PII rejected | E2E (git behavior) | R-001, R-003 | 1 | `scripts/tests/test-precommit-pii-gate.sh` | Stage file w/ personal email (plain + plus-alias variants) → commit fails, finding named, no commit object |
| AC5 clean commit succeeds | E2E (git behavior) | R-004 | 1 | `scripts/tests/test-precommit-clean-pass.sh` | Stage clean file incl. noreply address → commit succeeds |
| AC6 history hygiene | E2E (git behavior) | R-001 | 1 | `scripts/tests/test-history-hygiene.sh` | `gitleaks git` full-history scan: zero findings; `git log` author/committer emails ⊆ {`StirlingGoetz@users.noreply.github.com`} |
| AC1 bridge auth | E2E (git behavior) | R-002 | 1 | `scripts/tests/test-git-auth-bridge.sh` | `GIT_TERMINAL_PROMPT=0 git ls-remote` exits 0; no token in env/files (assert no `GH_TOKEN`-bearing file created) |

**Total P0**: 5 tests

### P1 (High) — run before story close

| Requirement | Test Level | Risk Link | Test Count | Test Script | Observable Behavior |
|---|---|---|---|---|---|
| AC2 repo config | E2E (git behavior) | — | 1 | `scripts/tests/test-repo-config.sh` | `.git` exists on branch `main`; `git config --local user.email` = noreply; `.gitignore` contains each mandated pattern; remote `origin` URL exact; `core.hooksPath` = `.githooks` |
| AC7 GHAS classification | Static (doc assertion) | — | 1 | (folded into `test-history-hygiene.sh`) | `docs/repo-setup.md` contains: GHAS-gated classification, deferred-with-trigger, compensating layers named (pre-commit gitleaks + CI scan) |
| R-006 repo properties | API assertion | R-006 | 1 | (folded into `test-git-auth-bridge.sh`) | `GET /repos/StirlingGoetz/theforgetfuldrinker` → `private:true`, `full_name` exact |

**Total P1**: 3 tests

### P2/P3 (Medium/Low) — run nightly/on-demand

| Requirement | Test Level | Test Count | Notes |
|---|---|---|---|
| Hook runtime sanity | Component | 1 | Pre-commit hook completes < 10 s on a small staged set (informational; guards R-005-adjacent perf annoyance) |
| Idempotent re-run | Component | 1 | Running each gate script twice yields identical verdicts (no fixture residue: temp index/tree restored) |

**Total P2/P3**: 2 tests

---

## Execution Order

### Smoke / P0 (all < 1 min total)

- [ ] `test-git-auth-bridge.sh`
- [ ] `test-repo-config.sh`
- [ ] `test-precommit-secret-gate.sh`
- [ ] `test-precommit-pii-gate.sh`
- [ ] `test-precommit-clean-pass.sh`
- [ ] `test-history-hygiene.sh`

### P1/P2 — same pass; P3 informational only

Execution model: **PR** = all scripts (total < 15 min by two orders of magnitude); Story 1.4 wires the set into `ci.yml`.

---

## Resource Estimates

| Priority | Count | Hours/Test | Total Hours |
|---|---|---|---|
| P0 | 5 | 0.3 | 1.5 |
| P1 | 3 | 0.25 | 0.75 |
| P2/P3 | 2 | 0.25 | 0.5 |
| **Total** | **10** | — | **~2–4 h** (folded into ATDD + DEV) |

### Prerequisites

**Test data/fixtures:** planted-secret fixture (AKIA-pattern AWS-style key, deliberately NOT the canonical AWS docs example — gitleaks' default config allowlists that one; verified against gitleaks 8.30.1); planted-PII fixtures (fictional personal emails — plain, plus-aliased, and personal-domain variants; literal addresses live only in `scripts/tests/`, the planted-fixture path excluded from the PII rule); positive control (the GitHub noreply identity). Fixtures are constructed in scratch repos (`mktemp`) — the real repo's tree, index, and history stay clean.

**Tooling:** gitleaks 8.30.1 (assert major ≥ 8 in hook), git 2.39.5, bash, curl (bridge assertions).

**Environment:** this devcontainer; bridge credential present.

---

## Quality Gate Criteria

- **P0 pass rate**: 100% (no exceptions)
- **P1 pass rate**: 100% (story gate, stricter than default ≥95% — security story)
- **Security scenarios**: 100% pass
- **High-risk mitigations**: R-001, R-002 closed before story close
- Full NFR PASS/CONCERNS/FAIL deferred to `nfr-assess` when evidence exists (traceability step 9 records the gate decision)

---

## Mitigation Plans

### R-001: Secret/PII enters history pre-hook (Score: 6)

**Mitigation Strategy:** Ordering control — implement hook → prove AC3–5 on planted fixtures (temp-index, no tree pollution) → only then land further real commits; pre-initial-commit sweep of existing docs with the same config; AC6 full-history scan as backstop.
**Owner:** Kilo · **Timeline:** 2026-08-10 · **Status:** Planned
**Verification:** `test-history-hygiene.sh` exit 0 on final history.

### R-002: Credential bridge fragility (Score: 6)

**Mitigation Strategy:** Assert bridge before any push; record manual steps verbatim for 1.3; no fallback credential ever written.
**Owner:** Kilo · **Timeline:** 2026-08-10 · **Status:** Planned
**Verification:** `test-git-auth-bridge.sh` exit 0 with `GIT_TERMINAL_PROMPT=0`.

---

## Assumptions and Dependencies

### Assumptions

1. The VS Code remote-containers credential helper is the operative GCM bridge in this session (verified 2026-08-10); Story 1.3 replaces reliance on session-ephemeral paths with durable config.
2. The bridged token has `repo` scope sufficient to create a private repo (verified via `POST /user/repos` at implementation time; if not, escalation to Stirling — human creates the repo).
3. Existing workspace docs contain no unremediable PII (verified by pre-commit sweep at implementation time).

### Dependencies

1. Windows host GCM session active — required now (satisfied; verified via credential fill).
2. GitHub API reachable — satisfied.

---

## Follow-on Workflows (Manual)

- `testarch-atdd` generates the failing P0 scaffolds (loop step 4, next).
- `testarch-automate` + `testarch-test-review` harden coverage post-implementation (loop step 6).
- `testarch-trace` records traceability + gate decision (loop step 9).

---

**Generated by**: BMad TEA Agent - Test Architect Module (story-scoped)
**Workflow**: `bmad-testarch-test-design` · **Story**: 1.1 · **Loop**: implementation-loop-manual.md §3 step 3
