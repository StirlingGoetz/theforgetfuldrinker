---
workflowStatus: 'complete'
runKey: 'story-3-2-distillery-picker-from-bundled-data'
runScope: 'story-delta'
parentRunKey: 'epic-3'
lastSaved: '2026-09-02'
---

# Test Design: Story 3.2 — Distillery Picker from Bundled Data (story-delta)

**Date:** 2026-09-02
**Author:** Stirling (TEA story-scoped, Murat role)
**Status:** Approved for ATDD (design only; production implementation has not started)
**Run:** E3-S2 · branch `agent/E3-S2`
**Inputs:** `_bmad-output/test-artifacts/test-design-progress-epic-3.md` (untouched); `_bmad-output/implementation-artifacts/3-2-distillery-picker-from-bundled-data.md`

## Executive Summary

Story 3.2 adds the distillery picker to the `/log/new` capture shell: a bottom-sheet picker fed by the bundled, schema-validated `distilleries.json` through a narrow app-internal adapter, own-record `entries` distilleries pinned on top, live type-to-filter, one-tap select-and-dismiss, an "Other" inline free-text path capped at 80 chars, and a visible reset on type re-key — all page-local and fully offline. The epic strategy's evidence model (L1 adapter/unit, L2 RNTL component, L3 hermetic composed-route offline, no device boundary) carries over unchanged; this delta plans only the new seam and component contracts.

- Risks: 8 story-delta risks; 5 score ≥6.
- Coverage: 16 atomic scenarios — P0 9, P1 7; Unit 3, Component 7, Integration 6, E2E 0.
- Acceptance criteria: AC1 (picker behavior) and AC2 (UX-DR9 page-local extraction) each map to multiple falsifiable scenarios.
- Baseline red: no distillery adapter, no own-record read seam, no picker UI exists; `new.tsx` exposes only the renderless `distilleryFilterKey` seam that this story supersedes.
- Interleave contract: filtering, pinning, and Other-path tests exist and fail before the picker is built. A skip or zero-test run is never green.

## Not in Scope

| Item | Reason | Boundary / mitigation |
|---|---|---|
| Expression autocomplete (3.3) | Story 3.3 owns expression capture. | Picker tests assert only distillery field behavior; no expression seeder or autocomplete assertion. |
| Origin selection completion (3.4) | Story 3.4 owns Origin capture. | 3.1 Origin shell regressions are preserved as green guards only; no new Origin scenario. |
| Save / repository writes (3.9), draft (3.8) | Later stories own writes. | Own-record seam is a READ over seeded `entries` test fixtures; the picker never writes. |
| Shared text-field / `packages/ui-native` promotion | UX-DR9 forbids promotion until a second use. | Extraction-rule test proves no new `packages/ui-native` export and a page-local module. |
| Device/OS matrix | No radio-, OS-, or native-driver-specific acceptance criterion. | Zero-connectivity is falsified by fail-on-call network globals plus static bans (INT-012 pattern). |
| New migration / schema change | None in this story. | Existing 3.1 migration harnesses remain green regression guards, not new evidence. |

## Testability and Evidence Model

- **L1 Unit:** `distillery-options` adapter (type-filtered list from statically imported, validated `distilleries.json`) and own-record read seam (distinct non-null `distillery` values from seeded `entries`). No Expo/native runtime.
- **L2 Component:** existing `mobile#test:render` Jest Expo + RNTL runner renders the composed `/log/new` route; press/type transitions, pin ordering, cap enforcement, dismissal, accessibility props, and announcement spy are observed. Executes through `scripts/dev/test-unit.sh --render --filter=mobile` (dispatch established by Story 3.1; no wrapper change needed).
- **L3 Integration:** static extraction/network/import/string gates plus the hermetic composed-route offline exercise with fail-on-call network globals (3.1-INT-012 pattern), as executable Node/Jest harnesses in the `mobile` workspace.
- **No device level:** Story 3.2 adds no OS-, radio-, or driver-specific criterion; the picker renders from bundled artifacts and the local store. `scripts/dev/test-e2e.sh smoke` stays a broader shell regression, not AC evidence.
- **Positive censuses:** bundled artifact per-type counts are asserted against the artifact itself (scotch 10, bourbon 8, rye 4, rum 4, irish 3, japanese 3, canadian 3, american_single_malt 2, world_whisky 2, other 0); pinned own-record fixture size ≥2; executed suite/test/task counts >0.

### Baseline Evidence

| Surface | Baseline fact | Honest ATDD red |
|---|---|---|
| Adapter | No `distillery-options` module under `apps/mobile/src/data/`. | Unit scaffolds fail with named missing-module exports. |
| Own-record seam | `entry-read.ts` exposes only `readEntryRow` by id; no distinct-distillery read. | Seam scaffolds fail on missing export/behavior. |
| Picker UI | Field renders no bottom-sheet picker; only the renderless `distilleryFilterKey` seam exists. | Render scaffolds fail on absent field/picker/Other contracts. |
| Extraction | `packages/ui-native` exports seven components, none a picker or shared text field. | Extraction test fails if any new shared export or hardcoded copy appears — red pins the contract. |

## Risk Assessment (story-delta)

| ID | Category | Risk | P | I | Score | Test level | Mitigation / verification |
|---|---|---|---:|---:|---:|---|---|
| R-3.2-01 | DATA | Type re-key/deselect leaves stale picker selection, narrowing text, or pinned corpus reachable (extends R-3.1-01). | 3 | 3 | 9 | Component | Populated-state re-key/switch/deselect scaffolds prove selection, filter text, and visible field clear in one transition; externalized announcement emitted. |
| R-3.2-02 | DATA | Own-record read seam returns nulls, duplicates, or ordering drift; a pin duplicates a bundled name for the selected type. | 2 | 3 | 6 | Unit + Component | Seed entries with nulls/dupes/mixed types; assert distinct non-null order; pin-vs-bundled dedupe assertion in the rendered list. |
| R-3.2-03 | OPS | Corpus assertions are vacuous or the artifact drifts, yielding false green on filtering. | 2 | 3 | 6 | Unit | Assert filtered counts against the artifact census per type, including the `other` zero-record boundary (picker still functional). |
| R-3.2-04 | TECH | Picker introduces network, spinner, direct Drizzle, or raw JSON access. | 2 | 3 | 6 | Integration + Unit | Static bans extended to picker modules; adapter consumes validated parsed data only; screen consumes seams, never Drizzle. |
| R-3.2-05 | TECH | A11y failures: silent reset, color-only state, undersized targets, bottom-sheet dismiss not announced, internal type IDs leak into text/labels (F-7-5/F-7-9). | 2 | 2 | 4 | Component | Role/label/state assertions, 44pt/48dp constants, announcement spy, positive absence of internal IDs in the rendered/a11y tree. |
| R-3.2-06 | BUS | Free-text cap ≠80 or enforced upstream of the input boundary; diverges from ratified consistency convention. | 2 | 2 | 4 | Component + Unit | Boundary assertions at 79/80/81 chars on the inline input; cap enforced at the input. |
| R-3.2-07 | BUS | Picker or its text field is promoted to `packages/ui-native` (UX-DR9 violation). | 1 | 3 | 3 | Integration | Extraction-rule static test: no new `packages/ui-native` export, picker module lives under `apps/mobile/app/log/`, externalized-string gate stays green. |
| R-3.2-08 | PERF | Type-to-filter narrowing or pin derivation becomes asynchronous/janky. | 2 | 2 | 4 | Component | Narrowed list asserted immediately after each keystroke; no timers, promises, or loading state. |

High-risk exit rule: R-3.2-01 must be closed; every score ≥6 mitigation (R-3.2-01..04) must have green executable evidence before story completion.

## Contract Pin-Downs for ATDD

### A. Bundled Adapter and Own-Record Seam

1. `getDistilleriesForType(type)` (or shaped equivalent) derives the type-filtered list from the statically imported, `DistilleriesSchema`-validated artifact (mirroring `origin-options.ts`); filtered counts equal the artifact census per type; no network, no runtime file I/O.
2. `other` returns zero bundled records and the picker remains fully functional (pins + "Other" path); no dead or empty UI.
3. Own-record seam returns distinct non-null `distillery` name strings from seeded `entries` rows via the existing `entry-read.ts`/`draft-read.ts` seam rules; the screen never queries Drizzle directly.
4. Pins appear above the bundled list, ordered deterministically; a name present in both seams appears exactly once (pin wins).

### B. Picker Interaction Semantics

1. The "Distillery or brand" field shows placeholders per page spec ("Tap to choose — or skip"); opening renders the bottom-sheet picker.
2. After a type selection, the list equals the type's bundled corpus with own pins on top; before a type selection the picker boundary is explicit (no unfiltered full-corpus dump).
3. Type-to-filter narrows live and synchronously per keystroke; clearing the filter restores the full pinned list.
4. One tap on a row fills the field and dismisses the picker in the same transition.
5. "Other" opens an inline free-text input; input accepts 80 chars and rejects/truncates the 81st at the input boundary.
6. Type re-key or deselect visibly resets the picker selection and filter text and emits the externalized reset announcement; internal type IDs never appear in rendered text or accessibility labels.
7. Offline claim is layered identically to 3.1: static no-network/import proof plus the hermetic composed-route exercise with fail-on-call network globals; no spinner or loading state ever renders.

## Coverage Plan

P0/P1 are business priority. All fast functional scenarios run in PRs through the capped wrappers.

### P0 — Critical

| Test ID | Requirement | Level | Risk | Baseline |
|---|---|---|---|---|
| 3.2-UNIT-001 | Type-filtered bundled corpus with per-type artifact census (≥2 distinct non-empty types) | Unit | R-3.2-03 | Red: adapter absent. |
| 3.2-UNIT-002 | `other` zero-record boundary: empty bundled list, no error | Unit | R-3.2-03 | Red: adapter absent. |
| 3.2-UNIT-003 | Own-record seam: distinct non-null names; dedupe; empty with no entries | Unit | R-3.2-02 | Red: seam absent. |
| 3.2-COMP-001 | Filtered list per selected type; own pins on top; pin/bundled dedupe | Component | R-3.2-02/R-3.2-03 | Red: picker absent. |
| 3.2-COMP-002 | Live type-to-filter narrowing per keystroke; clear restores pinned list | Component | R-3.2-08 | Red: picker absent. |
| 3.2-COMP-003 | One-tap select fills field and dismisses in one transition | Component | AC1 | Red: picker absent. |
| 3.2-COMP-004 | "Other" inline free-text with 80-char boundary (79/80/81) | Component | R-3.2-06 | Red: Other path absent. |
| 3.2-COMP-005 | Type re-key/deselect visibly resets selection + filter + announcement; no internal IDs in a11y tree | Component | R-3.2-01/R-3.2-05 | Red: reset contract absent. |
| 3.2-INT-001 | Hermetic zero-connectivity composed route: picker open/filter/select/Other/back with fail-on-call network globals; no spinner | Integration | R-3.2-04 | Red until picker exists and composed exercise completes with zero calls. |

### P1 — High

| Test ID | Requirement | Level | Risk | Baseline |
|---|---|---|---|---|
| 3.2-COMP-006 | `other` type: picker opens with pins (if any) + "Other" path, no dead UI | Component | R-3.2-03 | Red: picker absent. |
| 3.2-COMP-007 | A11y: roles/labels/states, 44pt/48dp targets, non-color state signals, sheet dismiss announced | Component | R-3.2-05 | Red: picker absent. |
| 3.2-INT-002 | Extraction rule: no new `packages/ui-native` export; picker module page-local under `apps/mobile/app/log/`; no deep imports | Integration | R-3.2-07 | Red: pins the contract against any promotion. |
| 3.2-INT-003 | String gate: all picker copy externalized in `apps/mobile/src/strings/en.ts`; no hardcoded JSX copy | Integration | R-3.2-04/R-3.2-05 | Red until copy is externalized; gate stays green-when-clean. |
| 3.2-INT-004 | Static bans extended to picker modules: no network primitive, direct Drizzle, runtime I/O, spinner | Integration | R-3.2-04 | Red until module exists and scans clean. |
| 3.2-INT-005 | No-false-green census: positive suite/test/task counts in render and Node lanes; zero skips | Integration | OPS | Red on zero-work output. |
| 3.2-INT-006 | 3.1 regression guards stay green (chrome, cascade, migration, strings/tokens, 3.1-INT-012) | Integration | Regression | Green guard; any attributed red is a defect. |

Planned coverage: 16 scenarios — P0 9, P1 7; Unit 3, Component 7, Integration 6, E2E 0.

## AC → Risk → Test Traceability

| AC | Risks | Tests | Count |
|---|---|---|---:|---:|
| AC1 (filtered/pinned/filter/select/Other/reset/offline/no-spinner) | R-3.2-01/02/03/04/05/06/08 | UNIT-001–003, COMP-001–007, INT-001, INT-004–005 | 13 |
| AC2 (page-local, no `packages/ui-native` promotion) | R-3.2-07 | INT-002, INT-003 | 2 |

Every AC and every story-delta risk maps to at least one falsifiable scenario; 3.2-INT-006 guards cross-story regression.

## NFR Planning

| Category | Contract | Planned validation | Risk |
|---|---|---|---|
| Offline reliability (NFR-3) | Picker renders from bundled artifact + local store; no network wait, no spinner. | Unit adapter ban + INT-001 zero-call composed exercise + INT-004 static bans. | R-3.2-04 |
| Accessibility (NFR-12) | 44pt/48dp, non-color signals, SR reset/dismiss announcements, no internal IDs. | COMP-005/007 executed assertions. | R-3.2-05 |
| Performance | Live narrowing/dismissal synchronous; no loading phase. | COMP-002/003 immediate-transition assertions; no numeric threshold invented. | R-3.2-08 |
| Maintainability | Page-local extraction; seam-rules data access; token-only UI. | INT-002/003/004 gates + 3.1 regression harnesses. | R-3.2-07 |

## Execution Strategy and Gates

- **Render lane:** `scripts/dev/test-unit.sh --render --filter=mobile` — owns all COMP scenarios and INT-001. Positive Turbo + Jest suite/test totals required.
- **Node lane:** `scripts/dev/test-unit.sh --filter=mobile` — owns UNIT-001–003 and INT-002–005 Node harnesses.
- **Repository regression:** `scripts/dev/test-integration.sh` at terminal verification only; no Story 3.2 scenario inherits green from an unexecuted tail.
- **No-false-green:** P0 100%, P1 ≥95% with no failed P1; AC coverage 100%; all score ≥6 mitigations green; artifact census, fixture census, and executed counts positive; no `.skip`/conditional/zero-test green.

## Specialist Obligations (review wave risk tags)

| Risk tag | Activated? | Justification |
|---|---|---|
| accessibility | **YES** | SR reset announcement must survive the 3.1 → 3.2 supersedure of the renderless seam; new bottom-sheet/dismiss semantics, pin/selection state, non-color signals, and the F-7-5/F-7-9 internal-ID ban all need specialist review of COMP-005/007 evidence. |
| migration-data | NO | No schema change; own-record seam reads the existing 3.1 `entries` table through established seam rules. 3.1 migration harnesses remain regression guards only. |
| security-privacy | NO | No new network, telemetry, or key/connection behavior; offline static bans already gate the change. |
| shared-api | NO (guard-only) | No shared API is added; the extraction rule is enforced by INT-002 as a negative-assertion test, not a shared-contract review surface. |
| external-integration | NO | Fully offline, local-only; no service contract. |
| infrastructure | NO | Render + Node lanes already exist and are wrapper-exposed since Story 3.1; no runner or CI change in this story. |

## ATDD Handoff — Red-Phase Scaffolds (must exist and fail BEFORE implementation)

| # | File | Lane | Must eventually prove |
|---|---|---|---|
| 1 | `apps/mobile/src/data/distillery-options.atdd.test.ts` | `scripts/dev/test-unit.sh --filter=mobile` | UNIT-001/002: type-filtered corpus with per-type artifact census; `other` zero-record boundary; validated-boundary consumption; no network/I-O. |
| 2 | `apps/mobile/src/data/entry-distillery-read.atdd.test.ts` | `scripts/dev/test-unit.sh --filter=mobile` | UNIT-003: distinct non-null own-record `distillery` names over seeded `entries`; dedupe; empty-set behavior; read-only seam. |
| 3 | `apps/mobile/app/log/distillery-picker.render.test.tsx` | `scripts/dev/test-unit.sh --render --filter=mobile` | COMP-001–007 + INT-001: filtered listing, pin order + dedupe, live narrowing, one-tap fill+dismiss, Other 80-char boundary, `other`-type dead-UI guard, visible reset + announcement + internal-ID ban, a11y roles/targets, hermetic zero-connectivity composed-route exercise. |
| 4 | `apps/mobile/src/data/picker-extraction.atdd.test.ts` | `scripts/dev/test-unit.sh --filter=mobile` | INT-002/004: static extraction rule — no new `packages/ui-native` export, picker module page-local under `apps/mobile/app/log/`, no deep imports, no network/Drizzle/spinner primitives in picker modules. |

Scaffold rules: zero skips; every red names a missing Story 3.2 production behavior or pinned contract, never a skipped native precondition; existing 3.1 render/Node guards remain green and unweakened (only the superseded `distilleryFilterKey` seam-only placeholder behavior may change, per story spec decision 5).

## Deviation Register

| # | Decision | Reason |
|---|---|---|
| D-01 | Single story-level brief artifact; no separate story progress checkpoint file. | Loop adapter prefers one brief; epic checkpoint `test-design-progress-epic-3.md` remains the unmodified strategy record. |
| D-02 | No device/E2E scenario in the story delta. | Story has no OS/radio/driver-specific criterion; offline contract is falsified by INT-001 fail-on-call composition plus static bans (precedent: 3.1 D-03). |
| D-03 | Accessibility is the only activated review-wave risk tag. | All other tag categories have no new contract under test in this story (rationale in Specialist Obligations). |

## Assumptions and Dependencies

1. `distilleries.json` remains the Story 2.5 validated artifact at `apps/mobile/src/assets/data/` with the per-type census cited in the story spec; ATDD fails by name if the census precondition is false.
2. The Story 3.1 render lane (`mobile#test:render` via `--render --filter=mobile`) and hermetic composed-route pattern remain executable and unweakened.
3. `entries` rows used by pinning fixtures are inserted through test-only setup, not production writers (3.9 owns writes).

---
Generated by BMad TEA `bmad-testarch-test-design` (story-delta adapter) for implementation-loop step 4.
