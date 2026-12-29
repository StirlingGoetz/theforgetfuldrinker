---
type: story
title: Refresh the PR 797 source-security hash
after: []
risk: low
hitl: false
---

# Refresh the PR 797 source-security hash

## Description

Restore the exact current-source hash check blocked by PR 797. Update only the `AGENTS.md` pin in the current dependency receipt to the verified bytes of the immutable merge commit. Preserve the verifier and every other binding. Reuse the qualified build 25 evidence, leave the Pixel untouched and keep Play uploads and tester invitations held. Open and merge the build 25 gate PR after checks pass.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-gh-797-source-security-hash-plan.md).

## Notes

Migrated from `spec-gh-797-source-security-hash.md`. The plan retains the recorded status and full scope.
