---
type: story
title: Verify identity-suggestion corrections on the owned device
after: []
risk: low
hitl: false
---

# Verify identity-suggestion corrections on the owned device

## Description

**Problem:** The landed identity-correction fix (dedicated Distillery/Bottling edit fields plus a focus-refreshed capture census) has only ever run through Node, render, and real-SQLite lanes. It has never been exercised on the owned Android device, so the reported workflow — log pours under a misspelled maker, correct them one at a time, watch the New Pour suggestion list change only after the final correction — is unproven natively. Separately, the Epic-3 device runner aborts before any arm because it passes `ADB_BUDGET` to the cleanup registration while that variable is still unassigned under `set -u`.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-device-verify-identity-suggestions-plan.md).

## Notes

Migrated from `spec-device-verify-identity-suggestions.md`. The plan retains the recorded status and full scope.
