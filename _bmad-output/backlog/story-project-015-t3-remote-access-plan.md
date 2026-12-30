---
ticket: story-project-015-t3-remote-access
type: chore
status: done
baseline_revision: 4aa2b5cee9a4c1c5229db64cbf369b2cf0232e8f
title: Project 015 T3 Code remote access
created: '2026-08-31'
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

**Always:** Keep `minimumReleaseAge: 10080`; pin every new tuple and integrity in a separate devcontainer-tool lock; verify T3 provenance and native lifecycle packages; install the image payload frozen and make it root-owned/non-writable; persist `/home/node/.t3` only in `forgetfuldrinker-t3-state`; bind container TCP 3773 and publish host TCP 3775; restrict host access to the configured VPN subnet; let the user rebuild manually; use Codex and OpenCode already present in 015.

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
- [x] `.package-age-exceptions.json`, `docs/agent-instructions/security.md`, `scripts/install-package-age-exception.sh`, `package.json` -- add the provenance-verified solo-maintainer exception workflow, durable PR authorization gates, lock-digest review, expiry/rollback enforcement, and no baseline exclusion.
- [x] `.devcontainer/tools/` and `.devcontainer/Dockerfile` -- create the exact T3 0.0.36 pnpm closure, narrow reviewed native-script execution, canonical version verifier, frozen image install, and immutable payload.
- [x] `.devcontainer/devcontainer.json`, `.devcontainer/on-create.sh`, `.devcontainer/post-create.sh`, `.devcontainer/post-start.sh`, `.devcontainer/t3-server.sh` -- mount and protect state, publish 3775:3773, verify pins, and manage one detached server safely.
- [x] `scripts/tests/test-package-age-exception.sh`, `scripts/tests/test-t3-devcontainer.sh`, `scripts/tests/test-devcontainer-contract.sh` -- prove exception misuse is rejected, pins cannot drift, server lifecycle is idempotent, foreign processes survive, and state/port boundaries are exact.
- [x] `docs/devcontainer.md`, `.devcontainer/README.md`, `AGENTS.md` -- document the new environment, owner-only state, manual rebuild/pairing, rollback, and no-touch boundaries.
- [x] Host Windows Firewall -- create collision-checked allow/block rules for TCP 3775: VPN subnet only, non-VPN IPv4 blocked except loopback, IPv6 blocked, Docker backend scoped where supported.
- [x] Git/GitHub review candidate -- publish the security-scoped branch, record both owner decisions at durable PR URLs, and preserve a clean review-ready branch. BMAD review and landing follow workflow Steps 4 and 5.

**Acceptance Criteria:**
- Given an exact clean project 015 image build, when the T3 manager starts, then T3 0.0.36 serves `/workspace` on container 3773 with persistent owner-only state and the post-start lifecycle remains non-blocking.
- Given the active seven-day policy, when the isolated lock is resolved, then only the guarded exact-version command can authorize underage tuples, provenance and lifecycle evidence match the lock, and a second durable owner decision matches its SHA-256.
- Given a repeated start, stale metadata, or foreign listener, when the manager runs, then it is idempotent and signals only a fully verified T3 process group.
- Given the configured Windows host, when firewall policy is inspected, then TCP 3775 permits only the configured VPN subnet through Docker's backend, blocks complementary IPv4 ranges and all IPv6, and disables edge traversal; the live VPN health probe remains the post-rebuild operational check.
- Given the completed change, when repository and isolated-image checks run, then all change-scoped wrappers are green, the unrelated pre-existing cold-start baseline gate remains explicitly named, and projects 010 and 014 remain unchanged.

## Spec Change Log

- 2026-08-31: Clarified the pre-merge acceptance boundary: clean isolated-image and exact firewall-policy evidence gate review; the user-owned rebuild and live VPN probe remain post-merge operational acceptance.
- 2026-08-31: Dual BMAD adversarial review produced implementation-only patch findings (no intent gap, bad-spec loopback, or deferred work): executable spoofing, listener/health misassociation, process-group reuse and zombie handling, build-time attestation bypass, native-version drift, exception-record ordering, missing review conclusion/evidence, host firewall/port drift, and static-only lifecycle tests. The patch binds executable and listener identity, revalidates safe stop, gates all scripts behind the approved lock/closure/native integrities, selects records structurally, adds a host preflight, and adds behavioral/negative tests.
- 2026-08-31: A fresh context-blind adversarial/edge review found only patch-class implementation gaps: authoritative exception consumption during image build, authorization chronology/expiry, distinct review references, singleton and telemetry identity, nonempty environment identity, atomic lock replacement, explicit tool prerequisites, and host-firewall recovery. All were fixed; two reported missing-file findings were review-bundle artifacts, and both files are tracked in the final candidate.
- 2026-08-31: Post-merge rebuild exposed a Dev Containers path-resolution regression: `dockerfile` had been written as context-relative, so VS Code duplicated `.devcontainer`. The hotfix restores config-directory-relative `Dockerfile` and adds explicit resolved-context and resolved-Dockerfile assertions.

## Verification

**Commands:**
- `bash scripts/dev/test-integration.sh` -- expected: all gates and shell contract tests pass fail-fast.
- `bash scripts/dev/test-unit.sh` -- expected: all unit packages pass through the capped wrapper.
- `bash -n .devcontainer/*.sh scripts/install-package-age-exception.sh scripts/tests/test-*.sh` -- expected: shell syntax is valid.
- Isolated Docker image build and disposable-container probes -- expected: T3 version, immutable payload, state ownership, health, idempotence, and safe stop all pass without touching the live 015 container.
- Host firewall inspection and VPN health probe -- expected: exactly three enabled scoped rules and HTTP 200 from the VPN path after the user's manual rebuild.

**Recorded evidence:**
- Focused T3 contract, devcontainer contract, shell/JSON syntax, and unit wrappers passed; isolated lock SHA-256 is `9dda23723419f86830120fae55c01a4ec566e12493feb6a9bc38d8b8a93da3fe`.
- Full integration wrapper stopped only at the pre-existing named cold-start baseline state (`UNPROVEN`); no T3 regression was reported before that fail-fast gate.
- Post-review clean image manifest `sha256:1c50cbcfc4e3aad37a421284a387c866ffabe5297fc0fb4c0458bbe61b7bc60c` passed the attested pre-script gate, frozen install, exact native rebuilds, immutable payload, real-T3 health/idempotence/repeated-stop, and foreign-listener survival checks. The disposable container, image, and pairing-state volume were destroyed afterward.
- The behavioral manager wrapper passed concurrent starts, executable spoofing, stale metadata, health/listener misassociation, foreign-listener survival, and safe-stop cases; the focused verifier rejected extra direct dependencies and persistent age exclusions.
- Windows Firewall inspection confirmed the three TCP 3775 rules allowing the configured VPN subnet, complementary IPv4 and all-IPv6 blocks, Docker backend scoping, every profile enabled, and edge traversal disabled.
- The plain-text Windows host preflight passed against the installed firewall boundary and confirmed TCP 3775 was free before the first rebuild.
- Final disposable image manifest `sha256:f1dbbf6ea75739936bce56ad9ce31a99d41527d895e9621941006af9a2139de1` consumed the authoritative root exception, passed the 225-tuple and native-expiry gate, installed T3 0.0.36, and produced an immutable root-owned payload. The final manager, focused devcontainer, broader devcontainer-contract, and six-task unit suites passed.

## Suggested Review Order

**Supply-chain authorization**

- Start with the build’s authoritative exception gate before any package code executes.
  [`Dockerfile:219`](../../.devcontainer/Dockerfile#L219)

- Validate exact provenance, chronology, expiry, closure, integrity, and native authorizations.
  [`verify-devcontainer-tool-pin.js:58`](../../.devcontainer/verify-devcontainer-tool-pin.js#L58)

- Resolve exceptions privately and replace the reviewed lock atomically.
  [`install-package-age-exception.sh:18`](../../scripts/install-package-age-exception.sh#L18)

**Runtime isolation**

- Bind adoption to telemetry-disabled environment, executable, argv, owner, and process group.
  [`t3-server.sh:110`](../../.devcontainer/t3-server.sh#L110)

- Require stable nonempty environment identity and exact listener ownership.
  [`t3-server.sh:209`](../../.devcontainer/t3-server.sh#L209)

- Refuse duplicate exact processes even when the recorded server is healthy.
  [`t3-server.sh:262`](../../.devcontainer/t3-server.sh#L262)

**Host network boundary**

- Publish only the dedicated 3775-to-3773 mapping and run preflight first.
  [`devcontainer.json:57`](../../.devcontainer/devcontainer.json#L57)

- Install three collision-safe VPN allow and non-VPN block rules.
  [`install-host-t3-firewall.ps1:1`](../../.devcontainer/install-host-t3-firewall.ps1#L1)

- Fail closed when firewall rules or the existing port owner drift.
  [`verify-host-t3-boundary.ps1:1`](../../.devcontainer/verify-host-t3-boundary.ps1#L1)

**Regression evidence**

- Exercise malformed identity, duplicates, telemetry mismatch, spoofing, and listener collisions.
  [`test-t3-manager.sh:78`](../../scripts/tests/test-t3-manager.sh#L78)

- Cross-check authoritative policy, Docker context, lifecycle order, ports, and persistence.
  [`test-t3-devcontainer.sh:65`](../../scripts/tests/test-t3-devcontainer.sh#L65)

- Document manual rebuild, pairing, persistence, rollback, and VPN-only operation.
  [`devcontainer.md:155`](../../docs/devcontainer.md#L155)
