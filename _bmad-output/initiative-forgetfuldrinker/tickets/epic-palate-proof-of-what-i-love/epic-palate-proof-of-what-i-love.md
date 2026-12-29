---
type: epic
title: Palate — Proof of What I Love
parent: initiative-forgetfuldrinker
covers:
- R29
- R30
- R31
- R32
- R33
- R34
after:
- epic-foundation-a-trustworthy-app-that-opens
- epic-recall-correction-find-it-fix-it
risk: medium
status: done
---

# Palate — Proof of What I Love

## Description

Pure local derivation with locked thresholds (floor 3 / full 10), five honest data-driven states, evidence inline or one tap away, claim-to-catalog navigation, the one-time milestone suggestion.

## Outcome

Each preference claim can be checked against the tasting records supporting it.

## Requirements

- R1 (parent R29): Pure local derivation — palate view computed by reading entries only; never writes; recomputed on every open (no caching); no spinner, no pull-to-refresh; < 100 ms at v1 volumes; leanings from flavor-family groupings, not raw tag counts; unset sliders never counted.
- R2 (parent R30): Threshold policy (locked) — PATTERN FLOOR = 3 (no interpretive Claim without ≥3 supporting entries; independent floors per subsection; the number 3 never in user-facing copy); FULL VIEW = 10 (only threshold copy may mention); Observations (raw counts labeled as counts) allowed at any entry count.
- R3 (parent R31): Five data-driven states — Full (10+: headline claim + ranked claims); Emerging (3–9: claims framed as early signal with "so far" framing, visually separated from tallies); Near-empty (1–2: statement + counts + single "Log a pour" CTA, no headline/claims); Zero entries (near-empty minus counts); Derivation failure (`ERR_PALATE_DERIVE_FAILED` quiet error + Go to Catalog).
- R4 (parent R32): Evidence honesty — every interpretive statement carries evidence inline or one tap away; evidence as fractions of the relevant verdict set (`{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator)); percentages, scores, numeric ranks, charts, radar plots, count-up animations forbidden; adjectives without counts forbidden; intensity rows show answered-count evidence.
- R5 (parent R33): Claim-to-catalog navigation — tapping any claim opens catalog filtered to the claim's evidence set; filter state expressed only as visible search text + verdict chip (never hidden structured state); rows open Entry Detail normally; intensity leaning rows not tappable.
- R6 (parent R34): One-time milestone suggestion — on first reaching Full View, show once: "Your palate is taking shape — protect it" + [Set up automatic backups] → deep link to 4.7; dismissal persisted as a record-owned flag in `meta` that travels in backup snapshots (founder-ruled 2026-08-05); suppressed when automatic backup already configured; sole permitted proactive prompt in the product.

## Constraints

Preserve the initiative's privacy, offline operation, accessibility and data integrity requirements. Keep test evidence separate from release authorization.

## Done when

- Pure Palate Derivation Engine meets the acceptance criteria in ticket 1.
- Locked Thresholds & Five Data-Driven States meets the acceptance criteria in ticket 2.
- Evidence Honesty & Claim Rows meets the acceptance criteria in ticket 3.
- Claim-to-Catalog Navigation meets the acceptance criteria in ticket 4.
- One-Time Milestone Suggestion meets the acceptance criteria in ticket 5.

## Boundaries

Current Android distribution is restricted to invited friends through supervised Google Play Closed testing (Alpha). Historical references to Internal testing are superseded. No release, audience expansion or iPhone work follows from this migration.

## References

- Parent — `_bmad-output/initiative-forgetfuldrinker/initiative-forgetfuldrinker.md`
- Scope and original criteria — `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Epic 5

## Notes

Retrospective optional.
