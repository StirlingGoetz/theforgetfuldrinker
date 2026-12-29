---
ticket: story-sync-bmad-toolchain-persistence
type: chore
status: done
baseline_revision: 2fbbd2870a041884e2a92f688da2fb0d1b214b1b
title: Synchronize BMAD toolchain persistence
created: '2026-09-01'
review_loop_iteration: 0
context:
- '{project-root}/AGENTS.md'
- '{project-root}/.devcontainer/AGENTS.md'
- '{project-root}/_bmad-output/project-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The BMAD installer updated the repository to core/BMM 6.10.0, TEA 1.23.4, BMB 2.2.2, CIS 0.3.2, and the pinned infrastructure module, with Codex and OpenCode integrations. The rebuild automation and documentation still describe or reinstall the previous module/tool selection, so a repair after a devcontainer rebuild can regress the working setup.

**Approach:** Align the verify-first BMAD installer, its contract test, durable team configuration, generated-artifact ignores, and operating documentation with the installed manifest while preserving all current installer changes and the existing audited infrastructure pin.

## Boundaries & Constraints

**Always:** Preserve the current `_bmad/` installer output; keep BMAD Method at the repository-locked 6.10.0; pin TEA v1.23.4, BMB v2.2.2, CIS v0.3.2, and infra commit `b867f450cb66ec758a9926211577610cc35e85b6`; configure both Codex and OpenCode; keep verify-first, backup-before-reinstall, and infra digest verification; make project-level installer answers durable in tracked configuration; use only existing truncated test wrappers for suite execution.

**Ask First:** Any BMAD Method package upgrade, infra commit change, deletion or restoration of installer-managed content, or change to credential-bearing volumes.

**Never:** Reintroduce WDS or the BMAD Loop as installed BMAD modules; remove the separately pinned `bmad-loop` CLI from the devcontainer image; commit generated `.agents/` skills, OpenCode command wrappers, installer `.bak` files, credentials, or local tool state; rebuild or restart the live devcontainer.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|---------------|---------------------------|----------------|
| Existing valid install | Required skills, exact manifest pins, IDE records, and infra digest are present | `install-bmad.sh ensure` exits successfully without modifying the workspace | Report verification success |
| Missing generated assets | Fresh clone or cleaned BMAD materialization | Installer restores the exact six-module set for Codex and OpenCode, then verifies it | Back up `_bmad/` before reinstall; fail closed if final verification fails |
| Pin or content drift | Wrong version/SHA, absent BMB skill, missing IDE record, or tampered infra files | Verification fails and names the mismatched contract | Repair only the minimum safe surface; preserve the audited infra workflow |

</frozen-after-approval>

## Code Map

- `.devcontainer/install-bmad.sh` -- rebuild-time module selection, exact pins, generated skill/IDE verification, backup, and infra vendoring.
- `scripts/tests/test-bmad-toolchain.sh` -- static and scratch-workspace acceptance coverage for the persistence contract.
- `_bmad/custom/config.toml` -- tracked team overrides that survive installer regeneration.
- `.gitignore` -- excludes reproducible IDE wrappers and installer backup artifacts.
- `.devcontainer/README.md`, `docs/devcontainer.md` -- operator-facing startup, pin, and rebuild contracts.
- `AGENTS.md`, `.devcontainer/AGENTS.md`, `_bmad-output/project-context.md` -- DOX and agent-facing toolchain records.

## Tasks & Acceptance

**Execution:**
- [x] `.devcontainer/install-bmad.sh` -- require and reinstall the exact updated module/tool set, including BMB and OpenCode, without weakening current safety controls.
- [x] `scripts/tests/test-bmad-toolchain.sh` -- assert module versions/SHAs, IDE integrations, BMB materialization, no-op behavior, and drift rejection.
- [x] `_bmad/custom/config.toml`, `.gitignore` -- persist team-level module answers and exclude reproducible installer output.
- [x] `.devcontainer/README.md`, `docs/devcontainer.md`, `AGENTS.md`, `.devcontainer/AGENTS.md`, `_bmad-output/project-context.md` -- synchronize durable documentation and DOX contracts.

**Acceptance Criteria:**
- Given the updated BMAD repository state, when verification runs, then all six modules, exact external pins, Codex/OpenCode records, and infra content fidelity pass.
- Given a valid materialization, when ensure runs, then it performs a write-free no-op.
- Given a fresh or incomplete materialization, when post-create repairs it, then the pinned updated set and both IDE integrations are restored from tracked inputs.
- Given a devcontainer rebuild, when project files are remounted, then team configuration remains reproducible without relying on untracked generated files.
- Given the completed change, when the documented wrapper checks run, then the BMAD and devcontainer contracts pass.

## Spec Change Log

## Design Notes

The manifest is the installed-state record; the rebuild script is the recovery contract. Verification must compare both content presence and exact identity so a stale but syntactically valid skill set cannot produce a false green. Installer-generated IDE wrappers remain disposable because post-create owns their regeneration.

## Verification

**Commands:**
- `bash scripts/tests/test-bmad-toolchain.sh` -- expected: exact updated persistence contract passes.
- `bash scripts/tests/test-devcontainer-contract.sh` -- expected: lifecycle paths, pins, mounts, and post-create contract pass.
- `bash scripts/tests/test-t3-devcontainer.sh` -- expected: devcontainer state, port, and process-safety contracts pass.
- `bash scripts/dev/test-integration.sh` -- expected: capped integration suite passes without regressions.
- `bash -n .devcontainer/install-bmad.sh` -- expected: shell syntax is valid.
- `git diff --check` -- expected: no whitespace errors.

**Observed:** Targeted BMAD, devcontainer, T3, and PII-gate contracts pass; all `.devcontainer/*.sh`, `devcontainer.json`, and `_bmad/custom/config.toml` parse; edited executable modes remain `0755`; lifecycle path/order checks pass. The real frozen installer successfully completed a full six-module repair in an isolated scratch workspace, restored all 72 skills and OpenCode commands, preserved the custom infra integration, and re-applied durable team configuration. The capped integration gate stops at the pre-existing missing cold-start measurement baseline. An isolated Docker image build/probe is outstanding because the container has no Docker socket; the host rebuild checklist remains in `docs/devcontainer.md` §4.

## Suggested Review Order

**Recovery control flow**

- Start with the branch choosing config-only, infra-only, or full guarded repair.
  [`install-bmad.sh:561`](../../.devcontainer/install-bmad.sh#L561)

- Full repair supplies checksum-verified infra alongside exact official module pins.
  [`install-bmad.sh:439`](../../.devcontainer/install-bmad.sh#L439)

- Durable team answers are re-applied and verified after installer regeneration.
  [`install-bmad.sh:324`](../../.devcontainer/install-bmad.sh#L324)

**Identity and integrity**

- Manifest parsing binds exact modules, versions, commits, provenance, and IDE targets.
  [`install-bmad.sh:77`](../../.devcontainer/install-bmad.sh#L77)

- Complete generated surfaces are hash-checked against all 72 manifest entries.
  [`install-bmad.sh:174`](../../.devcontainer/install-bmad.sh#L174)

- The infra tree uses a script-anchored digest, preventing adjacent-digest rewriting.
  [`devcontainer.md:29`](../../docs/devcontainer.md#L29)

**Durable project rules**

- Every devcontainer edit now requires the explicit rebuild-safety audit requested.
  [`AGENTS.md:35`](../../.devcontainer/AGENTS.md#L35)

- Tracked custom configuration is the authoritative installer-regeneration input.
  [`config.toml:4`](../../_bmad/custom/config.toml#L4)

- Root DOX distinguishes durable BMAD configuration from generated materializations.
  [`AGENTS.md:91`](../../AGENTS.md#L91)

**Verification and cleanup**

- Scratch coverage exercises complete materialization, malformed files, drift, and routing.
  [`test-bmad-toolchain.sh:189`](../../scripts/tests/test-bmad-toolchain.sh#L189)

- Retired WDS content no longer retains an obsolete PII-scanning exemption.
  [`repo-setup.md:66`](../../docs/repo-setup.md#L66)
