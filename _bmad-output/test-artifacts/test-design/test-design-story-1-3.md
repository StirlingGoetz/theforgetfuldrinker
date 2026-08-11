---
workflowStatus: 'complete'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
lastSaved: '2026-08-11'
---

# Test Design: Story 1.3 — Devcontainer Toolchain Persistence & Secret Management

**Date:** 2026-08-11
**Author:** Stirling (TEA story-scoped, executed by Kilo per manual loop §3 step 3)
**Status:** Approved (story-scoped; E1 no-skip ATDD rule applies — party-review condition 2026-08-03)

---

## Executive Summary

**Scope:** Story-scoped test design for Story 1.3. The system under test is the `.devcontainer/` configuration set (Dockerfile, devcontainer.json, post-create.sh, install-bmad.sh, README), the secret-channel wiring (loop manual §4.4a), the no-secret sweep gate, the BMAD toolchain ensure path, and the adb-over-TCP connectivity config. This session runs **inside the live devcontainer**: the image rebuild cannot be exercised from within, so the strategy is (a) container-side static contract tests (single-source pin assertions, asset existence, config-shape assertions) + scratch-environment live tests (fake `$HOME`, scratch `GIT_CONFIG_GLOBAL`, fixture trees) that prove behavior without touching the live session, and (b) a verbatim host-side acceptance checklist (rebuild, image sweep via `docker history`, planted-secret re-prove) recorded in `docs/devcontainer.md` — the same recorded-deviation posture as Story 1.2's headless cold-start proxy, but with the host checklist made explicit and executable.

**Risk Summary:**

- Total risks identified: 6
- High-priority (≥6): 2
- Critical categories: SEC (session suicide via credential-config mutation; sweep false-green), OPS (host-side steps silently skipped; pin drift between devcontainer.json/Dockerfile/post-create.sh/docs)

**Coverage Summary:**

- P0: 7 (credential-channel wiring + bridge removal, sweep catches plants / passes clean, BMAD infra pin recorded, contract-test single-source assertions, adb config assertions)
- P1: 5 (BMAD ensure idempotence + backup-before-install + vendored-only, post-create idempotence, stale-doc purge, git-auth regression through new channel, adb live arm honesty)
- P2: 1 (host-side acceptance checklist completeness)
- **Total effort:** folded into ATDD/DEV (one story-day)

---

## Not in Scope

| Item | Reasoning | Mitigation |
|---|---|---|
| **Container rebuild execution** | Impossible from inside the container (no docker CLI, image is this session's own substrate) | Contract tests + verbatim host rebuild checklist in `docs/devcontainer.md`; recorded honestly in Completion Notes |
| **Placing the real token on the volume; pulling from the private remote post-rebuild** | Founder host-side secret action (§4.4a); agent must never handle the real token | Verbatim founder steps + `test-git-auth-bridge.sh` re-proves auth after token placement |
| **Clearing Windows Credential Manager / revoking GCM OAuth grants** | Host-side security action, founder authority | Verbatim steps + residual-risk acceptance quoted from §4.4a |
| **CI wiring of the sweep** | Story 1.4 owns `.github/workflows` | Sweep is a standalone gate script 1.4 calls verbatim |
| **EAS credential provisioning** | Release tooling, activated by 1.4's release.yml | Documentation-only row in the per-tool secret table (`EXPO_TOKEN` env injection) |
| **Android SDK/emulator install in container** | Emulator is host-side by founder-confirmed design (AC5) | Client-only platform-tools (adb binary) in image |

---

## Risk Assessment

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation |
|---|---|---|---|---|---|---|
| R-001 | SEC | Session suicide: testing the credential-channel setup against the live global gitconfig severs this session's push ability (and any uncommitted work's push path) before the founder places the volume token | 3 | 3 | 9 | All credential tests run against a **scratch** `GIT_CONFIG_GLOBAL` + fake `$HOME`; the live config is never mutated in-session; `post-create.sh` mutation steps only run at container creation; story Dev Notes carry the fail-closed rule (repo-setup.md §1) |
| R-002 | OPS | Host-side steps (adb TCP listener, token placement, WCM cleanup) silently skipped — containers/config authored but the acceptance arms never proven | 2 | 3 | 6 | Host-assisted live arms **fail loudly with the named missing precondition** (never skip-to-green); verbatim step lists in `docs/devcontainer.md`; Completion Notes record executed/deferred per step |
| R-003 | SEC | Sweep false-green: script passes vacuously (wrong root, empty scan, over-excluded paths) or misses channel shapes (env token, credential URL in git config, token file outside the volume) | 2 | 3 | 6 | Sweep asserts repo root + non-empty scan inventory; planted fixtures per channel shape prove red-with-named-finding; clean-repo green proves no false positives |
| R-004 | OPS | Pin drift: a version/SHA lives in one place (Dockerfile) but not the others (devcontainer.json args, post-create.sh EXPECTED_*, docs) — rebuild or contract surfaces the lie late | 2 | 2 | 4 | Contract test asserts every named pin appears verbatim in all four sources; docs pins table is asserted, not advisory |
| R-005 | OPS | `install-bmad.sh` clobbers the working `.agents/skills` materialization (re-running the installer over a functioning toolchain) or runs `npm install` inside the module repo (AC2 violation) | 2 | 2 | 4 | Verify-first semantics (assert assets → skip install) proven against a scratch workspace; vendored-only copy for infra (markdown/Python only); the script's own text is scanned for forbidden invocations |
| R-006 | TECH | `host.docker.internal` does not resolve or the adb TCP socket is not reachable on Docker-Desktop-WSL2 from this container | 2 | 2 | 4 | Conditional verbatim fallback recorded (`--add-host=host.docker.internal:host-gateway`); live arm names the exact failing precondition so the correct reroute is applied once, recorded, not drifted |

---

## Coverage Plan (AC → scenario → priority)

| AC | Scenario | Priority | Test (scripts/tests/) |
|---|---|---|---|
| 1, 4 | Contract: every `*_VERSION`/SHA pin appears verbatim in devcontainer.json + Dockerfile + post-create.sh + docs pins table; build-context assets exist (Dockerfile, json, post-create, install-bmad, seccomp + LICENSE, constraints) | P0 | `test-devcontainer-contract.sh` |
| 1, 2 | BMAD toolchain: `.agents/skills/bmad-*` assets exist (core/bmm/tea/cis/infra); manifest carries infra sha `b867f45...` + repoUrl; ensure-script is verify-first (scratch-ws run with assets absent installs; with assets present no-ops); `_bmad` backup precedes module (re)install; vendored-only (no `npm install` in module repo) | P0 | `test-bmad-toolchain.sh` |
| 1, 2 | Credential channel: devcontainer.json wires `fd-github-creds` → `~/.credentials`, `GH_CONFIG_DIR` on volume, legacy volumes gone; scratch-run of post-create credential steps → bridge helper absent, file-store helper set, modes 0700/0600; per-tool secret table exists in docs | P0 | `test-credential-channel.sh` |
| 3 | Sweep: green on the clean repo; red-with-named-findings on planted fixtures (fake GitHub token, `EXPO_TOKEN`-shaped env value, personal email, embedded-credential remote URL, token file outside sanctioned volume); sweep refuses vacuous pass (missing root/empty inventory) | P0 | `test-no-secret-sweep.sh` (+ `fixtures/secrets-*`) |
| 5 | adb: static arms (binary installed+pinned, `ADB_SERVER_SOCKET` in containerEnv, docs host steps verbatim block) always run; live `adb devices` arm fails with named host precondition until founder enables the listener, then goes green (recorded) | P0-static / P1-live | `test-adb-connectivity.sh` |
| 1 | Regression: updated `test-git-auth-bridge.sh` proves non-interactive `git ls-remote` through the §4.4a channel post-token-placement; helper identity check rejects a bridge-shaped helper | P1 | `test-git-auth-bridge.sh` (updated 1.1 regression) |
| 2 | Post-create idempotence: second run of the credential/adb/bmad ensure steps is a no-op green (re-run safety) | P1 | arms inside `test-credential-channel.sh` + `test-bmad-toolchain.sh` (scratch) |
| 2, 4 | Stale-doc purge: no TravelSync-era claims remain (ports 3000/3210/5173, TanStack/Convex text, "no Android SDK", `/home/node/.codex/gh` claim); rebuild section exists in docs | P1 | arms inside `test-devcontainer-contract.sh` |
| — | Host-side acceptance checklist completeness: rebuild → post-create green → in-container sweep → `docker history` audit → planted-secret hook re-prove, each with verbatim commands | P2 | asserted as docs-section existence + lint of the checklist block (contract arm) |

**Gate contract (new gate `scripts/gates/check-no-secrets.sh`):** optional target-root arg (default repo root); exit 1 naming every finding; never pass vacuously (asserts root exists + scan inventory non-empty); pure bash + gitleaks + git/printenv inspection — no new devDependencies.

---

## Gate / Exit Criteria

- Red phase: the 6 test scripts (5 new + updated regression semantics documented) fail pre-implementation for named reasons (missing scripts/config/docs/pins), recorded in the ATDD checklist.
- Green phase: all pass on the implemented configuration; fixtures still fail with named findings; the adb live arm's status is recorded verbatim (green if founder assistance landed the listener, or red-with-named-precondition + founder step request).
- Traceability (step 9) binds every AC to a P0/P1 scenario; gate decision recorded in `traceability-story-1-3.md`. Host-deferred acceptance items (rebuild, token placement, WCM cleanup, docker-history audit) are listed explicitly in the matrix with their verbatim checklist location — never silently dropped.
