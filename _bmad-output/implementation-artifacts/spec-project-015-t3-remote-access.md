---
title: 'Project 015 T3 Code remote access'
type: 'chore'
created: '2026-08-31'
status: 'in-progress'
baseline_commit: '4aa2b5cee9a4c1c5229db64cbf369b2cf0232e8f'
review_loop_iteration: 0
context:
  - '{project-root}/docs/devcontainer.md'
  - '{project-root}/pnpm-workspace.yaml'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Project 015 cannot be managed from the already paired Pixel and iPad because its devcontainer has no T3 execution environment. The solution must persist across rebuilds without weakening the repository's supply-chain controls or disturbing projects 010 and 014.

**Approach:** Add an exact, isolated T3 Code 0.0.36 tool closure to the project 015 image, a rebuild-safe background server rooted at `/workspace`, owner-only persistent state, host TCP 3775 publication, and VPN-only Windows Firewall controls. Authorize the under-seven-day package through a provenance-bound solo-maintainer exception with pre-resolution and post-lock durable PR decisions.

## Boundaries & Constraints

**Always:** Keep `minimumReleaseAge: 10080`; pin every new tuple and integrity in a separate devcontainer-tool lock; verify T3 provenance and native lifecycle packages; install the image payload frozen and make it root-owned/non-writable; persist `/home/node/.t3` only in `forgetfuldrinker-t3-state`; bind container TCP 3773 and publish host TCP 3775; restrict host access to `10.8.0.0/24`; let the user rebuild manually; use Codex and OpenCode already present in 015.

**Ask First:** Any T3 version other than 0.0.36; any change to the seven-day baseline, root dependency graph, or application build allowlist; public-router exposure; touching projects 010 or 014; deleting any Docker volume; rebuilding the container or restarting VS Code automatically.

**Never:** Share T3 state or environment identity with 010; add T3 to VS Code `forwardPorts`; accept a floating package range or untracked global install; persist pairing credentials in git/logs; treat owner authorization as independent review; expose TCP 3775 to non-VPN IPv4 or any IPv6 source.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|---------------|----------------------------|----------------|
| Fresh rebuild | Empty T3 state volume | Exact server initializes one environment and becomes healthy on 3773 | Post-start reports a bounded diagnostic without blocking VS Code |
| Repeated start | Managed server already healthy | Manager verifies identity and exits successfully | Never starts a duplicate |
| Port collision | Unrelated listener owns 3773 | T3 stays stopped | Fail closed; never kill the foreign process |
| Stale metadata | PID/state refers to a dead or different process | Stale runtime metadata is replaced safely | Match executable, argv, session, and process group before signaling |
| Missing/tampered payload | Exact immutable entrypoint or version check fails | Server does not start | Clear non-secret diagnostic and nonzero manager status |
| Rebuild persistence | Existing named volume is remounted | Environment ID, sessions, and project state survive | Ownership normalized to `node:node`, state mode remains owner-only |

</frozen-after-approval>

## Code Map

- `.devcontainer/` -- image pins, isolated tool closure, port/state mounts, lifecycle and T3 process manager.
- `.package-age-exceptions.json` and `docs/agent-instructions/security.md` -- exact underage authorization record and guarded pnpm resolution procedure.
- `scripts/install-package-age-exception.sh` and `package.json` -- fail-closed exception command; no normal pnpm install bypass.
- `scripts/tests/` -- supply-chain, static devcontainer, process-identity, and rebuild-regression coverage.
- `docs/devcontainer.md` and `AGENTS.md` -- durable operating, security, rebuild, and remote-access contracts.

## Tasks & Acceptance

**Execution:**
- [ ] `.package-age-exceptions.json`, `docs/agent-instructions/security.md`, `scripts/install-package-age-exception.sh`, `package.json` -- add the provenance-verified solo-maintainer exception workflow, durable PR authorization gates, lock-digest review, expiry/rollback enforcement, and no baseline exclusion.
- [ ] `.devcontainer/tools/` and `.devcontainer/Dockerfile` -- create the exact T3 0.0.36 pnpm closure, narrow reviewed native-script execution, canonical version verifier, frozen image install, and immutable payload.
- [ ] `.devcontainer/devcontainer.json`, `.devcontainer/on-create.sh`, `.devcontainer/post-create.sh`, `.devcontainer/post-start.sh`, `.devcontainer/t3-server.sh` -- mount and protect state, publish 3775:3773, verify pins, and manage one detached server safely.
- [ ] `scripts/tests/test-package-age-exception.sh`, `scripts/tests/test-t3-devcontainer.sh`, `scripts/tests/test-devcontainer-contract.sh` -- prove exception misuse is rejected, pins cannot drift, server lifecycle is idempotent, foreign processes survive, and state/port boundaries are exact.
- [ ] `docs/devcontainer.md`, `.devcontainer/README.md`, `AGENTS.md` -- document the new environment, owner-only state, manual rebuild/pairing, rollback, and no-touch boundaries.
- [ ] Host Windows Firewall -- create collision-checked allow/block rules for TCP 3775: VPN subnet only, non-VPN IPv4 blocked except loopback, IPv6 blocked, Docker backend scoped where supported.
- [ ] Git/GitHub -- publish the security-scoped branch, record both owner decisions at durable PR URLs, complete BMAD review, land the approved change on `main`, and preserve a clean aligned repository.

**Acceptance Criteria:**
- Given a clean project 015 rebuild, when post-create and post-start complete, then T3 0.0.36 serves `/workspace` on container 3773 through host 3775 with persistent owner-only state and does not block VS Code startup.
- Given the active seven-day policy, when the isolated lock is resolved, then only the guarded exact-version command can authorize underage tuples, provenance and lifecycle evidence match the lock, and a second durable owner decision matches its SHA-256.
- Given a repeated start, stale metadata, or foreign listener, when the manager runs, then it is idempotent and signals only a fully verified T3 process group.
- Given a non-VPN IPv4 or any IPv6 client, when it connects to host TCP 3775, then Windows Firewall blocks it; a `10.8.0.0/24` VPN client can reach the health endpoint.
- Given the completed change, when repository and isolated-image checks run, then all applicable project wrappers are green and projects 010 and 014 remain unchanged.

## Spec Change Log

## Verification

**Commands:**
- `bash scripts/dev/test-integration.sh` -- expected: all gates and shell contract tests pass fail-fast.
- `bash scripts/dev/test-unit.sh` -- expected: all unit packages pass through the capped wrapper.
- `bash -n .devcontainer/*.sh scripts/install-package-age-exception.sh scripts/tests/test-*.sh` -- expected: shell syntax is valid.
- Isolated Docker image build and disposable-container probes -- expected: T3 version, immutable payload, state ownership, health, idempotence, and safe stop all pass without touching the live 015 container.
- Host firewall inspection and VPN health probe -- expected: exactly three enabled scoped rules and HTTP 200 from the VPN path after the user's manual rebuild.
