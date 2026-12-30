---
runScope: story
runKey: story-forgetfuldrinker--e1-s2
storyId: '1.2'
storyKey: !!str forgetfuldrinker--e1-s2
ticketRef: 1.2 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e1-s2.md
workflowType: testarch-atdd
workflowStatus: completed
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-08-11'
generatedTestFiles:
  - scripts/tests/lib/expect.sh
  - scripts/tests/test-skeleton-shape.sh
  - scripts/tests/test-frozen-lockfile.sh
  - scripts/tests/test-workspace-protocol.sh
  - scripts/tests/test-circular-deps.sh
  - scripts/tests/test-import-boundaries.sh
  - scripts/tests/test-purity.sh
  - scripts/tests/test-consistency.sh
  - scripts/tests/test-mobile-scaffold.sh
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-1-2-monorepo-skeleton-hygiene-gates.md
  storyId: '1.2'
  storyKey: 1-2-monorepo-skeleton-hygiene-gates
  storyFile: _bmad-output/implementation-artifacts/1-2-monorepo-skeleton-hygiene-gates.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-1-2-monorepo-skeleton-hygiene-gates.md
resolvedSources: []
---

# ATDD Checklist — Story 1.2 (E1 no-skip ATDD rule, loop §3 step 4)

**Date:** 2026-08-11 · **TDD Phase:** 🔴 RED (verified — all 8 scaffolds fail pre-implementation)

**Execution mode:** sequential (system under test is the workspace skeleton + hygiene gate scripts — bash per the story-scoped test design; fixtures committed under `scripts/tests/fixtures/`, tampered variants built in `mktemp` scratch copies).

## Red-phase verification (run 2026-08-11, pre-implementation, worktree agent/E1-S2)

| Test | AC | Red-state result |
|---|---|---|
| `test-skeleton-shape.sh` | AC1 | 🔴 FAIL — gate script absent (`scripts/gates/check-skeleton-shape.sh`) |
| `test-frozen-lockfile.sh` | AC2 | 🔴 FAIL — clean install succeeds trivially but delivers no TypeScript compiler (workspace devDeps not wired) |
| `test-workspace-protocol.sh` | AC2 | 🔴 FAIL — gate script absent |
| `test-circular-deps.sh` | AC3 | 🔴 FAIL — gate script absent |
| `test-import-boundaries.sh` | AC4 | 🔴 FAIL — gate script absent |
| `test-purity.sh` | AC5 | 🔴 FAIL — gate script absent |
| `test-consistency.sh` | AC5, AC6 | 🔴 FAIL — gate script absent |
| `test-mobile-scaffold.sh` | AC1, AC6 | 🔴 FAIL — `apps/mobile` scaffold files absent (package.json, app.json, metro/babel config, routes) |

## Contract the scaffolds pin down (DEV must satisfy exactly)

1. **Gate contract:** every `scripts/gates/*.sh` takes an optional target-root dir (default: repo root), exits non-zero on violation printing `VIOLATION:` lines that name every offender (file path + offending specifier/cycle/dep/value), exits 0 on pass, and never passes vacuously on missing input (bash + `node` JSON parsing only, no new devDependencies).
2. **Shape + pins:** exact package set (`apps/mobile` + domain/validation/design-tokens/ui-native/config-typescript/test-utils), no `apps/web`, no `convex/`, no nested lockfiles; exact pins: TypeScript `7.0.2`, `packageManager: pnpm@11.15.0`, `engines.node: 24.x` + `.nvmrc`/`.node-version` on the 24 line, `drizzle-orm@0.45.2` + `drizzle-kit@0.31.10`.
3. **Frozen lockfile:** `pnpm install --frozen-lockfile` passes in a clean copy with the lockfile byte-identical afterwards and the workspace toolchain (TypeScript bin) delivered.
4. **Workspace protocol:** internal deps `workspace:*` only; graph acyclic (cycle named as full path).
5. **Import boundaries:** public-entry imports only (`@forgetfuldrinker/<pkg>`); deep subpath and relative-escape imports named by file + specifier.
6. **Purity:** `packages/domain` + `packages/validation` import nothing outside their own package (npm, cross-package, relative escape all violations).
7. **Consistency:** uniform script names (lint/typecheck/test/build where applicable), `@forgetfuldrinker/<name>` package naming, every tsconfig extends a `config-typescript` base, single root `biome.json` (none nested), root `turbo.json` with explicit task deps + outputs.
8. **Mobile scaffold:** Expo SDK 57 + Expo Router placeholder that bundle-compiles (`expo export`, android + ios, offline flags) — headless cold-start proxy; placeholder renders with a design-token via the public entry.
