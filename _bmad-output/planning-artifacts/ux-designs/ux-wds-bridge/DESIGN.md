---
status: bridge-complete
updated: 2026-08-02
source: WDS (Whiteport Design Studio) Phases 1–4 — all 7 pages specified and validated (AUDIT-stamped 2026-07-31/08-01)
---

# DESIGN — forgetfuldrinker (WDS Bridge Spine)

> **This is a discovery shim, not the source of truth.** The project's UX was designed via WDS, not bmad-ux. The canonical design artifacts live under `/workspace/design-artifacts/` — the design system hub at `D-Design-System/00-design-system.md` and the 7 validated page specs under `C-UX-Scenarios/`. This spine **distills and links**; it deliberately does not duplicate values, tables, or rules that an authoritative artifact already owns. If anything here conflicts with a WDS artifact, the WDS artifact wins.
>
> **⚠ Read both halves of this spine.** This pair is one contract split in two: [DESIGN.md](DESIGN.md) owns visual identity, tokens, and components; [EXPERIENCE.md](EXPERIENCE.md) owns IA, page states, interactions, accessibility, and journeys. **Any agent reading this file MUST also read [EXPERIENCE.md](EXPERIENCE.md)** — neither half is sufficient alone, and they never contradict (if they appear to, the WDS artifacts are the arbiter).

---

R5 privacy discovery: Settings ABOUT retains its heading/rhythm and single body, then the quiet `Privacy policy →` link before feedback. The exact summary and all 18 policy cells live in `apps/mobile/src/strings/en.ts`; the current summary specifies “plain JSON files”. `/privacy` is outside tabs and consumes back-only DrillInHeader plus one ordinary ScrollView, token typography/spacing, heading roles, OS font scaling and selectable contact. Merged link name equals visible text; both platform target dimensions are ≥44pt/48dp. No new CTA, automatic prompt, store/network/focus work or browser. Hosting copy `docs/privacy-policy.md` matches ordered bytes; `docs/privacy-claims.md` owns source/proof limits and the owner checkpoint after PR751 is in the EXACT actual release candidate. No hosting/Console/inbox/native qualification is implied. Palate sharpening now says “Patterns reflect the pours already in your record.”; internal 3/10 thresholds and other framing remain frozen.

## Visual Identity Direction

Dark-first. The design metaphor is **the room and the liquid**: warm near-black surfaces (`#14100D` base family) form a quiet bar-room stage, and a **single scarce amber accent** (`#E8A33D` family) is spent only on commitment moments — selected chips, set sliders, the save morph. Everything else stays bar-room quiet so amber reads instantly in low light (the pour moment is the design context).

Standing rules (adopted 2026-08-02, founder-approved):

- **Dark is the baseline, not a variant** — no light-mode tokens in v1; token naming leaves room if that changes.
- **Amber is scarce** — selection, a set value, a save. Never decoration, never large fills.
- **Color is never the sole signal** — selected chips carry ✓, sliders differ hollow↔solid, disabled state greys its text.

**Palette token values are owned by the design system hub**, not this file: [D-Design-System/00-design-system.md — Color Tokens](/workspace/design-artifacts/D-Design-System/00-design-system.md) (12 tokens adopted 2026-08-02, all interactive pairs ≥ WCAG AA on the dark baseline; `color-text-disabled` flagged for real-device check with fallback `#7D6F61` recorded). Any future palette refinement (originally slated for Phase 6) lands there, not here.

Reference prototype: [1.1-log-flow-prototype-v1.html](/workspace/design-artifacts/D-Design-System/01-Visual-Design/design-concepts/1.1-log-flow-prototype-v1.html) (interactive 390px, founder-approved without iteration).

Known recorded risk: base may read brown on OLED + night-shift — verify on a real device at build.

---

## Token Scales

Both scales are the WDS default 9-token scales, **adopted 2026-07-31** at the first design session (1.1 Log Flow spec). Full value tables are owned by the design system hub (same file, "Spacing Scale" and "Type Scale" sections) — summarized here:

### Spacing (8px grid, mobile-native)

`space-3xs` (2px) → `space-3xl` (64px), symmetric around **`space-md` = 16px**, the baseline default — page side padding, gaps between paragraphs/fields/list items. Reach for `space-md` first; everything else is relative to it.

### Typography

`text-3xs` (10px) → `text-3xl` (30px), symmetric around **`text-md` = 16px**, the body baseline — also chip text (low-light legibility). Type tokens control visual size only; semantic heading level is a separate, accessibility-driven choice.

### Optical adjustments

When the math is right but the eye disagrees, use token math — `base ± correction` (e.g. `space-lg - space-3xs`) — never raw pixels, and always annotate the reason in the spec. Adjusting by more than one step means the base token is wrong.

### Spacing patterns

Compositional spacing relationships (e.g. `space-zero` hairline flush for pinned chrome and dense list rows; `space-2xl` between read-mode detail sections) accumulate in the hub's **Patterns** section, organized by token value. First use extracts immediately — spacing is relational and universal from day one.

---

## Token-Only-Values Rule

Page specs reference **token names, never raw pixel values**. Raw dp/pt values appear only as **platform constants / accessibility minimums** — Apple HIG 44×44pt, Material 48×48dp, WCAG 4.5:1 contrast, 56dp chrome heights, 360/480dp breakpoints. This is the standing project convention since the 1.1 spec and applies to all BMAD-generated implementation work.

---

## Component Inventory

10 extracted components, each documented in its own design-system file (extracted from real page usage, never designed upfront — second use triggers extraction):

| Component | File | First use | Notes |
|---|---|---|---|
| Chip group (single / adaptive-single / multi / read / edit) | [components/interactive/chip-group.md](/workspace/design-artifacts/D-Design-System/components/interactive/chip-group.md) | 1.1 Log Flow | Five-mode family complete |
| Slider, bipolar (capture / read / edit) | [components/interactive/slider.md](/workspace/design-artifacts/D-Design-System/components/interactive/slider.md) | 1.1 Log Flow | Three-mode family complete |
| Action bar (drill-in bottom chrome, 1–3 actions) | [components/interactive/action-bar.md](/workspace/design-artifacts/D-Design-System/components/interactive/action-bar.md) | 2.2 Entry Detail | Calm styling + icon-with-label rule |
| Verdict selector (capture / filter / display / edit) | [components/interactive/verdict-selector.md](/workspace/design-artifacts/D-Design-System/components/interactive/verdict-selector.md) | 1.1 Log Flow | Locked vocabulary — see EXPERIENCE.md |
| Text field (single-line / multiline / numeric-friendly) | [components/form/text-field.md](/workspace/design-artifacts/D-Design-System/components/form/text-field.md) | 1.1 Log Flow | 3 variants |
| Global header (home-level top chrome; ⚙ sole door to settings) | [components/navigation/global-header.md](/workspace/design-artifacts/D-Design-System/components/navigation/global-header.md) | 2.1 Home / Catalog | Born-global; extracted on 3.1 second use |
| Bottom bar (Catalog · ＋Log · Palate) | [components/navigation/bottom-bar.md](/workspace/design-artifacts/D-Design-System/components/navigation/bottom-bar.md) | 2.1 Home / Catalog | Home-level pages only; hides on drill-in |
| CTA button (empty-state + page-action variants) | [components/interactive/cta-button.md](/workspace/design-artifacts/D-Design-System/components/interactive/cta-button.md) | 2.1 Home / Catalog | Page-action variant born at 5.1 (primary/secondary pairing) |
| Drill-in header (back-only top chrome) | [components/navigation/drill-in-header.md](/workspace/design-artifacts/D-Design-System/components/navigation/drill-in-header.md) | 2.2 Entry Detail | Used by 2.2, 2.3, 4.1, 5.1 |
| Section label (text-xs caps header for a control cluster) | [components/content/section-label.md](/workspace/design-artifacts/D-Design-System/components/content/section-label.md) | 5.1 Settings / Data | Born with two uses on one page |

**Extraction candidates** (first use, awaiting second use — do not build as shared components yet): distillery picker (1.1) · composite entry row (2.1) · claim row (3.1) · radio-row target switch (4.1) · payload preview bubble (4.1) · status row (5.1).

**Rule for BMAD dev work:** check the hub before creating any component; extract from real usage, never invent aspirational components.

---

## Canonical References

- Design system hub (tokens, patterns, component index): [D-Design-System/00-design-system.md](/workspace/design-artifacts/D-Design-System/00-design-system.md)
- Design log (full decision history): [_progress/00-design-log.md](/workspace/design-artifacts/_progress/00-design-log.md)
- Validation report (7/7 audit reports, PASS): [_progress/validation-report.md](/workspace/design-artifacts/_progress/validation-report.md)
- The 7 authoritative page specs: linked per page in [EXPERIENCE.md](EXPERIENCE.md)
