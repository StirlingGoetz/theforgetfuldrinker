---
ticket: story-cask-flavor-visual-picker
type: feature
status: done
baseline_revision: 2c406b17874e7152da3d109b1a5066840795008f
title: Cask-complete flavors + visual flavor finder
created: '2026-10-31'
route: dispatch
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The flavor lexicon omits the cask/prior-occupant influences the owner named (Cab Sauvignon, Madeira, Port, Rum signatures; 8 missing tags), and flavor selection in capture/edit is a text-only chip list — 10 starters plus the rest hidden behind "(+ more)" — that forces scrolling and hunting.

**Approach:** Bundle lexicon v2 adding the 8 missing cask-influence tags, then replace the starter/expander presentation with an always-open visual picker — a cask lens (barrel cards that swap the grid to that cask's flavors), 7 family groups of large tiles with family glyphs, and an instant in-memory flavor search — shared by the capture and edit pages.

## Boundaries & Constraints

**Always:**
- Closed taxonomy holds: `FLAVOR_STARTER_10` (10 labels) and `FLAVOR_FAMILIES` (7) unchanged; new tags only inside existing families; unique ids; zero retired. Lexicon `version` bumps 1→2 with a matching `taxonomy-baseline.json` v2 sha256 row (v1 row preserved as legal history); `taxonomy-artifacts.test.ts` T1 re-pinned (lexicon 2; origins/distilleries stay 1).
- All new visible/SR copy lives in `apps/mobile/src/strings/en.ts`; no digit tokens 3/10 anywhere user-facing; glyph cells render as decorative children (`accessible={false}`, never the sole signal).
- Design tokens only (12 colors, no new hues); amber stays commitment-only (selected tiles/lens cards); minimum touch targets 44pt/48dp; button/header accessibility roles; selected = amber fill + ✓ + `accessibilityState.selected`.
- One flavor-ID selection seam per page; type/origin re-keys never clear flavors; draft payload, save, restore, and silent-restore semantics unchanged (`flavors` array untouched).
- Downstream consumers unchanged: palate derivation, share payload, catalog search, entry detail, and edit pre-fill consume the validated `flavorOptions` projection; new labels flow automatically; stored unknown/retired ids ride verbatim.
- Picker is page-local in `apps/mobile/src/log/`; `packages/domain`, `packages/ui-native`, `packages/validation` sources untouched; no schema/migration change; no network.

**Never:**
- No new families, no free-text flavor entry, no flavor-count limits, no persistence of search/lens state.
- Casks beyond the five owner-specified ones (Ex-Bourbon, Cabernet Sauvignon, Madeira, Port, Rum) are out of scope; Sherry/Tokaj/Cognac are recorded future additions.
- No new ERR codes, no proactive prompts (zero-nag registry untouched), no announcements on render or flavor-tile taps; exactly one composed SR announcement on cask-lens activation (mirrors the retired expander precedent).
- No workflow registration (owner-approved Actions pause); PRD/UX scenario docs are not rewritten — the deviation is recorded in this spec and the AGENTS.md DOX pass.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| HAPPY_PATH | Capture → tap "Rum cask" lens card → tap Raisin tile | Grid swaps to exactly Dried Fruit/Raisin/Molasses tiles; Raisin turns amber+✓; selection id `flavor-raisin`; one polite announcement naming cask + flavors | N/A |
| LENS toggle | Re-tap active cask card | Lens clears; all 7 family groups return; prior selections retained | N/A |
| SEARCH | Type "grape" (or "GRAPES") | Grapes tile remains (NFD + mark-strip + case-fold substring); empty families hidden; ✕ restores full grid; no spinner, no re-query | Degenerate/malformed query never throws; input capped at 120 chars |
| SEARCH none | Type "zzz" | Single muted no-match line (frozen cell); selections and lens state retained | N/A |
| RESTORE | Draft/entry holds a non-starter flavor id | Tile renders selected in the always-open grid; zero announcements; silent restore preserved | Malformed payload tolerant (unchanged seam) |
| EDIT prefill | Entry stores starter + non-starter flavors + retired id | Both tiles selected in stored order; retired id never becomes a tile, rides verbatim | Unreadable row → existing 4.6 error arm |
| LEXICON v2 | Parse bundled `flavor-lexicon.json` | Schema green; baseline v2 hash matches; starters/families projections byte-equivalent | Duplicate id / unknown family / version regression reject |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/assets/data/flavor-lexicon.json` -- add 8 tags (Red Berries, Grapes, Ginger→Spice & Herbal; Chocolate, Molasses→Sweet; Berries, Plums, Raisin→Fruit), bump version to 2, extend meta.sources.
- `apps/mobile/src/assets/data/taxonomy-baseline.json` -- add `flavorLexicon."2"` sha256 row; keep v1 row.
- `apps/mobile/src/assets/data/taxonomy-artifacts.test.ts` -- T1 version pin re-anchor (lexicon 2); T2/T3/T7/R4 stay green.
- `apps/mobile/src/data/flavor-options.ts` -- UNTOUCHED projection owner (families/starters derive; starters keep artifact order).
- `apps/mobile/src/data/flavor-casks.ts` -- NEW pure module: ordered `CASK_LENS` (id + flavorIds only, labels stay in strings); validates every id against `flavorOptions` at import, fail-closed.
- `apps/mobile/src/data/flavor-search.ts` -- NEW pure matcher: NFD + mark-strip + case-fold substring over labels; 120-char truncation (catalog-search semantics, own module; Node-lane tested).
- `apps/mobile/src/log/flavor-picker.tsx` -- NEW shared visual picker (search field + cask strip + family glyph groups of 2-col tiles); props mirror ChipGroup's `selectedValues`/`onSelectionChange` for minimal page wiring.
- `apps/mobile/app/log/new.tsx` -- consume picker; remove starters-only view, expander, `flavorsExpanded` state + announcement effect; keep `log-flow-flavors`/`log-flow-flavor-chips` testIDs and the announcement serializer for the lens commit.
- `apps/mobile/app/entry/[id]/edit.tsx` -- consume the same picker; remove its parallel expander.
- `apps/mobile/src/data/draft-payload.ts` -- `deriveRestoredExpansion` drops the `flavorsExpanded` half (`typesExpanded` stays for the type Other-corpus).
- `apps/mobile/src/strings/en.ts` -- ~17 additive cells (search placeholder/label/clear glyph, cask section label + 5 cask names + lens announcement template + no-match template, 7 family glyph cells + cask glyph); the 3 expander cells tombstoned (zero consumers, never-render oracles).
- Re-pin suites (sanctioned, reasons recorded in each): `flavor-tagging` (C01–C08/I01), `intensity-sliders` (3.6-C01; C23/C25 drop the expander driver), `verdict-save` ("Smoke" tile stays the dirty driver), `draft-continuity*` + `draft-payload.atdd` 3.8-U06, `edit-part2` 4.7-C06 + edit pre-fill helpers.
- Gates: `scripts/gates/check-taxonomy-version.sh` (new v2 row), `check-externalized-strings.sh`, `check-palate-copy-thresholds.sh`; `apps/mobile/src/services/backup/restore-decisions.ts:126` 16-tag citation refreshed.
- DOX pass: root `AGENTS.md` flavor-capture contract bullets rewritten for the picker; DS registry row `chip-group.md` L48 (log-flow-flavor-chips) annotated as superseded by the page-local picker.

## Tasks & Acceptance

**Execution:**
- [x] Lexicon v2 (`flavor-lexicon.json` + `taxonomy-baseline.json` + `taxonomy-artifacts.test.ts` + `restore-decisions.ts` comment) -- 8 tags, version 2 + baseline row + T1 re-anchor -- cask completeness, gate-honest bump.
- [x] `flavor-casks.ts` + Node test -- pure cask lens data, fail-closed id validation, artifact order -- single source of truth for the five casks.
- [x] `flavor-search.ts` + Node test -- pure matcher (normalization, 120 cap, no-throw degenerates) -- fast finding.
- [x] `flavor-picker.tsx` + new render suite -- search + cask strip + glyph family groups + tiles, accessibility censuses (roles, merged elements, 44/48 targets, announcement-once) -- the redesign core.
- [x] `log/new.tsx` + re-pinned suites -- capture adopts the picker; expander machinery removed; testIDs/serializer kept -- the user-facing fix.
- [x] `entry/[id]/edit.tsx` + `draft-payload.ts` + re-pinned suites -- edit adopts the picker; `deriveRestoredExpansion` sheds `flavorsExpanded` -- one picker everywhere.
- [x] `strings/en.ts` + `strings/content.test.ts` -- additive cells byte-pinned; 3 expander cells tombstoned -- copy freeze.
- [x] Gates + wrappers + DOX -- unit/render/integration + taxonomy/copy gates green; root `AGENTS.md` flavor bullets + DS registry row updated -- verification and contract refresh.

**Acceptance Criteria:**
- Given the bundled lexicon v2, when any page renders the picker, then every owner-specified signature flavor (Red Berries, Grapes, Ginger, Chocolate, Berries, Plums, Raisin, Molasses) is selectable by its label.
- Given a cask lens activation, when the user taps a signature flavor, then the selection persists across lens toggle, type/origin re-key, save, and draft restore, and the stored entry derives correct palate/share/catalog output.
- Given a search query, tiles filter instantly in memory; zero matches render the frozen line; clear restores the full grid.
- Given capture or edit, then no starter-only view, no "(+ more)" expander, no flavor-hiding exists anywhere.
- Given the full wrapper suite, then unit, render, integration, and taxonomy/copy gates are green with non-vacuous counters.

## Implementation Notes

- 2026-11-01 (orchestrator audit, step-03 diff review): four defects against the owner's
  explicit flavor lists were found and fixed — cab-sauvignon carried `chocolate` instead of
  `spice` and madeira carried `raisin/molasses/caramel` instead of `dried-fruit/ginger/spice`
  (both now byte-exact to the owner's list); port's signature order now matches the owner's
  stated `Chocolate, Berries, Plums`; and `red-berries`/`grapes` moved from Spice & Herbal to
  Fruit (they are fruits; the wrong family would have corrupted palate derivation claims).
  `flavor-casks.test.ts` U02 now pins ALL FIVE signatures byte-exact (the original pinned only
  two — the drift slipped through that gap). Follow-ons from the same audit: cask card labels
  uniformly carry the "cask" suffix (CPIN-flavor-picker re-pinned in the same change); the
  active cask card's signature line rides `onAccent` (muted gray on amber failed contrast);
  the DS registry row `chip-group.md` L48 annotated as superseded (Task 8 completion); the
  lexicon byte change re-stamped the taxonomy-baseline v2 sha256 row (gate re-run green).

## Spec Change Log

## Review Triage Log

| # | Layer | Finding (short) | Verdict | Evidence |
|---|-------|-----------------|---------|----------|
| 1 | blind + edge + vgap | Cask→cask lens switch is silent (guard announces only null→cask) | medium | Verified: `handleCaskLensChange`/`onCaskLensChange` guard `activeCaskPrev.current === null` makes a Port→Cab swap swap the grid with zero SR feedback; C09's cab arm never asserts the spy. Frozen intent says announce "on cask-lens activation" — a cask→cask switch IS an activation. patch. |
| 2 | vgap | 7 of 8 new tags' family assignments pinned nowhere; a family drift ships green | medium | Pre-verified with mutant analysis (raisin→Sweet passes every wrapper/gate). The 2026-11-01 audit fixed exactly this drift class. patch: byte-pin all 8 id→family rows. |
| 3 | blind + edge + vgap | Dead `flavorGroup47()` helpers in 3 edit suites | low | Verified: defined-but-unused after the picker adoption. patch: delete. |
| 4 | blind | Code Map claims verdict-save/draft-continuity re-pins; 3.8-C01 title still says "with derived expansion" | low | Verified: suites pass untouched (restored non-starter renders selected; title asserts retired semantics). patch: retitle with recorded reason. Code Map wording noted here; no spec body edit. |
| 5 | blind | DS registry incomplete: 2.3 edit flavor row + prose tables still say ChipGroup | low | Verified: only L48 annotated. patch: extend annotations. |
| 6 | blind | Cask card inlines signature resolution duplicating `caskSignatureLabels()` | low | Verified: two resolution copies can drift from the announcement path. patch: consume the helper. |
| 7 | blind + edge | AGENTS.md contradictions: `flavor-family-label` purpose stated oppositely; search-✕ tied to zero-match only | low | Verified miswordings, but fixes edit AGENTS.md (agent-context file) → defer. |
| 8 | blind | `FAMILY_GLYPHS` unvalidated vs lexicon families | false | A renamed/unknown family cannot reach the picker: `FLAVOR_FAMILIES` is closed by S2 (exact 7, both directions) and the schema rejects off-enum families — any change fails loudly upstream. |
| 9 | blind | `caskLabelFor` raw-id fallback leaks internal ids into copy | false | Unreachable: every id flows from the pinned 5-cask set (U01 exact-order pin + CPIN); adding an id fails U01 loudly before any render. |
| 10 | blind + edge | Tap-target census asserts minHeight only (NFR-12 both axes) | false | Width axes are structural: tiles 48% of a full-width container, cask cards fixed 148, search flex-1 — all ≥ floor on any real screen; the retired expander needed minWidth because it was auto-width. |
| 11 | blind | Spec cell inventory drift (~17 vs 21) + empty Change Log | false | The "~17" was a planning estimate; the authoritative pin is the CPIN counter (21). Change Log is populated only by review loopbacks — none occurred. |
| 12 | blind | C09 comment claims same-mount second activation is exercised | false | Misread: the comment explains why the re-proof uses a FRESH mount (first utterance immediate); the arm does exactly that. |
| 13 | edge | Duplicate flavor id within one cask signature renders duplicate tiles | false | Unreachable: U02 now byte-pins all five signatures — any duplicate fails the deepEqual loudly. |
| 14 | edge | Edit picker lens/search survives route param change to another entry | low (rejected) | Verified real but rare (mid-session deep-link param swap) with one-tap recovery; matches the existing `typesExpanded` chrome-state precedent (4.7 never reset it on param change either); a key-remount fix would add unspecified behavior. Rejected per low-rejection rule. |
| 15 | edge | Draft restore landing behind an active lens/search hides restored tiles | low (rejected) | The touched-gate semantics are unchanged (3.8 contract holds); the race window is the mount-read duration; single clear-tap recovery. Rejected per low-rejection rule. |
| 16 | edge | AC3 "clear restores the full grid" vs code (clear keeps the active lens) | false | Deliberate, P07-pinned composition: clearing search must not blow away the user's chosen lens; the matrix row describes the default (no-lens) state where the family grid is the whole corpus. |
| 17 | blind | Announcement compose fns untested in Node lane ($-pattern guarantee) | low (rejected) | The composed output is asserted byte-exact in C09/4.7-C06 for three casks; the $-pattern residual only matters for user-derived fills — cask ids/labels are frozen cells with no `$`. Fix would restructure the module surface for an unreachable input. Rejected per low-rejection rule. |

## Design Notes

Section anatomy (inside `log-flow-flavors`, top→bottom): search field → "FROM THE CASK" caps label + horizontally scrollable cask card row → 7 family groups (glyph + family name header, then 2-col wrapped tiles). Tile: large Pressable, label + ✓ (selected: amber fill, `onAccent` text). Cask card: glyph 🥃 + cask name + small "Vanilla · Honey · Caramel" signature line (resolved labels); toggle button; active = amber treatment; swap semantics mirror the retired starter↔families swap. Family glyphs (decorative): Sweet 🍯, Fruit 🍒, Spice & Herbal 🌿, Floral & Green 🌸, Smoke & Earth 🔥, Aged & Woody 🛢️, Grain 🌾. Lens announcement template composes cask name + resolved flavor labels; announcement fires only on lens activation commit (false→true), never on render or tile taps.

## Verification

**Commands:**
- `scripts/dev/test-unit.sh` -- expected: green, positive node totals.
- `scripts/dev/test-unit.sh --render --filter=mobile` -- expected: green, positive Jest suite/test totals.
- `scripts/dev/test-integration.sh` -- expected: gates + scripts/tests green (taxonomy gate accepts the v2 row; externalized-strings and palate-copy gates pass).
- `node scripts/gates/check-taxonomy-version.sh` -- expected: exit 0, non-vacuous counters.

**Manual checks (if no CLI):**
- Device/AVD happy path (if reachable): log a pour via the Rum cask lens, save, verify Catalog/Detail/Palate render "Raisin"; else record pending/no-claim per house convention.

## Post-approval founder amendments (2026-11-01 party-mode UX review)

The frozen-after-approval boundary above is opened only for the two human-ruled items below (frozen intent, T3 Code session, BMAD party-mode review; ledger in `deferred-work.md`):

- **Amendment A (finding #1, adopted):** both page `ScrollView`s (`app/log/new.tsx`, `app/entry/[id]/edit.tsx`) carry `keyboardShouldPersistTaps="handled"` — a flavor-tile tap with the flavor search keyboard open lands immediately instead of only dismissing the keyboard (the cask strip already rode this seam). Pinned by `3.5-C11` and `PM-3`.
- **Amendment B (finding #3, adopted):** the edit page renders one quiet read-only note (`entryEditRetiredFlavorsNote`, "Still saved: {tags}") under the picker when the held selection carries ids the current lexicon no longer offers — visible for review, still never tiles/never choices, still saved verbatim (that contract is unchanged). Pinned by `PM-1` (node), `PM-3` (render), `CPIN-retired-flavors-note`.
- **Kept frozen (finding #2):** no SR feedback on zero-match search results — the spec's Never clauses (exactly one composed announcement: cask-lens activation) stand per the founder's keep-frozen ruling.
- **Advisories recorded, not actioned:** amber double-meaning (house amber-is-commitment rule kept), identical cask glyphs, "FROM THE CASK" owner-voice wording question, Victor's cask-first capture direction (future idea; John's capture-speed objection stands), device-pending wrap/ragged-card checks.

The Internet-research round (innovative flavor-selection UIs) concluded the current card-lens + open-family-grid + search design remains the best fit; full record lives in the session artifacts and party memlog.
