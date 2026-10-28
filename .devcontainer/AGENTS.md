# Development Container

## Purpose

Own the reproducible project 015 development image, persistent tool state, lifecycle commands, and host-facing development ports.

## Ownership

- `Dockerfile` and `devcontainer.json` own exact image pins, mounts, and runtime publication.
- `backup-now` is the image-baked, credential-free launcher for the host-managed WSL backup broker endpoint.
- `tools/` owns T3's isolated exact manifest, lock, policy, and reviewed standalone platform artifacts.
- `t3-server.sh` is the sole T3 start, stop, status, identity, locking, readiness, and stale-process authority.
- `on-create.sh`, `post-create.sh`, and `post-start.sh` own rebuild initialization and verification.
- Docker runs `post-start.sh --foreground`, which serializes initialization through `post-create.sh` and then executes `t3-server.sh serve`. Retain `overrideCommand: false`, init handling and `unless-stopped`; complete initialization and service output must reach Docker logs. The ordinary post-start hook remains idempotent.
- `post-start.sh` runs the read-only `scripts/implementation-loop-preflight.mjs --executor post-rebuild --json` from `/workspace` before T3 startup. A failed loop check reports the gap without suppressing T3 startup; it never repairs ownership, changes Git trust, installs tools, reads credentials, or starts model work. Static readiness is not native hierarchy qualification.
- `verify-host-t3-boundary.ps1` fail-closes initialization unless the exact VPN-only firewall policy exists and TCP 3775 is free or belongs to the existing project 015 container.
- `scripts/dev/devcontainer-qualification.sh` owns sensitive-path classification, disposable real-CLI builds/probes, and exact commit/tree evidence; `scripts/gates/check-devcontainer-qualification.sh` is its landing/test validator.

## Local Contracts

- `/usr/local/bin/backup-now` must remain a root-owned image-baked wrapper that delegates to the executable `/workspace/.git/codex-backup/backup-now` endpoint. It must not contain, request, or expose Restic credentials.
- T3 is exactly `0.1.0`, installed only from the isolated frozen lock under `/opt/devcontainer-tools`, root-owned and non-writable.
- T3 0.1.0 and its five exact platform packages use an owner-approved exception expiring at each artifact's normal eligibility, no later than 2026-10-23T00:13:04.906Z. Never persist `minimumReleaseAgeExclude`. The reviewed closure has six scriptless tuples; the selected Linux package contains the self-contained runtime and bundled native payload.
- T3 0.1.0 imports a separate V2 database while retaining the prior unsynchronized copy; use matching V2 clients. OpenCode 2 converts its shared database on first real use: preserve approved recovery coverage, never run 1.x and 2.x side by side, and never point 1.x at converted state.
- Install T3 with lifecycle scripts disabled. The standalone platform packages require no package-manager rebuild or trusted lifecycle allowlist.
- State persists only in `forgetfuldrinker-t3-state` at `/home/node/.t3`, mode 0700. Treat it as credential and database state; never print, copy, share, or automatically delete it.
- T3 listens on container TCP 3773; Docker publishes host TCP 3775. Do not add 3773 to `forwardPorts` or create a public router forward.
- The Docker container name is pinned to `015-dev-container` via a single `--name` pair in `runArgs` (project numbering standard, matching 010/014). Host automation identifies the container by the `devcontainer.workspace=015` label, never by name.
- Windows Firewall must allow 3775 only from OpenVPN `10.8.0.0/24`, block other IPv4 except loopback, and block IPv6.
- Host initialization must verify the firewall rules and reject a foreign TCP 3775 collision before Docker can publish the service.
- The manager sets telemetry false, serves `/workspace`, starts idempotently, and never signals a process unless executable, complete argv, owner, start time, process group, and session all match.
- A foreign listener is left untouched and startup fails closed.
- The Codex CLI is part of the pinned toolchain (exact `CODEX_VERSION` in Dockerfile/devcontainer.json/post-create, `015-codex-home` volume at `/home/node/.codex` via `CODEX_HOME`/`CODEX_SQLITE_HOME`). BMAD is restored for `--tools codex,opencode`, with exact module and manifest checks owned by `install-bmad.sh`; BMAD 6.12.4 uses stable-v6 TEA 1.27.2, Builder 2.2.2, CIS 0.3.2 and infrastructure release 0.6.8. Generate the infrastructure shared YAML/help view from durable TOML and keep upstream setup/legacy migration helpers dormant; Kilo CLI is absent. The Codex volume is credential-bearing. Restored with owner approval 2026-09-01.
- Codex CLI `0.163.0` has an owner-approved, exact-tuple release-age exception recorded in `.devcontainer/tools/maintenance-20261015-review.json`; each exception expires at the tuple's normal seven-day eligibility timestamp. Preserve the root and T3 age policies and script restrictions.
- OpenCode CLI `2.1.1` is extracted scriptlessly from the registry-signed exact Linux platform tarball, pinned by SHA-512; `--version` returns `opencode v2.1.1`. Both platform tuples satisfy the normal seven-day policy. Their signature, archive and age checks, and upstream absence of provenance attestations, are recorded in `tools/opencode-2.1.1-review.json`. Runtime upgrades invalidate prior loop route qualification; requalify before product execution. OpenCode 2.1 compaction state is unreadable by pre-2.1 runtimes: retain verified recovery coverage and never start an older image against converted state.
- The `openai.chatgpt` VS Code extension remains intentionally absent; re-adding it requires owner approval.
- VS Code extension recommendations stay disabled. `kilocode.Kilo-Code`, `ms-playwright.playwright`, and `bradlc.vscode-tailwindcss` must remain absent from devcontainer-installed extensions and listed as unwanted workspace recommendations; only `biomejs.biome` is installed automatically.
- Live rebuilds require owner approval. Approved headless operations use the host Dev Containers CLI; preserve every named state volume and verify plain Docker restart and saved T3 identity. Do not restart VS Code.
- The tracked loop hierarchy is layered. Root `opencode.json` remains byte-frozen legacy/base compatibility (legacy top-level `subagent_depth` and camel-case `reasoningEffort`). The canonical effective layer is tracked `.opencode/opencode.json` (OpenCode 2.x native shape: top-level `agents` with native `system` instructions and per-role concrete `model#variant` bindings, ordered `permissions` arrays of `{action,resource,effect}` using the real native action tokens, `providers.synthetic.models[*].variants[].body.reasoning_effort`, `experimental.subagent_depth: 2`), pins the three-level hierarchy at effective depth 2 (epic depth 0, story depth 1, task depth 2), leaves the default agent unset, and defines no temporary/ad-hoc/deprecated canary, test or shortcut role — its only canary is the permanent, tool-less `implementation-task` contract canary, which is allowed and required. Epic agents delegate only to the story orchestrator; the story orchestrator only to the named task profiles; task leaves cannot delegate. Product leaves keep their real tool surface (read/edit/write/patch/shell/skill) and re-append the sensitive `.env` asks plus the exact shared BMAD skill-subtree `/workspace/.agents/skills/*` external_directory allow after wildcard grants; the tool-less canary fails closed. The tracked `.codex/config.toml` owns the equivalent native Codex 0.163 controls — ONLY `agents.max_depth = 2` and `agents.max_concurrent_threads_per_session = 3` — so the canonical loop runs three native levels without ad-hoc depth/capacity flags; it must never set a global/default model or reasoning effort (normal user/global defaults keep applying, no model migration). OpenCode 2.x ignores legacy agent-level `prompt`/snake-case `reasoning_effort`, dropped top-level depth and `agent.request` fields — the preflight maps legacy ignored effort explicitly to native variants and refuses unsupported controls; a fresh OpenCode location may report `debug agents=[]` until `opencode debug config` materializes configuration, so source listings or empty snapshots are never treated as proof and preflight does not introspect native agents (it validates the tracked layers statically and never claims effective runtime values). The tracked loop entry remains `_bmad-output/planning-artifacts/implementation-loop.md`. Any source, skill, route, tool, or runtime identity change requires matching loop self-test and native route evidence before product execution. Readiness probes metadata only in common Git `implementation-loop-015` and legacy `.worktrees/loop-control` storage; persisted runtime and credentials remain outside disposable worktrees.
- A devcontainer-sensitive base-to-candidate diff must pass the cache-free, disposable qualification flow and retain a matching receipt in the common Git directory before local integration or merge. Receipts never live in the worktree and become invalid when the base, candidate commit, or candidate tree changes.
- Project 015 exclusively owns host AVD `Pixel_9_Pro_XL_015`; its emulator placement is resolved DYNAMICALLY per call on the contract socket (`scripts/dev/check-local-project-adb.py --resolve`; serials move with AVD start order — founder-ruled 2026-09-21, superseding the former fixed `emulator-5554` pin). `PROJECT_ANDROID_SERIAL` pins a deliberate override only. Every project ADB or Maestro mutation must re-prove the AVD name and target the resolved serial explicitly; a missing, ambiguous, or mismatched target fails before mutation.
- The shared Windows ADB server remains `tcp:host.docker.internal:5037`. Project automation must never start, stop, or restart it and must leave all foreign AVDs untouched.
- Metro remains on container/device TCP 8081. Docker publishes it only as Windows loopback TCP 8015, VS Code auto-forwarding is disabled, and the assigned AVD reverse is `tcp:8081 -> tcp:8015`.
- Projects 010 and 014 are outside this subtree and must remain untouched.

## Work Guidance

Update T3 version, Docker ARG/build arg, isolated manifest/lock, post-create expected version, review evidence, docs, and tests together. Preserve the state volume during rollback and forensic recovery. Establish the assigned AVD reverse with `scripts/dev/connect-project-android.sh`; do not use global ADB lifecycle commands.

Every `.devcontainer/` change requires an explicit rebuild-safety audit before closeout. Re-check shell/JSON syntax, resolve every referenced path from the lifecycle command's actual working directory, confirm required scripts retain executable permissions, verify lifecycle ordering and user/ownership assumptions, and inspect the localized diff for accidental mode or path changes. Do not infer rebuild safety from a narrow feature test.

## Verification

For any sensitive diff, run `scripts/dev/devcontainer-qualification.sh qualify <base-commit> <candidate-commit>` from a host with Docker and the Dev Containers CLI. The command uses a detached disposable worktree, real configuration resolution, a cache-free image build, and a networkless non-root login-shell probe; it never runs `devcontainer up` or addresses the live container. Then run the normal integration wrapper, whose qualification gate verifies the exact receipt.

Run `bash -n .devcontainer/backup-now` and verify an isolated image exposes an executable `/usr/local/bin/backup-now` after changing the backup launcher.

Run `bash scripts/tests/test-t3-devcontainer.sh`, `bash scripts/tests/test-devcontainer-contract.sh`, `bash scripts/dev/test-integration.sh`, shell syntax checks, and an isolated Docker image build/probe before merge.

If the current environment cannot perform the image build/probe, report that check as outstanding and provide the exact host-side rebuild verification command or checklist; never describe the devcontainer change as rebuild-verified without that evidence.

## Child DOX Index

- No child AGENTS.md files exist; this document owns all `.devcontainer/` paths.
