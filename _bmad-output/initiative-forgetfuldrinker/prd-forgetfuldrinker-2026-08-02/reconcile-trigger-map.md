# Reconciliation Report — Trigger Map (INPUT) vs PRD + Addendum

**Input:** `design-artifacts/B-Trigger-Map/` (00–06, all read in full)
**Against:** `prd-forgetfuldrinker-2026-08-02/prd.md` + `addendum.md` (all read in full)
**Date:** 2026-08-02
**Scope note:** Intentional routings excluded per pipeline decision — persona depth/quotes → addendum §D; scoring matrix → addendum §B; BG0–BG4 numbering; qualitative metrics by founder decision. Not reported as gaps.

---

## COVERED

- **All 5 business goals → success metrics with correct targets.** BG0→SM-1 (<60s, one-handed, low-light, first session — THE ENGINE label preserved); BG1→SM-2 (retrieval by flavor/verdict/name without full-catalog scroll, "Cole-depth is the passing bar"); BG2→SM-3 (recognition at ~10 entries, "a wrong palate view counts as failure"); BG3→SM-4 (both paths — friend artifact AND AI prompt — explicitly required); BG4→SM-5 (qualitative, "observed, not engineered"). Zero-telemetry measurement constraint correctly surfaced as shaping §9.
- **6 ranked driving forces** preserved verbatim and in correct order in addendum §D (friction #1 → fear of loss #2 → jargon #3 → blind re-buying #4 → paywall/noise #5 → vague shares/install pressure/spam #6).
- **Persona JTBD fidelity (Drew):** all 3 wants (sub-minute capture, palate from real history, "what did I love?" + act) and all 3 fears (friction, jargon ignorance — explicit in emotional JTBD, blind re-ordering — "What must I never order again?") represented in §2.1 and encoded in FRs (FR-1/8, FR-6/7, FR-15 verdict symmetry).
- **Persona JTBD fidelity (Cole):** searchable record at depth (UJ-2), recommend-from-record ("not a hunch" + advocacy line verbatim), dominant fear of loss explicit, privacy audit behavior in persona description and NFR-1/13.
- **Persona JTBD fidelity (Frida):** actionable-in-message, zero-install, no-growth-bait all present; "receiving-only / served non-user" framing matches "never installs" exactly (§2.1, §2.2, §7).
- **10/10 features in v1 scope** ("Defer: none" honored; §8 "tiers guide design attention, not scope cuts" matches input's own caveat). Must Have cluster and Consider guardrails correctly tiered in §8.1 and addendum §B.
- **Key insights content:** all 5 Primary Development Focus items, all 5 Critical Success Factors, and all 3 Known Gaps (single-subject evidence → OQ-3; Frida thinnest → OQ-3/OQ-7; adoption signal undefined → SM-5 + §11) are carried. (Note: the input contains no "insights numbered 1–9" — the closest numbered lists are the 5+5+3 above; all accounted for.)
- **Candidate journeys UJ-A..F:** not present in the trigger-map input (journeys originate in Phase 3). PRD UJ-1..6 mirror the C-UX-Scenarios set; UJ-6 correctly encodes the trigger map's 5-step flywheel including "a Frida becomes a Drew" loop closure. No contradiction.
- **Future-phase deferrals** (peat/cask filters, Drive/iCloud APIs, backend sync, web viewer) all present in §8.2 with matching re-entry triggers.
- **Counter-metrics** (SM-C1..C4) faithfully encode the input's anti-bloat/anti-growth-mechanic discipline, including "one share Frida can act on beats ten she can't."

---

## GAPS

| # | What | Where | Severity | Suggested fix |
|---|------|-------|----------|---------------|
| G1 | **Driving-force traceability absent from features.** Input's binding rule: anything downstream "must cite at least one driving force... if a proposed feature serves no force here, it is scope creep." Addendum §D quotes the rule, but no PRD feature/FR cites a driving force — §4 subsections and §8.1 carry only BG codes (BG0–BG4). The rule survives as prose without an enforcement mapping, so a reviewer cannot check any FR against it. | PRD §4, §8.1 vs addendum §D | **Medium** | Add a force citation (e.g. "DF: friction #1, jargon #3") to each §4 subsection header and §8.1 bullet; one line per feature suffices. |
| G2 | **Share-artifact origin missing from locked templates.** Input repeatedly specifies the share carries "name, verdict, flavor tags, **and origin**" (Frida want #1 answer; Cole want #2; 06 CSF "zero-install share artifacts"; 06 Design Implications "self-contained artifact: name, verdict, flavor profile, origin"). PRD FR-37's friend-artifact anatomy (category → identity → experience: verdict intro / distillery+expression / ≤3 tags + slider poles) never mentions origin, and neither AI prompt template includes it — despite Cole's canonical example prompt being region-led ("find similar peated Islay single malts…"). | FR-37 vs 04 §Driving Forces, 03 want #2, 06 | **Medium** | Verify against page spec 4.1 (acceptance-grade source); if origin is in the spec, add it to FR-37's anatomy; if not, founder ruling needed — origin is part of Frida's "actionable" definition in the input. |
| G3 | **Origin pickers tier distortion.** Scored Consider (5) in input and addendum §B, but §8.1 bundles "adaptive origin pickers" inside the Must Have log-flow bullet — the only feature whose §8.1 presentation doesn't match its matrix tier. All 10 are v1 scope, so no scope error; the tier signal ("competence, not excellence") is lost for this one feature. | §8.1 vs addendum §B | **Low** | Give origin pickers their own §8.1 line tagged *[Consider]*, or annotate the log-flow bullet. |
| G4 | **BG timeline attributes dropped.** Input attaches a binding timeline to each objective: BG0 "from first release — a launch property, not an aspiration"; BG1 "emerges as catalog spans weeks"; BG2 "within first month"; BG3 "from first release"; BG4 "post-release." §9 carries none of these (SM-5 keeps "observed, not engineered"; the rest are silent). | §9 vs 01-business-goals.md | **Low** | Add one "Timeline:" line per SM-1..SM-5. |

---

## CONTRADICTIONS

| # | Input says | PRD says | Assessment |
|---|-----------|----------|------------|
| C1 | Backup is "**user-initiated** export to *his* cloud via the OS share sheet" (03, Cole promise #3); 06 MVP list: "Backup — user-initiated export/import through OS document sheets." | FR-42: **automatic** full-snapshot backup after every save, silently, once a folder is configured. | **Resolved by precedence, not a defect.** The automatic model traces to the later-phase campfire ruling (addendum §C: "Backup failure notice… Campfire ruling final"; §11 assumption on "after every save"), and PRD §0 states later-phase validated artifacts win. Flagged only so the divergence from INPUT is on record; no action. |
| C2 | Frida fear #1 answer: "the share carries the actual name, **actual notes**, actual verdict" (04). | FR-37: payloads "**never** contain: tasting notes, price, app name…" | Minor internal tension within the input itself (Frida want #1 and Cole want #2 define the artifact as name/verdict/tags/origin — no notes). The PRD's no-notes rule is consistent with the majority of input statements and with the artifact's plain-text, privacy-minimal design. **Low** — no action unless founder wants notes explicitly reconsidered. |

No contradictions found in: BG targets, ranked-force ordering, verdict philosophy ("never again" first-class ↔ FR-15 verdict symmetry), or flywheel structure.

---

## QUALITATIVE LOSSES

Items whose *functional* content is encoded but whose emotional/aspirational language was dropped by the FR structure. None block implementation; all are candidate one-line additions to addendum §D.

1. **Design Focus Statement (verbatim, Workshop-4-confirmed) — lost entirely.** 00's long-form statement ("Design every flow for the moment of the pour: eliminate friction and jargon… with Cole's fear of loss shaping the catalog and palate view, and Frida's need for a zero-install, actionable share artifact shaping every share-out") appears in neither PRD nor addendum. 06's shorter version is also absent. This was a founder-confirmed artifact, not ambient prose.
2. **One of three Drew target-emotion lines dropped.** 06 Emotional Transformation Goals: "I don't just drink whisky anymore — I know my palate, and it's getting sharper" is missing from addendum §D (the other four of five lines are carried: two Drew lines, Cole's advocacy, Frida's "no app, no catch"; Cole's "Thirty years… findable" landed in PRD §2.1).
3. **Drew's six "key messages" lost.** 02 §"What Drew Needs to See" pairs each surface with an emotional contract ("this app respects your evening from second one"; "you're done before your friends notice you started"; "nothing you taste is ever lost again"; "this is your taste — you built it by drinking"; "your finds travel further than your memory"; "the discipline is the feature"). The store-listing claim behind #6 survives in NFR-13; the message layer does not.
4. **Per-persona success-marker checklists dropped.** Drew's 5 ("logs <60s on first-ever session, no account" …), Cole's 5 ("exports a backup unprompted — the ultimate trust-but-verify gesture"), Frida's 5 ("re-shares onward"; "an install that was offered, never pushed"). §9's BG-level SMs cover the goals but lose persona-grained checks — notably Cole's unprompted-backup-export signal and Frida's onward-re-share signal, which are the sharpest observable forms of SM-5.
5. **Cole's four "Proof of" trust tests reduced.** "Proof of Restraint / Structure / Durability / Focus" (03) — including "the app describes its own boundaries — a product that knows what it isn't" — survives only implicitly via NFR-1/§7. The audit-sequence framing (privacy label → permissions → feature list) is in addendum §D; the four named proofs are not.

---

## Verdict

No critical or high gaps. Two medium gaps (G1 driving-force citations, G2 origin in share templates) are the only items that could affect downstream enforceability or a founder-confirmed requirement; both have one-line fixes. Everything else is low-severity polish or intentional later-phase evolution.
