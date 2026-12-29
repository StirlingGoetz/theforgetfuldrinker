---
type: story
title: Keep Journal corrections and drafts after a failed save
after: []
risk: low
hitl: false
---

# Keep Journal corrections and drafts after a failed save

## Description

Exercise both successful and failed logging through BMAD. When a write fails, a user must be able to retry without losing the notes they see or their original verdict. A fast failed save must leave the latest draft recoverable on exit. Discard must still win, including when a previous draft has not finished loading.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-journal-save-recovery-plan.md).

## Notes

Migrated from `spec-journal-save-recovery.md`. The plan retains the recorded status and full scope.
