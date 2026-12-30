---
type: story
title: Maintain the implementation loop with Synthetic aliases and reasoning levels
after: []
risk: low
hitl: false
---

# Maintain the implementation loop with Synthetic aliases and reasoning levels

## Description

Update the Project 015 implementation loop to use the current Synthetic hosted model catalog and provider-supported reasoning levels. Bind every active Synthetic route to a Synthetic-owned model alias rather than a concrete hosted model ID so routine upstream model turnover does not require repository edits.

## Requirements

Verify: Use the [acceptance criteria and verification record](story-codex-0167-scoped-executor-plan.md).

## Notes

Rescoped by the owner on 2026-12-30. This supersedes the earlier Codex 0.167.1 scoped-executor objective; its prior review evidence remains historical and does not qualify the new alias-based routing.
