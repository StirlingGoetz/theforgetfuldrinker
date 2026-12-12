# Devcontainer — forgetfuldrinker

*Authored 2026-08-11 by Story 1.3 (Devcontainer Toolchain Persistence & Secret Management). The `.devcontainer/` set is the single source of mechanical truth; this document is its contract: pins, secret channels, rebuild procedure, and host-assisted steps (verbatim). Alex validates the full configuration at Story 1.5.*

For owner-operated physical-device installation, see the [Pixel wireless deployment runbook](pixel-wireless-deployment.md), including host ADB race repair, headless Metro startup, and identity gates.

## 1. Toolchain pins (single source assertion)

Every environment tool is pinned to an exact version, installed from an explicit build context, verified at image build (`test`-style `RUN` assertions) and again at container creation (`post-create.sh`). The contract test (`scripts/tests/test-devcontainer-contract.sh`) asserts each build arg below has parsed-value equality across `devcontainer.json` **and** the `Dockerfile` ARG set (plus a runtime `EXPECTED_*` in `post-create.sh` for runtime-checked tools) **and** appears in this table — pin changes require updating all three plus a rebuild (image changes are never live-edited). BMAD Method and its modules are runtime-pinned by the repository lockfile, manifest, and `install-bmad.sh`; the infra-devops tarball is additionally fetched and sha256-verified at runtime because a Dockerfile ARG for that artifact would be a dead pin.

| Tool | Pin | Verified by |
|---|---|---|
| Node.js | 24.18.0 (image digest sha256:6f7b03f7c2c8e2e784dcf9295400527b9b1270fd37b7e9a7285cf83b6951452d, `node:24.18.0-bookworm-slim`) | build + post-create |
| Debian snapshot | 20260920T000000Z (snapshot.debian.org, bookworm) | build (dated apt sources) |
| Corepack | 0.35.0 | build + post-create |
| pnpm | 11.28.2 (Corepack sha512 755ce2fe3c05bfd7bb412b42aff3c5c55cd38c529c6eca810475497ae36746c571e4b6e1814e6e7e4b97d7ee864b8a0e44673c3b297a50e0ac28771c5ce15d27) | build + post-create |
| Python | 3.14.6 (image digest sha256:86f975aca15cf04a40b399eebede9aea7c82eae084d1f1a0a6ef6bcaae871a30, `python:3.14.6-slim-bookworm`) | build + post-create |
| uv | 0.11.31 (image digest sha256:ecd4de2f060c64bea0ff8ecb182ddf46ba3fcccdc8a60cfdbaf20d1a047d7437) | build + post-create |
| BMAD Loop | 0.9.0 (immutable commit 72551742617b4e1c9cb72d2038dc67ce973f7eea) | build + post-create |
| Gitleaks | 8.30.1 (amd64 sha256 551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb · arm64 sha256 e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080) | build + post-create |
| GitHub CLI | 2.96.0 (amd64 sha256 83d5c2ccad5498f58bf6368acb1ab32588cf43ab3a4b1c301bf36328b1c8bd60 · arm64 sha256 06f86ec7103d41993b76cd78072f43595c34aaa56506d971d9860e67140bf909) | build + post-create |
| Codex CLI | 0.177.3 | build + post-create |
| OpenCode CLI | 2.3.2 (amd64 sha512 13db7151ce1f36dbee110522131f38878fdb77f2c965c007748bb4c9f6513fc28354fefd5a1ce111dec14dc909532bd651ce7c64ffe8fa77e07274d09ef7c983 · arm64 sha512 b78e19b96e4229a5a2452a78816503bab31fe1e7725f0fd2994b72d69462f36ef375ad13d916ad2968f82e73147b03422f4e4238b0753e983c45689cb3084569 — exact registry-signed `@opencode/cli-linux-<arch>` tarball; scriptless extraction of `package/bin/opencode`; default x64 AVX2 binary) | build + post-create |
| T3 Code | 0.1.11 (complete reviewed native bundle under `/opt/t3/0.1.11`) | build + post-create |
| Android platform-tools (adb/fastboot client only) | 37.0.1 (zip sha256 d230f13842f60f782a8645f9c813f8f845bf36089ea7289f28c48f17979313f1, `dl.google.com/android/repository/platform-tools_r37.0.1-linux.zip`) | build + post-create |
| BMAD Method installer | 6.12.4 (root lockfile devDependency — repo-frozen) | post-create (installer path) |
| BMAD core + BMM | 6.12.4 (built into the repo-frozen installer) | `install-bmad.sh` manifest contract |
| BMAD TEA | v1.27.3 (commit c3d4f345f21388052dff7f86bd975d6eb9bddb98) | `install-bmad.sh` manifest contract |
| BMAD Builder | v2.2.2 (commit 4a1422274a2acb0fb0ec0511753da6263948f072) | `install-bmad.sh` manifest contract |
| BMAD CIS | v0.3.2 (commit 97298b22fee1c7e482710d3a8414adb5cfccccd9) | `install-bmad.sh` manifest contract |
| BMAD infra-devops module (MIT) | commit 33f0795dd47afbab0f5c2673f3f329ee69d62ccc (tarball sha256 2764e9530dc647e2c698d00f7d7bf3dbb58c113d135aed0b949118821a1fb65f; tree-manifest sha256 dc6ea5a6029ec99814aa01fb00fae63ac1a81635fab330062930c94dc1f3d8f3) | `install-bmad.sh` verify (tracked digest anchor + content digest; drift re-vendors from the pinned tarball) |

Application dependencies (TypeScript 7.0.2, Turbo, Biome, Expo SDK 57 set, Drizzle 0.45.2 pins, etc.) are **not** image tools — they live in the repo lockfile (`docs/monorepo.md` pins table), installed frozen at post-create with lifecycle scripts disabled.

The 2026-10-15 tool upgrade records the owner-approved exact release-age exceptions and cryptographic artifact checks in `.devcontainer/tools/maintenance-20261015-review.json`. OpenCode 2.0.30 accepts legacy configuration but does not retain `subagent_depth` in the converted document; `.devcontainer/tools/opencode-2.0.30-compatibility.json` records the isolated executable/API checks. Native hierarchy and provider reasoning controls require fresh qualification before product execution. The [official V2 release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.0) describe T3 importing a separate V2 database while retaining the old unsynchronized copy. OpenCode 2 converts its shared database on first real use: do not run 1.x and 2.x side by side or point 1.x at converted state. Preserve recovery coverage and use matching V2 clients.

The table pins image builds and no-argument initialization. Docker's foreground
startup uses `post-create.sh --runtime-init` and accepts a stable Codex version
at or above that baseline, allowing T3-managed updates to survive a restart.
Older, prerelease and malformed versions still fail; startup never downgrades
the installed CLI. Other tool checks remain exact.

## 1a. Commit-bound qualification before landing

Changes to `.devcontainer/`, Docker build/context files, lifecycle-relevant root package metadata, or the qualification/landing machinery itself require host-side qualification before integration or merge:

```bash
scripts/dev/devcontainer-qualification.sh qualify <base-commit> <candidate-commit>
bash scripts/dev/test-integration.sh
```

The qualifier checks the base-to-candidate path set, creates a detached disposable worktree at the exact candidate commit, resolves configuration with the real Dev Containers CLI, performs a cache-free build under a unique image tag, and probes the image in a networkless, read-only, non-root login shell. It does not run `devcontainer up`, use the fixed `015-dev-container` name, mount named state volumes, restart VS Code, or rebuild the live container.

A successful run writes a mode-0600 receipt below the repository's common Git directory. The receipt records and checksums the exact base commit, candidate commit/tree, CLI and Docker versions, image identity, and configuration/build/probe evidence. It is deliberately outside the worktree and is not committed. Any relevant candidate or base movement requires a new qualification. A persistent per-receipt lock admits one nonblocking exclusive qualification through invalidation, verified cleanup and publication; verification takes a nonblocking shared lock and rejects busy proof. Rejected overlaps leave admitted work untouched. Publication requires checked image absence, worktree removal/deregistration and temporary-path cleanup; cleanup failure or unknown Docker/Git query outcome blocks proof and reports retained recovery paths. A later admitted failure invalidates previous proof, and successful requalification restores it. Initial invalidation refusal runs no actual pipeline work and preserves the original exact receipt without refreshing its timestamp. The retained empty lock file is coordination state and must not be unlinked.

`scripts/gates/check-devcontainer-qualification.sh` participates in the normal integration gate set. The pre-merge and cherry-pick hooks call the same validator with Git's actual base and incoming commit, so a sensitive candidate without matching evidence fails closed. Unrelated changes skip the heavyweight build by deterministic path classification. The functional regression test exercises both routing directions and proves that evidence for an earlier candidate does not authorize a later commit.

## 2. Per-tool secret storage (loop manual §4, amend. §4.4a, 2026-08-11)

No token, key, or credential exists in the image, the repo, or the devcontainer's persistent container layers. This project's agentic write access uses the **per-project named volume** channel; the VS Code Windows-GCM bridge is **not** this project's write path (cross-devcontainer shared host namespace — full rationale in loop manual §4.4a).

| Tool | Channel | Where the secret lives | Notes |
|---|---|---|---|
| git (HTTPS to github.com) | Named Docker volume `fd-github-creds` → `/home/node/.credentials/`; `credential.helper = store --file /home/node/.credentials/git-credentials` (0600) | `git-credentials` file on the volume — a fine-grained PAT scoped to `StirlingGoetz/theforgetfuldrinker` **only** | Post-create removes any inherited helper (including the VS Code bridge) at global **and** URL-scoped subsections, scrubs credentialed `url.insteadOf` rewrites, and best-effort removes the system-scope bridge (new images ignore the system scope entirely via `containerEnv` `GIT_CONFIG_NOSYSTEM=true`), then installs this helper. Host-side VS Code settings `dev.containers.copyGitConfig: false` (stops the host gitconfig being copied in) and `dev.containers.gitCredentialHelperConfigLocation: "none"` (stops the extension re-injecting its credential-helper bridge **after** post-create ran — the two are evaluated by the Dev Containers extension on the host and must live in the host's VS Code `settings.json`, see step 0 below). Two in-container backstops hold regardless of host settings: post-create's scrub, and the frozen global config — `containerEnv` `GIT_CONFIG_GLOBAL=/home/node/.git-config.d/gitconfig`, which post-create re-freezes to 0444/0555 after wiring (`.devcontainer/gitconfig-lock.sh`) so any later `git config --global` write (including bridge re-injection) fails with EACCES; escape hatch documented in `.devcontainer/gitconfig-lock.sh`. Global identity additionally pinned to the `users.noreply.github.com` address. |
| `gh` CLI (API) | `GH_CONFIG_DIR=/home/node/.credentials/gh` (same volume, `containerEnv`) | `hosts.yml` on the volume (same repo-scoped fine-grained token) | Never `GH_TOKEN` env; never in-repo. |
| EAS (Expo) | `EXPO_TOKEN` env injection only (`remoteEnv`/`containerEnv ${localEnv:EXPO_TOKEN}` when needed, 1.4 owns CI usage) | Host environment at session start | Transient by design; never written to a file. |
| Codex CLI | Its own named volume (`015-codex-home` → `/home/node/.codex`), surfaced by `containerEnv` `CODEX_HOME`/`CODEX_SQLITE_HOME` | Tool-owned auth/session blobs on that volume | Codex CLI state survives container replacement. Treated as credential-bearing data: never copy, commit, or share. |
| OpenCode CLI | Its own named volumes: `forgetfuldrinker-opencode-config` → `/home/node/.config/opencode`, `forgetfuldrinker-opencode-data` → `/home/node/.local/share/opencode` | Tool-owned `auth.json`/`mcp-auth.json` and session/project state on the data volume; user config (`opencode.json`, `agents/`, `themes/`) on the config volume — XDG paths confirmed against the pinned binary | Both volumes are required for auth/config to survive a rebuild. Treated as credential-bearing data: never copy, commit, or share. |

**Residual risk (accepted 2026-08-11, quoted from §4.4a):** the volume is plaintext on the Docker host (readable by host root and by any container an operator deliberately mounts it into) — accepted, because token scope confines blast radius to one repo and no cross-container sharing exists by default.

**Founder host actions (§4.4a) — verbatim:**

0. In the **host** VS Code `settings.json`, set `"dev.containers.copyGitConfig": false` and `"dev.containers.gitCredentialHelperConfigLocation": "none"`. Both settings are evaluated by the Dev Containers extension on the host — placing them inside `devcontainer.json` customizations is inert (BH-7). The second is what stops the extension from re-writing its credential-helper bridge into the in-container global gitconfig **after** post-create's scrub ran (observed 2026-08-12); without it the bridge returns silently on attach/server-restart. Post-create's scrub plus the frozen `GIT_CONFIG_GLOBAL` location are in-container backstops that hold even if the host settings are missing, so this is belt-and-braces. If an earlier iteration's `"dev.containers.copyGitConfigToContainer": false` is present, delete it — that key was never a real setting ID (corrected 2026-08-12 after the 09:51 rebuild log showed the copy and its post-attach `git config --global` mutations still running), and `"dev.containers.copyGitConfig"` is required for the first half.
1. Create a fine-grained GitHub PAT scoped to `StirlingGoetz/theforgetfuldrinker` only (contents: read/write; metadata: read; pull requests: read/write — minimum needed for story PRs).
2. After the rebuild, run `bash .devcontainer/setup-github-auth.sh` inside the container. Paste the token at its hidden prompt once; the script validates the account, exact repository selection, and effective write access **before** storing it for git, then configures both git and `gh` and performs final access checks without displaying the token. Re-running checks the stored token first, so a repository-selection or permission correction made on GitHub requires no second paste. Use `--replace` only to replace the token itself.
3. No separate `gh auth login` step is required; the setup script owns it.
4. Clear this project's GitHub entries from Windows Credential Manager on the host and revoke the orphaned GCM OAuth authorization at https://github.com/settings/applications (the bridge no longer serves this project's write token — retired mechanism record in `docs/repo-setup.md` §1).
5. Verify from inside the container: `bash scripts/tests/test-git-auth-bridge.sh` (State A green).

## 3. BMAD module install rules (AC2)

- **Exact set:** post-create restores core/BMM 6.12.4, TEA v1.27.3, BMB v2.2.2, CIS v0.3.2, and the pinned infra module for both Codex and OpenCode. WDS and BMAD Loop are not BMAD modules in this set; the independently pinned `bmad-loop` CLI remains an image tool.
- **Pins:** `_bmad/_config/manifest.yaml` records every external module's source SHA; `install-bmad.sh` asserts the exact six-module order, versions, SHAs, and `codex`/`opencode` IDE records. The infra entry carries `matthew-on-git/bmad-module-infrastructure-devops` @ `33f0795` (full `33f0795dd47afbab0f5c2673f3f329ee69d62ccc`, tarball sha256 in §1).
- **Durable answers:** `_bmad/custom/config.toml` is the tracked team override and survives installer regeneration; generated `.agents/skills` and `.opencode/commands` are disposable materializations restored by post-create.
- **Vendored-only:** the infra module is consumed as markdown/Python assets copied from the pinned, sha256-verified tarball — **never** `npm install` inside the module repo (its `package.json`/`package-lock.json` are module-development tooling and are not consumed).
- **Backup-before-(re)install:** `install-bmad.sh ensure` copies `_bmad/` plus the generated `.agents/skills` and `.opencode/commands` surfaces to `_bmad-backup/<utc-timestamp>-<pid>/` (gitignored) before any module (re)install — and only then (a verify-passing run takes no backup; an installer-missing abort takes none either).
- **Re-audit on update:** any module update (especially the community infra module) requires a content re-audit of the new commit before pinning it ( diff review on top of the vendored files), recorded in the story/PR that adopts it.
- **Verify-first:** re-running post-create never clobbers a working materialization — `install-bmad.sh ensure` no-ops when `verify` passes (proven in-session against a scratch composite mirroring the live materialization by `test-bmad-toolchain.sh`). Verification checks all declared skill hashes against the tracked files manifest, all declared strict OpenCode wrappers, the exact manifest/IDE contract, absence of retired generated IDs, and the vendored infra tree against a script-anchored digest manifest. Isolated infra drift re-vendors without touching official module installs; official-module or IDE drift uses the backed-up full repair path and supplies the checksum-verified, package-free infra source to the BMAD installer so it regenerates infra metadata and IDE artifacts atomically with the official modules.
- **Standalone compatibility:** the restore script derives ignored `_bmad/config.yaml`, private `config.user.yaml` and infrastructure `module-help.csv` from durable TOML/settings. This prevents infrastructure first-use setup from competing with the v6 configuration. Never invoke upstream legacy cleanup helpers or install module development dependencies. Infra release v0.6.8 embeds module version 1.0.0; both are recorded with the exact commit.
- **Runtime pin source:** the infra tarball sha256 lives in `install-bmad.sh` (`INFRA_TARBALL_SHA256`) and this table only — there is deliberately no Dockerfile ARG for a runtime-fetched artifact.

## 4. Rebuild & acceptance procedure (host-side, verbatim)

The running container cannot rebuild itself (no Docker socket). Rebuild is a host action; acceptance checklist (run after every image-affecting change):

```text
1. VS Code: Dev Containers: Rebuild Container (or `devcontainer up --remove-existing-container` from the host CLI).
   Do not choose a command or cleanup option that deletes named volumes. Confirm `015-codex-home`, both OpenCode volumes (`forgetfuldrinker-opencode-config`, `forgetfuldrinker-opencode-data`), and `015-vscode-user-data` remain present; they hold respectively Codex CLI sessions/auth, OpenCode CLI config and auth/session state, and VS Code-side user/workspace history.
2. Post-create completes green (pinned toolchain asserts + credential channel wiring + BMAD verify + frozen `pnpm install`).
3. In-container no-secret sweep:            bash scripts/gates/check-no-secrets.sh /workspace   → clean
                                            (scans the git-publishable worktree corpus AND full git
                                            history, plus env names/token-shaped values, plus local/
                                            global/system git-config scopes; symlinks are never
                                            dereferenced; subdirectory targets are refused)
4. Image-layer audit (host):                docker history --no-trunc <image> | grep -iE 'token|secret|ghp_|expo'  → no matches
                                            and filesystem sweep of the image: no /home/node/.credentials content in image layers (the volume masks the dir — image dir must be empty/0700).
5. Pre-commit hook re-proof:                attempt a commit with a planted test secret → hook rejects, names the finding.
6. Git auth proof:                          bash scripts/tests/test-git-auth-bridge.sh → State A green (volume token).
7. adb proof:                               bash scripts/tests/test-adb-connectivity.sh → green (project 015's assigned host AVD reachable and correctly identified).
8. VS Code extension proof:                 confirm Kilo Code, Playwright Test for VS Code, and Tailwind CSS IntelliSense are absent from the Dev Container extension list and no extension recommendations are shown.
```

Every step that cannot run inside the session that authored the change is listed here verbatim so the rebuild owner has an executable checklist; completion is recorded in the story file.

## 5. Host-side adb TCP listener steps (verbatim)

The founder runs Android emulators via Android Studio on the Windows 11 host (founder-confirmed 2026-08-11). Containers share one host ADB server at `tcp:host.docker.internal:5037`; they do not own its lifecycle. Project 015 owns only the `Pixel_9_Pro_XL_015` AVD; `PROJECT_ANDROID_AVD` is the ownership identity in `devcontainer.json` and `ANDROID_SERIAL` records the preferred placement when free. Multiple host AVDs restart constantly and emulator serials move with AVD start order (founder-ruled 2026-09-21): automation resolves the owned AVD's current emulator placement dynamically on the contract socket (`scripts/dev/check-local-project-adb.py --resolve Pixel_9_Pro_XL_015`), targets that serial explicitly per call, and re-proves the AVD name before every mutation. A `PROJECT_ANDROID_SERIAL` session export pins a deliberate override; zero or ambiguous placements fail closed. Every project mutation validates the AVD identity and never manages the shared server lifecycle.

On the Windows host (PowerShell), once per host session (or as a startup task):

```powershell
# 1. Start the adb server listening on ALL host interfaces, not only loopback:
adb kill-server
adb -a -P 5037 nodaemon server
#    (-a = bind 0.0.0.0; nodaemon keeps it in the foreground — run in a dedicated terminal,
#     or register it as a scheduled task for permanence.)
# 2. Firewall: allow inbound TCP 5037 for the WSL/Docker network profile:
New-NetFirewallRule -DisplayName "adb-over-TCP (devcontainers)" -Direction Inbound -Protocol TCP -LocalPort 5037 -Action Allow
# 3. Start Pixel_9_Pro_XL_015 from Android Studio; on the host, adb must list emulator-5554.
# 4. Container-side verification (inside the devcontainer):
adb -s emulator-5554 get-state
adb -s emulator-5554 shell getprop ro.boot.qemu.avd_name
# Expected: device, then Pixel_9_Pro_XL_015
```

The host setup above is an owner-run host operation, not project automation.
Once the shared server is running, do not run `adb kill-server` or
`adb start-server` from this project: doing so can interrupt every connected
devcontainer. A missing or mismatched project AVD is resolved in Android
Studio, never by restarting the shared server.

If `host.docker.internal` ever stops resolving from the container (host networking change), add `"--add-host=host.docker.internal:host-gateway"` to `runArgs` in `devcontainer.json` — verbatim fallback, recorded here so it is applied deliberately, not drifted into. (Probed 2026-08-11: DNS resolved; connection refused only because the host listener was not yet enabled.)

### Project 015 AVD and Metro connection

Project 015 reserves Windows loopback port 8015 for Metro. Docker maps
`127.0.0.1:8015` to container port 8081; port 8081 is not generically
auto-forwarded by VS Code. With Metro listening on container port 8081 and the
assigned AVD running, establish the device route from the devcontainer:

```bash
bash scripts/dev/connect-project-android.sh
```

The connector first resolves the `Pixel_9_Pro_XL_015` placement dynamically
(`emulator-5554` when free — serials move with AVD start order), then proves that
the resolved serial is ready and reports `Pixel_9_Pro_XL_015`. Only then does it
idempotently set and verify
that Metro answers through host port 8015 and establishes
`device tcp:8081 -> host tcp:8015`. A second AVD may remain connected; the
connector never selects it, changes its reverse mappings, or restarts ADB.

Local shell smoke uses the same ownership gate:

```bash
SHELL_COLD_OPEN_APK=apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk \
  scripts/dev/test-e2e.sh smoke
```

Before running it, start Metro on container port 8081, start the §5b
127.0.0.1:5037 forwarder, make `maestro` available, and attach the assigned AVD.
The wrapper runs the connector, then only the C1 shell smoke arm through
`run-shell-cold-start-arms.sh --smoke-only`. It never boots, kills, renames, or
deletes an emulator and never starts or stops the shared ADB server. The
wrapper and runner both verify the exact AVD name through the loopback endpoint
that Maestro uses. After that proof, the runner clears only
`com.forgetfuldrinker` app data to remove retained drafts and normalize the
first-open marker, then writes and verifies the app-scoped React Native debug host as
`localhost:8081` after installing the debug APK. This is required after an AVD
wipe because React Native otherwise defaults a stock emulator to
`10.0.2.2:8081`, bypassing the project reverse and leaving the first screen
blank. The `android-smoke` selector is reserved for explicit CI-runner diagnostics because
that runner owns an ephemeral `smoke` AVD lifecycle.

Rollback is equally scoped: revert the project change and, only on
`emulator-5554` after re-verifying its AVD name, restore the previous
`tcp:8081 -> tcp:8081` reverse. Leave the shared ADB server and foreign AVDs
running.

## 5b. Container-side local 127.0.0.1:5037 forwarder (required for local-loopback tools that ignore ADB_SERVER_SOCKET — e.g. the Maestro CLI)

Local-loopback adb clients that dial 127.0.0.1:5037 and ignore `ADB_SERVER_SOCKET` (the Maestro CLI included — it cannot be pointed at `tcp:host.docker.internal:5037`) cannot reach the host adb server over the §5 bridge. The documented evidence path (docs/ci-cd.md, E2E-economics governance) is "Maestro via the ADB_SERVER_SOCKET bridge + 127.0.0.1:5037 forwarder". The forwarder is NOT present after a container rebuild — start the attached python3 forwarder (or `socat TCP-LISTEN:5037,fork,reuseaddr TCP:host.docker.internal:5037` if socat is installed; it is not in the image). Verify with `env -u ADB_SERVER_SOCKET adb -s "$(python3 scripts/dev/check-local-project-adb.py --resolve Pixel_9_Pro_XL_015)" get-state` (dynamic placement, founder-ruled 2026-09-21); every Maestro invocation also supplies `--device <the resolved owned serial>`.

Gotchas recorded from the 2026-08-20 Story 2.4 post-merge capture session:

- A STALE local `adb fork-server` from a prior session can squat 127.0.0.1:5037 in the container (bind fails `EADDRINUSE`). Find it via the socket inode: `awk 'NR>1{split($2,a,":"); if (a[2]=="13AD") print $10}' /proc/net/tcp` (5037 = 0x13AD), match the owning pid through `/proc/<pid>/fd`, kill THAT pid, then start the forwarder.
- Two `forward connect failed: timed out` events were observed mid-run while a large `adb install` ran over the same host adb server; the hardened variant that held (connect timeout 60 s + 3 retries, everything else identical) is the form to use on a contended bridge.

```python
# /tmp/fwd5037.py — run as a background process; dies with the session (fine: rebuild-proofed by this section, not by persistence)
import socket, threading
DST = ("host.docker.internal", 5037)
def pipe(a, b):
    try:
        while True:
            d = a.recv(65536)
            if not d: break
            b.sendall(d)
    except OSError: pass
    finally:
        try: b.shutdown(socket.SHUT_WR)
        except OSError: pass
def handle(c):
    try: s = socket.create_connection(DST, timeout=15)
    except OSError as e:
        print("forward connect failed:", e, flush=True); c.close(); return
    threading.Thread(target=pipe, args=(c, s), daemon=True).start(); pipe(s, c)
    s.close(); c.close()
srv = socket.socket(); srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
srv.bind(("127.0.0.1", 5037)); srv.listen(16)
print("5037 forwarder up: 127.0.0.1 -> host.docker.internal:5037", flush=True)
while True:
    c, _ = srv.accept()
    threading.Thread(target=handle, args=(c,), daemon=True).start()
```

- Also verify the Metro DATA path each session, not just the port. A container-side probe proves only half the path. Run the project connector, then probe the assigned device explicitly (for example, a raw `/status` request through `adb -s emulator-5554 shell nc`, or the app's own logcat). The RN dev loader fetches from device loopback 8081; project 015 routes that endpoint through host loopback 8015 to container 8081. Never probe or rewrite another AVD's mapping.

## 6. Removed legacy wiring (2026-08-11)

- Volumes `forgetfuldrinker-gh-config` (`/home/node/.config/gh`) and `forgetfuldrinker-git-credentials` (`/home/node/.git-credentials.d` + `~/.git-credentials` symlink) — both empty in practice (`gh` was never authenticated; the credentials file was a 0600 placeholder). Superseded by `fd-github-creds`. Volume cleanup on the host is optional (`docker volume rm forgetfuldrinker-gh-config forgetfuldrinker-git-credentials`).
- Forwarded ports 3000 (TanStack), 3210 (Convex), 5173 (Vite) — TravelSync-era leftovers. Expo Metro uses Docker's explicit loopback-only `127.0.0.1:8015 -> container:8081` publication instead of generic VS Code forwarding.
- Global git identity via host gitconfig sync — replaced by the pinned `noreply` identity (post-create enforces; sync is disabled host-side via `dev.containers.copyGitConfig: false` in the host VS Code settings, §2 step 0, and `containerEnv` `GIT_CONFIG_NOSYSTEM=true` makes the image/system scope inert).

## 7. New-clone / fresh-container behavior

1. Clone → open in VS Code → *Reopen in Container*.
2. Build installs every pinned tool (§1); post-create verifies them, wires the §4.4a credential channel, pins the noreply identity, sets `core.hooksPath=.githooks`, installs the frozen dependency graph, then ensures the BMAD toolchain (`install-bmad.sh` verify-first — the repo-frozen installer lives in `node_modules`, so dependencies land first).
3. Place the repo-scoped token per §2 founder steps; `git`/`gh` work immediately; nothing sensitive ever touches the image or repo.

## 8. T3 Code remote environment

T3 Code `0.1.11` uses the complete native GitHub release bundle under `/opt/t3/0.1.11`, root-owned and read-only, including adjacent `client/`, `lib/`, `resource-monitor/` and `node_modules/` resources. The installer validates exact reviewed size/hash, safe paths/types, file count/expanded size and executable hash from `.devcontainer/tools/t3-native-packaging-0.1.11.json`. Native assets and bundled tuple ages satisfy the frozen seven-day cutoff; no exception applies. No npm launcher or package lifecycle scripts run. Successful complete token write, private-mode chmod and atomic rename are required before any stop signal. Failed or interrupted group stop retains a private PID/start custody fence; subsequent start/stop/status fail without signalling until explicit owner recovery proves no survivors or identity ambiguity. Both CLI and service force telemetry off and `T3CODE_CLOUDFLARED_PATH=/dev/null`, overriding inherited settings; cloudflared installation and runtime downloads remain disabled. Native build provenance remains unverified as recorded in the exact review.

Docker runs `post-start.sh --foreground`, serializes existing initialization, then keeps the T3 manager in the foreground. Init signal handling and `unless-stopped` provide clean shutdown and recovery; a plain Docker restart needs no editor. Complete build output is retained by Komodo and initialization/service output is visible in Docker logs. The ordinary `post-start.sh` hook remains idempotent and starts one server with telemetry disabled, `/workspace` as the project, container TCP 3773, and `/home/node/.t3` as state. `forgetfuldrinker-t3-state` persists environment identity, authenticated device sessions, settings, threads, and database state at mode 0700. Never share it with project 010, print it, copy it, or delete it automatically.

The Windows installer and verifier read one private RFC 1918 IPv4 /24 from `%LOCALAPPDATA%/Project015/t3-vpn-cidr.txt`. Save the actual network address there as one line before initialization. The file stays on the operator's host. Run `.devcontainer/install-host-t3-firewall.ps1 -Preview` in PowerShell to inspect the derived ranges without changing firewall rules. Keep the preview in private operator records.

Docker publishes host TCP 3775 to container TCP 3773. Windows Firewall must allow only OpenVPN clients from the configured VPN subnet, block other IPv4 sources except loopback, and block IPv6. Do not add container 3773 to VS Code `forwardPorts` and do not create a router port forward.

Install the exact boundary once from an elevated PowerShell opened at the repository root:

```powershell
& '.devcontainer/install-host-t3-firewall.ps1'
```

The host-side `initializeCommand` runs `.devcontainer/verify-host-t3-boundary.ps1` before Docker can publish the port. It verifies the exact three firewall rules and fails closed when TCP 3775 is owned by anything other than the existing project 015 container, preventing a rebuild from silently dropping the VPN boundary or colliding with another service.

The manager verifies executable, complete argv, owner, start time, process group, session, and health before adopting or signaling a process. Repeated starts are idempotent; foreign listeners are left untouched and cause a closed failure.

After every manual rebuild:

1. Preserve `forgetfuldrinker-t3-state` with the existing Codex, OpenCode, credential, pnpm, and VS Code volumes.
2. Confirm post-create and post-start complete successfully.
3. Inside the container, request `http://127.0.0.1:3773/.well-known/t3/environment` and confirm `serverVersion` is `0.1.11`.
4. From an OpenVPN client, open port 3775 on the operator-provided VPN-reachable host using HTTP and pair this as a distinct project 015 environment.

The scriptless pnpm build verifies the Codex 0.177.3 launcher and native executable against [the reviewed hashes](../.devcontainer/tools/codex-0.177.3-review.json). The owner approved early activation of precisely these seven packages. The [admission record](../.devcontainer/tools/codex-0.177.3-admission.json) preserves their actual ages and the read-only model check for Linux x64. See [the loop refresh procedure](#repository-scoped-codex-implementation-loop).

### Reviewed BMAD maintenance (2026-10-16)

The repair installer acquires only four reviewed commit archives through
`bmad-reviewed-payloads.py`, checks archive SHA-256 and the exact 899-file payload
inventory, and excludes module npm manifests/dependencies. The local resolver
uses only those verified module roots and preserves the 21 compatibility shims.
Its isolated home and cleared Node/npm/GitHub credential environment prevent
ambient startup hooks from changing the reviewed installation boundary.

`bmad-security-patch.py` applies the reviewed brainstorming detail-file containment
fix only to the exact upstream source hash, accepts its exact patched hash on
repeat runs, and removes published Python bytecode caches. Upstream package
integrity remains the acquisition identity; this local security derivation is
recorded separately. Infrastructure release 0.6.8 retains its upstream embedded
module version 1.0.0. Legacy helper/setup scripts remain dormant.

The founder preapproved the exact `bmad-method@6.12.4` release-age exception through
2026-10-21. The Codex exception above applies only to its seven reviewed CLI packages. Application dependencies retain the seven-day cooling period.

The current OpenCode 2.3.2 exact-tuple review is `.devcontainer/tools/opencode-2.3.2-review.json`. Both Linux archives satisfy the normal seven-day policy; no age exception is applied. Earlier reviews remain historical; fresh native verification is required for the new runtime.

OpenCode 2.1 changes persisted compaction metadata ([upstream changelog](https://github.com/anomalyco/opencode/blob/dev/CHANGELOG.md)). Sessions compacted by 2.1 are not readable by pre-2.1 runtimes. Verify existing OpenCode-state backup coverage before rollout and retain the previous image for recovery; never start that 2.0 image against state compacted by 2.1. Recovery requires a compatible runtime or a separately approved restoration of pre-upgrade state.

### Repository-scoped Codex implementation loop

The owner-approved age exception expires at **2026-12-18 23:37:55.658 UTC**. Avoid scheduling a loop across that boundary. At or after expiry, recheck both registry signatures, both attestations, integrity and publication time for each of the seven reviewed packages. Replace `preCutoffReview` with `postCutoffRefresh` using the fresh UTC observation time and exact elapsed milliseconds for each tuple. Remove `decision.releaseAgeException`, preserve the matching compatibility evidence and rerun qualification on the reviewed revision. The launcher refuses an expired early record until the refreshed record passes the ordinary seven-day check.

Qualify a candidate in its exact clean Project 015 worktree beneath `/workspace/.worktrees` using the entry's read-only canary profile. The native Linux workspace-write sandbox refuses the generated `.agents` symlink there. The synchronized primary uses its installed real `.agents` directory and must complete its own workspace-write qualification. After it lands, qualify production separately at synchronized primary `/workspace` only after admission of the Codex 0.177.3 source and verification of its Linux x64 binary. Follow the [implementation loop contract](../_bmad-output/planning-artifacts/implementation-loop.md). The launcher verifies the native executable and reviewed pnpm launcher against the admitted artifacts, checks exact candidate and project configuration bytes, corroborates the whole visible model listing against the typed catalog, and replaces exactly four V2 values with V1 in a private per-process file. The catalog is a client-typed current-or-cache/fallback snapshot. Role checks cover declarations and discovered role files in the native-reported configuration layers. Fresh V1 spawns with an explicit or omitted role both resolve to the built-in default in that scope. The receipt keeps native null values when a role was omitted. App-server configuration and model listing are verified on the connection that will run the native turn. The process disables account apps and verifies that no MCP servers are registered. Shared account and client settings stay outside this process scope.

```bash
node scripts/dev/codex-loop-launch.mjs qualify /absolute/private-receipt.json
node scripts/dev/codex-loop-launch.mjs run /absolute/private-receipt.json /absolute/prompt.txt
```

Use a private common-Git evidence path for the receipt. For pre-existing primary checkout edits, add `--preserve /absolute/approved-changes.json` to `qualify`. Supply an owner-private mode-0600 JSON array containing only explicitly approved preservation records with the exact `path`, Git porcelain `status`, and `sha256` of the file. The installer-generated `.agents` directory can use `{"path":".agents","status":" D","sha256":null}`. Other preserved paths must be regular implementation-artifact notes with unchanged bytes. The native root reads pinned committed planning records. The launcher never changes the preserved files.

The receipt binds the exact checkout, commit and tree, installed runtime, controls and catalog. A later primary revision can use the prior proof only when Git verifies ancestry and every bound input and preserved byte still matches. A change to a bound input requires fresh qualification. A separate checkout needs its own receipt. Use the stable primary for the product root so normal story worktree retirement can finish. Qualification runs a harmless explicit child-close probe with a native read-only sandbox, network access disabled, and native approvals disabled through the product turn client on the same scoped connection. Probe verification requires an observed targeted wait for a completed child before a matching native close and rejects unexpected tool or approval events. The receipt records the result after process group and private catalog cleanup.

The product client uses the qualified workspace-write and on-request root settings. It emits newline-delimited JSON events. Active-turn input accepts `{"kind":"steer","text":"…"}`, `{"kind":"approval","id":1,"decision":"accept"}` or `{"kind":"interrupt"}`. Use the exact approval ID and decide each complete request under the existing task authorization. Reply with a choice from `availableOneTimeDecisions` on that event. A command may offer `accept` and `cancel` only. Closing input processes queued replies and then refuses pending requests using `decline` when offered and `cancel` otherwise. The native turn can end as interrupted when the operator cancels. A `command-completed` event reports native thread, turn and command item IDs, status, and exit code when available. Git common-directory or network operations may require an explicit scoped approval event. A `closed` event with `scope: "native-shutdown"` binds the native root and stopped descendants to verified app-server shutdown and private catalog removal. The client reconciles each spawned descendant individually. An owned native close attempt can explain an unavailable thread view only when the exact metadata read for that descendant confirms it. A readable descendant must independently reconcile as terminal and inactive. Treat the exit status and integrity checks separately. Keep native threads' sandbox configuration rooted at primary and use the exact owned story worktree as the shell tool's `workdir`. On failed or interrupted turns, stop and reconcile prior ownership before replacement. If the native process group cannot be verified closed, the launcher reports the exact retained recovery catalog and process group. It leaves Desktop, T3, account settings and global model or effort settings outside this launch.
