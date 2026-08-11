# Component: CTA Button (quiet)

**Extracted:** 2026-07-31 (second use — per the extraction rule)
**First use:** [2.1 Home / Catalog](../../../C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md) — empty state "Log a pour"
**Second use:** [3.1 Your Palate](../../../C-UX-Scenarios/03-drew-meets-his-palate/3.1-your-palate/3.1-your-palate.md) — near-empty state "Log a pour"
**Category:** interactive

---

## What It Is

The product's single calm call-to-action, used only in empty/near-empty states where exactly one next action exists. Exists because empty states deserve direction without pressure (zero-nag constitution).

## Rules

| Rule | Spec |
|------|------|
| Copy | One verb phrase ("Log a pour"); no exclamation, no urgency |
| Count | Exactly one **primary** per screen — a second primary means a design error |
| Placement | Empty-state variant: centered, below the empty-state statement. Page-action variant: in-flow, where the action lives |
| Styling | Filled but calm — the page's one emphasized element (Phase 6 owns values); ≥44pt/48dp touch target |
| Context | Two variants — see below |

## Variants

### Empty-state (original)

The page's single invitation when nothing else competes. Populated pages use pinned chrome for navigation-adjacent actions (Share, Edit — see `action-bar.md`).

### Page-action (added 2026-08-01, fifth use: 5.1 Settings / Data)

For populated utility pages where the action **is** the content, not chrome — setup, restore, recovery. Distinguishing test: pinned chrome serves the page's *navigation* (leave, share, edit); a page-action button serves the page's *job*. Pairing: one primary + optional secondary siblings (`space-sm` apart, peer cluster) — secondaries share the anatomy at reduced emphasis; they never compete with the primary because there is only ever one.

## Usage

| Page | Object ID | Copy | Variant | Target |
|------|-----------|------|---------|--------|
| 2.1 Home / Catalog | `home-catalog-empty-state` CTA | "Log a pour" | empty-state | 1.1 |
| 3.1 Your Palate | `palate-log-cta` | "Log a pour" | empty-state | 1.1 |
| 5.1 Settings / Data | `OBJ-5.1-04` | "Choose a backup folder" | page-action primary | OS folder picker |
| 5.1 Settings / Data | `OBJ-5.1-08` | "Export a copy now" | page-action secondary | OS save sheet |
| 5.1 Settings / Data | `OBJ-5.1-09` | "Restore from backup" | page-action secondary (never disabled) | OS document picker |
| 5.1 Settings / Data | `OBJ-5.1-13` | "View my catalog" | page-action primary | 2.1 |
| 5.1 Settings / Data | `OBJ-5.1-15` | "Try another file" | page-action primary | OS document picker |

---

_Extracted from real usage, not invented._
