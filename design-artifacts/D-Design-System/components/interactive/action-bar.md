# Component: Action Bar

**Extracted:** 2026-07-31 (first use — pattern born here, documented at birth because it is pinned chrome)
**First use:** [2.2 Entry Detail](../../../C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md) — Share · Edit
**Category:** interactive

---

## What It Is

A pinned bottom bar carrying a drill-in page's calm actions. Born from the drill-in chrome decision (2.2 wireframe): the global bottom bar (Catalog · ＋Log · Palate) is home-level navigation and **hides on drill-in pages**; the action bar replaces it so page actions stay in the thumb zone without competing with global navigation.

## Behaviors

| Rule | Spec |
|------|------|
| Position | Pinned bottom, height 56dp + safe-area inset |
| Capacity | 1–3 actions; two is the calm default (2.2: Share · Edit); one is valid when the page has a single true action (2.3: Save, full-width — Cancel lives in the header as chrome, not an action). Never scrollable, never overflow-menued in v1 |
| Action styling | Equal-width buttons, `text-md`, icon + label; **calm styling** — not primary-filled (the page's content is the hero, not its actions) |
| Labels | Single verbs; icons never replace text (labels remain visible at all widths) |
| Hairline | Content-to-bar boundary is a hairline separator, flush (per space-zero pattern — pinned bars are chrome, not content) |

## Relationship to global chrome

| Context | Bottom chrome |
|---|---|
| Home-level pages (2.1, 3.1) | Global bottom bar: Catalog · ＋Log · Palate |
| Drill-in pages (2.2, 2.3, 4.1) | Contextual action bar; back lives top-left in the header |

## Usage

| Page | Object ID | Actions |
|------|-----------|---------|
| 2.2 Entry Detail | `entry-detail-share`, `entry-detail-edit` | Share · Edit |
| 2.3 Edit Entry | `edit-entry-save` | Save (full-width, never disabled — save-with-no-changes is a harmless no-op; a disabled-until-dirty button teaches doubt) |
| 4.1 Share-Out Flow | `share-out-share-button` | ↑ Share… (full-width, never disabled — a composed payload always exists; share never blocks) |

---

_Component documented per WDS design system rules — born from a real page, will accumulate usages (3.1, 4.1 flagged)._
