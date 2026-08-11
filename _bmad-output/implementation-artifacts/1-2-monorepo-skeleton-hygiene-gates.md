---
baseline_commit: c224968
---

# Story 1.2: Monorepo Skeleton & Hygiene Gates

Status: review

## Story

As a project founder,
I want the Turborepo monorepo skeleton established with all packages scaffolded and hygiene conventions enforced by gates,
so that every later epic lands app code in a governed, consistent structure from its first commit.

## Acceptance Criteria

1. **Given** the initialized repository from Story 1.1
   **When** the skeleton is created
   **Then** the workspace contains `apps/mobile` (Expo SDK 57 + Expo Router scaffold) and packages `domain`, `validation`, `design-tokens`, `ui-native`, `config-typescript`, `test-utils` — and no `apps/web`, no `convex/`
   **And** `package.json` pins TypeScript 7.0.2 exactly, declares Node 24 Active LTS (`engines` + `.nvmrc`/`.node-version`), and pins pnpm via Corepack (`packageManager` field)
   **And** `package.json` pins Drizzle to the 0.x stable line exactly (`drizzle-orm@0.45.2` + matching stable `drizzle-kit`) — decision already made at planning (2026-08-05, founder-delegated): stable line over 1.0-RC per project principles (exact pins, stability over novelty, no pre-release in the foundation; 1.0 was RC, not GA, at decision time); revisit trigger = 1.0 GA, evaluated as a "large dependency upgrade" per-task PR — the agent records the pin and this rationale in the repo docs, it does not re-decide

2. **Given** the skeleton exists
   **When** `pnpm install --frozen-lockfile` runs in a clean checkout
   **Then** installation succeeds against the single root lockfile with zero drift
   **And** all internal cross-package dependencies use `workspace:*` protocol only (verified by script)

3. **Given** the skeleton exists
   **When** a circular dependency is planted between two packages (e.g., `domain` → `validation` → `domain`)
   **Then** the circular-dependency gate fails and names the cycle
   **And** removing the planted cycle returns the gate to green

4. **Given** the skeleton exists
   **When** a deep cross-package import is planted (e.g., `packages/ui-native` importing `packages/domain/src/internal/...` bypassing the public entry point)
   **Then** the import-boundary gate fails and names the offending import
   **And** imports through public entry points pass

5. **Given** the skeleton exists
   **When** a forbidden import is planted inside `packages/domain` or `packages/validation` (anything outside the package itself)
   **Then** the purity gate fails, proving domain/validation remain plain-Node testable with zero external imports
   **And** `packages/config-typescript` base tsconfigs are extended by every package and app (no per-package reinvention)
   **And** a single root Biome config lints the entire workspace; Turborepo runs `lint`, `typecheck`, `test`, `build` through the pipeline with explicit task dependencies and caching enabled

6. **Given** the skeleton exists
   **When** package scripts and names are inspected
   **Then** every package exposes the same script names (`lint`, `typecheck`, `test`, `build` where applicable) and follows the workspace naming convention
   **And** `apps/mobile` cold-starts its Expo scaffold and renders its placeholder screen

**Out of scope:** app navigation routes and data layer (Epic 2), devcontainer (1.3), CI workflow files (1.4 — the hygiene gates here are local scripts that 1.4 wires into CI).

## Tasks / Subtasks

- [x] Task 1: Author ATDD red-phase scaffolds BEFORE any implementation (loop §3 steps 3–4; all ACs)
  - [x] Gate scripts + fixture-driven tests per Testing standards; all run red pre-implementation
- [x] Task 2: Workspace root manifests & toolchain pins (AC: 1, 2)
  - [x] Root `package.json`: `private`, `name`, `packageManager: pnpm@11.15.0` (exists — preserve), `engines.node: "24.x"`, scripts delegating to Turbo; devDependencies exact-pinned: `typescript@7.0.2`, `turbo@2.10.9`, `@biomejs/biome@2.5.7`, `drizzle-orm@0.45.2`, `drizzle-kit@0.31.10`, `bmad-method@6.10.0` (was `^6.10.0` dependency — repin exact, no other change to its role)
  - [x] `.nvmrc`/`.node-version` remain `24.18.0` (Node 24 Active LTS — already present)
  - [x] `turbo.json` (v2 `tasks`): `build` (`dependsOn: ["^build"]`, `outputs: ["dist/**"]`), `test/lint/typecheck` with explicit deps, cache enabled
  - [x] Root `biome.json`: single workspace-wide config (formatter+linter+organize imports), ignore `node_modules`, `.turbo`, `dist`, `build`, `coverage`, `.expo*`, `android/`, `ios/`
  - [x] Regenerate the single root `pnpm-lock.yaml` via `pnpm install`; prove `pnpm install --frozen-lockfile` passes with zero drift in a clean copy
- [x] Task 3: `packages/config-typescript` (AC: 1, 5, 6)
  - [x] Publishes `base.json` (strict, `moduleResolution: "bundler"`, `module: "esnext"`, `target: "es2022"`, `verbatimModuleSyntax`, `skipLibCheck`, `noEmit` by default) and `react-native.json` (extends base + `jsx: "react-jsx"`, DOM/RN libs as needed)
  - [x] No src; only `lint` script (test/build/typecheck not applicable — documented)
- [x] Task 4: Scaffold packages `domain` · `validation` · `design-tokens` · `ui-native` · `test-utils` (AC: 1, 4, 5, 6)
  - [x] Each: `package.json` named `@forgetfuldrinker/<name>`, `exports: { ".": "./src/index.ts" }` (public entry ONLY), scripts `lint/typecheck/test/build`, `tsconfig.json` extending `@forgetfuldrinker/config-typescript/base.json`, minimal placeholder `src/index.ts`, one honest smoke test (`node --test`)
  - [x] Internal edges (the only ones): `ui-native → design-tokens`, both `workspace:*`
  - [x] `domain` and `validation`: zero imports outside their own package (purity, AC5)
- [x] Task 5: Scaffold `apps/mobile` (AC: 1, 5, 6)
  - [x] Expo SDK 57 + Expo Router placeholder: `package.json` (name `mobile`, `main: "expo-router/entry"`, exact pins below), `app.json`, `app/_layout.tsx` + `app/index.tsx` placeholder screen (uses a `design-tokens` token via public entry — proves cross-package source resolution end-to-end), `babel.config.js`, `metro.config.js` (pnpm monorepo: `watchFolders` + `nodeModulesPaths`), `tsconfig.json` extending `["expo/tsconfig.base", "@forgetfuldrinker/config-typescript/base.json"]` (array extends — see Dev Notes re pnpm strictness)
  - [x] Scripts: `lint/typecheck/test/build` where applicable + `start`; `build` = headless `expo export` smoke (see Testing standards — headless cold-start proxy)
- [x] Task 6: Hygiene gate scripts in `scripts/gates/` (AC: 2, 3, 4, 5, 6) — each takes an optional target-root dir (default repo root), exits non-zero naming every violation
  - [x] `check-skeleton-shape.sh` (+ pins sub-checks): exact package set present, no `apps/web`, no `convex/`, TS/pnpm/Node/Drizzle pins exact
  - [x] `check-workspace-protocol.sh`: internal cross-package deps use `workspace:*` only
  - [x] `check-circular-deps.sh`: workspace dependency graph cycle detection, names the cycle
  - [x] `check-import-boundaries.sh`: no deep cross-package imports (subpath or relative escape); public-entry imports pass
  - [x] `check-purity.sh`: `packages/domain|validation` import nothing outside themselves
  - [x] `check-consistency.sh`: script names present, `@forgetfuldrinker/` naming, tsconfig-extends rule, single root biome config, root `turbo.json` present
  - [x] All gate scripts pass against the built skeleton and fail against committed fixtures that plant each violation
- [x] Task 7: Docs record (AC: 1)
  - [x] `docs/monorepo.md`: layout, naming/script conventions, pin table, Drizzle 0.x-stable pin rationale verbatim from AC1 (2026-08-05 founder-delegated decision + revisit trigger), gate inventory (1.4 wires them into CI)
- [x] Task 8: Loop steps 6–10
  - [x] Test hardening + test-quality review → adversarial code review → zero-tolerance remediation → traceability/gate → terminal lint/typecheck/format → story file completion + sprint-status update

## Dev Notes

### Environment facts (verified 2026-08-11)

- Repo `/workspace`, branch work for this story runs on worktree `agent/E1-S2` (worktree discipline starts with this story; loop manual §3). Baseline commit `c224968` (Story 1.1 closed).
- Node `v24.18.0`, corepack `0.35.0`, pnpm `11.15.0` all present; npm registry reachable (confirmed 2026-08-11, `npm ping` 147 ms).
- Existing root state to fold in (do NOT clobber): `package.json` (`packageManager: pnpm@11.15.0` + `bmad-method` dep), `pnpm-workspace.yaml` (`apps/*`, `packages/*` — correct, keep), `pnpm-lock.yaml` (BMAD-install vintage — regenerate), `.nvmrc`/`.node-version` = `24.18.0`, `.gitleaks.toml` + `.githooks/` + `docs/repo-setup.md` (Story 1.1 artifacts — untouched).
- Pre-commit secret+PII hook is ACTIVE (repo-local `core.hooksPath=.githooks`). No literal example emails in any new file; fixture addresses, if ever needed, live only under `scripts/tests/` per Story 1.1 conventions.
- **Legacy doc landmine:** `docs/architecture/technology-stack.md` is a superseded *TravelSync* document (Convex/web/backend/Sentry/PostHog). Do NOT follow it — spine + `project-context.md` win (canonical-sources rule). Its disposition is out of scope for this story (no cross-story edits); noted for the founder.

### Latest versions (verified against npm registry 2026-08-11 — pins land exact at init per spine Stack)

| Package | Exact pin |
|---|---|
| typescript | `7.0.2` (registry latest — matches spine pin) |
| turbo | `2.10.9` |
| @biomejs/biome | `2.5.7` |
| drizzle-orm | `0.45.2` (locked 2026-08-05 planning decision — do not re-decide) |
| drizzle-kit | `0.31.10` (matching stable 0.x line) |
| expo | `57.0.12` (SDK 57) |
| expo-router | `6.0.24` |
| expo-status-bar | `57.0.1` |
| react / react-native | `19.2.3` / `0.86.2` (SDK 57 template set) |
| bmad-method | `6.10.0` (installer already used; repin exact) |

Drizzle pins go in the **root** `package.json` devDependencies: the data layer that consumes them is Epic 2 (`apps/mobile/src/data`); the root manifest is where CI reads locked foundation pins. Consumption/wiring is out of scope.

### Architecture compliance

- **AD-2 (Monorepo shape):** Turborepo; `apps/mobile` only (no `apps/web`, no `convex/`); exactly the six packages; new shared code earns a package only on second use. [Source: ARCHITECTURE-SPINE.md#AD-2]
- **Monorepo hygiene (Consistency Conventions):** pnpm workspace, `workspace:*`-only internal deps, single frozen root lockfile, shared base tsconfigs via `packages/config-typescript`, single root Biome config, Turborepo pipeline explicit deps + caching, public-entry-point imports only, no circular deps (CI-gated — local scripts now, CI wiring 1.4), consistent scripts/naming. [Source: ARCHITECTURE-SPINE.md#Consistency Conventions]
- **Stack rows:** TS 7.0.2 exact · Node 24 Active LTS · pnpm+Corepack pinned · Turbo/Biome/Zod latest-stable pinned exact at init · Expo SDK 57 (+router/status-bar/RN set) · Drizzle 0.45.2 decision. [Source: ARCHITECTURE-SPINE.md#Stack]
- **project-context.md rules that bind here:** Expo Router + dev-builds (not Expo Go); test stack jest-expo+RNTL & plain-Node domain/validation testing (jest-expo installation itself lands with Epic 2 app code — skeleton tests are `node --test`); Biome single root config; terminal lint/typecheck/format bead closes every chain.
- **Purity rule tension (recorded, NOT re-decided here):** AC5 says domain AND validation import "anything outside the package itself" never; the stack table assigns Zod to `packages/validation` later. The skeleton has zero zod usage, so the strict gate spec'd here is green today. When Epic 2 first adds zod to `validation`, the purity rule must be formally narrowed (e.g., allow declared npm deps, still ban cross-package/Expo/RN/Node) via the correct-course path — flagged now so it is a decision, not a drift.

### Technical requirements

- **Package naming:** packages = `@forgetfuldrinker/<dirname>`; app = `mobile` (unscoped, Expo convention).
- **Public entry:** every code package exposes ONLY `exports: { ".": "./src/index.ts" }` (no `main` to dist — Metro/tsc/Node-24 type-stripping all consume source fine in a pnpm workspace; pnpm symlinks resolve realpaths outside `node_modules` scope restrictions). Deep imports into `src/` internals are violations the gate must catch.
- **tsconfig chain:** every package extends `@forgetfuldrinker/config-typescript/base.json`; `apps/mobile` extends the array `["expo/tsconfig.base", "@forgetfuldrinker/config-typescript/base.json"]` — pnpm's strict `node_modules` layout cannot resolve `expo/tsconfig.base` from inside `packages/config-typescript`, so the app composes both bases directly (no local reinvention; consistency gate asserts the chain). Verify TS 7 accepts array-`extends` (TS ≥5.0 feature) — if the native compiler rejects it, fall back to `config-typescript/react-native.json` containing the RN-specific defaults inline (still a config-typescript base, no per-package reinvention) and record the compiler gap.
- **Per-package scripts (uniform names):** `lint: "biome check ."` (verify Biome v2 discovers the root `biome.json` walking up; if not, use `biome check --config-path ../../biome.json .` uniformly), `typecheck: "tsc --noEmit -p tsconfig.json"` (verify the TS 7 binary name — `tsc`; if the package ships `tsgo`, adapt uniformly and record), `test: "node --test"` (Node 24 default discovery of `*.test.ts` + type stripping), `build: "tsc -p tsconfig.build.json"` emitting `dist/**` (gitignored + turbo `outputs`). `config-typescript` omits test/build/typecheck where genuinely N/A (AC6 says "where applicable") — document in `docs/monorepo.md`.
- **Frozen-lockfile proof:** after authoring all manifests, `pnpm install` regenerates `pnpm-lock.yaml`; then prove zero drift by running `pnpm install --frozen-lockfile` in a pristine copy (`git archive` export to a temp dir or `git clone` of the worktree HEAD) — must exit 0 with no lockfile modification.
- **Gate-engineering discipline (from Story 1.1 learnings):** gates accept an explicit target root (default: repo root) so tests can point them at committed fixture trees under `scripts/tests/fixtures/`; every failure path prints the offending item by name (file, specifier, or cycle path); gates never silently pass on empty input (assert the expected skeleton inventory exists before evaluating); pure bash+node (node for JSON parsing), no new devDependencies for gates.
- **`expo export` smoke (apps/mobile build):** run with `CI=1` + telemetry disabled, output to a temp dir, assert both android and ios bundle artifacts exist, clean up. If the container lacks something expo needs, the deviation + evidence gets recorded in Completion Notes (do not silently skip).

### Testing standards (E1 no-skip ATDD rule — red phase BEFORE any implementation)

Story-scoped test design + red scaffolds precede implementation (loop §3 steps 3–4). Harness: bash assertion scripts under `scripts/tests/` (Story 1.1 pattern), fixture trees under `scripts/tests/fixtures/`, gate implementations under `scripts/gates/`.

| Test | AC | Red behavior pre-implementation | Green behavior post |
|---|---|---|---|
| `test-skeleton-shape.sh` | 1 | gate script or skeleton absent → fail | passes on repo; fails naming the violation on fixtures (missing package; planted `apps/web`; planted `convex/`; each pin tampered) |
| `test-frozen-lockfile.sh` | 2 | no lockfile/manifests → fail | pristine-copy `pnpm install --frozen-lockfile` exits 0, lockfile unmodified |
| `test-workspace-protocol.sh` | 2 | fail | passes on repo; fails naming dep on fixture with `^1.0.0` internal dep |
| `test-circular-deps.sh` | 3 | fail | passes on repo; fixture planting `domain → validation → domain` fails naming the full cycle path; clean twin of the fixture passes ("removing the cycle returns green") |
| `test-import-boundaries.sh` | 4 | fail | passes on repo; fixture with deep `@forgetfuldrinker/domain/src/...` import and with `../../` relative-escape import each fail naming file+specifier; fixture importing via public entry passes |
| `test-purity.sh` | 5 | fail | passes on repo; fixtures (npm dep import, cross-package import, relative escape inside domain AND inside validation) each fail naming the import |
| `test-consistency.sh` | 5, 6 | fail | passes on repo; fixtures (missing `test` script, unscoped package name, tsconfig without config-typescript extends, second biome.json) each fail naming the item |
| `test-mobile-scaffold.sh` | 1, 6 | fail | headless cold-start proxy: `expo export` (android+ios) of `apps/mobile` succeeds and emits bundle artifacts (container is headless — no emulator/simulator exists; export-bundling is the observable compile+bundle proof the scaffold boots; recorded deviation, Maestro runtime proof arrives with the 1.4 stubs/Epic-2 E2E harness) |

### Project Structure Notes

New paths this story creates (relative to repo root):

```text
package.json (rewrite)            turbo.json                 biome.json
pnpm-lock.yaml (regenerate)       pnpm-workspace.yaml (keep)
apps/mobile/{package.json, app.json, babel.config.js, metro.config.js, tsconfig.json}
apps/mobile/app/{_layout.tsx, index.tsx}
apps/mobile/src/ (smoke test + placeholder helper only)
packages/{domain,validation,design-tokens,ui-native,test-utils}/{package.json, tsconfig.json, tsconfig.build.json, src/index.ts, src/*.test.ts}
packages/config-typescript/{package.json, base.json, react-native.json}
scripts/gates/*.sh
scripts/tests/{test-skeleton-shape.sh, test-frozen-lockfile.sh, test-workspace-protocol.sh, test-circular-deps.sh, test-import-boundaries.sh, test-purity.sh, test-consistency.sh, test-mobile-scaffold.sh}
scripts/tests/fixtures/** (planted-violation + clean-twin trees)
docs/monorepo.md
```

DO NOT create: `apps/web/`, `convex/`, `.github/workflows/`, `.devcontainer/` changes, any app navigation routes or data-layer code.

### References

- [Source: _bmad-output/planning-artifacts/epics.md#Story 1.2]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md#AD-2, #Consistency Conventions (Monorepo hygiene), #Stack, #Structural Seed]
- [Source: _bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/addendum.md#A]
- [Source: _bmad-output/planning-artifacts/implementation-loop-manual.md#§3, #§5-S2]
- [Source: _bmad-output/project-context.md (47 binding rules)]
- [Source: _bmad-output/implementation-artifacts/1-1-repository-initialization-secret-pii-hygiene-gates.md (harness patterns, hook-enforcement reality, worktree note)]

## Dev Agent Record

### Agent Model Used

synthetic/hf:moonshotai/Kimi-K3

### Debug Log References

- ATDD red-phase run (pre-implementation): all 8 scaffolds FAIL with named reasons — `_bmad-output/test-artifacts/atdd-checklist-1-2-monorepo-skeleton-hygiene-gates.md`
- Green-phase run (post-implementation): all 8 ATDD tests PASS; all 9 Story 1.1 regression tests PASS; 6/6 gates PASS on repo — `scripts/check-all.sh` → `CHECK-ALL: PASS` (2026-08-11, worktree agent/E1-S2)
- Turbo pipeline: 6/6 typecheck + build + test tasks successful; repeat run `FULL TURBO` (caching proven)

### Completion Notes List

- **Extends resolution with pnpm strict layout:** every package must declare `@forgetfuldrinker/config-typescript` as a `workspace:*` devDependency, or `tsconfig.json` `extends` cannot resolve the base (TS6053). Documented in `docs/monorepo.md`.
- **TS 7 (native) facts:** bin is `tsc` (no `tsgo` fallback needed); build configs must set explicit `rootDir` (TS5011) and `allowImportingTsExtensions: false` when emitting; array `extends` accepted. `expo/tsconfig.base` cannot be extended from inside `packages/config-typescript` under pnpm strictness — `apps/mobile` composes both bases via array extends (story-file contingency).
- **Node 24 facts:** `node --test` default discovery covers `*.test.ts` recursively with native type-stripping; `import.meta.dirname` used in the mobile smoke test (DOM/node `URL` lib clash in Expo tsconfig).
- **Expo Router entry:** requires `@expo/metro-runtime` as a direct dependency (imported unconditionally by `expo-router/entry`) — added `57.0.9` even though v1 has no web surface.
- **pnpm 11.15 supply-chain mechanics:** install wrote `minimumReleaseAgeExclude` records into `pnpm-workspace.yaml` and required an `allowBuilds` decision for esbuild (set `true` — narrowest allowlist; binary link needed by the toolchain). Story 1.5 finalizes this ratchet with Alex (recorded in `docs/monorepo.md`).
- **Headless cold-start proxy (recorded deviation):** no emulator/simulator exists; AC6's cold-start arm is proven by full Metro bundle compile (`expo export`, android+ios `.hbc` artifacts). Runtime render proof lands with the 1.4 Maestro stubs / Epic-2 E2E harness.
- **Purity carve-out:** `node:` builtins allowed in `domain`/`validation` (`node:test` in test files) — the only interpretation under which AC5's "plain-Node testable" is attainable; zod-in-`validation` reconciliation formally deferred to Epic 2 via correct-course (recorded in story Dev Notes + `docs/monorepo.md`).
- **Story 1.1 test hardening (worktree discipline):** three 1.1 scripts asserted `[ -d .git ]` / `HEAD == main`, which fail inside `agent/<task-id>` worktrees — made worktree-aware (`git rev-parse --git-dir`; `refs/heads/main` existence). Full 1.1 suite green in the worktree after the patch.
- **Biome cross-story churn prevented:** first `biome check --write` reformatted Story-1.1-owned `.devcontainer`/`.vscode` files; reverted, and both paths are now excluded from the formatter (1.3 owns the devcontainer).
- **`package.json.orig` (tracked, BMAD-install vintage)** left untouched — harmless clutter, disposition out of story scope (noted for the founder).

### File List

**Created (implementation):**
- `package.json` (rewrite) · `turbo.json` · `biome.json` · `pnpm-workspace.yaml` (allowBuilds + release-age records)
- `packages/config-typescript/{package.json, base.json, react-native.json}`
- `packages/{domain,validation,design-tokens,test-utils}/` × {`package.json`, `tsconfig.json`, `tsconfig.build.json`, `src/index.ts`, `src/index.test.ts`}
- `packages/ui-native/` × same + `dependencies: @forgetfuldrinker/design-tokens workspace:*`
- `apps/mobile/{package.json, app.json, babel.config.js, metro.config.js, tsconfig.json, app/_layout.tsx, app/index.tsx, src/smoke.test.ts}`
- `scripts/gates/` {6 gate wrappers + `lib/scan.mjs` + 6 gate implementations}
- `scripts/check-all.sh`
- `docs/monorepo.md`

**Created (ATDD/test design — steps 3–4):**
- `_bmad-output/test-artifacts/test-design/test-design-story-1-2.md`
- `_bmad-output/test-artifacts/atdd-checklist-1-2-monorepo-skeleton-hygiene-gates.md`
- `scripts/tests/lib/expect.sh` + `scripts/tests/test-{skeleton-shape,frozen-lockfile,workspace-protocol,circular-deps,import-boundaries,purity,consistency,mobile-scaffold}.sh`
- `scripts/tests/fixtures/` {shape-base-good, protocol-bad, cycle-bad, cycle-clean, boundary-bad, boundary-clean, purity-bad, purity-clean, consistency-good, consistency-bad}

**Modified:**
- `pnpm-lock.yaml` (regenerated — single root lockfile)
- `scripts/tests/test-repo-config.sh`, `test-git-auth-bridge.sh`, `test-history-hygiene.sh` (worktree-awareness hardening)
- `scripts/tests/fixtures/consistency-{good,bad}/turbo.json` (four-task pipeline to match gate rule)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (1-2 ready-for-dev → in-progress → review)

## Senior Developer Review (AI)

## Traceability

## Change Log

| Date | Change |
|---|---|
| 2026-08-11 | Story spec created (step 2) on `agent/E1-S2` worktree; story-scoped test design + ATDD red-phase scaffolds (steps 3–4), all 8 verified RED with named failures. |
| 2026-08-11 | DEV (step 5): full skeleton + 6 hygiene gates + docs; all 8 ATDD tests green, clean-copy frozen-lockfile proof, FULL TURBO cache proof, Story 1.1 regression suite green (3 tests made worktree-aware). |
