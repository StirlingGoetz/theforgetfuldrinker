---
type: story
title: Catalog All Android touch width
after: []
risk: low
hitl: false
---

# Catalog All Android touch width

## Description

The Catalog's All filter can render narrower than Android's existing 48dp touch-target minimum. Give its actual Pressable an Android-only minimum width using `platformConstants.tapTarget.minDp`, preserving horizontal centering, existing height, iOS behavior and every other control.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-catalog-all-touch-width-20261128-plan.md).

## Notes

Migrated from `spec-catalog-all-touch-width-20261128.md`. The plan retains the recorded status and full scope.
