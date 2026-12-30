---
runScope: story
runKey: story-forgetfuldrinker--e5-s1
storyId: '5.1'
storyKey: !!str forgetfuldrinker--e5-s1
ticketRef: 5.1 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e5-s1.md
stepsCompleted: ['step-01-preflight-and-context', 'step-04-generate-tests']
lastStep: 'step-04-generate-tests'
lastSaved: '2026-09-17'
workflowType: 'testarch-atdd'
generatedTestFiles:
  - 'packages/domain/src/palate.test.ts'
  - 'packages/domain/src/palate-scaffold.ts'
  - 'apps/mobile/app/(tabs)/palate.render.test.tsx'
  - 'scripts/tests/test-check-palate-derivation-performance.sh'
inputDocuments:
  - '_bmad-output/implementation-artifacts/5-1-pure-palate-derivation-engine.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-5-1-pure-palate-derivation-engine.md'
  - '_bmad-output/test-artifacts/test-design-epic-5.md'
  - 'AGENTS.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-5-1-pure-palate-derivation-engine.md
  storyId: '5.1'
  storyKey: 5-1-pure-palate-derivation-engine
  storyFile: _bmad-output/implementation-artifacts/5-1-pure-palate-derivation-engine.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-5-1-pure-palate-derivation-engine.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/5-1-pure-palate-derivation-engine.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love/tickets/story-pure-palate-derivation-engine-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-5-1-pure-palate-derivation-engine.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-5-1-pure-palate-derivation-engine.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design-epic-5.md
  current: _bmad-output/test-artifacts/test-design-epic-5.md
  status: resolved
- original: AGENTS.md
  current: AGENTS.md
  status: resolved
---

# ATDD Checklist — Story 5.1: Pure Palate Derivation Engine

**Date:** 2026-09-17 · **Author:** TEA ATDD leaf (Project 015, request epic5-loop, phase atdd; frozen route `synthetic/hf:zai-org/GLM-5.3-Flash`) · **Primary levels:** L1 plain-Node domain + L2 Jest/RNTL render + L3 shell gate test (project wrappers only)
**Story-delta adapter:** discovery, status-file writes, and human checkpoints waived (parent packet); bounded inputs = story spec + story test brief (brief SHA `cd074456…` at `sourceHead 8271f12a`) + Epic 5 strategy (SHA `82de176f…`) + the 4.8 ledger as the RED-freeze pattern.
**Worktree:** `agent/5-1-pure-palate-derivation-engine-20260917` at `4255abda80cc597cf7c7137179e94a23bc2377d8` (verified clean before writing). Environment: node v24.18.0, pnpm 11.15.0, turbo 2.10.12, Linux devcontainer.

## Story Summary

As a user, I want my palate computed fresh from my record every time I look, reading and never writing, so that what it shows is always derived from exactly what I've logged — nothing cached, nothing invented. Story 5.1 owns the pure `derivePalate` engine in `packages/domain` (additive public-entry export), the Palate page's recompute discipline over the preserved 2.4 placeholder chrome, and the development-integrity `< 100 ms` budget gate. Thresholds, states, framing copy, evidence rendering, navigation, and milestone are 5.2–5.5.

## Acceptance Criteria (2 ACs → 7 clauses)

AC1 Then: purity (reads entries only, writes nothing) · family-grouping leanings (never raw tag counts) · unset-slider exclusion (`null` never counted; `0` is a value) · retired-taxonomy exclusion (ids absent from the bundled lexicon ignored entirely — no floor support, no leanings, no observations). AC1 And: the page recomputes on every open — no caching, no spinner, no pull-to-refresh; during async recompute the previous result renders display-only. AC2 Then: derivation `< 100 ms` at v1 volumes; the gate fails on regression. Mapping: the brief's AC table (7/7 clauses) — `5.1-UNIT-001..005`, `5.1-COMP-001`, `5.1-INT-001`.

## State-transition obligation (inherited determination)

**None required** — brief §State-transition-obligation: `derivePalate` is pure read-time, no store/queue/transaction, no persisted state, no schema change; `concurrency = false`; the readiness precondition is vacuously satisfied. Caveat recorded: implementation must not introduce module-scoped mutable state or persisted results, or the determination lapses.

## Scaffold Inventory (six families R1–R6; every family executed at least once with observed FAIL)

| # | Family | Planned ids | Lane / wrapper | Scaffold home |
|---|---|---|---|---|
| R1 | Purity (same-in/same-out, no mutation, no module state, import hygiene) | 5.1-UNIT-001 P01-1…P01-4 | Node `--filter=@forgetfuldrinker/domain` | `packages/domain/src/palate.test.ts` |
| R2 | Family grouping (multi-tag never multiplies; membership-set leaning; output-shape lock; empty record) | 5.1-UNIT-002 P02-1…P02-4 | Node (same) | same |
| R3 | Unset exclusion (`null` never counted; `0` is a value; answered/unanswered disjoint+complete) | 5.1-UNIT-003 P03-1…P03-3 | Node (same) | same |
| R4 | Retired/unknown exclusion (no floor support/leanings/observations; exact-match, no normalization) | 5.1-UNIT-004 P04-1…P04-3 | Node (same) | same |
| R5 | Defensive inputs (malformed corpus/entries/tags/intensity/resolver `TypeError`; degenerate never throws falsely) | 5.1-UNIT-005 P05-1…P05-3 | Node (same) | same |
| R6 | Recompute discipline (read-per-focus, display-only hold, negative inventory, 2.4 chrome) | 5.1-COMP-001 P06-1…P06-4 | Render `--render --filter=mobile` | `apps/mobile/app/(tabs)/palate.render.test.tsx` (Story 5.1 describe; 2.4 describe byte-untouched) |
| R7 | Budget (censused v1-volume benchmark, strict judge selftest, planted regression, typed dev-integrity receipt) | 5.1-INT-001 P07-1…P07-4 | `bash scripts/tests/test-check-palate-derivation-performance.sh "$REPO_ROOT"` (the integration wrapper's exact per-script entrypoint) | `scripts/tests/test-check-palate-derivation-performance.sh` |

## Scaffold decision (recorded amendment to the parent packet's mechanism)

The parent packet said to import the not-yet-existing `packages/domain/src/palate.ts` "so the file is RED by absence"; it also forbade creating `palate.ts`. The test brief is the binding mapping authority and its §93 evidence rule says **import failures are never accepted as RED** — the same conflict the 4.8 brief resolved with the 3.8 `draft-payload.ts` / 4.8 `edit-save-scaffold.ts` precedent. Resolution (noted to the orchestrator):

- **`packages/domain/src/palate-scaffold.ts` (NEW — NOT production; zero production-file edits)** implements the contract TYPES exactly but every runtime honesty semantics DELIBERATELY WRONG: in-place caller-array mutation (R1), raw per-tag instance counting with the tag set replacing the family tags (R2), tie → first-family instead of null (R2), `null` fabricated as the 0.5 midpoint and `0` treated as unset (R3), unresolved ids bucketed as `__retired` and fully counted (R4), no defensive validation at all (R5). Each planned RED is an `AssertionError` naming its reason; import/compile/skip/zero-work failures: none.
- **`palate.test.ts` imports the scaffold** (`./palate-scaffold.ts`); DEV Task 2 re-points the imports to the public entry (`./index.ts`, entry-name.test.ts precedent) once `packages/domain/src/palate.ts` lands, and DELETES the scaffold — **replaced, never extended**.
- The single red-by-absence arm the packet named is preserved as **P01-4**: it reads the not-yet-existing production `palate.ts` and stays RED until DEV Task 2, then pins the module's import hygiene (no react-native/expo/`@forgetfuldrinker/store`/`node:fs|net|http|crypto`; `check-purity.sh` scanned set still covers domain).
- UNIT-005 scope note (brief conformance): the brief's P05 mentions "blank/unknown types"; the pure engine consumes only `flavorTags` + intensity axes — blank/unreadable-row rejection is the read-boundary contract (4.1 catalog-read), not the engine's. Defensive coverage pins entries/tags/intensity/resolver fail-closed instead; the row boundary is already owned and tested by 4.1/4.2.

## Locked contract surface (what DEV Task 2 must implement)

`derivePalate(input: { entries: readonly PalateEntryInput[]; familyForTag: (tagId: string) => string | null | undefined }): PalateDerivation` — pure, store-free/RN-free/copy-free, caller-injected mapping (entry-name/catalog-search injection precedent). Output (deeply frozen, additive-friendly): `flavor: { families: { family, observations (supporting ENTRIES — an entry counts once per family), tags (distinct resolved ids, first-observation order) }[], leaning (unique max by observations; tie or none → null) }` + `intensity: { axis, answered, pole }[]` over exactly `[sweetDry, lightFull, smoothPunchy]` in order; `answered` counts explicit non-null finite values in `[0,1]` (0 IS a value; 0.5 answered, leans nowhere); `pole` = majority side of `<0.5`/`>0.5` among answered, tie → null. Malformed inputs (non-array entries, non-function/non-string-returning resolver, non-object entries, non-array `flavorTags`, non-string tag elements, non-object intensity, non-finite/out-of-range/`NaN` axis values) raise `TypeError` fail-closed. `PALATE_INTENSITY_AXES` is exported for 5.2/5.3 iteration. 5.2–5.4 consume this shape additively only (epic contract 1).

## Pinned gate CLI contract (what DEV Task 4 must implement)

`scripts/gates/check-palate-derivation-performance.sh [REPO_ROOT]` — development-integrity benchmark lane ONLY (never native/device/frame evidence; the 4.1 retained receipts and `RQ-4.1` machinery untouched): benchmark `derivePalate` over `generateCatalogFixture` at v1 volume (512 rows) with a deterministic fixture→palate-entry mapping, `censusCatalogFixture` non-vacuous census (`entries generated = 512`, `512/512` conforming), machine-timed passes judged by `judgeDerivationBudget` (STRICT `<`); output names `judge=judgeDerivationBudget`, `budget<100ms`, and non-vacuous counters; `VIOLATION:` per offender; exit 0 only on PASS. `--selftest` — the six closed judge cases (0 and <100 pass; exactly 100, >100, negative, NaN fail closed) printing `checked=6`. `--derivation <module>` — planted-regression override; a deliberately slow derivation must FAIL with a named `VIOLATION`. Auto-picked by `scripts/dev/test-integration.sh`'s `check-*.sh` glob and `check-all.sh`; no active workflow is created (owner-approved Actions pause).

## Planned Green Path (implementation checklist)

1. **[x] DEV Task 2** — `packages/domain/src/palate.ts` implemented to the locked contract; additive public-entry export in `packages/domain/src/index.ts` (+ the exact-surface census in `index.test.ts` extended additively — its own message requires deliberate extension); `palate.test.ts` re-pointed to `./index.ts`; scaffold DELETED (replaced, never extended); green evidence below.
2. **[x] DEV Task 3** — `apps/mobile/app/(tabs)/palate.tsx` body replaced (2.4 chrome byte-identical); the recorded `jest.mock("@forgetfuldrinker/domain")` `derivePalate` spy added to P06-1 (derivation-count == focus-count + mapped-input shape + caller-lexicon resolver pin); 2.4 arms + P06-3 re-pinned with explicit 5.1 reasons; green evidence below.
3. **[x] DEV Task 4** — `scripts/gates/check-palate-derivation-performance.sh` + `scripts/gates/lib/check-palate-derivation-performance.mjs` per the pinned CLI contract; all four arms PASS (below).
4. **[x] DEV Task 5** — wrappers green (below); Biome check clean on all changed files; `turbo run typecheck` 6/6 packages; `turbo run build --force` 6/6 tasks; DOX pass adds the root `AGENTS.md` "Palate derivation contract" section. `test-e2e.sh smoke` NOT run: the assigned device is absent from the shared ADB bridge (named HOST PRECONDITION, below) and the C2 flow still asserts the removed placeholder body — parent invalidation decision owed.

## Red-Phase Execution Evidence (a committed scaffold never executed is NOT a freeze receipt)

### Run 1 — 5.1-UNIT-001..005 (R1–R5) — 2026-09-17

- **Wrapper:** `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain` (Turbo `node --test` via `@forgetfuldrinker/domain#test`), worktree HEAD at run time `4255abda` + scaffold files uncommitted. (First attempt with the parent packet's literal `--filter=domain` never reached tests: turbo 2.10.12 reports `No package found with name 'domain'` — the wrapper header's scoped-name example is the working form.)
- **Authoritative totals (positive execution):** `tests 42 / suites 2 / pass 30 / fail 12 / skipped 0 / cancelled 0`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED); `Spec Tests: 42 total, 30 passed, 12 failed`.
- **Behavioral REDs (12 — every one an AssertionError naming its reason; zero import/compile/skip/zero-work failures):**
  1. `P01-2` snapshot control — caller tag arrays sorted in place (mutation).
  2. `P01-4` — production `palate.ts` absent (the packet's sanctioned red-by-absence arm; message names the planned import-hygiene pin).
  3. `P02-1` — one entry, three smoke tags: actual `{family:"smoke", observations:3}` vs expected `{observations:1, tags:[smoke-c,smoke-a,smoke-b]}` (raw instance counting).
  4. `P02-2` — composition vs raw count: actual oak=2/floral=2 leaning oak vs expected oak=1/floral=2 leaning floral; tie sub-case leaning oak-a vs expected null.
  5. `P03-1` — inert corpus: actual answered 4/axis vs expected 0 (nulls fabricated as 0.5 midpoints).
  6. `P03-2` — zero-is-value: actual `{answered:1, pole:null}` vs expected `{answered:3, pole:"low"}` (0 treated as unset).
  7. `P03-3` — disjoint+complete: actual answered 2, pole null vs expected answered 4, pole low; sub-corpus lightFull answered 3 vs 1.
  8. `P04-1` — retired-only corpus: actual `__retired` bucket vs expected empty families/null leaning.
  9. `P04-2` — mixed corpus: retired bucket counted (3 families vs 2) and leaned on (`__retired` vs null); retired ids present in tags.
  10. `P04-3` — case/whitespace/never-bundled ids counted (leaning `__retired` vs `smoke`).
  11. `P05-1` — malformed entries/resolver: missing expected TypeError (×3 arms).
  12. `P05-2` — malformed entries/tags/intensity (8 arms): missing expected TypeError.
- **Protective guards green (recorded, never faked into REDs):** P01-1 (determinism, no accumulation), P01-3 (argument-dependence), P02-3 (output-shape lock: exact keys, axis order, deep freeze — the TYPES are the contract), P02-4 (empty record), P05-3 (degenerate corpora), plus all pre-existing domain suites (entry-name, errors, index) — 30 passing includes them, none weakened.

### Run 2 — 5.1-COMP-001 (R6) — 2026-09-17

- **Wrapper:** `scripts/dev/test-unit.sh --render --filter=mobile` (Turbo Jest/RNTL via `mobile#test:render`), worktree HEAD at run time `4255abda` + the render extension uncommitted.
- **Authoritative totals (positive execution, final run):** `Test Suites: 1 failed, 33 passed, 34 total; Tests: 2 failed, 428 passed, 430 total` — Turbo `Tasks: 0 successful, 1 total` (fail-fast RED).
- **Behavioral REDs (2 — the placeholder page recomputes nothing):**
  1. `P06-1` — after focus, `readCatalogRows` expected 1 call, received 0 (the placeholder performs no read, hence no recompute, on open; the per-focus/cross-mount recount arms ride the same seam).
  2. `P06-2` — same seam at the deferred window: expected 1 call after focus, received 0 — no derivation body exists to hold display-only during async recompute (the `palate-derivation-result` container and loading-furniture halves are the same pinned contract, exercised once the read lands).
- **Protective guards green (2, recorded):** P06-3 negative inventory (no ActivityIndicator/RefreshControl/toast|spinner|skeleton testID anywhere; placeholder body still the sole content — DEV re-pins with an explicit 5.1 reason) and P06-4 2.4 chrome (register-on-focus / unregister-on-blur, one plain ScrollView, no own chrome). **All 33 pre-existing render suites stayed green** (no weakened assertion).
- **Run notes (honest trail):** (a) the FIRST full-lane run on the cold post-install environment showed 4 failed suites / 7 failed tests including pre-existing catalog timeouts — a cold-cache environment artifact, not product behavior; the warm rerun (receipt of record) isolates 1 failed suite / 2 failed tests. (b) Two scaffold-oracle defects were corrected in-file (4.8-C07 `UNSAFE_queryAllByType` precedent class): unmount must follow blur (the focus double unregisters on blur, never on unmount — 4.1-C03/C04 house pattern), and the describe's `beforeEach` resets the app-local `tabTopScrollRegistry` ("palate") because the intended REDs abort mid-test and `__control.reset()` drops focus-effect cleanup records without running them; P06-4 passes in isolation and with the reset. Neither correction weakened a planned assertion.

### Run 3 — 5.1-INT-001 (R7) — 2026-09-17

- **Entrypoint:** `bash scripts/tests/test-check-palate-derivation-performance.sh "$REPO_ROOT"` — the exact per-script entrypoint `scripts/dev/test-integration.sh` uses (`run_capped … bash "$script" "$REPO_ROOT"`); the full wrapper was not run for this red because it halts at the first failing item and its earlier arms (catalog native prerequisites) are unrelated to this scaffold.
- **Result: exit 1 with 4 named arm failures** — gate missing (benchmark), gate missing (selftest), gate missing (planted-regression), gate missing (receipt): RED until DEV Task 4 creates the gate. The four arms are the pinned contract; each activates at implementation.

## Cheap checks (post-scaffold)

`check-purity.sh` PASS (domain/validation/design-tokens scanned set — the scaffold imports nothing), `check-externalized-strings.sh` PASS (61 files; scaffold-oracle strings live in TEST files only — production sources byte-identical), `check-import-boundaries.sh` PASS.

## DOX pass observation

Root `AGENTS.md` is the nearest owner for every changed path (no child AGENTS.md exists under `packages/domain/`, `apps/mobile/app/(tabs)/`, `scripts/tests/`, or `_bmad-output/`). Left UNCHANGED at this phase because the pass adds test-only RED scaffolds — zero production files touched (`palate.ts`, the gate script, the page body, `index.ts`, `packages/test-utils`, and the schema are all byte-identical), so no durable purpose/ownership/contract text changes. The root-DOX `derivePalate` contract + gate clauses remain the story-implementation obligation (spec Task 5; mirror of the 4.8 ledger's DOX note). The Epic 5 strategy and the story test brief remain byte-for-byte untouched.

## Notes

- Coverage at the planned-test level: 7/7 AC clauses + all nine brief boundary cases (empty record, single entry, all-unset, zero-vs-null, mixed retired, unknown family, case/whitespace, v1 volume, malformed inputs). No native/device/frame/Maestro/database evidence exists or is claimed; the benchmark lane is development-integrity only; representative-ARM and native AT obligations stay pending/no-claim.
- `packages/test-utils` is consumed, never modified (public-surface census stays at nine names); `ERR_PALATE_DERIVE_FAILED` is never re-added; no framing copy exists in 5.1 to leak (copy-free domain).
- Evidence digests (digest-on-red convention) live outside the repository at `/workspace/.git/implementation-loop-015/evidence/story-5-1-atdd-{unit-domain,render-mobile,integration-gate}.log`.

## Green-Phase Execution Evidence (DEV Tasks 2–5; story 5.1 implementation leaf)

**Worktree:** `agent/5-1-pure-palate-derivation-engine-20260917`; before-HEAD `19d312a6` (verified clean, branch verified). Environment: node v24.18.0, pnpm 11.15.0, turbo 2.10.12, Linux devcontainer. Route (frozen): `synthetic/hf:zai-org/GLM-5.3-Flash`.

### Run G1 — 5.1-UNIT-001..005 (R1–R5) GREEN — 2026-09-17

- **Wrapper:** `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain` → `Spec Tests: 42 total, 42 passed, 0 failed`; Turbo `Tasks: 1 successful, 1 total`. Evidence: `/workspace/.git/implementation-loop-015/evidence/story-5-1-impl-unit-domain.log`.
- The 12 REDs are GREEN with byte-identical assertions; the P01-4 import-hygiene pin now passes against the landed production module (zero imports — stricter than the banned-list scan). The full unfiltered unit lane also ran once: `Spec Tests: 486 total, 486 passed, 0 failed`, wrapper PASS (`story-5-1-impl-unit-full.log`).
- `packages/domain/src/index.test.ts`: the exact-surface census gained `PALATE_INTENSITY_AXES` + `derivePalate` (the census's own contract: "any new runtime export extends this set deliberately"). Runtime-export count 12 → 14.

### Run G2 — 5.1-COMP-001 (R6) GREEN — 2026-09-17

- **Wrapper:** `scripts/dev/test-unit.sh --render --filter=mobile` → `Test Suites: 34 passed, 34 total; Tests: 430 passed, 430 total`; Turbo `Tasks: 1 successful, 1 total`. Evidence: `/workspace/.git/implementation-loop-015/evidence/story-5-1-impl-render-mobile.log`.
- **Sanctioned edits (each ledger-noted here, none weakens a planned assertion):**
  1. P06-1 EXTENDED (the recorded DEV-Task-3 seam injection): `jest.mock("@forgetfuldrinker/domain")` spy wrapping the real `derivePalate` (requireActual default); pins derivation-count == read-count (1/2/3 across focus/unfocus/remount), the mapped-input shape (validated `flavor_tags` verbatim; stored slider truth with explicit nulls), and the caller-side lexicon resolver (`flavor-smoke` → `Smoke & Earth`; the fixture rows' fictional `smoke-a` → undefined — retired/unknown exclusion at the seam).
  2. P06-2 ORACLE FIX (4.8-C07 precedent class): the scaffold reached `view.unmount()` with `view` unbound — masked at RED because the missing derivation body threw first. `const view = render(<Palate />)` added; assertion set unchanged.
  3. 2.4 describe test 1 RE-PINNED (5.1 reason, 4.7-C08 census precedent): the tombstoned `palatePlaceholderBody` is a never-renders anti-regression oracle; bare mount renders bare 2.4 chrome with no result container.
  4. P06-3 RE-PINNED (5.1 reason, same precedent): the placeholder line `toBeTruthy()` → `toBeNull()` (tombstoned) + `palate-derivation-result` null pre-read; negative inventory otherwise unchanged.
  5. Type-level oracle fixes (tsc; the strip-types RED lane never typechecked): fixture rows gained the four nullable 4.1-boundary fields (values unchanged); P06-2's deferred-promise retyped to `readonly CatalogRawRow[]`; `resolvers[0]!` cast updated to match.
- Biome note: the frozen `resolvers[0]!` non-null-assertion warning pre-exists at HEAD and is retained byte-identically (freeze discipline; biome check exits 0).

### Run G3 — 5.1-INT-001 (R7) GREEN — 2026-09-17

- **Entrypoint:** `bash scripts/tests/test-check-palate-derivation-performance.sh "$REPO_ROOT"` (the wrapper's exact per-script form) → `PASS test-check-palate-derivation-performance`; all four arms green:
  - benchmark: census `entries generated = 512` / `512/512`, `judge=judgeDerivationBudget budget<100ms rows=512 passes=25 families-derived=100 observations-derived=19000 slowest≈1.1ms`, PASS;
  - selftest: six closed judge cases, `checked=6`, PASS;
  - planted-regression: deliberately slow derivation FAILS with named `VIOLATION` (150 ms > budget), non-zero exit;
  - receipt lane: no device/frame vocabulary in the gate output (typed development-integrity only).
- Full `scripts/dev/test-integration.sh`: **all 15 `check-*` gates PASS** (alphabetical run includes `PASS [check-palate-derivation-performance.sh]` — the auto-pick contract proven in the real wrapper run), then halted at `test-adb-connectivity.sh` with its named HOST PRECONDITION (assigned AVD `Pixel_9_Pro_XL_015` at `emulator-5554` not started on the shared bridge; read-only probe returned an empty device list; device lifecycle management is outside this leaf's boundaries). Per-item resolution of the immediately following arms: `test-catalog-native-markers` 8/8 PASS, `test-catalog-performance-receipt-isolation` PASS, `test-check-catalog-performance` PASS, `test-check-cold-start-budget` PASS, `test-check-palate-derivation-performance` PASS (this run G3). `test-bmad-toolchain` (arm 2) is environment-blocked in this worktree: the installer-generated `.opencode/commands` materialization exists only in the main workspace checkout (untracked state worktrees do not inherit) — pre-existing environment condition, not product behavior. Remaining `test-*` arms (8–53) are outside this story's surfaces and belong to the parent's automation phase in the qualified environment. Evidence: `story-5-1-impl-integration.log`.

### Cross-lane consequence reported to the parent (E5-R05 adjacent)

- `.maestro/shell-smoke.yaml` C2 still asserts `- assertVisible: "Your palate takes shape from your logged pours."` after the Palate tab tap — the 2.4 placeholder body 5.1 just replaced. The flow file is outside this leaf's committed scope and the device lane is down (no smoke run occurred); the parent owns the frozen device matrix and invalidation decision (5.2 dresses the page; the flow re-pin rides that decision). Recorded here so the invalidation is explicit, not discovered at device time.

### Cheap checks + quality gates (post-implementation)

- `check-purity.sh` PASS (domain still imports nothing), `check-externalized-strings.sh` PASS (0 literals; page renders runtime data only), file sizes: palate.ts 211, palate.tsx 107, render test 268, gate lib 208 — no bloat vs house thresholds.
- `pnpm exec biome check` (changed files): exit 0 (one pre-existing frozen-line warning); `pnpm exec turbo run typecheck`: 6/6 packages; `pnpm exec turbo run build --force`: 6/6 tasks.

### DOX pass outcome (implementation phase)

- Root `AGENTS.md` (worktree copy): ADDED "## Palate derivation contract" (engine owner file, purity rules, family-grouping basis, unset/retired exclusion, output-shape lock, page recompute discipline, budget-gate lane) — the durable contract this story introduces. No other AGENTS.md chain node changed: no child AGENTS.md exists for `packages/domain/`, `apps/mobile/app/(tabs)/`, `scripts/gates/`, or `scripts/tests/`; `packages/test-utils`, the schema, and `_bmad-output` contracts are byte-untouched; the Epic 5 strategy and story test brief remain byte-for-byte untouched.
- The story file's Dev Agent Record/File List/Status are the story ORCHESTRATOR's owned surface (loop task contract) and are intentionally untouched by this leaf; this ledger is the leaf's green record.

## Automation-Expansion Pass (phase automation; fresh 5.1 leaf) — 2026-09-17

**Worktree:** `agent/5-1-pure-palate-derivation-engine-20260917`; before-HEAD `5dec088f` (verified clean, branch verified). Route (frozen): `synthetic/hf:zai-org/GLM-5.3-Flash`. Skill: `bmad-testarch-automate` (analytical core; bounded single-shot leaf).

### Gap analysis (brief ↔ implemented behavior ↔ executed tests)

- **All seven planned families are covered by executed tests** — 5.1-UNIT-001..005 (P01-1…P01-4, P02-1…P02-4, P03-1…P03-3, P04-1…P04-3, P05-1…P05-3; 42 domain tests), 5.1-COMP-001 (P06-1…P06-4 + the 2.4 describe; 430 render tests), 5.1-INT-001 (P07-1…P07-4; four gate arms). All nine brief boundary cases map to executed cases. No planned family lacked automation.
- **Two genuine brief/contract obligations lacked executed proof — both added (no new framework, no planned id invented, no assertion weakened):**
  1. **Pressable + live-region absence** (brief §Specialist obligations flagged obligation: "the recompute harness must add NO new pressable and NO live region — the P06-3 negative inventory proves absence"): the implemented P06-3 had no pressable/live-region queries. Added `UNSAFE_queryAllByType(Pressable)` + `UNSAFE_queryAllByProps({accessibilityLiveRegion: "polite"|"assertive"})` to P06-3 (bare-mount furniture; the brief's named home) and P06-2 (the hold window where the harness container IS mounted; the UNSAFE walk visits DS host duplicates — 4.6 precedent).
  2. **Intensity pole tie → null** (locked contract surface + root AGENTS.md Palate derivation contract: "pole is the majority side of <0.5/>0.5 among answered, tie → null"): P03-1/2/3 pinned no-answers / majority-low / majority-high but never a tie. P03-3 extended with a tie corpus (`sweetDry` 0 and 1 → answered 2, pole null) — the same invention-prevention rule P02-2 pins for the flavor leaning. Explicit in-test automation-expansion comment.
- **NOT-AUTOMATABLE-now (positive palate-body device assertion):** on the shell flow's cleared pre-state the 5.1 body renders zero visible copy (copy-free; empty derivation) — the first positive palate copy is 5.2's frozen-copy surface. Recorded, not guessed.

### Maestro flagged-assertion fix (the parent-known flag; ledger §Cross-lane consequence)

- `.maestro/shell-smoke.yaml` — the stale `- assertVisible: "Your palate takes shape from your logged pours."` re-pinned to `- assertNotVisible: <same exact copy>` with an inline re-pin comment. Assertion discipline preserved: the asserted string is byte-equal to the single-sourced en.ts `palatePlaceholderBody` tombstone cell, flow structure/order unchanged, visible-text targeting channel unchanged, no other flow touched. The never-renders oracle is the implemented 5.1 truth (the render suite pins the identical tombstone) and REDs on any pre-5.1 regression. Naming note for the parent: per `run-shell-cold-start-arms.sh`, this file is the **C1-arm flow**; the flag's "C2" label is carried from the ledger wording.
- **Static validation** (device lane is the parent's frozen e2e-smoke matrix obligation — NOT executed here): multi-doc YAML parse OK (2 docs, 15 steps), all pinned steps present in flow order, 0 stale `assertVisible` copies, exactly 1 `assertNotVisible` tombstone, byte-exact en.ts cross-check. Evidence: `story-5-1-automate-maestro-c2-static.log`.
- **Sibling stale-copy cases NOT touched (parent invalidation decision / 5.2 re-pin ride):**
  - `scripts/e2e/run-shell-cold-start-arms.sh` (~L586, inside the C2 airplane-walk heredoc): asserts the same stale copy after `tapOn: "Palate"`. Its `routes_walked` counter already counts `assertNotVisible`; the re-pin is one line.
  - `scripts/tests/test-project-android-isolation.sh` (L459 state machine + L499 deletion mutant + L525 misorder mutant): statically PINS the stale line as REQUIRED in that heredoc — any heredoc re-pin must re-point all three in the same change (the static contract currently enforces the stale copy).
  - Device execution of both flows remains the parent's frozen e2e-smoke matrix obligation.

### Wrapper outcomes (positive authoritative totals)

- `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain` → `Spec Tests: 42 total, 42 passed, 0 failed`; Turbo `Tasks: 1 successful, 1 total`. Evidence: `story-5-1-automate-unit-domain.log`.
- `scripts/dev/test-unit.sh --render --filter=mobile` → `Test Suites: 34 passed, 34 total; Tests: 430 passed, 430 total` (re-run after the final probe edits; log holds both runs); Turbo `Tasks: 1 successful, 1 total`. Evidence: `story-5-1-automate-render-mobile.log`.
- `bash scripts/tests/test-check-palate-derivation-performance.sh "$REPO_ROOT"` → PASS (unchanged surface; no cross-effect). Evidence: `story-5-1-automate-integration-gate.log`.
- Biome note (pre-existing, NOT introduced here): `pnpm exec biome check` on the two changed test files reports the same diagnostic set as the untouched HEAD version (verified by a one-file stash A/B: `noNonNullAssertion` at `resolvers[0]!` — the documented frozen warning — plus `organizeImports`/`suppressions/unused` on the load-bearing binding-init-order import block). The ledger's earlier "biome check exits 0" no longer reproduces under biome 2.5.11 in this environment; the organize "fix" would reorder the domain import ahead of `@jest/globals`, breaking the documented jest.mock hoisting reason — left byte-identical under freeze discipline and reported for the parent's tooling decision. Evidence: `story-5-1-automate-biome.log` / `story-5-1-automate-biome-head.log`.

### DOX pass outcome (automation phase)

- Root `AGENTS.md` UNCHANGED: the pole tie→null clause and the no-pressable/no-live-region obligation are already existing contract text; both additions pin existing contracts; the Maestro assertion re-pin is a record/test change with no durable contract effect. No child `AGENTS.md` exists on any changed path (`packages/domain/`, `apps/mobile/app/(tabs)/`, `.maestro/`, `_bmad-output/test-artifacts/` all verified).

### C2 sibling re-pin (bounded fix; fresh 5.1 leaf) — 2026-09-17

Applied the parent-directed coordinated re-pin of the fenced C2 sibling cases (ledger §Cross-lane consequence / §Sibling stale-copy cases above): `scripts/e2e/run-shell-cold-start-arms.sh` C2 airplane-walk heredoc `assertVisible` → `assertNotVisible` on the byte-identical `palatePlaceholderBody` tombstone copy (mirrors the committed C1-arm pattern in `.maestro/shell-smoke.yaml`, including an inline re-pin comment; flow order, step count, checkpoints, and the `routes_walked ≥ 4` contract intact — the runner's grep counts `assertNotVisible`), and all three `scripts/tests/test-project-android-isolation.sh` pins re-pointed to the new line (state-machine matcher, deletion-mutant target, misorder-mutant target) so the ordered route-checkpoint contract and both mutant classes now verify the NEW truth with unchanged control strength (only pinned target copy/matcher strings changed). Re-run outcomes: `test-project-android-isolation.sh` PASS (FAILURES=0; state machine static, no device claim), `test-check-palate-derivation-performance.sh` PASS, `test-unit.sh --render --filter=mobile` 430 tests / 34 suites + Turbo `Tasks: 1 successful` — all unchanged-green. Evidence: `story-5-1-c2fix-isolation.log`, `story-5-1-c2fix-integration-gate.log`, `story-5-1-c2fix-render-mobile.log`. Device execution of both flows remains the parent's frozen e2e-smoke matrix obligation. DOX: root `AGENTS.md` unchanged (test/record-only re-pin; no contract change); no child `AGENTS.md` on any changed path.

### Wave-2 remediation (rtq-001; test-only) — 2026-09-17

`rtq-001` (MEDIUM, test-quality) resolved: the `5.1-rem-U02` corpus gave every row exactly one corrupt slider column against a null-null-null baseline, so a future refactor that nulled ALL sliders of a row holding one malformed value would have stayed green while silently discarding stored sibling truth. Resolution is test-only — production `apps/mobile/src/data/palate-read.ts` byte-untouched (`parseSliderValue`, lines 49-53, is per-column today: the pin was missing, not violated) — and extends the U02 corpus with three mixed rows, each pairing one corrupt column with a valid in-range sibling and pinning the exact surviving projection: `rawRow({slider_sweet_dry: "0.5", slider_light_full: 0.75})` → `[null, 0.75, null]` (required case; the malformed string's neighbor SURVIVES), plus same-row hardening variants `Infinity`-corrupt `slider_smooth_punchy` beside valid `slider_light_full: 0.25` → `[null, 0.25, null]` and `-1`-corrupt `slider_sweet_dry` beside valid `slider_smooth_punchy: 0.5` → `[null, null, 0.5]` — row-level suppression now REDs, per-column defense stays green. Wrapper outcomes (fresh runs, positive authoritative totals): full node lane `scripts/dev/test-unit.sh` → `Spec Tests: 491 total, 491 passed, 0 failed` (wave-1 receipt `story-5-1-rem1-node.log` also records 491 — the dispatch's "492+" prediction assumed a new test; the assigned shape extends U02's corpus with rows inside the existing test, so the count cannot increment, and the new case executes inside the still-green 491); unchanged guards `--filter=@forgetfuldrinker/domain` → `42 total, 42 passed, 0 failed` and `--render --filter=mobile` → `Tests: 430 passed, 430 total / Test Suites: 34 passed, 34 total`. Evidence: `story-5-1-rem2-unit-node.log`, `story-5-1-rem2-unit-domain.log`, `story-5-1-rem2-render-mobile.log` under `/workspace/.git/implementation-loop-015/evidence/`. DOX: root `AGENTS.md` UNCHANGED — test-only corpus extension pinning the existing Palate derivation contract's stored-truth defense clause (no contract change); no child `AGENTS.md` exists on the changed path (`apps/mobile/src/data/` verified).

### Wave-3 remediation (w4ca-001 + w4tq-001; test-only) — 2026-09-17

`w4ca-001`/`w4tq-001` (both HIGH, one root cause) resolved: `biome --write organizeImports` sorted the mocked `import { derivePalate } from "@forgetfuldrinker/domain"` (alphabetically first) ABOVE `import ... from "@jest/globals"` in `apps/mobile/app/(tabs)/palate.render.test.tsx`, and jest-hoist (babel-plugin-jest-hoist 29.6.3) lazily invokes the hoisted `jest.mock("@forgetfuldrinker/domain")` factory at that import's require — before the `@jest/globals` binding initializes — so the suite failed to load (`TypeError: Cannot read properties of undefined (reading 'jest')` at :54, trigger frame :12). Resolution is test-only — production byte-untouched, no assertion, mock body, or test logic changed — and restores the load-bearing order (`@jest/globals` first). Key empirical correction to the file's prior defense: the per-import `biome-ignore assist/source/organizeImports` pins are PROVEN no-ops under biome 2.5.11 — probe runs show the organizer sorts across both per-import pins and blank lines in the real multi-import group (both pins were flagged `suppressions/unused` while the imports re-sorted), so the no-op pins were replaced with a compile-time-stripped `declare const biomeImportOrderBarrier: true;` statement between the two imports: a top-level statement splits the import list into two `organizeImports` chunks, and `biome check --write` now applies ZERO fixes to the file (idempotent, order frozen; organizeImports NOT disabled file-wide). Wrapper outcomes (positive authoritative totals): `--render --filter=mobile` → `Tests: 430 passed, 430 total / Test Suites: 34 passed, 34 total` with `PASS app/(tabs)/palate.render.test.tsx` in the digest (first run fresh 0-cached; VERBOSE re-run is a Turbo replay at identical inputs); `--filter=@forgetfuldrinker/domain` → `Spec Tests: 42 total, 42 passed, 0 failed` (Turbo replay — `packages/domain` byte-identical this wave, dependency-proven receipt reuse); full node lane → `Spec Tests: 491 total, 491 passed, 0 failed`. Mobile `tsc --noEmit` typecheck clean (the barrier declare is ambient, stripped at compile, no runtime effect). Evidence: `story-5-1-rem3-render.log`, `story-5-1-rem3-domain.log`, `story-5-1-rem3-node.log` under `/workspace/.git/implementation-loop-015/evidence/`. DOX: root `AGENTS.md` +1 bullet under the Test wrappers section recording the durable repo-wide convention with the corrected mechanism (mocked-module imports must stay after `@jest/globals`; biome pins do NOT hold the order — freeze it with a stripped statement barrier); no child `AGENTS.md` exists on the changed path (`apps/mobile/app/(tabs)/` verified).
