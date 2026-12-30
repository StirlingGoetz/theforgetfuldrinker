---
ticket: story-exhaustive-flavor-coverage
type: feature
status: done
baseline_revision: 45fdc5a488ece67481900ebd29d6502a65ed6baf
title: 'Exhaustive flavor coverage: lexicon v3 + sherry cask lens + custom flavors'
created: '2026-11-06'
route: dispatch
review_loop_iteration: 0
context:
- spec-cask-flavor-visual-picker.md (the 2026-10-31 predecessor — its Never clauses are renegotiated here by the founder)
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem (founder request, 2026-11-06):** The flavor profile selections are not complete. Research on whiskey flavors must be exhaustive so all flavors are available to someone logging a pour. Two named gaps: an Irish-whiskey drinker has NO sherry-cask quick-access lens (sherry was a recorded future addition), and searching "butterscotch" finds nothing. We also need a strategic way to log a flavor that is not in the pre-made list WITHOUT breaking the flavor profile (palate) building.

**Founder decisions (scoping questions answered 2026-11-06, all four recommended options):**
1. Custom flavors are EXCLUDED from palate derivation — the palate stays a curated-lexicon signal.
2. Lexicon v3 adds 46 curated tags → 70 total.
3. The cask strip gains SHERRY only (sixth lens, second card position).
4. User-typed customs render as visible, REMOVABLE tiles in a picker "Your flavors" group; the edit page's read-only "Still saved" note is re-scoped to genuinely retired canonical (`flavor-`-shaped) ids only — no double display.

**Approach:** Three layers. (1) Lexicon v3 bundles a researched 46-tag expansion (SWRI/Whisky Magazine wheels, bourbon wheels — Council of Whiskey Masters and Bourbon Association, the WSET Level 3 spirits lexicon, sherry-cask maturation literature incl. oloroso/PX profiling, and Irish single-pot-still profiles) — butterscotch and every other long-tail whiskey note becomes a normal tile. (2) The cask lens gains the Sherry card (Dried Fruit · Walnut · Raisin — the classic oloroso/PX signature) in second card position behind Ex-Bourbon. (3) The picker's search zero-match state gains "Add \"{query}\" as a flavor": the trimmed text becomes a real free-text flavor id, carried in `flavor_tags` exactly like any other id — it saves, restores, travels in backups, renders verbatim in detail/edit, and is removable from the entry — but it never resolves in the lexicon, so `derivePalate` treats it exactly like a retired/unknown id: zero contribution to leanings, patterns, or observations.

## Boundaries & Constraints

**Always:**
- Closed taxonomy holds at the SEVEN frozen families (`FLAVOR_FAMILIES` unchanged, `packages/validation` sources untouched); all 46 new tags live INSIDE existing families; unique ids; zero retired; `FLAVOR_STARTER_10` unchanged. Lexicon `version` bumps 2→3 with a matching `taxonomy-baseline.json` sha256 row (v1/v2 rows preserved as legal history); `taxonomy-artifacts.test.ts` T1 re-pinned (lexicon 3; origins/distilleries stay 1).
- Ex-Bourbon / Cabernet Sauvignon / Madeira / Port / Rum signatures stay byte-identical; Sherry (`sherry`) is the ONLY new lens, carrying `flavor-dried-fruit`, `flavor-walnut`, `flavor-raisin` in card position 2.
- All new visible/SR copy lives in `apps/mobile/src/strings/en.ts` (`flavorCaskSherry`, `flavorCustomFamilyLabel`, `flavorCustomGlyph`, `flavorSearchAddTemplate`) — byte-pinned in `content.test.ts`, no digit tokens, decorative glyphs `accessible={false}`, platform 44pt/48dp tap floors, merged-element hosts.
- Custom-flavor contract: the candidate id is the trimmed+Collapsed (single spaces) query, capped at `FLAVOR_CUSTOM_MAX_LENGTH = 40` chars (inside the restore validator's 128-char id bound); the Add affordance renders ONLY when the WHOLE bundled corpus has zero search matches (lens-independent), the candidate is nonblank/within cap, it is not already held (folded match against the held selection), and it is NOT `flavor-`-shaped (customs can never masquerade as canonical ids). Adding is SILENT (the 2026-11-01 founder ruling stands: exactly ONE composed announcement on the whole picker — the cask-lens activation); the customs tile appearing under "Your flavors" IS the feedback.
- Customs ride the EXISTING unknown-id rails: stored verbatim in `flavor_tags`, rendered verbatim by the detail view's ChipGroup read (`?? tag` fallback precedent), held/removable via the picker's "Your flavors" tiles (tap-to-remove, one toggle seam per page), saved/drafted/backed-up/restored like any id; the edit page's retired note (`listRetiredFlavorIds`) is re-scoped to `flavor-`-prefixed unknowns ONLY.
- Search, lens state, and page wiring stay unchanged: `flavor-search.ts` byte-identical, one selection seam per page, lenses retain selections, keyboard `handled` persistence, draft/save/restore seams untouched, no new favorites storage, no counters, no telemetry.
- Downstream consumers unchanged: palate derivation (customs = unknown ids → zero contribution, engine byte-untouched), share payload (unresolvable ids contribute nothing), catalog search (flavor labels of unresolvable ids stay out of the matchable label scope exactly as today), entry detail, edit pre-fill.

**Never:**
- No new FAMILIES, no family/label renames, no retiring of any v2 tag; no curated-signature edits to the five existing casks; Tokaj/Cognac/virgin-oak/Mizunara remain recorded future additions (a seventh cask is an explicit spec change, as this one was).
- No `flavor-`-shaped custom ids; no custom-flavor storage/registry beyond the entries themselves; no autosuggest/mapping of customs to families; no custom cap above 40; no whitespace-only or >40-char customs; no announcements on add/remove/render.
- No schema/migration change; no network; no workflow registration (Actions pause holds); no PRD/UX doc rewrites — the deviation is recorded here and in the AGENTS.md DOX pass.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| IRISH + SHERRY | Log Irish pour → tap "Sherry cask" card | Grid shows Dried Fruit/Walnut/Raisin tiles; one lens announcement; re-tap clears | N/A |
| BUTTERSCOTCH | Search "butterscotch" | Sweet-family Butterscotch tile matches (case/diacritic-folded) | N/A |
| CUSTOM HATCH | Search "iced barley sugar" (zero corpus matches) → tap Add | Selection gains id "iced barley sugar"; tile appears under "Your flavors", selected amber+✓; silent | Interpreted-capital/whitespace variants collapse identically |
| CUSTOM REMOVE | Tap a held custom tile | `onSelectionChange` drops the id; tile disappears; silent; zero writes beyond the page's existing save seams | N/A |
| CUSTOM DEDUPE | Query case-variant of a held custom ("Iced Barley Sugar") | Add affordance hidden (folded match against held selection) | N/A |
| CANONICAL-SHAPE GUARD | Search "flavor-xyz" | No-match line only — Add never offered for `flavor-`-shaped queries | N/A |
| CAP GUARD | Zero-match query 41–120 chars | No-match line only — Add hidden beyond the 40-char cap | N/A |
| LENS + MISS | Active lens; query matches only outside the lens | No-match line renders (empty view); Add stays hidden (corpus HAS matches — clear the lens) | N/A |
| EDIT RESTORE | Entry holds ["flavor-vanilla", "Butterscotch sauce"] | Vanilla tile selected; custom renders as a selected "Your flavors" tile; NO retired note (custom class); a `flavor-`-shaped unknown id keeps the "Still saved:" note and never becomes a tile | Malformed payload tolerant (unchanged seams) |
| SAVE/BACKUP | Selection holds a custom id | Stored verbatim in `flavor_tags`; snapshot/restore carries it; detail view renders the text verbatim | Restore validator's 64×128 id bounds unchanged (cap 40 fits) |
| PALATE | Any custom id in entries | `derivePalate` unknown-id class: no family, no leaning, no observation — byte-identical engine | N/A |
| LEXICON v3 | Parse bundled `flavor-lexicon.json` | Schema green; baseline v3 sha row matches; 70 active tags across 7 families; starters/families projections byte-equivalent | Duplicate id / unknown family / version regression reject |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/assets/data/flavor-lexicon.json` -- v3: +46 tags (v2's 24 untouched in order), meta.sources extended with the 2026-11-06 research basis, version 3.
- `apps/mobile/src/assets/data/taxonomy-baseline.json` -- add `flavorLexicon."3"` sha256 row (byte sha of the committed file); v1/v2 rows preserved.
- `apps/mobile/src/assets/data/taxonomy-artifacts.test.ts` -- T1 version pin re-anchor (lexicon 3).
- `apps/mobile/src/data/flavor-casks.ts` -- add the Sherry lens (second position) + header/never-clause refresh (six casks; renegotiation recorded).
- `apps/mobile/src/data/flavor-custom.ts` -- NEW pure module: `FLAVOR_CUSTOM_MAX_LENGTH`, `RETIRED_FLAVOR_ID_PREFIX`, `normalizeCustomFlavorText`, `listCustomFlavorIds`, `customIdHeld` (folded dedupe), shared shape classifier.
- `apps/mobile/src/data/flavor-custom.test.ts` -- NEW Node suite for the custom decisions.
- `apps/mobile/src/data/edit-form-decisions.ts` -- `listRetiredFlavorIds` re-scoped to `flavor-`-prefixed unknowns.
- `apps/mobile/src/log/flavor-picker.tsx` -- "Your flavors" customs tile group (rendered while held; tap-to-remove; glyph + `flavor-custom-family-label` SectionLabel with its own testID), Add affordance in the zero-corpus-match state, Sherry label cell.
- `apps/mobile/src/strings/en.ts` -- four additive cells (`flavorCaskSherry` "Sherry cask", `flavorCustomFamilyLabel` "Your flavors", `flavorCustomGlyph` "✨", `flavorSearchAddTemplate` "Add \"{query}\" as a flavor").
- `apps/mobile/src/strings/content.test.ts` -- CPIN-flavor-picker extended to the new cells (counter refresh).
- `apps/mobile/src/services/backup/restore-decisions.ts` -- lexicon-size citations refreshed (70 tags @ v3).
- Re-pin suites (sanctioned, reasons recorded in each): `flavor-casks.test.ts` (six-cask order + sherry signature), `flavor-picker.render.test.tsx` (six cards; retired/custom split arms; add/dedupe/guard/lens arms), `flavor-tagging.render.test.tsx` (six cask cards; button census), `edit.render.test.tsx` 4.7-C01 + `edit-part2.render.test.tsx` PM-1/PM-3 (note re-scope + customs tiles), `edit-form-decisions.atdd.test.ts` (L-retired arms on canonical-shaped fixtures).
- Gates: `check-taxonomy-version.sh` (v3 baseline row), `check-externalized-strings.sh`, `check-palate-copy-thresholds.sh` — no gate source changes.
- DOX pass: root `AGENTS.md` flavor-capture contract section rewritten (v3, 70 tags, SIX casks, custom hatch, retired-note re-scope).

## Tasks & Acceptance

**Execution:**
- [x] Lexicon v3 (46 researched tags; family-stable; researched basis recorded in meta.sources)
- [x] Sherry cask lens (sixth lens, position 2, Dried Fruit · Walnut · Raisin)
- [x] `flavor-custom.ts` pure decisions + Node suite
- [x] Picker: "Your flavors" tiles + zero-match Add affordance + guards
- [x] Edit retired-note re-scope + ATDD/page re-pins
- [x] Strings + CPIN + restore-decisions citations
- [x] Gates/wrappers green (unit node + render + integration) + DOX pass

**Acceptance Criteria:**
- Given the bundled lexicon v3, when a user searches "butterscotch" on capture or edit, then the Butterscotch tile matches and is selectable.
- Given Irish whiskey in the glass, when the user opens the picker, then the Sherry cask card is the second quick-access lens and its Dried Fruit · Walnut · Raisin tiles are one tap away, one composed announcement on activation.
- Given any search with zero whole-corpus matches, when the user taps "Add \"{query}\" as a flavor", then the entry's selection gains the trimmed id and the "Your flavors" group shows it as a removable selected tile — with NO announcement and NO lexicon/palate impact.
- Given an entry holding a custom id, then detail renders its text verbatim, edit holds/removes it as a tile (no "Still saved" note for the custom class), saves/backups/restores carry it, and the palate derivation is byte-unchanged.
- Given the taxonomy gate, then the v3 lexicon sha matches its new baseline row and T1 pins version 3.
