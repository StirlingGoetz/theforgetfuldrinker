---
type: story
title: Let Synthetic Infinite wait for response headers in project 015
after: []
risk: low
hitl: false
---

# Let Synthetic Infinite wait for response headers in project 015

## Description

Allow a queued `synthetic/infinite:small:vision` request to outlive the former ten-minute response-header limit. Keep cancellation, explicit whole-request budgets, stream deadlines, native provider errors and all five project 015 reasoning variants. Qualify the change from the dedicated worktree while existing T3 and OpenCode sessions continue running. Obtain owner approval before merging.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-infinite-queue-header-wait-plan.md).

## Notes

Migrated from `spec-infinite-queue-header-wait.md`. The plan retains the recorded status and full scope.
