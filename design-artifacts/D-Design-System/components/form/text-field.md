# Component: Text Field

**Extracted:** 2026-07-31 (second use — per the extraction rule)
**First use:** [1.1 Log Flow](../../../C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md) — optional expression field (single-line)
**Second use:** [2.3 Edit Entry](../../../C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md) — name (single-line), notes (multiline), price (numeric-friendly)
**Category:** form

---

## What It Is

A boxed text input — used sparingly in a tap-first product. Exists for the facts chips can't hold: names, free words, prices. Driving force #1 (friction kills the habit) means text entry is always *optional or pre-filled* — never the required path.

## Variants

| Variant | Behavior | Used by |
|---------|----------|---------|
| **single-line** | One line; return key dismisses | 1.1 expression; 2.3 name |
| **multiline** | Grows with content; author line breaks preserved | 2.3 notes |
| **numeric-friendly** | Numeric-keypad-biased keyboard; free-form currency symbol (no formatting opinions) | 2.3 price |

## Behaviors

| Rule | Spec |
|------|------|
| Boxed boundary | Visible field boundary on the dark baseline — editable must look editable (distinct from read-mode text) |
| Labels, not placeholders | Every field has a persistent visible label; placeholders are hints only, never the label, never required meaning |
| Pre-fill (edit mode) | Loads with the recorded value; clearing to empty is valid where a fallback exists (name → `Untitled {Type}`) |
| No validation gates | Nothing typed can block save in v1 — "correctable includes correctable-to-sparse" |
| State preservation | Rotation, keyboard toggle, backgrounding never discard typed content (dead-notes fear applies mid-edit) |
| Keyboard etiquette | Focused field scrolls into view above the keyboard; multiline may expand to available space |

## States

| State | Appearance |
|-------|------------|
| default (empty) | Boxed, hint placeholder if any |
| pre-filled | Boxed, recorded value present |
| focused | Focus ring / boundary emphasis (styling Phase 6) |
| disabled | Not used in v1 — read-only facts (logged date) render as plain text, not disabled fields |

## Content Rules

- Field text: **text-md** (low-light legibility)
- Placeholders: honest hints (`Untitled {Type}`) or none at all — never prompts that nag ("Add your thoughts…")
- Copy parity: a field's label matches its read-mode label byte-for-byte (`Price paid` on 2.2 = `Price paid` on 2.3)

## Usage

| Page | Object ID | Variant |
|------|-----------|---------|
| 1.1 Log Flow | `log-flow-expression-field` | single-line |
| 2.3 Edit Entry | `edit-entry-name-field` | single-line |
| 2.3 Edit Entry | `edit-entry-notes-field` | multiline |
| 2.3 Edit Entry | `edit-entry-price-field` | numeric-friendly |

---

_Component documented per WDS design system rules — extracted from real usage, not invented._
