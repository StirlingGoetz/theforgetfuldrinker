---
type: epic
title: Foundation — A Trustworthy App That Opens
parent: initiative-forgetfuldrinker
covers:
- R1
- R18
after:
- epic-build-tooling-the-foundation
risk: high
status: done
---

# Foundation — A Trustworthy App That Opens

## Description

The app installs, cold-opens in under 2 s with no account wall, renders the dark-first token-based design system, navigates Catalog / ＋Log / Palate, and persists encrypted data on-device with OTA-safe migrations. Quiet Error infrastructure, externalized strings, bundled data artifacts, launch routing, performance budgets wired into CI.

## Outcome

The first screen is usable offline and local upgrades preserve every saved record.

## Requirements

- R1 (parent R1): Instant cold-open capture — user begins logging immediately on app open; no splash, no account wall, no onboarding gate; first-ever open routes directly to the log flow; no spinner anywhere on the page.
- R2 (parent R18): Global navigation and launch routing — bottom bar on home-level pages only (Catalog · ＋Log · Palate); center ＋ opens log flow resuming persisted Draft if one exists; ⚙ header is sole navigation-chrome door to Settings (plus two mandated contextual deep links); bottom bar hides on drill-ins; single-doorway parent-agnostic drill-in contracts (entry-ID in, re-read from store); launch routing: first-ever open → log flow; persisted Draft → resume; otherwise → catalog populated/empty state.
- R3 (Foundation): Design Tokens & Design-System Chrome Components
- R4 (Foundation): Quiet Error & Externalized-Copy Infrastructure
- R5 (Foundation): Encrypted Local Store & OTA-Safe Schema
- R6 (Foundation): Bundled Data Artifacts
- R7 (Foundation): Performance Budgets & E2E Harness

## Constraints

Preserve the initiative's privacy, offline operation, accessibility and data integrity requirements. Keep test evidence separate from release authorization.

## Done when

- Design Tokens & Design-System Chrome Components meets the acceptance criteria in ticket 1.
- Quiet Error & Externalized-Copy Infrastructure meets the acceptance criteria in ticket 2.
- Encrypted Local Store & OTA-Safe Schema meets the acceptance criteria in ticket 3.
- App Shell — Navigation, Launch Routing & Cold-Open meets the acceptance criteria in ticket 4.
- Bundled Data Artifacts meets the acceptance criteria in ticket 5.
- Performance Budgets & E2E Harness meets the acceptance criteria in ticket 6.

## Boundaries

Current Android distribution is restricted to invited friends through supervised Google Play Closed testing (Alpha). Historical references to Internal testing are superseded. No release, audience expansion or iPhone work follows from this migration.

## References

- Parent — `_bmad-output/initiative-forgetfuldrinker/initiative-forgetfuldrinker.md`
- Scope and original criteria — `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Epic 2

## Notes

Retrospective: [Foundation — A Trustworthy App That Opens](epic-foundation-a-trustworthy-app-that-opens-retrospective.md)
