---
lastSaved: '2026-09-06'
story: 3-7-derived-entry-naming
step: 10
status: remediation-wave-2-complete
sourceHead: 71ee39d9372f855ca3f70cf8c4872d187b2ce092
remediationWave: 2
remediationSourceHead: 79a7ccc6ba95b67d7bfb7162c52f5dd750e9c354
skill: bmad-dev-story
inputDocuments:
  - _bmad-output/implementation-artifacts/3-7-derived-entry-naming.md
  - _bmad-output/test-artifacts/test-design/test-design-story-3-7.md
  - _bmad-output/test-artifacts/atdd-checklist-3-7-derived-entry-naming.md
---
# Story 3.7 remediation wave 2 automation summary

## Coverage decision

Remediation wave 2 closes `F-37-002`, `F-37-004`, and `AUTO-37-001`. Domain tests now use a language-neutral synthetic fallback, a reordered Spanish template containing `{type}` proves caller-owned insertion order, and exact-value cases prove `$&`, ``$` ``, and `$'` labels survive interpolation literally. The mobile integration keeps the exact English fallback assertion through `apps/mobile/src/strings/en.ts` and independently proves the reordered Spanish caller path.

The coverage decision and validation receipts bind the committed source/test remediation snapshot `71ee39d9372f855ca3f70cf8c4872d187b2ce092`. This wave changes the literal-safe substitution and its focused domain/mobile tests; it adds no fixture, helper, dependency, schema, migration, persistence, writer, repository, route, or UI behavior.

| Planned behavior or risk | Current decisive automation | Result |
|---|---|---|
| AC1/AC3, R37-1: override precedence, outer trimming, joined/partial/absent identity, deterministic fallback | `packages/domain/src/entry-name.test.ts` U01-U05/U09, including every absence form, direct explicit-`undefined` public typing, and an independent 216-case corpus using the symbolic `⟦{type}⟧` template | Complete at L1 |
| AC2, R37-2: visible labels remain exact, localized copy is caller-owned, and wire keys are never reformatted | U07 proves all ten labels with symbolic copy and a reordered Spanish `{type}` template; U10 proves replacement metacharacters literally; I03 alone binds exact English through `strings.entryNameFallback`; I04 independently proves reordered Spanish caller integration | Complete at L1/L3 without domain-owned English |
| AC4, R37-3: derived names are not stored | `apps/mobile/src/data/entry-name.atdd.test.ts` I01–I02 separately replay the real migration chain, prove `display_name` is absent, and prove all sparse identity/origin values are SQL `NULL` | Complete at L3 |
| AC5, R37-5: synchronous immutable pure-domain public contract | U06 freezes and snapshots the input; U08 locks the exact runtime export set; existing purity/import gates remain part of the integration receipt | Complete at L1/gate |
| AC6, R37-4: real sparse migrated row through public package API | I02–I03 use real `DatabaseSync`, actual migrations, parameter binding, selected values/types/null predicates, the English string owner, and direct `@forgetfuldrinker/domain` imports | Complete at L3 |

The implementation is one synchronous pure function with three branches: nonblank override, one-or-two present identity facts, and type-label fallback. Its callback replacement prevents JavaScript replacement-string interpretation. Expected strings are constructed independently from production substitution, and the SQLite test uniquely proves the persistence boundary. Additional API, browser, Pact, network, device, migration, writer, repository, or UI tests remain outside Story 3.7.

## Validation evidence

Remediation wave 2 validation completed against committed source/test snapshot `71ee39d9372f855ca3f70cf8c4872d187b2ce092` in the devcontainer with Node 24:

| Command | Authoritative result |
|---|---|
| `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain` | 23/23 tests; 1/1 Turbo tasks |
| `scripts/dev/test-unit.sh --filter=mobile` | 281/281 tests; 1/1 Turbo tasks |
| `pnpm exec turbo run typecheck --filter=@forgetfuldrinker/domain --filter=mobile --force` | 2/2 tasks |
| `pnpm exec turbo run lint typecheck build --force` | 19/19 tasks |
| `scripts/gates/check-externalized-strings.sh` | PASS; 49 source files scanned and 62 keyed references observed |
| `scripts/dev/test-integration.sh` | 56/56 checks: 12 gates plus 44 regression scripts; CI-behavior controls and cleanup passed |

The final record commit differs from `sourceHead` only in this automation summary and the permitted Story 3.7 record sections. `git diff --check` validates those record changes before commit.

## Quality and exclusions

- Existing tests are deterministic, active, priority-tagged, independently asserted, and use `finally` cleanup for the in-memory database. There are no skips, focus markers, sleeps, randomness, external calls, or order dependencies.
- Existing local fixtures are sufficient. No factory or shared helper would improve isolation or readability for the fixed-value domain and schema contracts.
- This remediation reran the affected automation directly; no artifact-only inheritance is used for readiness.
- Playwright Utils deviations: None. Playwright is outside this Node/SQLite scope.
- Pact.js Utils and provider scrutiny: N/A. No service or contract boundary exists.
- No UI/render, writer, search, catalog, device, native-accessibility, network, migration-change, or representative-ARM claim is made.
- DOX pass: root `AGENTS.md` is the nearest owner and remains unchanged because this story-specific receipt introduces no durable structure, ownership, behavior, workflow, or operating rule.

Ready for frozen-snapshot independent review through the story's `test-quality`, `code-and-acceptance`, `traceability`, `shared-api`, and `migration-data` review lanes.
