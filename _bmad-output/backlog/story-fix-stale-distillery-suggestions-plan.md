---
ticket: story-fix-stale-distillery-suggestions
type: bugfix
status: done
baseline_revision: a33815129525cbb95564c5e03299a7fa41e6387a
title: Correct reused identity values and stale suggestions
created: '2026-11-07'
route: dispatch
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Correcting an entry's visible Name does not correct its stored distillery or expression, while capture caches its own-record suggestion lists for the lifetime of the mounted screen. Consequently a misspelled custom value can remain in future distillery/expression suggestions even after the user believes every entry was corrected.

**Approach:** Make the stored identity facts explicitly correctable without changing Name/override semantics, and refresh both own-record censuses whenever capture gains focus with stale-response suppression. Suggestions must always be derived from current `entries` truth: correcting the last use removes the old custom value, while earlier corrections retain it until the final use changes.

**Decision (2026-11-09):** Edit gains dedicated **Distillery or brand** and **Bottling name** fields; Name remains an independent display override. Refresh-only and redefining Name editing were rejected because neither safely corrects the reported workflow.

## Boundaries & Constraints

**Always:** Preserve `name_override → distillery + expression` naming precedence and the existing touched-only, no-op, rollback, backup-event, and raw-read contracts. Reuse `FORM_FIELD_COLUMNS`, `projectEditSave`, `diffEditSave`, `createEditUpdateRuntime`, `readOwnDistilleryNames`, `readOwnExpressions`, `mergeDistilleryRows`, and `narrowExpressionSuggestions`. Trim edited distillery/expression values at the save boundary, map blank to `NULL`, and cap their inputs at 80 characters. Refresh without clearing form/draft state, spinners, or announcements. Keep older async reads from overwriting newer results.

**Never:** Do not infer vendor/bottling changes from Name edits, source suggestions from `name_override` or drafts, bulk-rewrite matching entries, migrate existing records automatically, add a suggestion-history table/cache/TTL, change bundled artifacts or SQL read projections, or alter schema/backup formats. Do not broaden this into global vendor rename or deletion features.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| FINAL_CORRECTION | Three rows share custom `Grendalough`; each stored distillery is corrected to `Glendalough` | After saves one and two the old suggestion remains; after save three it disappears and the replacement appears once | Existing edit-save failure/retry behavior remains unchanged |
| NAME_ONLY | Only visible Name changes | `name_override` changes; raw identity facts and their suggestion membership do not change implicitly | No fabricated identity update |
| FOCUS_REFRESH | Mounted capture holds old censuses; committed edits/restores change `entries`; capture regains focus | Both lists reflect current truth without remounting or clearing current input/draft values | A failed read yields its established empty/settled behavior, never an error surface |
| STALE_RESPONSE | An older focus read resolves after a newer read | Only the newest census commits; removed values cannot reappear | Cancellation/epoch guard suppresses obsolete results |
| NORMALIZATION | Edited identity text is padded, blank, case-varied, or matches a bundled distillery | Stored value is trimmed or `NULL`; presentation dedupe retains one bundled row while removing an unused custom row | Raw legacy values remain unmigrated |
| ROLLBACK | Final correction fails before commit | Old stored value and suggestion remain; proposed value is absent | Existing guarded transaction and held retry apply |

</frozen-after-approval>

## Code Map

- `apps/mobile/app/entry/[id]/edit.tsx` — `EditFormState`, `buildEditFormState`, `formDiffersFromLoaded`, field handlers, `composeEditSaveInput`, and the Name section: add explicit identity editing while leaving Name mapping untouched.
- `apps/mobile/src/data/edit-form-decisions.ts` — `FORM_FIELD_COLUMNS` already supports `distillery`/`expression`; `projectedFormValue` and `diffEditSave` are the save-boundary normalization/diff seams.
- `apps/mobile/src/data/entry-update.ts` and `entry-update-sqlite.atdd.test.ts` — existing guarded UPDATE runtime and real migrated SQLite harness; reuse, do not redesign.
- `apps/mobile/src/data/entry-distillery-read.ts` / `entry-expression-read.ts` — raw, parameterless current-entry censuses; no `name_override`, drafts, or SQL changes.
- `apps/mobile/app/log/new.tsx` — mount-only reads at the ownDistilleries/ownExpressions effects are the second defect; convert to focus landings with cancellation plus an epoch ref.
- `apps/mobile/src/log/distillery-picker.tsx` / `expression-autocomplete.tsx` — synchronous normalized presentation/dedupe helpers to consume unchanged.
- `apps/mobile/src/strings/en.ts` — consume existing `logDistilleryLabel` and `logExpressionInputLabel`; no new copy or error code.
- Existing `edit*.render.test.tsx` partitions — update only sanctioned section/copy censuses for the two additive controls; retain all prior behavioral assertions.

## Tasks & Acceptance

**Execution:**
- [x] Add failing render coverage for identity pre-fill/edit/touch/dirty/save behavior and focus-refresh/stale-read cases before production changes.
- [x] `apps/mobile/app/entry/[id]/edit.tsx` — add the two bounded plain-text identity controls and wire their stored-truth state through dirty/touched/save handling.
- [x] `apps/mobile/src/data/edit-form-decisions.ts` and `edit-save.atdd.test.ts` — normalize the two projected text columns and pin blank/padding/no-op behavior.
- [x] `apps/mobile/app/log/new.tsx` plus a focused render suite — re-read both censuses on every focus with stale-result suppression and no form reset.
- [x] `apps/mobile/src/data/entry-update-sqlite.atdd.test.ts` — prove sequential three-row correction, final-use removal, clear-to-NULL, and rollback through real reads/writes.
- [x] Update affected existing render partitions and root `AGENTS.md` so prior contracts and the new ownership/freshness rule stay accurate.

**Acceptance Criteria:**
- Given an existing entry, when Edit opens, then its actual distillery and expression values are separately visible and editable, and Name retains its existing independent behavior.
- Given several entries using one custom value, when each stored identity fact is corrected, then future capture suggestions track the committed census after every save and remove the custom value only after its final use ends.
- Given capture remains mounted across an edit or restore, when it regains focus, then both suggestion sources refresh without remounting or disturbing user input.
- Given a failed or unchanged identity edit, when save settles, then existing no-op/rollback/backup semantics and stored suggestions remain truthful.

## Implementation Notes

- Added independent stored-truth distillery/expression controls with 80-character caps, dirty/touched wiring, and save-time trim/NULL normalization; Name semantics and existing save/backup behavior are unchanged.
- Capture now refreshes both own-entry censuses on every focus landing with cancellation and epoch guards. Existing synchronous presentation dedupe and SQL seams are unchanged.
- Added real-SQLite sequential correction, clear, rollback/retry coverage and RNTL focus/stale-response coverage; adjusted existing censuses and router-focus fixtures for the additive fields and focus reads.
- Verified `scripts/dev/test-unit.sh --filter=mobile` (764/764), `scripts/dev/test-unit.sh --render --filter=mobile` (83 suites, 712/712), and `scripts/dev/test-integration.sh` (PASS). Native device interaction evidence was not collected.
- DOX pass: root `AGENTS.md` owns the changed edit and capture freshness contracts and was updated; no applicable child DOX files exist.
- Independent review remediation invalidated old suggestions during refresh, silenced census-only announcements, hardened malformed identity input, and filled lifecycle/naming/no-op/composition coverage. Final verification: 767/767 Node tests, 83 render suites with 722/722 tests, integration PASS, and clean `git diff --check`.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| blind-hunter-1 | medium | patch | A focus-driven false→true suggestion transition reaches the existing announcement effect without a user narrowing action; verified in `new.tsx`. |
| blind-hunter-2 | medium | patch | The previous own-entry lists remain supplied and selectable while replacement reads are pending, so a removed value can be chosen again. |
| blind-hunter-3 | low | patch | `normalizedIdentityFact` calls `.trim()` on every non-null runtime value; malformed non-string values can throw despite the decision module's documented guard. |
| blind-hunter-4 | low | patch | Existing new coverage uses a Name override; the facts-join correction and clear-to-fallback naming path is not proven. |
| blind-hunter-5 | low | patch | Focus tests only resolve successfully; current rejection and obsolete-rejection guards lack direct coverage. |
| blind-hunter-6 | low | patch | Unmount cancellation has no pending-read regression proving late responses cannot commit. |
| blind-hunter-7 | low | patch | The focus test checks Type and expression only; it does not protect the remaining populated form/draft state or prove zero draft writes. |
| blind-hunter-8 | low | patch | Real writes and mounted-focus reads are tested separately; no single regression connects a committed edit to the subsequent focus-driven replacement. |
| blind-hunter-9 | low | patch | A padding-only touched identity edit is covered only at pure diff level, not through runtime no-op, timestamp, backup-event, or exit behavior. |
| blind-hunter-10 | low | patch | Case/whitespace dedupe and final-use removal have separate coverage, but no correction-to-refresh case retains exactly one bundled collision row. |
| edge-case-hunter-1 | medium | patch | Same verified stale-selection window as blind-hunter-2: last-known values are live while current focus reads settle. |
| edge-case-hunter-2 | medium | patch | Same verified census-driven announcement as blind-hunter-1. |
| verification-gap-1 | low | patch | The identity dirty-exit test changes Name first, so the two new identity comparisons can be removed without failing that test. |
| verification-gap-2 | low | patch | Existing stale-response coverage starts a newer epoch; blur-only resolution does not independently prove cleanup cancellation. |
| verification-gap-3 | low | patch | A successful distillery census followed by a rejected refresh is untested, leaving the empty/settled page behavior unprotected. |
| verification-gap-other-1 | medium | patch | Same verified focus-refresh announcement as blind-hunter-1. |

## Design Notes

The two symptoms have independent causes: `Name` is an override, not a distillery/expression editor, and mount-time suggestion snapshots do not observe later writes. Both must be fixed; either alone leaves a reachable stale-suggestion path. Plain-text identity controls avoid changing the established display-name contract or introducing a second picker/navigation mode.

## Verification

**Commands:**
- `scripts/dev/test-unit.sh --filter=mobile` — expected: positive Node test totals, including the real SQLite identity correction matrix.
- `scripts/dev/test-unit.sh --render --filter=mobile` — expected: positive Jest suite/test totals, including new identity and focus-refresh regressions plus all existing edit/capture suites.
- `scripts/dev/test-integration.sh` — expected: all repository gates and integration checks pass.
