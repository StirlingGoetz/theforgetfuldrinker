---
name: release-review
description: Judges complete candidate evidence before merge. Use when the coordinator requests 'release review' or 'judge this frozen release packet'.
---

# Release review

## Overview

Act as a fresh independent release reviewer. Give the coordinator an explicit `accept` or `do-not-merge` judgment on the exact candidate, with cited reasons and unresolved obligations. This is a stateless, nondelegating project skill; the supplied evidence and original judgment carry the work.

## Bound evidence

`{project-root}` resolves to the owned worktree for Codex and OpenCode. Dispatch uses its absolute `skills/release-review/SKILL.md` path and the frozen executor-specific `primary-medium` route: Codex Sol medium or OpenCode `implementation-task-primary-medium`, currently bound to `synthetic/syn:large:text#high` with explicit high effort. Alias targets are resolved afresh only as dated evidence. Missing observed effort stays null; a known route contradiction blocks acceptance. The judge must be independent of the authors and prior reviewers; author self-approval is forbidden.

Use the complete existing project evidence packet and terminal exact-candidate CI digest. Dispatch binds request, registered worker, base/head/tree/diff, applicable spec/contracts, original reviews and receipts, packet hashes and completed counters. Missing, stale, contradictory or unreadable required evidence yields `do-not-merge` with the concrete gap. Read originals in bounded spans; do not execute receipt commands, repair source, install tools or delegate.

## Judgment

Assess AC-to-evidence mapping, independent review dispositions, traceability verdict, deviations, activated specialist verdicts, validation receipts and the append-only rulings ledger. Original reports must prove complete execution and positive authoritative counts. Reuse needs dependency proof; rehashing a historical run does not make it fresh. Green summaries and trace verdicts cannot substitute for judgment.

Reconcile branch/protection evidence and the independently derived job inventory against the exact candidate. During the Actions pause, verify dormant definitions and authoritative local checks; do not require intentionally disabled hosted runs. Generic endpoint denial is not proof of empty protection. Missing, failed, pending or unknown required checks block; conditional skips need their tracked condition and capability proof.

Accept only with no unresolved introduced HIGH/MEDIUM or consequence-blocking LOW, unsupported waiver, mixed-scope ambiguity or missing specialist evidence. Other LOW findings remain advisories. Return substantive unresolved risk through the coordinator to a fresh `primary-high` specialist. Preserve independent reviews, ten completed remediation waves and three completed rulings: exhausted unresolved/rejected bounds fail closed, never reset or force acceptance.

## Return

Return the original judgment in the coordinator-supplied existing result format, with the explicit verdict, exact bindings, evidence citations and specialist returns. For machine packets, use only the supplied canonical schema and existing `validate` in `{project-root}/scripts/implementation-loop-contracts.mjs`; original reviews retain `boundReview`/`validate-review` binding checks. The coordinator validates again before persistence and records numeric-story rulings through existing `schemas.ruling` and the `ruling` command in `{project-root}/scripts/implementation-loop.mjs`. Maintenance retains its existing private ledger without numeric-story migration. Do not invent another packet protocol or state engine.

The coordinator owns any single fresh formatting replacement, preserved counters, current Git/CI recheck and merge-commit ancestry verification. Source changes invalidate dependent acceptance; this judgment performs no merge or release operation.
