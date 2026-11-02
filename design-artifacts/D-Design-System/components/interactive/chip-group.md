# Component: Chip Group

**Extracted:** 2026-07-31 (second use — per the extraction rule)
**First use:** [1.1 Log Flow](../../../C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md) — type / origin / flavor chips
**Second use:** [2.1 Home / Catalog](../../../C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md) — verdict filter
**Category:** interactive

---

## What It Is

A wrapping row of tap-to-select chips — the product's primary input mechanism. Exists because of driving force #1 (friction kills the habit) and #3 (jargon exclusion): users tap what applies; they never have to type or know the right word.

## Behaviors (one component, five modes)

| Mode | Semantics | Used by |
|------|-----------|---------|
| **single-select** | Tap selects; re-tap deselects; selecting one clears the others | 1.1 type chips |
| **adaptive single-select** | Single-select whose option set is keyed to another field's value; supports disabled (dimmed, untappable) until a precondition is met | 1.1 origin chips (keyed to type); 2.3 origin chips (edit mode) |
| **multi-select** | Tap toggles; no selection limit | 1.1 flavor chips; 2.3 flavor chips (edit mode) — both flavor rows superseded 2026-10-31 by the page-local `FlavorPicker` (`apps/mobile/src/log/flavor-picker.tsx`); 2.1 verdict filter is single-select with an "All" default member |
| **read** | Recorded values render as filled chips; **non-interactive** — no press state, no hover affordance, no selection-ring affordance (visually distinct from capture so nothing looks tappable that isn't). Screen reader announces as a grouped list, not buttons | 2.2 flavor chips |
| **edit** | Interactive with values **pre-selected** from the record — the modes above with initial state filled. Selection affordances present (it must read as editable, unlike read mode). Adaptive re-keying clears invalid selections **visibly** (selection lifts in view, announced to SR), never silently | 2.3 type / origin / flavor chips (flavor superseded 2026-10-31 by the page-local `FlavorPicker`) |

## States (per chip)

| State | Appearance |
|-------|------------|
| default | outlined chip |
| pressed | brief press feedback (interactive modes only) |
| selected | filled + **checkmark glyph** (never color alone) |
| read mode | filled, static, no checkmark glyph (nothing was "selected" on this screen — it was recorded earlier) |
| disabled | dimmed including label text (adaptive mode precondition unmet) |

## Content Rules

- Chip text: **text-md, medium** — sized for low-light legibility
- Labels are plain language — the vocabulary teaches without testing
- Chips may be icon-only **only when the icon language was learned elsewhere in the product** (e.g. verdict icons learned at 1.1's save bar); icon-only chips carry full screen-reader labels
- Wrap gap: **space-xs** (h/v); tap targets meet platform minimums (HIG 44pt / Material 48dp)
- Closed vocabularies only (no free-text chip creation) — keeps derived views (BG2 palate) computable

## Usage

| Page | Object ID | Mode |
|------|-----------|------|
| 1.1 Log Flow | `log-flow-type-chips` | single-select |
| 1.1 Log Flow | `log-flow-origin-chips` | adaptive single-select |
| 1.1 Log Flow | `log-flow-flavor-chips` | multi-select (superseded 2026-10-31: the capture flavor control is the page-local `FlavorPicker` in `apps/mobile/src/log/flavor-picker.tsx` — the testID rides the picker root; ChipGroup remains for type/origin) |
| 2.1 Home / Catalog | `home-catalog-verdict-filter` | single-select (with "All") |
| 2.2 Entry Detail | `entry-detail-flavor-chips` | read |
| 2.3 Edit Entry | `edit-entry-type-chips` | edit (single-select) |
| 2.3 Edit Entry | `edit-entry-origin-chips` | edit (adaptive single-select) |
| 2.3 Edit Entry | `edit-entry-flavor-chips` | edit (multi-select) (superseded 2026-10-31: the edit flavor control is the page-local `FlavorPicker` in `apps/mobile/src/log/flavor-picker.tsx` — the selection rides the picker's props; ChipGroup remains for type/origin) |

---

_Component documented per WDS design system rules — extracted from real usage, not invented._
