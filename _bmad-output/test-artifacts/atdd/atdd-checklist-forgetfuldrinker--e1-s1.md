---
runScope: story
runKey: story-forgetfuldrinker--e1-s1
storyId: '1.1'
storyKey: !!str forgetfuldrinker--e1-s1
ticketRef: 1.1 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e1-s1.md
workflowType: testarch-atdd
workflowStatus: completed
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-08-10'
generatedTestFiles:
  - scripts/tests/test-precommit-secret-gate.sh
  - scripts/tests/test-precommit-pii-gate.sh
  - scripts/tests/test-precommit-clean-pass.sh
  - scripts/tests/test-repo-config.sh
  - scripts/tests/test-git-auth-bridge.sh
  - scripts/tests/test-history-hygiene.sh
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-1-1-repository-initialization-secret-pii-hygiene-gates.md
  storyId: '1.1'
  storyKey: 1-1-repository-initialization-secret-pii-hygiene-gates
  storyFile: _bmad-output/implementation-artifacts/1-1-repository-initialization-secret-pii-hygiene-gates.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-1-1-repository-initialization-secret-pii-hygiene-gates.md
resolvedSources: []
---

# ATDD Checklist — Story 1.1 (E1 no-skip ATDD rule, loop §3 step 4)

**Date:** 2026-08-10 · **TDD Phase:** 🔴 RED (verified — all scaffolds fail pre-implementation)

**Execution mode:** sequential (adaptive: the system under test is git/CLI behavior, not API/UI — Playwright/Pact workers not applicable; bash gate scripts are the red-phase scaffolds per the story-scoped test design).

## Red-phase verification (run 2026-08-10, pre-implementation)

| Test | AC | Red-state result |
|---|---|---|
| `test-precommit-secret-gate.sh` | AC3 | 🔴 FAIL — `.githooks/pre-commit` does not exist |
| `test-precommit-pii-gate.sh` | AC4 | 🔴 FAIL — `.githooks/pre-commit` does not exist |
| `test-precommit-clean-pass.sh` | AC5 | 🔴 FAIL — `.githooks/pre-commit` does not exist |
| `test-repo-config.sh` | AC2 | 🔴 FAIL — no git repository at workspace root |
| `test-git-auth-bridge.sh` | AC1 | 🔴 FAIL — no git repository at workspace root |
| `test-history-hygiene.sh` | AC6, AC7 | 🔴 FAIL — no git repository at workspace root |

## Contract the scaffolds pin down (DEV must satisfy exactly)

1. **Hook artifacts:** executable `.githooks/pre-commit` + `.gitleaks.toml` (extends gitleaks defaults + PII rule blocking personal emails; allowlists `*@users.noreply.github.com`).
2. **Rejection UX:** non-zero exit + plain-language message naming the finding (matches `secret|aws|leak|finding` / `pii|email|personal`); no commit object created on rejection.
3. **Isolation:** gate tests run in scratch repos (`mktemp`) copying the hook artifacts — the real repo's history and index are never polluted by fixtures.
4. **Repo config:** branch `main`, repo-local noreply identity, `core.hooksPath=.githooks`, remote `origin` = `https://github.com/StirlingGoetz/theforgetfuldrinker.git`, initial commit, mandated `.gitignore` patterns.
5. **Bridge auth:** `GIT_TERMINAL_PROMPT=0 git ls-remote origin` exit 0; no token in env/files; remote repo `private:true`, exact `full_name`.
6. **History hygiene:** `gitleaks git` full-history scan zero findings; author/committer emails ⊆ `*@users.noreply.github.com`; `docs/repo-setup.md` records GHAS deferred-with-trigger classification + compensating layers.

## Validation vs checklist

- [x] Prerequisites satisfied (story ready-for-dev; test design approved; environment verified)
- [x] Test files created, executable, deterministic (`set -euo pipefail`, temp isolation, trap cleanup)
- [x] Scaffolds assert expected behavior and fail pre-implementation (RED verified)
- [x] No active passing tests generated for unimplemented behavior
- [x] Story metadata + handoff paths recorded
- [x] Temp artifacts cleaned (mktemp + trap; nothing left behind)

**Next:** `dev-story` (loop §3 step 5) — implementation turns these green.
