---
ticket: 7
type: feature
status: done
baseline_revision: fdd16b372e1bca3ce9844fdcb3c6ae1cf34e318b
---

# Story 3.7: Derived Entry Naming

Original build status: done

## Story

As Drew,
I want my entries named sensibly even when I skip every identity field,
so that my catalog is never littered with blanks or "Unknown".

## Dependencies and Scope

- Complete sprint-status auto-discovery selected `3-7-derived-entry-naming`, the first backlog story. Stories 3.1–3.6 are done and Epic 3 remains in-progress; preserve the complete sprint ledger and retrospective action items.
- Story 3.1 supplies the `entries` table with required `type`/`verdict`, nullable `distillery`/`expression`/`name_override`/`origin`, required flavor-tag JSON and timestamps. Story 3.7 adds read-time naming logic only; no schema or migration change is needed.
- Own a synchronous pure-domain naming function, its public package export, exhaustive plain-Node tests, and a real migrated-SQLite proof that identity-free user input is saveable. Story 3.9 owns capture-save orchestration and consumption; Epic 4 owns catalog/detail/edit UI and `name_override` editing.
- No route, capture state, string table, component, dependency, network, draft, writer, timestamp, catalog/search/share behavior, or migration belongs here. Display surfaces later consume the result and must wrap rather than truncate.
- Representative ARM release qualification and native assistive-technology evidence remain pending/no-claim. This pure, non-UI story neither satisfies nor blocks those independent obligations.

## Acceptance Criteria

1. **Canonical read-time precedence (FR-11, architecture §4.3).** Given a display-name input, the pure naming function returns the trimmed non-empty `nameOverride` when present. Otherwise it returns the single-space join of present trimmed `distillery` then `expression`; either fact alone returns that fact. Otherwise it returns exactly `Untitled {Type}`. The result is derived on read and is never persisted as a display-name column. “Brand” is product shorthand for `distillery`; no `brand` field is introduced.
2. **Visible type, not wire key.** The function accepts a required display-ready Spirit Type label, not a storage identifier. Fallbacks therefore render `Untitled Scotch`, `Untitled American Single Malt`, and `Untitled World Whisky`, never `Untitled scotch` or `Untitled american_single_malt`. Key-to-externalized-label translation remains the future read/UI consumer's responsibility; this story does not duplicate or title-case wire keys inside domain logic.
3. **Total behavior over valid inputs.** Null, undefined, empty, and whitespace-only optional identity facts are absent. Outer whitespace is removed while user-authored case, Unicode and internal whitespace are preserved. For every valid non-empty type label, the result is deterministic, non-empty, and the function never invents the sentinel `Unknown`. A user-authored identity value literally containing `Unknown` remains data and is not censored.
4. **Sparse Entry validity.** A real database test applies the existing migration chain and inserts/selects an Entry whose only user-supplied facts are Spirit Type and Verdict. System-required `id`, `flavor_tags: []`, `logged_at`, and `activity_at` are supplied; `distillery`, `expression`, `name_override`, and `origin` remain SQL NULL. The insert succeeds, required values round-trip, and the selected row derives the exact type-aware fallback. This is storage validity evidence, not a premature production writer.
5. **Pure public contract.** The implementation lives in `packages/domain`, has no Expo, React, React Native, Node API, I/O, database, clock, mutable global, or network dependency, and is publicly imported only through `@forgetfuldrinker/domain`. Existing exact-export and purity gates are updated deliberately and remain green. No new package is installed.
6. **Regression and downstream integrity.** Existing schema/migration, capture, identity, origin, flavor, intensity, public-surface and repository-read behavior remains unchanged. Story 3.9 can consume the function without storing its result; Epic 4 can supply `nameOverride` and render the result without truncation. Search continues to target underlying columns rather than only the derived display name.

## Tasks / Subtasks

- [x] Task 1 — Freeze Story 3.7 acceptance tests before production changes (AC: 1–6).
  - [x] Reference `_bmad-output/test-artifacts/test-design-epic-3.md` Journey J5 and risks E3-R2/R5/R7 in the Story 3.7 test-design delta; demonstrate named RED failures for the absent function/export before implementation.
  - [x] Add table and deterministic property-style coverage for override, full/partial/empty identity, whitespace and all ten canonical visible type labels. Use Node's existing test stack; do not add `fast-check` or another dependency.
  - [x] Add the real migrated-SQLite sparse-row proof using the established Story 3.1 migration replay/harness pattern. Keep production save behavior assigned to Story 3.9.
- [x] Task 2 — Implement the pure naming contract (AC: 1–3, 5).
  - [x] Add `packages/domain/src/entry-name.ts` with a readonly input contract containing required `typeLabel` and optional/null `nameOverride`, `distillery`, and `expression`.
  - [x] Normalize optional facts only at their outer boundaries, apply the exact precedence, and return synchronously without mutation or side effects.
  - [x] Re-export the function and input type from `packages/domain/src/index.ts`; update its exact runtime-export inventory without weakening the additive-change guard.
- [x] Task 3 — Prove sparse persistence compatibility without changing persistence (AC: 4, 6).
  - [x] Insert a minimal fixture through a real migrated SQLite database, select the stored row, assert nullable identity/origin columns are NULL, and derive the visible fallback from the selected type's display label.
  - [x] Retain the existing `display_name` absence assertion and byte-preserve generated migrations/schema. Do not add a production writer, repository projection, stored derived-name field, trigger, or schema default.
- [x] Task 4 — Verify and complete records (AC: 1–6).
  - [x] Run the capped domain and mobile unit wrappers plus integration/quality gates with positive task/test counters; use `VERBOSE=1` only if a red digest lacks its root cause.
  - [x] Confirm no UI/render/E2E claim is made, perform the DOX pass, and keep exactly one Completion Notes List and one File List with truthful checkbox state.

## Dev Notes

### Decisions and Guardrails

- **Input boundary:** use `typeLabel`, not stored `type`. Storage keys are lower snake case while user-visible labels are externalized and include multiword forms. The future repository/view adapter owns key-to-label resolution; the domain function must not silently invent localization or duplicate the storage-key taxonomy.
- **Complete architecture precedence:** although Edit Entry is future scope, `name_override` already exists in the schema and the architecture makes it the first read-time branch. Implementing that branch now completes the naming function; do not add edit UI, override persistence, or override validation here.
- **Whitespace:** define “present” as a string whose `.trim()` is non-empty. Trim only outer whitespace. Do not collapse internal whitespace, change case, normalize Unicode, truncate, or reject the user's identity text. Composition contributes exactly one separator between the two present facts.
- **“Unknown” invariant:** the application never generates `Unknown`. Do not reject or rewrite literal user-authored content containing that word; such filtering would violate the identity fields' no-format-rule contract.
- **Sparse validity wording:** “type and verdict only” means only those user facts are required. Database infrastructure still requires local id, empty flavor-tag JSON and timestamps. Origin is nullable despite older narrative shorthand that lists origin/date alongside a sparse Entry.
- **No stored name:** preserve `name_override` as the sole stored name fact. Never add `name`, `display_name`, a computed column, migration, trigger, cache, or write-time snapshot. Later catalog search remains over underlying facts so an override cannot hide distillery/expression matches.
- **Evidence boundary:** pure unit/property cases prove naming. A real SQLite fixture proves schema acceptance. Neither proves Story 3.9's writer nor Epic 4's wrapping; keep those downstream obligations explicit.

### Existing Files and Change Seams

| Path | Current state | Change / preserve |
|---|---|---|
| `packages/domain/src/index.ts` | Public pure-domain entry exports verdict/error contracts; its header already names future entry naming. | Re-export the new function and type. Preserve public-entry-only consumption and all existing exports. |
| `packages/domain/src/index.test.ts` | Pins the exact runtime export set and plain-Node load. | Add the naming runtime export deliberately; keep exact-set/vacuity behavior rather than broadening the assertion. |
| `packages/domain/package.json` | Plain-Node package with no runtime dependencies and existing lint/typecheck/test/build scripts. | Leave dependencies and scripts unchanged. |
| `apps/mobile/src/data/schema.ts` | Entries already carry nullable identity/origin fields and required type/verdict/timestamps/flavor tags; no display-name column. | Reuse unchanged. Do not edit schema or migrations. |
| `apps/mobile/src/data/entries-migration.atdd.test.ts` | Contains the real migration-replay SQLite harness and a no-`display_name` assertion. | Reuse its established fixture approach in a focused new/extended test; do not weaken migration parity checks. |
| `apps/mobile/app/log/new.tsx` | Stores Spirit Type wire IDs and externalized visible labels; identity capture is already integrated. | Read-only context for the type-label boundary. No Story 3.7 UI wiring. |
| `apps/mobile/src/strings/en.ts` | Owns visible Spirit Type labels. | Unchanged; future consumers translate keys here before calling naming. |

Suggested new paths: `packages/domain/src/entry-name.ts`, `packages/domain/src/entry-name.test.ts`, and a focused sparse-entry integration test under `apps/mobile/src/data/`. Avoid helper files under `apps/mobile/app/` because Expo Router treats that tree as routes.

### Testing Requirements

- Table cases: override wins over both facts; override-only; distillery+expression; each partial; all absent; mixed null/undefined/empty/whitespace; outer padding; internal multi-space/Unicode/case preservation; input object unchanged; repeated call equality.
- Deterministic property corpus: cross-product optional identity classes with a valid visible type label; assert exact precedence, non-empty output, no extra separator and exact fallback. Include all ten visible labels: Scotch, Bourbon, Rye, Rum, Irish, Other, American Single Malt, Japanese, Canadian, World Whisky.
- Prove “never invents `Unknown`” using generated-empty branches and non-`Unknown` fixtures; separately prove literal user-authored `Unknown` passes through unchanged.
- SQLite integration: migrate an isolated database; insert required infrastructure fields plus type/verdict; assert nullable identity/origin columns remain SQL NULL, no stored derived-name field exists, and selected data yields `Untitled {Type}` through the public function. Include a missing-required-value control only if it reuses the harness cleanly.
- Run `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain`, `scripts/dev/test-unit.sh --filter=mobile`, and `scripts/dev/test-integration.sh`. The implementation loop owns any broader terminal quality wrapper. Every green must expose positive work/test counts; no raw runner or zero-work success is evidence.

### Previous Story Intelligence

- Story 3.6 kept its pure projection outside the route tree, used real migrated SQLite rather than mocked calls for NULL semantics, and separated later writer/draft obligations. Follow the same boundary discipline for naming and sparse-row evidence.
- Current capture values use wire IDs such as `american_single_malt`, while `strings.en.ts` owns visible labels. This makes the `typeLabel` boundary essential; direct formatting of the stored key would ship broken copy.
- Story 3.6's final accepted implementation preserved exact public export inventories, wrapper counters and explicit evidence limitations. Its native scrolling/assistive-technology and ARM release qualification remained pending; do not relabel those carried obligations.
- Recent commits close Story 3.6 and its lifecycle, with the implementation merged as a bounded additive change. Use the current source and current tests rather than copying stale story snippets.

### Architecture and Technical Context

- Layering stays UI/services → domain/data; this function is framework-neutral and performs no I/O. The purity gate scans the whole domain package and bans undeclared, Expo and React Native imports.
- No external research or version change is required: the implementation uses language primitives under the pinned TypeScript 7.0.2 / Node 24 toolchain and existing `node:test` infrastructure.
- Downstream adapters must derive at read. Story 3.9 writes identity columns only; Epic 4 maps stored type keys to externalized labels, calls the public helper, wraps the result, and searches the stored columns independently.

### References

- [Source: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` — Epic 3 goal and Story 3.7, lines 682–829]
- [Source: `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md` — Glossary Name and FR-11, lines 107–123 and 232–238]
- [Source: `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md` — AD-2 and Consistency Conventions Entry naming, lines 71–76 and 149–166]
- [Source: `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md` — Data layer naming, lines 74–91]
- [Source: `_bmad-output/initiative-forgetfuldrinker/ux-wds-bridge/EXPERIENCE.md` — Log Flow and Entry Detail behavior, lines 28–40]
- [Source: `design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md` — identity fields and optional save behavior, lines 187–228 and 426–458]
- [Source: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epic-3-context.md` — Requirements, Technical Decisions and dependencies, lines 21–48]
- [Source: `_bmad-output/test-artifacts/test-design-epic-3.md` — risks E3-R5/R7 and Journey J5, lines 20–33 and 55–70]
- [Source: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-unset-by-default-intensity-sliders-plan.md` — prior-story seams/evidence, lines 14–96 and 98–152]
- [Source: `packages/domain/src/index.ts`, `packages/domain/src/index.test.ts`, `apps/mobile/src/data/schema.ts`, `apps/mobile/src/data/entries-migration.atdd.test.ts` — current implementation seams]
- [Source: `_bmad-output/project-context.md` — data, naming, layering and verification rules]

## Dev Agent Record

### Agent Model Used

Codex implementation child; exactly one skill, `bmad-dev-story`.

### Debug Log References

- 2026-09-06: Preserved committed ATDD RED receipt at `fc88947224c7c18beeb78bac66c0046de09c98dd`: domain 21 discovered / 8 intended failures; mobile 278 discovered / 1 intended failure; all failures named the absent public function/export.
- 2026-09-06: Remediation wave 1 RED proved caller-copy ownership (`U07`: expected non-English sentinel, received domain-authored English) and exact-optional incompatibility (targeted typecheck rejected explicit `undefined` and the absent fallback-template field). GREEN produced domain 22/22 and mobile 280/280 before terminal validation.

### Implementation Plan

- Add one dependency-free pure helper that trims only optional identity boundaries and applies override → joined identity → visible-label fallback precedence.
- Export only the helper value and its erased readonly input type through the domain package entry, then prove the frozen L1/L3 acceptance suite and affected repository gates through capped wrappers.

### Completion Notes List

- Implemented `deriveEntryName` as a synchronous, immutable pure-domain helper with exact override → trimmed identity → caller-supplied fallback-template precedence and no storage-key formatting or domain-owned visible English.
- Published the helper runtime value and erased readonly `EntryNameInput`/`EntryNameFallbackTemplate` types through `@forgetfuldrinker/domain`; the caller-owned English fallback was added to the externalized mobile copy table, with no dependency, framework, I/O, schema, migration, writer, repository, route, or UI behavior change.
- Confirmed the real migrated-SQLite sparse fixture preserves all four nullable facts as SQL NULL, stores no `display_name`, and derives `Untitled American Single Malt` from the separately supplied visible label.
- Verification: domain wrapper 21/21; mobile Node wrapper 278/278; full unit wrapper 352/352; terminal lint/typecheck/build 19/19; integration wrapper 56/56 (12 gates + 44 regression scripts), including clean candidate CI/Mobile Preview and all three exact-job planted controls. The integration receipt binds committed implementation snapshot `2c7c9d5`; the final record-only transition changes no source, test, schema, migration, dependency, or behavior.
- Evidence boundaries remain explicit: no UI/render/E2E, native accessibility, writer, catalog/search, or representative-ARM claim is made.
- DOX pass: root `AGENTS.md` is the closest owner and records the durable caller-owned, token-bearing fallback contract.
- Remediation wave 1 resolved F-37-001 and introduced the required caller-supplied `{type}` fallback template; F-37-002 remained open pending a genuine reordered locale proof.
- Remediation wave 1 resolved F-37-003/TQ-37-001/TQ-37-002 by reconciling the complete File List, consolidating naming inputs behind the typed `namingInput` builder, and splitting migrated schema, sparse SQL NULL storage, and public derivation into focused tests.
- Remediation validation: domain 22/22; mobile Node 280/280; targeted exact-optional typecheck 2/2 tasks; terminal lint/typecheck/build 19/19 tasks; integration 56/56 (12 gates + 44 regression scripts), including `check-externalized-strings.sh`. No schema, migration, SQL, persistence, dependency, repository, writer, or UI input changed, so the migration-data PASS remains reusable under its frozen condition.
- Remediation wave 2 resolved F-37-002/F-37-004 by using language-neutral domain templates, proving reordered Spanish `{type}` insertion in domain and mobile integration, and making substitution literal-safe for `$&`, ``$` ``, and `$'` labels. AUTO-37-001 is resolved by the automation summary and receipts bound to committed source/test snapshot `71ee39d9372f855ca3f70cf8c4872d187b2ce092`.
- Wave-2 verification: domain 23/23; mobile Node 281/281; affected typecheck 2/2 tasks; terminal lint/typecheck/build 19/19 tasks; explicit externalized-copy gate PASS; integration 56/56 (12 gates + 44 regression scripts). Story status remains review; migration-data evidence remains reusable because schema, migration, SQL, and persistence behavior did not change.
- Remediation wave 7 resolved FINAL-TRACE-37-001 (including F-FINAL-37-001/SHARED-37-001), TQ-FINAL-37-001, MIG-37-001, and F-FINAL-37-002. The public template-literal type rejects token-free literal templates at compile time; runtime guards reject malformed dynamic templates and blank type labels; every repeated `{type}` token is replaced literally. The four mobile cases now share one descriptive Story 3.7 suite, and I03 passes selected SQL NULL values directly to the helper.
- Wave-7 verification at committed source/test snapshot `a3661230366a10936b7b8273d92c78d53916a71b`: domain 25/25; mobile Node 281/281; affected typecheck 2/2 tasks; terminal lint/typecheck/build 19/19 tasks; explicit externalized-copy gate PASS (49 files, 62 keyed references); integration 56/56 (12 gates + 44 regression scripts). Story status remains review; schema, migration, writer, and persistence bytes remain unchanged.
- Release ruling 2 accepted exact candidate `de356cf6801a42057f4be078a8ec36c1d9261ef7` with retained nonblocking LOW advisory `TQ-W7-001`; ruling 1 and its corrected packet finding remain preserved. PR #502 rebase-merged as `26af5dd3924cec1a10c305e75a3693232ed83d36`, whose tree is byte-identical to the accepted candidate.
- Post-merge validation on clean merged-main bytes passed: BMAD verify with unchanged tracked bytes; quality/lint/typecheck/build 19/19 tasks; unit 359/359; integration 56/56 (12 gates + 44 regression scripts). E2E remains N/A at the accepted no-device boundary. Story advanced to done; Epic 3 remains in-progress because Stories 3.8–3.9 remain backlog.

### File List

- `AGENTS.md`
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-derived-entry-naming-plan.md`
- `_bmad-output/implementation-artifacts/merge-packet-story-3-7.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml`
- `_bmad-output/test-artifacts/atdd-checklist-3-7-derived-entry-naming.md`
- `_bmad-output/test-artifacts/automation-summary-3-7-derived-entry-naming.md`
- `_bmad-output/test-artifacts/test-design/test-design-story-3-7.md`
- `apps/mobile/src/data/entry-name.atdd.test.ts`
- `apps/mobile/src/strings/en.ts`
- `packages/domain/src/entry-name.test.ts`
- `packages/domain/src/entry-name.ts`
- `packages/domain/src/index.test.ts`
- `packages/domain/src/index.ts`

## Change Log

- 2026-09-06: Added the pure public derived-entry naming contract and frozen L1/L3 acceptance evidence; all story tasks and verification gates passed, and lifecycle advanced to review.
- 2026-09-06: Remediation wave 1 externalized the fallback template, repaired exact-optional public typing and direct coverage, focused shared fixtures/tests, and reconciled the evidence manifest; status remains review.
- 2026-09-06: Remediation wave 2 made fallback interpolation literal-safe, replaced domain English with symbolic test copy, proved reordered non-English insertion, and rebound automation evidence to the committed source/test snapshot; status remains review.
- 2026-09-06: Remediation wave 7 constrained and defensively validated fallback templates, handled repeated tokens, grouped mobile acceptance tests, passed actual sparse-row NULLs into derivation, and reconciled final-scan evidence; status remains review.
- 2026-09-06: Release ruling 2 accepted the exact candidate with one retained nonblocking advisory; PR #502 merged as `26af5dd3924cec1a10c305e75a3693232ed83d36`, the full post-merge gate passed, and lifecycle advanced to done while Epic 3 remained in-progress.


## Original story contract

As Drew,
I want my entries named sensibly even when I skip every identity field,
so that my catalog is never littered with blanks or "Unknown".

**Requirements grounded:** FR-11 (Name = `{Distillery/brand} {Expression}`, fallback `Untitled {Type}` — never "Unknown", never blank; skipping identity entirely still saves a valid entry) · Pure domain packages (entry naming lives in `packages/domain`, plain-Node testable, imports nothing outside itself — AD-2/AD-6) · Consistency conventions (display wraps, never truncates).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — the naming-function unit tests (all branches) exist and fail before the function is written.

**Acceptance Criteria:**

**Given** the domain package
**When** the naming function is implemented
**Then** it derives `{Distillery/brand} {Expression}` with correct partial-data behavior (either part absent → graceful single-part name) and falls back to `Untitled {Type}` when both are absent — property-tested to never return "Unknown", never return blank
**And** an entry with type and verdict only is provably valid and saveable (schema-level test against the 3.1 table)

**Out of scope:** the save path that consumes this (3.9), edit-mode rename/`name_override` (E4).
