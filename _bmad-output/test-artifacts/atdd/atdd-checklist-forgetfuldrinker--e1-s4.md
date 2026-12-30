---
runScope: story
runKey: story-forgetfuldrinker--e1-s4
storyId: '1.4'
storyKey: !!str forgetfuldrinker--e1-s4
ticketRef: 1.4 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e1-s4.md
workflowType: testarch-atdd
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-1-4-ci-cd-release-machinery.md
resolvedSources: []
---
# ATDD Checklist — Story 1.4: CI/CD & Release Machinery

**Date:** 2026-08-12 · **Phase:** RED (pre-implementation, loop §3 step 4) · **Worktree:** agent/E1-S4 @ a7a5949+scaffolds

Red-phase scaffolds authored BEFORE any implementation (E1 no-skip ATDD rule — non-negotiable ordering; party-review condition 2026-08-03; epics Story 1.4 interleave contract: the CI-behavior tests (AC2–AC4) are scripted assertions against workflow runs and fail before the workflows exist).

**Incident note:** the agent worktree directory was externally deleted once mid-step-4 (root-owned `/tmp/kilo` + `.git/worktrees` admin data vanished); branch `agent/E1-S4` and commits survived — worktree re-created on the existing branch, scaffolds re-authored, red record below is from the re-created worktree.

## Scaffold results (all red at author time)

| Test | ACs | Red result (named reasons) |
|---|---|---|
| `test-ci-structure.sh` | 1, 4 | FAIL — `.github/workflows` absent (all 7 inventories), `.github/dependabot.yml` absent, `.maestro/placeholder-smoke.yaml` absent, `apps/mobile/eas.json` absent, `docs/ci-cd.md` absent |
| `test-network-ban.sh` | 1, 3 | FAIL — gate missing: `scripts/gates/check-network-ban.sh` (fixture arms never reached) |
| `test-tripwire.sh` | 1 | FAIL — gate missing: `scripts/gates/check-maestro-tripwire.sh` (fixture arms never reached) |
| `test-release-gate.sh` | 5 | FAIL — `release.yml` missing; `eas.json` missing (gate-ordering scan never reached) |
| `test-ci-behavior.sh` | 2, 3 | FAIL — `ci.yml` absent; precondition gate stops before any remote mutation (four scratch-PR probes armed but not yet executable — full live red/green happens post-implementation per the 1.3 honest-live-arm precedent) |

## Notes

- Fixtures planted: `fixtures/network-ban/bad/` (fetch(, new XMLHttpRequest, new WebSocket, axios/node:https imports, require('undici'), multi-line 'got' import), `fixtures/network-ban/clean/` (comments + string/template literals mentioning the banned constructs — must stay GREEN, proving the state-machine tokenizer discipline), `fixtures/tripwire/{placeholder-era,epic2-stale,epic2-real}` (tripwire FSM). No secrets, no personal emails — pre-commit exemption policy unchanged.
- The live probes in `test-ci-behavior.sh` open scratch PRs against the real repo (branches `ci-probe/<stamp>-<case>`, titles prefixed `[ci-probe DO-NOT-MERGE]`), assert run conclusions + log needles via `gh`, and clean up (close PR, delete branch local+remote, remove scratch worktree) in a trap on every exit path. They intentionally do NOT run inside `ci.yml`.
- Red-phase verification of the scaffolds' own honesty: `test-ci-behavior.sh` red run completed without pushing anything (precondition ordering proven by the named failure above).
- Green-phase targets: all 5 scaffolds PASS; the four live probes report named run URLs (recorded in the story Debug Log); scratch state verified clean post-run (`gh pr list` + `git branch` + `git push` remote listing).
