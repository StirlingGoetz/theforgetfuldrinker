---
type: story
title: Correct reused identity values and stale suggestions
after: []
risk: low
hitl: false
---

# Correct reused identity values and stale suggestions

## Description

**Problem:** Correcting an entry's visible Name does not correct its stored distillery or expression, while capture caches its own-record suggestion lists for the lifetime of the mounted screen. Consequently a misspelled custom value can remain in future distillery/expression suggestions even after the user believes every entry was corrected.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-fix-stale-distillery-suggestions-plan.md).

## Notes

Migrated from `spec-fix-stale-distillery-suggestions.md`. The plan retains the recorded status and full scope.
