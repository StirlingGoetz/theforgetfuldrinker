# Component: Slider (bipolar nudge)

**Extracted:** 2026-07-31 (second use — per the extraction rule)
**First use:** [1.1 Log Flow](../../../C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md) — intensity capture (sweet↔dry, light↔full, smooth↔punchy)
**Second use:** [2.2 Entry Detail](../../../C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md) — read-only intensity rendering
**Category:** interactive

---

## What It Is

A bipolar slider between two plain-language poles — the product's intensity vocabulary. Exists because of driving force #3 (jargon exclusion): "smooth↔punchy" asks a question anyone can answer; "ABV perception index" does not. Thumbs, not typing (driving force #1).

## Behaviors (one component, three modes — family complete)

| Mode | Semantics | Used by |
|------|-----------|---------|
| **capture** | Starts **unset** (hollow track, no dot) — a pre-set value would be a suggestion, and suggestions contaminate honest data. Tap/drag sets the value; re-tap elsewhere nudges it | 1.1 Log Flow |
| **read** | Track + filled dot at recorded value; both endpoint labels visible; **no numeric value** — position only. Non-interactive: no drag handler, no press state, visually distinct from capture (no selection-ring affordance) | 2.2 Entry Detail |
| **edit** | Pre-filled at recorded value, adjustable (capture behavior with a starting value). **Unset stays unset** — if he never answered at capture, the slider renders hollow in edit too; editing must not fabricate data he never gave | 2.3 Edit Entry |

## States (per slider)

| State | Appearance |
|-------|------------|
| unset (capture only) | Hollow track, no dot — "not answered yet" |
| set | Filled dot at position |
| pressed/dragging (capture only) | Dot enlarges slightly; haptic tick optional |
| read mode | Filled dot, static; reduced visual affordance vs. capture |

## Content Rules

- Endpoint labels: **text-sm**, plain-language pole pairs — never numeric scales
- Row height ≥44dp (touch target in capture mode; consistent rhythm in read mode)
- Values are positions, not numbers — **never display percentages or scores**; screen readers announce plain language ("closer to Dry", "midway between Light and Full")
- Value storage: position on the bipolar axis (implementation detail owned by Phase 5; the closed scale keeps BG2 palate views computable)
- Stacked sliders separate by **space-md** (accuracy under thumbs)

## Usage

| Page | Object ID | Mode |
|------|-----------|------|
| 1.1 Log Flow | `log-flow-slider-sweet-dry` | capture |
| 1.1 Log Flow | `log-flow-slider-light-full` | capture |
| 1.1 Log Flow | `log-flow-slider-smooth-punchy` | capture |
| 2.2 Entry Detail | `entry-detail-slider-sweet-dry` | read |
| 2.2 Entry Detail | `entry-detail-slider-light-full` | read |
| 2.2 Entry Detail | `entry-detail-slider-smooth-punchy` | read |
| 2.3 Edit Entry | `edit-entry-slider-sweet-dry` | edit |
| 2.3 Edit Entry | `edit-entry-slider-light-full` | edit |
| 2.3 Edit Entry | `edit-entry-slider-smooth-punchy` | edit |

---

_Component documented per WDS design system rules — extracted from real usage, not invented._
