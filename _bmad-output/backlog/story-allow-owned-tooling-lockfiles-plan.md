---
ticket: story-allow-owned-tooling-lockfiles
type: bugfix
status: done
title: Allow owned tooling lockfiles
created: '2026-09-02'
route: one-shot
---

# Allow owned tooling lockfiles

## Intent

**Problem:** The skeleton-shape gate rejects exact lockfiles owned by isolated devcontainer and OpenCode tooling, even though they are not application workspace lockfiles.

**Approach:** Keep the shared scanner unchanged, require the root lock, and admit only exact manifest-backed tooling paths with boundary tests.

## Suggested Review Order

**Gate contract**

- Require the root lock while admitting only two normalized, manifest-backed tooling paths.
  [`check-skeleton-shape.mjs:20`](../../scripts/gates/lib/check-skeleton-shape.mjs#L20)

- Reject every other lockfile path with an accurate diagnostic.
  [`check-skeleton-shape.mjs:58`](../../scripts/gates/lib/check-skeleton-shape.mjs#L58)

**Boundary evidence**

- Prove the root requirement and each owned path independently.
  [`test-skeleton-shape.sh:38`](../../scripts/tests/test-skeleton-shape.sh#L38)

- Prove arbitrary, sibling, wrong-filename, and nested-neighbor paths fail.
  [`test-skeleton-shape.sh:62`](../../scripts/tests/test-skeleton-shape.sh#L62)
