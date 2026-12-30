---
type: story
title: Bound no-secret sweep runtime without shrinking publishable coverage
after: []
risk: low
hitl: false
---

# Bound no-secret sweep runtime without shrinking publishable coverage

## Description

**Problem:** The no-secret gate scans internal tool snapshot refs and copies the worktree corpus one file per process. Snapshot fanout and per-file process startup can exhaust the unchanged 10-second hardness budget even though neither expands the repository's publishable surface.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-fix-no-secrets-runtime-plan.md).

## Notes

Migrated from `spec-fix-no-secrets-runtime.md`. The plan retains the recorded status and full scope.
