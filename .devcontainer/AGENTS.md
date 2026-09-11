# Development Container

## Purpose

Own the reproducible project 015 development image, persistent tool state, lifecycle commands, and host-facing development ports.

## Ownership

- `Dockerfile` and `devcontainer.json` own exact image pins, mounts, and runtime publication.
- `backup-now` is the image-baked, credential-free launcher for the host-managed WSL backup broker endpoint.
- `tools/` owns T3's isolated exact manifest, lock, policy, and reviewed native-build allowlist.
- `t3-server.sh` is the sole T3 start, stop, status, identity, locking, readiness, and stale-process authority.
- `on-create.sh`, `post-create.sh`, and `post-start.sh` own rebuild initialization and verification.
- `verify-host-t3-boundary.ps1` fail-closes initialization unless the exact VPN-only firewall policy exists and TCP 3775 is free or belongs to the existing project 015 container.

## Local Contracts

- `/usr/local/bin/backup-now` must remain a root-owned image-baked wrapper that delegates to the executable `/workspace/.git/codex-backup/backup-now` endpoint. It must not contain, request, or expose Restic credentials.
- T3 is exactly `0.0.36`, installed only from the isolated frozen lock under `/opt/devcontainer-tools`, root-owned and non-writable.
- T3 and every pinned transitive version have passed the seven-day release hold. Never persist `minimumReleaseAgeExclude`. The isolated qs override is `6.16.0`; Hono is pinned to patched `4.13.5`. The current 225-tuple lock review is recorded in `docs/security-remediation/security-batch-2026-09-10.md`; historical qs evidence remains in `docs/security-remediation/qs-6.16.0-candidate.md`.
- Only `msgpackr-extract@3.0.4` and `node-pty@1.1.0` may execute reviewed native lifecycle paths.
- State persists only in `forgetfuldrinker-t3-state` at `/home/node/.t3`, mode 0700. Treat it as credential and database state; never print, copy, share, or automatically delete it.
- T3 listens on container TCP 3773; Docker publishes host TCP 3775. Do not add 3773 to `forwardPorts` or create a public router forward.
- The Docker container name is pinned to `015-dev-container` via a single `--name` pair in `runArgs` (project numbering standard, matching 010/014). Host automation identifies the container by the `devcontainer.workspace=015` label, never by name.
- Windows Firewall must allow 3775 only from OpenVPN `10.8.0.0/24`, block other IPv4 except loopback, and block IPv6.
- Host initialization must verify the firewall rules and reject a foreign TCP 3775 collision before Docker can publish the service.
- The manager sets telemetry false, serves `/workspace`, starts idempotently, and never signals a process unless executable, complete argv, owner, start time, process group, and session all match.
- A foreign listener is left untouched and startup fails closed.
- The Codex CLI is part of the pinned toolchain (exact `CODEX_VERSION` in Dockerfile/devcontainer.json/post-create, `015-codex-home` volume at `/home/node/.codex` via `CODEX_HOME`/`CODEX_SQLITE_HOME`). BMAD is restored for `--tools codex,opencode`, with exact module and manifest checks owned by `install-bmad.sh`; Kilo remains a separately installed CLI but is not a BMAD IDE target. The Codex volume is credential-bearing. Restored with owner approval 2026-09-01.
- Codex CLI `0.153.4` has an owner-approved, exact-tuple release-age exception recorded in `docs/security-remediation/codex-cli-0.153.4-review.json`; each exception expires at the tuple's normal seven-day eligibility timestamp. Preserve the root and T3 age policies and script restrictions.
- The `openai.chatgpt` VS Code extension remains intentionally absent; re-adding it requires owner approval.
- VS Code extension recommendations stay disabled. `kilocode.Kilo-Code`, `ms-playwright.playwright`, and `bradlc.vscode-tailwindcss` must remain absent from devcontainer-installed extensions and listed as unwanted workspace recommendations; only `biomejs.biome` is installed automatically.
- The user manually rebuilds; agents must not restart VS Code or rebuild the live container without explicit approval.
- Project 015 exclusively owns host AVD `Pixel_9_Pro_XL_015` at serial `emulator-5554`. Every project ADB or Maestro mutation must verify both values and target that serial explicitly; a missing or mismatched target fails before mutation.
- The shared Windows ADB server remains `tcp:host.docker.internal:5037`. Project automation must never start, stop, or restart it and must leave all foreign AVDs untouched.
- Metro remains on container/device TCP 8081. Docker publishes it only as Windows loopback TCP 8015, VS Code auto-forwarding is disabled, and the assigned AVD reverse is `tcp:8081 -> tcp:8015`.
- Projects 010 and 014 are outside this subtree and must remain untouched.

## Work Guidance

Update T3 version, Docker ARG/build arg, isolated manifest/lock, post-create expected version, review evidence, docs, and tests together. Preserve the state volume during rollback and forensic recovery. Establish the assigned AVD reverse with `scripts/dev/connect-project-android.sh`; do not use global ADB lifecycle commands.

Every `.devcontainer/` change requires an explicit rebuild-safety audit before closeout. Re-check shell/JSON syntax, resolve every referenced path from the lifecycle command's actual working directory, confirm required scripts retain executable permissions, verify lifecycle ordering and user/ownership assumptions, and inspect the localized diff for accidental mode or path changes. Do not infer rebuild safety from a narrow feature test.

## Verification

Run `bash -n .devcontainer/backup-now` and verify an isolated image exposes an executable `/usr/local/bin/backup-now` after changing the backup launcher.

Run `bash scripts/tests/test-t3-devcontainer.sh`, `bash scripts/tests/test-devcontainer-contract.sh`, `bash scripts/dev/test-integration.sh`, shell syntax checks, and an isolated Docker image build/probe before merge.

If the current environment cannot perform the image build/probe, report that check as outstanding and provide the exact host-side rebuild verification command or checklist; never describe the devcontainer change as rebuild-verified without that evidence.

## Child DOX Index

- No child AGENTS.md files exist; this document owns all `.devcontainer/` paths.
