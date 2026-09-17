---
stepsCompleted: ['step-01-preflight-and-context', 'step-04-generate-tests']
lastStep: 'step-04-generate-tests'
lastSaved: '2026-09-17'
workflowType: 'testarch-atdd'
storyId: '5.1'
storyKey: '5-1-pure-palate-derivation-engine'
storyFile: '_bmad-output/implementation-artifacts/5-1-pure-palate-derivation-engine.md'
atddChecklistPath: '_bmad-output/test-artifacts/atdd-checklist-5-1-pure-palate-derivation-engine.md'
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

1. **DEV Task 2** — implement `packages/domain/src/palate.ts` to the locked contract above; export through `packages/domain/src/index.ts` public entry only; re-point `palate.test.ts` imports from `./palate-scaffold.ts` to `./index.ts`; DELETE the scaffold (replaced, never extended); fill the ledger's green column per family.
2. **DEV Task 3** — replace the `apps/mobile/app/(tabs)/palate.tsx` placeholder body (2.4 chrome byte-identical): focus re-read + stale suppression (catalog 4.1 precedent) over `readCatalogRows`, mapped palate entries, `derivePalate` per open, result held as display-only local state, container `testID="palate-derivation-result"` rendered exactly when a result exists (copy-free; 5.2/5.3 dress it); extend the render describe with the planned `jest.mock("@forgetfuldrinker/domain")` `derivePalate` spy (deferred recompute harness) to pin derivation-count == focus-count and the mapped-input shape; re-pin the 2.4 arms + P06-3's placeholder-body line with explicit 5.1 reasons (4.7-C08 census precedent).
3. **DEV Task 4** — `scripts/gates/check-palate-derivation-performance.sh` (+ optional lib under `scripts/gates/lib/`) per the pinned CLI contract; the shell test's four arms activate.
4. **DEV Task 5** — wrappers green (Node + render + integration incl. the new gate), Biome, typecheck, turbo build; `test-e2e.sh smoke` after the page-body change; DOX pass adding the derivePalate contract to root `AGENTS.md`.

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
