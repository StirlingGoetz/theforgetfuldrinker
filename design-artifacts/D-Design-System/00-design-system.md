# Design System: forgetfuldrinker

> Components, tokens, and patterns that grow from actual usage — not upfront planning.

**Created:** 2026-07-28
**Phase:** 7 — Design System (optional)
**Agent:** Freya (Designer)

---

## What Belongs Here

The Design System captures reusable patterns that emerge during UX Design (Phase 4). It is not designed upfront — it crystallizes from real page specifications.

**What goes here:**
- **Design Tokens** — Colors, spacing, typography, shadows
- **Components** — Buttons, inputs, cards, navigation elements
- **Patterns** — Layouts, form structures, content blocks
- **Visual Design** — Mood boards, design concepts, color and typography explorations
- **Assets** — Logos, icons, images, graphics

**What does NOT go here:**
- Page-specific content (that lives in `C-UX-Scenarios/`)
- Business logic or API specs (that's BMM territory)
- Aspirational components nobody uses yet

**When to skip this phase:**
- Using shadcn/ui or Material UI → the library IS your design system
- Simple sites with Tailwind → tokens in `tailwind.config` are enough

**This project:** custom-hybrid library (shadcn/ui web + Uniwind/project-owned native + shared semantic tokens) → design system **enabled**, focused on shared tokens and native components. Finalized outputs land in `docs/design-system/`, `packages/design-tokens/`, `packages/ui-web/`, `packages/ui-native/`.

**Learn more:**
- WDS Course Module 12: Functional Components — Patterns Emerge
- WDS Course Module 13: Design System

---

## Folder Structure

```
D-Design-System/
├── 00-design-system.md          ← This file (hub + guide)
├── 01-Visual-Design/            [Early design exploration]
│   ├── mood-boards/             [Visual inspiration, style exploration]
│   ├── design-concepts/         [NanoBanana outputs, design explorations]
│   ├── color-exploration/       [Color palette experiments]
│   └── typography-tests/        [Font pairing and hierarchy tests]
├── 02-Assets/                   [Final production assets]
│   ├── logos/                   [Brand logos and variations]
│   ├── icons/                   [Icon sets]
│   ├── images/                  [Photography, illustrations]
│   └── graphics/                [Custom graphics and elements]
└── components/                  [Emerges during Phase 4]
    ├── interactive/             [Buttons, toggles, tabs]
    ├── form/                    [Inputs, selects, checkboxes]
    ├── layout/                  [Containers, grids, sections]
    ├── content/                 [Cards, lists, media blocks]
    ├── feedback/                [Alerts, toasts, progress]
    └── navigation/              [Menus, breadcrumbs, links]
```

**01-Visual-Design/** is used early — before or during scenarios — for exploring visual direction. Mood boards, color palettes, typography tests, and AI-generated design concepts live here.

**02-Assets/** holds final, production-ready assets. Logos, icons, images, and graphics that are referenced from page specifications.

**components/** grows organically during Phase 4 as patterns emerge across page specifications.

---

## For Agents

**Workflow:** `skill:wds-7-design-system`
**Agent trigger:** `DS` (Freya)
**Router:** `./resources/wds-7-design-system/design-system-router.md`
**Templates:** `./resources/wds-7-design-system/templates/`
**Guide:** `./resources/agent-guides/freya/design-system.md`

**Before creating any component:**
1. Check if it already exists in the chosen component library
2. Look at actual usage in `C-UX-Scenarios/` page specs — extract, don't invent
3. Load the component template from the workflow templates folder

**File naming:** Number all documents with a two-digit prefix: `01-design-tokens.md`, `02-button.md`, etc. Update the sections below as each file is created.

**Harm:** Designing an abstract component library before any pages exist. Components without real usage are decoration. They waste time and create maintenance burden for patterns nobody needs.

**Help:** Extracting patterns from real page specs. When three pages use similar card layouts, that's a component. The design system documents what emerged, making future pages faster and more consistent.

---

## Spacing Scale

> **Bring your own or use ours.** If your project already has a design system with a spacing scale (Tailwind, Material, Carbon, your own tokens), use that. Map your token names below so page specs reference them consistently. If you don't have one yet, WDS provides a default 9-token scale to get started.

### Option A: Use your existing design system

Replace the table below with your system's spacing tokens. Any naming convention works — numbered (`spacing-4`), t-shirt (`sm`/`md`/`lg`), or your own. The only rule: page specs reference token names, never raw pixel values.

### Option B: WDS default scale — **ADOPTED 2026-07-31 (values set at first design session, 1.1 Log Flow spec)**

Nine tokens, symmetric around `space-md` (the baseline). 8px grid, mobile-native.

`space-md` is to spacing what `text-md` is to typography — the default you reach for first. It's the gap between paragraphs, between form fields, between list items. Everything else is relative to it: `space-sm` is tighter, `space-lg` is more generous.

| Token | Value | Use |
|-------|-------|-----|
| space-3xs | 2px | Hairline gaps (icon-to-label, inline elements) |
| space-2xs | 4px | Minimal spacing (badge padding, tight lists) |
| space-xs | 8px | Tight spacing (within compact groups, chip wrap gaps) |
| space-sm | 12px | Small gaps (between related elements, label → control) |
| **space-md** | **16px** | **Default element spacing (the baseline)** — page side padding |
| space-lg | 24px | Comfortable spacing (card padding, form fields) |
| space-xl | 32px | Section padding / form-section boundaries |
| space-2xl | 48px | Section gaps |
| space-3xl | 64px | Page-level breathing room |

### Optical adjustments

Sometimes the math is right but the eye says it's wrong. A circular image leaves white corners, a light element on a light background looks more spaced than it is. When this happens, use token math — not raw pixels:

```
space-lg - space-3xs    → "standard spacing, pulled in by a hairline"
space-xl + space-2xs    → "section padding, nudged out slightly"
```

In page specs, always annotate why:

| Padding top | **space-lg - space-3xs** (optical: circular image adds perceived whitespace) |

**Rules:**
- Adjustments always use token math: `base ± correction`
- Always annotate the reason — future readers need to know this wasn't a mistake
- If adjusting by more than one step, the base token is probably wrong — reconsider

In CSS: `calc(var(--space-lg) - var(--space-3xs))`

<!--
  space-md is typically 16px (on an 8px grid) or 12px (on a 4px grid) — the most common
  default spacing on the web. Same ballpark as body text size, which is not a coincidence.

  The pixel values are yours to define. Common starting points:
  2/4/8/12/16/24/32/48/64 (8px grid) or 4/6/12/16/24/32/48/72.
  You can adjust later — specs stay valid because they reference names, not numbers.
-->

---

## Type Scale

> **Bring your own or use ours.** Same principle as spacing — if your project has a type system, map it here. If not, use the WDS default.

The type scale controls **visual size** — how big text looks. This is separate from semantic level (H1, H2, p) which controls **document structure**. An H2 in a sidebar might be `text-sm`. A tagline might be a `<p>` at `text-2xl`. The semantic level is for accessibility and SEO; the type token is for visual hierarchy.

Headings can have different typefaces, weights, and styles on different pages. A landing page H1 might be a serif display font at `text-3xl` italic. An admin page H1 might be clean sans-serif at `text-lg` medium. Each page spec declares its own typographic treatment — the type scale provides the shared sizing vocabulary.

### Option A: Use your existing type system

Replace the table below with your system's type tokens.

### Option B: WDS default scale — **ADOPTED 2026-07-31 (values set at first design session, 1.1 Log Flow spec)**

Nine tokens, symmetric around `text-md` (body text).

| Token | Value | Use |
|-------|-------|-----|
| text-3xs | 10px | Fine print, legal text |
| text-2xs | 11px | Metadata, timestamps |
| text-xs | 12px | Captions, helper text |
| text-sm | 14px | Labels, secondary text (slider poles, verdict labels) |
| **text-md** | **16px** | **Body text (the baseline)** — chip text (low-light legibility) |
| text-lg | 18px | Emphasis, section labels, quiet screen titles |
| text-xl | 20px | Subheadings |
| text-2xl | 24px | Section titles, display text |
| text-3xl | 30px | Hero headings, page titles |

<!--
  text-md (body text) is typically 16px or 14px — the most common baseline on the web.
  Common starting points: 11/12/13/14/16/18/20/24/32 or 10/11/12/14/16/18/22/30/40.
  Line heights should align to your spacing grid for vertical rhythm.
-->

---

## Tokens

### Color Tokens — **ADOPTED 2026-08-02** (visual design session, 1.1 Log Flow HTML prototype, founder-approved)

Dark-first palette. The metaphor: **the room** (warm near-black surfaces) and **the liquid** (one amber accent, spent only on commitment moments — selected chips, set sliders, the save morph). Everything else stays bar-room quiet so amber reads instantly in low light.

Prototype: [01-Visual-Design/design-concepts/1.1-log-flow-prototype-v1.html](01-Visual-Design/design-concepts/1.1-log-flow-prototype-v1.html)

| Token | Value | Role | Contrast |
|-------|-------|------|----------|
| `color-bg-base` | #14100D | Page background — warm near-black | — |
| `color-bg-surface` | #1E1813 | Fields, sheets | — |
| `color-bg-raised` | #26201A | Picker sheet, dialogs | — |
| `color-border-hairline` | #2E2620 | Pinned-chrome separators, field borders | — |
| `color-text-primary` | #F2EAE0 | Warm off-white | ~14:1 on base ✅ AA |
| `color-text-muted` | #A89884 | Placeholders, hints (never sole carrier of meaning) | ~7:1 on base ✅ AA |
| `color-text-disabled` | #6B5F53 | Disabled labels (non-interactive signal only; AA-exempt) | ~3.2:1 — monitor on real devices; bump toward #7D6F61 if too faint in dim light |
| `color-accent` | #E8A33D | Amber — selected chips, set sliders, save morph ONLY | ~8:1 on base ✅ AA |
| `color-accent-press` | #C9852A | Pressed state on amber affordances | — |
| `color-on-accent` | #1A1208 | Text/glyphs on amber | ~8:1 ✅ AA |
| `color-track-dim` | #3A302A | Unset slider tracks, unselected chip borders | — |
| `color-error` | #D97B6C | Quiet red — error notices, never sole signal | ~4.6:1 on base ✅ AA |

**Usage rules:**
- **Amber is scarce.** It appears only when the user commits — selection, a set value, a save. Never decoration, never large fills.
- **Color is never the sole signal** — selected chips carry ✓, sliders differ hollow↔solid, disabled greys its text (accessibility rule from 1.1 spec, applies globally).
- **Dark is the baseline, not a variant** — no light-mode tokens in v1; token naming leaves room if that changes.
- **Known risk:** `color-bg-base` may read brown on OLED with night-shift; verify on a real device during build.

_Shadows and borders beyond the hairline: none yet — the palette is intentionally flat. Add here only when a page spec needs them._

---

## Patterns

<!--
  Patterns are organized BY the spacing, not by object pairs.
  Each spacing value/composition accumulates a list of where it's used.

  When the designer says "more space here", the agent fixes it, reflects
  what it learned, and adds the situation to the relevant pattern below.

  The agent does NOT ask "why?" — it observes and reflects:
  "Got it — large image above a card row needs extra room. I'll remember that."

  EXTRACTION RULES — objects vs spacing:
  - Objects: first use stays in the page spec. Second use → extract here.
  - Spacing: first use → immediately extract here. No waiting.
  Spacing is relational — a decision about two object types is universal from day one.

  CONTEXT RULE: Entries are context-free by default (universal).
  Add context only when the same object pair needs DIFFERENT spacing
  in different situations. When that happens, BOTH entries get context
  so you can tell them apart. Before the first violation, keep it clean.
-->

Spacing objects are first-class — they have IDs in page specs (e.g., `hem-v-space-xl`) and live here organized by value. Each spacing value accumulates the situations where it's used. The list grows from real design decisions.

_Extracted from 1.1 Log Flow spec (2026-07-31) — first uses:_

### space-xl
| Above | Below | Why |
|-------|-------|-----|
| Form section | Form section | Each section must scan as ONE unit in low light — generous boundaries, tight interiors |

### space-2xl
| Above | Below | Why |
|-------|-------|-----|
| Detail section | Detail section | Read-mode evidence blocks (chips / sliders / notes / details) separate more generously than capture-mode form sections — scanning a record, not filling a form (2.2) |

### space-md
| Above | Below | Why |
|-------|-------|-----|
| Screen edge (h) | Content | 16px side padding keeps thumb-reach edge zones usable |
| Slider | Slider (stack) | Stacked nudge controls need clear separation for accuracy |

### space-sm
| Above | Below | Why |
|-------|-------|-----|
| Section label | Its control | Label and control read as a pair |
| Search field | Its filter row | Search + filter read as ONE control unit — tightening is a continuation, not a new section (2.1) |

### space-xs
| Above | Below | Why |
|-------|-------|-----|
| Chip | Chip (wrap, h/v) | Tight enough to scan as a set, fat enough to avoid mis-taps |

### space-zero (hairline separator, flush)
| Above | Below | Why |
|-------|-------|-----|
| Pinned chrome (header) | Scroll content | Chrome forms one unit with the screen edge; hairline alone marks the boundary |
| Scroll content | Pinned chrome (action bar) | Mirrors header treatment — pinned bars are chrome, not content |
| List row | List row | Dense, calm lists at 500+ entries — card chrome per row is visual noise (2.1; supersedes wireframe's boxed-row markers) |

<!--
  Example format (delete when real patterns emerge):

  ### space-sm
  | Above | Below | Why |
  |-------|-------|-----|
  | Heading | Subheading | Tight pair — always read together |
  | Icon | Label (inside button) | Compact inline group |

  ### space-lg
  | Above | Below | Why |
  |-------|-------|-----|
  | Card | Card (grid gap) | Comfortable breathing room |
  | Image | Caption | Standard image-to-text |

  ### space-zero
  | Above | Below | Why |
  |-------|-------|-----|
  | Header | Service menu | One continuous nav unit |
  | Icon bar | Section below | Flush — belongs to the section above |

  ### v-separator-2xl
  | Above | Below | Why |
  |-------|-------|-----|
  | About preview | Trust cards | Gray line, equal space above/below |
-->

---

## Components

_Components documented as patterns emerge across scenarios (extracted on second use):_

| Component | File | First use | Extracted |
|-----------|------|-----------|-----------|
| Chip group (single / adaptive-single / multi / read / edit) | [components/interactive/chip-group.md](components/interactive/chip-group.md) | 1.1 Log Flow | 2026-07-31 (second use: 2.1 verdict filter); read mode 2026-07-31 (2.2); edit mode 2026-07-31 (2.3) |
| Slider, bipolar (capture / read / edit — family complete) | [components/interactive/slider.md](components/interactive/slider.md) | 1.1 Log Flow | 2026-07-31 (second use: 2.2 read mode); edit mode 2026-07-31 (2.3) |
| Action bar (drill-in bottom chrome; 1–3 actions) | [components/interactive/action-bar.md](components/interactive/action-bar.md) | 2.2 Entry Detail | 2026-07-31 (documented at birth — pinned chrome); single-action variant 2026-07-31 (2.3) |
| Verdict selector (capture / filter / display / edit; locked vocabulary) | [components/interactive/verdict-selector.md](components/interactive/verdict-selector.md) | 1.1 Log Flow | 2026-07-31 (second interactive use: 2.3) |
| Text field (single-line / multiline / numeric-friendly) | [components/form/text-field.md](components/form/text-field.md) | 1.1 Log Flow | 2026-07-31 (second use: 2.3) |
| Global header (home-level top chrome) | [components/navigation/global-header.md](components/navigation/global-header.md) | 2.1 Home / Catalog | 2026-07-31 (second use: 3.1) |
| Bottom bar (Catalog · ＋Log · Palate; home-level only) | [components/navigation/bottom-bar.md](components/navigation/bottom-bar.md) | 2.1 Home / Catalog | 2026-07-31 (second use: 3.1) |
| CTA button (empty-state + page-action variants) | [components/interactive/cta-button.md](components/interactive/cta-button.md) | 2.1 Home / Catalog | 2026-07-31 (second use: 3.1); page-action variant 2026-08-01 (5.1 — primary/secondary pairing for populated utility pages) |
| Drill-in header (back-only top chrome) | [components/navigation/drill-in-header.md](components/navigation/drill-in-header.md) | 2.2 Entry Detail | 2026-08-01 (third use: 4.1 — overdue extraction flagged at 4.1 specification); also 5.1 |
| Section label (text-xs caps, header for a control cluster) | [components/content/section-label.md](components/content/section-label.md) | 5.1 Settings / Data | 2026-08-01 (born with two uses on one page — AUTOMATIC BACKUP / EXPORT / RESTORE) |

**Extraction candidates (first use, awaiting second use):** distillery picker (1.1 — not reused in 2.3 edit, plain name field instead) · composite entry row (2.1) · claim row (3.1 — the palate page's signature object) · radio-row target switch (4.1 — three-peer selector) · payload preview bubble (4.1) · status row (5.1 — ✓ + timestamp + location readout; strong candidate for any future status surface)

---

_Created using Whiteport Design Studio (WDS) methodology_
