---
runScope: story
runKey: story-forgetfuldrinker--e1-s4
storyId: '1.4'
storyKey: !!str forgetfuldrinker--e1-s4
ticketRef: 1.4 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation
storyFile: ''
workflowType: testarch-test-review
migratedFrom:
  path: _bmad-output/test-artifacts/test-reviews/test-review-story-1-4.md
resolvedSources: []
---
# Test Quality Review — Story 1.4: CI/CD & Release Machinery

**Date:** 2026-08-12 · **Scope:** the 5 new ATDD/live test scripts + extended `test-no-secret-sweep.sh` + new gates `check-network-ban.sh` + `check-maestro-tripwire.sh` + fixtures · **Reviewer:** TEA review lane (loop §3 step 6)

## Verdict: PASS (after 4 quality fixes applied during the run, zero-tolerance)

## Findings & dispositions

| # | Finding | Severity | Disposition |
|---|---|---|---|
| TR-1 | `test-ci-behavior.sh` captured `res="$(run_case ...)"` — probe bookkeeping (CLEANUPS, PROBE_RECORD) appended inside a command-substitution subshell was silently lost; replay 1 leaked 4 open scratch PRs + 8 branch copies | High | **Fixed**: `run_case` sets `RES_CONCL`/`RES_RID` globals (no substitution); replay-1 leak manually cleaned (PRs #3–6 closed, branches deleted local+remote) and regression-armed: cleanup is registered immediately after a successful push, and every early return in `run_case` now appends a fail-loud `FAILURES` entry (EC-10/BH-4/EC-11) |
| TR-2 | Run-log assertions raced the archive: `gh run view --log` is job-by-job after completion; a non-empty early archive lacks the late jobs' lines (replay 1 falsified naming assertions; replay 2 proved installation-order propagation) | High | **Fixed**: `fetch_log_needle()` polls up to 6 min until the archive contains the assertion needle itself, never "first non-empty" |
| TR-3 | Clean-PR case logic bug in replay 1: workflow conclusion read `failure` because the new Semgrep SAST job caught a credential-URL-shaped comment in `check-no-secrets.sh` (the job working as designed — the clean case was genuinely red) | Medium | **Fixed**: comment reworded (userinfo-in-URL form); rerun proves Semgrep green on clean + plants stay red; `scripts/tests/**` now explicitly excluded in `.semgrep.yml` with the misleading comment corrected (EC-3/BH-8) |
| TR-4 | `test-ci-structure.sh` pin-check filtered numbered `grep -n` output by an anchored pattern (line numbers broke the anchor) — every workflow falsely flagged "unpinned" during calibration | Medium | **Fixed** during ATDD-green calibration: non-numbered stream + correct `owner/repo(/sub)*@40hex #tag` regex (subpath forms like `codeql-action/init` covered); Maestro single-source check switched from quoted-string extraction to JSX-text extraction (placeholder content is JSX text, not a string literal) |

## Quality dimensions

- **Determinism:** every arm hermetic — behavior probes scratch-named branches/PRs with trap cleanup (proved twice by clean post-run state: zero open PRs, zero `ci-probe/*` refs); poll-cap (5 min visibility / 25 min completion / 6 min archive) turns infra flakiness into named FAILURE, never a hang.
- **Failure naming:** every expected red names the offending item (drift literal, package name, gate + planted file); every skipped precondition names itself (missing ci.yml / missing `gh` auth) per the 1.3 honest-live-arm precedent.
- **Non-vacuity:** all four probe cases must run to a conclusion assertion; an infra-aborted probe can no longer skip-green (TR-1 fix); gates refuse empty/missing roots with exit-2 operational error distinct from findings.
- **Two-layer honesty:** the "Biome network-import ban gate" is asserted as the real pair (Biome `noRestrictedImports` import half + AST gate global-usage half) — the live network-ban probe proved the AST half fires exactly where the Biome half can't (AA-1 wording finding handled by explicit scope comments everywhere).
- **Fixture discipline:** planted offenders fictional (`.invalid`, structurally-shaped non-values); clean fixtures contain comment/string/prose occurrences of every banned construct — tokenizer false-positive discipline is asserted, not assumed.

## Conclusion

Five new tests + one extended regression + two new gates meet the project's test-quality bar. Both high-severity findings were real false-green/artifact-pollution vectors in the live-probe harness itself; both are fixed with regression arms and a fully green post-fix replay. The Semgrep job's live self-catch is retained as process-positive evidence (the compensating control works). Ready for traceability + close.
