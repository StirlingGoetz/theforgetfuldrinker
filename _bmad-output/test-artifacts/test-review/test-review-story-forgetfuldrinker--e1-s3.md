---
runScope: story
runKey: story-forgetfuldrinker--e1-s3
storyId: '1.3'
storyKey: !!str forgetfuldrinker--e1-s3
ticketRef: 1.3 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation
storyFile: ''
workflowType: testarch-test-review
migratedFrom:
  path: _bmad-output/test-artifacts/test-reviews/test-review-story-1-3.md
resolvedSources: []
---
# Test Quality Review — Story 1.3: Devcontainer Toolchain Persistence & Secret Management

**Date:** 2026-08-11 · **Scope:** the 5 new test scripts + updated `test-git-auth-bridge.sh` + new gate `check-no-secrets.sh` · **Reviewer:** TEA review lane (loop §3 step 6)

## Verdict: PASS (after 2 quality fixes applied in-lane, zero-tolerance)

## Findings & dispositions

| # | Finding | Severity | Disposition |
|---|---|---|---|
| TR-1 | adb live-arm device-line regex matched `<serial>\toffline` (word "emulator"/"device" substring) — an attached-but-offline emulator would false-green | Medium | **Fixed**: state must now be exactly `device` (`<serial><ws>device$`); offline/unauthorized/no-permissions stay red with the named precondition |
| TR-2 | Contract-test pin-sync parsing via two piped `node -e` invocations broke on stdin buffering (opaque SyntaxError, empty pin set — near false-green) | Medium | **Fixed**: single heredoc node script doing all pin assertions; regression-proven green against the real config with all 25 args enforced in 4 sources |
| TR-3 | `test-bmad-toolchain` ensure-no-op arm originally ran against the live workspace (manifest/skills split between main root and worktree) — executed the real installer and drifted main's tracked `_bmad` (recovered via `git checkout`; impact contained, verified restored) | High | **Fixed**: dynamic arms now run against a scratch composite workspace (symlinked live skills + worktree manifest copy); the live tree is never passed to `ensure`. Design rule recorded in story Completion Notes |
| TR-4 | mtime-based modification check (`-newermt '5 seconds ago'`) is coarse under fast successive runs | Low | Accepted with belt-and-braces design: the no-op arm's primary proof is output semantics + manifest hash + backup-dir absence; mtime arm retained as secondary signal |
| TR-5 | `check-no-secrets.sh` subshell pipeline swallowed finding counts (pipe to `while` loop) — planted credential URL printed VIOLATION but exited 0 | High | **Fixed** during ATDD-green calibration: process substitution everywhere; all 5 gate arms (clean/env/gitconfig/tree/vacuity) re-proven |
| TR-6 | Gate's identity check matched only `git config --list` format, not raw INI (`  email = x`) — planted raw gitconfig identity evaded | Medium | **Fixed** during calibration: pattern covers `^[[:space:]]*(user.email|email)[[:space:]]*=` |
| TR-7 | gitleaks allowlist paths are CWD-relative — scanning a fixture tree from repo root inherited `scripts/tests/` exemptions and passed vacuously on plants | Medium | **Fixed** during calibration: gate runs the scan anchored at the target root; fixtures scanned as their own root get no exemption (2 findings confirmed), real-repo scan keeps exemptions (clean) |
| TR-8 | Real catch honored: sweep found a **personal email in the live global gitconfig** (VS Code host-config sync) | High | Remediated: live global identity pinned to noreply in-session; durable enforcement in post-create + `dev.containers.copyGitConfigToContainer: false`; founder host-side gitconfig noted in docs |

## Quality dimensions

- **Determinism:** all arms hermetic (scratch `$HOME`/gitconfig/credentials dirs, fixture trees, process-substitution I/O); no sleeps; `timeout` bounds on network arms.
- **Failure naming:** every red path names the offending item (file, config key, pin value, precondition) — the Story 1.1 named-offender rule.
- **Non-vacuity:** sweep refuses empty targets (rc=2 distinct from findings); BMAD verify arm proves red on an empty scratch workspace; contract test asserts all 25 build args (set verified non-empty).
- **No skip-to-green:** host-assisted arms (adb live, State-A git auth) fail with the named missing precondition instead of skipping — green only when the precondition is actually met.
- **Session safety:** no test mutates the live gitconfig, skills tree, or workspace (TR-3 class prevented structurally).

## Conclusion

Five new tests + one updated regression + one new gate meet the project's test-quality bar. Two classes of issues (pipeline subshell state, CWD-relative allowlists) were real false-green vectors and are fixed with regression arms. Ready for loop step 7 (adversarial code review).
