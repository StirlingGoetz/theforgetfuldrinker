---
type: story
title: Give Synthetic Infinite a model-specific response-header deadline
after: []
risk: low
hitl: false
---

# Give Synthetic Infinite a model-specific response-header deadline

## Description

Fix the installed OpenCode 2.1.3 client aborting Synthetic Infinite requests after five minutes without response headers. Give only the existing `synthetic/infinite:small:vision` route a ten-minute response-header deadline, preserving its exact selector, authentication, streaming, reasoning choices and ordinary response/error handling. The ten-minute bound follows the earlier requested candidate setting; it does not promise that Synthetic always responds within that time.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-synthetic-infinite-header-timeout-plan.md).

## Notes

Migrated from `spec-synthetic-infinite-header-timeout.md`. The plan retains the recorded status and full scope.
