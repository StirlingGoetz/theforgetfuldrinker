---
workflowStatus: 'complete'
runKey: 'story-3-4-adaptive-origin-selection'
runScope: 'story-delta'
parentRunKey: 'epic-3'
lastSaved: '2026-09-05'
---

# Test Design: Story 3.4 — Adaptive Origin Selection (story-delta)

**Date:** 2026-09-05
**Author:** Stirling (TEA story-scoped, Murat role)
**Status:** Approved for ATDD (design only; production implementation has not started)
**Run:** E3-S4 · branch `agent/E3-S4`
**Inputs:** `_bmad-output/test-artifacts/test-design-progress-epic-3.md` (untouched); `_bmad-output/implementation-artifacts/3-4-adaptive-origin-selection.md`

## Executive Summary

Story 3.4 raises the shipped 3.1 Origin shell to full FR-5 behavior: the option set keys to Spirit Type from the validated bundled adapter, `PRESELECT_MAP` is exposed through a narrow app-internal accessor (`getPreselectedOriginForType`) seeding Ireland/Japan/Canada for irish/japanese/canadian types as a real changeable selected chip, re-tap deselects, and the type re-key clears a now-invalid origin visibly while firing the frozen SR copy "Origin options changed. Previous origin cleared." once per transition — additive to the pinned 3.2/3.3 announcement gating, which stays byte-identical. The epic strategy's evidence model (L1 seam/unit, L2 RNTL component, L3 hermetic composed-route offline + static gates, no device boundary) carries over unchanged; this delta plans only the new preselection seam, tap/re-key contracts, and announcement path.

- Risks: 9 story-delta risks; 6 score ≥6 (one score 9 blocker).
- Coverage: 15 atomic scenarios — P0 8, P1 7; Unit 2, Component 7, Integration 6, E2E 0.
- Acceptance criteria: the story's single AC (type-keyed set, pinned pre-selection, re-tap deselect, visible clear + frozen announcement on re-key) maps to multiple falsifiable scenarios; every story-delta risk maps to at least one scenario.
- Baseline red: no `getPreselectedOriginForType` accessor on `apps/mobile/src/data/origin-options.ts` (only `parseOriginOptionsArtifact`/`getOriginOptionsForType` exist); no `logOriginRekeyAnnouncement` key in `strings/en.ts`; `updateType` clears origin silently — no frozen announcement path exists.
- Interleave contract: preselection seam, type-keyed inventory, tap-to-change/re-tap-deselect, and frozen-announcement re-key tests exist and fail before implementation. A skip or zero-test run is never green.

## Not in Scope

| Item | Reason | Boundary / mitigation |
|---|---|---|
| Flavor tags (3.5), sliders (3.6), derived naming (3.7) | Later stories own these fields/derivations. | Origin row asserts only its own keying/preselection/re-key contracts. |
| Draft persistence (3.8), save / repository writes (3.9) | Later stories own writes. | Origin selection remains in-memory screen state; no write path under test. |
| Edit-mode origin behavior (E4) | Edit flow owns the adaptive edit-mode re-key (`adaptiveKey`/`onResetAnnouncement` already ships in `ChipGroup`). | FR-24 parity is pinned as behavioral consistency of the capture-mode re-key contract (clear + announce), not edit-mode rewiring. |
| Free-text origin input for world_whisky/other (free kinds) | Page-spec component inventory ships only `log-flow-origin-chips`; story Decision 3 forbids inventing an affordance. | Free-kind types assert the enabled row with zero rendered chips; no input affordance may appear. |
| New `packages/ui-native` export / `packages/validation` change | Story Decision 4: all behavior lands in `apps/mobile`; the 5-mode matrix and `PRESELECT_MAP` already ship. | Extraction-rule test proves no new shared export and no app-side re-derived preselect map. |
| Any production module under `app/` | CR-3.2-01: expo-router route-registers nested files. | Only the existing route and colocated render tests live under `app/log/`; static extraction test scans the placement. |
| Device/OS matrix | No OS-, radio-, or driver-specific acceptance criterion. | Zero-connectivity is falsified by fail-on-call network globals plus static bans (3.1-INT-012 pattern). |

## Testability and Evidence Model

- **L1 Unit:** preselection accessor on the existing adapter `apps/mobile/src/data/origin-options.ts` (consumes exported `PRESELECT_MAP`; exact pairs irish→Ireland, japanese→Japan, canadian→Canada; null elsewhere); artifact-derived corpus derivations (disjoint option sets; preselected value ∈ keyed set). No Expo/native runtime.
- **L2 Component:** existing `mobile#test:render` Jest Expo + RNTL runner renders the composed `/log/new` route; keyed chip inventory, pre-selected chip presentation (filled, selected a11y state, changeable), tap-to-change/re-tap-deselect, visible re-key clear, announcement fire/non-fire/idempotence, and accessibility props are observed. Executes through `scripts/dev/test-unit.sh --render --filter=mobile` (dispatch established by Story 3.1; no wrapper change needed).
- **L3 Integration:** static extraction/network/import/string gates plus the hermetic composed-route offline exercise with fail-on-call network globals (3.1-INT-012 / 3.2-INT-001 pattern), as executable Node/Jest harnesses in the `mobile` workspace.
- **No device level:** Story 3.4 adds no OS-, radio-, or driver-specific criterion; keying and pre-selection resolve synchronously from the bundled corpus. `scripts/dev/test-e2e.sh smoke` stays a broader shell regression, not AC evidence.
- **Positive censuses:** option inventories asserted with positive per-type chip counts; presence (preselection-arm type) and absence (free kind, no-preselection type) arms both exercised; executed suite/test/task counts >0.

### Baseline Evidence

| Surface | Baseline fact | Honest ATDD red |
|---|---|---|
| Preselection seam | `origin-options.ts` exports only `parseOriginOptionsArtifact`/`getOriginOptionsForType`; no preselect accessor. | Seam scaffolds fail on missing export/behavior. |
| Corpus derivation | `origin-options.atdd.test.ts` (3.1) covers adapter shape; no preselection-membership or disjoint-inventory story arms. | New corpus arms fail until the accessor/derivation contract exists. |
| Re-key announcement | `updateType` clears origin silently; no `logOriginRekeyAnnouncement` string key; frozen copy absent. | Render scaffolds fail on the missing announcement path/copy. |
| Strings | `strings/en.ts` owns `logOriginLabel` and `logTypeDependentResetAnnouncement`; no re-key key exists. | String-gate scaffolds fail until the frozen copy is externalized verbatim. |
| Extraction | `ChipGroup` (5 modes) and `PRESELECT_MAP` already ship in shared packages. | Extraction test fails if any new shared export or app-side private preselect map appears — red pins the contract. |

## Risk Assessment (story-delta)

| ID | Category | Risk | P | I | Score | Test level | Mitigation / verification |
|---|---|---|---|---:|---:|---|---|
| R-3.4-01 | DATA | Type re-key/deselect leaves a stale origin selection reachable or clears silently (announcement missing/wrong) — extends R-3.1-01, the epic score-9 blocker surface. | 3 | 3 | 9 | Component | Populated-state re-key/deselect scaffolds prove the selection lifts visibly in one transition and the frozen announcement fires byte-exact exactly once. |
| R-3.4-02 | DATA | Preselection derived from a wrong source (private app-side map, re-typed literal) or applied to wrong/extra types. | 2 | 3 | 6 | Unit + Component | Adapter-accessor tests assert the exact three pinned pairs from exported `PRESELECT_MAP` and null for all other types; render arms prove Ireland/Japan/Canada per type. |
| R-3.4-03 | OPS | Chip-inventory or announcement assertions are vacuous, yielding false green (F-7-13: re-typed literals, testID-only probes). | 2 | 3 | 6 | Unit + Component | Option sets derived from the bundled artifact through the app adapter (≥3 disjoint types + free kind); announcements asserted by exact string through the `AccessibilityInfo` channel; executed counts positive. |
| R-3.4-04 | TECH | Keying/preselection introduces network, spinner, async deferral, raw JSON, or a direct `packages/validation` import from the screen (extends R-3.1-06 / R-3.2-04). | 2 | 3 | 6 | Integration + Unit | Static bans extended to origin modules (network/Drizzle/raw-JSON/spinner/scheduling primitives/screen-side package import); screen consumes the app adapter only; hermetic zero-call composed exercise. |
| R-3.4-05 | TECH | A11y failures: announcement double-fires from render re-entry, pre-selected chip rendered as gray placeholder instead of a real selected chip, color-only state, undersized targets, internal-ID leak (F-7-3/F-7-5/F-7-9). | 2 | 2 | 4 | Component | Announce-on-transition idiom asserted (single fire per transition, none on render re-entry); selected-state a11y props, 44pt/48dp constants, non-color signals, positive absence of internal IDs. |
| R-3.4-06 | BUS | Pre-selected chip is not changeable (tap to change fails) or re-tap deselect is broken — core FR-5 contract. | 2 | 3 | 6 | Component | Tap-to-change moves the selection off the pre-set value; re-tap on the selected chip clears to none; both asserted at the rendered screen, not only at the component. |
| R-3.4-07 | BUS | Frozen SR copy altered/hardcoded, or the 3.2/3.3 announcement arms weakened while composing gating (regression of A11Y-3.3-01 wave-1). | 2 | 3 | 6 | Component + Integration | String gate pins the new key verbatim and `logTypeDependentResetAnnouncement` byte-identical; composition arms assert reset enumeration, autocomplete first-appearance, and sheet-open announcements still fire on their existing triggers. |
| R-3.4-08 | BUS | Free-kind types (world_whisky/other) gain an invented free-text UI or lose the enabled-row behavior. | 1 | 3 | 3 | Component | Free-kind arms assert the enabled section with zero chips and no input affordance (story Decision 3; any new affordance must return to epic/spec first). |
| R-3.4-09 | PERF | Keying/preselection/announcement becomes asynchronous or loading-gated. | 2 | 2 | 4 | Component | Keyed set, preselection, and announcement state asserted immediately after the triggering interaction; no timers, promises, or loading state in the visible path (epic `UNKNOWN` convention — no numeric threshold invented). |

High-risk exit rule: R-3.4-01 must be closed; every score ≥6 mitigation (R-3.4-01, R-3.4-02, R-3.4-03, R-3.4-04, R-3.4-06, R-3.4-07) must have green executable evidence before story completion.

## Contract Pin-Downs for ATDD

### A. Preselection Seam

1. `getPreselectedOriginForType(type: string): string | null` on the existing adapter `apps/mobile/src/data/origin-options.ts` consumes the exported `PRESELECT_MAP` — EXACTLY { irish→Ireland, japanese→Japan, canadian→Canada }; every other type key resolves to null.
2. The screen never imports `packages/validation` directly and never carries a re-derived private map (anti-reinvention; dependency-direction convention).
3. The pinned preselected value is a member of the keyed option set returned by `getOriginOptionsForType` for each preselection-arm type (cross-checked against the bundled artifact through the adapter).

### B. Keyed Inventory and Tap Semantics

1. With a selected type, the origin row renders exactly the adapter's keyed option names in artifact order across at least three disjoint type sets (e.g. scotch/rum/japanese) plus a preselection-arm type and a free kind (F-7-13: corpus derived, never re-typed literals).
2. On selecting a preselection-arm type, the pinned country chip renders as a real selected chip (selected a11y state, filled presentation) — never a gray placeholder.
3. Tap on a different chip moves the selection off the pre-set value; re-tap on the selected chip clears to none (ships via the `ChipGroup` single-family toggle).
4. Free-kind types render the enabled section with zero chips and no invented input affordance; the pre-type disabled/dimmed row contract (F-7-3) is unchanged.
5. Internal IDs never appear in rendered text or accessibility labels; state is never color-only; chip targets keep 44pt/48dp.

### C. Re-Key Contract and Frozen Announcement

1. A type change/deselect that re-keys the option set while an origin is selected clears the selection visibly in the same transition (no selected origin chip remains queryable; stale type/origin combos stay unreachable) and fires "Origin options changed. Previous origin cleared." byte-exact through `AccessibilityInfo.announceForAccessibility`.
2. The announcement fires exactly once per transition (announce-on-transition idiom); render re-entries, chip taps, and narrowing interactions never re-trigger it; it does not fire when no origin was cleared.
3. The re-key announcement is additive on its own named path: `logTypeDependentResetAnnouncement` keeps its wave-1 trigger and enumeration content; the 3.2 distillery and 3.3 autocomplete/sheet announcement arms stay green and unweakened.
4. The frozen copy lives as a NEW key in `apps/mobile/src/strings/en.ts` (value verbatim, founder-level change control); no existing key is removed or altered; no JSX hardcodes copy — `scripts/gates/check-externalized-strings.sh` gates this.
5. Offline claim is layered identically to 3.1–3.3: static no-network/import proof plus the hermetic composed-route exercise with fail-on-call network globals.

## Coverage Plan

P0/P1 are business priority. All fast functional scenarios run in PRs through the capped wrappers.

### P0 — Critical

| Test ID | Requirement | Level | Risk | Baseline |
|---|---|---|---|---|
| 3.4-UNIT-001 | `getPreselectedOriginForType` returns the exact three pinned pairs from exported `PRESELECT_MAP`; null for all other types; no app-side private map | Unit | R-3.4-02 | Red: accessor absent. |
| 3.4-UNIT-002 | Preselected value ∈ keyed option set per preselection-arm type; ≥3 disjoint keyed sets and free-kind empty sets derived from the bundled artifact through the adapter | Unit | R-3.4-02/R-3.4-03 | Red: derivation arm absent. |
| 3.4-COMP-001 | Type-keyed chip inventory at the rendered screen for ≥3 disjoint types (artifact-derived names/order); re-key swaps the rendered set | Component | R-3.4-03/R-3.4-09 | Red: contract arm absent. |
| 3.4-COMP-002 | Pre-selection arms: irish→Ireland, japanese→Japan, canadian→Canada render as real selected chips (selected a11y state, filled — never placeholder) | Component | R-3.4-02/R-3.4-05 | Red: seeding absent. |
| 3.4-COMP-003 | Tap-to-change off a pre-selection; re-tap a selected chip clears to none | Component | R-3.4-06 | Red: behavior unproven at screen. |
| 3.4-COMP-004 | Re-key with selected origin: selection visibly lifts in one transition and the frozen announcement fires byte-exact exactly once | Component | R-3.4-01 | Red: announcement path absent. |
| 3.4-COMP-005 | Announcement gating: no fire on chip-tap/selection-without-clear/deselect-without-clear; no double-fire on render re-entry; 3.2/3.3 announcement arms untouched | Component | R-3.4-05/R-3.4-07 | Red: gating path absent. |
| 3.4-INT-001 | Hermetic zero-connectivity composed route: type → preselect → change/deselect → re-key with frozen announcement; fail-on-call network globals; no spinner | Integration | R-3.4-04 | Red until scaffolds exist and the composed exercise completes with zero calls. |

### P1 — High

| Test ID | Requirement | Level | Risk | Baseline |
|---|---|---|---|---|
| 3.4-COMP-006 | Free kinds (world_whisky/other): enabled section with zero chips, no input affordance; pre-type disabled/dimmed row unchanged (F-7-3) | Component | R-3.4-08 | Red: free-kind arms absent. |
| 3.4-COMP-007 | A11y: 44pt/48dp targets on selected/pre-selected chips, non-color state signal, no internal IDs in the a11y tree | Component | R-3.4-05 | Red: arms absent. |
| 3.4-INT-002 | String/copy gate: frozen copy as a NEW en.ts key verbatim; `logTypeDependentResetAnnouncement` byte-identical; no key removed; `check-externalized-strings.sh` green | Integration | R-3.4-07 | Red until copy is externalized; gate stays green-when-clean. |
| 3.4-INT-003 | Static bans extended to origin modules: no network primitive, direct Drizzle, raw JSON, spinner, scheduling primitives, or screen-side `packages/validation` import; no new `packages/ui-native` export; no production module under `app/` | Integration | R-3.4-04 | Red until module exists and scans clean. |
| 3.4-INT-004 | No-false-green census: positive suite/test/task counts in render and Node lanes; zero skips | Integration | OPS | Red on zero-work output. |
| 3.4-INT-005 | 3.1/3.2/3.3 regression guards stay green (chrome, cascade, migration, picker, autocomplete, strings/tokens, 3.1-INT-012, 3.2-INT-001) | Integration | Regression | Green guard; any attributed red is a defect. |

Planned coverage: 15 scenarios — P0 8, P1 7; Unit 2, Component 7, Integration 6, E2E 0.

## AC → Risk → Test Traceability

| AC | Risks | Tests | Count |
|---|---|---|---|---:|
| AC1 (type-keyed set; pinned pre-selection; re-tap deselect; re-key clears visibly + frozen announcement) | R-3.4-01/02/03/04/05/06/07/08/09 | UNIT-001–002, COMP-001–007, INT-001–003 | 14 |

The story ships one AC; it and every story-delta risk map to at least one falsifiable scenario; 3.4-INT-004 pins the no-false-green census and 3.4-INT-005 guards cross-story regression.

## NFR Planning

| Category | Contract | Planned validation | Risk |
|---|---|---|---|
| Offline reliability (NFR-3/AD-1) | Keying and pre-selection resolve synchronously from the validated bundled corpus; no network, spinner, or loading state. | UNIT seam bans + INT-001 zero-call composed exercise + INT-003 static bans. | R-3.4-04 |
| Accessibility (NFR-12/UX-DR4) | Frozen SR announcement on re-key; 44pt/48dp targets; non-color state; disabled/dimmed visibility (F-7-3); no internal IDs. | COMP-004/005/007 executed assertions + INT-002 copy gate. | R-3.4-01/R-3.4-05/R-3.4-07 |
| Performance | Keying/preselection/announcement synchronous per interaction; no loading phase. No numeric threshold invented (epic `UNKNOWN` convention). | COMP-001/004 immediate-transition assertions; INT-003 scheduling-primitive ban. | R-3.4-09 |
| Maintainability | Adapter-only data access; exported `PRESELECT_MAP` consumption; externalized copy; no new shared export or `app/` production module. | INT-002/003 gates + 3.1/3.2/3.3 regression harnesses. | R-3.4-02/R-3.4-03 |

## Execution Strategy and Gates

- **Render lane:** `scripts/dev/test-unit.sh --render --filter=mobile` — owns all COMP scenarios and INT-001. Positive Turbo + Jest suite/test totals required.
- **Node lane:** `scripts/dev/test-unit.sh --filter=mobile` — owns UNIT-001/002 and INT-002–004 Node harnesses.
- **Repository regression:** `scripts/dev/test-integration.sh` at terminal verification only; no Story 3.4 scenario inherits green from an unexecuted tail.
- **No-false-green:** P0 100%, P1 ≥95% with no failed P1; AC coverage 100%; all score ≥6 mitigations green; positive per-type chip censuses and executed counts; no `.skip`/conditional/zero-test green.

## Specialist Obligations (review wave risk tags)

| Risk tag | Activated? | Justification |
|---|---|---|
| accessibility | **YES** | A new screen-reader announcement enters the dependent-field re-key surface with founder-frozen verbatim copy and announce-on-transition idempotence; it must compose with the pinned 3.2/3.3 announcement arms without weakening them; pre-selected chip selected-state signaling, F-7-3 dimming visibility, and non-color state contracts extend the capture surface — specialist review of COMP-004/005/007 + INT-002 evidence. |
| migration-data | NO | No schema or migration change; all state is in-memory screen state over the shipped 3.1–3.3 store. 3.1 migration harnesses remain regression guards only. |
| security-privacy | NO | No new network, telemetry, or key/connection behavior; offline static bans already gate the change. |
| shared-api | NO (guard-only) | No new shared export; the story only consumes the already-shipped `PRESELECT_MAP` and `ChipGroup` surfaces; INT-003 pins the negative assertion, not a shared-contract review surface. |
| external-integration | NO | Fully offline, local-only; no service contract. |
| infrastructure | NO | Render + Node lanes already exist and are wrapper-exposed since Story 3.1; no runner or CI change in this story. |

## ATDD Handoff — Red-Phase Scaffolds (must exist and fail BEFORE implementation)

| # | File | Lane | Must eventually prove |
|---|---|---|---|
| 1 | `apps/mobile/src/data/origin-preselection.atdd.test.ts` | `scripts/dev/test-unit.sh --filter=mobile` | UNIT-001/002 (preselection seam): exact pinned pairs from exported `PRESELECT_MAP` via a new adapter accessor; null for all other types; preselected value ∈ keyed set per arm type; disjoint artifact-derived sets incl. free-kind empty sets; screen never imports `packages/validation` directly. |
| 2 | `apps/mobile/app/log/origin-selection.render.test.tsx` | `scripts/dev/test-unit.sh --render --filter=mobile` | COMP-001–007 + INT-001: artifact-derived keyed inventory (≥3 disjoint types + free kind); **pre-selection** renders as a real selected chip per pinned pair; **tap-to-change and re-tap deselect**; **re-key visible clear + frozen announcement byte-exact once**; gating non-fire/double-fire arms; a11y roles/targets/no internal IDs; free-kind zero-chip enabled row; hermetic zero-connectivity composed-route exercise. |
| 3 | `apps/mobile/src/data/origin-extraction.atdd.test.ts` | `scripts/dev/test-unit.sh --filter=mobile` | INT-002/003: frozen copy as a NEW verbatim en.ts key with `logTypeDependentResetAnnouncement` byte-identical and no removed keys; no network/Drizzle/raw-JSON/spinner/scheduling primitives in origin modules; no new `packages/ui-native` export; no production module under `app/log/`. |

Scaffold rules: zero skips; every red names a missing Story 3.4 production behavior or pinned contract, never a skipped native precondition; asserted option sets derive from the bundled artifact through the app adapter (never re-typed literals); existing 3.1/3.2/3.3 render/Node guards remain green and unweakened.

## Deviation Register

| # | Decision | Reason |
|---|---|---|
| D-01 | Single story-level brief artifact; no separate story progress checkpoint file. | Loop adapter prefers one brief; epic checkpoint `test-design-progress-epic-3.md` remains the unmodified strategy record. |
| D-02 | No device/E2E scenario in the story delta. | Story has no OS/radio/driver-specific criterion; the offline contract is falsified by INT-001 fail-on-call composition plus static bans (precedent: 3.1 D-03, 3.2 D-02, 3.3 D-02). |
| D-03 | Accessibility is the only activated review-wave risk tag. | All other tag categories have no new contract under test in this story (rationale in Specialist Obligations). |
| D-04 | Free-kind types pin only the enabled-row-zero-chips contract; no input affordance is planned. | Story Decision 3 and the page-spec component inventory ship only `log-flow-origin-chips`; any visible free-text affordance must return to the epic/spec for a story-delta first. |

## Assumptions and Dependencies

1. The bundled `origin-options.json` (v1) and the shipped adapter remain frozen; ATDD fails by name if adapter shape or corpus changes.
2. `PRESELECT_MAP` stays exported from `packages/validation/src/taxonomy.ts` with exactly the three pinned pairs; the schema boundary forbids other preselection keys.
3. The Story 3.1 render lane (`mobile#test:render` via `--render --filter=mobile`) and the hermetic composed-route pattern remain executable and unweakened.
4. `updateType` remains the single type-transition seam; the re-key announcement extends it — no second type handler may appear.
5. Placement follows the CR-3.2-01 ruling: render tests colocate at `apps/mobile/app/log/`; production behavior lands only in `new.tsx`, `src/data/origin-options.ts`, and `src/strings/en.ts`.

---
Generated by BMad TEA `bmad-testarch-test-design` (story-delta adapter) for implementation-loop step 4.
