---
workflowStatus: 'complete'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
lastSaved: '2026-08-11'
---

# Test Design: Story 1.2 — Monorepo Skeleton & Hygiene Gates

**Date:** 2026-08-11
**Author:** Stirling (TEA story-scoped, executed by Kilo per manual loop §3 step 3)
**Status:** Approved (story-scoped; E1 no-skip ATDD rule applies — party-review condition 2026-08-03)

---

## Executive Summary

**Scope:** Story-scoped test design for Story 1.2. The system under test is (a) the workspace skeleton itself (manifests, tsconfigs, Expo scaffold) and (b) the hygiene-gate scripts this story delivers — every gate is tested against committed fixture trees that plant each violation, plus the real repo. Harness: bash assertion scripts (`scripts/tests/`), fixtures (`scripts/tests/fixtures/`), gates (`scripts/gates/`) — the Story 1.1 pattern. jest-expo/RNTL land in Epic 2; Maestro stubs in 1.4.

**Risk Summary:**

- Total risks identified: 6
- High-priority (≥6): 2
- Critical categories: OPS (toolchain resolution/compiler reality), SEC (gate false-green discipline)

**Coverage Summary:**

- P0: 6 (AC2 frozen lockfile + workspace protocol, AC3 cycle gate, AC4 boundary gate, AC5 purity gate, AC1 exact pins)
- P1: 4 (AC1 shape, AC5 tsconfig/biome/turbo config invariants, AC6 script/name conventions, SX gate non-vacuity)
- P2: 2 (AC6 mobile export smoke, turbo cache sanity)
- **Total effort:** ~3–5 hours folded into ATDD/DEV

---

## Not in Scope

| Item | Reasoning | Mitigation |
|---|---|---|
| **CI wiring of gates** | Story 1.4 owns `.github/workflows` | Gates are standalone scripts 1.4 calls verbatim |
| **Emulator/simulator cold start** | Headless devcontainer; no Android/iOS runtime exists | Headless proxy: `expo export` bundle compile for android+ios (recorded deviation); Maestro runtime proof lands with 1.4 stubs / Epic-2 E2E harness |
| **jest-expo/RNTL install** | No app code until Epic 2 (spine: test stack installs land with app code) | Package tests are `node --test` with Node 24 type-stripping |
| **Devcontainer persistence of toolchain** | Story 1.3 owns | `.nvmrc`/`.node-version`/`packageManager` already carry the pins |
| **App navigation/data layer** | Explicitly out of scope (epics) | Skeleton contains placeholder route only; no `src/data` |

---

## Risk Assessment

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation |
|---|---|---|---|---|---|---|
| R-001 | OPS | pnpm strict `node_modules` + Metro/tsc/Node resolution misconfigured — workspace source packages don't resolve from `apps/mobile` or gates | 2 | 3 | 6 | `metro.config.js` watchFolders/nodeModulesPaths; public-entry `exports` only (no dist indirection); export smoke proves end-to-end resolution; consistency gate asserts the tsconfig chain |
| R-002 | TECH | TypeScript 7 (native) behavioral gaps vs TS5-era config assumptions (array `extends`, bin name, `--noEmit -p`) | 2 | 3 | 6 | Verify compiler facts empirically in DEV before baking scripts; story file carries explicit fallbacks (array→react-native.json; `tsgo` adaptation recorded uniformly) |
| R-003 | SEC | Gate false-green: gate passes vacuously on missing/empty input or a test grounds-truths the wrong output | 2 | 2 | 4 | Gates assert expected inventory exists before evaluating; Story 1.1 M2 rule — assertions match the named-offender line, not just exit code; clean-twin fixtures prove removal returns green |
| R-004 | OPS | Lockfile drift between `pnpm install` authoring and frozen verification (registry churn, transitive releases) | 1 | 3 | 3 | Same-session install → immediate pristine-copy `--frozen-lockfile` proof; single root lockfile, no per-package locks (shape gate forbids nested `pnpm-lock.yaml`) |
| R-005 | SEC | `expo export`/CLI phones home during gate runs (offline-always constitution) | 1 | 3 | 3 | `CI=1`, `EXPO_NO_TELEMETRY=1`, `EXPO_OFFLINE=1` on gate runs; export is local bundling |
| R-006 | OPS | Fixture trees rot (drift from real thresholds) so planted violations stop matching gate logic | 1 | 2 | 2 | Fixtures minimal-targeted; each test asserts gate output names the specific offending value; traceability matrix binds tests→ACs |

---

## Coverage Plan (AC → scenario → priority)

| AC | Scenario | Priority | Test (scripts/tests/) |
|---|---|---|---|
| 2 | `pnpm install --frozen-lockfile` zero drift in pristine copy | P0 | `test-frozen-lockfile.sh` |
| 2 | Internal dep via semver range rejected by name | P0 | `test-workspace-protocol.sh` (+ fixture `protocol-bad`) |
| 3 | Planted `domain → validation → domain` cycle rejected, cycle path named; clean twin green | P0 | `test-circular-deps.sh` (+ fixtures `cycle-bad`, `cycle-clean`) |
| 4 | Deep subpath import & relative-escape import rejected, offender named; public-entry import green | P0 | `test-import-boundaries.sh` (+ fixtures `boundary-bad-*`, `boundary-clean`) |
| 5 | npm-dep / cross-package / relative-escape imports in domain AND validation rejected, import named | P0 | `test-purity.sh` (+ fixtures `purity-bad-*`) |
| 1 | Exact pins enforced: TS `7.0.2`, pnpm `11.15.0` (packageManager), Node `24.x` engines + version files, drizzle `0.45.2`/`0.31.10` | P0 | `test-skeleton-shape.sh` (+ fixture `pins-bad`) |
| 1 | Shape: exactly `apps/mobile` + six packages; planted `apps/web` / `convex/` / missing package rejected; no nested lockfiles | P1 | `test-skeleton-shape.sh` (+ fixtures `shape-*`) |
| 5 | tsconfig-extends chain, single root biome.json (none nested), root turbo.json tasks+deps+cache present | P1 | `test-consistency.sh` (+ fixtures `consistency-*`) |
| 6 | Uniform script names (lint/typecheck/test/build where applicable) + `@forgetfuldrinker/` naming | P1 | `test-consistency.sh` (+ fixtures `consistency-*`) |
| 6 | Mobile scaffold: `expo export` bundles android+ios; placeholder screen source imports design-tokens via public entry | P2 | `test-mobile-scaffold.sh` |
| — | Turbo cache sanity: second `turbo run build` is a cache hit | P2 | `test-consistency.sh` (info-level; not gate-blocking if env-limited) |

**Gate contract (all `scripts/gates/*.sh`):** optional target-root arg (default repo root); exit 1 naming every violation; never pass on empty/missing input; bash + `node -e` JSON parsing only (no new devDeps).

---

## Gate / Exit Criteria

- Red phase: all 8 test scripts fail pre-implementation for the named reason (missing gates/skeleton), recorded in the ATDD checklist.
- Green phase: all 8 pass on the implemented skeleton; fixtures still fail with named offenders.
- Traceability (step 9) binds every AC to a P0/P1 scenario; gate decision recorded in `traceability-story-1-2.md`.
