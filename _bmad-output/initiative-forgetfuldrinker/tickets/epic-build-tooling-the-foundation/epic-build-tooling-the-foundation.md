---
type: epic
title: Build & Tooling — The Foundation
parent: initiative-forgetfuldrinker
covers: []
after: []
risk: high
status: done
---

# Build & Tooling — The Foundation

## Description

The repo and the toolchain foundation everything after it builds on: Turborepo monorepo skeleton with hygiene conventions; git init + private GitHub remote (Free tier); layered secret & PII prevention; vulnerability scanning and supply-chain hardening; devcontainer installing BMAD (core, BMM, TEA, CIS + Infrastructure & DevOps module) so the tooling survives rebuilds (tool secrets host-injected/host-mounted, never in image or repo); CI/CD + release machinery; Alex validation gate with all blocking findings remediated. **(2026-08-08: the build-automation orchestration stories were removed from this epic — descoped from the project.)**

## Outcome

A clean checkout can be developed, tested and released under the project security controls.

## Requirements

- R1 (Additional requirements): Repository Initialization & Secret/PII Hygiene Gates
- R2 (Additional requirements): Monorepo Skeleton & Hygiene Gates
- R3 (Additional requirements): Devcontainer Toolchain Persistence & Secret Management
- R4 (Additional requirements): CI/CD & Release Machinery
- R5 (Additional requirements): Security Posture Completion & Alex Validation Gate

## Constraints

Preserve the initiative's privacy, offline operation, accessibility and data integrity requirements. Keep test evidence separate from release authorization.

## Done when

- Repository Initialization & Secret/PII Hygiene Gates meets the acceptance criteria in ticket 1.
- Monorepo Skeleton & Hygiene Gates meets the acceptance criteria in ticket 2.
- Devcontainer Toolchain Persistence & Secret Management meets the acceptance criteria in ticket 3.
- CI/CD & Release Machinery meets the acceptance criteria in ticket 4.
- Security Posture Completion & Alex Validation Gate meets the acceptance criteria in ticket 5.

## Boundaries

Current Android distribution is restricted to invited friends through supervised Google Play Closed testing (Alpha). Historical references to Internal testing are superseded. No release, audience expansion or iPhone work follows from this migration.

## References

- Parent — `_bmad-output/initiative-forgetfuldrinker/initiative-forgetfuldrinker.md`
- Scope and original criteria — `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Epic 1

## Notes

Retrospective: [Build & Tooling — The Foundation](epic-build-tooling-the-foundation-retrospective.md)
