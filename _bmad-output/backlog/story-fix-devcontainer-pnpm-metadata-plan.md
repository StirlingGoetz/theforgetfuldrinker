---
ticket: story-fix-devcontainer-pnpm-metadata
type: bugfix
status: done
title: Fix devcontainer pnpm metadata validation
created: '2026-07-28'
review_loop_iteration: 0
context:
- '{project-root}/.devcontainer/README.md'
v6_baseline_commit: NO_VCS
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Devcontainer creation reaches `.devcontainer/post-create.sh` but exits because the root `package.json` does not declare the pinned `packageManager`. The repository also lacks the `pnpm-workspace.yaml` that the same startup script requires next, so fixing only the first assertion would still leave the container unable to finish.

**Approach:** Add the pnpm metadata already required and documented by the devcontainer: declare the exact pnpm 11.15.0 package-manager pin in the root manifest and add a minimal workspace definition for the planned `apps/*` and `packages/*` monorepo layout. Keep the lockfile authoritative and leave the devcontainer's fail-fast validation intact.

## Boundaries & Constraints

**Always:** Preserve valid JSON/YAML; use the exact pnpm version pinned in `.devcontainer/devcontainer.json` and `.devcontainer/post-create.sh`; keep the existing dependency and lockfile unchanged; make the workspace definition valid even before app or package directories exist.

**Ask First:** Any change to a pinned tool version, dependency version, lockfile contents, lifecycle-script policy, or the devcontainer validation rules.

**Never:** Remove or weaken the startup checks; generate a new dependency graph; add application dependencies; run lifecycle scripts; broaden this fix into application scaffolding.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Existing root project | Root manifest and lockfile exist, with no app/package workspaces yet | The root remains installable and pnpm accepts the workspace definition | Frozen install fails instead of rewriting the lockfile |
| Future monorepo packages | Packages are later created below `apps/*` or `packages/*` | pnpm discovers them through the committed workspace patterns | Out-of-pattern directories are not silently treated as workspace packages |
| Devcontainer startup | `postCreateCommand` runs from `/workspace` | Package-manager and workspace assertions pass, followed by a frozen, script-disabled install | Existing fail-fast messages remain responsible for genuine pin or lockfile drift |

</frozen-after-approval>

## Code Map

- `package.json` -- root manifest whose missing `packageManager` property causes the reported assertion failure.
- `pnpm-workspace.yaml` -- required workspace and dependency-policy configuration; currently absent.
- `.devcontainer/post-create.sh` -- validates the exact package-manager pin, lockfile, and workspace file before installing.
- `.devcontainer/devcontainer.json` -- pins pnpm 11.15.0 for the image and invokes the post-create script.
- `.devcontainer/README.md` -- documents the same startup contract and planned monorepo structure.
- `pnpm-lock.yaml` -- authoritative dependency graph that must remain unchanged.

## Tasks & Acceptance

**Execution:**
- [x] `package.json` -- add `packageManager: "pnpm@11.15.0"` without changing the existing dependency -- satisfy Corepack and the explicit post-create assertion.
- [x] `pnpm-workspace.yaml` -- define `apps/*` and `packages/*` workspace globs -- satisfy the startup contract and support the documented planned monorepo.
- [x] `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml` -- validate syntax and run the same frozen, script-disabled install mode used by the devcontainer -- prove no lockfile mutation is needed.

**Acceptance Criteria:**
- Given the repository root is mounted at `/workspace`, when `.devcontainer/post-create.sh` reads `package.json`, then it obtains exactly `pnpm@11.15.0`.
- Given `pnpm-workspace.yaml` is committed and no `apps/*` or `packages/*` directories exist yet, when pnpm evaluates the workspace, then the root importer remains valid without configuration errors.
- Given the existing lockfile, when `pnpm install --frozen-lockfile --ignore-scripts` runs, then it succeeds without changing `pnpm-lock.yaml`.
- Given the corrected metadata, when the devcontainer post-create command runs, then it no longer exits at the package-manager or missing-workspace checks.

## Spec Change Log

## Verification

**Commands:**
- `node -e 'const p = require("./package.json"); process.stdout.write(p.packageManager ?? "")'` -- expected: prints exactly `pnpm@11.15.0`.
- `pnpm install --frozen-lockfile --ignore-scripts` -- expected: exits zero and does not modify `pnpm-lock.yaml`.
- `bash -n .devcontainer/post-create.sh` -- expected: exits zero, confirming the referenced validator remains syntactically valid.

## Suggested Review Order

- Pin the package manager where the failing validator reads it.
  [`package.json:2`](../../package.json#L2)

- Declare direct application and shared-package workspace boundaries.
  [`pnpm-workspace.yaml:1`](../../pnpm-workspace.yaml#L1)
