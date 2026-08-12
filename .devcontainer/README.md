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
- Corepack 0.35.0 and pnpm 11.15.0
- Codex CLI 0.145.0
- Kilo Code CLI 7.4.15
- GitHub CLI 2.96.0
- Python 3.14.6 and uv 0.11.31 for BMAD tooling
- BMAD Loop 0.9.0 from an immutable upstream commit
- Gitleaks 8.30.1, Git, OpenSSH, ripgrep, jq, tmux, unzip, process utilities
- Android platform-tools 37.0.1 — adb/fastboot **client only**, for
  adb-over-TCP to the host Android emulator (no SDK, no emulator in the image)

The Node, Python, and uv images are pinned by digest. GitHub CLI, Gitleaks,
and platform-tools archives are pinned by checksum. Debian packages come from
the dated `20260713T000000Z` snapshot.

VS Code installs both the Codex (`openai.chatgpt`) and Kilo Code
(`kilocode.Kilo-Code`) extensions in the remote container, plus the Biome
extension. Host git configuration (including identity) is kept out of the
container by two layers: `dev.containers.copyGitConfigToContainer: false` in
the **host** VS Code `settings.json` (the setting is host-evaluated — placing
it in this file would be inert), and a post-create scrub of any inherited
config, with `GIT_CONFIG_NOSYSTEM=true` in `containerEnv` making the
image/system git scope inert.

TypeScript, Turborepo, Expo, Drizzle, Biome, and test frameworks are not
installed globally. They live in the repository's exact-version
`package.json` and `pnpm-lock.yaml`, which keeps the project lockfile
authoritative for the compatibility set.

## Startup behavior

On creation, the container verifies every pinned environment tool and the
tracked Node/Python version files, then:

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
4. ensures the BMAD toolchain (core, BMM, TEA, CIS + the pinned community
   infra-devops module) via `.devcontainer/install-bmad.sh` — verify-first at
   content level (skill front matter, scoped manifest pin, vendored-digest
   fidelity), so a working materialization is never clobbered.

`containerEnv` sets `ADB_SERVER_SOCKET=tcp:host.docker.internal:5037` so adb
attaches to the Windows host's emulator (host listener setup is a documented
host action — `docs/devcontainer.md` §5). No credentials, Docker socket,
elevated Linux capabilities, background services, or Android SDK are added
automatically.

The Codex, Kilo Code, credential, VS Code user-data, and VS Code extension named
volumes persist local editor/tool state between rebuilds. Kilo Code spans **two**
volumes: `forgetfuldrinker-kilo-config` (`~/.config/kilo`) and
`forgetfuldrinker-kilo-data` (`~/.local/share/kilo` — CLI auth and session
history database). Both must survive a rebuild. `fd-github-creds` and
the Codex/Kilo volumes are credential-bearing: do not copy, commit, or share
them. Run `bash .devcontainer/setup-github-auth.sh` after the first corrected
rebuild; its hidden prompt configures git and GitHub CLI together.

The included seccomp profile retains Docker's default-deny posture and adds
only the namespace-related syscalls required for the agent sandbox. The
container remains unprivileged and receives no additional Linux capabilities.

Full contract, pins, secret-channel documentation, rebuild acceptance
checklist, and host-side verbatim steps: **`../docs/devcontainer.md`**.
