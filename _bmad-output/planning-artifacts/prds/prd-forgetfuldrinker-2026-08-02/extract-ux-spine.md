# Extract — UX Spine (WDS Bridge)

Source: `/workspace/_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/DESIGN.md` + `EXPERIENCE.md` (bridge-complete, updated 2026-08-02). Both files are discovery shims; canonical artifacts live under `/workspace/design-artifacts/` (design system hub `D-Design-System/00-design-system.md`, 7 validated page specs under `C-UX-Scenarios/`). WDS artifacts win on any conflict.

---

## 1. Design tokens policy

- **Token-only-values rule (standing convention since the 1.1 spec, applies to all BMAD-generated implementation work):** page specs reference **token names, never raw pixel values**. Raw dp/pt values appear only as platform constants / accessibility minimums: Apple HIG 44×44pt, Material 48×48dp, WCAG 4.5:1 contrast, 56dp chrome heights, 360/480dp breakpoints.
- **Dark-first, dark is the baseline, not a variant** — no light-mode tokens in v1; token naming leaves room if that changes (founder-approved 2026-08-02).
- Palette: warm near-black base family (`#14100D`) + **single scarce amber accent** (`#E8A33D` family) spent only on commitment moments — selected chips, set sliders, the save morph. Never decoration, never large fills. 12 color tokens adopted 2026-08-02, all interactive pairs ≥ WCAG AA on the dark baseline; `color-text-disabled` is the one AA-exempt token (flagged for real-device check, fallback `#7D6F61` recorded).
- Spacing: WDS default 9-token scale on 8px grid, `space-3xs` (2px) → `space-3xl` (64px), symmetric around **`space-md` = 16px** (page side padding, gaps). Typography: `text-3xs` (10px) → `text-3xl` (30px) around **`text-md` = 16px** body/chip baseline. Type tokens control visual size only; semantic heading level is a separate accessibility-driven choice.
- Optical adjustments use token math (`base ± correction`), never raw pixels, always annotated; adjusting >1 step means the base token is wrong.
- Palette/spacing/type token value tables are owned by the design system hub, not the spine.
- Known recorded risk (NFR-relevant): base may read brown on OLED + night-shift — verify on a real device at build.

## 2. Verdict vocabulary (LOCKED — do not drift)

- **Exactly 4 points, in fixed order: Disliked · Fine · Liked · Loved.** Even scale deliberately forces a lean (no neutral middle). Icons: 👎 😐 👍 ⭐.
- Each verdict encodes a **recall-time action**; Disliked is first-class everywhere ("never again" retrievability; in share artifacts it reads as an avoid-warning).
- Used **identically** in capture (1.1), filter (2.1 icon-only filter row), display (2.2), and edit (2.3) via the verdict selector component (capture / filter / display / edit modes).
- Visual treatment: selected state uses scarce amber accent + ✓ checkmark (color is never the sole signal). On 1.1, **the verdict tap IS the save action** (morphs to ✓ Saved with haptic).
- Lock status: listed under EXPERIENCE.md "Locked Vocabulary (do not drift)" — vocabulary, order, and cross-surface consistency are frozen.

## 3. Error codes (LOCKED — exactly 6, never user-visible)

| Code | Meaning / where |
|---|---|
| `ERR_ENTRY_WRITE_FAILED` | Entry save write failure (1.1 Log Flow, 2.3 Edit Entry) — draft/changes held, retry offered |
| `ERR_ENTRY_NOT_FOUND` | Entry missing/corrupt on load (2.2 Entry Detail, 2.3 Edit Entry) |
| `ERR_PALATE_DERIVE_FAILED` | Palate derivation failure (3.1 Your Palate) |
| `ERR_SHARE_COMPOSE_FAILED` | Share payload compose failure (4.1 Share-Out) |
| `ERR_BACKUP_FAILED` | Automatic backup snapshot failure (5.1) — silent, retried at next save; staleness is the notification |
| `ERR_RESTORE_INVALID` | Restore file failed validation (5.1) — validate-before-touch; current record untouched |

- **Rule:** codes are internal-only; users see plain-language **quiet notices** (full-page or inline) with a recovery action. Never blank pages, never crashes, never toasts as the only confirmation.
- **`ERR_SHARE_SEND_FAILED` explicitly does not exist and will not** — send failure is owned by the OS, outside what the app can know (4.1 non-error ruling).

## 4. Tone & voice (zero-nag implications)

- **No badges, no feeds, no nudges, no push notifications anywhere in the product.** Palate is "the quietest entry in the product — tab-only, no badges, no nudges."
- **5.1 copy freeze rule:** every claim on Settings / Data must remain **literally true** to ship — "We never see it," "collects no data," "anyone who can open that folder can read it." Copy changes on that page require re-verifying literal truth.
- Copy is honest about absence: empty fields render honestly empty, sparse data degrades by silent omission, no fabricated data (unset sliders stay unset).
- Backup honesty: restore requires no password and the copy says so plainly; backup failure is silent (staleness IS the notification) rather than alarming.
- Palate derivation copy: "phrased like a friend," headline sentences not charts, evidence counts inline; only threshold copy may mention is FULL VIEW 10; PATTERN FLOOR 3 is internal-only, never user-facing.
- 4.1 buy-target copy carries succinct anti-fraud sentences.
- Launch: no splash, no gate, no routing magic.

## 5. Navigation / information architecture

- **Bottom bar (persistent, home-level only): Catalog · ＋Log · Palate** — center ＋ is the log action (the product's engine), reachable anywhere the bar is visible. Bottom bar hides on drill-in.
- **Settings is never a tab** — the ⚙ in the global header is the **sole door** to 5.1 Settings / Data.
- **Home-level pages (bottom bar visible):** 2.1 Home / Catalog · 3.1 Your Palate · (1.1 Log Flow entered via ＋ or first launch).
- **Drill-in pages (bottom bar hidden; back-only drill-in header + contextual action bar):** 2.2 Entry Detail · 2.3 Edit Entry · 4.1 Share-Out Flow · 5.1 Settings / Data.
- **Launch routing rule:** first-ever open → 1.1 Log Flow; any open with existing entries → 2.1; empty catalog → 2.1 empty state.
- **Single doorway + parent-agnostic contracts:** each drill-in has exactly one entry point with named handoff contracts (→2.3 entry-ID-in + re-read on return; →4.1 entry ID only).
- Screen inventory (7/7 specified + validated): 1.1 Log Flow ⭐P1 · 2.1 Home/Catalog ⭐P1 · 2.2 Entry Detail ⭐P1 · 2.3 Edit Entry ⭐P1 · 3.1 Your Palate P2 · 4.1 Share-Out Flow P2 · 5.1 Settings/Data P3.

## 6. Cross-surface behavioral rules (global)

- **Save never blocks** — nothing is required anywhere; disabled-until-dirty and validation walls are specified against by name; skipping identity on 1.1 still saves type+origin+date.
- **Verdict-as-save** (1.1): closing gesture of logging is the verdict tap; no separate save button; ✓ Saved morph + haptic.
- **Quiet errors** — full-page or inline quiet notices with recovery action; never blank/crash/toast-only confirmation (2.3 save confirms via re-render of 2.2, no toast).
- **Calm chrome** — pinned header/action-bar chrome flush (`space-zero` hairline); amber scarce.
- **No delete in v1** (2.2): a correctable record is a trustworthy record; Disliked entries must survive.
- **Interruption safety:** 1.1 resumed drafts restore silently; 2.3 mid-edit interruption loses nothing typed.
- **Recompute on open** (3.1): derivation is pure reads-only; no cached claims, no pull-to-refresh.
- **Preview is the promise** (4.1): the "EXACTLY WHAT SENDS:" bubble is byte-identical to what the OS share sheet sends; share button never disabled (disabled-with-reason only for unnamed-entry buy target).
- **Two-tap budget** (4.1); bubble is the only scroll container on that page.
- **Automatic full-snapshot backups after every save** (5.1); restore validate-before-touch guarantees "Your current record was not changed."; restore never hidden or disabled.
- **Accessibility:** tap targets ≥ Apple HIG 44×44pt / Material 48×48dp; all interactive color pairs ≥ WCAG AA on dark baseline; **color never the sole signal** (✓ on selected chips, hollow↔solid sliders, greyed text on disabled); dependent-field re-keys are screen-reader-announced (e.g. type re-key clearing origin); **one scroll container per page** (no nested scroll regions); error/disabled states never carried by color alone.
- **Performance expectations stated:** log capture completes **under 60 seconds** (1.1 budget); catalog rows calm-dense at **500+ entries**; bundled **offline** distillery/brand chip list; query state survives in-app navigation but not relaunch.
- **Motion:** the only specified motion is the save morph (verdict → ✓ Saved); haptic on save.

## 7. Component inventory (10 extracted, each implies FRs)

| Component | Modes/variants | First use |
|---|---|---|
| Chip group | single / adaptive-single / multi / read / edit | 1.1 |
| Slider, bipolar | capture / read / edit (third axis smooth↔punchy) | 1.1 |
| Verdict selector | capture / filter / display / edit (locked vocabulary) | 1.1 |
| Text field | single-line / multiline / numeric-friendly | 1.1 |
| Action bar | drill-in bottom chrome, 1–3 actions, icon-with-label rule | 2.2 |
| Global header | home-level top chrome; ⚙ sole door to settings | 2.1 |
| Bottom bar | Catalog · ＋Log · Palate; home-level only, hides on drill-in | 2.1 |
| CTA button | empty-state + page-action variants (primary/secondary pairing) | 2.1 |
| Drill-in header | back-only top chrome | 2.2 |
| Section label | text-xs caps header for control cluster | 5.1 |

Extraction candidates (first use only — do **not** build as shared yet): distillery picker · composite entry row · claim row · radio-row target switch · payload preview bubble · status row.
**Rule for BMAD dev work:** check the hub before creating any component; extract from real usage, never invent aspirational components.

## 8. Other requirements (FR/NFR rather than visual spec)

- **Offline capability (NFR/FR):** distillery/brand list is bundled and offline; derivation (3.1) is local reads-only; backups are plain local files; "We never see it / collects no data" implies **no telemetry/account/backend** in v1.
- **Data durability (FR):** automatic full-snapshot backup after every save; silent failure with retry at next save; restore validation before touching current record.
- **Edit semantics (FR):** 2.3 has no autosave, no undo, no change-summary; Save never disabled; type re-key visibly clears origin + SR-announces; save bumps entry in 2.1's activity ordering; activity ordering = created-or-last-revised while displayed logged date stays original.
- **Palate thresholds (FR):** PATTERN FLOOR 3 (internal only), FULL VIEW 10 (only user-facing threshold), observations always allowed; one-time 10-entry milestone CTA → 5.1 backup setup (shown once, dismissal = local flag).
- **Share contract (FR):** three full-label targets (tell a friend / find similar / buy this bottle) as payload switch in one compose moment; verdict word in artifact's first sentence; sparse data degrades by silent omission; entry-ID-only doorway from 2.2.
- **Search (FR):** scope = name, type, origin, flavor tags, expression (+notes when editing exists); no-results state has one-tap full recovery.
- **Priorities:** ⭐P1 = 1.1, 2.1, 2.2, 2.3 (engine + record); P2 = 3.1, 4.1; P3 = 5.1.
- **Validation status:** 7/7 page specs AUDIT-stamped PASS (2026-07-31/08-01); 8/8 round-trip contracts verified for Scenario 02.
