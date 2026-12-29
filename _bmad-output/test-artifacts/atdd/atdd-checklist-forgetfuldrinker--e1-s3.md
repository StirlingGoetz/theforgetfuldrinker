---
runScope: story
runKey: story-forgetfuldrinker--e1-s3
storyId: '1.3'
storyKey: !!str forgetfuldrinker--e1-s3
ticketRef: 1.3 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e1-s3.md
workflowType: testarch-atdd
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-1-3-devcontainer-toolchain-persistence-secret-management.md
resolvedSources: []
---
# ATDD Checklist — Story 1.3: Devcontainer Toolchain Persistence & Secret Management

**Date:** 2026-08-11 · **Phase:** RED (pre-implementation, loop §3 step 4) · **Worktree:** agent/E1-S3 @ c214b8c+scaffolds

Red-phase scaffolds authored BEFORE any implementation (E1 no-skip ATDD rule — non-negotiable ordering; party-review condition 2026-08-03).

## Scaffold results (all red at author time)

| Test | ACs | Red result (named reasons) |
|---|---|---|
| `test-devcontainer-contract.sh` | 1, 4 | FAIL — missing `.devcontainer/install-bmad.sh`; missing `docs/devcontainer.md`; fd-github-creds volume not wired; GH_CONFIG_DIR / ADB_SERVER_SOCKET absent; legacy volumes still mounted |
| `test-bmad-toolchain.sh` | 1, 2 | FAIL — manifest infra entry records no `b867f45` sha / no repoUrl; no ensure script; no docs records |
| `test-credential-channel.sh` | 1, 2 | FAIL — fd volume + GH_CONFIG_DIR not wired in devcontainer.json; post-create.sh lacks the `--credential-channel-only` mode, file-store helper and bridge-removal steps |
| `test-no-secret-sweep.sh` | 3 | FAIL — `scripts/gates/check-no-secrets.sh` does not exist |
| `test-adb-connectivity.sh` | 5 | FAIL — adb client absent; ADB_SERVER_SOCKET unset; adb host-steps docs absent (live arm never reached — binary missing) |
| `test-git-auth-bridge.sh` (updated 1.1 regression, §4.4a dual-state) | 1 | FAIL in **State B** — *the legacy GCM bridge is broken in-session right now*: helper paths exist (VS Code server + helper JS) but the credential lookup returns nothing, so `git ls-remote` fails non-interactive auth. Diagnosed 2026-08-11; consistent with host WCM/GCM cleanup under §4.4a. This live failure is the durability hazard the story fixes (repo-setup.md §1 fallback rule: fail closed — the agent substitutes no embedded credential). |

## Notes

- Fixtures planted: `secrets-repo-bad/` (persisted EXPO_TOKEN + personal email), `secrets-env.env` (token-bearing variable names), `secrets-gitconfig` (credential-embedded remote URL + non-noreply identity). All fictional (RFC 6761 `.invalid` / structurally-shaped non-values) and committed under the Story 1.1 `scripts/tests/` exemption policy — the pre-commit hook passed the scaffold commit, proving the exemptions work as documented.
- Pre-commit gitleaks+PII gate verified active during the scaffold commit (no false blocks, no bypasses).
- Dual-state semantics of the git-channel regression: State A (rebuilt: file-store helper + non-empty volume credentials) and State B (pre-rebuild transition: legacy bridge) are the ONLY accepted states; any no-helper / stacked-helper / unknown-helper state fails. State B currently authenticates *only if* the host bridge still serves — it does not (see above), so the regression remains red until State A is live (founder token placement) or the bridge heals. Green-phase target recorded: A.
- Host-assisted live arms that cannot green in-session by design (recorded, not skipped): adb `adb devices` (needs the host TCP listener — founder action), State-A git auth (needs the volume token — founder action), from-scratch rebuild + `docker history` image sweep (host action — the running container cannot rebuild itself).
