# forgetfuldrinker development container

Open the project folder on the Windows 11 host (or the corresponding
`\\wsl.localhost\Ubuntu\...` path) in VS Code, then run
**Dev Containers: Reopen in Container** from the Command Palette. VS Code
builds the image, mounts the project at `/workspace`, and waits for the
toolchain checks to pass before opening the remote workspace.

The first build downloads several digest- or checksum-pinned inputs and can
take a few minutes. Later rebuilds reuse Docker layers and the named pnpm,
Codex, credential, VS Code user-data, and VS Code extension volumes.

## Image toolchain

The image pins the environment-level tools (full pins table with checksums:
`docs/devcontainer.md` §1):

- Node.js 24.18.0 Active LTS
- Corepack 0.35.0 and pnpm 11.28.2
- Codex CLI 0.177.3 (see [release review and expiry](../docs/devcontainer.md#repository-scoped-codex-implementation-loop))
- OpenCode CLI 2.3.2
- T3 Code 0.1.11 (complete read-only native bundle; host TCP 3775 → container TCP 3773)
- GitHub CLI 2.96.0
- Python 3.14.6 and uv 0.11.31 for BMAD tooling
- BMAD Loop 0.9.0 from an immutable upstream commit
- Gitleaks 8.30.1, Git, OpenSSH, curl, ping (iputils-ping), ripgrep, jq, tmux, unzip, process utilities
- bubblewrap (Codex CLI sandbox binary, on PATH)
- Android platform-tools 37.0.1 — adb/fastboot **client only**, for
  adb-over-TCP to the host Android emulator (no SDK, no emulator in the image)

The Node, Python, and uv images are pinned by digest. GitHub CLI, Gitleaks,
OpenCode CLI, and platform-tools archives are pinned by checksum. Debian
packages come from the dated `20260920T000000Z` snapshot.

VS Code installs only the Biome extension in the remote container. Workspace
extension recommendations are disabled, and Kilo Code, Playwright Test for VS
Code, and Tailwind CSS IntelliSense are explicitly unwanted. Host git
configuration (including identity) is kept out of the
container by three layers:

1. **host** VS Code `settings.json`: `dev.containers.copyGitConfig:
   false` and `dev.containers.gitCredentialHelperConfigLocation: "none"` —
   both are host-evaluated (placing them here is inert); the first stops the
   host gitconfig being copied in, the second stops the Dev Containers
   extension from re-injecting its credential-helper bridge into the
   container's global gitconfig *after* post-create cleaned it;
2. `containerEnv`: `GIT_CONFIG_NOSYSTEM=true` makes the image/system git scope
   inert, and `GIT_CONFIG_GLOBAL=/home/node/.git-config.d/gitconfig` moves the
   effective global config to a controlled location;
3. in-container: post-create scrubs any inherited config and **re-freezes**
   the global gitconfig (0444 file / 0555 dir via `gitconfig-lock.sh`), so a
   later bridge write fails with EACCES. Writers that legitimately change the
   global config (post-create wiring, `setup-github-auth.sh`) thaw and
   re-freeze; the manual escape hatch is documented in
   `.devcontainer/gitconfig-lock.sh`.

TypeScript, Turborepo, Expo, Drizzle, Biome, and test frameworks are not
installed globally. They live in the repository's exact-version
`package.json` and `pnpm-lock.yaml`, which keeps the project lockfile
authoritative for the compatibility set.

## Startup behavior

Docker's foreground startup calls `post-create.sh --runtime-init`, preserving
stable Codex versions at least as new as the image baseline. Older versions,
prereleases and malformed output fail. No-argument image initialization keeps
the exact Codex pin. Both paths share the initialization lock and neither
installs nor downgrades Codex.

On creation, `.devcontainer/on-create.sh` first normalizes named-volume
mount-point ownership to the remote user (serialized, tolerant of the
extension manager's concurrent cleanup — a plain `chown -R` object command
raced it and skipped post-create). The container then verifies every pinned
environment tool and the tracked Node/Python version files, and:

1. wires the per-project credential channel (loop manual §4.4a): the
   `fd-github-creds` named volume at `/home/node/.credentials` carries git's
   file-store credential helper (0600) and the `gh` config; any inherited
   helper — including the VS Code/Git-Credential-Manager bridge — is removed at
   global and URL-scoped subsections (system scope best-effort; inert in new
   images), credentialed `url.insteadOf` rewrites are scrubbed, and the global
   git identity is pinned to the GitHub `noreply` address;
2. sets repo-local `core.hooksPath=.githooks` (pre-commit secret+PII gate) and
   the `noreply` repo identity;
3. installs the locked project dependency graph (`pnpm install
   --frozen-lockfile --ignore-scripts`) — this must precede step 4, because the
   repo-frozen BMAD installer lives inside `node_modules`;
4. ensures the exact BMAD toolchain (core/BMM 6.12.4, TEA 1.27.3, BMB 2.2.2,
   CIS 0.3.2, and the pinned community infra-devops module) for Codex and
   OpenCode via `.devcontainer/install-bmad.sh` — verify-first at content level
   (all declared skill hashes and OpenCode command shims, exact
   manifest/IDE records, and anchored vendored-digest fidelity), so a working
   materialization is never clobbered.

Tracked project answers live in `_bmad/custom/config.toml`; installer-generated
`.agents/skills` and `.opencode/commands` are disposable and restored by
post-create when missing or stale.

`containerEnv` sets `ADB_SERVER_SOCKET=tcp:host.docker.internal:5037`,
`ANDROID_SERIAL=emulator-5554`, and
`PROJECT_ANDROID_AVD=Pixel_9_Pro_XL_015`. Project commands therefore use the
shared Windows ADB server but own only project 015's assigned AVD. Docker
publishes Metro's container port 8081 as loopback-only Windows port 8015;
generic VS Code auto-forwarding is disabled. After starting the assigned AVD,
run `bash scripts/dev/connect-project-android.sh` to verify its identity and
establish `device tcp:8081 -> host tcp:8015`. No credentials, Docker socket,
elevated Linux capabilities, background services, or Android SDK are added
automatically.

The Codex, OpenCode, credential, VS Code user-data, and VS Code extension named volumes persist local editor/tool state between rebuilds. Codex CLI state lives on `015-codex-home` (`~/.codex`). OpenCode uses `forgetfuldrinker-opencode-config` and `forgetfuldrinker-opencode-data`. These and `fd-github-creds` are credential-bearing: do not copy, commit, or share them. Run
`bash .devcontainer/setup-github-auth.sh` after the first corrected rebuild;
its hidden prompt configures git and GitHub CLI together.

The included seccomp profile retains Docker's default-deny posture and adds
only the namespace-related syscalls required for the agent sandbox. The
container remains unprivileged and receives no additional Linux capabilities.

Full contract, pins, secret-channel documentation, rebuild acceptance
checklist, and host-side verbatim steps: **`../docs/devcontainer.md`**.

## T3 remote access

Docker runs `post-start.sh --foreground`: existing initialization followed by the identity-checked T3 manager for `/workspace`. Plain Docker starts/restarts work without an editor; the optional `postStartCommand` remains idempotent. Initialization and service output are visible in Docker logs. Owner-only state persists in `forgetfuldrinker-t3-state`; never delete that volume during a rebuild. Install the Windows Firewall boundary before rebuilding so host TCP 3775 accepts only the configured VPN subnet. Pair project 015 separately from project 010.

From an elevated PowerShell opened at the repository root, install that boundary once with:

```powershell
& '.devcontainer/install-host-t3-firewall.ps1'
```

Before every build or start, `initializeCommand` runs the plain-text host verifier. It fails closed if the three firewall rules drift or TCP 3775 belongs to anything other than the existing project 015 devcontainer.
