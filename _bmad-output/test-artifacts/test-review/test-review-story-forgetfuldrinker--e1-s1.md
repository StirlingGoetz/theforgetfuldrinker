---
runScope: story
runKey: story-forgetfuldrinker--e1-s1
storyId: '1.1'
storyKey: !!str forgetfuldrinker--e1-s1
ticketRef: 1.1 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation
storyFile: ''
workflowType: testarch-test-review
reviewType: test-quality
story: '1.1'
date: '2026-08-10'
reviewer: 'Kilo (TEA test review, manual loop §3 step 6)'
scope: 'scripts/tests/ — 8 gate scripts'
verdict: PASS
migratedFrom:
  path: _bmad-output/test-artifacts/test-reviews/test-review-story-1-1.md
  storyKey: 1-1-repository-initialization-secret-pii-hygiene-gates
resolvedSources: []
---

# Test Review — Story 1.1 Gate Suite

## Suite inventory

| Script | AC/Risk | Level | Verdict |
|---|---|---|---|
| `test-precommit-secret-gate.sh` | AC3 | E2E (git behavior) | PASS |
| `test-precommit-pii-gate.sh` | AC4, R-003 | E2E (git behavior) | PASS |
| `test-precommit-clean-pass.sh` | AC5, R-004 | E2E (git behavior) | PASS |
| `test-repo-config.sh` | AC2 | E2E (git behavior) | PASS |
| `test-git-auth-bridge.sh` | AC1, R-002, R-006 | E2E + API | PASS |
| `test-history-hygiene.sh` | AC6, AC7 | E2E + static | PASS |
| `test-hook-runtime.sh` | P2 perf sanity | Component | PASS (796ms vs 10s budget) |
| `test-gate-idempotence.sh` | P2 isolation | Component | PASS |

## Quality criteria assessment

- **Determinism:** all scripts `set -euo pipefail`; fixtures are inline and fixed; no clocks except the perf-sanity budget (10s vs ~0.8s actual — 12x headroom, non-flaky); no random data; no network except the bridge/API assertions in `test-git-auth-bridge.sh` (inherent to AC1, uses 30s timeouts — acceptable).
- **Isolation:** hook-behavior gates run in `mktemp` scratch repos with `trap` cleanup; real repo tree/index/HEAD asserted untouched by `test-gate-idempotence.sh` (verified across two consecutive runs). No cross-test state.
- **Assertion quality:** every failure path names the violated condition and echoes offending output; rejection-message greps assert the plain-language-naming requirement (`secret|aws|leak|finding`, `pii|email|personal`), not just exit codes. No tautological assertions (one removed during authoring).
- **Red-phase provenance:** all six ATDD scaffolds were observed failing pre-implementation (recorded in `atdd-checklist-1-1-...md`), then green post-implementation — tests proven capable of detecting the condition they guard.
- **Self-scan coherence:** suite proved sensitive to its own fixtures (hook blocked two real commits during dev: commit-zero 132-finding triage; a literal key quoted in the story record). Allowlist scope (lockfiles, `scripts/tests/`, `_bmad/wds/`, `_bmad/_config/files-manifest.csv`) is documented inline in `.gitleaks.toml` and `docs/repo-setup.md` §3.
- **Maintainability:** one concept per script; shared conventions (REPO_ROOT resolution, SCRATCH+trap, `fail()`); no framework dependency (bash + gitleaks + git + curl only) — CI-wirable verbatim by Story 1.4.

## Gaps accepted (with rationale)

1. **No branch-protection/force-push gate test** — out of story scope (Free-tier gap; recorded deferred-with-trigger; compensating control = human-controlled `main`, loop manual §3 batch integration). Story 1.4/1.5 concern.
2. **Hook bypass path (`--no-verify`) not enforced** — git has no mechanism to forbid it client-side; the compensating control is the CI full-history scan (AC6 script, wired by 1.4). Recorded in `docs/repo-setup.md` §3.
3. **Bridge test depends on an active host credential session** — fails closed with a named error if absent (verified behavior when helper returns nothing); acceptable for a dev-environment gate.

## Non-issues checked and cleared

- gitleaks version gate in the hook (fail-closed on missing/ancient gitleaks) — present, exercised implicitly in every gate run.
- CRLF noise in scratch repos — silenced via `core.autocrlf=false` in scratch setup (commit `17d0fce`).
- Race/parallel safety — scripts are sequential; scratch dirs unique via `mktemp`.

**Verdict: PASS.** Suite is fit to be wired into CI by Story 1.4 unchanged.
