# Component: Verdict Selector

**Extracted:** 2026-07-31 (second use — per the extraction rule)
**First use:** [1.1 Log Flow](../../../C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md) — pinned verdict bar (capture; the save action)
**Second use:** [2.3 Edit Entry](../../../C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md) — in-flow selector (edit mode)
**Category:** interactive

---

## What It Is

The four-point even verdict scale — 👎 Disliked · 😐 Fine · 👍 Liked · ⭐ Loved. Exists because of driving force #4 (blind re-buying): each value maps to a recall-time action (never again / wouldn't seek out / would buy / would evangelize), so the verdict is the entry's single most-loaded fact. "Fine" is the founder-identified middle: OK, but wouldn't seek it again.

## Locked vocabulary

| Value | Icon | Word | Recall-time action |
|-------|------|------|--------------------|
| Disliked | 👎 | Disliked | Never again |
| Fine | 😐 | Fine | OK; wouldn't seek out |
| Liked | 👍 | Liked | Would buy again |
| Loved | ⭐ | Loved | Would evangelize |

Vocabulary and icons are **locked across the product** — capture (1.1), filter (2.1), display (2.2), edit (2.3). Never icon-only: the word always carries the meaning.

## Behaviors (one component, three contexts)

| Context | Placement | Semantics |
|---------|-----------|-----------|
| **capture** (1.1) | Pinned bottom bar | Selecting a verdict **is** the save action — verdict selection and commit are one gesture |
| **filter** (2.1) | Pinned search/filter unit | Chip-group single-select with "All" default (see `chip-group.md`) |
| **edit** (2.3) | In-flow, first editable block | Pre-selected at recorded value; single tap changes; independent of Save (the page's pinned bar holds Save alone) |

## States

| State | Appearance |
|-------|------------|
| default | Outlined options with icon + word |
| selected | Filled + icon + word (never color alone) |
| pressed | Brief press feedback |

## Content Rules

- Even 4-point scale — no neutral middle that hides opinion; "Fine" earns its place as an *actionable* middle
- Words are fixed: Disliked · Fine · Liked · Loved — byte-identical on every page
- Touch targets ≥ platform minimums (HIG 44pt / Material 48dp) per option
- Screen reader announces value + word + role ("Loved, selected, button" / in 2.2 read context: word as text)

## Usage

| Page | Object ID | Context |
|------|-----------|---------|
| 1.1 Log Flow | `log-flow-verdict-bar` (4 option objects) | capture (save gesture) |
| 2.1 Home / Catalog | `home-catalog-verdict-filter` | filter (via chip group, "All" default) |
| 2.2 Entry Detail | `entry-detail-verdict-icon` + `entry-detail-verdict-word` | display (read; part of identity block) |
| 2.3 Edit Entry | `edit-entry-verdict-selector` | edit (in-flow, pre-selected) |

---

_Component documented per WDS design system rules — extracted on second interactive use; display context (2.2) listed for completeness._
