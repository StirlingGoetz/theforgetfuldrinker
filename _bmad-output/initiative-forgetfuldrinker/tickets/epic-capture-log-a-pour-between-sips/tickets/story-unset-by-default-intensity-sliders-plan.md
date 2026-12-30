---
ticket: 6
type: feature
status: done
baseline_revision: 79df7ed66b6d81627605de6f28aa441a92d1f55f
---

# Story 3.6: Unset-by-Default Intensity Sliders

Original build status: done

## Story

As Drew,
I want the three intensity axes to stay honestly empty until I touch them,
so that my record never claims a neutrality I never expressed.

## Dependencies and Scope

- Auto-discovery from the complete canonical sprint file selected its first backlog story, `3-6-unset-by-default-intensity-sliders`; all preceding stories are done. Epic 3 remains in-progress. Preserve all retrospective `action_items` verbatim.
- Stories 2.1/3.1 supply shared tokens, component conventions, capture scaffold and nullable entries columns; Stories 3.2–3.5 supply the integrated capture form. No bipolar slider implementation or export exists at this baseline.
- Own the shared capture/read/edit component, three local capture values, their pure storage projection, and evidence distinguishing NULL from an answered midpoint. Implement the component's read/edit modes now; Entry Detail and Edit Entry page integration remains Epic 4.
- No draft writer, save orchestration, verdict bar, discard behavior, naming, palate derivation, schema migration, network layer, or new dependency belongs here. Stories 3.8/3.9 consume this field contract later. A real SQLite fixture test is required here without adding a production entry writer.
- Representative ARM release qualification and native assistive-technology evidence retain their pending/no-claim status unless actually measured. Existing release-only obligations do not block unrelated development integrity.

## Acceptance Criteria

1. **Honest initial capture (FR-7).** Given a fresh log flow, including no selected Spirit Type, the section `How intense?` follows Flavors in the existing scroll container and presents Sweet ↔ Dry, Light ↔ Full, Smooth ↔ Punchy in that order. Each axis starts unset (`null`), hollow/dim with no filled position marker, and is optional and usable independently of Spirit Type. Rendering, layout, focus and unrelated field interactions never set a value.
2. **Touch and adjustment (FR-7).** A tap on the usable track or a drag in capture/edit sets that axis to the actual touched position and displays a solid marker there. A midpoint tap is an answered midpoint, distinct from unset; the left endpoint is a valid zero, never falsy-unset. Subsequent taps/drags adjust the same controlled value; one axis cannot alter another. A stationary tap must work without requiring drag movement. Geometry uses the measured track, clamps out-of-track positions, and never emits NaN/Infinity from zero-width or malformed events. Vertical page scrolling remains usable.
3. **Complete shared matrix (UX-DR2, AD-8).** The publicly exported `packages/ui-native` bipolar slider implements all matrix rows below with rendered tests. Read mode shows endpoint labels and the recorded position with no numeric display, press state, adjustable action, or drag/press handler. Edit mode starts at its supplied recorded value or stays hollow for null; merely opening/focusing/editing other fields emits no value change. Controlled rerenders faithfully show supplied values, including zero and null, without manufacturing a change. Returning a set edit slider to its original value produces the original value, allowing later value-diff save logic to remain a no-op.
4. **NULL storage contract (FR-7, AD-3/4).** The production capture state and pure projection preserve each axis as a finite position or explicit null. A test inserts projected untouched and touched fixtures into the real migrated `entries` table using the existing SQLite harness, then selects all three columns: untouched axes are SQL NULL; a touched midpoint is numeric 0.5; zero is numeric zero. Also prove mixed axes remain independent and JSON round-trip preserves null versus numeric values. Do not treat schema metadata or mocked calls as the database assertion. Draft recovery and the live capture-save transaction remain later-story evidence.
5. **Accessible plain language (NFR-12, UX-DR4).** Interactive modes expose a named adjustable control with accessible increment/decrement actions that can set an initially unset axis and adjust a recorded axis. Value wording is plain language (for example `Not answered`, `closer to Dry`, `midway between Light and Full`), never a spoken percentage/score supplied by the app. Read mode exposes meaningful endpoint/position text without an adjustment affordance. Hollow versus solid shape distinguishes state without color alone. Labels wrap and scale to 130%; interactive targets meet 44pt iOS/48dp Android floors; spacing/styles use shared tokens. All app-owned wording is externalized and passed into the shared component.
6. **Capture continuity and constraints.** Set and unset intensity values survive Spirit Type switch/deselect, origin re-key, flavor expansion/toggling and identity input changes during the mounted capture session. Preserve existing dependent resets, frozen announcements, single-scroll layout, and flavor post-commit announcement ordering. Interactions are synchronous and local, with no new reads/writes, navigation, spinner, or network calls. Existing flavor, origin, picker, expression and shared ChipGroup tests remain intact.

### Shared component mode matrix

| Mode | Input null | Input position | Interaction / output |
|---|---|---|---|
| capture | Hollow/dim; no filled dot; accessible unanswered state | Solid dot at controlled value | Track tap/drag and accessible actions emit finite position; mount/focus/layout emit nothing |
| read | No fabricated marker/value; caller can omit unanswered row in future Detail page | Static dot, both poles, plain-language position | No press/drag/change handlers or adjustable actions; no numeric display |
| edit | Same unanswered visual/semantics as capture until explicitly adjusted | Prefilled controlled position | Same adjustment behavior as capture; unchanged/open-only state emits nothing; original value remains recoverable |

## Tasks / Subtasks

- [x] Task 1 — Freeze focused Story 3.6 tests before production changes (AC: 1–6).
  - [x] Reference shared `test-design-epic-3.md` J4 and risks E3-R1/R2/R5/R6/R7 in a story delta; ATDD must demonstrate expected missing-feature failures for unset/touch/mode/storage behavior.
  - [x] Reuse the existing rendered mobile/shared-component lane and real migrated SQLite harness. Keep later draft/save journeys explicitly assigned to 3.8/3.9.
- [x] Task 2 — Implement the project-owned controlled bipolar slider and public exports (AC: 2, 3, 5).
  - [x] Define explicit mode and `number | null` value contracts, caller-supplied endpoint/accessible wording and an interactive callback; read mode must not attach interaction handlers.
  - [x] Implement measured track tap/drag, solid-versus-hollow state, accessible adjustment, token geometry and platform target floors; cover all six matrix cells and boundary cases.
- [x] Task 3 — Integrate local capture and storage projection (AC: 1, 4, 6).
  - [x] Add three independent null-initialized values and the intensity section after Flavors; externalize `How intense?`, six poles and plain-language accessible wording in the EN table.
  - [x] Add a small pure field-state/projection module under `apps/mobile/src/log/`, consumed by the screen and storage fixture tests; retain nullable entries field names. No helpers under the route directory.
  - [x] Demonstrate real database NULL, numeric midpoint and zero round-trip with production-projected fixtures, without adding runtime persistence.
- [x] Task 4 — Verify, preserve regressions and complete records (AC: 1–6).
  - [x] Run capped targeted unit/render wrappers and required terminal integration/quality checks with positive task/suite/test totals; no zero-work green.
  - [x] Record native-only evidence limitations truthfully; complete DOX pass and retain exactly one Completion Notes List and one File List with accurate checkbox state.

## Dev Notes

### Decisions and guardrails

- **Numeric representation is a new implementation decision:** finite normalized `[0, 1]`, left pole = 0, right = 1, exact midpoint = 0.5, unset = null. The schema/DS previously specified a REAL position without a numeric range. Do not use `value || 0.5`, silently coerce null, omit null keys, or quantize existing controlled edit values on mount. Pointer positions may be continuous; an accessible step of 0.1 is sufficient, clamped at endpoints. From null an increment/decrement uses midpoint as an internal starting anchor and emits 0.6/0.4 respectively; focus alone remains null.
- **Visual source reconciliation:** the capture page describes a hollow centered thumb while the extracted DS says hollow track/no dot. Follow the DS component mode matrix (AD-8): hollow/dim unset track with no filled marker; do not show a recorded midpoint before interaction. Edit-null uses the same unanswered state despite the DS state table's shorthand “capture only.”
- **Accessible copy:** caller provides labels and textual position mapping; exact midpoint uses `midway between {left} and {right}`, either side uses `closer to {pole}`, endpoints may use their pole word. Shared UI owns no hard-coded English. Prefer native accessibility value text/actions; any explicit page announcement uses the existing serializer and committed state, with no competing timer or per-move queue flood. Component tests prove semantics/event handling, not actual VoiceOver/TalkBack speech.
- **Input reliability:** use existing React Native primitives and installed local types. Do not substitute two buttons or a midpoint-only press target for the required track tap/drag. Do not claim native gesture arbitration is proven by fabricated responder events; document the remaining native boundary. No optional haptic is required.
- **Data ownership:** keep local state independent from `updateType`; this story does not write a draft or entry. The pure projection is a real production seam consumed by capture, not a test-only duplicate serializer. Existing columns already support this contract; migrations and the long-lived store connection remain unchanged.

### Existing files and change seams

| Path | Current state | Change / preserve |
|---|---|---|
| `apps/mobile/app/log/new.tsx` | 450-line controlled capture form; one ScrollView, identity/origin/flavor fields, picker and autocomplete; one announcement serializer. | Add intensity state/view after flavor block before scroll close. Preserve type-dependent origin/distillery/expression resets, flavor independence, own-catalog read-once effects, picker overlay, autocomplete hiding while picker opens, cancellation and committed expansion announcements. |
| `apps/mobile/src/strings/en.ts` | Typed externalized EN strings and frozen error/reset copy. | Add intensity labels/value wording only; retain existing keys/copy and content/voice tests. |
| `packages/ui-native/src/index.ts` | Seven shared component families; no slider. | Export new component and public props/mode types; no deep cross-package imports. |
| `packages/ui-native/src/components/chip-group.tsx` | Established shared mode/tokens/a11y conventions. | Read for patterns; reuse tokens/target constants without changing the five-mode chip contract. |
| `apps/mobile/src/data/schema.ts` | `sliderSweetDry`, `sliderLightFull`, `sliderSmoothPunchy` are nullable REAL, no defaults. | Reuse unchanged; SQL names `slider_sweet_dry`, `slider_light_full`, `slider_smooth_punchy`. |
| `apps/mobile/src/data/entries-migration.atdd.test.ts` | Real Node SQLite migration harness plus schema/parity tests. | Reuse harness pattern for actual projected-field round-trip; do not weaken existing migration assertions. |
| `apps/mobile/jest.config.js` | Render lane includes mobile and `packages/ui-native/src`. | New shared render tests are already discoverable; avoid separate framework/config. |

New suggested paths: `packages/ui-native/src/components/bipolar-slider.tsx` and colocated render test; `apps/mobile/src/log/intensity-state.ts` and Node tests; `apps/mobile/app/log/intensity-sliders.render.test.tsx`; focused DB round-trip under `apps/mobile/src/data/`. Stable view IDs: `log-flow-intensity`, `log-flow-slider-sweet-dry`, `log-flow-slider-light-full`, `log-flow-slider-smooth-punchy`. Helpers belong outside `app/` because Expo Router discovers routes there.

### Tests, risks and technical context

- J4/E3-R2 P0: all three null defaults; stationary midpoint tap; left zero/right one; mixed answered/unanswered projection; actual SQL NULL versus REAL; untouched edit; no event from mount/layout/focus; captured values preserved across type resets. Test returned-to-original edit values without building the save service.
- E3-R6: full six-cell matrix, read handler absence, controlled rerenders, accessible actions from null and both bounds, plain language, wrapping/font scaling, platform target floors, shape distinction and visible labels. Assert behavior through real shared controls, not mocked sliders or testID presence alone.
- E3-R5/R7: fail-on-call network composed route, source string/token/import gates, positive wrapper counts; geometry fixtures must use actual handler event shape and measured widths, including non-origin/narrow tracks and invalid widths. Keep existing capture regression suites.
- Run `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile` (includes shared render suites), and relevant package filters through the same wrapper. Required integration uses `scripts/dev/test-integration.sh`; quality follows existing loop conventions. Use `VERBOSE=1` only when a failing wrapper tail lacks the cause. Native work, if claimed, uses existing E2E wrapper and root device/build contract.
- Installed stack: Expo 57, React Native 0.86.2, React 19.2.3, TypeScript 7.0.2; preserve pinned dependencies. Local React Native `ViewAccessibility.d.ts` confirms textual accessibility values and increment/decrement actions. Inspect local responder/layout declarations before implementation; no upgrade or new-library research is necessary for this primitive component.
- Prior-story lessons: use real native event payloads, contextual accessible names and post-commit announcement timing; Story 3.5 required two review waves to fix those boundaries. Its final accepted regression totals were 331 Node tests, 24 render suites/184 tests and integration 56/56; these are baseline evidence, not this story's execution counts. Recent five commits are Story 3.5 closeout/review evidence and committed flavor announcement remediation; use current code rather than earlier story snippets.

### References

- `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Epic 3 goal and Stories 3.1–3.9, especially Story 3.6 (FR-7, full mode matrix and NULL requirement).
- `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md`, FR-7, FR-21/22/24, NFR-3/6/12.
- `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md`, AD-2/3/4/8 and Consistency Conventions; spine wins architectural conflicts.
- `design-artifacts/D-Design-System/components/interactive/slider.md`, Behaviors, States, Content Rules; DS hub `00-design-system.md` and shared design tokens.
- `design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md`, Intensity and accessibility; read/edit page integration remains Epic 4.
- `_bmad-output/test-artifacts/test-design-epic-3.md`, J4, E3-R1/R2/R5/R6/R7 and evidence-level boundaries. Its later live-write journey does not waive this story's real SQLite NULL assertion.
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-closed-lexicon-flavor-tagging-plan.md`; `_bmad-output/project-context.md`; root `AGENTS.md` (current operating rules override historical project-context facts).

## Dev Agent Record

### Agent Model Used

Codex create-story child; one skill, `bmad-create-story`; read-only code research delegated under that skill.

### Debug Log References

- Implementation: `bmad-dev-story` on isolated branch/worktree; baseline_commit preserved. ATDD handoff froze 46 behavioral RED cases before implementation. Exact command/count/evidence receipts: `_bmad-output/test-artifacts/verification-story-3-6-implementation.md`.
- Diagnostic failures resolved: RNTL probes responder negotiation without an event (the measured-width guard blocked layout dispatch); string table requires string templates; percentage conversion is unit math outside spacing values; public export inventory required the new component. Expanded spy test fixes used installed React 19/RNTL semantics, absent network-global restoration, and explicit clearing of pre-mocked announcement history.

### Completion Notes List

- Review remediation R1/R2: stable accessible tenths now recover exact original controlled values without pointer quantization; sequential shared capture/edit and all-axis midpoint/endpoint wording tests pass. Composed tests are grouped; TQ-02 exact read marker positions added. SHARED-02 callback typing remains a nonblocking advisory. Independent review and revalidation closed all mandatory product findings. Receipt: `_bmad-output/test-artifacts/verification-story-3-6-remediation-wave1.md`.

- Implemented controlled capture/read/edit slider, hollow null versus solid recorded marker, stationary taps and horizontal drags with measured/clamped positions, accessible plain-language adjustments, scalable wrapping poles and platform target floors. Read has no interaction handlers. Capture consumes the production projection and keeps all three nullable values independent of existing resets.
- All new and existing Node tests pass (344/344); all rendered suites pass (26 suites, 239 tests); lint/typecheck/build pass (19/19 tasks). Expanded tests cover geometry, malformed widths/coordinates, scroll-yield/termination, target floors, populated resets, identity continuity and local-only interactions. Real migrated SQLite queries prove actual NULL versus numeric midpoint/zero and rotated mixed columns.
- The restarted AVD now reports `Pixel_9_Pro_XL_015` at `emulator-5554`. The local selector verifies Project 015 through both ADB endpoints, Metro and the Maestro bridge, then runs only C1 without managing any emulator or ADB lifecycle. Local smoke clears only the owned app's data after identity proof, so fresh and draft-bearing runs converge before measurement. A wiped AVD's React Native host default and a retired log-placeholder assertion were also corrected. Integration passes all 56 scripts; real local E2E passes one arm and seven assertions.
- Native scrolling, VoiceOver/TalkBack speech and 130% visual appearance remain unmeasured. The final exact-candidate x86_64 cold-start result of 2,656 ms is development evidence only; representative ARM qualification remains pending with no release compliance claim. No live save/draft writer, migration, dependency or network layer added.
- DOX pass updated root `AGENTS.md` plus the CI/devcontainer operating docs with the durable local/CI runner split and wiped-AVD Metro setup. No child boundaries or indexes changed. Epic strategy, story test design and historical ATDD handoff remain accurate; sprint retrospective `action_items` are byte-preserved.

### File List

- `_bmad-output/test-artifacts/verification-story-3-6-remediation-wave1.md`

- `.maestro/shell-smoke.yaml`
- `AGENTS.md`
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-unset-by-default-intensity-sliders-plan.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/epic-3-context.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/spec-3-6-resolve-device-validation-blockers.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml`
- `_bmad-output/test-artifacts/test-design/test-design-story-3-6-unset-by-default-intensity-sliders.md`
- `_bmad-output/test-artifacts/atdd-checklist-3-6-unset-by-default-intensity-sliders.md`
- `_bmad-output/test-artifacts/verification-story-3-6-implementation.md`
- `apps/mobile/app/log/new.tsx`
- `apps/mobile/app/log/intensity-sliders.render.test.tsx`
- `apps/mobile/src/log/intensity-state.ts`
- `apps/mobile/src/log/intensity-state.test.ts`
- `apps/mobile/src/data/intensity-projection.atdd.test.ts`
- `apps/mobile/src/strings/en.ts`
- `packages/ui-native/src/components/bipolar-slider.tsx`
- `packages/ui-native/src/components/bipolar-slider.render.test.tsx`
- `packages/ui-native/src/index.ts`
- `packages/ui-native/src/index.test.ts`
- `docs/ci-cd.md`
- `docs/devcontainer.md`
- `scripts/dev/connect-project-android.sh`
- `scripts/dev/check-local-project-adb.py`
- `scripts/dev/lib-filter.sh`
- `scripts/dev/test-e2e.sh`
- `scripts/e2e/run-shell-cold-start-arms.sh`
- `scripts/tests/test-ci-structure.sh`
- `scripts/tests/test-project-android-isolation.sh`
- `scripts/tests/test-unit-wrapper.sh`

## Change Log

- 2026-09-06: Closed final-review ownership and determinism findings by verifying Maestro's exact loopback AVD, normalizing owned app state, and adding controlled fresh/draft and divergent-endpoint regression cases.

- 2026-09-06: Restored full integration and local device validation after the AVD wipe; separated local/CI emulator ownership, pinned fresh-AVD Metro routing, updated the stale smoke assertion and retained authoritative green counters.

- 2026-09-06: Remediated consolidated R1/R2 and TQ-02; preserved exact accessible recovery, grouped composed tests and recorded bounded product verification.

- 2026-09-06: Implemented Story 3.6, completed automated behavior coverage and quality checks, and advanced to review with the explicitly failed-closed external emulator prerequisite recorded above.


## Original story contract

As Drew,
I want the three intensity axes to stay honestly empty until I touch them,
so that my record never claims a neutrality I never expressed.

**Requirements grounded:** FR-7 (three bipolar axes — Sweet↔Dry · Light↔Full · Smooth↔Punchy — start hollow/dim; any touch sets a value; unset persisted as unset, never serialized as neutral midpoint) · UX-DR2 bipolar slider first use — **full 3-mode matrix ships now** (capture/read/edit) · NFR-12 · UX-DR4 (hollow↔solid sliders — color never the sole signal; SR announces plain-language position).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — unset-default, touch-sets-value, and NULL-persistence tests exist and fail before the slider is built.

**Acceptance Criteria:**

**Given** the log flow
**When** the slider section renders
**Then** all three axes start hollow/dim (unset), any touch sets a value, and the bipolar-slider component in `packages/ui-native` ships its full capture/read/edit mode matrix with tests
**And** an untouched axis persists as NULL in `entries` — a test proves unset is never serialized as a neutral midpoint — and the screen reader announces positions in plain language

**Out of scope:** read-mode rendering on Entry Detail (E4 — the component's read mode ships here, its page usage lands there).

## Prior builds

---
title: 'Resolve Story 3.6 device-validation blockers'
type: 'bugfix'
created: '2026-09-06'
status: 'done'
baseline_commit: 'd03d1e0636c97ce201ff134f38194d384f6205e3'
review_loop_iteration: 2
context:
  - '{project-root}/AGENTS.md'
  - '{project-root}/_bmad-output/project-context.md'
  - '{project-root}/_bmad-output/initiative-forgetfuldrinker/archive-v6/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 3.6 is complete but cannot be merged because device validation first saw a stale/empty AVD identity, while the local E2E wrapper invokes a CI-only runner that owns an ephemeral emulator and therefore conflicts with Project 015's assigned host AVD.

**Approach:** Revalidate the restarted assigned AVD, preserve the CI runner's self-owned lifecycle, and route local smoke through the existing host-safe cold-start runner in a single-smoke mode. Restore ignored BMAD materializations in the linked worktree from the verified main-worktree copy so integration can run without changing tracked tooling.

## Boundaries & Constraints

**Always:** Require `Pixel_9_Pro_XL_015` at `emulator-5554` before every device mutation; target ADB and Maestro explicitly; preserve the shared ADB server, foreign AVDs, Maestro history, Metro routing, CI runner behavior, fail-fast counts, and honest missing-precondition results.

**Ask First:** Any change to the assigned device/serial, shared ADB lifecycle, host port allocation, CI emulator ownership, or Story 3.6 product behavior.

**Never:** Create, delete, boot, kill, or rename a host AVD from the local wrapper; route local smoke through `run-android-smoke.sh`; weaken identity checks; treat an unexecuted arm as green; commit generated `.agents` or `.opencode` materializations.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|---------------|---------------------------|----------------|
| Restarted assigned AVD | Correct serial and AVD name | Integration identity gate passes | Stop before mutation on mismatch |
| Local smoke | Assigned AVD, APK, Metro and Maestro bridge ready | Run only C1 against the assigned AVD | Named red for each missing prerequisite |
| CI smoke | GitHub workflow runner | Continue using the self-owned `smoke` AVD lifecycle | Preserve owned cleanup and diagnostics |
| Recycled identity | Serial changes after initial proof | Stop before the next device operation | Never touch the replacement device |

</frozen-after-approval>

## Code Map

- `scripts/dev/test-e2e.sh` -- local capped E2E selector; currently misroutes smoke to the CI lifecycle runner.
- `scripts/e2e/run-shell-cold-start-arms.sh` -- host-safe exact-identity runner; add a C1-only selector.
- `.maestro/shell-smoke.yaml` -- local C1 flow; replace its retired log-placeholder assertion with the implemented screen anchor.
- `scripts/e2e/run-android-smoke.sh` -- CI-owned emulator lifecycle; preserve unchanged behavior.
- `scripts/tests/test-project-android-isolation.sh` -- device-ownership and runner-routing behavior.
- `scripts/tests/test-ci-structure.sh` -- CI must continue calling its owned runner directly.
- `docs/devcontainer.md`, `docs/ci-cd.md`, `AGENTS.md` -- local/CI runner ownership and verification contracts.

## Tasks & Acceptance

**Execution:**
- [x] `scripts/e2e/run-shell-cold-start-arms.sh` -- add `--smoke-only` selection while preserving default C1/C2/C3 behavior and authoritative counts.
- [x] `scripts/dev/test-e2e.sh` -- connect/verify Project 015 and run the host-safe C1 smoke through the capped wrapper.
- [x] `scripts/tests/test-project-android-isolation.sh`, `scripts/tests/test-ci-structure.sh` -- prove local/CI routing, exact identity, no foreign-device mutation, and one-versus-three arm selection.
- [x] `.maestro/shell-smoke.yaml`, `scripts/e2e/run-shell-cold-start-arms.sh` -- assert the implemented log screen after navigation rather than the retired placeholder.
- [x] `docs/devcontainer.md`, `docs/ci-cd.md`, `AGENTS.md` -- document the durable runner split and executable local prerequisites.
- [x] Re-run integration and local smoke with positive counts; update Story 3.6 evidence and PR #425 without marking blocked arms green.

**Acceptance Criteria:**
- Given the restarted assigned AVD, when integration runs, then exact identity passes and all integration scripts execute successfully.
- Given local `scripts/dev/test-e2e.sh smoke`, when prerequisites hold, then only C1 runs on `Pixel_9_Pro_XL_015` and no emulator or shared ADB lifecycle is managed.
- Given the scheduled/manual CI workflow, when smoke runs, then it still directly uses the self-owned `smoke` runner.
- Given wrong, absent, or recycled identity, when local smoke starts or continues, then it fails before device mutation and never touches another AVD.

## Review Remediation

- [x] Verify `Pixel_9_Pro_XL_015` through the exact loopback ADB endpoint used by Maestro at wrapper entry and immediately before local Maestro execution.
- [x] Normalize local app state after ownership proof so fresh and draft-bearing runs both reach the same measured catalog launch.
- [x] Replace the retired settle marker with `What kind of spirit?` and exercise a first-open-only fake hierarchy.
- [x] Add controlled raw-ADB endpoint tests that distinguish a remote recycled identity from a divergent foreign local bridge.
- [x] Hard-pin production ownership checks to Maestro's actual `127.0.0.1:5037` endpoint; keep ephemeral ports inside direct helper tests.
- [x] Reject any local-smoke package override other than `com.forgetfuldrinker` before the first device operation.

## Spec Change Log

## Design Notes

Keep ownership policies in separate runners. The local wrapper selects the existing host runner's C1 path; the CI workflow continues to bypass the wrapper and invoke its ephemeral runner directly.

A wiped stock emulator also clears React Native's app-scoped debug-server preference. The host-safe runner must seed and verify `localhost:8081` after installing the debug APK; otherwise React Native selects its stock-emulator default (`10.0.2.2:8081`) and bypasses the owned ADB reverse.

## Verification

**Commands:**
- `scripts/dev/test-integration.sh` -- PASS: complete 56-script inventory, including device ownership and deterministic runner execution.
- `scripts/dev/test-e2e.sh smoke` -- PASS after fixed-endpoint and fresh-state validation: one C1 arm, seven assertions, zero failures on `Pixel_9_Pro_XL_015`; final exact-candidate x86_64 diagnostic cold start 2,656 ms.
- `scripts/dev/test-unit.sh --force` -- PASS: 344/344 tests.
- `pnpm exec turbo run lint typecheck build --force` -- PASS: 19/19 tasks.

The x86_64 timing is development evidence only. Representative ARM release qualification remains pending under the existing release contract.

## Suggested Review Order

**Ownership-safe entry point**

- Route local smoke through the assigned-device path and verify Maestro's bridge.
  [`test-e2e.sh:14`](../../../../../scripts/dev/test-e2e.sh#L14)

- Require a live Metro publication before changing the owned reverse.
  [`connect-project-android.sh:40`](../../../../../scripts/dev/connect-project-android.sh#L40)

**Fresh-AVD execution**

- Preserve preferences while atomically pinning the wiped emulator to device loopback.
  [`run-shell-cold-start-arms.sh:191`](../../../../../scripts/e2e/run-shell-cold-start-arms.sh#L191)

- Keep the Metro override exclusive to local smoke mode.
  [`run-shell-cold-start-arms.sh:306`](../../../../../scripts/e2e/run-shell-cold-start-arms.sh#L306)

- Assert the implemented logging form after navigation.
  [`shell-smoke.yaml:46`](../../../../../.maestro/shell-smoke.yaml#L46)

**Evidence and contracts**

- Preserve authoritative E2E counters through capped green output.
  [`lib-filter.sh:57`](../../../../../scripts/dev/lib-filter.sh#L57)

- Exercise one-arm, three-arm, atomic-preference, and identity isolation behavior.
  [`test-project-android-isolation.sh:186`](../../../../../scripts/tests/test-project-android-isolation.sh#L186)

- Lock CI to its separately owned emulator lifecycle.
  [`test-ci-structure.sh:102`](../../../../../scripts/tests/test-ci-structure.sh#L102)

- Record the local runner and wiped-state setup contract.
  [`devcontainer.md:137`](../../../../../docs/devcontainer.md#L137)
