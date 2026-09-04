---
workflowStatus: 'complete'
runKey: 'story-3-3-expression-capture-with-own-catalog-autocomplete'
runScope: 'story-delta'
parentRunKey: 'epic-3'
lastSaved: '2026-09-04'
---

# Test Design: Story 3.3 — Expression Capture with Own-Catalog Autocomplete (story-delta)

**Date:** 2026-09-04
**Author:** Stirling (TEA story-scoped, Murat role)
**Status:** Approved for ATDD (design only; production implementation has not started)
**Run:** E3-S3 · branch `agent/E3-S3`
**Inputs:** `_bmad-output/test-artifacts/test-design-progress-epic-3.md` (untouched); `_bmad-output/implementation-artifacts/3-3-expression-capture-with-own-catalog-autocomplete.md`

## Executive Summary

Story 3.3 adds the optional Expression free-text field to the `/log/new` capture shell between the distillery field and the Origin shell: a page-local RN `TextInput` (placeholder “Which bottling? (optional)”) whose autocomplete row above the keyboard is fed **only** from the user's own `entries.expression` values through a narrow read seam — local query, instant, no network, no spinner — hidden entirely when the catalog is empty or nothing matches (no dead UI); Return/keyboard dismiss keeps the entered text; the 80-char cap is enforced at the `onChangeText` boundary (3.2 "Other" convention); and the field participates in the existing 3.1 type-cascade dependent reset. The epic strategy's evidence model (L1 seam/unit, L2 RNTL component, L3 hermetic composed-route offline + static gates, no device boundary) carries over unchanged; this delta plans only the new seam and field/autocomplete contracts.

- Risks: 9 story-delta risks; 5 score ≥6.
- Coverage: 15 atomic scenarios — P0 8, P1 7; Unit 2, Component 7, Integration 6, E2E 0.
- Acceptance criteria: the story's single AC (own-catalog autocomplete source/visibility, Return-keeps-text, 80-char cap) maps to multiple falsifiable scenarios; every story-delta risk maps to at least one scenario.
- Baseline red: no expression read seam, no expression field/autocomplete module, no `logExpression*` string keys exist; `new.tsx` ends at the shipped 3.2 distillery field.
- Interleave contract: autocomplete-source, empty-catalog-hidden, keyboard-behavior/Return-keeps-text, and 80-char-cap tests exist and fail before implementation. A skip or zero-test run is never green.

## Not in Scope

| Item | Reason | Boundary / mitigation |
|---|---|---|
| Origin capture (3.4) | Story 3.4 owns Origin behavior. | 3.1 Origin shell regressions are preserved as green guards only; no new Origin scenario. |
| Flavor tags (3.5), sliders (3.6), derived naming (3.7) | Later stories own these fields/derivations. | Expression field asserts only its own capture/autocomplete contracts; no derived display-name assertion. |
| Draft persistence (3.8), save / repository writes (3.9) | Later stories own writes. | The expression seam is a READ over seeded `entries` fixtures inserted through test-only setup; the field never writes. |
| Shared text-field / `packages/ui-native` promotion | UX-DR9 forbids promotion until a second use (Story 4.7 edit-mode is the decision point). | Extraction-rule test proves no new `packages/ui-native` export and a page-local module under `apps/mobile/src/log/`. |
| Any production module under `app/` | CR-3.2-01: expo-router 57.0.12 route-registers every nested file under `app/`. | Only the existing route and colocated render tests live under `app/log/`; static extraction test scans the placement. |
| Device/OS matrix | No OS-, radio-, or driver-specific acceptance criterion. | Zero-connectivity is falsified by fail-on-call network globals plus static bans (3.1-INT-012 pattern). |
| New migration / schema change | None in this story; `entries.expression` ships nullable text in 3.1. | Existing 3.1 migration harnesses remain green regression guards, not new evidence. |

## Testability and Evidence Model

- **L1 Unit:** own-catalog expression read seam (`readOwnExpressions`, mirroring `entry-distillery-read.ts` — one SELECT over `entries`, injectable `RowQuery`, distinct non-null/non-blank values, rejected seam → empty set). No Expo/native runtime.
- **L2 Component:** existing `mobile#test:render` Jest Expo + RNTL runner renders the composed `/log/new` route; typing, suggestion visibility/source, row hidden states, Return/dismiss retention, cap enforcement, cascade reset, and accessibility props are observed. Executes through `scripts/dev/test-unit.sh --render --filter=mobile` (dispatch established by Story 3.1; no wrapper change needed).
- **L3 Integration:** static extraction/network/import/string gates plus the hermetic composed-route offline exercise with fail-on-call network globals (3.1-INT-012 / 3.2-INT-001 pattern), as executable Node/Jest harnesses in the `mobile` workspace.
- **No device level:** Story 3.3 adds no OS-, radio-, or driver-specific criterion; the field resolves from the local store only. `scripts/dev/test-e2e.sh smoke` stays a broader shell regression, not AC evidence.
- **Positive censuses:** seeded own-record fixture size ≥2 for presence arms and exactly 0 for the absence arm; executed suite/test/task counts >0.

### Baseline Evidence

| Surface | Baseline fact | Honest ATDD red |
|---|---|---|
| Read seam | `apps/mobile/src/data/` has `entry-distillery-read.ts`; no expression read export exists. | Seam scaffolds fail on missing export/behavior. |
| Field/autocomplete UI | `apps/mobile/src/log/` ships only `distillery-picker.tsx`; no expression module; the renderless `distilleryFilterKey` seam and picker are the last capture control. | Render scaffolds fail on absent field/autocomplete contracts. |
| Strings | `strings/en.ts` owns `logDistillery*` keys; no `logExpression*` keys exist. | String-gate scaffolds fail until copy is externalized. |
| Extraction | `packages/ui-native` exports seven components, none a text field. | Extraction test fails if any new shared export or `app/log/` production module appears — red pins the contract. |

## Risk Assessment (story-delta)

| ID | Category | Risk | P | I | Score | Test level | Mitigation / verification |
|---|---|---|---|---:|---:|---|---|
| R-3.3-01 | DATA | Type re-key/deselect leaves a stale expression value or visible suggestion row reachable (extends R-3.1-01). | 3 | 3 | 9 | Component | Populated-state re-key/switch/deselect scaffolds prove the entered expression and any visible row clear in one transition, consistent with the distillery reset contract. |
| R-3.3-02 | DATA | Suggestions draw from a wrong source (bundled artifacts/Other text) or the seam returns nulls, blanks, or duplicates. | 2 | 3 | 6 | Unit + Component | Seed entries with nulls/blanks/dupes; assert distinct non-null order; render assertions prove seeded own values drive presence and bundled/foreign strings are absent. |
| R-3.3-03 | OPS | Suggestion/visibility assertions are vacuous, yielding false green (e.g., row absent because feature absent). | 2 | 3 | 6 | Unit + Component | Presence and absence arms both seeded and asserted; empty-catalog and no-match arms assert the row's entire absence against a rendered, otherwise-working field; executed counts positive. |
| R-3.3-04 | TECH | Autocomplete introduces network, spinner, direct Drizzle, or async deferral (extends R-3.1-06 / R-3.2-04). | 2 | 3 | 6 | Integration + Unit | Static bans extended to expression modules (network/Drizzle/I-O/spinner/scheduling primitives); screen consumes the seam only; hermetic zero-call composed exercise. |
| R-3.3-05 | TECH | A11y failures: silent reset/show-hide, color-only state, undersized suggestion targets, missing input role/label, internal IDs leak into text/labels (F-7-5/F-7-9). | 2 | 2 | 4 | Component | Role/label/state assertions, 44pt/48dp constants, non-color signals, positive absence of internal IDs in the rendered/a11y tree. |
| R-3.3-06 | BUS | Return key or keyboard dismiss loses the entered text (core AC). | 2 | 3 | 6 | Component | Explicit Return-press and dismiss-path assertions prove the field retains the exact entered text; no clear-on-blur behavior. |
| R-3.3-07 | BUS | Free-text cap ≠80 or enforced upstream of the input boundary / as an error; diverges from ratified consistency convention. | 2 | 2 | 4 | Component + Unit | Boundary assertions at 79/80/81 chars at `onChangeText` (slice + `maxLength`), never an error — 3.2 "Other" convention. |
| R-3.3-08 | BUS | Field/autocomplete promoted to `packages/ui-native` or placed under route-scanned `app/` (UX-DR9 / CR-3.2-01). | 1 | 3 | 3 | Integration | Extraction-rule static test: no new `packages/ui-native` export; module under `apps/mobile/src/log/`; no new production file under `app/log/`; string gate stays green. |
| R-3.3-09 | PERF | Suggestion matching becomes asynchronous/janky or gated behind a loading phase. | 2 | 2 | 4 | Component | Suggestions asserted immediately after each keystroke; no timers, promises, or loading state in the visible path. |

High-risk exit rule: R-3.3-01 must be closed; every score ≥6 mitigation (R-3.3-01, R-3.3-02, R-3.3-03, R-3.3-04, R-3.3-06) must have green executable evidence before story completion.

## Contract Pin-Downs for ATDD

### A. Own-Catalog Expression Read Seam

1. `readOwnExpressions(query: RowQuery)` (shaped verbatim on `entry-distillery-read.ts`) issues exactly one SELECT-only statement over the local `entries` table via the injectable `RowQuery`; the screen never queries Drizzle.
2. Returns distinct non-null/non-blank `expression` strings in first-seen order; an empty `entries` table resolves to an empty suggestion set, never an error.
3. A rejected seam (store not booted) resolves to an empty suggestion set — never an error path (2.4 not-found ownership pattern retained from 3.2).
4. Suggestions derive ONLY from this seam: bundled artifacts contain no expressions; no other source feeds the row.

### B. Field and Autocomplete Interaction Semantics

1. The Expression input renders per the authoritative page spec (`log-flow-expression-input`): optional, placeholder "Which bottling? (optional)", positioned between the distillery field and the Origin shell.
2. With a non-empty matching own catalog, the autocomplete row appears above the keyboard and narrows synchronously as the user types; matching is instant and local — no network, no spinner, no loading state.
3. The row is entirely hidden (unmounted — zero queryable nodes, not an empty placeholder row) when the catalog is empty or when nothing matches; visible entered text is unaffected.
4. Return key and keyboard dismiss keep the entered text verbatim; no clear-on-blur.
5. The input accepts 80 chars and rejects/truncates the 81st at the `onChangeText` boundary (slice + `maxLength`), never an error; display wraps, never truncates.
6. Type re-key or deselect visibly resets the expression value and any visible suggestion row in the same transition as the existing dependent reset; internal IDs never appear in rendered text or accessibility labels.
7. Offline claim is layered identically to 3.1/3.2: static no-network/import proof plus the hermetic composed-route exercise with fail-on-call network globals.

## Coverage Plan

P0/P1 are business priority. All fast functional scenarios run in PRs through the capped wrappers.

### P0 — Critical

| Test ID | Requirement | Level | Risk | Baseline |
|---|---|---|---|---|
| 3.3-UNIT-001 | Distinct non-null/non-blank own `expression` values over seeded `entries`; one SELECT-only statement; excludes blanks/nulls/dupes | Unit | R-3.3-02 | Red: seam absent. |
| 3.3-UNIT-002 | Rejected seam (store not booted) resolves to an empty set; empty table → empty set; never an error | Unit | R-3.3-02 | Red: seam absent. |
| 3.3-COMP-001 | Autocomplete source: row shows only seeded own expressions matching the typed text; bundled/foreign strings absent; narrows per keystroke | Component | R-3.3-02/R-3.3-03/R-3.3-09 | Red: field/row absent. |
| 3.3-COMP-002 | Empty-catalog hidden: with zero seeded expressions the row is entirely unmounted (zero dead UI); field still fully functional | Component | R-3.3-03 | Red: field/row absent. |
| 3.3-COMP-003 | Return key and keyboard dismiss each keep the exact entered text | Component | R-3.3-06 | Red: contract absent. |
| 3.3-COMP-004 | 80-char boundary at `onChangeText` (79/80/81); no error, no upstream enforcement | Component | R-3.3-07 | Red: input absent. |
| 3.3-COMP-005 | Type re-key/deselect visibly resets the expression value and suggestion row in one transition | Component | R-3.3-01 | Red: wiring absent. |
| 3.3-INT-001 | Hermetic zero-connectivity composed route: type → type expression → autocomplete → Return/dismiss → re-key with fail-on-call network globals; no spinner | Integration | R-3.3-04 | Red until module exists and composed exercise completes with zero calls. |

### P1 — High

| Test ID | Requirement | Level | Risk | Baseline |
|---|---|---|---|---|
| 3.3-COMP-006 | No-match state: catalog non-empty but nothing matches → row hidden; entered text retained | Component | R-3.3-03 | Red: field/row absent. |
| 3.3-COMP-007 | A11y: input role/label, 44pt/48dp suggestion targets, non-color state signals, no internal IDs in the a11y tree | Component | R-3.3-05 | Red: field/row absent. |
| 3.3-INT-002 | Extraction rule: no new `packages/ui-native` export; expression/autocomplete module page-local under `apps/mobile/src/log/`; no new production file under `app/log/` | Integration | R-3.3-08 | Red: pins the contract against any promotion/misplacement. |
| 3.3-INT-003 | String gate: all expression copy/labels externalized as `logExpression*` keys in `apps/mobile/src/strings/en.ts`; no hardcoded JSX copy | Integration | R-3.3-05 | Red until copy is externalized; gate stays green-when-clean. |
| 3.3-INT-004 | Static bans extended to expression modules: no network primitive, direct Drizzle, runtime I/O, spinner, or scheduling primitives | Integration | R-3.3-04 | Red until module exists and scans clean. |
| 3.3-INT-005 | No-false-green census: positive suite/test/task counts in render and Node lanes; zero skips | Integration | OPS | Red on zero-work output. |
| 3.3-INT-006 | 3.1/3.2 regression guards stay green (chrome, cascade, migration, picker, strings/tokens, 3.1-INT-012, 3.2-INT-001) | Integration | Regression | Green guard; any attributed red is a defect. |

Planned coverage: 15 scenarios — P0 8, P1 7; Unit 2, Component 7, Integration 6, E2E 0.

## AC → Risk → Test Traceability

| AC | Risks | Tests | Count |
|---|---|---|---:|---:|
| AC1 (own-only source, local/instant/no network; row hidden when empty; Return/dismiss keeps text; 80-char cap; cascade reset; page-local) | R-3.3-01/02/03/04/05/06/07/08/09 | UNIT-001–002, COMP-001–007, INT-001–005 | 14 |

The story ships one AC; it and every story-delta risk map to at least one falsifiable scenario; 3.3-INT-006 guards cross-story regression.

## NFR Planning

| Category | Contract | Planned validation | Risk |
|---|---|---|---|
| Offline reliability (NFR-3/AD-1) | Autocomplete resolves from the local `entries` store only; no network wait, no spinner, no loading state. | UNIT seam ban + INT-001 zero-call composed exercise + INT-004 static bans. | R-3.3-04 |
| Accessibility (NFR-12) | Input role/label, 44pt/48dp suggestion targets, non-color signals, no internal IDs (F-7-5/F-7-9). | COMP-005/007 executed assertions. | R-3.3-05 |
| Performance | Suggestions synchronous per keystroke; no loading phase. No numeric threshold invented (epic `UNKNOWN` convention). | COMP-001/006 immediate-transition assertions; INT-004 scheduling-primitive ban. | R-3.3-09 |
| Maintainability | UX-DR9 page-local extraction; seam-rules data access; externalized copy; token-only UI. | INT-002/003/004 gates + 3.1/3.2 regression harnesses. | R-3.3-08 |

## Execution Strategy and Gates

- **Render lane:** `scripts/dev/test-unit.sh --render --filter=mobile` — owns all COMP scenarios and INT-001. Positive Turbo + Jest suite/test totals required.
- **Node lane:** `scripts/dev/test-unit.sh --filter=mobile` — owns UNIT-001/002 and INT-002–005 Node harnesses.
- **Repository regression:** `scripts/dev/test-integration.sh` at terminal verification only; no Story 3.3 scenario inherits green from an unexecuted tail.
- **No-false-green:** P0 100%, P1 ≥95% with no failed P1; AC coverage 100%; all score ≥6 mitigations green; seeded-fixture census and executed counts positive; no `.skip`/conditional/zero-test green.

## Specialist Obligations (review wave risk tags)

| Risk tag | Activated? | Justification |
|---|---|---|
| accessibility | **YES** | New text input and show/hide suggestion row add focus, role/label, target-size, and non-color contracts; reset consistency must survive the 3.1/3.2 announcement surface; the F-7-5/F-7-9 internal-ID ban applies to a new interactive surface — specialist review of COMP-005/007 evidence. |
| migration-data | NO | No schema change; the seam reads the existing 3.1 `entries.expression` column through established seam rules. 3.1 migration harnesses remain regression guards only. |
| security-privacy | NO | No new network, telemetry, or key/connection behavior; offline static bans already gate the change. |
| shared-api | NO (guard-only) | No shared API is added; the extraction rule is enforced by INT-002 as a negative-assertion test, not a shared-contract review surface. |
| external-integration | NO | Fully offline, local-only; no service contract. |
| infrastructure | NO | Render + Node lanes already exist and are wrapper-exposed since Story 3.1; no runner or CI change in this story. |

## ATDD Handoff — Red-Phase Scaffolds (must exist and fail BEFORE implementation)

| # | File | Lane | Must eventually prove |
|---|---|---|---|
| 1 | `apps/mobile/src/data/entry-expression-read.atdd.test.ts` | `scripts/dev/test-unit.sh --filter=mobile` | UNIT-001/002 (autocomplete-source): distinct non-null/non-blank own `expression` values over seeded `entries`; one SELECT-only `RowQuery` statement; empty-table and rejected-seam → empty set; never bundled artifacts, never a write. |
| 2 | `apps/mobile/app/log/expression-autocomplete.render.test.tsx` | `scripts/dev/test-unit.sh --render --filter=mobile` | COMP-001–007 + INT-001: own-only suggestion source narrows per keystroke; **empty-catalog-hidden** (row unmounted, seeded census ≥2 presence arm / 0 absence arm); **keyboard-behavior/Return-keeps-text** (Return and dismiss each retain exact text); **80-char cap** (79/80/81 at `onChangeText`); type re-key visible reset; a11y roles/targets/no internal IDs; hermetic zero-connectivity composed-route exercise. |
| 3 | `apps/mobile/src/data/expression-extraction.atdd.test.ts` | `scripts/dev/test-unit.sh --filter=mobile` | INT-002/004: static extraction rule — no new `packages/ui-native` export, module page-local under `apps/mobile/src/log/`, no new production file under `app/log/`, no network/Drizzle/I-O/spinner/scheduling primitives in expression modules. |

Scaffold rules: zero skips; every red names a missing Story 3.3 production behavior or pinned contract, never a skipped native precondition; existing 3.1/3.2 render/Node guards remain green and unweakened.

## Deviation Register

| # | Decision | Reason |
|---|---|---|
| D-01 | Single story-level brief artifact; no separate story progress checkpoint file. | Loop adapter prefers one brief; epic checkpoint `test-design-progress-epic-3.md` remains the unmodified strategy record. |
| D-02 | No device/E2E scenario in the story delta. | Story has no OS/radio/driver-specific criterion; the offline contract is falsified by INT-001 fail-on-call composition plus static bans (precedent: 3.1 D-03, 3.2 D-02). |
| D-03 | Accessibility is the only activated review-wave risk tag. | All other tag categories have no new contract under test in this story (rationale in Specialist Obligations). |
| D-04 | Suggestion-row tap-to-fill is intentionally not pinned as a contract. | Neither the AC nor the authoritative `log-flow-expression-input` spec requires tap-fill; pinning it would invent behavior. Visibility/source/cap/retention/reset are the falsifiable contracts. |

## Assumptions and Dependencies

1. The 3.1 `entries` migration stores `expression` as nullable text; ATDD fails by name if the precondition is false.
2. The Story 3.1 render lane (`mobile#test:render` via `--render --filter=mobile`) and the hermetic composed-route pattern remain executable and unweakened.
3. `entries` rows used by suggestion fixtures are inserted through test-only setup, not production writers (3.9 owns writes).
4. Placement follows the CR-3.2-01 ruling: feature module under `apps/mobile/src/log/`, render tests colocated at `apps/mobile/app/log/`.

---
Generated by BMad TEA `bmad-testarch-test-design` (story-delta adapter) for implementation-loop step 4.
