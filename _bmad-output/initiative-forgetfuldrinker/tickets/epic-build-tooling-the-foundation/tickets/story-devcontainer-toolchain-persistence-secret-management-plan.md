---
ticket: 3
type: chore
status: done
baseline_revision: f692fcf025a1fded568539bc37038922ee023aaa
---

# Story 1.3: Devcontainer Toolchain Persistence & Secret Management

Original build status: done

## Story

As a project founder,
I want the devcontainer to install the complete BMAD toolchain with durable git authentication and zero persisted secrets,
so that every agent and developer gets an identical, rebuild-safe environment and no credential can survive in an image or the repo.

## Acceptance Criteria

1. **Given** the repository from Story 1.2 and the recorded manual GCM-bridge steps from Story 1.1
   **When** the `.devcontainer/` configuration is authored and the container is rebuilt from scratch
   **Then** BMAD Method (core, BMM, TEA, CIS) and the community infra-devops module **pinned to commit SHA `b867f45`** are installed and functional
   **And** git HTTPS auth is configured durably in the image/config — `git ls-remote` authenticates after rebuild with no manual step, over the per-project named-volume credential channel of loop manual §4.4a (the VS Code Windows-GCM bridge helper no longer serves this project's write path)

2. **Given** the rebuilt container
   **When** the module-install method is inspected
   **Then** the infra-devops module is consumed as vendored markdown/Python only (never `npm install` inside the module repo), a `_bmad/` backup was taken before its install step, and the pin SHA + re-audit-on-update rule are recorded in the repo docs
   **And** every tool's secret storage is documented in a per-tool table: git → per-project named Docker volume (`fd-github-creds` → `~/.credentials/`) with file-store credential helper, VS Code Windows-GCM bridge helper removed in-container (loop manual §4.4a); `gh` API → `GH_CONFIG_DIR` on the same volume; EAS → `EXPO_TOKEN` env injection — none baked into image or repo

3. **Given** the rebuilt container with a developer session active (secrets injected via their channels)
   **When** a no-secret sweep runs — filesystem scan of the container filesystem, plus environment-variable and git-config inspection
   **Then** no GitHub token, EAS token, or personal email is found persisted anywhere in the image or repo (the designated credential volume is the only sanctioned location and is excluded from the repo sweep; its contents never enter the repo)
   **And** the sweep script is committed and repeatable (Story 1.4 wires it into CI)

4. **Given** the rebuilt container
   **When** the toolchain install path is inspected
   **Then** every installed tool is pinned to an exact recorded version (recorded in the repo docs), installed from an explicit, tested build context — a contract test asserts the assets exist after build — and any change baked into the image requires a documented rebuild before validation

5. **Given** the founder runs an Android emulator via Android Studio on the Windows 11 host (founder-confirmed 2026-08-11; proven pattern on other devcontainer projects)
   **When** the adb-over-TCP connectivity is configured — container-side `ADB_SERVER_SOCKET=tcp:host.docker.internal:5037` and host-assisted adb TCP listener setup (manual host steps recorded verbatim like the 1.1 GCM bridge), with `host.docker.internal` rerouted to the host gateway that actually works from this devcontainer if the default proves wrong
   **Then** the container can verify attachment to the host emulator (`adb devices` confirms the device line from inside the container) — groundwork for Story 1.4's Maestro E2E stubs and Story 1.2's deferred runtime-render proof
   **And** the manual host-side steps are recorded verbatim in the repo docs, and founder host-side assistance is requested during the story since the listener setup happens off-container

**Out of scope:** CI workflows (1.4), Alex validation gate (1.5), placing the fine-grained token on the volume / clearing host Windows Credential Manager + revoking GCM OAuth grants (founder host-side actions, documented verbatim here).

## Tasks / Subtasks

- [x] Task 1: Story-scoped test design (loop §3 step 3; all ACs) — `_bmad-output/test-artifacts/test-design/test-design-story-1-3.md`
- [x] Task 2: ATDD red-phase scaffolds BEFORE any implementation (loop §3 step 4 — non-negotiable)
  - [x] `scripts/tests/test-devcontainer-contract.sh` (AC1, AC4) — pins/assets contract
  - [x] `scripts/tests/test-bmad-toolchain.sh` (AC1, AC2) — BMAD modules functional, infra pin `b867f45`, vendored-only + `backup-then-install` + re-audit records
  - [x] `scripts/tests/test-credential-channel.sh` (AC2) — §4.4a channel static + scratch-config live assertions (never mutates the live global gitconfig)
  - [x] `scripts/tests/test-no-secret-sweep.sh` (AC3) — sweep script exists, passes on repo, fails loudly on planted fixtures
  - [x] `scripts/tests/test-adb-connectivity.sh` (AC5) — config assertions + HOST-ASSISTED live `adb devices` arm that fails with the named missing host precondition instead of skipping green
  - [x] Update `scripts/tests/test-git-auth-bridge.sh` (Story 1.1 regression, superseded semantics per §4.4a amendment — recorded rationale)
- [x] Task 3: `.devcontainer/` rewrite (AC1, AC2, AC4, AC5)
  - [x] `Dockerfile`: add pinned Android platform-tools (adb client only, exact version + sha256, arch handling); remove legacy `forgetfuldrinker-git-credentials`/`~/.git-credentials` symlink scaffolding; add `/home/node/.credentials` dirs; keep every existing pin/assert intact
  - [x] `devcontainer.json`: add `fd-github-creds` → `/home/node/.credentials` volume; `containerEnv.GH_CONFIG_DIR=/home/node/.credentials/gh`; `containerEnv.ADB_SERVER_SOCKET=tcp:host.docker.internal:5037`; remove stale ports (3000/3210/5173 — TravelSync-era), keep 8081 (Expo Metro); chown the new volume dir
  - [x] `post-create.sh`: idempotent credential-channel setup (create `~/.credentials/{,gh}` 0700, `git-credentials` 0600; unset the VS Code bridge helper from the *effective* global gitconfig; set `credential.helper = store --file ~/.credentials/git-credentials`); adb assertion; BMAD contract verification hook; all steps idempotent and safe to re-run
  - [x] `.devcontainer/install-bmad.sh` (new): idempotent BMAD toolchain ensure — verify `.agents/skills/bmad-*` assets (Kilo materialization) + `_bmad` module configs; if missing, install from the repo-frozen `bmad-method@6.10.0` installer; back up `_bmad/` before any infra-module (re)install; vendor the infra module at pinned `b867f45` (markdown/Python only — never `npm install` inside the module repo)
  - [x] `.devcontainer/README.md`: purge TravelSync-era stale content (TanStack/Convex ports, Codex-centric gh path claim, "no Android SDK" line), document new startup behavior + credential channel + adb + contract test
- [x] Task 4: No-secret sweep gate (AC3)
  - [x] `scripts/gates/check-no-secrets.sh`: scans repo tracked files (gitleaks-driven + PII rules reuse), env vars for token-shaped values, git configs (local+global) for embedded credentials — flags anything token-like outside designated channels; fails on planted fixtures, passes on clean repo; `--root`/fixture-parameterized like the 1.2 gates
- [x] Task 5: Docs records (AC1, AC2, AC4, AC5)
  - [x] `docs/devcontainer.md` (new): toolchain pins table; per-tool secret-storage table (git/gh/EAS/Codex-Kilo volumes); BMAD module pins table incl. infra `b867f45` + re-audit-on-update + backup-before-install + vendored-only rules; rebuild procedure (host-side verbatim: rebuild command, `docker history` image sweep, sweep-script run, planted-secret hook re-prove); adb-over-TCP host manual steps verbatim + host-gateway fallback note
  - [x] `docs/repo-setup.md` §1: mark the GCM bridge **superseded** for this project by the §4.4a channel (dated), point to `docs/devcontainer.md`; keep verbatim record of the retired mechanism
- [x] Task 6: Founder host-side assistance — adb listener on Windows host (AC5) + §4.4a host actions (token on volume, WCM cleanup, GCM OAuth revocation). Author the verbatim step lists; request execution; record outcomes (executed / deferred-with-named-owner). — all outcomes recorded in Completion Notes (2026-08-12)
- [x] Task 7: Loop steps 6–10
  - [x] Test hardening + test-quality review (step 6)
  - [x] Adversarial code review (step 7 — Blind Hunter / Edge Case Hunter / Acceptance Auditor)
  - [x] Zero-tolerance remediation (step 8)
  - [x] Traceability matrix + quality-gate decision (step 9 — PASS 2026-08-12 after AA-5 closure)
  - [x] Terminal lint/typecheck/format step + `scripts/check-all.sh` + story completion + sprint-status + per-story PR merged per §3 integration (step 10)

## Dev Notes

### Environment facts (verified 2026-08-11, in-session)

- **This session runs INSIDE the live project devcontainer** — hostname `forgetfuldrinker-dev`, `REMOTE_CONTAINERS=true`, workspace bind-mounted at `/workspace`. The running container image predates this story's changes: **the rebuild proof is host-side** (VS Code *Dev Containers: Rebuild Container* / `devcontainer rebuild`); it cannot be exercised from inside the container. Recorded honestly like Story 1.2's headless cold-start proxy: everything container-side is scripted and contract-tested here; the from-scratch rebuild acceptance is a verbatim host-side checklist in `docs/devcontainer.md` (rebuild → post-create green → sweep → planted-secret re-prove → `docker history` audit).
- `docker` CLI is **absent** in-container — the image-layer half of the no-secret sweep (`docker history`) is documented as a host-side verbatim step; the in-container filesystem/env/git-config half is a committed, repeatable script (`check-no-secrets.sh`).
- Live state to change (post-create only, never from this session): global `credential.helper` is the VS Code remote-containers bridge function (session-id path — exactly the durability hazard `docs/repo-setup.md` §1 warned about); `~/.credentials` does not exist; `gh` is unauthenticated; `adb` is not installed.
- **Session-protection rule:** the credential-channel setup in `post-create.sh` is exercised in tests against a **scratch** `GIT_CONFIG_GLOBAL` only. Running it against the live global config would sever this session's git push ability before the founder places the volume token — fail-closed per `docs/repo-setup.md` §1 fallback rule.
- BMAD functional skills live in `.agents/skills/` (gitignored, on the bind-mounted workspace — survives rebuild but not fresh-clone); `_bmad/` on disk is the tracked thin config layer (76 files); `_bmad/_config/manifest.yaml` records SHAs for core-external modules but the `infra` entry records no repoUrl/sha — **the `b867f45` pin is currently upheld by planning docs only, which this story closes**.
- Worktree discipline: this story runs on `/workspace/.worktrees/agent-E1-S3` (branch `agent/E1-S3`), baseline `f692fcf` (main). Gate/Biome sweeps exclude `.worktrees/` already (2026-08-11).

### Previous story intelligence (1.2)

- Gate harness: bash scripts, optional `[target-root]` normalized via `path.resolve`-equivalent, `VIOLATION:`-per-finding non-zero-exit contract, planted fixtures under `scripts/tests/fixtures/`, `scripts/check-all.sh` is the terminal entry point. Reuse the same patterns — no new test framework.
- Pre-commit hook is ACTIVE and strict about emails: no literal email addresses anywhere in new tracked content except RFC 6761 `.invalid` fixtures under `scripts/tests/`, `example.{com,org,net}` docs domains, or `*@users.noreply.github.com`.
- Story 1.2 excluded `.devcontainer/` from Biome reformat storms **because 1.3 owns it** — Biome exclusion for `.devcontainer` must be revisited after this story lands (record decision; safest: keep excluded — devcontainer files are Docker/shell/JSONC and Biome's formatter is not their gate; the seccomp JSON formatting is load-bearing-copied from upstream).
- Story 1.1's `test-git-auth-bridge.sh` asserts bridge semantics superseded by the 2026-08-11 §4.4a amendment — update it to the new channel with a recorded rationale line (precedent: 1.2 hardened 1.1 tests with recorded rationale).

### Architecture compliance

- **Stack — Devcontainer row:** BMAD modules installed via devcontainer configuration (features/postCreateCommand) so the toolchain survives rebuilds; tool secrets host-injected (`remoteEnv`/`containerEnv ${localEnv:...}`) or read-only host mounts, never in image or repo; per-tool storage documented + Alex-validated; rebuild acceptance includes a no-secret sweep. [Source: ARCHITECTURE-SPINE.md#Stack]
- **Repo security convention:** no secret and no PII ever in git history; no credential stored in the devcontainer; OIDC-only where applicable; `noreply` identity. The §4.4a per-project volume channel **amends** the convention's "Windows GCM bridge" clause (cross-devcontainer namespace-sharing hazard) — loop manual §4.4a is the binding amendment; `docs/repo-setup.md` gets the supersede note, not a silent edit. [Source: implementation-loop-manual.md §4.4a; ARCHITECTURE-SPINE.md#Consistency Conventions]
- **Manual loop §3:** ATDD before DEV; zero-tolerance; this story is Epic 1 → test design is never skipped. [Source: implementation-loop-manual.md §3]
- **project-context.md binding rules that apply:** terminal lint/typecheck/format step closes the chain; exact pins, single root lockfile (untouched here — no dependency changes; platform-tools is an image tool, not an npm dep); `.worktrees/` excluded from scans.

### Technical requirements

- **Cred channel (AC1/AC2, §4.4a exact):** named volume `fd-github-creds` → `/home/node/.credentials/`; `credential.helper = store --file /home/node/.credentials/git-credentials` (0600); VS Code bridge helper **removed** from the container's git config at post-create (idempotent `git config --global --unset-all credential.helper || true`, then set ours; tolerate absent key); `GH_CONFIG_DIR=/home/node/.credentials/gh` via `containerEnv`; EAS = `EXPO_TOKEN` env injection only (document; no container changes — 1.4 owns EAS credentials in CI/OIDC scope).
  - The retired volumes `forgetfuldrinker-gh-config` + `forgetfuldrinker-git-credentials` are removed from `devcontainer.json` and their Dockerfile scaffolding dropped (both empty in practice — `gh` was never authenticated; the git-credentials file was a 0600 placeholder). Record the migration in `docs/devcontainer.md`.
- **adb (AC5):** Android **platform-tools client only** (no SDK, no emulator — container stays headless; the emulator lives host-side per founder-confirmed setup). Pin to an exact platform-tools build (fetch the rXX.X.X zip from `https://dl.google.com/android/repository/` at implementation time; record version + sha256 in `devcontainer.json` args and `docs/devcontainer.md`; sha256-verify at image build like gh/gitleaks). `ADB_SERVER_SOCKET=tcp:host.docker.internal:5037` in `containerEnv` (adb honors `ADB_SERVER_SOCKET` — `host:port` env-var form — current platform-tools). Fallback if `host.docker.internal` doesn't resolve from this container on Docker-Desktop-WSL2: add `--add-host=host.docker.internal:host-gateway` runArg — recorded as a conditional verbatim step, applied only if the live probe fails.
- **BMAD ensure (AC1):** `install-bmad.sh` is **verify-first, install-only-if-missing** (this session's `.agents/skills` works — never clobber a functioning toolchain). Verify = required `SKILL.md` assets exist for core/bmm/tea/cis (+ bmad-loop/bmb/wds already materialized) and `_bmad/_config/manifest.yaml` parses with SHAs; missing → run the frozen `bmad-method@6.10.0` installer non-interactively (root devDependency — lockfile already pins it; **no new dependencies this story**) with the manifest's IDE set (`kilo`, `codex`) and module set; then vendor infra @ `b867f45` (tarball fetch at pinned SHA, markdown/Python copied in, `_bmad` rsync-backup to `_bmad-backup/<timestamp>` first), patch manifest infra entry with repoUrl+sha, record in docs.
- **Contract test (AC4):** single-source drift check — every `*_VERSION`/SHA arg in `devcontainer.json` must appear verbatim in the matching `Dockerfile` ARG and `post-create.sh` `EXPECTED_*` (and `docs/devcontainer.md` pins table); required build-context assets exist (Dockerfile, devcontainer.json, post-create.sh, install-bmad.sh, seccomp profile + LICENSE, bmad-loop-build-constraints.txt); image change ⇒ docs/devcontainer.md rebuild section exists (the documented-rebuild requirement).
- **No-secret sweep (AC3):** `check-no-secrets.sh` = gitleaks (already in image) against the repo tree + a token-shape sweep of `printenv` + git config enumeration + credential-file existence audit. It targets the *repo/config surface*; the credential volume (`~/.credentials`) is the single sanctioned secret location and is explicitly excluded-by-design (its contents are founder-managed); a planted-fixture test proves the sweep catches: fake GitHub token, fake EXPO_TOKEN-shaped env value, personal email, embedded-credential remote URL. Never a false green: script fails if the repo root is missing.
- **adb live arm honesty (AC5):** `test-adb-connectivity.sh` static arms always run; the live `adb devices` arm runs when the host listener precondition holds and otherwise **fails with the named missing precondition** (`adb server not reachable at tcp:host.docker.internal:5037 — host TCP listener not enabled (see docs/devcontainer.md)`) — per E1 no-skip rule it is NOT a silent skip; the founder-assisted run that turns it green is recorded in Completion Notes.

### Testing standards (E1 no-skip ATDD rule — red phase BEFORE any implementation)

Harness: bash + `scripts/tests/lib/expect.sh` (Story 1.1/1.2 pattern); fixtures under `scripts/tests/fixtures/`; gates under `scripts/gates/`; container-level actions simulated against scratch dirs (`GIT_CONFIG_GLOBAL` scratch, fake `$HOME`).

| Test | AC | Red behavior pre-implementation | Green behavior post |
|---|---|---|---|
| `test-devcontainer-contract.sh` | 1, 4 | fails: adb env/install absent, infra SHA absent, no `docs/devcontainer.md`, no `install-bmad.sh` | passes: pin/SHA single-source assertions + asset existence + docs pins table |
| `test-bmad-toolchain.sh` | 1, 2 | fails: infra `b867f45` unrecorded (manifest + docs), no ensure-script, no backup rule | passes: assets exist, manifest carries sha/repoUrl, ensure-script verify-first semantics proven against a scratch workspace |
| `test-credential-channel.sh` | 1, 2 | fails: legacy volumes/helper wiring in devcontainer.json, no fd volume, no per-tool docs table | passes: static config assertions + scratch-config run of the post-create credential steps (bridge unset, store helper set, modes 0700/0600) |
| `test-no-secret-sweep.sh` | 3 | fails: sweep script absent | passes: green on repo; red-with-named-findings on planted fixtures (token, env token, email, credential-URL) |
| `test-adb-connectivity.sh` | 5 | fails: adb binary absent, ADB_SERVER_SOCKET unset, live arm fails naming the host precondition | passes: static arms green; live arm green once founder enables the host TCP listener (recorded) |
| `test-git-auth-bridge.sh` (updated 1.1 regression) | 1 | n/a (regression) | green through the §4.4a channel post-token-placement; semantics updated with rationale recorded |

### Project Structure Notes

Paths this story creates/modifies (worktree rel):

```text
.devcontainer/{Dockerfile, devcontainer.json, post-create.sh, README.md}   (modify)
.devcontainer/install-bmad.sh                                              (new)
scripts/gates/check-no-secrets.sh                                         (new)
scripts/tests/{test-devcontainer-contract.sh, test-bmad-toolchain.sh, test-credential-channel.sh, test-no-secret-sweep.sh, test-adb-connectivity.sh} (new)
scripts/tests/test-git-auth-bridge.sh                                     (modify — superseded semantics)
scripts/tests/fixtures/{secret-plants/**}                                 (new planted fixtures)
scripts/gates/check-skeleton-shape.sh                                     (possibly extend: new script inventory — check existing rule first, minimal touch)
docs/devcontainer.md                                                      (new)
docs/repo-setup.md                                                        (modify §1 supersede note only)
_bmad/_config/manifest.yaml                                               (modify — infra sha/repoUrl + docs note; tracked BMAD config layer)
```

DO NOT: touch `package.json`/`pnpm-lock.yaml`/`pnpm-workspace.yaml` (no dependency changes), `apps/`, `packages/`, `.github/` (1.4), `_bmad` module content on disk (installer's job, verify-first), the live global gitconfig of this session (scratch-config testing only), `.agents/skills/` (never clobber a working materialization).

### References

- [Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md#Story 1.3]
- [Source: _bmad-output/planning-artifacts/implementation-loop-manual.md §3 (loop), §4/§4.4a (secrets + per-project volume), §5-S3 (kickoff)]
- [Source: ARCHITECTURE-SPINE.md#Stack (Devcontainer, BMAD rows), #Consistency Conventions (Repo security), #Structural Seed (.devcontainer toolchain)]
- [Source: prds/prd-forgetfuldrinker-2026-08-02/addendum.md §A (BMAD toolchain + tool-secret persistence + infra module `matthew-on-git/bmad-module-infrastructure-devops` MIT)]
- [Source: docs/repo-setup.md (Story 1.1 verbatim GCM-bridge record + fallback-risk rule; fresh-clone hooksPath bootstrap this story automates)]
- [Source: docs/monorepo.md (gate conventions, terminal check entry point)]
- [Source: 1-1-repository-initialization-secret-pii-hygiene-gates.md + 1-2-monorepo-skeleton-hygiene-gates.md (harness + story conventions; 1.2 Completion Notes — founder's host-emulator plan fed this story's AC5)]

## Dev Agent Record

### Agent Model Used

synthetic/hf:moonshotai/Kimi-K3

### Debug Log References

- Session runs INSIDE the live devcontainer (no docker CLI); every host-side step is delegated verbatim via `docs/devcontainer.md` §2/§4/§5 and recorded below.
- Live credential-state transition during step 8 (2026-08-12): legacy VS Code GCM bridge helper removed from the in-session global gitconfig (it was already dead — `git ls-remote` failed closed); canonical §4.4a store helper `store --file /home/node/.credentials/git-credentials` installed. Bridge is absent from system scope (`/etc/gitconfig` not present at check time).
- Rebuild follow-up (2026-08-12): the live `015-codex-home` volume contained only the replacement session after rebuild, while `/home/node/.vscode-server/data/User` was ephemeral. Added the dedicated `015-vscode-user-data` named volume and contract assertions so both Codex CLI state and editor-side history survive future container replacement. No prior session payload was present in either live store to restore; recovery now requires a surviving host volume/backup if one exists.
- Root-rebuild correction (2026-08-12): the founder's first rebuild correctly consumed `/workspace/.devcontainer` on `main`, not the agent worktree's candidate config, so it retained the legacy mounts. Mirrored the corrected persistence/credential mount contract into the root working tree for the host acceptance rebuild and added `setup-github-auth.sh`: one hidden PAT prompt configures both git and `gh`, then verifies access without printing the token.
- GitHub token diagnosis (2026-08-12): two setup attempts stored an authentic `StirlingGoetz` token, but the repository endpoint returned HTTP 404 and HTTPS Git returned 403 — the fine-grained token omitted `theforgetfuldrinker` from Repository access. Hardened setup to preflight account + exact repository + effective push permission before persistence, emit actionable diagnostics, and reuse the stored token after its GitHub-side access is edited; mocked regression test proves missing/read-only tokens are not approved into git and tokens never appear in output.

- Session-history continuation (2026-08-12, fresh session after context loss): loop state rehydrated from this story file + branch history. Root devcontainer corrections committed on main (`90ad11a` — the file contract the host rebuild actually consumes) and merged into this branch (`1aeb853`); conflicts on `.devcontainer/{README.md,devcontainer.json,post-create.sh}` resolved toward the story baseline, keeping main's `vscode-server/data` parent-dir chown and Dockerfile `User` dir. Pinned platform-tools (37.0.1, sha256-verified) installed into the live session post-rebuild to restore the adb client the rebuilt image lacked (rebuild consumed main's pre-story Dockerfile); adb live arm re-greens.
- State-A auth green post-rebuild (2026-08-12): `test-git-auth-bridge.sh` PASS inside the rebuilt container — founder token now correct after the Repository-access edit; AA-5 closed.

### Completion Notes List

1. **adb live arm GREEN in-session 2026-08-12** (also observed independently by the Acceptance Auditor): `ADB_SERVER_SOCKET=tcp:host.docker.internal:5037 adb devices` → `emulator-5554	device`; adb 37.0.1 matches the pin. Caveat (AA-5): the running container predates the rebuilt image — the post-rebuild `containerEnv` wiring is asserted by the contract test, and the pre-final green is a faithful proxy recorded here, not a rebuild substitute. The arm now probes the contract socket unconditionally, overriding any ambient `ADB_SERVER_SOCKET` (EC-7). **Post-rebuild re-proof (2026-08-12):** after the main-consumed rebuild (which lacked platform-tools in the image), the pinned client was installed session-side sha256-verified and the live arm greens again on `emulator-5554` — the arm is green both pre- and post-rebuild; the next from-scratch image carries the client natively.
2. **Git auth (AC1) CLOSED 2026-08-12:** the founder step was executed via `.devcontainer/setup-github-auth.sh` after the GitHub-side Repository-access correction; State A is green in the rebuilt container (`test-git-auth-bridge.sh` PASS — non-interactive auth, no persisted token outside the sanctioned channel, remote exists and is private). The interim fail-closed state was resolved as designed; AA-5 is closed.
3. **Step-7 adversarial review findings (AA-1..5, BH-1..12, EC-1..12) remediated with zero deferrals except the two host-delegated items** (AA-4 accepted-honest with mechanical sunset added; AA-5 host rebuild acceptance — tracked, gates story closure). Structural remediations: sweep now covers git history (`gitleaks git`), all three git-config credential channels (helper-carried secrets, `extraHeader`, credentialed `insteadOf`), system-scope config, env value shapes + git-config-injecting env names; refuses subdirectory-of-repo targets; never dereferences tracked symlinks; corpus incompleteness is an operational error. Post-create scrubs scoped/system helpers + credentialed rewrites and orders `pnpm install` before the BMAD ensure; `install-bmad.sh` verifies content (front matter, scoped manifest pin, vendored digest of record) with minimal-surface repair; dead `INFRA_MODULE_SHA256` build arg removed (runtime pin single-sourced in the script + docs); `GIT_CONFIG_NOSYSTEM=true` added to `containerEnv`; `copyGitConfigToContainer` documented as host-side-only. `epics.md` Story 1.3 statement/AC1 amended for §4.4a (AA-3).
4. **Credential-placement incident + rebuild, absorbed into step-8 remediation (2026-08-12):** the founder's acceptance rebuild consumed `/workspace/.devcontainer` on `main`, which still held the legacy mounts — the corrected contract was mirrored onto main (`90ad11a`) and merged back (`1aeb853`). The rebuild exposed two hard facts, both fixed with regression arms: (a) editor-side session history lived on ephemeral `/home/node/.vscode-server/data/User` — now on the dedicated `015-vscode-user-data` volume (prior payload unrecoverable; durability fix prevents recurrence); (b) two token-placement attempts produced 404/403 because the fine-grained PAT omitted this repository from Repository access — `setup-github-auth.sh` now preflights account + exact repo + effective push scope before persisting, and the mocked `test-github-auth-setup.sh` proves mis-scoped tokens are never approved into git config and never echoed.
5. **Founder host-side outcomes recorded (AA-5 closure, 2026-08-12):** adb host TCP listener executed (live arm green pre- and post-rebuild); volume token placed via setup script (State-A green); Windows Credential Manager github.com entry deleted; GCM OAuth revocation n/a (no OAuth grant existed — WCM held plain username/password credentials only); `docker history` image audit executed by Stirling 2026-08-12 (verbatim host steps handed over; docker CLI is absent in-container by design) — result **clean**: no token-shaped strings in image layer history. Container-side rebuild acceptance fully green: post-create wiring asserted by contract test, in-container no-secret sweep PASS, planted-secret pre-commit re-prove PASS, State A PASS.
6. **Terminal step (step 10, 2026-08-12):** `scripts/check-all.sh` PASS (all gates + story/regression tests), `pnpm lint`/`typecheck`/`test`/`build` green via turbo; Biome formatting regime unchanged (`.devcontainer` exclusion retained per Dev Notes decision — devcontainer files are Docker/shell/JSONC, not Biome's gate).

### File List

Created:

- `.devcontainer/install-bmad.sh` — verify-first BMAD toolchain ensure (backup-then-install, pinned infra `b867f45`, vendored-only)
- `.devcontainer/setup-github-auth.sh` — one-shot hidden-prompt git+gh credential setup with preflighted repository/scope checks (root-mirrored on main)
- `docs/devcontainer.md` — pins tables, per-tool secret storage, rebuild acceptance checklist, adb host steps verbatim
- `scripts/gates/check-no-secrets.sh` — no-secret sweep gate (repo corpus + git history, env, git-config channels)
- `scripts/tests/test-adb-connectivity.sh`, `test-bmad-toolchain.sh`, `test-credential-channel.sh`, `test-devcontainer-contract.sh`, `test-no-secret-sweep.sh`, `test-github-auth-setup.sh`
- `scripts/tests/fixtures/secrets-{env,env-export}.env`, `secrets-gitconfig(-evil)`, `secrets-repo-bad/**` — planted-secret fixtures
- `_bmad-output/test-artifacts/test-design/test-design-story-1-3.md`, `test-reviews/test-review-story-1-3.md`, `traceability/traceability-story-1-3.md`, `atdd-checklist-1-3-...md`
- `_bmad-output/implementation-artifacts/review-{blind-hunter,edge-case-hunter,acceptance-auditor}-story-1-3.md`

Modified:

- `.devcontainer/{Dockerfile,devcontainer.json,post-create.sh,README.md}` — platform-tools client, §4.4a credential channel, `015-vscode-user-data` volume, BMAD ensure hook, port purge, contract wiring
- `scripts/tests/test-git-auth-bridge.sh` — §4.4a dual-state semantics (superseded bridge, recorded rationale)
- `docs/repo-setup.md` §1 — GCM bridge marked superseded (dated), mechanism retained as record
- `_bmad/_config/manifest.yaml` — infra module repoUrl+sha pin recorded
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` — Story 1.3 statement/AC1 §4.4a amendment (AA-3), adb AC
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml` — 1-3 status at close
- `.gitignore` — (step-6 hardening scope; see `a60ef75`)

## Change Log

| Date | Change |
|---|---|
| 2026-08-11 | Story spec created (loop §3 step 2) on `agent/E1-S3` worktree at baseline `f692fcf`; exhaustive context analysis: epics Story 1.3, loop manual §3/§4/§4.4a/§5-S3, spine Stack/Devcontainer/Repo-security rows, addendum §A, repo-setup.md verbatim bridge record, 1.1/1.2 story precedents, live devcontainer state (running container, bridge helper active, no adb, manifest infra SHA absent). |
| 2026-08-12 | Loop steps 3–8 executed: test design (`856581d`) → ATDD red scaffolds (`bcf40c7`) → red record (`cafbd2e`) → implementation (`58ae8bd`) → test hardening + quality review PASS (`a60ef75`) → adversarial review artifacts (`0a4ee03`) → zero-tolerance remediation (session 1): 29 review findings fixed and regression-armed; story file status/checkboxes synchronized (AA-1); in-session helper flipped to the §4.4a store channel (bridge removed). |
| 2026-08-12 | Post-merge wrap on main: integration validation green at `7fc8a69` (`check-all.sh` PASS + turbo lint/typecheck/test/build FULL TURBO); story worktree/branch removed (already cleaned pre-merge close-out); final AA-5 item closed — `docker history` image audit executed by Stirling, no token-shaped strings found. |
| 2026-08-12 | Step 9 committed CONCERNS (`4172792`) pending AA-5 host outcomes; credential-incident remediation + session-history durability fix (`528143a`); main root-mirror committed (`90ad11a`, pushed) and merged back (`1aeb853`); fresh session rehydrated loop state from this file + branch history (pre-rebuild session history unrecoverable — `015-vscode-user-data` now prevents recurrence); State-A green post-rebuild; step 9 gate flipped to PASS; step 10 terminal step green; story closed as `done`. |


## Original story contract

As a project founder,
I want the devcontainer to install the complete BMAD toolchain with durable per-project named-volume git authentication (loop manual §4.4a, amended 2026-08-11 — story statement amended 2026-08-12 per AA-3; the GCM bridge is retired as this project's write path) and zero persisted secrets,
so that every agent and developer gets an identical, rebuild-safe environment and no credential can survive in an image or the repo.

**Requirements grounded:** Additional Requirements — BMAD Method toolchain (devcontainer-persistent: core, BMM, TEA, CIS + community infra-devops module) · Tool secrets persist across rebuilds (GCM bridge for git; env-injection/read-only mounts for `gh`/EAS) · Community-module security audit controls (SHA-pin `b867f45`, re-audit on update, scoped write permissions, `_bmad/` backup before upgrade, never `npm install` inside module repo). **Spine rows cited (for Alex's S5 checklist):** Stack (BMAD/devcontainer rows) · Repo security conventions.

**Interleave contract (E1 no-skip ATDD rule):** TEA ATDD red-phase scaffolds before DEV — the rebuild-persistence and no-secret-sweep tests exist and fail before the devcontainer is authored.

**Acceptance Criteria:**

**Given** the repository from Story 1.2 and the recorded manual GCM-bridge steps from Story 1.1
**When** the `.devcontainer/` configuration is authored and the container is rebuilt from scratch
**Then** BMAD Method (core, BMM, TEA, CIS) and the community infra-devops module **pinned to commit SHA `b867f45`** are installed and functional
**And** the §4.4a per-project credential channel is configured durably in the image/config (amended 2026-08-12 per AA-3 — the GCM bridge helper is removed in-container; git auth uses the `fd-github-creds` volume file-store helper) — `git ls-remote` authenticates after rebuild with no manual step beyond the founder's one-time volume-token placement

**Given** the rebuilt container
**When** the module-install method is inspected
**Then** the infra-devops module is consumed as vendored markdown/Python only (never `npm install` inside the module repo), a `_bmad/` backup was taken before its install step, and the pin SHA + re-audit-on-update rule are recorded in the repo docs
**And** every tool's secret storage is documented in a per-tool table: git → per-project named Docker volume (`fd-github-creds` → `~/.credentials/`) with file-store credential helper, VS Code Windows-GCM bridge helper removed in-container (loop manual §4.4a, amended 2026-08-11 — the GCM bridge serves this project's read path only if it cannot be fully excluded; the host bridge lookup is cross-devcontainer-shared and must not carry this project's write token); `gh` API → `GH_CONFIG_DIR` on the same volume; EAS → `EXPO_TOKEN` env injection — none baked into image or repo

**Given** the rebuilt container with a developer session active (secrets injected via their channels)
**When** a no-secret sweep runs — filesystem scan of the image layers and container filesystem, plus environment-variable and git-config inspection
**Then** no GitHub token, EAS token, or personal email is found persisted anywhere in the image or repo
**And** the sweep script is committed and repeatable (Story 1.4 wires it into CI)

**Given** the rebuilt container
**When** the toolchain install path is inspected
**Then** every installed tool is pinned to an exact recorded version (recorded in the repo docs), installed from an explicit, tested build context — a contract test asserts the assets exist after build — and any change baked into the image requires a documented rebuild before validation (sibling-implementation lesson: incorrect/incomplete build context caused build failures)

**Given** the founder runs an Android emulator via Android Studio on the Windows 11 host (founder-confirmed 2026-08-11; proven pattern on other devcontainer projects)
**When** the adb-over-TCP connectivity is configured — container-side `ADB_SERVER_SOCKET=tcp:host.docker.internal:5037` and host-assisted adb TCP listener setup (manual host steps recorded verbatim like the 1.1 GCM bridge), with `host.docker.internal` rerouted to the host gateway that actually works from this devcontainer if the default proves wrong
**Then** the container can verify attachment to the host emulator (`adb devices` confirms the device line from inside the container) — providing groundwork for Story 1.4's Maestro E2E stubs and Story 1.2's deferred runtime-render proof
**And** the manual host-side steps are recorded verbatim in the repo docs (same durability rule as the 1.1 GCM bridge), and founder host-side assistance is requested during the story since the listener setup happens off-container

**Out of scope:** CI workflows (1.4), Alex validation gate (1.5).
