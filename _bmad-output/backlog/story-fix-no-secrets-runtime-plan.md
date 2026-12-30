---
ticket: story-fix-no-secrets-runtime
type: bugfix
status: done
baseline_revision: 15a5f10568a0235913bf72c5fc31cb433e8d8edf
title: Bound no-secret sweep runtime without shrinking publishable coverage
created: '2026-09-02'
review_loop_iteration: 0
context:
- '{project-root}/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The no-secret gate scans internal tool snapshot refs and copies the worktree corpus one file per process. Snapshot fanout and per-file process startup can exhaust the unchanged 10-second hardness budget even though neither expands the repository's publishable surface.

**Approach:** Give gitleaks an explicit publishable revision set and batch regular-file corpus copies while preserving fail-closed completeness, symlink semantics, and all existing secret/PII detectors.

## Boundaries & Constraints

**Always:** Scan worktree tracked plus untracked/non-ignored entries; scan history reachable from HEAD, local branches, tags, and remote-tracking refs; materialize symlinks as link text; reject missing entries and gitlinks; retain exact corpus counts, redacted findings, detector configuration, and the 10-second gate budget.

**Ask First:** Any change to sanctioned secret channels, detector allowlists, PII policy, or the publishable-ref categories.

**Never:** Scan or publish internal `refs/codex/**` or `refs/t3/**` snapshots; mutate refs; disable history; omit a publishable ref class; expose secret values; raise the runtime budget; alter unrelated working-tree or remote state.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|---------------|----------------------------|----------------|
| Worktree corpus | Regular files, symlinks, unusual valid path bytes | Regular files copy in bounded NUL-safe batches; symlinks become text files; materialized count equals Git entry count | Exit 2 on copy failure, missing entry, gitlink, or count mismatch |
| Current history | Deleted secret reachable from HEAD | Redacted named finding | Exit 1 |
| Secondary branch | Deleted secret reachable only from a local branch | Redacted named finding | Exit 1 |
| Tag | Deleted secret reachable only from a tag | Redacted named finding | Exit 1 |
| Remote history | Secret reachable only from a remote-tracking ref | Included in gitleaks revision scope | Exit 1 on finding |
| Internal snapshots | Large `refs/codex/**` / `refs/t3/**` fanout not reachable from publishable refs | No change to scan result or publishable history scope | Snapshot-only secret is outside the gate boundary |

</frozen-after-approval>

## Code Map

- `scripts/gates/check-no-secrets.sh` -- constructs the exact worktree corpus and runs directory/history/config/environment detectors.
- `scripts/tests/test-no-secret-sweep.sh` -- regression arms for clean, planted, history, scope, and symlink behavior.
- `AGENTS.md` -- repository-wide durable secret/PII and publishable-history contract.

## Tasks & Acceptance

**Execution:**
- [x] `scripts/gates/check-no-secrets.sh` -- batch regular files from a NUL manifest, verify exact materialization counts, and pass gitleaks explicit HEAD/branch/tag/remote log options.
- [x] `scripts/tests/test-no-secret-sweep.sh` -- retain current-history/worktree arms and add secondary-branch, tag, and internal-snapshot-fanout regressions.
- [x] `AGENTS.md` -- record the exact publishable-ref boundary and excluded internal snapshot namespaces.

**Acceptance Criteria:**
- Given any deleted secret reachable from HEAD, a local branch, a tag, or a remote-tracking ref, when the sweep runs, then it exits 1 and reports only the redacted rule and path.
- Given secret-bearing commits reachable only through internal snapshot refs, when the sweep runs with large snapshot fanout, then those refs neither enter gitleaks history scope nor change the clean verdict.
- Given the publishable worktree corpus, when files are materialized, then regular files use bounded NUL-safe batch operations, symlinks scan as link text, and any missing/gitlink/copy/count discrepancy exits 2.
- Given the real repository, when the integration wrapper runs, then all authoritative sections pass and each gate remains within 10 seconds.

## Spec Change Log

## Design Notes

The history boundary is expressed through gitleaks' supported `--log-opts` flag with explicit revision selectors. It includes the detached HEAD commit in addition to every ref under `refs/heads/`, `refs/tags/`, and `refs/remotes/`; no catch-all selector may reintroduce internal tool refs.

## Verification

**Commands:**
- `scripts/dev/test-integration.sh` -- expected: all authoritative integration sections pass, including no-secret history and gate-hardness arms.
- `git diff --check` -- expected: no whitespace errors.

## Suggested Review Order

**Publishable history boundary**

- Explicit selectors retain full-history detection while excluding tool snapshot refs.
  [`check-no-secrets.sh:198`](../../scripts/gates/check-no-secrets.sh#L198)

- Repository contract makes the security boundary durable and reviewable.
  [`AGENTS.md:96`](../../AGENTS.md#L96)

**Bounded, fail-closed corpus**

- Materialized Git manifests propagate listing failures before any scan can pass.
  [`check-no-secrets.sh:109`](../../scripts/gates/check-no-secrets.sh#L109)

- NUL-safe batches cap copy startup while exact counts prevent corpus shrinkage.
  [`check-no-secrets.sh:149`](../../scripts/gates/check-no-secrets.sh#L149)

**Regression evidence**

- Missing files and gitlinks must return an operational error with exact counts.
  [`test-no-secret-sweep.sh:99`](../../scripts/tests/test-no-secret-sweep.sh#L99)

- Branch, tag, remote, and detached-HEAD histories require redacted findings.
  [`test-no-secret-sweep.sh:130`](../../scripts/tests/test-no-secret-sweep.sh#L130)

- Snapshot fanout stays outside the boundary across multiple copy batches.
  [`test-no-secret-sweep.sh:176`](../../scripts/tests/test-no-secret-sweep.sh#L176)
