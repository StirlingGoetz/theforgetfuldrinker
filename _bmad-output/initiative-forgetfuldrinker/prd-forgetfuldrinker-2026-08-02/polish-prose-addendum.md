# Prose Polish Report — addendum.md

Reviewer: copy-editor (bmad-editorial-review-prose), reader_type: humans.
Scope guardrails honored: no quoted constitution/stack strings altered; no §C table row removed or decision changed; section labels §A–§G intact.

## APPLIED

| # | Original Text | Revised Text | Changes |
|---|---|---|---|
| 1 | Depth preserved from WDS sources that belongs downstream (architecture, solution design, UX) or earned a place but doesn't fit the PRD's main narrative. | Depth preserved from WDS sources that belongs downstream (architecture, solution design, UX) or that earned a place here but doesn't fit the PRD's main narrative. | Broken parallelism: the second verb ("earned") dangled outside the relative clause; added "that" so both verbs hang off "sources", and "here" to resolve the ambiguous "a place" (grammar/clarity). |
| 2 | Biome (TypeScript compiler per Language pin above). | Biome (TypeScript compiler per the Language pin above). | Missing article before the proper-noun reference "Language pin" (grammar). |

## SKIPPED-WITH-REASON

| # | Location | Text / Issue | Reason skipped |
|---|---|---|---|
| 1 | §A, quoted bullets (Approach, Integrations) | Quoted constitution strings | Hard constraint: quoted strings are sacrosanct. |
| 2 | §C decision-reversal table (all rows) | Terse row wording, e.g. "name/origin/tags/expression → + type", "notes excluded, open question → notes in scope" | Hard constraint: table rows are historical record; wording is already comprehensible, and any edit risks changing a recorded decision. |
| 3 | §E, origin naming rule | '("American" rejected as geographic)' — ambiguous whether "American" was rejected as a *type* name or as an origin | Uncertain: the intended referent cannot be confirmed without the source ruling; per method, flag as query rather than edit. Consider: "rejected as a type name — it names a place"? |
| 4 | §B header line | "Drew High=5/Med=3/Low=1; Cole & Frida High=3/Med=1/Low=0" — compressed notation | Intentional technical shorthand; expanding it would be a style preference, not a comprehension fix. |
| 5 | §E lexicon bullet | "e.g." abbreviation | Acceptable per Microsoft style in technical docs; changing to "for example" is preference only. |
| 6 | §A security/CI bullets, §F carried-forward list | Terse fragment lists ("floors in code not copy", "Dependabot weekly grouped") | Consistent list-register voice throughout the addendum; fragments are deliberate and unambiguous in context. |
| 7 | §D persona passages | Sentence fragments and em-dash asides (e.g. "Notes apps tried and abandoned") | Intentional author voice preserving Trigger Map register; comprehension unimpeded. |

Result: 2 changes applied; no structural, decisional, or quoted content modified.
