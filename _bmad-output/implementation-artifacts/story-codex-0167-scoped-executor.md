# Synthetic alias implementation-loop migration

Result: implementation and two independent reviews accepted. Delivery evidence is bound to the candidate in PR #809 and the common-Git closeout receipt.

## Delivered

- Replaced concrete hosted model IDs in all ten active OpenCode role bindings with Synthetic-owned aliases. Seven primary roles use `syn:large:text#high`; narrow-medium uses `syn:small:text#medium`; narrow-high uses `syn:large:vision#high`; emergency-high uses `infinite:small:vision#high`.
- Limited active native provider metadata to the five Synthetic-owned aliases. Concrete resolved targets remain only in dated capability evidence and the byte-frozen legacy compatibility layer.
- Added fail-closed named refusals for concrete active bindings, unknown aliases, unsupported efforts, stale capability metadata and contradictory bindings. No provider-default fallback was needed for the captured catalog.
- Preserved role modes, instructions, permissions, three-level delegation, independent review, frozen per-story routing and application/release boundaries.
- Updated the root, devcontainer, implementation-loop and release-review contracts to describe alias routing and dated target evidence. Root `opencode.json`, `.codex/config.toml`, application files, dependencies, workflows and store/release materials are unchanged.

## Acceptance evidence

Private receipts live under common Git storage in `implementation-loop-015/backlog-status-synthetic-scope-20261230/`.

- Dated catalog: `synthetic-alias-catalog-20261231.json`, five aliases and ten dated route resolutions independently checked against the preserved raw capture; raw capture SHA-256 `5dceabfc31f9ce0245be5edf050f4c9b56b2749bf72cd962915e73438febe54a`.
- Static preflight: `preflight-final.json`, `static-ready`, source digest `4024fa8a1f81439c1bd473314afe7ec90f7cf50678d56fb0c522ca43b23ae05d`. Static inspection does not claim compiled or runtime values.
- Compiled metadata: all ten model/variant bindings, modes, system hashes and compiled permission baselines matched through `opencode debug agents`. This is separate from execution evidence.
- Native hierarchy: `native-alias-qualification-final.json`, all four route classes passed with parent-linked successful sessions, expected models/variants, nonzero output and explicit markers. Earlier failed, interleaved and multi-leaf emergency attempts remain diagnostic only.
- Independent review: two fresh narrow-high reviews returned `accept` with zero HIGH/MEDIUM and zero consequence-blocking LOW findings. Their disposition is recorded in `independent-review-summary.json`.
- Test design, executed RED checklist and completed expand receipt are tracked under `_bmad-output/test-artifacts/`.
- `scripts/dev/test-loop.sh` passed 250/250 tests across 14 suites with zero skipped, including 12 new alias acceptance controls. `git diff --check` passed.
- The first complete integration attempt exposed the expected current-source binding drift for the edited root `AGENTS.md`. Only `security/dependency-change-bmad-20261229.json`'s current `sourceBindings["AGENTS.md"]` value was advanced to the actual root hash `5d56c75314dd93c1acb724984fc1dd8b7cfef6ad7d2aeb064b23b311fb398a2d`; graphs, lockfiles, advisories and historical receipts stayed unchanged.

## Residual LOW advisories

All five findings are non-blocking advisories under the story contract:

1. Live resolved-target/effort reconciliation and receipt writing remain coordinator evidence work rather than a production preflight caller. Dated catalog, static checks, compiled inspection and native qualification remain separate requirements.
2. The exact five-alias provider metadata inventory is enforced by the required loop suite rather than standalone preflight; required qualification includes that suite.
3. Emergency-high and primary currently resolve to the same dated concrete target. Separation is at alias route and adapter level; no target-level independence or escalation-improvement claim is made.
4. `CONCRETE_ROUTES` and `CONCRETE_CATALOG_ROUTES` retain legacy export names for mechanical compatibility.
5. The accepted emergency canary log remains in the earlier ticket's private evidence directory; its exact path and hash are bound by the receipt.

## Evidence and DOX closeout

- Observed internal reasoning effort and quota savings remain unobserved. Catalog availability, canary success and alias category do not establish those claims.
- Static preflight, compiled metadata and native execution remain distinct evidence classes. No signed-artifact, store, release or application-behavior claim follows.
- Root `AGENTS.md`, `.devcontainer/AGENTS.md` and `skills/AGENTS.md` own the changed routing contracts. Other child instructions and indexes are intentionally unchanged because no new durable boundary, ownership split or workflow resulted.
- The devcontainer edit is contract wording only; lifecycle commands, paths, executable modes, image pins, mounts and port configuration are untouched.
- Earlier integration attempts that were superseded, interrupted or hit the command timeout are diagnostic history, not acceptance evidence. Delivery requires one uninterrupted final `scripts/dev/test-integration.sh` pass on the unchanged delivered tree; its result is recorded in the PR and delivery receipt.

## File list

- Native/routing contracts: `.opencode/opencode.json`, `AGENTS.md`, `.devcontainer/AGENTS.md`, `_bmad-output/planning-artifacts/implementation-loop.md`, `_bmad-output/planning-artifacts/implementation-loop-story.md`, `skills/release-review/SKILL.md`.
- Validation: `scripts/implementation-loop-preflight.mjs`, `scripts/implementation-loop-self-test.mjs`, focused preflight fixtures/tests and `scripts/tests/implementation-loop-synthetic-aliases.atdd.test.mjs`.
- Planning/evidence: `_bmad-output/backlog/story-codex-0167-scoped-executor-plan.md`, the tracked test-design/ATDD/automation artifacts, `security/dependency-change-bmad-20261229.json`'s current root-document binding and this record.
