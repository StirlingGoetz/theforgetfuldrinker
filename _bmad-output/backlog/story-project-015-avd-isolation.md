---
type: story
title: Project 015 Android Device and Metro Isolation
after: []
risk: low
hitl: false
---

# Project 015 Android Device and Metro Isolation

## Description

**Problem:** Multiple devcontainers share one Windows ADB server while multiple project AVDs run concurrently. Project 015 currently accepts any attached emulator and requests generic host Metro port 8081, so commands can fail on ambiguous targets and Metro routing can collide across projects.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-project-015-avd-isolation-plan.md).

## Notes

Migrated from `spec-project-015-avd-isolation.md`. The plan retains the recorded status and full scope.
