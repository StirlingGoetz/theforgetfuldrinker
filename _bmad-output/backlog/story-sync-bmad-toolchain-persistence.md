---
type: story
title: Synchronize BMAD toolchain persistence
after: []
risk: low
hitl: false
---

# Synchronize BMAD toolchain persistence

## Description

**Problem:** The BMAD installer updated the repository to core/BMM 6.10.0, TEA 1.23.4, BMB 2.2.2, CIS 0.3.2, and the pinned infrastructure module, with Codex and OpenCode integrations. The rebuild automation and documentation still describe or reinstall the previous module/tool selection, so a repair after a devcontainer rebuild can regress the working setup.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-sync-bmad-toolchain-persistence-plan.md).

## Notes

Migrated from `spec-sync-bmad-toolchain-persistence.md`. The plan retains the recorded status and full scope.
