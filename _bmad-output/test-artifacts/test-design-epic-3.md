---
epic: 3
scope: shared-epic-strategy
status: design-complete
updated: '2026-09-05'
sourceHead: 82c1ab757f2fe8cb9c7843391ebc7183d15c611b
---
# Test Design: Epic 3 — Capture

## Executive Summary

This is the shared strategy for Stories 3.1–3.9. Story deltas own atomic acceptance cases, exact selectors, and current red/green evidence; they reference this file by path and SHA-256. Earlier completed story plans remain regression evidence, not a claim that later functionality exists. The goal is a fully offline tasting captured in <60 seconds with trustworthy local state and honest failure handling.

Inputs: `planning-artifacts/epics.md` Epic 3; `implementation-artifacts/3-5-closed-lexicon-flavor-tagging.md`; `test-artifacts/test-design/test-design-story-3-4.md` (paths relative to `_bmad-output/`); root `AGENTS.md`; `_bmad/tea/config.yaml`. The previous Epic 3 checkpoint was constrained to Story 3.1; its detail remains in Git history. This strategy deliberately broadens coverage without reopening completed stories.

## Not in Scope

Epic 4 editing/catalog features beyond the capture arrival seam, Epic 5 palate derivation, new taxonomy values, network services, and release authorization. A story need not implement later stories to satisfy this strategy. No new fixture framework, browser stack, or CI cadence is introduced.

## Risk Assessment and Mitigation Plans

P and I use 1–3; score=P×I. The owner is the implementing developer plus TEA; each mitigation is due before review of the listed owning story. Scores describe inherent risk, not discovered defects. Score 9 blocks the affected scope without evidence; ≥6 requires explicit mitigation.

| ID | Category | Risk | P | I | Score | Owner stories | Falsifiable mitigation |
|---|---|---|---:|---:|---:|---|---|
| E3-R1 | DATA | Type-dependent state becomes stale or unrelated flavor state is lost. | 3 | 3 | 9 | 3.1–3.6, 3.8 | Populated-state switch/deselect proves exact dependent resets, independent-field preservation, valid origin membership, and once-only announcements. |
| E3-R2 | DATA | Flavor values escape the closed lexicon or untouched sliders become neutral values. | 2 | 3 | 6 | 3.5–3.6, 3.8–3.9 | Real-inventory active-ID checks plus retired/unknown negative fixtures; untouched/touched serialization and DB NULL assertions at their owning boundaries. |
| E3-R3 | DATA | Interruptions, navigation, or racing persistence destroy a dirty draft. | 3 | 3 | 9 | 3.8–3.9 | Controlled debounce boundaries, exact serialized payload round-trip, kill/relaunch device journey, Keep/Discard and interrupted-save cases. |
| E3-R4 | DATA | Failed/repeated save partially commits or clears recoverable data. | 3 | 3 | 9 | 3.9 | Real transaction failure injection before commit, entry/draft atomicity, retry cardinality, timestamp and navigation ordering. |
| E3-R5 | TECH | New field bypasses offline adapters, public package boundaries, or migration invariants. | 2 | 3 | 6 | 3.1–3.9 | Static gates + fail-on-call network composed route; repository/migration integration when writes change. |
| E3-R6 | BUS | Accessibility state, frozen copy, keyboard behavior, or shared component modes regress. | 2 | 2 | 4 | 3.1–3.9 | Rendered role/state/glyph/target assertions, announcement composition, full first-use mode matrices; device checks for OS-only claims. |
| E3-R7 | OPS | Skips, zero tests, or a mock-only result masquerades as stronger evidence. | 2 | 3 | 6 | Every story | Positive wrapper counters, explicit evidence level, artifact census and failure-arm assertions; unavailable measurement stays unavailable. |
| E3-R8 | PERF | Loading/deferred interaction or end-to-end capture exceeds its budget. | 2 | 2 | 4 | 3.1–3.9 | Immediate interaction assertions without invented latency targets; machine-timed complete capture in 3.9. |

## NFR Planning

- Offline/security (R5): static network/import/privacy gates and hermetic fail-on-call network route establish no application network dependency; they do not prove physical radio behavior or native encrypted storage. Preserve existing SQLCipher/key gates; use native evidence where that boundary changes.
- Reliability (R1–R4): debounce ≤500 ms, byte-for-byte draft recovery, and atomic entry-write/draft-clear are separate measurable obligations. Fault injection must reach a real transaction boundary before claiming atomicity.
- Accessibility (R6): 44pt iOS/48dp Android touch floors, scalable/wrapped labels, non-color state, named actions, frozen announcements, and reduced-motion save behavior. Component props prove component contracts; actual screen-reader/keyboard behavior needs device evidence when claimed.
- Performance (R8): capture <60 s in 3.9; numeric per-field latency is UNKNOWN, so assert the specified synchronous/no-loading behavior. Representative ARM cold start remains a release-only gate strictly <2,000 ms; complete x86_64 diagnostic evidence may support development with pending/no-compliance-claim status.
- Maintainability (R5/R7): public package boundaries, token/externalized-string gates, append-only generated/runtime migration parity when affected. No new scalability/compliance threshold exists in this epic; no claim is inferred.
- Evidence destination: each story's test-design delta, ATDD/automation evidence and later NFR/trace report reference exact commands, counts, commit and native artifacts as applicable. This plan issues no NFR verdict.

## Testability, Environments and Fixtures

| Level | Environment and seam | Shared fixture contract | Evidence limit |
|---|---|---|---|
| L1 Unit | Node; pure domain, validated adapters, reducers/serialization seams | Real bundled taxonomy with schema validation; derive expected inventory independently; malformed/retired/unknown copies injected without mutating artifacts; empty/partial/full identity; absent vs zero vs midpoint slider values | No rendered interaction/native claim |
| L2 Component | Existing Jest Expo/RNTL composed `/log/new` and shared component suites | Fresh form, populated dependent fields, multiple selected families, empty/populated own-catalog; reset spies/timers per test; interactions through real controls | Props/events, not OS or real DB proof |
| L3 Integration | Existing hermetic route plus static gates; real repository/migration harness for affected writes | Fail-on-call network globals; isolated seeded DBs; fixed clock/IDs; pre-migration DB and draft payload; injected write/commit failures with cleanup | Name mock boundaries; static scans alone do not prove behavior |
| Device | Existing Maestro/Android bridge, only when native/lifecycle/performance criterion is owned | Dedicated synthetic state; reset only project-owned app data; captured pre/post payload and elapsed-time artifacts | Missing prerequisites = could-not-measure, never pass |

Device automation obeys root ownership: `Pixel_9_Pro_XL_015`, explicit `emulator-5554`, shared ADB lifecycle untouched, Metro via Windows 8015. Build inside the container using canonical prebuild/Gradle chain. Playwright/Pact are inapplicable to this local native strategy; enabled flags do not justify installing a browser/contract stack.

## Test Coverage Plan and Cross-Story Journeys

These are shared coverage obligations, not atomic story case counts. Each story delta decomposes only its change into executable cases and carries unaffected evidence forward.

| Journey | Pri | Stories / requirements | Owning level and assertion | Risks |
|---|---|---|---|---|
| J1 Enter and change type | P0 | 3.1, 3.4; FR-1/2/5 | L2: first-open/+ route, disabled origin, populated reset/re-key, pinned preselection, once-only announcements; L3 schema/migration parity separately | R1/R5/R6 |
| J2 Capture identity offline | P1 | 3.2–3.3; FR-3/4 | L1: own-catalog/filter source and ≤80-char boundaries; L2: choose/pin/Other, empty suggestions, Return/dismiss retains text; L3: composed no-network path | R1/R5/R6 |
| J3 Select flavors across transitions | P0 | 3.5; FR-6 | L1: active closed IDs and retired negative fixture; L2: starter ten, seven inline families, unlimited independent toggles, expansion/type-change preservation | R1/R2/R6 |
| J4 Express or omit intensity | P0 | 3.6; FR-7 | L2: untouched versus touched axis, capture/read/edit matrix; L1 serializer plus later L3 write proves NULL versus neutral | R2/R6 |
| J5 Derive a valid name | P1 | 3.7; FR-11 | L1: empty/partial/full identity properties, never blank/Unknown, type+verdict validity; L2 only display wrapping if changed | R2/R5 |
| J6 Interrupt and return | P0 | 3.8; FR-9/18 | L3: every field survives debounce/persistence round-trip; device: OS kill/relaunch and + resume identical payload, including J3 tags and J4 unset axes | R1/R2/R3 |
| J7 Leave intentionally | P0 | 3.8; FR-10 | L2: empty exits, dirty Keep/Discard and frozen copy; L3: Keep/navigation preserves row, explicit Discard clears it | R3/R6 |
| J8 Commit verdict | P0 | 3.9; FR-8 | L3: entry write + draft clear atomic, identity-only storage/timestamps; L2: ordered haptic/write/morph/navigation, reduced motion, full four-mode selector; device: complete <60 s capture | R2/R3/R4/R6/R8 |
| J9 Fail and retry | P0 | 3.9; FR-9/12 | L3: failed transaction keeps draft/entry state, retry produces one intended entry; L2: exact sole Quiet Error, retained form, retry/discard availability | R3/R4/R6 |
| J10 Enforce evidence boundaries | P0 | All; NFR-3/12, AD-2/3/7 | L3: network/string/token/import gates and positive execution inventories; shared ChipGroup matrix and existing origin/picker/autocomplete regressions remain intact | R5/R6/R7 |

## Entry, Exit and Quality Gates

Entry: owning story/dependencies ready, scoped delta references this strategy hash, real fixture sources and observation seams identified. Missing future native prerequisites are recorded against the future owner rather than blocking unrelated field work.

Exit: every in-scope AC maps to executed evidence; P0 and P1 functional cases pass 100%; no zero-work/skip substitute. Every introduced HIGH/MEDIUM or consequence-blocking LOW finding is remediated under the implementation loop. All affected high-risk mitigations have evidence before story completion. Coverage target is 100% of in-scope AC/risk branches mapped, not an invented global line-coverage percentage. Later-story journeys remain planned, not waived or reported green.

## Execution Order and Resource Estimates

Run the targeted fast smoke, P0, then P1 functional evidence in existing capped wrappers: `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, appropriate package filters, and `scripts/dev/test-integration.sh`. Use `scripts/dev/test-e2e.sh smoke` or `arms` only for the relevant existing native lane; extend through its owner if a required future journey is absent. Integration contains remote CI-behavior arms: use its existing scope controls and record the invoked scope. All test runs use wrappers, positive test/suite/task counts, and VERBOSE=1 only when the failure tail lacks cause.

PR: affected functional/gate checks; native acceptance journeys run before completing their owning story. Nightly/weekly performance or device repetition is optional future scheduling, not an existing requirement. Do not defer an owned AC to a schedule. One initial automation expansion follows implementation; after consolidated findings, revalidate changed/invalidated surfaces only.

Planning estimate for remaining 3.5–3.9 coverage: P0 ~3–6 focused agent passes, P1 ~2–4, native/failure harness work ~2–5; total ~7–15 passes, contingent on existing harness reuse. No elapsed-time commitment. P2/P3 scenarios are not separately required by this shared plan.

## Assumptions, Follow-on and Interworking

Story 3.5 adds local selection only; no draft/save/migration work is implied. Story 3.8 consumes all capture-field contracts; 3.9 requires naming and draft continuity. Revisit this strategy only when shared risks, environment, fixtures, journey ownership or evidence levels change; ordinary story cases belong in deltas. Parent orchestration records artifact hash and snapshot. Approval is the existing unattended loop authority; no additional human gate is introduced.

DOX pass: root AGENTS.md is the nearest owner; no child DOX exists along these artifact paths. It remains unchanged because this file instantiates the existing two-layer test-design workflow without changing durable repository ownership, rules or structure. No application tests ran for this documentation-only pass; document links, mapped coverage and whitespace were checked.
