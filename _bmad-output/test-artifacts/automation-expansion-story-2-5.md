---
workflowType: 'testarch-automate'
storyId: '2-5'
storyKey: '2-5-bundled-data-artifacts'
storyFile: '_bmad-output/implementation-artifacts/2-5-bundled-data-artifacts.md'
date: '2026-08-26'
author: 'Murat (TEA, loop step 6a — fresh headless session per loop §3A clause 2; distinct from this story's steps 3–4 TEA sessions and the step-5 DEV session)'
inputDocuments:
  - '_bmad-output/implementation-artifacts/2-5-bundled-data-artifacts.md (ACs + D-25 decisions + step-5 handoff with the four thin surfaces + loop record)'
  - '_bmad-output/test-artifacts/test-design/test-design-story-2-5.md (§A levels · §C–§I contract pin-downs · R-010 mocked-boot substitution risk · Follow-on Workflows automate line)'
  - '_bmad-output/test-artifacts/atdd-checklist-2-5-bundled-data-artifacts.md (arm inventory + deviation register #1–#7, consumed as-is; NOT modified by this step)'
  - '_bmad-output/planning-artifacts/implementation-loop-manual.md §3 step-6a rule cell + any-step remediation rule, §3A clauses 2–4, no-false-green conventions #1–#3, probe hygiene'
---

# Automation Expansion — Story 2.5: Bundled Data Artifacts (loop step 6a)

**Worktree:** `/workspace/.worktrees/agent-E2-S5` @ `3f1f5a6` = origin tip of `agent/E2-S5` before this session started (HEAD == origin verified; clean tree).
**Mode:** BMad-integrated, test hardening — expand automation coverage over the completed step-5 implementation. Scope is EXACTLY the four thin surfaces named by the step-5 handoff dispatch ("no padding beyond honest gaps"); every change lands in TEST files / gate fixtures only — **zero application-code edits**, zero manifest/lockfile/dependency changes (the X3 lockfile ratchet therefore stays un-triggered BY DESIGN — any dep movement would re-baseline it, and this step needs none), `live-shape-pin.ts` byte-identical (`LIVE_SHAPE='A'` stands; its only flip trigger is Stirling's step-10 ruling), `sprint-status.yaml` byte-untouched.
**Constraints honored:** no-false-green conventions bind every arm added — (1) external preconditions fail loudly named (B6 names absent/empty/unparseable real artifacts); (2) non-vacuous assertions over positive observables with printed counters on EVERY new arm, PLUS mutation-verification before any loader/gate invocation (a silent no-op plant would vacuate the arm and is itself a NAMED red); (3) needle/vacuity guards on every grep-based proof — including **negative controls against this step's own harnesses** (see §Negative controls: broken needles → arms red; neutered assert → probes red). Any-step remediation rule honored: no implementation defect was found by any new arm, so nothing bounces to step 5; the single in-step fix is a self-authored harness bug (L6 branch condition), recorded below with proof. Probe hygiene: only `agent/E2-S5` touched/pushed; no PRs, branches, or workflow runs opened.

## Pre-expansion baseline (verified this session before any edit — matches the step-5 record)

| Surface | Command | Result |
|---|---|---|
| unit mobile (`--force`, 0-cached) | `scripts/dev/test-unit.sh --filter=mobile --force` + direct census `node --test` | rc=0 · **tests 188 / pass 188 / fail 0** (matches step-5 terminal battery) |
| unit validation (`--force`) | `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/validation --force` + direct census | rc=0 · tests 13 / pass 13 / fail 0 |
| L2 jest-expo/RNTL render lane | `pnpm --filter mobile test:render` (direct — no canonical wrapper for the jest lane, 2.4/step-5 precedent) | **17/17 suites · 105/105 tests** (incl. standing `_layout.render.test.tsx` + B3 dual-shape suite) |
| gate wrapper direct exec | `bash scripts/tests/test-check-taxonomy-version.sh` | rc=0 PASS [G1–G4] |
| gate anti-rot selftest | `bash scripts/gates/check-taxonomy-version.sh --selftest` | rc=0 |
| typecheck (workspace) | `pnpm exec turbo run typecheck --force` | 6/6 green |

## Expansion implemented — the four dispatch-named thin surfaces

### Surface 1 — Loader defect arms: multi-field + partial-validity permutations (`apps/mobile/src/data/taxonomy-loader.test.ts`, new L5/L6/L7)

**The gap:** L2–L4 each plant exactly ONE single-field defect in ONE artifact with the other two legal. Genuinely untested: (a) multiple field defects WITHIN one artifact — does the loader still collapse them into a single typed fail naming that artifact, never throwing; (b) PARTIAL VALIDITY across artifacts — two of three defective simultaneously, which artifact does the surfaced failure name? The loader validates in its pinned order `distilleries → flavorLexicon → originOptions` and returns at first failure — an ordering contract no existing arm pins.

**Arms added:**
- **L5-defect-multi-field** — THREE field defects planted in ONE artifact (flavorLexicon): missing required `version` + off-closed-enum `tags[0].family = "Tequila"` + unknown top-level key under `.strict()`. Direct-parse half FIRST over the real public-entry `FlavorLexiconSchema`: all three planted defect signatures confirmed present in the actual Zod result before the loader is invoked — counter `planted defects confirmed = 3/3` (issues seen = N printed). Contract matched by pre-authoring probe against zod@3.25.76: missing required ⇒ `{ code:"invalid_type", path:["version"] }`; off-enum ⇒ `invalid_enum_value` at `["tags",0,"family"]`; strict unknown key ⇒ `unrecognized_keys` with an EMPTY object path + the key named in the message (asserted as such — not idealized). Loader half: never-throws wrap; asserts `ok:false`, artifact names `'flavorLexicon'`, code EXACT `SHAPES[LIVE_SHAPE].code`.
- **L6-defect-two-artifacts-priority** — distilleries (record missing `types`) AND flavorLexicon (missing version) defective simultaneously, originOptions legal. Direct parses confirm BOTH artifacts independently reject (`defective artifacts confirmed = 2/3`); loader must name `'distilleries'` — the first failing artifact in the pinned order. A different answer means ordering rot or a hardcoded name.
- **L7-defect-two-artifacts-middle** — flavorLexicon (missing version) AND originOptions (invented type key `whisky`) defective, distilleries LEGAL; lexicon rejection by direct parse + origin plant verified by read-back (the origin check is internal to the loader — its positive observable is input inspection). Loader must name `'flavorLexicon'` — middle of the order wins over third AND a legal first artifact refutes "hardcoded first". L6+L7 together pin the ENTIRE validation-order chain against both rot classes.

### Surface 2 — Gate G-arms: baseline-extra-row handling + version-skip semantics (`scripts/tests/test-check-taxonomy-version.sh` + three new fixture trees)

**Contract-match discipline (per dispatch):** before authoring, read the wrapper's pinned-contract header AND `scripts/gates/lib/check-taxonomy-version.mjs` in full. The gate promises exactly: declared version must have its OWN row; empty/missing baseline ⇒ vacuity red; **stale rows for UNDECLARED versions are legal history**; plus two distinct vacuity phrasings the original four arms never exercised — `declared version ABSENT from the taxonomy-baseline.json rows` (key present, declared row missing) and `artifact key ABSENT from taxonomy-baseline.json` (key entirely missing). The new arms match what the gate actually emits, verified by direct probe runs on the new fixture trees BEFORE wiring assertions.

**Arms + fixtures added:**
- **G5-extra-baseline-semantics** (`fixtures/check-taxonomy-version/extra-baseline/`) — one tree carries all three sub-cases: distilleries' baseline key present but holding ONLY a stale `"2"` row while it declares v1 ⇒ must RED with the "declared version ABSENT" phrasing (stale rows can NEVER satisfy); flavorLexicon's key ENTIRELY absent from a present baseline ⇒ the other vacuity phrasing, named; originOptions' declared v1 row matching WITH an extra stale `"2"` row riding along ⇒ must NOT be flagged — its counter line evidences `sha=match` (the positive observable that extra rows are inert). Exact summary counter asserted: `FAIL — 2 violation(s), 3 artifact(s) checked` (two named vacuities, all three artifacts scanned — vacuity visible; a gate that under- or over-scans reds here).
- **G6-version-skip-red** (`version-skip/`) — all three artifacts jump v1→v3 while baselines carry only stale `"1"`+`"2"` history rows (no row for the skipped-to version) ⇒ rc≠0 and every VIOLATION line must read `VIOLATION: <artifact> v3:` naming artifact + skipped-to version — history rows cannot stand in for the declared one.
- **G7-legit-version-skip-green** (`legit-version-skip/`) — the red sibling's twin over BYTE-IDENTICAL artifact bytes (fixture self-check asserts the stale `"1"`+`"2"` rows are actually present for 3/3 artifacts, so the green is earned over a history-carrying baseline, not a degenerate one) with the skipped-to `"3"` row landed in the same change ⇒ rc=0 PASS, every counter `sha=match`, `artifacts checked = 3`.
- The wrapper's named-red block (harness-absent red shape) + summary label extended G1–G4 → **G1–G7**; header records this step's provenance.

### Surface 3 — B6 real-loader boot journey (`apps/mobile/src/navigation/boot-taxonomy-extension.test.ts`, new B6)

**The gap:** B2 proves per-FAILED-STAGE retry semantics (taxonomy retry leaves store-init call count at 1) with a MOCKED loader double — R-010's mocked-substitution risk class. **B6** re-proves the same contract over production wiring: a defect planted THROUGH THE REAL LOADER over REAL artifact bytes (real JSON → real Zod parse failure), no injected result anywhere in the arm.

**Arm shape:** reads the three SHIPPED artifacts by path (`src/assets/data/{distilleries,flavor-lexicon,origin-options}.json` — hyphenated repo names per the gate's dual-spelling note) with full non-vacuity guards (absent / empty / unparseable / no integer version ⇒ NAMED red naming the file); plants `delete flavorLexicon.version` on a deep copy of the REAL bytes; Level-1 proof: direct `loadTaxonomy` call over the defective trio must return the typed fail naming `'flavorLexicon'` with code EXACT `SHAPES[LIVE_SHAPE].code`; control: the repaired (untouched) real trio resolves `ok:true`. Boot wiring mirrors `_layout.tsx` exactly — closure over artifact values + `loadTaxonomy` in a mutable holder (the house seam-swap pattern B2's rig already uses), standing recording doubles for init/meta/router. Phase 1 (`start()`): failed outcome, live-shape code exact-match, NO replace, ZERO meta writes on the taxonomy key during failure (§E), init ran once. Phase 2 (holder swapped to repaired bytes, `retry()` ON THE SAME FACTORY instance): store-init count UNCHANGED (=1 — the per-stage core over real wiring), real loader re-invoked exactly once more (invocations = 2), EXACTLY ONE taxonomy meta write across the whole journey with value deepEqual to `taxonomyVersionMap(real v1 trio)`, exactly one replace total.

### Surface 4 — B5 domain-codes parity: mutation probes for the NEW eighth code (`boot-taxonomy-extension.test.ts`)

**The gap:** B5 asserts set-equality but had no probe proving it BITES on wrong shapes of the locked set (2.2's suite has its founder-gate extension probe; 2.5's new arm did not). The parity assert is now FACTORED (`assertDomainParity`, message structured as `seen=[…] expected=[…] missing=[…] extra=[…]` with the founder-level-decision sentence naming NFR-9 on any EXTRA code — mirroring 2.2's pinned FOUNDER_GATE usage) so synthetic sets can be fed to it directly:
- **B5-P1 new-code-shape-drift** (branched on LIVE_SHAPE): under A, OMITTING the eighth code from the seen set must fail parity naming `missing=[ERR_TAXONOMY_LOAD_FAILED]`; under B, LEAVING the eighth in (incomplete flip-revert) must fail parity naming it `extra=[…]` + the founder gate. Both directions of drift around the new code are caught — either shape stays honest through a ruling flip.
- **B5-P2 new-code-rename**: mutating the eighth code's spelling (`ERR_TAXONOMY_RELOAD_FAILED`) under A must fail parity naming BOTH the mutant and the ratified spelling; under B, an analogous locked-seven rename (the code whose journey copy shape B reuses verbatim) must be caught.
- **B5-P3 extension-fails-loudly**: 2.2's founder-gate probe style extended from eight — a NINTH invented code beyond the live locked set must fail parity with `founder-level decision (NFR-9)` named in the failure message, both shapes.

### Scoping decision (recorded)

The design doc's Follow-on Workflows section lists additional candidate sweeps for an automate pass (schema closedness evasion sweep; meta-recording adversarial shapes; loader throw-escape battery). THIS dispatch bounded step 6a to the four thin surfaces named by the step-5 handoff, with "no padding beyond honest gaps" as a hard constraint — so those candidates are NOT executed here and remain available to a future hardening pass (e.g. at epic close or story 2.6's harness wave). Nothing owed-by-this-step was left un-covered: all four named surfaces expanded + verified below.

## Post-expansion verification (all forced / direct; vacuity-visible counters)

| Surface | Command | Result |
|---|---|---|
| unit mobile (`--force`) + census | `scripts/dev/test-unit.sh --filter=mobile --force` · `node --test` | rc=0 · **tests 195 / pass 195 / fail 0** (baseline 188 → **+7**: L5, L6, L7, B5-P1, B5-P2, B5-P3, B6) — standing arms incl. `src/navigation/boot.test.ts` all green |
| unit validation (`--force`) + census | same pattern | rc=0 · tests 13 / pass 13 (unchanged package; S/R/V families regression-clean) |
| L2 render lane | `pnpm --filter mobile test:render` | **17/17 suites · 105/105** — standing `_layout.render.test.tsx` + B3 dual-shape suite regression-clean (dispatch guard list held) |
| gate wrapper direct exec | `bash scripts/tests/test-check-taxonomy-version.sh` | rc=0 PASS [check-taxonomy-version gate (D-25-6; **G1–G7**)] — G5/G6/G7 green on first run over the new fixture trees |
| gate anti-rot selftest | `bash scripts/gates/check-taxonomy-version.sh --selftest` | rc=0 (unchanged) |
| typecheck (workspace, forced) | `pnpm exec turbo run typecheck --force` | **6/6 green** |
| biome on touched surface | `pnpm exec biome check <2 touched test files>` after `--write` | **rc=0** — 7 warnings + 1 info remaining: the house `[0]!` idiom class (4 pre-existing per checklist deviation #5 / 2.4 step-8 rc-tolerated precedent, +3 from this step's new arms) + the pre-existing `LOADER_SPEC` useTemplate INFO measured at HEAD as well (HEAD copies of both files checked in-worktree: rc=0 with exactly those classes — zero NEW error-class diagnostics; `--write` applied organizeImports + formatter reflows only) |
| integration lane (full) | `scripts/dev/test-integration.sh` (mandatory this step — the touched gate wrapper + fixture trees ARE integration-surface files) | see §Integration-lane disposition below |

## Negative controls (no-false-green proven on THIS step's own harness machinery)

Every grep-based proof and factored assert added here was mutation-tested before handoff (broken needle / neutered assert ⇒ the arm MUST red; restore ⇒ green):
- **G5a** — `declared version ABSENT` token replaced by a never-matches string ⇒ wrapper rc=1 naming exactly G5a's failure line; restored ⇒ rc=0.
- **G6** — `VIOLATION: $a v3:` needle corrupted to `v99` ⇒ all three per-artifact sub-checks red (proves the greps match real gate output, not self-text); restored ⇒ green.
- **G7** — PASS-line counter needle corrupted (`artifacts checked = 99`) ⇒ rc=1; restored ⇒ green. (G7's stale-row fixture self-check is a direct JSON read-back with an explicit `$stale/3` vacuity failure, not a grep.)
- **B5 probes** — `assertDomainParity`'s deepEqual wrapped in `if (false)` ⇒ **all three probes red**, each naming "did NOT fail parity" (P1: dropped/reverted extension uncaught · P2: silent rename uncaught · P3: founder-gate refusal lost); restored ⇒ 11/11. The probes are a genuine anti-rot guard on the factored assert itself — rot in `assertDomainParity` cannot pass silently, since B5-P1/P2/P3 pin its biting behavior from outside (the main B5 arm alone would pass vacuously under that rot; the probes do not).
- **L-family self-defect caught by the first run:** L6's branch condition was authored as `!fDirect` (truthy-object) instead of `!fDirect.success` — the first lane execution reded with a NAMED "unreachable: a direct parse unexpectedly succeeded" while both vacuity asserts had passed, isolating the bug to my own harness code. Fixed in-step (`!fDirect.success`) and re-proven green; arm assertions untouched. **This is a self-authored test-harness defect found by this step's own machinery — NOT an implementation finding** (both direct parses confirmed the plants landed and the loader named `distilleries` correctly on every run).

## Findings

**None.** No new arm exposed any IMPLEMENTATION defect in the step-5 handoff state: all seven new arms + three gate cases passed against it (after the single self-harness L6 fix above, which pre-dates no implementation change — app code is byte-identical to `3f1f5a6` for every non-test path). No silent fixes, no softened reds; per the any-step remediation rule there is nothing to bounce to step 5.

## Deviations / re-anchor register (this step)

**None recorded.** All DEV-final names matched the ATDD pinned proposals exactly — loader `src/data/taxonomy-loader.ts`/`loadTaxonomy`, shipped artifacts hyphenated at `apps/mobile/src/assets/data/{distilleries,flavor-lexicon,origin-options}.json`, device-local key `taxonomy_versions` (M4's needle held), gate spelling `check-taxonomy-version.{sh,mjs}` — so no re-anchor of any marked scaffold point was forced. The ATDD checklist deviation register (#1–#7) is consumed as-is and NOT modified by this step; the L6 harness fix above is a 6a-internal correction recorded in §Negative controls (it touches no pinned contract, arm assertion, or named red). No dependency/lockfile movement (X3 ratchet un-triggered by design); `LIVE_SHAPE='A'` untouched — should Stirling order fallback B at step 10, the flip procedure's re-run scope gains **B6** in addition to the pinned B2/B3/B4/B5/X2 (B6 asserts code exact-match against `SHAPES[LIVE_SHAPE]` and its journey semantics are shape-invariant otherwise; B5-P1/P2 already branch per shape).

## Integration-lane disposition

Touched files include integration-surface artifacts (`scripts/tests/test-check-taxonomy-version.sh` + its three new fixture trees under `scripts/tests/fixtures/check-taxonomy-version/`) ⇒ the dispatch's hard constraint mandated ONE full `scripts/dev/test-integration.sh` run at step end. **Executed (backgrounded, ~15 min): the lane reached 15/50 scripts — all PASS, INCLUDING the extended gate wrapper (`PASS [test-check-taxonomy-version.sh]`, G1–G7 in its real loop context with `$REPO_ROOT` arg) — then failed at `test-ci-behavior.sh` (story-1.4's LIVE GitHub probe harness), which is fail-fast by design.**

**Attribution (evidence chain; this red is PRE-EXISTING external CI state, NOT attributable to step 6a or the story implementation):**
1. **Main itself is red on unchanged bytes.** `gh run list`: runs of the repo's own `CI` workflow against `main` — **all three on Aug 25** yesterday: 07:47 / 07:57 / 18:24 UTC; runs 32823284702 · 32824145797 · 32883588861) — are `failure`, while `origin/main` has NOT moved since this story's base `045b9d2`; today's probe runs fail the same way (state persists ≥24h; no loop step before 6a ever executed a full integration lane, so this is its first observation in-loop) (`git log 045b9d2..origin/main` empty; the seven open PRs are unmerged dependabot bot branches, incl. the step-1 registered ones). The workflow bytes that fail are the identical ones that passed during steps 4–5's CI evidence.
2. **Jobs died before log generation.** Jobs-API fetch for a failed job of the clean probe's run (32962417038) returns HTTP 404 `BlobNotFound` — no log blob exists; every one of the five jobs (incl. `Install (frozen lockfile)`, a step that cannot fail on these bytes locally) is marked failed with nothing to read. That signature = workflow-level failure upstream of job execution, i.e., external action-resolution/platform state, not code content.
3. **Local counter-proof.** The identical manifest/lockfile pair installs clean in this devcontainer: `pnpm install --frozen-lockfile` → rc=0 "Already up to date" (same pnpm v11.15.0 class the CI job uses). No registry/lockfile-level breakage of THIS tree's state.
4. **No causal path from my changes.** Step 6a made ZERO application-code, manifest, workflow, or lockfile edits; everything I touched is uncommitted test files + fixtures (and nothing was pushed this session) — the probe harness cuts its scratch branches from committed refs only (`ci-probe/<stamp>-*`), so no dirty-tree content can enter any remote run. The same harness's earlier batch today (08:29–08:36 UTC, before this session started) shows the identical all-four-cases failure pattern — the state predates my work.
5. **Probe hygiene of the failed run is clean:** `git ls-remote origin 'refs/heads/ci-probe/*'` empty; no `ci-probe` PRs open (trap cleanup ran despite the red).

**Disposition per loop contract:** recorded as a NAMED precondition event, not a skip-green and not an implementation finding — no arm of this step reded on story work, so nothing bounces to step 5. The fail-fast lane's remaining scripts after `test-ci-behavior.sh` did not execute in THIS invocation (by the lane's own bail design) and re-run at step 10's verification spawn; if main-side CI is still failing then, the correct owner is the platform/E1-S5 gate lineage via Stirling — flagged here so the close chain never mistakes it for story drift. (2.4's expansion doc carries the same event class from its window: pre-existing remote failures recorded as named environment state.)

## DOX closeout note

No AGENTS.md update required: every path touched is a per-story loop output inside existing trees (two colocated test files, one gate-test wrapper + its fixture dir) — same class as this story's nine prior `_bmad-output` siblings and the step-2/5 bookkeeping precedent; the root DOX rail names no child AGENTS.md and owns all project-wide rules, none of which change.
