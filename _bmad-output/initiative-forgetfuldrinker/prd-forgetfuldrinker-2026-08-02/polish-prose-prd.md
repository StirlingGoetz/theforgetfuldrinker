# Polish Report — Prose Review: prd.md (The Forgetful Drinker)

Reviewer: bmad-editorial-review-prose (clinical copy-editor, applied mode)
Scope: communication defects only. Frontmatter, quoted/contractual copy, payload templates, error codes, verdict vocabulary, and all FR-/NFR-/SM-/UJ-/OQ- identifiers left untouched. No meaning or requirement-strength changes.

## APPLIED

1. §2.3 UJ-1 (line 79): "draft resumes byte-for-byte" → "Draft resumes byte-for-byte" — capitalized to match the Glossary term **Draft** and every other unquoted usage (FR-9, FR-10, FR-18). The quoted "unsaved log draft" inside FR-48's frozen gate copy was not touched.
2. §2.3 UJ-6 (line 105): "Frida acts, occasionally a Frida becomes a Drew" → "Frida acts; occasionally a Frida becomes a Drew" — fixed comma splice; now matches the identical construction already punctuated with a semicolon in SM-5 (§9).
3. §3 Glossary, Verdict (line 112): "Even 4-point scale deliberately forces a lean" → "An even 4-point scale deliberately forces a lean" — supplied the missing article; "even" reads as even-numbered (no neutral middle), not as an intensifier.
4. §4.1 FR-6 (line 195): "selected chips show filled state + checkmark glyph" → "show a filled state + checkmark glyph" — supplied the missing article.
5. §4.3 FR-19 (line 328): "OS font scaling to 130% supported" → "OS font scaling to 130% is supported" — supplied the missing verb.
6. Terminology normalization "Settings/Data" → "Settings / Data" (5 locations: §4.2 FR-18 line 309; NFR-9 table rows for `ERR_BACKUP_FAILED` / `ERR_RESTORE_INVALID`; NFR-10 line 676; §7 line 720) — normalized to the spaced form used by the canonical page heading (§4.7 "Settings / Data — Backup & Restore"). Only the Surface-column label in the NFR-9 table was edited; codes and quoted user-facing copy in that table are unchanged.
7. §5 NFR-10 (line 676): "The 2.2/2.3 copy-parity rule (§4.4)" → "The 2.2↔2.3 copy-parity rule (§4.4)" — normalized to the "2.2↔2.3" form already used in §6 ("2.2↔2.3 parity strings").
8. §5 NFR-10 (line 676): "the user's chosen backup folder may be cloud-synced" → "the user's chosen Backup Folder may be cloud-synced" — capitalized to the Glossary term **Backup Folder** in this unquoted truth-conditions sentence.

## SKIPPED-WITH-REASON

1. Mixed "the record" / "the Record" capitalization (~10 unquoted locations: §1, §2.3, §4.2–4.7 descriptions, §4.4 out-of-scope, FR-34). Record is a Glossary term, but the lowercase uses read as the common noun in prose and normalizing would require many near-identical edits with no comprehension gain. Flagged for the author rather than mass-edited.
2. Lowercase "share artifact" vs Glossary "Share Artifact" (§1, §4.6 description, NFR-10, §7). Same reasoning as above — pervasive, borderline stylistic; left alone.
3. §4.1 FR-3 (line 169): "selection fills and dismisses in one tap" — terse and slightly compressed (the picker fills the field and dismisses itself), but comprehensible to the spec's intended readers; rewording risk outweighed the gain.
4. §3 Glossary, Palate (line 123): "reads-only, never cached" — nonstandard compound, but the intended nuance (the view only reads entries, never writes) could be lost by substituting "read-only". Left alone.
5. §2.3 UJ-6 (line 105): "find shared to Frida and to AI" — telegraphic flywheel notation consistent with the rest of that line ("Pour → <60s log → catalog grows"); expanding it would fight the established rhythm. Left alone.
6. §4.6 FR-39 (line 527): "no link generation, web preview page, in-app share history, inbound share receiving, or in-app copy button" — mixed gerund/noun list, but grammatical under the shared "no"; rebalancing judged a style preference, not a defect.
7. §0 (line 15): bold fragment "Authoritative sources this PRD builds on (…)." — sentence fragment used as a lead-in heading to the source table; intentional structure, preserved per "preserve structure" principle.
8. Persona sketches §2.1 (lines 43, 50): verbless fragments ("Early thirties, tastes widely…", "Late forties, decades of bottles…") — intentional persona-sketch voice; respected as author voice.
9. §4.1 FR-7 (line 204): "drives NFR-correct palate derivation" — compressed jargon, but precise and meaningful to the downstream audience (architecture/dev); no ambiguity for intended readers.
10. Lowercase "backup folder" retained at §2.3 UJ-5 path (line 101, "choose a backup folder once") and §4.7 FR-49 inventory (line 615, "Choose a backup folder (State A)") — these name the user action/control, matching the page-spec control naming; capitalizing them would misrepresent the UI label. Quoted "in your backup folder" (line 621) is frozen copy and was not considered for edit.
11. Quoted strings throughout (copy states, SR labels, error notices, gate copy, constitution quotes, share templates) — all treated as frozen per constraints, including the grammatically debatable ones; none were edited.
