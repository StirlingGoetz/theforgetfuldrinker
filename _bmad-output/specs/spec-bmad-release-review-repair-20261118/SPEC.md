# Release review repair

Request: `bmad-release-review-repair-20261118`. Authoritative scope: root's retained `run2/root-scope-audit.json` and reduction envelope. Independent acceptance remains pending.

Replace the missing upstream `bmad-release-judge` with the project-owned `skills/release-review/SKILL.md`, explicitly dispatched from the owned worktree in Codex and OpenCode. Keep upstream installation unchanged.

## Required behavior

- A fresh independent `primary-medium` judge receives the complete existing project evidence packet and terminal exact-candidate CI digest. Preserve request/worker/source/contract/review/receipt hashes, AC mapping, dispositions, trace, deviations, specialists and ledger; return explicit `accept` or `do-not-merge`. No author self-approval.
- Reuse `scripts/implementation-loop-contracts.mjs` (`validate`, `boundReview`, `schemas.ruling`) and the existing helper's ruling checks, receipts and counters. Maintenance keeps its private ledger; no numeric-story migration or replacement packet/state protocol.
- Return substantive unresolved risk to a fresh `primary-high` specialist through the coordinator. Preserve independent reviews, ten remediation waves, three completed rulings, fail-closed evidence rules, Actions pause and merge-commit ancestry.
- Preflight statically discovers and fingerprints the project skill and owning DOX. Small discovery regressions run through the existing capped loop wrapper; they are not semantic or native qualification.

## Reduction and handoff

Remove the discretionary schemas, parser/CLI/validator, adversarial harness, eval generator/case-count architecture and their mandatory wiring. The prior bootstrap dependency is removed rather than waived: actual project-evidence invocation and installed eval-runner remain coordinator work, without a separate self-qualification bootstrap prerequisite. Historical infrastructure findings, raw builder diagnostics, dispatch deviations, commits, evidence and counters remain preserved in their original records.

The coordinator owns fresh independent evaluation/reviews, qualification, full exact-candidate and postmerge checks, operational ruling, delivery and retirement. Earlier source receipts are historical, never proof at the reduced SHA. No application, beta, installer, dependency, model-role or general platform changes; PR747 stays outside scope.
