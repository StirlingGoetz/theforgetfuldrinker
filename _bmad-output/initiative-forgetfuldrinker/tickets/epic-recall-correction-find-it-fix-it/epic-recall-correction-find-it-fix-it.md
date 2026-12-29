---
type: epic
title: Recall & Correction — Find It, Fix It
parent: initiative-forgetfuldrinker
covers:
- R13
- R14
- R15
- R16
- R17
- R19
- R20
- R21
- R22
- R23
- R24
- R25
- R26
- R27
- R28
after:
- epic-foundation-a-trustworthy-app-that-opens
- epic-capture-log-a-pour-between-sips
risk: medium
status: done
---

# Recall & Correction — Find It, Fix It

## Description

Cole's archive works end-to-end: activity-ordered catalog at 60 fps with 500+ entries, live local search, verdict filter, calm query-state continuity, complete fresh-read entry detail with sparse rendering — and every field editable in place: touched-fields-only persistence, type re-key integrity, no-op-safe saves, interruption-proof dirty state, quiet failure handling on both surfaces.

## Outcome

A drinker can locate a prior entry, correct it in place and return to the same catalog view.

## Requirements

- R1 (parent R13): Activity-ordered catalog listing — most-recent-activity-first (create or edit save bumps to top); row anatomy: name, meta `{Type} · {Origin} · {Date}`, verdict icon; displayed date is original Logged Timestamp; row is one tappable unit to Entry Detail; ties break by Logged Timestamp; 60 fps at 500+ entries (virtualized list).
- R2 (parent R14): Live local search — live-filter by typing ("Search name, origin, flavor…"); scope: name, type, origin, flavor tags, expression, notes; in-memory local query, instant, no submit/spinner; input capped at 120 chars; malformed queries degrade to no-results; AND-combines with verdict filter; ✕ clear button visible only when text present.
- R3 (parent R15): Verdict filter — pinned chip row "All" (default) + 👎 😐 👍 ⭐; single-select, instant apply, re-tap returns to "All"; icons with SR labels; Disliked exactly as retrievable as Loved.
- R4 (parent R16): Query-state continuity — search text, active filter, and scroll position preserved across drill-in round trips and restored on Back; not persisted across app relaunch (fresh launch = calm default).
- R5 (parent R17): Catalog states and recovery — four non-populated states with contractual copy: no results (+ [Clear search & filters]), empty catalog ("Nothing here yet" + [Log a pour] + quiet restore deep link to Settings), read error ("Couldn't load your record." + [Try again]); no loading state, no pull-to-refresh.
- R6 (parent R19): Complete, fresh read view — all entry fields displayed, loaded fresh from local store on every open; verdict (icon + word), name, type, origin, logged date, flavor tags, slider values, notes, price paid; identity name never truncates (scales text-3xl → text-2xl); OS font scaling to 130%; slider read mode shows track + dot with endpoint labels, no numeric value; SR announces plain-language position; no network wait, no spinner.
- R7 (parent R20): Sparse-entry rendering — sections render conditionally; absent data = absent section; no empty furniture, no "Add notes!" CTAs; each slider row renders only if it has a value.
- R8 (parent R21): Detail actions (and only these) — Back (context preserved per FR-16); Edit → 4.4 with entry loaded; Share → 4.6 (entry-ID handoff); long-press notes → OS-native copy; chips/sliders non-interactive read mode; re-read + re-render on return from Edit; no delete, no inline editing, no related-entries rail, no external deep links, no other long-press menus.
- R9 (parent R22): Entry-missing handling — missing/corrupt entry raises `ERR_ENTRY_NOT_FOUND` as full-page Quiet Error "This entry can't be found." + Back; never a blank page, never a crash.
- R10 (parent R23): Full editability with field ownership — every entry field editable, pre-filled; page receives entry ID only and loads fresh from store; editable: verdict, name (plain text, no distillery picker), type, origin, flavor tags, sliders, notes (multiline, no placeholder), price paid (free-form currency, empty valid); Logged date read-only; name placeholder type-aware `Untitled {Type}` until touched; clearing to empty valid everywhere; all sections always present (sparse rule inverts).
- R11 (parent R24): Type re-key integrity — changing Spirit Type re-keys origin option set; invalid origin cleared visibly with SR announcement "Origin options changed. Previous origin cleared."; previously unset sliders stay hollow until touched.
- R12 (parent R25): Save semantics — full-width Save never disabled; persists touched fields only (untouched round-trip byte-identical); real save updates Activity Timestamp → entry bumps to top of catalog; confirmation is re-rendered Entry Detail (no toast); no-op save: no writes, no timestamp update, no backup trigger; single-field correction < 15 s.
- R13 (parent R26): Cancel semantics — ✕ or system back: unchanged → instant exit; dirty → one quiet confirm "Discard changes?" (Discard / Keep editing); cancel performs no writes and no timestamp change.
- R14 (parent R27): Edit write-failure handling — save failure raises `ERR_ENTRY_WRITE_FAILED`: "Couldn't save. Your changes are still here." + Try again; changes held in place; entry missing on load → `ERR_ENTRY_NOT_FOUND` per FR-22.
- R15 (parent R28): Interruption safety — rotation, keyboard toggle, and backgrounding preserve dirty state; nothing typed ever lost to a layout event; focused field scrolls above keyboard; Save stays pinned.

## Constraints

Preserve the initiative's privacy, offline operation, accessibility and data integrity requirements. Keep test evidence separate from release authorization.

## Done when

- Activity-Ordered Catalog Listing meets the acceptance criteria in ticket 1.
- Live Local Search meets the acceptance criteria in ticket 2.
- Verdict Filter meets the acceptance criteria in ticket 3.
- Query-State Continuity & Catalog States meets the acceptance criteria in ticket 4.
- Entry Detail — Complete Fresh Read View meets the acceptance criteria in ticket 5.
- Detail Actions & Entry-Missing Handling meets the acceptance criteria in ticket 6.
- Edit Entry — Full Editability & Type Re-Key meets the acceptance criteria in ticket 7.
- Edit Save/Cancel Semantics, Failure & Interruption Safety meets the acceptance criteria in ticket 8.

## Boundaries

Current Android distribution is restricted to invited friends through supervised Google Play Closed testing (Alpha). Historical references to Internal testing are superseded. No release, audience expansion or iPhone work follows from this migration.

## References

- Parent — `_bmad-output/initiative-forgetfuldrinker/initiative-forgetfuldrinker.md`
- Scope and original criteria — `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Epic 4

## Notes

Retrospective optional.
