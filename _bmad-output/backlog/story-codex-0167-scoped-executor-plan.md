---
ticket: story-codex-0167-scoped-executor
type: chore
status: in-review
baseline_revision: cea554af0c28a44c184323a8b21dd1c282cec8f8
title: Project-scoped native Codex loop
created: '2026-11-17'
route: dispatch
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Approved Codex qualification scope">

## Intent

Run the Project 015 implementation loop through the reviewed Codex 0.167.1 Linux app-server. Scope the selector to the owning process so the native epic and story agents can use V1 delegation with fresh contexts and depth-2 leaves.

## Boundaries & Constraints

- Bind the clean project worktree, exact tracked config and reviewed admission, executable and launcher bytes. The tracked project configuration supplies depth 2 and capacity 3.
- Keep the complete current typed catalog and change only the four selected model modes. Reconcile complete ordinary and scoped model lists. Keep the private selector for the lifetime of its owned app-server.
- Verify the actual stdio session before sending product input. Require route evidence for configured model and effort, with provider observations and direct leaf tool inventory null when unavailable.
- Keep orchestration in the native root and its agents. Maintenance leaves application work, the shared runtime, credentials and deployment state alone.

| Scenario | Expected behavior |
|---|---|
| Exact reviewed source and routes | The same scoped connection verifies controls and admits the root turn. |
| Stale evidence, configuration drift or incomplete catalog | Reject before product input. |
| Malformed response, timeout or interruption | Clear the process group and private selector. |
| Native canary | Prove both typed spawn edges and targeted waits, both fresh boundaries and the source-bound leaf restriction. |

</frozen-after-approval>

## Code Map

- `scripts/dev/codex-loop-catalog.mjs` preserves the retained catalog selector byte for byte outside the four changed fields.
- `scripts/dev/codex-loop-transport.mjs` owns the launch process and bounded app-server protocol.
- `scripts/dev/codex-loop-launch.mjs` verifies source, admission and route evidence, owns the process-scoped catalog and provides the generic native root client.
- `scripts/dev/codex-loop-canary.mjs` validates harmless native hierarchy evidence. It never handles a product assignment.
- `scripts/implementation-loop-preflight.mjs` includes the executor files in the source fingerprint.

## Tasks & Acceptance

- [x] Bind exact source, installation, effective config provenance and complete catalog observations.
- [x] Validate the native hierarchy and required route combinations.
- [ ] Verify transport, receipt and failure behavior with the capped loop wrapper, and run independent review and integration against the frozen candidate.

Given the correct route receipt, when the launcher presents a production prompt, then the same scoped native connection verifies the binding before starting the root turn. Given missing evidence or contradictory runtime settings, then no product input is sent.

## Implementation Notes

The reviewed selector and no-turn inspector came from the prior qualification branch with `cherry-pick -x` attribution. This maintenance change adds the actual root client and keeps the prior experiment's evidence in its original location.

## Spec Change Log

## Review Triage Log

| Finding | Disposition |
|---|---|
| V1 wait receipts retained starts and completions while the loading check counted only completions. | High. Bind every native pair and revalidate the lineage, route and positive targeting on receipt load. |
| The canary permission profile differed from the product root. | High. Use workspace-write and on-request for the production primary canary and product turn. A typed native diagnostic proved the primary can read the installed BMAD skill with a sibling story worktree as command cwd. The Linux sandbox refuses the candidate worktree skill symlink in workspace-write mode, so candidate proof is explicitly read-only and cannot admit a product turn. |
| The original relay omitted native approval scope and model reroute signals. | High. Forward complete bounded requests with one-time decisions, consume native resolution, and stop on an explicit route substitution. |
| Clean Git status could hide locally skipped files. | High. Check the launcher, configuration, admission and instruction sources directly against their committed Git blobs. |
| A detached product root would block normal post-merge worktree retirement. | High. Qualify production at synchronized stable primary with a precise private preserved-path manifest and allow ancestor advances only for byte-identical control inputs. Candidate checkout proof does not admit primary. |
| Root completion alone could ignore active descendants. | High. Reconcile typed spawned IDs, terminal turns and closed or idle metadata before serializing a verified cleanup receipt. |
| A catalog could be removed while process shutdown was unverified. | Medium. Report the exact process group and keep only its private catalog for recovery on every unverified signal/group shutdown path. |
| The final source comparison omitted admission artifacts and the packaged launcher on primary advancement. | Medium. Revalidate full admitted runtime bytes after process cleanup, independently from native shutdown evidence. |
