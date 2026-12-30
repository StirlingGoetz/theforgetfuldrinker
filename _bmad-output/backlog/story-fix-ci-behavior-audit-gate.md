---
type: story
title: Restore clean CI audit and harden live behavior evidence
after: []
risk: low
hitl: false
---

# Restore clean CI audit and harden live behavior evidence

## Description

**Problem:** The clean CI dependency audit is newly red on vulnerable `decode-uri-component@0.2.2`, while the live CI behavior harness can attribute evidence to unrelated failed jobs and does not prove that each planted case's intended job and step actually executed and failed.

## Requirements

Verify: Use the [original acceptance criteria and verification record](story-fix-ci-behavior-audit-gate-plan.md).

## Notes

Migrated from `spec-fix-ci-behavior-audit-gate.md`. The plan retains the recorded status and full scope.
