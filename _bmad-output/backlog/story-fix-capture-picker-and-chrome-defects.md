---
type: story
title: Fix capture-flow picker, save navigation, and home chrome defects found on device
after: []
risk: low
hitl: false
---

# Fix capture-flow picker, save navigation, and home chrome defects found on device

## Description

**Problem:** Device testing on the Project-015 AVD (physical-Pixel reproduction) exposed blocking defects in the capture flow and the home chrome. The distillery sheet cannot be dismissed (no scrim, no Back handling) and it paints over the pinned verdict bar, so a verdict tap lands on a sheet row instead of saving — the founder's "pressed Liked and nothing happened". The sheet's "Other" free-text field renders at the very bottom of the scrolling row list, so a custom distillery cannot be entered. After a successful save the capture route stays mounted underneath, and its hardware-Back handler keeps intercepting Back on later screens (a discard prompt appears on Entry Detail). The file-based tab navigator also renders its own header, painting a light band with the raw route name ("catalog"/"palate") under the real header, and the palate page's title is the app name instead of "Your Palate".

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-fix-capture-picker-and-chrome-defects-plan.md).

## Notes

Migrated from `spec-fix-capture-picker-and-chrome-defects.md`. The plan retains the recorded status and full scope.
