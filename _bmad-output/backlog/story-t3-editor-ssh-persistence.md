---
type: story
title: Persist the 015 T3 Code editor route
after: []
risk: low
hitl: false
---

# Persist the 015 T3 Code editor route

## Description

Project 015's T3 Code file handoff should keep working on the Windows Docker host after an ordinary restart and a replacement from the rebuilt image. Preserve its existing trusted key, active T3 sessions, application state and published ports.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-t3-editor-ssh-persistence-plan.md).

## Notes

Migrated from `spec-t3-editor-ssh-persistence.md`. The plan retains the recorded status and full scope.
