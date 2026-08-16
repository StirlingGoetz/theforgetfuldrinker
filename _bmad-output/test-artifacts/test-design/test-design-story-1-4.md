---
workflowStatus: 'complete'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
lastSaved: '2026-08-12'
inputDocuments:
  - _bmad-output/implementation-artifacts/1-4-ci-cd-release-machinery.md
  - _bmad-output/planning-artifacts/epics.md
  - _bmad-output/planning-artifacts/implementation-loop-manual.md
  - _bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/addendum.md
  - docs/monorepo.md
  - docs/devcontainer.md
  - docs/repo-setup.md
  - _bmad-output/project-context.md
---

# Test Design: Story 1.4 — CI/CD & Release Machinery

**Date:** 2026-08-12
**Author:** Stirling (TEA story-scoped, executed by Kilo per manual loop §3 step 3)
**Status:** Approved (story-scoped; E1 no-skip ATDD rule applies — party-review condition 2026-08-03)

---

## Executive Summary

**Scope:** Story-scoped test design for Story 1.4. The system under test is the `.github/` workflow set (`ci.yml`, `mobile-preview.yml`, `mobile-e2e.yml`, `scheduled-security.yml`, `release.yml`, gated-off `dependency-review.yml` + `codeql.yml`), `.github/dependabot.yml`, the network-import ban gate (`check-network-ban.sh` + Biome layer), the Maestro tripwire, `check-no-secrets.sh` CI-mode, `apps/mobile/eas.json`, and `docs/ci-cd.md`. Strategy: (a) **static structure tests** parse the committed YAML and assert the supply-chain posture (full-SHA pins, read-only `GITHUB_TOKEN`, no `pull_request_target`, GHAS gate-off comments, release-gate ordering) — deterministic, runner-free; (b) **live behavior tests** drive the real repo via `gh` against scratch PRs (per the epics interleave contract: AC2–AC4 are scripted assertions against workflow runs) — executed only in the authenticated devcontainer loop session, never in CI itself; (c) **fixture-driven gate tests** for the new network-ban gate and tripwire using the 1.1–1.3 harness.

**Risk Summary:**

- Total risks identified: 8
- High-priority (≥6): 4
- Critical categories: SEC (scratch probes carrying deliberately-vulnerable/broken state must never merge, never leak tokens), OPS (behavior probes flaky without strict hygiene; Free-tier feature surprises silently ignored)

**Coverage Summary:**

- P0: 7 (SHA pins + permissions model, frozen-lockfile drift red, vuln-dep red, fetch-ban red, network-ban gate fixtures, release-gate ordering, GHAS gate-off invariant)
- P1: 5 (clean-PR green, sweep CI-mode, tripwire FSM, Dependabot config shape, actionlint/syntax validation)
- P2: 3 (mobile-e2e stub + flow existence, EAS docs records, pins-table/docs completeness)
- **Total effort:** folded into ATDD/DEV (one story-day)

---

## Not in Scope

| Item | Reasoning | Mitigation |
|---|---|---|
| **Running `scripts/check-all.sh` in CI** | Many 1.1–1.3 tests assert the devcontainer/credential/adb environment — meaningless and red on GitHub runners | `ci.yml` runs the gates glob + curated CI-safe set; curation mechanism decided in DEV and documented |
| **Alex validation of CI security posture** | Story 1.5 owns the DevOps gate | This story only builds + self-tests; every spine row gets evidence hooks Alex cites |
| **EAS credentials / actual publish / store submission** | `EXPO_TOKEN` channel documented in 1.3; real publish is post-E7 | mobile-preview/release publish-shaped steps gated off with deferred-with-trigger comments |
| **GitHub-side settings writes (environments, Dependabot toggles, branch protection)** | Founder authority; plan-tier constraints | agent records verbatim founder steps in `docs/ci-cd.md`; plan-tier verified read-only via `gh api` |
| **`pull_request_target`-exposed builds of forked code** | Private repo, same-repo branches only — but the pattern is banned outright | structure test asserts `pull_request_target` absent from all workflows |
| **Real Android emulator E2E per PR** | Minutes-per-run cost vs Epic 1 placeholder value | recorded decision: mobile-e2e dispatch+weekly, cheap tripwire job PR-gated; revisit at Epic 2 harness (Story 2.6) |

---

## Risk Assessment

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation |
|---|---|---|---|---|---|---|
| R-001 | SEC | Scratch probe PRs (planted bad lockfile, planted vulnerable dep) accidentally merged — vulnerable/broken state lands on main | 2 | 3 | 6 | Branch names `ci-probe/<stamp>-<case>`; PR titles prefixed `[ci-probe DO-NOT-MERGE]`; probes closed + branches deleted (local+remote) in `trap` cleanup; probe PRs never target anything but main→closed (never merged); loop's own PR is the only merge |
| R-002 | SEC | Token leakage via `gh` output, run logs, or committing probe state into tracked files | 2 | 3 | 6 | `gh` output captured to files, never echoed with `--jq` of auth fields; probes only touch tracked repo files in scratch worktrees; fixture secrets follow 1.3's RFC 6761 / fake-shape discipline (pre-commit hook passes) |
| R-003 | OPS | Behavior probes flaky (runner queueing, `gh run watch` races, 30-min timeouts) blocking the loop | 2 | 3 | 6 | Polling with explicit timeout + run-id binding (capture run id at trigger, assert on that run only); probes sequential, never parallel; timeout = FAIL naming workflow+run, never skip-to-green; first-time-workflow mechanism verified (pull_request runs the workflow from the PR's merge commit — new `ci.yml` self-runs on this story's PR) |
| R-004 | OPS | Free-tier feature surprise silently ignored — environments/required-reviewers/Dependabot toggles assumed present | 2 | 2 | 4 | Read-only `gh api` verification at implementation, verbatim result + conclusion recorded in `docs/ci-cd.md` with date; UI-only toggles become verbatim founder steps |
| R-005 | TECH | Ban-gate false positives (string literals, comments, config/meta files like `metro.config.js`, Expo CLI internals) break legit PRs | 2 | 2 | 4 | Reuse `scan.mjs` state-machine tokenizer (comments/strings classified before matching); scope excludes config files, tests, scripts; fixtures include comment/string non-violations that must stay green |
| R-006 | SEC | `dependency-review.yml`/`codeql.yml` accidentally active despite GHAS-gate-off (default-on failure mode) | 1 | 3 | 3 — treated P0 | Gate-off mechanism defaults OFF when the variable is unset (`vars.GHAS_ENABLED == 'true'` guard — unset var ≠ true); structure test asserts the guard + verbatim comment in both files |
| R-007 | OPS | Release gate bypass: typed-confirmation matched sloppily (casing/whitespace/alternate input) or publish steps missing the gate `if:` | 2 | 2 | 4 | `test-release-gate.sh` statically parses: exactly one confirmation input, one check step with exact-literal comparison, every publish-shaped step gated on the check output, SBOM/provenance artifact steps ungated |
| R-008 | TECH | Action pin drift: annotated-tag SHA vs commit SHA mismatch, or a `@vN` ref sneaks in later | 2 | 2 | 4 | Pin-resolution procedure recorded (peel annotated tags to commit SHA via `gh api .../git/refs/tags`); structure test asserts 40-hex on every `uses:` line in every workflow forever |

---

## NFR Planning (security/reliability in scope)

| NFR | Threshold / requirement | Validation scenario | Evidence artifact |
|---|---|---|---|
| Supply-chain | Every action full-SHA pinned; no long-lived tokens; read-only token default; OIDC for release signing | `test-ci-structure.sh` (P0) | structure test output; `docs/ci-cd.md` pins table |
| Secret posture | No secrets consumed in CI beyond OIDC; sweep runs in CI without false positives | `test-ci-structure.sh` + CI sweep green run | `check-no-secrets.sh` CI-mode run log |
| Vulnerability detection | Known-vulnerable dep fails named | behavior probe (b) | `gh run` log capture in ATDD/behavior test record |
| Reliability of gate | Clean PR fully green (no false-red) | behavior probe (d) | clean-PR run conclusion `success` |
| Free-tier honesty | Every unavailable control recorded deferred-with-trigger | plan-tier verification record | `docs/ci-cd.md` deferred inventory (dated) |

---

## Coverage Plan (AC → scenario → priority)

| AC | Scenario | Priority | Test (scripts/tests/) |
|---|---|---|---|
| 1 | All 7 workflows + dependabot.yml exist; every `uses:` 40-hex with tag comment; top-level `permissions: contents: read` everywhere; job-level elevations named + justified only; no `pull_request_target`; no `${{ secrets.* }}` outside documented gates | P0 | `test-ci-structure.sh` |
| 4 | `dependency-review.yml` + `codeql.yml` carry the verbatim GHAS-gating comment and a default-off guard (`vars.GHAS_ENABLED == 'true'`); Semgrep CE job present in the PR-triggered set | P0 | `test-ci-structure.sh` (arm) |
| 2 | Bad-lockfile scratch PR → `ci.yml` fails, run log contains the named drift diagnostic | P0 | `test-ci-behavior.sh` (case a) |
| 3 | Vulnerable-dep scratch PR → audit/OSV job fails naming the package | P0 | `test-ci-behavior.sh` (case b) |
| 3 | `fetch(` in app code scratch PR → network-ban gate job fails | P0 | `test-ci-behavior.sh` (case c) |
| 1, 3 | Gate fixtures: `fetch(`, `new XMLHttpRequest`, `new WebSocket`, `axios`/`node:https`/`ws` imports (+ multi-line + require forms) → named violations; comments/string literals/config files/tests → clean | P0 | `test-network-ban.sh` (+ `fixtures/network-ban/**`) |
| 5 | Release gate ordering statically proven (one confirmation input; exact-literal check; publish steps gated; SBOM/provenance steps ungated and artifact-uploaded); plan-tier record present in docs | P0 | `test-release-gate.sh` |
| 2 | Trivial clean scratch PR → all PR-triggered workflows conclude `success` | P1 | `test-ci-behavior.sh` (case d) |
| 1 | Sweep CI-mode: `CI=true` restricts to repo+history scan (env/config arms skipped with printed rule); fails loudly with missing root; non-CI mode unchanged | P1 | arm inside `test-no-secret-sweep.sh` (extend) |
| 1 | Tripwire FSM: placeholder-era → green; real-routes + stale placeholder-only flow → red naming tripwire; real-routes + real flow present → green | P1 | `test-tripwire.sh` (+ `fixtures/tripwire/**`) |
| 1 | Dependabot config shape: npm weekly grouped (named groups), actions weekly, PR limit set, no auto-merge workflow present anywhere in `.github/` | P1 | `test-ci-structure.sh` (arm) |
| 1 | Workflow YAML validity: actionlint (or equivalent syntax assertion) passes on every workflow — planted syntax error caught | P1 | `test-ci-structure.sh` (arm; tool per DEV decision) |
| 1 | mobile-e2e: `.maestro/placeholder-smoke.yaml` asserts the actual placeholder content of `apps/mobile/app/index.tsx` (single-source: flow's expected string extracted from app source at test time); Maestro pin recorded in docs pins table | P2 | arm inside `test-ci-structure.sh` |
| 5 | EAS channels + runtime-version documented; `eas.json` profiles carry `channel`; app.json runtimeVersion policy recorded | P2 | arm inside `test-release-gate.sh` |
| 1–5 | Docs completeness: `docs/ci-cd.md` sections (inventory, pins table, permissions model, deferred-with-trigger inventory, tripwire contract, runbook, founder steps) | P2 | arm inside `test-ci-structure.sh` |

**Gate contract (new gates):** `check-network-ban.sh` and `check-maestro-tripwire.sh` follow the 1.2 invariants: optional `[target-root]`; `VIOLATION:` line per offender; non-zero exit; non-vacuous (fail on missing input); pure bash + node (`scan.mjs` reuse) — zero new devDependencies.

---

## Execution Strategy

- **PR (GitHub CI):** `ci.yml` (install/frozen-lockfile, gates glob incl. sweep CI-mode + network ban, lint/typecheck/test/build, audit+OSV, Semgrep CE, tripwire) + `mobile-preview.yml` stub. Target: < 15 min.
- **Scratch live probes (loop session only, never in CI):** `test-ci-behavior.sh` — the four-case ATDD/behavior proof against the real repo.
- **Weekly/Dispatch:** `scheduled-security.yml` (weekly + manual), `mobile-e2e.yml` (dispatch + weekly, Maestro stub), `release.yml` (manual dispatch only).
- **Local (terminal step):** `scripts/check-all.sh` — all gates + all tests including the live probes (auth precondition documented).

## Resource Estimates

- P0: ~3–5 h (structure test + gates + behavior probes)
- P1: ~2–3 h
- P2: ~1–2 h
- Total: within one story-day, folded into ATDD/DEV

## Gate / Exit Criteria

- Red phase: the 5 test files (`test-ci-structure.sh`, `test-ci-behavior.sh`, `test-release-gate.sh`, `test-network-ban.sh`, `test-tripwire.sh` + extended sweep arm) fail pre-implementation for named reasons (missing `.github/`, missing gates/workflows), recorded in the ATDD checklist.
- Green phase: all pass post-implementation; the four live behavior probes are executed against real scratch PRs with run URLs recorded in the story's Debug Log; fixtures still produce named violations; scratch state cleaned up (verified open-PR list + branch list).
- Traceability (step 9) binds every AC to a P0/P1 scenario; plan-tier unavailability findings are listed explicitly with their deferred-with-trigger record — never silently dropped; gate decision recorded in `traceability-story-1-4.md`.
