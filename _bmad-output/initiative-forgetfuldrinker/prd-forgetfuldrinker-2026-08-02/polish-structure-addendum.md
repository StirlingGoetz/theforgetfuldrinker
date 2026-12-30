# Structural Polish — addendum.md (prd-forgetfuldrinker-2026-08-02)

**Document:** `addendum.md` (~1,300 words, 7 sections §A–§G)
**Model:** Strategic/Context (addendum/reference hybrid) · **Reader type:** mixed (dev + LLM agents)
**Constraints honored:** all quoted constitution/stack strings intact; every table row (scoring, reversals, validation record) preserved; §A–§G labels intact.

## APPLIED

1. **CUT — §A "Code quality" bullet redundancy.** Removed the standalone "TypeScript 7 compiler" listing; the Language bullet directly above already pins TypeScript 7.0.2 exactly, so listing the compiler again under Code quality repeated the same fact. Reworded to a pointer: "Biome (TypeScript compiler per Language pin above)." No information lost; one source of truth for the TS version.

Heading levels, letter labels, table schemas, and quoted strings were verified consistent — no other safe structural fixes required.

## PROPOSED (author decision required — not applied)

1. **RENAME — §C duplicate row label "2.1 search scope".** Two rows share the same feature name ("2.1 search scope" and "2.1 search scope (notes)") and read as an accidental duplicate. Propose relabeling the earlier row to "2.1 search scope (type)" to disambiguate the two historical rulings while keeping both rows verbatim otherwise. Impact: clarity only, 0 words.

2. **CONDENSE/REFORMAT — §F Validation Record paragraph.** The audit record is one dense ~90-word sentence packing audit counts, round-trip contracts, and accepted deviations. Propose splitting into 3–4 bullets (audit outcome / contract verification / accepted deviations / amendments) for scannability. Impact: same words, better random access. This is historical record, so no wording was touched unilaterally.

3. **CROSS-REFERENCE — §E citation correction duplicates §C row.** §E bullet repeats "**no 2022 revision exists** (earlier citation corrected)", which §C's "Citation correction" row already records. Propose replacing the §E parenthetical with "(see §C)" to keep one source of truth for the correction while retaining the SWRI grounding statement. Impact: ~4 words; flagged as QUESTION because both locations may intentionally serve standalone readers.

## Summary

- **Applied:** 1 · **Proposed:** 3
- **Estimated reduction if all proposals accepted:** ~5 words (this addendum is already at high-value density; historical-record tables dominate its length and are intentionally untouchable)
- **Comprehension trade-offs:** none — the only applied cut was a restated fact, not a comprehension aid
