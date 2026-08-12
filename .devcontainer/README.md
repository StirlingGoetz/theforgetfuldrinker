# forgetfuldrinker development container

Open `/home/stirling/coding/015` (or the corresponding
`\\wsl.localhost\Ubuntu\home\stirling\coding\015` folder) in VS Code, then run
**Dev Containers: Reopen in Container** from the Command Palette. VS Code will
build the image, mount the project at `/workspace`, and wait for the toolchain
checks to pass before opening the remote workspace.

The first build downloads several digest- or checksum-pinned inputs and can
take a few minutes. Later rebuilds reuse Docker layers and the named pnpm,
Codex, VS Code user-data, extension, and project-credential volumes.

## Image toolchain

The image pins the environment-level tools selected by the approved technology
proposal and the reviewed `014` environment:

- Node.js 24.18.0 Active LTS
- Corepack 0.35.0 and pnpm 11.15.0
- Codex CLI 0.145.0
- Kilo Code CLI 7.4.15
- GitHub CLI 2.96.0
- Python 3.14.6 and uv 0.11.31 for BMAD tooling
- BMAD Loop 0.9.0 from an immutable upstream commit
- Gitleaks 8.30.1, Git, OpenSSH, ripgrep, jq, tmux, and process utilities

The Node, Python, and uv images are pinned by digest. GitHub CLI and Gitleaks
release archives are pinned by architecture-specific checksums. Debian packages
come from the dated `20260713T000000Z` snapshot.

VS Code installs both the Codex (`openai.chatgpt`) and Kilo Code
(`kilocode.Kilo-Code`) extensions in the remote container.

TypeScript 7.0.2, Turborepo, TanStack Start, React, Vite, Expo, Convex,
Tailwind CSS, shadcn/ui, Uniwind, Drizzle, Biome, and test frameworks are not
installed globally. They belong in the future repository's exact-version
`package.json` and `pnpm-lock.yaml`, which keeps the project lockfile
authoritative for the compatibility set.

## Startup behavior

On creation, the container verifies every pinned environment tool and the
tracked Node/Python version files. If a project manifest already exists, setup
also requires:

- `packageManager: "pnpm@11.15.0"` in `package.json`
- a committed `pnpm-lock.yaml`
- a `pnpm-workspace.yaml`

It then installs only the frozen dependency graph with lifecycle scripts
disabled. No credentials, Docker socket, elevated Linux capabilities,
background services, browser binaries, Android SDK, Maestro, or deployment
provider CLI are added automatically.

The Codex, Kilo Code, VS Code user-data, and VS Code extension named volumes
persist local editor/tool state between rebuilds. Treat the Codex, Kilo, and
credential volumes as credential-bearing data: do not copy, commit, or share
them. GitHub authentication is intentionally absent until you run
`bash .devcontainer/setup-github-auth.sh`; its hidden prompt configures git and
GitHub CLI once on the project-only `fd-github-creds` volume.

The included seccomp profile retains Docker's default-deny posture and adds
only the namespace-related syscalls required for Codex's sandbox. The container
remains unprivileged and receives no additional Linux capabilities.
