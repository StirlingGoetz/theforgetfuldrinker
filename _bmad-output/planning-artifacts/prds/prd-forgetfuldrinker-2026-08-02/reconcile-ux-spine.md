# Reconciliation Report — UX Spine (DESIGN.md + EXPERIENCE.md) vs PRD + Addendum

**Input:** `/workspace/_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/DESIGN.md` + `EXPERIENCE.md` (read in full)
**Against:** `prd.md` + `addendum.md` (read in full)
**Date:** 2026-08-02
**Scope note:** Per pipeline ruling, palette/spacing/type token value tables (hub-owned) and the component inventory (routed to addendum §G) are intentionally out of PRD scope and are NOT reported as gaps.

---

## COVERED

The spine's load-bearing rules survived the bridge with high fidelity:

- **Token-only-values rule** — NFR-7 reproduces it nearly verbatim, including the platform-constants carve-out (HIG 44pt, Material 48dp, WCAG 4.5:1, 56dp chrome, 360/480dp breakpoints) and its binding on all BMAD-generated implementation work.
- **Dark baseline + scarce amber** — NFR-7: dark is baseline not variant, no light-mode tokens v1, amber spent only on commitment moments, never decoration. (One clause dropped — see GAPS-G1.)
- **Color never the sole signal** — carried in both DESIGN's standing rules and NFR-12 (✓ chips, hollow↔solid sliders, dimmed disabled).
- **Verdict vocabulary lock** — NFR-8 freezes order (Disliked · Fine · Liked · Loved), icons (👎😐👍⭐), and cross-surface consistency, with founder-level re-decision required. Note: spine names **4 contexts** (capture, filter, display, edit); PRD extends to **6** (adds share artifacts, palate evidence). This is a consistent superset, not a drift — FR-37 (verdict word in artifact line 1) and FR-32 (evidence fractions by verdict set) already depend on the two added contexts. Encoded recall-time meanings and Disliked-first-class are locked in the Glossary.
- **Six error codes + the ERR_SHARE_SEND_FAILED ruling** — NFR-9 table reproduces all six codes with correct surface mappings (spine page IDs → PRD section IDs) and user-facing forms; FR-39 and NFR-9 both state verbatim that `ERR_SHARE_SEND_FAILED` "does not exist and will not" (OS owns send failure). The un-coded catalog read-error notice is acknowledged in NFR-9, matching FR-17.
- **Tone/voice rules** — Zero-nag (NFR-2, FR-34 as sole exception, backup staleness as only passive signal); 5.1 literal-truth copy freeze (NFR-10, FR-45/48 quotes intact); no exclamation marks / no "Oops" / blame-free (§6, NFR-9); honest absence (§6 "Honest about absence", FR-20 sparse rendering).
- **Nav/IA** — FR-18: bottom bar Catalog · ＋Log · Palate, home-level only; ⚙ as **sole door** to Settings, never a tab; launch routing (first-open → log flow; entries → catalog; empty → empty state); drill-in chrome replaces bar on 4.3/4.4/4.6/4.7. Matches spine exactly, including the drill-in page list.
- **Cross-surface behavioral rules** (spine lists 7 interaction patterns): verdict-as-save (FR-8), save-never-blocks (FR-8/FR-25), preview-is-the-promise (FR-38), recompute-on-open (FR-29), quiet errors (Glossary + NFR-2/9), calm chrome (NFR-2/7) — all covered. Single-doorways/parent-agnostic contracts: instantiated per-FR but not stated as a rule (GAPS-G2).
- **Accessibility floor** — NFR-12 covers all six spine bullets (tap minimums, AA pairs, color-never-sole-signal, SR-announced re-keys, one scroll container, disabled/error not color-alone); `color-text-disabled` AA-exempt flag + fallback + OLED-brown risk carried to OQ-2.
- **Performance expectations** — NFR-11 carries all five budgets (cold start <2s, log <60s, 60fps @500+, derivation <100ms, correction <15s).
- **Priorities** — §4 intro maps ⭐P1 = 4.1–4.4, P2 = 4.5/4.6, P3 = 4.7; identical to spine's per-page marks.
- **Per-page substance** — all 7 page summaries' testable content is present: draft byte-for-byte resume (FR-9), notes-in-search ruling (FR-14 + §11 cleared), activity-ordering with immutable displayed date (FR-13/25), query-state continuity rules (FR-16), 2.2 sparse rendering + no-delete (FR-20/21), 2.3's specified-against list verbatim (4.4 Out of Scope), copy parity rule (4.4 + NFR-10), threshold policy PATTERN FLOOR 3 / FULL VIEW 10 (FR-30 + Glossary), evidence-honesty rules incl. "62% is astrology" (FR-32), claim-tap visible-filter contract (FR-33), milestone CTA (FR-34), share templates + anti-fraud + never-disabled share button (FR-36/37/39), campfire backup ruling (FR-43), no-password plain-file rationale verbatim (FR-45), validate-before-touch guarantee (FR-48), exhaustive 5.1 inventory incl. deliberate absences (FR-49).
- **Component inventory + extraction candidates + "check the hub, never invent" rule** — correctly routed to addendum §G per pipeline decision.

---

## GAPS

### G1 — "Never large fills" clause dropped from the amber rule
- **What:** DESIGN.md's scarce-amber rule has three clauses: "selection, a set value, a save. Never decoration, **never large fills**." NFR-7 keeps only "never decoration."
- **Where:** PRD §5 NFR-7 vs DESIGN.md "Visual Identity Direction".
- **Severity:** **Low.** The positive scope ("commitment moments") implicitly bounds fill size, and the hub owns the tokens; but the explicit prohibition was founder-approved standing rule text.
- **Suggested fix:** Append "never large fills" to the NFR-7 amber sentence.

### G2 — "Single doorways + parent-agnostic contracts" not stated as a cross-cutting invariant
- **What:** One of the spine's named interaction patterns: each drill-in page has exactly one entry point, names its handoff contracts (entry-ID-in, re-read-on-return, context preservation), and is parent-agnostic. The PRD instantiates this per-feature (FR-16, FR-21, FR-35) but never states the rule itself, so nothing binds *future* surfaces or prevents a second doorway from being added unknowingly.
- **Where:** PRD §5 (no NFR) vs EXPERIENCE.md "Interaction Patterns" bullet 3.
- **Severity:** **Medium.** Every current instance is covered; the loss is the invariant's forward-binding force — exactly the kind of architectural rule downstream epics need stated once, globally.
- **Suggested fix:** One sentence in NFR-2 or a new short NFR: "Each drill-in page has exactly one entry point; handoffs are named contracts (entry-ID-in, re-read-on-return, context preservation); drill-ins are parent-agnostic."

### G3 — Optical-adjustment rule ("token math, never raw pixels") carried nowhere
- **What:** DESIGN.md's standing spec-authoring convention: when token math is right but the eye disagrees, adjust by `base ± correction` in token terms, annotate the reason, and treat >1-step adjustment as evidence the base token is wrong. Not in PRD, not in addendum, and not purely a "value table" (it's a procedure, so the hub-routing decision doesn't clearly absorb it).
- **Where:** DESIGN.md "Token Scales → Optical adjustments".
- **Severity:** **Low.** Dev-facing convention; its loss invites raw-pixel drift during implementation.
- **Suggested fix:** Add one line to addendum §G (component/design-system conventions) or a sub-clause in NFR-7.

### G4 — 2.3 layout mirrors 2.2's verification order — not stated
- **What:** Spine: Edit Entry's "layout mirrors 2.2's verification order (not 1.1's capture order)." PRD §4.4 specifies pre-fill, field ownership, and save semantics but never the layout-order principle. The copy-parity rule (byte-identical strings) is present; the *order*-parity rule is not.
- **Where:** PRD §4.4 FR-23 vs EXPERIENCE.md §2.3.
- **Severity:** **Low.** Page spec remains acceptance-grade and owns layout, so this is recoverable — but FRs are declared "the testable contract," and a dev reading only the PRD could lay out Edit in capture order.
- **Suggested fix:** Add to FR-23: "Layout and section order mirror Entry Detail's verification order, not the log flow's capture order."

---

## CONTRADICTIONS

### C1 — Palate state count: spine says 5 states, FR-31 says "exactly one of" 4
- **What:** EXPERIENCE.md lists **5 states** for 3.1: full (10+) · emerging (3–9) · near-empty (1–2) · **zero entries (practically unreachable)** · derivation failure. PRD FR-31 ("Four data-driven states") says the page "renders **exactly one of**: Full · Emerging · Near-empty · Derivation failure" — the zero-entries state is silently dropped and the "exactly" wording actively forecloses it.
- **Where:** PRD §4.5 FR-31 vs EXPERIENCE.md §3.1 "States (5)".
- **Severity:** **Medium.** The spine itself calls the state "practically unreachable," so real-world exposure is small — but it *is* reachable in principle (bottom-bar Palate tab before any save), the spine chose to specify it anyway, and the PRD's exclusionary phrasing leaves a dev with no defined render path. Because the WDS page spec wins on conflict, the PRD is simply wrong here.
- **Suggested fix:** Either restore the fifth state in FR-31 ("zero entries — practically unreachable, renders as near-empty minus counts" per the page spec) or record an explicit founder ruling dropping it in §11. Do not leave the silent 5→4 discrepancy.

---

## QUALITATIVE LOSSES

Not testable-rule violations — design *intent* that thinned in transit. Listed for the record; none blocks implementation since page specs remain canonical.

1. **The design metaphor lost its spine.** "The room and the liquid — the pour moment is the design context" (the *reason* dark+amber exists) compresses to a "(bar-room, low-light context)" parenthetical in NFR-7. The rule survives; the generative rationale that would guide a future judgment call does not.
2. **"Derivation you can check, phrased like a friend"** (3.1's soul). FR-32 keeps "checkable" rigorously; "phrased like a friend" has no echo — §6's voice rules cover factual/blame-free but not warmth. Risk: technically honest but clinically cold palate copy passes review.
3. **"Two-tap budget"** (4.1) — the share flow's economy constraint appears nowhere in the PRD. FR-36/38/39 describe mechanics without the budget.
4. **"Status row is the hero of the protected state (zero-tap 'am I protected?')"** (5.1) — FR-49 specifies the row's content and SR announcement; the hero/zero-tap design intent is diluted to inventory.
5. **"The trust model rendered as one calm screen"** (5.1) — partially carried by §4.7's description; "one calm screen" as a design constraint (nothing added, controls never move) survives via FR-47/49 but the framing is gone.
6. **Emerging-state texture** — "not a shrunken Full view" *is* in FR-31 ✓, but "Early signal … 'so far' inside the headline" framing and "patterns vs. tallies visually separated" are reduced to a citation; acceptable since copy lives in page specs, noted for completeness.

---

## VERDICT

The PRD is a high-fidelity bridge. Of the spine's locked vocabulary (verdict, errors, copy freeze), tone rules, IA, accessibility, performance, and priorities: **zero material losses**. One genuine contradiction (C1, palate state count), one medium structural gap (G2, single-doorway invariant), three low gaps (G1, G3, G4), and qualitative thinning consistent with a requirements document's register. All fixes are one-to-three-line edits.
