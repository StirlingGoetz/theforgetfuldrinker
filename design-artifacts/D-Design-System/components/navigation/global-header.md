# Component: Global Header

**Extracted:** 2026-07-31 (second use — per the extraction rule; predicted by the 2.1 audit)
**First use:** [2.1 Home / Catalog](../../../C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md) — title + ⚙ settings
**Second use:** [3.1 Your Palate](../../../C-UX-Scenarios/03-drew-meets-his-palate/3.1-your-palate/3.1-your-palate.md) — title only
**Category:** navigation

---

## What It Is

The pinned top chrome for home-level pages: a quiet title, at most one trailing action. Exists so home-level surfaces share one calm frame while drill-in pages use their own (back-only header + action bar — see `../interactive/action-bar.md`).

## Rules

| Rule | Spec |
|------|------|
| Position | Pinned top, height 56dp; hairline separator to content (space-zero pattern — chrome, not content) |
| Title | Left, `text-lg` semibold (quiet-chrome title treatment) |
| Actions | 0–1 trailing icon action (2.1: ⚙ settings → 5.1; 3.1: none). Never a title + competing actions |
| Drill-in contrast | Drill-in pages do NOT use this component — they use back-only header (2.2, 2.3) |

## Usage

| Page | Object ID | Contents |
|------|-----------|----------|
| 2.1 Home / Catalog | `home-catalog-header` | "Your Record" + ⚙ |
| 3.1 Your Palate | `global-header` / `palate-title` | "Your Palate" |

---

_Extracted from real usage, not invented._
