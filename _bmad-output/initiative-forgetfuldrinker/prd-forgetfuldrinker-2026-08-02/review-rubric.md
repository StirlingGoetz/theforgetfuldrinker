# PRD Quality Review — The Forgetful Drinker

- **PRD:** `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md` (+ `addendum.md`)
- **Rubric:** `.agents/skills/bmad-prd/assets/prd-validation-checklist.md`
- **Reviewer:** rubric-walker (Reviewer Gate, Validate intent)

## Overall verdict

This is a genuinely decision-grade bridge PRD: the refusals are load-bearing and named as such, trade-offs carry their from→to history (addendum §C), open questions are bounded with owners and revisit triggers, and nearly every FR ships with testable consequences plus a cited acceptance-grade page spec. What is at risk is precision, not substance: a state-count contradiction inside FR-31, an Assumptions Index that never round-trips (§0 promises inline `[ASSUMPTION]` tags that do not exist anywhere outside §11), and a handful of unbounded "instant" performance claims that escape NFR-11's otherwise tight budgets. None of these blocks build; all are cheap fixes on a launch-stakes contract that should be exact.

## Decision-readiness — strong

Decisions are stated as decisions with their forfeits attached. FR-45 records the no-password backup ruling with its reasoning ("restoration that succeeds beats encryption that locks out its owner", line 569); NFR-1 declares telemetry "a product feature, not an oversight" with an explicit re-entry bar (line 609); NFR-9 declares `ERR_SHARE_SEND_FAILED` nonexistent "and will not" (line 652); addendum §C tabulates sixteen from→to reversals. Trade-offs are not smoothed: "a wrong palate view is worse than none" (line 414), "Emerging is not a shrunken Full view" (line 441), "5-of-8 is checkable, 62% is astrology" (line 449).

The Open Questions are actually open — OQ-4 admits persisted-folder permissions are "implementation-critical and unproven" and names it "the riskiest technical area in v1" (line 756); OQ-3 admits two of three personas are inferred (line 755). Each has an owner and a revisit trigger. The rubric's `[NOTE FOR PM]` mechanism is absent, but founder rulings play that role explicitly ("founder ruling 2026-08-02", lines 117, 271; §11 "Cleared by Stirling"), which is the correct substitution for a solo-founder product — noting the tension to a PM would be theater here.

### Findings
- None.

## Substance over theater — strong

Three personas, each load-bearing: Drew's moment-of-the-pour drives the log flow (§4.1), Cole's fear of loss drives catalog depth and backup (§4.2, §4.7), Frida's zero-install constraint "disciplines all share design" (§4.6, addendum §D). No persona exists as decoration, and §2.2's non-user list does real scoping work. The Vision (§1) could not swap into another PRD — "the moat is what the product declines to do" (line 31) is a specific, checkable bet tied to the store-listing claim "collects no data." NFRs are product-specific with verbatim constitution quotes and product thresholds (NFR-11 names five numeric budgets, line 660); there is no "scalable/secure/reliable" boilerplate. The differentiation section is earned by Discovery, not template-filling — the refusals reappear as §7 Non-Goals and SM-C4.

### Findings
- None.

## Strategic coherence — strong

The thesis is stated and bet on: discipline as differentiator, organic adoption as "the only growth channel the product has or wants" (UJ-6, line 105). Prioritization follows the thesis — ⭐P1 is engine + record (4.1–4.4), the flywheel inputs; tiers come from scored persona impact (addendum §B) and are explicitly "design attention, not scope cuts" (line 704). Success metrics validate the thesis rather than activity: SM-2's passing bar is "Cole-depth" retrieval, not catalog size; SM-5's organic-adoption signal is the named gate for the sync re-entry decision (§8.2, line 720). Four counter-metrics (SM-C1–C4) each name what they counterbalance. MVP scope kind is coherent experience/product scope with matching logic.

### Findings
- **low** Backup/restore has no validating SM despite being named the riskiest v1 area (§9; OQ-4 line 756; FR-41…FR-49) — SM-5's "Cole exports a backup unprompted" (line 742) is an incidental marker, not a validation of restore correctness; the riskiest technical surface (OQ-4) is the one with no success-metric coverage. *Fix:* add a secondary SM (e.g., "restore succeeds in a real lost-phone drill on both platforms") or extend SM-2's measurement note to cover a restore drill; or state explicitly why 4.7 needs none.

## Done-ness clarity — adequate

The dominant pattern is excellent: 47 of 49 FRs carry a "Consequences (testable)" list of verifiable conditions, and vague-language discipline is mostly held ("no spinner," "never a toast," "byte-identical," atomic writes, exact counts). The page-spec citation per feature (e.g., line 140, 252, 317) is a sound acceptance-reference strategy given the 7/7 validated specs (addendum §F). Two defects keep this short of strong.

FR-31 contradicts itself: the heading reads "Four data-driven states" (line 438) while the body says "the page renders exactly one of five states" and lists five (Full, Emerging, Near-empty, Zero entries, Derivation failure). A charitable reading (four data states + one failure state) exists, but a testable contract cannot require charity. Two FRs break the pattern with no Consequences block at all: FR-35 (lines 477–479) and FR-47 (lines 579–581) are prose-only. Their content happens to be testable, but downstream story extraction keys on the Consequences structure.

### Findings
- **medium** FR-31 title/body state-count contradiction (§4.5, line 438) — heading says "Four data-driven states," body says "exactly one of five states" and enumerates five. Story creation will have to guess which is contractual. *Fix:* retitle to "Five page states" (or "Four data states + failure state") and make the body wording match.
- **medium** FR-35 and FR-47 lack the "Consequences (testable)" block every other FR has (§4.6 lines 477–479; §4.7 lines 579–581) — pattern deviation on the launch-stakes contract; entry-point integrity and restore-point stability deserve the same testable enumeration as their neighbors. *Fix:* add short Consequences lists (e.g., FR-47: present in all four page states, fixed position, never disabled, SR-announced consistently).
- **low** Unbounded "instant" claims escape NFR-11 (FR-14 line 271 "all local, instant"; FR-19 line 329 "Renders instantly") — NFR-11 budgets cold start, entry flow, scroll, derivation, and edit (line 660) but not search latency or detail render, leaving two "adjective not bound" cases on an otherwise tight performance section. *Fix:* add search/detail budgets to NFR-11 (e.g., search results < 100 ms at 500+ entries) or drop the adjectives.

## Scope honesty — adequate

§7 Non-Goals is extensive and does real work (twelve named refusals plus a catch-all line 700), each §4 feature carries an Out of Scope list specified against by name (lines 248, 313, 408, 469), and §8.2 defers with re-entry triggers rather than silently ("re-enters only if… and the brief is amended first," line 720). Open-items density is well managed for a green-light PRD: 8 OQs, all owned, all with revisit triggers, none blocking build start (OQ-4 is explicitly routed to the architecture phase).

The one real break is the Assumptions Index roundtrip. §0 promises "Assumptions are tagged inline and indexed in §11" (line 13). In fact the string `[ASSUMPTION]` appears nowhere in the document except inside the four §11 index entries themselves (lines 766–769) — the referenced locations (line 9 title note, line 731 §9 founder decision, line 625 NFR-5, line 542 FR-42) carry no inline tag. A downstream extractor grepping for inline tags finds zero and misses all four inferences. The index entries are findable by a human reader, which keeps this at medium rather than high.

### Findings
- **medium** Assumptions Index roundtrip broken; §0's inline-tag claim is false (§0 line 13; §11 lines 766–769) — four assumptions are indexed but none is tagged inline at its site, contradicting the document's own stated mechanism on a PRD whose §0 explicitly positions tagging as the honesty system. *Fix:* either add `[ASSUMPTION]` at the four cited locations or correct line 13 to "indexed in §11" only; reconcile with the memlog's record that six tags were placed.

## Downstream usability — strong

This is a chain-top PRD (feeds architecture → epics/stories per §0) and it is built for extraction. The Glossary (§3) mandates exact terms with field-level definitions, IDs are contiguous and unique (FR-1…FR-49, NFR-1…NFR-14, SM-1…5 + SM-C1…C4, UJ-1…6, OQ-1…8 — verified no gaps or duplicates), and cross-references resolve (FR-1→FR-18/NFR-11, FR-7→FR-31, FR-33→FR-14, NFR-2→FR-34/FR-43 all check out). Each §4 feature stands alone with its own Description, driving forces, source path, and Out of Scope. All six UJs have named protagonists with inline entry states. Threshold constants are glossary-locked and used consistently (PATTERN FLOOR = 3 / FULL VIEW = 10 match FR-30/FR-31's 3–9 and 10+ tiers).

### Findings
- **low** Source paths have no stated base root (§0 table lines 19–23; per-feature "Source:" lines) — paths like `design-artifacts/C-UX-Scenarios/…` are relative, and the PRD never says relative to what; if the PRD is extracted or archived without the design-artifacts tree, the acceptance-grade references don't resolve. *Fix:* state the base ("paths relative to repo root") in §0, or record the source artifact versions/commit the bridge was assembled from.

## Shape fit — strong

Consumer product with meaningful UX and a solo founder: the shape matches. UJs with named protagonists are load-bearing, not overhead; NFR density is high but earned (they encode the cited constitution, and each is product-specific); the bridge-document framing in §0 is honest about what this PRD is and is not ("assembles and locks," line 13). Not over-formalized — no fake multi-stakeholder apparatus — and not under-formalized — acceptance references, copy freezes, and error vocabulary are pinned at the level a no-telemetry solo launch needs. Addendum §B's impact scoring is correctly relegated to "design-attention priority — not build order."

### Findings
- None.

## Mechanical notes

- **Glossary drift (minor):** §3 opens with "Downstream artifacts must use these terms exactly. No synonyms" (line 109), then immediately blesses a synonym pair — "Record (a.k.a. the catalog)" (line 122) — and the PRD uses both freely (FR-13 "browse the full Record as a list" line 258 vs. "activity-ordered catalog" line 261; page titled "Your Record" line 252 vs. tab labeled "Catalog" line 307). Functional, but the "no synonyms" rule should name the sanctioned pair.
- **ID continuity:** clean — FR-1…49, NFR-1…14, SM-1…5, SM-C1…C4, UJ-1…6, OQ-1…8, no gaps, duplicates, or dangling references found.
- **Assumptions Index roundtrip:** broken — see Scope honesty finding (4 indexed, 0 tagged inline; §0 line 13 overpromises).
- **UJ protagonist naming:** all UJs have named protagonists (Drew ×3, Cole ×2, Frida as receiver in UJ-4); UJ-6 is a composite flywheel with no single protagonist and no realizing FR — acceptable as narrative, noted for completeness.
- **Consistency spot-checks passed:** verdict vocabulary/icons identical across §3, FR-15, NFR-8; six error codes in NFR-9 match the codes raised in §4 with the FR-17 no-code exception acknowledged (line 652); NFR-2's "sole exception" = FR-34 and FR-34's "sole permitted proactive prompt" agree; addendum §B's 11/11 top score matches §8.1's "highest-scoring feature, 11/11" (line 712).
- **Required sections** for a launch-stakes chain-top PRD (Vision, Users/UJs, Glossary, FRs, NFRs, Non-Goals, MVP scope, SMs + counter-metrics, OQs, Assumptions Index) all present.
