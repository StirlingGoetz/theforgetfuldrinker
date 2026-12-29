---
type: epic
title: Capture — Log a Pour Between Sips
parent: initiative-forgetfuldrinker
covers:
- R1
- R2
- R3
- R4
- R5
- R6
- R7
- R8
- R9
- R10
- R11
- R12
- R18
after:
- epic-foundation-a-trustworthy-app-that-opens
risk: medium
status: done
---

# Capture — Log a Pour Between Sips

## Description

Drew logs a tasting in under 60 seconds, one-handed in a dark bar: type-chip cascade, bundled distillery picker with own-records pinned, adaptive origins, closed flavor lexicon, unset-by-default sliders, verdict-as-save, byte-for-byte draft continuity, honest discard, quiet failure handling.

## Outcome

A drinker can log a tasting in under a minute and recover an interrupted draft.

## Requirements

- R1 (parent R1): Instant cold-open capture — user begins logging immediately on app open; no splash, no account wall, no onboarding gate; first-ever open routes directly to the log flow; no spinner anywhere on the page.
- R2 (parent R2): Spirit-type selection with dependency cascade — type chip selection instantly pre-filters the distillery picker, loads the origin option set, and enables the origin row; origin row dimmed/untappable until a type is chosen; re-tap deselects and visibly resets dependent inputs.
- R3 (parent R3): Distillery/brand selection from bundled offline data — optional pick from bundled, type-filtered `distilleries.json`; own-record distilleries pinned on top; type-to-filter; "Other" opens inline free text ≤80 chars; works at zero connectivity.
- R4 (parent R4): Expression capture with own-catalog autocomplete — optional free text ≤80 chars; autocomplete row of user's own expressions above the keyboard, hidden when catalog is empty; Return/dismiss keeps entered text.
- R5 (parent R5): Adaptive origin selection — option set keyed to Spirit Type per Glossary taxonomy (`origin-options.json`); pre-selected country for Irish/Japanese/Canadian types; re-tap deselects.
- R6 (parent R6): Closed-lexicon flavor tagging — multi-select from locked lexicon (`flavor-lexicon.json`); starter-10 chips by default with "(+ more)" revealing 7 families inline; no selection limit; selected chips show filled state + ✓ glyph; no free-text tags.
- R7 (parent R7): Unset-by-default intensity sliders — three bipolar axes (Sweet↔Dry · Light↔Full · Smooth↔Punchy) start hollow/dim; any touch sets a value; unset persisted as unset, never serialized as neutral midpoint.
- R8 (parent R8): Verdict-as-save — the verdict tap performs: haptic tick → local write → ✓ Saved morph → navigation to catalog with new entry at top; no separate Save button, confirmation, or summary; SR labels "Save entry as Liked" etc.; morph respects prefers-reduced-motion; < 60 s end-to-end achievable.
- R9 (parent R9): Draft continuity — in-progress Draft persisted on every interaction; OS kill + relaunch restores byte-for-byte silently; interrupted save preserves the entire Draft.
- R10 (parent R10): Discard semantics — ✕ or back gesture: empty Draft exits immediately; dirty Draft confirms "Discard this entry?" [Keep] [Discard].
- R11 (parent R11): Derived entry naming — Name = `{Distillery/brand} {Expression}`, fallback `Untitled {Type}` (never "Unknown", never blank); skipping identity entirely still saves a valid entry.
- R12 (parent R12): Log write-failure handling — on local write failure raise `ERR_ENTRY_WRITE_FAILED` as Quiet Error "Couldn't save — free up space and tap again."; entry held in memory; verdict tap retries; discard stays available; the only error this page can raise.
- R13 (parent R18): Global navigation and launch routing — bottom bar on home-level pages only (Catalog · ＋Log · Palate); center ＋ opens log flow resuming persisted Draft if one exists; ⚙ header is sole navigation-chrome door to Settings (plus two mandated contextual deep links); bottom bar hides on drill-ins; single-doorway parent-agnostic drill-in contracts (entry-ID in, re-read from store); launch routing: first-ever open → log flow; persisted Draft → resume; otherwise → catalog populated/empty state.

## Constraints

Preserve the initiative's privacy, offline operation, accessibility and data integrity requirements. Keep test evidence separate from release authorization.

## Done when

- Log Flow Shell, Type Cascade & Entries Table meets the acceptance criteria in ticket 1.
- Distillery Picker from Bundled Data meets the acceptance criteria in ticket 2.
- Expression Capture with Own-Catalog Autocomplete meets the acceptance criteria in ticket 3.
- Adaptive Origin Selection meets the acceptance criteria in ticket 4.
- Closed-Lexicon Flavor Tagging meets the acceptance criteria in ticket 5.
- Unset-by-Default Intensity Sliders meets the acceptance criteria in ticket 6.
- Derived Entry Naming meets the acceptance criteria in ticket 7.
- Draft Continuity & Discard meets the acceptance criteria in ticket 8.
- Verdict-as-Save & Write-Failure Handling meets the acceptance criteria in ticket 9.

## Boundaries

Current Android distribution is restricted to invited friends through supervised Google Play Closed testing (Alpha). Historical references to Internal testing are superseded. No release, audience expansion or iPhone work follows from this migration.

## References

- Parent — `_bmad-output/initiative-forgetfuldrinker/initiative-forgetfuldrinker.md`
- Scope and original criteria — `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Epic 3

## Notes

Retrospective: [Capture — Log a Pour Between Sips](epic-capture-log-a-pour-between-sips-retrospective.md)
