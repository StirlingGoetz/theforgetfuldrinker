# Security Instructions

## Publication hygiene

Use fictional examples such as `journal.example.invalid` and `192.0.2.10` in new documentation. Write paths relative to the repository. When a command needs a real local setting, read it from a variable the operator supplies.

Before committing, review the staged diff and the commit title and body. Before opening or updating a PR, review its description, including any pasted logs or screenshots. Keep real workstation names, personal paths, device identifiers, network addresses and backup locations in private records. In shared evidence, describe the role of the device or backup.

### If the owner approves a history rewrite

Coordinate a brief merge pause with contributors for the cutover. Before rewriting, verify each signed Android bundle against its private record of the version code, bundle SHA-256, build ID, original full Git commit and source tree. Confirm the original commits can be recovered from existing backups. Afterward, append the corresponding replacement commit to each record, retain the original build identity, and recheck the bundle digests and commit mapping before resuming merges.

## Seven-day dependency baseline

`pnpm-workspace.yaml` keeps `minimumReleaseAge: 10080`. Never lower it, add a persistent exclusion, or bypass the frozen root lock. New direct versions remain exact. Native T3 installation remains separate from the application dependency graph.

## Exact T3 toolchain

T3 `0.1.2` is the complete reviewed GitHub native bundle under `/opt/t3/0.1.2`, root-owned and read-only, including adjacent `client/`, `resource-monitor/` and `node_modules/` resources. Validate archive size/hash, safe extraction, exact file count/expanded size and native executable hash against the [immutable native packaging review](../../.devcontainer/tools/t3-native-packaging-review-v2.json). All reviewed native assets and bundled tuple ages satisfy its frozen seven-day cutoff; no age exception applies. The obsolete npm launcher/isolated closure is absent. Never install packages or execute package-manager lifecycle scripts inside the native bundle.

The review distinguishes native source-tag and npm workflow identities. Verified npm SLSA provenance covers the npm launcher tarball only. GitHub asset digests and SHA256SUMS verify downloaded native bytes; native source-build attestations are unavailable, and no independently reproduced native build is claimed.

## Recovery and reviewed cutover

Follow the current [container contracts](../../.devcontainer/AGENTS.md) and [rebuild procedure](../devcontainer.md). Project 017 coordinates reviewed headless cutover through the host Dev Containers CLI. Preserve every named volume, state identity and published-port boundary. Verify relevant existing recovery coverage before a repair; do not create redundant large copies. A prior image is usable only after state compatibility is established; never automatically downgrade converted T3/OpenCode state or remove mounts/ports as rollback. Explicit owner recovery is required for an unresolved process fence or state incompatibility.

## Non-negotiable checks

- Treat pairing links, sessions, and `.t3` state as credentials; never print, copy, share, commit or automatically delete them.
- Keep the complete server payload root-owned and non-writable after image build.
- Force `T3CODE_CLOUDFLARED_PATH=/dev/null` and `T3CODE_TELEMETRY_ENABLED=false`; no cloudflared install or writable downloader is allowed.
- Signal only after executable, full argv, owner, start time, session and process group match the pinned command, and durable stop-fence custody succeeds. Follow the canonical manager contract for interrupted stops.
- Never kill a foreign TCP 3773 listener; startup fails closed.
- Preserve host TCP 3775 to container TCP 3773; allow host access only from OpenVPN `10.8.0.0/24`, blocking other non-loopback IPv4 and all IPv6.
- Do not touch projects 010 or 014, restart VS Code, rebuild automatically, expose a router port, or delete named volumes.

## Evidence sources

- [Exact native review and provenance limits](../../.devcontainer/tools/t3-native-packaging-review-v2.json)
- [Canonical lifecycle, state, identity and qualification contracts](../../.devcontainer/AGENTS.md)
- [Current version pins and reviewed rebuild procedure](../devcontainer.md)
