---
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-08-26'
workflowType: 'testarch-atdd'
storyId: '2.5'
storyKey: '2-5-bundled-data-artifacts'
storyFile: '_bmad-output/implementation-artifacts/2-5-bundled-data-artifacts.md'
atddChecklistPath: '_bmad-output/test-artifacts/atdd-checklist-2-5-bundled-data-artifacts.md'
generatedTestFiles:
  - 'packages/validation/src/taxonomy.test.ts'
  - 'packages/validation/src/retirement-helpers.test.ts'
  - 'packages/validation/src/public-surface.test.ts'
  - 'apps/mobile/src/assets/data/taxonomy-artifacts.test.ts'
  - 'apps/mobile/src/data/taxonomy-loader.test.ts'
  - 'apps/mobile/src/navigation/boot-taxonomy-extension.test.ts'
  - 'apps/mobile/src/navigation/live-shape-pin.ts'
  - 'apps/mobile/app/_layout.taxonomy-journey.render.test.tsx'
  - 'scripts/tests/test-check-taxonomy-version.sh' (+ fixtures/check-taxonomy-version/{drift,legit-bump,vacuous,selftest})
  - 'apps/mobile/src/navigation/wiring-taxonomy-gate.test.ts'
  - 'apps/mobile/src/navigation/wiring-zod-promotion.test.ts'
  - 'apps/mobile/src/navigation/wiring-strings-parity.test.ts'
  - 'apps/mobile/src/navigation/wiring-docs-taxonomy.test.ts'
inputDocuments:
  - '_bmad-output/test-artifacts/test-design/test-design-story-2-5.md (f2bcf37 — sole scope input)'
  - '_bmad-output/implementation-artifacts/2-5-bundled-data-artifacts.md (AC wording + D-25 decisions)'
  - '_bmad-output/planning-artifacts/implementation-loop-manual.md §3 step-4 rule cell, §3A clauses 2–4, no-false-green #1–#3, probe hygiene'
---

# ATDD Checklist — Epic 2, Story 2.5: Bundled Data Artifacts (loop step 4)

**Date:** 2026-08-26 · **Author:** bmad-tea (Murat) via `bmad-testarch-atdd` (headless loop dispatch)
**Worktree/branch:** `.worktrees/agent-E2-S5` @ base `b6f76c6` (`agent/E2-S5`) · **Primary levels:** L1 node --test + L2 jest-expo/RNTL (one new suite); NO NEW L3 ARM (design §A ruling)
**Interleave contract (binding):** S/T/R reds exist and FAIL before any implementation; DEV starts only on this recorded evidence.

## Environment precondition (recorded, not implementation)

- `pnpm install --frozen-lockfile` in the fresh worktree: **RC=0**, 871 packages (+2 downloaded / 869 store-reused), "Lockfile is up to date", done in 5.7s (pnpm v11.15.0, Node v24.18.0).
- Zod resolution state: `zod@3.25.76` resolves as the SINGLE transitive version (lockfile importers + snapshots; exactly one entry under `node_modules/.pnpm/zod@*`) — the D-25-1 promotion target is confirmed present in this worktree (X1 pins it).
- Baseline lanes BEFORE scaffolding (regression-guard proof): mobile unit lane **161/161 pass** (forced, 0-cached); render lane **16 suites / 99 tests all pass** (incl. standing `src/navigation/boot.test.ts` + `app/*.render.test.tsx`).

## Red-phase scaffolds created — per-family evidence at baseline

All reds are NAMED (no-false-green #1: fail loudly naming the precondition; never skip/vacuous). Counters vacuity-visible on every arm. Per-family lanes run in interleave order after each family was authored.

### S — schema-validation (`packages/validation/src/taxonomy.test.ts`) — **8/8 RED (named)**
Lane: `turbo run test --force --filter=@forgetfuldrinker/validation` → tests 13, pass 1 (the pre-existing purity smoke stays green), fail 12 (S×8 + R×3 + V1). Each S arm fails with e.g. `S1 NAMED RED: export 'FLAVOR_STARTER_10' absent from the validation public entry — taxonomy modules land step 5 (zod undeclared until D-25-1)`. Named red is a dependency-resolution/absence failure, never a config crash (the placeholder entry itself still loads — smoke arm green proves it).
Arms: S1 starter-exact · S2 family-closed (+4 mutation rejections) · S3 type-keys-exact (missing key + invented 11th key rejected) · S4 scotch regions (+invented/missing region rejected) · S5 style-trio verbatim ("Kentucky" state-name rejected) · S6 rum set incl. Agricole chip (+3 mutations rejected) · S7 preselect map exact (+wrong-country rejected) · S8 version matrix (3 artifacts × {missing, "1", 1.5, null, <1} reject + legal pass; counter printed).

### T — taxonomy-structure (`apps/mobile/src/assets/data/taxonomy-artifacts.test.ts`) — **9/9 RED (named)**
Lane: mobile unit lane → 8 new arms all red with `T<n> NAMED RED: <file>.json ABSENT — the bundled data artifacts compile at step 5` + (schema halves) `@forgetfuldrinker/validation undeclared in apps/mobile … ERR_MODULE_NOT_FOUND`. Arms: T1 census (3 files, version===1 int, meta.sources non-empty; counters files=3/fields=12) · T2 starter set exact + schema green-parse · T3 closedness-FIRST then per-family ≥2 floor with PER-FAMILY counters (R-003 ordering pinned) · T4 keying/shapes incl. free-text markers+empty options · T5 preselect-by-name ⊇ {country, ≥1 alt, Other} · T6 distilleries non-empty + tagging · R4 v1 zero-retired NON-VACUOUS (total-tag counter > 0 asserted first) · N2 JSON no-network-literals (per-file byte counters; closes check-network-ban's verified JSON scope gap).

### R — retirement-contract — **named reds across three homes**
- Helpers (`packages/validation/src/retirement-helpers.test.ts`): R1 verbatim-label-for-retired · R2 active-excludes-retired (excluded id named) · R3 unknown-id ⇒ null no-throw — all RED `export '<name>' absent … land step 5`.
- Meta-recording + boot seams (`apps/mobile/src/navigation/boot-taxonomy-extension.test.ts`): M1 first-boot exactly-one-write ordered init<validate<record<replace · M2 second-boot ZERO writes (fresh-factory "second boot"; seam-consumption precondition asserted FIRST — a vacuous zero without the extension is refused) · M3 bump ⇒ one rewrite with new map · B1 chain order + exactly-one replace · B2 retry keyed per FAILED STAGE (store-init count must stay 1; surfaced code exact-matches LIVE_SHAPE) — all RED `BootDeps lacks the taxonomy-validation seam — createBoot never consumed it … refusing a vacuous green`. M4 registry classification RED (`DEVICE-LOCAL line must name 'taxonomy_versions'`) with its GREEN-guard halves (record-owned split intact, META_SEED_ROWS byte-preserved).
- Version-gate G/W: see below.

### L + boundary — loader (`apps/mobile/src/data/taxonomy-loader.test.ts`) — **7/7 RED (named)**
All arms red `src/data/taxonomy-loader.ts ABSENT … lands step 5`. Arms: L1 legal trio ⇒ ok:true + exact version map ("artifacts validated = 3") · L2 bad-shape ⇒ typed fail naming `distilleries`, never throws (call wrapped; any throw = arm failure) · L3 missing-version ⇒ names `flavorLexicon` · L4 off-enum ⇒ names `originOptions` · B4 LIVE-code pin: real loader on a planted defect ⇒ `fail.code === SHAPES[LIVE_SHAPE].code` EXACT + artifact named (THE shape pin; flip re-runs this arm) · N1 three-guarded import-surface scan of loader + transitive relative closure (haystack non-empty guard, unique network needles, zero matches allowed; extension-less spellings resolve too — no hiding path) · N3 validation imports == EXACTLY package root (count ≥ 1 AND zero subpath deep-imports).

### B3 — dual-shape journey render (`apps/mobile/app/_layout.taxonomy-journey.render.test.tsx`) — **file-level RED (named)**
Render lane: `Test Suites: 1 failed, 16 passed; Tests: 99 passed, 99 total`. The failing suite is this one: `Cannot find module '../src/data/taxonomy-loader.ts'` — the jest.mock target for the controlled loader double does not exist yet (the 2.4 precedent's named-red form; mount unchanged at baseline ⇒ no per-arm green can exist). Header carries the verbatim label `UNIT-LEVEL (mocked expo-router + injected boot seams) — never cited as native or live-loader proof`. BOTH shape iterations are authored and always active post-step-5 (QuietError mounted per shape with exactly-one action / no code leak / no route content; retry re-validates the taxonomy stage WITHOUT store re-init, then replace recorded). If DEV-final loader name/path diverges from `src/data/taxonomy-loader.ts` + `loadTaxonomy`, re-anchor the two jest.mock lines + import in this file with a recorded deviation (2.4 assumption-3 pattern).

### G/W — D-25-6 gate (wrapper + fixtures authored; harness is DEV's)
`scripts/tests/test-check-taxonomy-version.sh` + self-contained fixture trees `fixtures/check-taxonomy-version/{drift,legit-bump,vacuous,selftest}` (repo-layout-mirroring so ONE gate contract serves repo-root and fixtures; real computed sha256 baselines). Direct execution at baseline: **RC=1 with all four arms failing loudly**: `FAIL [G<n>…]: NAMED RED — scripts/gates/check-taxonomy-version.{sh,mjs} ABSENT (the D-25-6 gate harness lands step 5 …)`. Deliberately NOT routed through expect.sh's gate-missing skip path (per-arm named lines instead of a generic one). Post-step-5 the same wrapper runs: G1 drift must bite naming artifact+version on a VIOLATION line · G2 legit bump passes with per-artifact counter evidence · G3 empty baseline fails loudly naming the vacuity, never green · G4 `--selftest` anti-rot (drift detected + legal passes). W1 (`wiring-taxonomy-gate.test.ts`, L1 node): ci.yml haystack+unique needle RED at baseline (`does NOT name 'check-taxonomy-version' in the Quality job — lands step 5`) + structural auto-pick proof (both loops glob `scripts/tests/test-*.sh`; wrapper present + executable; corpus counter) + execution half holding the wrapper to the fail-loudly contract per regime.
**Lane consequence at baseline (recorded):** `test-integration.sh`/`check-all.sh` now halt/fail at this wrapper's named reds BY DESIGN until DEV lands the harness (interleave contract); they are green again when D-25-6 ships in step 5's same wave.

### X/V — guards (`wiring-zod-promotion` / `wiring-strings-parity` / `wiring-docs-taxonomy`)
X1 RED at baseline (`zod UNDECLARED in packages/validation (D-25-1 lands step 5)`) with its green halves queued behind (exact `3.25.76`, single-version lockfile parity, frozen-install rc=0). X2 RED under LIVE_SHAPE='A' (additive key pair absent; the 9 frozen cells verified byte-identical per-cell in BOTH shapes — that half is a green guard post-step-5). V1 RED (`exports seen (1): [PACKAGE_NAME]` vs pinned 13-surface, missing names listed) + creep guard against preempted entry/backup exports. X5 docs needles RED (rows absent; haystack-present guards held). Terminal-only arms N4/X3/X4 = existing gates green-guard at baseline — evidence at close, no scaffold owed (design Coverage Plan classification carried verbatim in the story file note).

## Interleave proof (the non-negotiable ordering)

Recorded sequence on `agent/E2-S5`: ① install RC=0 → ② S authored → validation lane run: **8/8 S arms FAIL named** (before any artifact exists) → ③ T+R4+N2 authored → mobile lane: **9/9 FAIL named**, standing 161 green → ④ R helpers + M/B seams + G/W wrapper authored → validation lane: **12/12 fail named**; nav suite **7/7 named shape reds**; G wrapper direct run **RC=1, four per-arm harness-absent lines** → ⑤ L/B4/N authored → mobile lane **fail 27 / pass 161** (every new arm red, zero standing regressions) → ⑥ B3 render suite + X/V wiring → render lane **B3 file-level named red; 16/16 standing suites green**. DEV's first commit lands on proven red.

## Final state snapshot (all lanes, forced / direct)

| Lane | Result at baseline |
|---|---|
| unit validation (`--force`) | tests 13 · pass 1 (pre-existing smoke) · fail 12 — all named |
| unit mobile (`--force`, per-package or `--continue`) | **tests 188 · pass 161 (ALL standing green) · fail 27 — all named** |
| render (`test:render --force`) | Suites 1 failed (B3, named module-absent) / 16 passed · Tests 99/99 pass |
| G wrapper (direct bash) | RC=1 · four per-arm NAMED RED lines (harness absent — no-false-green #1 form) |
| typecheck (`turbo run typecheck --force`, all packages) | **6/6 green** (scaffolds are type-clean at baseline; see deviations D-4/D-5 for the tricks that make this true) |
| biome (all 12 authored TS files) | clean — only 4 `noNonNullAssertion` WARNINGS on the house `[0]!` idiom (rc-tolerated per the 2.4 step-8 precedent); wrapper passes `bash -n` |

## Deviations / re-anchor register (recorded, never silent)

1. **DEV-final names are proposals** (§C/§D/§G): schema/helper exports, loader module+function (`src/data/taxonomy-loader.ts` · `loadTaxonomy`), meta key (`taxonomy_versions`). If DEV finalizes differently: same-pass re-anchor at the single marked points (per-file `LOADER_FN`/`VALIDATION_SPEC` constants; M4 needle; B3's two jest.mock lines + import) with the deviation recorded here and in the story rulings ledger.
2. **Wire-shape accessors** in the artifacts suite are centralized per file (tags/types/options shapes within §B semantics); a divergent DEV compile shape surfaces as a VACUOUS-NAMED red (counters 0), never a silent pass — re-anchor then, recorded.
3. **S8 matrix size**: design's "cases checked = 9" sketch expanded to the explicit per-artifact reject classes {missing · "1" · 1.5 · null · <1} + legal pass (18 cases printed) — same contract (integer ≥1 required), finer counter; semantics unchanged.
4. **TS7/Node-24 environment constraints discovered while authoring (binding on future L1 files in `apps/mobile`)**: (a) Node 24's type-stripping in this "type"-less package rejects some arrow-function-type property members inside interfaces — **method shorthand is the stable form** (house precedent `boot.test.ts` Deps; recorded in the nav suite header); (b) tsc statically resolves even DYNAMIC import specifiers — references to not-yet-existing modules use STRING-TYPED specifier consts so typecheck stays green while Node names the red at runtime (see `LOADER_SPEC`/`VALIDATION_SPEC`); (c) TS7 rejects `readonly Array<{…}>` in interfaces (named interface instead).
5. **Turbo fail-fast artifact under all-red baselines**: with validation red first, plain `turbo run test --force` may show mid-flight sibling workers killed → a handful of files report "Promise resolution is still pending" + `cancelled > 0` (observed in STANDING files too — e.g. smoke/voice/content). This is runner scheduling noise, NOT a regression: with `--continue` (or per-package runs) mobile deterministically reports 188/161/27 · cancelled 0. Step-5/step-10 sessions: while reds exist, treat per-package or `--continue` unit-lane output as authoritative; once DEV greens everything the artifact disappears (fail-fast has nothing to kill).
6. **B3 harness off-by-one re-anchor (DEV, step 5 wave 6)**: B3's deferred init-promise plumbing indexed by `mockInit.mock.calls.length` read INSIDE the mocked implementation — jest records the call in `.calls` BEFORE running the impl, so on the first invocation `.length` is already 1 and `defers[0]` was never set; every journey arm reded with `TypeError: Cannot read properties of undefined (reading 'resolve')` even against a correct mount. Evidence: probe render (temporary suite, since removed) with a never-resolving initStore double — the mount invoked the seam exactly once while `defers[0]` stayed unset under the original indexing; the standing 2.4 layout suite's equivalent harness uses a local counter (`calls - 1`) for precisely this reason. Fix: index by `.length - 1`; every arm assertion byte-identical (only the deferred-promise plumbing changed). B3 then passes 6/6 with BOTH shape iterations under LIVE_SHAPE='A'; standing `_layout.render.test.tsx` stayed green throughout.
7. **X3 lockfile-ratchet re-baseline (DEV, step 5 terminal battery; 2.4's ratchet met this story's mandated deps)**: `wiring-lockfile.test.ts` pins the frozen lockfile byte-hash from the 2.4 design baseline (ab483cc5…); Story 2.5 legitimately changes deps (D-25-1 zod@3.25.76 promotion into packages/validation + `@forgetfuldrinker/validation` declared in apps/mobile) ⇒ the ratchet reded at handoff. Re-baselined per the arm's OWN oracle rule with proof: (a) lockfile at story-start commit 98cc35f is byte-identical to the prior pin; (b) full baseline→HEAD diff contains ONLY the two intended hunks — mobile importer +validation workspace link, validation importer +zod@3.25.76 — no other version/package movement (R-011 watchpoint cleared). New pin 0bfd3248…; assertion text untouched; recorded here + story rulings ledger for step-6b review and Stirling's close.
8. **X2 else-branch re-anchor (TEA, step-4 RE-ENTRY — F-6b-1 remediation, bounce #1/6)**: X2's LIVE_SHAPE='B' branch parameterized BOTH branches on `pins = SHAPES[LIVE_SHAPE]` — under B those keys ARE the 2.3 frozen seeded cells (`errorStoreRead`/`errorStoreReadAction`) that this same test's shape-invariant loop pins PRESENT byte-identical ⇒ unsatisfiable in any implementation state (a correctly-reverted fallback-B codebase would red it at step-10 close with a misdirected diagnostic); AND it checked SHAPES.B's keys where the flip contract requires asserting ABSENCE of SHAPES.A's additive pair, leaving an incomplete string-key revert unpinned. Surfaced by the 6b review's executed flip dry-run (`test-reviews/test-review-story-2-5.md` §Findings F-6b-1); fixed per its guidance — else branch now iterates `SHAPES.A.{messageKey,actionKey}` asserting absence with a diagnostic naming the residual key + location (sibling P-probe pattern: reference SHAPES.A explicitly); frozen-cell loop and A branch byte-unchanged. Re-proof by controlled throwaway flip dry-run, both staged states restored byte-exact (blobs `5ea959e0…`/`86413bb6…` == HEAD): incomplete revert (pin B only) ⇒ mobile lane fails exactly {B5-main domain mismatch · X2 naming the residual `errorTaxonomyLoad` in `src/strings/en.ts`} — correct keys named for the first time; correct strings-side revert (pin B + pair removed from en.ts) ⇒ **X2 green under B for the first time** (frozen 9/9 + additive-absent counters, same run), lane fails only {B5-main} (domain side intentionally unreverted per zero-app-code-edit rule); render reds in that partial-staging state = exactly B3's two shape-A journey arms — documented §F flip re-anchor targets under the bounded re-run set (B2/B3/B4/B5/X2 + B6), not a regression from this fix. Post-restore chain-forward battery all-green at final HEAD (story loop-record row 4-reentry); `LIVE_SHAPE='A'` standing untouched.


## DOX closeout

No AGENTS.md updates required: every authored path is a per-story loop output inside existing trees (`packages/validation/src/`, `apps/mobile/src/**`, `scripts/tests/` + its fixtures) — same class as the nine prior story designs and the ~15 existing fixture dirs; no durable contract, ownership, or workflow changes (root rail's Child DOX Index correctly stays unindexed for these).

## Handoff to step 5 (`bmad-dev` / `dev-story`)

Red evidence = this checklist + the failing lanes above. DEV wave order per design Execution Order §2: D-25-1 zod declaration @3.25.76 (X1) → validation taxonomy modules + helpers in ONE re-export through the public entry (S green; V1 surface exact; R1–R3 green) → compile the three artifacts from open sources at v1 + `taxonomy-baseline.json` beside them + author `scripts/gates/check-taxonomy-version.{sh,mjs}` to the wrapper's pinned contract in the SAME wave (T/R4/G/W green) → loader `src/data/taxonomy-loader.ts` public-entry-only, never-throws (L/N3/N4 green; B4 pin under LIVE_SHAPE='A') → boot extension: `validateTaxonomy` seam + pipeline order + per-stage retry; update pre-existing call sites to supply the new seams (§E); additive string key pair iff shape A (X2) (M/B1/B2/B5 green; standing 2.4 suites must stay GREEN — regression guard) → `_layout.tsx` wires the real loader at D-25-2's failure surface (B3 both shapes; B4 live pin) → ci.yml Quality job names `check-taxonomy-version` explicitly + docs rows (W1/X5) → terminal battery. Re-anchor clause: any final name diverging from a proposal ⇒ same-pass re-anchor of the marked scaffold points with recorded deviation — the reds above are the contract, not an obstacle.
