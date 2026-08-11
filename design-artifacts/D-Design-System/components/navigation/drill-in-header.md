# Component: Drill-in Header (back-only top chrome)

**Extracted:** 2026-08-01 (third use — overdue per the second-use rule; flagged at 4.1 specification)
**First use:** [2.2 Entry Detail](../../../C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md) — ← back, no title
**Second use:** [2.3 Edit Entry](../../../C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md) — ✕ cancel
**Third use:** [4.1 Share-Out Flow](../../../C-UX-Scenarios/04-drew-shares-frida-acts/4.1-share-out-flow/4.1-share-out-flow.md) — ← back + "Share" title
**Category:** navigation

---

## What It Is

The pinned top chrome for drill-in pages: exactly one leading exit action, an optional quiet title, nothing else. Exists so drill-in surfaces share one calm frame that never competes with the content — the counterpart of `global-header.md`, which serves home-level pages only.

## Rules

| Rule | Spec |
|------|------|
| Position | Pinned top, height 56dp; hairline separator to content (space-zero pattern — chrome, not content) |
| Exit action | Exactly one, leading left: ← (read-context back) or ✕ (edit-context cancel); ≥44×44dp touch target, `space-md` inset; SR label always present |
| Title | Optional, `text-lg` semibold quiet-chrome treatment (2.2: none — the content is the title; 4.1: "Share") |
| Actions | Never more than the single exit action — no trailing actions, no menus |
| Home-level contrast | Home-level pages do NOT use this component — they use `global-header.md` + `bottom-bar.md` |

## Usage

| Page | Object IDs | Exit action | Title |
|------|-----------|-------------|-------|
| 2.2 Entry Detail | `entry-detail-back` | ← → parent (state preserved) | none |
| 2.3 Edit Entry | `edit-entry-cancel` | ✕ → discard-check or instant exit | none |
| 4.1 Share-Out Flow | `share-out-header` / `share-out-back` / `share-out-title` | ← → 2.2 | "Share" |

---

_Extracted from real usage, not invented._
