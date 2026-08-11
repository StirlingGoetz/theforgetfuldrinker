# Component: Bottom Bar (global navigation)

**Extracted:** 2026-07-31 (second use — per the extraction rule; predicted by the 2.1 audit)
**First use:** [2.1 Home / Catalog](../../../C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md)
**Second use:** [3.1 Your Palate](../../../C-UX-Scenarios/03-drew-meets-his-palate/3.1-your-palate/3.1-your-palate.md)
**Category:** navigation

---

## What It Is

The pinned bottom chrome for home-level pages: **Catalog · ＋Log · Palate**, with the center ＋ as the product's engine (BG0). Present only on home-level pages; drill-in pages replace it with a contextual action bar (`../interactive/action-bar.md`).

## Rules

| Rule | Spec |
|------|------|
| Position | Pinned bottom + safe-area inset; hairline separator to content |
| Tabs | Icon + label, always both (icons never replace text); active tab = icon + label + indicator (never color alone) |
| Active-tab tap | Tap-to-top (scrolls the page to its top) |
| Center log button | ＋ — visually prominent center action → 1.1 Log Flow, from any home-level page |
| Visibility | Home-level only (2.1, 3.1). Hidden on drill-in (2.2, 2.3, 4.1) |

## Usage

| Page | Object IDs | Active tab |
|------|-----------|------------|
| 2.1 Home / Catalog | `home-catalog-bottom-bar`, `home-catalog-tab-catalog`, `home-catalog-log-button`, `home-catalog-tab-palate` | Catalog |
| 3.1 Your Palate | `global-bottom-bar`, `global-tab-catalog`, `global-log-button`, `global-tab-palate` | Palate |

**Note for Phase 5:** 3.1's IDs use the `global-*` prefix — the canonical IDs going forward; 2.1's page-prefixed IDs map onto these.

---

_Extracted from real usage, not invented._
