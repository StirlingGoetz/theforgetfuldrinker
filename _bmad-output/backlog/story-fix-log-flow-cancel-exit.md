---
type: story
title: Fix the Log-a-pour cancel exit when the flow is the launch surface
after: []
risk: low
hitl: false
---

# Fix the Log-a-pour cancel exit when the flow is the launch surface

## Description

**Problem:** The app launches directly into the Log-a-pour screen on a first-ever open and on a draft resume, so that screen is the navigation root. Its ✕ (Discard entry), and the Discard path of the dirty confirmation, call `router.back()` unconditionally; with no screen beneath it, expo-router reports "The action 'GO_BACK' was not handled by any navigator", and the user is stuck on the capture form with no way out except the verdict save.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-fix-log-flow-cancel-exit-plan.md).

## Notes

Migrated from `spec-fix-log-flow-cancel-exit.md`. The plan retains the recorded status and full scope.
