---
type: story
title: Fix the Android SAF backup port and the settings page rhythm found on device
after: []
risk: low
hitl: false
---

# Fix the Android SAF backup port and the settings page rhythm found on device

## Description

**Problem:** Device testing on the Project-015 AVD proved the 7.1 backup platform binding had never actually worked on Android, because no wrapper covered it. Automatic backup setup failed on every real folder with the frozen "Couldn't use that folder" reason. Three separate faults stacked: (1) `write` passed `application/json` for every artifact, so SAF stored the round-trip probe as `…proof.txt.json` while every read/delete addressed `…proof.txt`; (2) every operation addressed SAF children by composing `new File(directory, name)`, a synthetic `content://…/tree/<tree>/<name>` URI the provider rejects outright; (3) SAF has no `rename` at all (`FileSystemPath.rename` delegates to the Java path and throws for `content://`), so the atomicity seam could never commit. The settings page also lost its vertical rhythm: caps section labels sat hard against the controls they introduce, and the 2xl separator had no bottom gap.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-fix-backup-saf-and-settings-rhythm-plan.md).

## Notes

Migrated from `spec-fix-backup-saf-and-settings-rhythm.md`. The plan retains the recorded status and full scope.
