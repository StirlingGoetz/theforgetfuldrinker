---
runScope: story-delta
runKey: story-3-7
workflowStatus: completed
status: planned-not-executed
sourceHead: 3a76075e7ba9da9219aab69d19833cb8679011c9
candidateHead: aa32860edc84727595059dd4c147ddfc667b2359
sourceTestHead: 71ee39d9372f855ca3f70cf8c4872d187b2ce092
storySpec: _bmad-output/implementation-artifacts/3-7-derived-entry-naming.md
storySpecSha256: 24a7c6dd2db11d5f6a79e7edcac9838c9b3b3166a9a7714775771509ee707e31
remediatedStoryRecordSha256: 24a7c6dd2db11d5f6a79e7edcac9838c9b3b3166a9a7714775771509ee707e31
epicStrategy: _bmad-output/test-artifacts/test-design-epic-3.md
epicStrategySha256: 1de844df90d0a44aca7c594a3a1c14b156207cad9a28ceff8f8ada9c438a9cee
specialistTags: [migration-data, shared-api]
acceptanceTestCount: 14
acceptanceInventory: [3.7-U01, 3.7-U02, 3.7-U03, 3.7-U04, 3.7-U05, 3.7-U06, 3.7-U07, 3.7-U08, 3.7-U09, 3.7-U10, 3.7-I01, 3.7-I02, 3.7-I03, 3.7-I04]
---
# Story 3.7 Test Brief — Derived Entry Naming

This story delta instantiates Epic 3 Journey J5 and the applicable J10 evidence boundary. Every case below is PLANNED; this brief makes no implementation, execution, NFR, native, or release verdict. It adds read-time pure-domain naming and sparse-storage compatibility only, while leaving the epic strategy and its progress checkpoint unchanged.

## Risk and testability decisions

P/I use 1–3. The implementing developer plus TEA own each mitigation before frozen review; scores describe inherent exposure, and residual risk remains unassessed until executable evidence exists.

| Risk | Shared risk / category | P×I | Falsifiable mitigation |
|---|---|---:|---|
| R37-1 Precedence or whitespace handling returns a misleading, blank, or invented name | E3-R2 / DATA | 3×3=9 | U01–U06: independent expected-value tables and deterministic cross-product properties cover every precedence and absence branch. |
| R37-2 A storage key leaks into visible fallback copy or shared code owns English wording | E3-R2/E3-R5 / BUS | 2×3=6 | U04/U07/U10 and I03–I04: language-neutral fallback oracles, all ten labels, reordered non-English insertion, literal replacement metacharacters, the externalized English template, and an `american_single_malt` stored-key fixture prove translation/copy remain outside the helper. |
| R37-3 A derived display name is persisted, cached, or coupled to schema/writes | E3-R5 / DATA | 2×3=6 | I01–I02/G01: real migrated SQLite, focused NULL predicates/column census and byte-preserved schema/migrations; no writer or repository projection. |
| R37-4 Mock-only, import-only, or zero-work evidence overstates sparse-entry validity | E3-R7 / OPS | 2×3=6 | I02–I03/G01: real `DatabaseSync`, actual migrations, public package call, positive wrapper counts and unchanged migration-parity checks. |
| R37-5 Public export or purity drift breaks downstream consumers | E3-R5 / TECH | 2×2=4 | U08/G01: exact runtime export inventory and package purity/import gates; no new dependency. |

L1 is the plain-Node pure-domain contract. L3 is a real in-memory SQLite database replaying the production migration chain plus existing static/integration gates. L2 component and device/E2E levels add no unique observation for this non-UI, synchronous story and are excluded. Playwright/Pact are inapplicable; no new harness or dependency is planned.

## Acceptance-to-planned-test mapping

P0/P1 denote business priority, not execution timing. Parameterized rows produce separately named fixtures so failures identify the violated branch; coverage is intentionally not duplicated across levels.

| Planned ID | AC / priority | Level and seam | Decisive assertion |
|---|---|---|---|
| 3.7-U01 | 1,3 / P0 | L1: public naming function | Non-empty trimmed `nameOverride` wins over populated distillery/expression; an override literally containing `Unknown` is preserved as authored. |
| 3.7-U02 | 1,3 / P0 | L1: public naming function | With absent override, present trimmed distillery and expression join in that order with exactly one inserted space; internal whitespace, Unicode and case remain byte-for-byte user-authored. |
| 3.7-U03 | 1,3 / P0 | L1: public naming function | Each partial identity returns its sole trimmed fact; the other fact varies independently across null, undefined, empty and whitespace-only values. |
| 3.7-U04 | 1–3 / P0 | L1: public naming function | Cross-product null/undefined/empty/whitespace optional facts with symbolic caller template `⟦{type}⟧` and display-ready label `American Single Malt` returns exactly `⟦American Single Malt⟧`; the language-neutral result is non-empty and never application-generated `Unknown`. |
| 3.7-U05 | 1,3 / P1 | L1: deterministic corpus | Cross-product representative optional-value classes against an independent oracle proves exact precedence, no leading/trailing or duplicate separator, and identical repeated-call results. |
| 3.7-U06 | 3,5 / P1 | L1: immutable input boundary | Frozen input and before/after structural snapshots prove the synchronous call does not mutate input; source/import inspection and purity gates prove no I/O, clock, globals, framework, database, Node, or network dependency. |
| 3.7-U07 | 2,3 / P0 | L1: visible-label/template table | All ten canonical labels produce exact caller-templated fallbacks; a non-English reordered sentinel proves visible copy/word order remain caller-owned, and no lower-snake wire key is reformatted. |
| 3.7-U08 | 5,6 / P0 | L1: `@forgetfuldrinker/domain` entry | Dynamic public-namespace RED witness names the missing `deriveEntryName` export, then the exact runtime-export inventory admits only that deliberate addition; type-only input export remains erased. Existing constants/codes/verdicts are unchanged. |
| 3.7-U09 | 3,5,6 / P0 | L1: exact-optional public type | A direct `EntryNameInput` witness supplies explicit `undefined` for all optional facts and calls the public helper without casts. |
| 3.7-U10 | 2,3,5 / P0 | L1: literal fallback interpolation | Caller-supplied type labels containing `$&`, ``$` ``, or `$'` remain byte-exact when substituted into a language-neutral template; replacement-string metacharacters are never interpreted. |
| 3.7-I01–I04 | 1–6 / P0 | L3: focused real migrated SQLite + public domain API | Separate tests prove no `display_name`, parameter-bound sparse required-field/SQL-NULL round-trip, caller-localized derivation through direct public imports with the English catalog template, and reordered non-English caller interpolation. |
| 3.7-G01 | 4–6 / P1 | L3: existing gates/regression wrappers | Generated/runtime migration bytes and column inventory remain exact; schema/migration, capture identity/origin/flavor/intensity, repository-read, public-surface, purity/import, offline and dependency gates remain green with positive work counts. Search continues over stored columns because no search or repository code changes. |

AC coverage: AC1 → U01–U05/I03; AC2 → U04/U07/U10/I03–I04; AC3 → U01–U07/U09–U10/I04; AC4 → I01–I02/G01; AC5 → U06/U08–U10/G01; AC6 → U08–U10/I02–I04/G01. The active acceptance inventory is exactly 14 tests: U01–U10 and I01–I04. Entry binds the canonical story record at SHA-256 `24a7c6dd2db11d5f6a79e7edcac9838c9b3b3166a9a7714775771509ee707e31`, candidate HEAD `aa32860edc84727595059dd4c147ddfc667b2359`, source/test snapshot `71ee39d9372f855ca3f70cf8c4872d187b2ce092`, and the matching epic-strategy hash above. Exit requires 100% mapped AC/risk branches, all P0 and P1 cases passing, positive authoritative wrapper totals, both score-6+ mitigations and R37-1 completed, and no blocking loop finding. Final NFR assessment remains downstream.

## ATDD handoff

- Add `packages/domain/src/entry-name.test.ts` for U01–U07/U09–U10 and extend `packages/domain/src/index.test.ts` for U08. Start with a dynamic namespace assertion for the absent runtime export so RED is a named contract failure rather than an unresolved static import; once exported, exercise the same public function through the complete table/property corpus, caller-owned template ordering, and literal replacement-metacharacter cases. Do not add a production stub or skipped placeholder to manufacture RED.
- Add focused `apps/mobile/src/data/entry-name.atdd.test.ts` cases I01–I04, following `intensity-projection.atdd.test.ts`: isolated `DatabaseSync(":memory:")`, actual `MIGRATION_CHAIN`, parameter binding, direct public `@forgetfuldrinker/domain` imports, explicit selected values/types/null predicates, externalized English fallback template, reordered non-English caller template, and `finally` cleanup. Use an independent test label fixture; do not implement future key-to-label production mapping here.
- Keep expected precedence and fallback computation independent from the production helper. The deterministic property corpus uses ordinary loops/table cases under `node:test`; do not install `fast-check`. Reset database state per case and preserve exact export-set/vacuity assertions.
- Freeze U01/U04/U07/U08 and I01 first as executable RED witnesses. U09–U10 and I02–I04 are the focused contract expansions retained by remediation. Record failing names and the expected missing-function/export behavior with positive discovered-test counts; an import, compile, harness, skip, or zero-work failure is not behavioral RED. The post-implementation automation pass may add only genuine uncovered branches.

## Execution, specialist obligations, and exclusions

Run all functional cases in PR validation: `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain`, then `scripts/dev/test-unit.sh --filter=mobile`, then `scripts/dev/test-integration.sh`. Tests run only through these capped wrappers; receipts bind exact HEAD, command, environment, scope, exit and positive task/suite/test totals. Use `VERBOSE=1` on the same wrapper only if the red digest omits root cause. Estimate: P0 ~1–2 focused passes, P1 ~1 pass, total ~2–3 focused passes; no elapsed-time commitment, nightly cadence, or new coverage percentage is invented.

`shared-api` review owns the readonly input type, exact public export, plain-Node purity, precedence and future-consumer usability. `migration-data` review owns genuine NULL storage, no derived-name column/default/trigger, unchanged migration bytes and the boundary between stored wire key and supplied visible label. `accessibility`, `security-privacy`, `external-integration`, and `infrastructure` are inactive because no UI, sensitive flow, service, or toolchain change is allowed; activate them and revise this brief if implementation crosses those boundaries.

Excluded with downstream owner: capture-save/writer/transaction behavior and naming consumption (Story 3.9); draft recovery/discard (Stories 3.8–3.9); catalog/detail/edit rendering, wrapping, localization mapping, `nameOverride` editing, and search integration (Epic 4); palate derivation (Epic 5). Also excluded are schema/migration/default/trigger/cache changes, production repository projection, route/string-table/component work, network, dependencies, browser/Pact/device tests, native assistive-technology claims, complete-capture timing, and representative ARM release qualification. Existing epic coverage and later owners mitigate these exclusions; they are neither waived nor reported green here.

Wave-2 execution receipts at the bound source/test snapshot are domain `23/23` and mobile `281/281`; they cover exactly U01–U10 and I01–I04 without skipped acceptance cases. DOX pass: root `AGENTS.md` is the nearest owner and no child contract exists on this artifact route. It remains unchanged because this brief instantiates the existing two-layer workflow without changing durable ownership, structure, behavior, or rules. Epic strategy, epic run key, epic progress checkpoint, story spec, source, and tests remain unchanged. Documentation validation checks input hashes, AC mapping, story-level run identity, scoped paths and whitespace; no application tests are executed for this record-only reconciliation. Re-register this brief whenever either bound input hash changes.
