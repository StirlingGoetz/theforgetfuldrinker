---
runScope: story-delta
runKey: story-3-8-draft-continuity-discard
workflowStatus: completed
status: planned-not-executed
sourceHead: 8f46ce4c96615ca49deb04f7b36befcba00c68d5
storySpec: _bmad-output/implementation-artifacts/3-8-draft-continuity-discard.md
storySpecSha256: 08bb4a55035d4db1131a8f7ecaa4bbac8c1c1de2f5f4d6559899a9a8fa07fc67
epicStrategy: _bmad-output/test-artifacts/test-design-epic-3.md
epicStrategySha256: 1de844df90d0a44aca7c594a3a1c14b156207cad9a28ceff8f8ada9c438a9cee
specialistTags: [migration-data, accessibility]
acceptanceTestCount: 21
acceptanceInventory: [3.8-U01, 3.8-U02, 3.8-U03, 3.8-U04, 3.8-U05, 3.8-U06, 3.8-U07, 3.8-U08, 3.8-U09, 3.8-C01, 3.8-C02, 3.8-C03, 3.8-C04, 3.8-C05, 3.8-C06, 3.8-C07, 3.8-C08, 3.8-I01, 3.8-I02, 3.8-I03, 3.8-G01]
---
# Story 3.8 Test Brief — Draft Continuity & Discard

Inputs: `_bmad-output/implementation-artifacts/3-8-draft-continuity-discard.md` and `_bmad-output/test-artifacts/test-design-epic-3.md`, bound by the hashes above. This delta instantiates Epic 3 Journeys J6 (interrupt and return) and J7 (leave intentionally) plus applicable J10 regressions; the owning shared risk is E3-R3 (score 9), with E3-R1/E3-R2/E3-R5/E3-R6/E3-R7 obligations where this story owns the boundary. All cases below are PLANNED; this document makes no implementation, execution, NFR or release verdict. The story owns the draft payload projection, restore/persist wiring, discard arms and discard seam only; the save transaction remains 3.9's.

## Risk and testability decisions

P/I use 1–3. Scores describe planned inherent exposure, not discovered defects. Owner for every mitigation is the implementing developer + TEA, due before review.

| Risk | Shared risk / category | P×I | Falsifiable mitigation |
|---|---|---:|---|
| R38-1 Interruption, navigation, or racing persistence destroys or partially loses a dirty draft | E3-R3 / DATA | 3×3=9 | U01–U03/U09, C03/C06, I01: complete-payload omission semantics, byte-identical re-serialization, no-op suppression, last-payload-wins, background/unmount boundary flush, and a real schedule→flush→read round-trip over every field class including J3 flavor tags and J4 null axes. |
| R38-2 Restore mutates state or re-fires live-transition behavior (preselection, cascade resets, expansion or suggestion announcements) | E3-R1/E3-R6 / DATA/BUS | 3×3=9 | C01/C02/C07: verbatim restore with zero AccessibilityInfo announcements, expansion derived (not re-announced), stale-restore race discarded in favor of earlier user input, restore applied exactly once. |
| R38-3 A pending or in-flight write resurrects a cleared draft, or discard arms misclassify empty vs dirty | E3-R3 / DATA | 3×3=9 | U05/U07/U08, C04–C06, I02: dirty predicate agrees with the read seam's resumable rule, delete statement targets singleton id=1, deliver-or-cancel then FIFO delete with post-discard scheduling/flush suppression, navigation-alone never clears, resurrection impossible under the real queue. |
| R38-4 Wire ids, closed-lexicon, or intensity NULL semantics drift in the persisted payload | E3-R2 / DATA | 2×3=6 | U02–U04, I01: wire ids only (labels re-derived), tolerant parse of unknown/retired ids, explicit nulls, and malformed payloads as unset/verbatim analogues, per-axis omission with answered 0/0.5/1 distinct from unanswered. |
| R38-5 The payload module bypasses offline adapters, package/layer boundaries, or migration invariants | E3-R5 / TECH | 2×3=6 | U07/G01: dependency-free RN-import-free module co-located with the data seams, all statements behind data-layer APIs, unchanged schema/migration bytes, purity/import/network gates green. |
| R38-6 Frozen copy, ✕ labeling, or back-gesture parity regress | E3-R6 / BUS | 2×2=4 | C04/C05/G01: byte-exact frozen strings ("Discard entry" label; "Discard this entry?" / Keep / Discard), Keep-safe/Discard-destructive semantics, Android BackHandler and disabled/intercepted iOS swipe-pop parity, externalized-strings gate. |
| R38-7 Mock-only or zero-work evidence overstates draft safety | E3-R7 / OPS | 2×3=6 | I01–I03 run on real migrated SQLite through the real write queue; positive wrapper counts; device/E2E/native-AT/ARM obligations stay explicitly pending, never relabeled. |

## Test levels and seams

L1 is the plain-Node draft payload module and seam contracts (mobile Node wrapper; zero Expo/RN imports). L2 is jest-expo/RNTL against the real composed `/log/new` route with fake timers and spy-observed announcements (render wrapper). L3 is real in-memory SQLite replaying the production migration chain through the real single-writer queue (mobile Node wrapper, 2.3/3.1 harness pattern). Device, E2E, and native assistive-technology levels add no owned obligation in this story and are excluded (pending/no-claim). Playwright/Pact remain inapplicable; no new harness, dependency, schema, or migration is planned.

## Acceptance-to-test mapping

Planned IDs are stable references; parameterized tables may supply several concrete cases. Coverage is intentionally not duplicated across levels.

| Planned ID | AC / priority | Level and seam | Falsifiable assertion |
|---|---|---|---|
| 3.8-U01 | 1 / P0 | L1: payload serialize | Omit-when-unset with fixed key order; unchanged state re-serializes byte-identically; all-unset form serializes to the empty payload `{}`; user-entered values only. |
| 3.8-U02 | 1, 2 / P0 | L1: payload round-trip matrix | Every field class round-trips: type incl. expanded-family ids, preselected origin, deselected origin (omitted), flavor subsets incl. non-starter ids, named distillery, Other distillery text (single string), expression; serialize→parse→serialize is byte-equal. |
| 3.8-U03 | 1 / P0 | L1: intensity projection | `intensity` present only when ≥1 axis is answered; per-axis omission otherwise; answered 0, 0.5, 1 preserved distinctly from unanswered; mixed null/undefined/absent across axes serialize to the answered-only shape. |
| 3.8-U04 | 2 / P0 | L1: tolerant parse | Missing keys, explicit nulls, unknown/retired ids, and malformed payloads parse as their unset/verbatim analogues — never a crash, never silent migration (AD-7). |
| 3.8-U05 | 3, 4 / P0 | L1: dirty/content predicate | Content predicate agrees with the read seam's resumable rule (`{}`/`""`/null/undecodable ⇒ absent); an all-unset form is empty everywhere; dirtiness is never derived from presentational state (sheet mode, filter text, expansion). |
| 3.8-U06 | 2 / P1 | L1: restore derivation | An expanded-family type id and any non-starter flavor tag derive expanded-at-restore; picker sheet state, filter text, and Other-vs-named sheet mode stay out of the payload. |
| 3.8-U07 | 4 / P0 | L1: delete statement | Delete-statement builder targets the draft singleton (id=1), carries no payload columns, and sits beside the upsert builder without altering it. |
| 3.8-U08 | 4 / P0 | L1: discard seam ordering | Discard delivers-or-cancels the pending payload first, enqueues the singleton delete after it (FIFO: upsert-then-delete ⇒ cleared), and suppresses further scheduling and the unmount flush; the unmount flush alone never clears the row. |
| 3.8-U09 | 1, 4 / P0 | L1: scheduling contract | An identical payload never re-schedules; the last payload wins; post-discard scheduling is rejected at the seam; pending-write flush executes on boundary triggers and is suppressible. |
| 3.8-C01 | 2 / P0 | L2: resumed render | Seeded draft restores verbatim: restored type enables origin, expanded-family type and non-starter chips render selected, field values match; zero AccessibilityInfo announcements, no spinner or message. |
| 3.8-C02 | 2 / P0 | L2: restore suppression | Mount-derived state never fires origin preselection, the type-cascade reset, the 3.5 expansion announcement, or the 3.3 first-materialization announcement; announcement effects stay gated to user-initiated transitions. |
| 3.8-C03 | 1 / P0 | L2: persist wiring | User value changes schedule within the ≤500 ms trailing-edge window (fake timers); identical payloads do not re-schedule; last payload wins; AppState background and navigation-away unmount flush pending writes. |
| 3.8-C04 | 3 / P0 | L2: exit and confirmation | ✕ carries the externalized "Discard entry" accessibility label; empty draft exits immediately with no prompt; dirty draft shows the OS alert with byte-exact frozen copy "Discard this entry?" [Keep] [Discard]. |
| 3.8-C05 | 3 / P0 | L2: discard arms parity | Keep dismisses and returns to the intact form; Discard clears the row and exits; Android hardware/gesture back consumes the event and mirrors the ✕ arms; iOS interactive swipe-pop is disabled/intercepted so no gesture bypasses confirmation. |
| 3.8-C06 | 4 / P0 | L2: lifecycle discipline | Navigation-alone unmount never clears the row; draft write failure stays silent (observed + counted; no toast, Quiet Error, or new code); no-op interaction never clears. |
| 3.8-C07 | 2 / P0 | L2: restore-vs-input race | User input landing before the async mount read resolves wins; the stale restore is discarded, restore applies exactly once, and census reads stay independent of the draft read. |
| 3.8-C08 | 1–4 / P1 | L2: regression arm | Existing 3.1–3.6 behavior survives unchanged: live-transition cascade resets and announcements, preselection, picker, autocomplete, intensity NULL semantics, disabled origin, census reads, 3.1 observer seam. |
| 3.8-I01 | 1, 2 / P0 | L3: real migrated SQLite round-trip | schedule → flush → `readDraftRow` reproduces the payload byte-for-byte across the field-class matrix including J3 flavor tags and J4 unanswered axes (stored NULLs); pre-boot read rejection resolves to a fresh form. |
| 3.8-I02 | 4 / P0 | L3: real queue discard | Discard through the real single-writer queue deletes the row; a pending or in-flight write can never resurrect it (upsert-then-delete FIFO ⇒ cleared); post-discard writes are suppressed. |
| 3.8-I03 | 2 / P0 | L3: FR-18 launch-arm composition | A seeded draft row plus the existing `draftResume` branch evidence (2.4 pins reused, not duplicated) restores the persisted draft rather than restarting; ＋, launch-resume, and orphan-draft first-open all reach the same verbatim restore. |
| 3.8-G01 | 1–4 / P1 | L3: existing gates/regression lanes | `draft-payload.ts` stays RN/Expo/Node-API import-free; externalized-strings gate covers the four new frozen strings; network ban, schema/migration byte parity, and existing draft/debounce/read/capture suites stay green with positive counts. |

AC coverage: AC1 → U01–U03/U09/C03/C08/I01/G01; AC2 → U02/U04–U06/C01/C02/C07/C08/I01/I03/G01; AC3 → U05/C04/C05/C08/G01; AC4 → U05/U07–U09/C06/C08/I02/G01. The planned acceptance inventory is exactly 21 tests: U01–U09, C01–C08, I01–I03, G01. Exit requires 100% of in-scope AC/risk branches mapped and all P0/P1 cases passing with positive wrapper counts — no zero-work or skip substitute.

## ATDD handoff

- Freeze Task 1's acceptance tests RED before any production change: U01 (absent payload projection), C01 (absent restore), C04/C05 (absent discard arms), U08/I02 (absent discard seam) are the named initial RED witnesses; the remaining inventory follows as focused contract expansions while still red-first for their absent behavior.
- RED means a named behavioral failure of the absent capability: an import, compile, harness, skip, or zero-work failure is never accepted as behavioral RED. Historical RED applies only to its named cases.
- Fixtures: independent expected serialization comes from the pinned payload contract in the story spec, never solely from the module under test; L3 seeds isolated `DatabaseSync(":memory:")` databases with the actual `MIGRATION_CHAIN` and cleans up in `finally`; L2 resets spies/timers per test and drives real controls.
- Expected computation, dirty-rule agreement, and expansion derivation are asserted against independent oracles so a shared bug cannot self-confirm.

## Execution, specialist obligations, and exclusions

Run all cases in PR validation: `scripts/dev/test-unit.sh --filter=mobile`, then `scripts/dev/test-unit.sh --render --filter=mobile`, then `scripts/dev/test-integration.sh` (recording the invoked scope because of its remote CI-behavior arms). Tests run only through the capped wrappers; receipts bind exact HEAD, command, environment, scope, exit, and positive task/suite/test totals. Use `VERBOSE=1` on the same wrapper only when a red digest lacks root cause. Estimate: P0 ~2–4 focused agent passes, P1 ~1–2; total ~3–6 passes; no elapsed-time commitment, nightly cadence, or invented coverage percentage.

`migration-data` review owns singleton discipline, delete-statement shape, FIFO upsert-then-delete ordering, resurrection impossibility under the real queue, byte-equal round-trips at the real DB boundary, and unchanged schema/migration bytes. `accessibility` review owns zero-announcement restore, announcement gating to user transitions, the ✕ accessible label, frozen dialog copy semantics (Keep safe, Discard destructive), and back-gesture parity. `shared-api`, `security-privacy`, `external-integration`, and `infrastructure` are inactive because no public package export, sensitive flow, service, or toolchain change is allowed; activate them and revise this brief if implementation crosses those boundaries.

Excluded with downstream owner: the save transaction, entry-write atomicity, retry cardinality, `ERR_ENTRY_WRITE_FAILED`, the FR-12 inline notice, and interrupted-save failure-surface evidence (Story 3.9 / Journeys J8–J9); restore-time draft discard wiring (AD-5⑥ — the discard seam must be reusable, the wiring is not this story's); the J6 device kill/relaunch arm, E2E, native assistive-technology evidence, and representative ARM cold-start qualification (independent pending obligations this story neither satisfies nor blocks); the header-title copy deviation (preserved as reviewed); catalog/detail/edit (Epic 4); palate derivation (Epic 5). Also excluded: route, component-package, dependency, schema, migration, network, and catalog changes. These exclusions are neither waived nor reported green; existing epic coverage and later owners mitigate them.

DOX pass: root `AGENTS.md` is the nearest owner; no child DOX exists along these artifact paths, and no durable ownership, rule, or structure changes, so no doc edit is required. The epic strategy, its run key, and `test-design-progress-epic-3.md` remain untouched by this delta; exactly one new file is written.
