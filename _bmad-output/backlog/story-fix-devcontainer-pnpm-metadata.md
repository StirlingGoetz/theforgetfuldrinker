---
type: story
title: Fix devcontainer pnpm metadata validation
after: []
risk: low
hitl: false
---

# Fix devcontainer pnpm metadata validation

## Description

**Problem:** Devcontainer creation reaches `.devcontainer/post-create.sh` but exits because the root `package.json` does not declare the pinned `packageManager`. The repository also lacks the `pnpm-workspace.yaml` that the same startup script requires next, so fixing only the first assertion would still leave the container unable to finish.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-fix-devcontainer-pnpm-metadata-plan.md).

## Notes

Migrated from `spec-fix-devcontainer-pnpm-metadata.md`. The plan retains the recorded status and full scope.
