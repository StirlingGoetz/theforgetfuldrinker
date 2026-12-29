---
runScope: story
runKey: story-forgetfuldrinker--e1-s5
storyId: '1.5'
storyKey: !!str forgetfuldrinker--e1-s5
ticketRef: 1.5 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e1-s5.md
workflowType: testarch-atdd
epic: 'Epic 1 — Build & Tooling'
date: '2026-08-14'
implementationStatus: red-phase-scaffolds-recorded
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-1-5-security-posture-completion-alex-validation-gate.md
  storyId: '1.5'
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-1-5-security-posture-completion-alex-validation-gate.md
resolvedSources: []
---

# ATDD Checklist — Story 1.5: Security Posture Completion & Alex Validation Gate

E1 no-skip ATDD rule (loop manual §3 step 4, party-review condition 2026-08-03): red-phase acceptance scaffolds exist and fail BEFORE any implementation. The observable behavior under test is the validation record set itself: "validation report exists with zero open findings" (epics interleave contract).

## Scaffolds

| Script | AC | Red reason (observed 2026-08-14) |
|---|---|---|
| `scripts/tests/test-validation-report.sh` | 1, 2 | FAIL: report absent (`_bmad-output/infra-artifacts/validation-report-story-1-5.md` does not exist) |
| `scripts/tests/test-plan-tier-audit.sh` | 3 | FAIL: report absent (AC1 precondition not met) |
| `scripts/tests/test-devops-gate.sh` | 4 | FAIL: report absent (AC1 precondition not met) |
| `scripts/tests/test-supply-chain-ratchet.sh` | kickoff scope | FAIL: stale-dated `minimumReleaseAgeExclude` entries present (dates 2026-08-12, 2026-08-13, 2026-08-14 ≤ run date) — **this red is exercised against real committed state**, not a fixture |

## Red-phase run (2026-08-14, worktree `agent/E1-S5`)

```text
FAIL [AC1/AC2 validation report]: validation report absent: _bmad-output/infra-artifacts/validation-report-story-1-5.md (Alex validation not yet executed) — rc=1
FAIL [AC3 plan-tier audit]: validation report absent: .../validation-report-story-1-5.md (AC1 not yet executed) — rc=1
FAIL [AC4 DevOps gate record]: validation report absent: .../validation-report-story-1-5.md (AC1 not yet executed) — rc=1
FAIL [S5 supply-chain ratchet]: stale-dated minimumReleaseAgeExclude entries not pruned (dates: 2026-08-12 2026-08-13 2026-08-14) — rc=1
```

## Green-phase contract (what "done" looks like)

1. `test-validation-report.sh` — report file exists with frozen front-matter (`open_findings: 0`, `gate: PASSED`, `sections_covered: 16`, verbatim `method` honesty string), all 16 section markers, evidence-forcing parse clean (every COMPLIANT row carries `evidence:`), zero OPEN rows, findings register all Closed, every N/A justified, all spine rows cited by 1.1–1.4 named.
2. `test-plan-tier-audit.sh` — plan-tier audit table enumerates the 9 fixed gated controls each with `deferred-with-trigger` + named compensating control; Dependabot + GitHub Actions verified ACTIVE with evidence; compensating controls physically present (`release.yml` workflow_dispatch + RELEASE typed confirmation, GHAS-gating comments in gated workflows, `ci.yml` audit + Semgrep jobs); API-403/UI-only items carry founder-step records.
3. `test-devops-gate.sh` — gate decision consistent across report front-matter, `docs/repo-setup.md`, and `sprint-status.yaml`.
4. `test-supply-chain-ratchet.sh` — no stale-dated exclusions; `minimumReleaseAge: 10080` intact; `allowBuilds` minimal (esbuild only); 1.4 patch overrides preserved; image-size halves dated + unexpired.

## Validation vs checklist (test-design trace)

Test design: `_bmad-output/test-artifacts/test-design/test-design-story-1-5.md` — P0 arms: report existence+shape, evidence-forcing, zero-open, 16-section, spine coverage, gate triple-consistency, stale prune, physical compensating controls. P1/P2 arms: verdict grammar, N/A justification, findings-register evidence, ratchet invariants, audit-green evidence, sprint-status schema preservation, method string, founder-step records.

## Incidents

- Scaffold authoring incident (inconsequential): `test-devops-gate.sh` line 7 was written with a corrupted byte in the `REPO_ROOT` boilerplate (parse error `unexpected EOF while looking for matching '"'`); replaced with a byte-exact copy from `test-validation-report.sh`. Took effect pre-red; red outcomes above were observed on the corrected file. No implementation state existed yet.
