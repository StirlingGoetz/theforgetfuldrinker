---
ticket: story-fix-capture-flow-input-and-duplicate-defects
type: bugfix
status: done
title: Fix capture-flow Other/duplicate-picker defects and swallowed catalog taps
created: '2026-11-04'
route: oneshot
review_loop_iteration: 1
context: []
---

<frozen-after-approval reason="user-authorized freeform repair; standing implementation autonomy">

## Intent

**Problem:** Hands-on capture testing surfaced input defects the existing suite never covered. Activating the distillery sheet's "Other" path renders TWO free-form text fields at once (the live filter field plus the custom-maker field), so the user cannot tell which box is the name. Own-record pins are deduplicated only by exact casing/whitespace, so "Ardbeg", "ardbeg", and "Ardbeg " become separate, visually identical rows; custom-maker values are also stored untrimmed. Two same-class defects sit beside them: the catalog list swallows the first result tap while the search keyboard is open (RN's default `keyboardShouldPersistTaps`), and the expression autocomplete repeats case-variant own expressions as separate suggestion rows.

**Approach:** Make the distillery sheet show exactly ONE free-form field at a time (the custom-maker input replaces the filter while Other is active, and activating Other clears the stale filter), normalize/trim/dedupe merged picker rows by the existing case-fold key, make the Other row a toggle so the filter is always one tap away, trim both free-text identity facts at the write boundary, seed the Other input from the current value so a resumed custom name is editable rather than blanked, preserve entered values across a FIRST Spirit Type selection (only a re-key/deselect resets dependents), set `keyboardShouldPersistTaps="handled"` on the catalog list, and dedupe expression suggestions by the same normalized key. The pure draft restore pre-accounts the normalized payload, so legacy padded drafts are never silently rewritten on mount. No copy, schema, dependency, or navigation change.

Acceptance:
- Given the distillery sheet, when Other is active, then exactly one text input is present (the custom-maker field) and the filter field is absent; activating Other clears any filter text so the full row list returns.
- Given own-record pins that differ only by case or surrounding whitespace, when the sheet opens, then each brand appears exactly once (first occurrence wins) and blank pins never render.
- Given a custom maker typed with surrounding whitespace, when the pour is saved, then the stored distillery is trimmed.
- Given a draft whose distillery is a custom name, when Other is activated, then the custom-maker input is seeded with the current value (never blanked).
- Given the Other path is active, when the Other row is tapped again, then the filter field returns and the typed custom text survives a later re-activation (the sheet is never trapped without search).
- Given a custom maker, bottling, and flavor entered BEFORE any Spirit Type, when the first type is selected, then every entered value is preserved, only the stale corpus filter clears, and no reset announcement fires (re-key/deselect keep the announced dependent reset).
- Given the catalog list with the search keyboard open, when a result row is tapped, then the tap lands (the list carries `keyboardShouldPersistTaps="handled"`).
- Given own expressions that differ only by case/whitespace, when the autocomplete row renders, then each expression appears exactly once.

## Verification Approach

Happy-path and edge-case testing is driven as an ORDER-PERMUTATION + STATE-PRESERVATION matrix, because the defects found here were all "the control worked, but a neighbouring action silently destroyed or duplicated state". For every capture field: enter it first, enter it last, switch type before/after, dismiss/reopen each surface, and assert (a) no entered value disappears, (b) no row/option duplicates, (c) no input is rendered twice, (d) every dependent reset is announced. The same matrix applies to cross-screen flows (catalog search → row tap with keyboard open) and to seeded/restored drafts (custom values must remain editable). Render-lane proofs pin the structure; native keyboard/tap geometry and duplicate-pin rendering on a real device remain separate device evidence.

</frozen-after-approval>

## Implementation Notes

- `apps/mobile/src/log/distillery-picker.tsx`: `mergeDistilleryRows` trims + dedupes by the shared `distilleryRowKey` across and within own/bundled inputs (first occurrence wins, blanks dropped); the filter `TextInput` is unmounted while `otherActive` and stale filter text stops narrowing the rows.
- `apps/mobile/app/log/new.tsx`: the distillery value is trimmed on BOTH branches (Other text and a selected/restored name), so display, draft payload, and save consume one normalized value; activating Other clears the filter and seeds an empty custom field from the current value; the Other row is now a TOGGLE (re-tap returns to the filter, typed text retained); a FIRST Spirit Type selection preserves distillery/expression (only the stale filter clears, no reset announcement) while re-key/deselect keep the wiping cascade; `composeSaveInput` trims the bottling too (whitespace-only → NULL); the pure-restore pre-account uses the same trimmed distillery so a legacy padded draft is never rewritten on mount.
- `apps/mobile/app/(tabs)/catalog.tsx`: the one `FlatList` carries `keyboardShouldPersistTaps="handled"` so result taps are not swallowed while the search keyboard is open.
- `apps/mobile/src/log/expression-autocomplete.tsx`: `narrowExpressionSuggestions` trims and dedupes by normalized key (first occurrence wins), removing duplicate case-variant suggestion rows/keys.
- Tests: `distillery-picker.render.test.tsx` 3.2-DEV-004…010, `expression-autocomplete.render.test.tsx` 3.3-DEV-001 + re-pinned 3.3-A11Y-001, `draft-continuity.render.test.tsx` 3.8-C01b, `verdict-save.render.test.tsx` 3.9-DEV-004, `catalog.render.test.tsx` 4.4-DEV-001. Plant checks: reverting the production fixes fails each new arm (6/6 earlier batch; 2/2 restore+trim plant; 2/2 first-selection plant). Full mobile render: 82 suites / 703 tests green; mobile node: 753 green.
- Residuals (recorded, not defects of this change): already-stored padded/case-variant values remain verbatim in the DB and render raw on Entry Detail (dedupe/trim are display + write-boundary only; NFR-14 preservation forbids silent migration); native keyboard/tap geometry and duplicate-row rendering on the Project-015 AVD remain device evidence (render lanes prove structure only).
- DOX: root `AGENTS.md` capture-picker and catalog search bullets record the new contracts.

## Review Triage Log

- Stored-trim had no save/read-back arm — PATCHED: `3.9-DEV-004` asserts the INSERT params (`Dingle` / `Cask X`, whitespace-only → NULL).
- Trim could silently rewrite a legacy padded draft on mount — PATCHED: restore pre-accounts the normalized payload; `3.8-C01b` proves zero mount writes and editable seeding.
- Expression save was untrimmed — PATCHED at the same write boundary.
- Blank pins/expressions unproven — PATCHED: `3.2-DEV-005` and `3.3-DEV-001` now include blank fixtures.
- `3.2-DEV-007` overclaimed the restored-draft case — PATCHED: title narrowed to "currently selected value"; the restored path is proven by `3.8-C01b`.
- Page-level filter clear was unpinned — PATCHED: `3.2-DEV-004` reopens after a row select and asserts an empty filter over the full list.
- No way out of Other mode — PATCHED: the row is a toggle; `3.2-DEV-010` proves filter return and text retention.
- Duplicated/narrow normalizers (internal-whitespace/NFC variants) — LOW, DEFERRED (see `deferred-work.md`); the reported casing/padding class is covered.
- Module header doc drift — PATCHED (expression narrowing + filter-prop comments).
- AGENTS overclaimed pin coverage — PATCHED (all claims now name executed arms).
- `4.4-DEV-001` was [P0] and worded as a tap proof — PATCHED: [P1], prop-level wording, native geometry marked device evidence; kept beside `4.1-C01` (same FlatList prop contract).
- No device/plan for tap geometry — RECORDED in "Verification Approach" as pending device evidence.
- Spec omitted full sections — ACCEPTED for the oneshot route (minimal spec per workflow); this log and the notes carry the evidence.
- No durable write-path normalization rule — PATCHED: AGENTS states display/write-boundary normalization + seam-raw preservation.
- Existing-data residual undocumented — RECORDED above and in AGENTS.
- `mergeDistilleryRows` memoization/defensiveness — LOW, DEFERRED (typed internal props; merge cost is trivial).
