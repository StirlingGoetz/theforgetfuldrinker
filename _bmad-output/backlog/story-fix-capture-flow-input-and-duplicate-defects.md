---
type: story
title: Fix capture-flow Other/duplicate-picker defects and swallowed catalog taps
after: []
risk: low
hitl: false
---

# Fix capture-flow Other/duplicate-picker defects and swallowed catalog taps

## Description

**Problem:** Hands-on capture testing surfaced input defects the existing suite never covered. Activating the distillery sheet's "Other" path renders TWO free-form text fields at once (the live filter field plus the custom-maker field), so the user cannot tell which box is the name. Own-record pins are deduplicated only by exact casing/whitespace, so "Ardbeg", "ardbeg", and "Ardbeg " become separate, visually identical rows; custom-maker values are also stored untrimmed. Two same-class defects sit beside them: the catalog list swallows the first result tap while the search keyboard is open (RN's default `keyboardShouldPersistTaps`), and the expression autocomplete repeats case-variant own expressions as separate suggestion rows.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-fix-capture-flow-input-and-duplicate-defects-plan.md).

## Notes

Migrated from `spec-fix-capture-flow-input-and-duplicate-defects.md`. The plan retains the recorded status and full scope.
