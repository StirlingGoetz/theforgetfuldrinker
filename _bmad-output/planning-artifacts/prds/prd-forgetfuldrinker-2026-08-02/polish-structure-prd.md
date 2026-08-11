# Structural Polish Report — prd.md

**Document:** PRD: The Forgetful Drinker (791 lines, 11 top-level sections + frontmatter)
**Purpose:** implementation contract bridging WDS discovery to BMAD architecture/epics/dev
**Audience:** founder + downstream BMAD workflows (mixed human/LLM readers)
**Structure model:** Strategic/Context (Pyramid) with Reference-model FR/NFR bodies

## APPLIED

1. **§5 heading hierarchy fix (NFR-1…NFR-14):** promoted `####` → `###` (14 headings) — eliminated the skipped level (`##` → `####`); identifiers untouched, now consistent with FR nesting relative to parent (FRs sit one level under `### 4.x`; NFRs now sit one level under `## 5`).
2. **FR-31 list reformat:** converted the single run-on sentence enumerating five palate states into an intro line + 5-item bullet list — copy preserved byte-for-byte including all quoted strings, the `ERR_PALATE_DERIVE_FAILED` code, and threshold numbers; no content added or removed.

Integrity check after edits: FR-1…FR-49, NFR-1…NFR-14, SM-1…SM-5, SM-C1…SM-C4, UJ-1…UJ-6, OQ-1…OQ-9 all present; 10 `[ASSUMPTION]` tags and YAML frontmatter unchanged.

## PROPOSED (not applied — larger or author-decision items)

1. **CONDENSE §0 Document Purpose (~40% shorter).** The opening paragraph is a ~150-word block that mixes audience, bridge-document status, and a section map; split into a 2-sentence purpose statement + a compact structure map, or move the section map after the source table. Rationale: front-loads value; the table that follows already orients the reader.
2. **MERGE NFR-8 into Glossary "Verdict" entry.** NFR-8 repeats the vocabulary, order, and icons already locked in §3 (same four words, same icons, same fixed order); keep NFR-8 as the freeze rule only ("vocabulary, order, icons frozen per Glossary; changes require founder-level re-decision and a sweep of §4 surfaces"). Rationale: one source of truth; two copies of locked vocabulary create drift risk. Held back because the constraint on quoted/contractual copy makes this an author call.
3. **CUT the parenthetical `("no 'Oops', no exclamation marks")` in NFR-9.** §6 (Voice, Tone & Copy Authority) already owns this rule verbatim; the NFR-9 instance adds no information. Rationale: true redundancy. Held back because the phrase is inside quotation marks and the constraint bars touching quoted copy without author approval.
4. **PROMOTE §9 group labels to headings.** "**Primary**", "**Secondary**", "**Counter-metrics (do not optimize)**" are bold paragraph labels while every other section uses real headings; making them `###` headings would restore TOC/anchor consistency. Held back as it changes the section's flat scan pattern that mirrors the page-spec layout.
5. **QUESTION the Zero-entries rationale aside in FR-31.** The parenthetical "(practically unreachable because launch routing sends first-ever opens to the log flow, but reachable via the Palate tab on an empty catalog)" duplicates FR-18's launch-routing rule; a cross-reference ("routing per FR-18") would suffice. Rationale: cross-cutting rule stated in two places. Held back because trimming contract-adjacent rationale in a P2 feature spec is an author decision.
6. **MOVE FR-22/FR-27 error-handling pattern note.** Both detail/edit write-failure FRs restate `ERR_ENTRY_NOT_FOUND` handling; NFR-9's table already maps codes to surfaces — a one-line pointer in each FR would reduce duplication. Rationale: one source of truth for the error-code→surface mapping. Held back because the FR bodies are the testable contract and downstream story generation may rely on self-contained FRs.

## Summary

- **Applied:** 2 changes (15 edited lines/blocks)
- **Proposed:** 6 items (2 CONDENSE/MERGE/CUT content-level, 1 MOVE, 1 heading promotion, 1 QUESTION)
- **Constraint compliance:** no identifier renumbered or removed; no quoted/contractual copy altered; no requirement content cut; frontmatter byte-identical; all founder-ruled amendments and `[ASSUMPTION]` tags intact.
