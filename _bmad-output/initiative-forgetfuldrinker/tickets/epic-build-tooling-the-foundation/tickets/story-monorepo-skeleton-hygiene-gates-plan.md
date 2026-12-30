---
ticket: 2
type: chore
status: done
baseline_revision: c2249685e9059324b568b3b574ae41f35d4fcb53
---

# Story 1.2: Monorepo Skeleton & Hygiene Gates

Original build status: done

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
  - [x] Test hardening + test-quality review (step 6 — guardrails + test-review PASS)
  - [x] Adversarial code review (step 7 — Blind Hunter / Edge Case Hunter / Acceptance Auditor layers)
  - [x] Zero-tolerance remediation (step 8 — every finding fixed; see Senior Developer Review)
  - [x] Traceability matrix + quality-gate decision PASS (step 9)
  - [x] Terminal lint/typecheck/format step green (Biome + FULL TURBO ×4 + CHECK-ALL) + story completion + sprint-status → done (step 10)

## Dev Notes

### Environment facts (verified 2026-08-11)

- Repo `/workspace`, branch work for this story runs on worktree `agent/E1-S2` (worktree discipline starts with this story; loop manual §3). Baseline commit `c224968` (Story 1.1 closed).
- Node `v24.18.0`, corepack `0.35.0`, pnpm `11.15.0` all present; npm registry reachable (confirmed 2026-08-11, `npm ping` 147 ms).
- Existing root state to fold in (do NOT clobber): `package.json` (`packageManager: pnpm@11.15.0` + `bmad-method` dep), `pnpm-workspace.yaml` (`apps/*`, `packages/*` — correct, keep), `pnpm-lock.yaml` (BMAD-install vintage — regenerate), `.nvmrc`/`.node-version` = `24.18.0`, `.gitleaks.toml` + `.githooks/` + `docs/repo-setup.md` (Story 1.1 artifacts — untouched).
- Pre-commit secret+PII hook is ACTIVE (repo-local `core.hooksPath=.githooks`). No literal example emails in any new file; fixture addresses, if ever needed, live only under `scripts/tests/` per Story 1.1 conventions.
- **Legacy doc landmine:** `docs/architecture/technology-stack.md` is a superseded *TravelSync* document (Convex/web/backend/Sentry/PostHog). Do NOT follow it — spine + `project-context.md` win (canonical-sources rule). Its disposition is out of scope for this story (no cross-story edits); noted for the founder.
  - **Resolved (close-out appended 2026-08-15, retro action #8):** the file was deleted 2026-08-11 via `a3200a9` (founder-directed); dead references in spine/addendum/design artifacts annotated per Stirling's 2026-08-15 ruling.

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
- **project-context.md rules that bind here:** Expo Router + dev-builds (not Expo Go); test stack jest-expo+RNTL & plain-Node domain/validation testing (jest-expo installation itself lands with Epic 2 app code — skeleton tests are `node --test`); Biome single root config; terminal lint/typecheck/format step closes every chain.
- **Purity rule tension (recorded, NOT re-decided here):** AC5 says domain AND validation import "anything outside the package itself" never; the stack table assigns Zod to `packages/validation` later. The skeleton has zero zod usage, so the strict gate spec'd here is green today. When Epic 2 first adds zod to `validation`, the purity rule must be formally narrowed (e.g., allow declared npm deps, still ban cross-package/Expo/RN/Node) via the correct-course path — flagged now so it is a decision, not a drift.
- **Formal decision record (review finding AA-4, recorded 2026-08-11):** the purity gate's ONLY allowance is `node:`-prefixed builtins. Rationale: AC5's purpose is "plain-Node testable with zero external imports" — test files inside the package must import the runner (`node:test`), and node builtins ARE plain Node. No npm dependency, no workspace package, no relative escape, no absolute path is permitted regardless of declaration. Zod-in-`validation` remains a separate correct-course decision (above), NOT part of this carve-out.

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

- [Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md#Story 1.2]
- [Source: _bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md#AD-2, #Consistency Conventions (Monorepo hygiene), #Stack, #Structural Seed]
- [Source: _bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/addendum.md#A]
- [Source: _bmad-output/planning-artifacts/implementation-loop-manual.md#§3, #§5-S2]
- [Source: _bmad-output/project-context.md (47 binding rules)]
- [Source: _bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation/tickets/story-repository-initialization-secret-pii-hygiene-gates-plan.md (harness patterns, hook-enforcement reality, worktree note)]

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
- **Headless cold-start proxy (recorded deviation, FOUNDER-ACCEPTED 2026-08-11):** no emulator/simulator exists; AC6's cold-start arm is proven by full Metro bundle compile (`expo export`, android+ios `.hbc` artifacts) with the placeholder marker asserted inside the bundle. Runtime render proof lands with the 1.4 Maestro stubs / Epic-2 E2E harness. **Founder formally accepted the deviation 2026-08-11** (chat directive: "I accept the AC6 deviation"); founder additionally plans a host-side Android emulator (Android Studio on Windows 11) reachable from the devcontainer — host-side setup assistance will be requested during Story 1.3. AC6 cold-start arm now counts accepted-complete.
- **Purity carve-out:** `node:` builtins allowed in `domain`/`validation` (`node:test` in test files) — the only interpretation under which AC5's "plain-Node testable" is attainable; zod-in-`validation` reconciliation formally deferred to Epic 2 via correct-course (recorded in story Dev Notes + `docs/monorepo.md`).
- **Story 1.1 test hardening (worktree discipline):** three 1.1 scripts asserted `[ -d .git ]` / `HEAD == main`, which fail inside `agent/<task-id>` worktrees — made worktree-aware (`git rev-parse --git-dir`; `refs/heads/main` existence). Full 1.1 suite green in the worktree after the patch.
- **Biome cross-story churn prevented:** first `biome check --write` reformatted Story-1.1-owned `.devcontainer`/`.vscode` files; reverted, and both paths are now excluded from the formatter (1.3 owns the devcontainer).
- **`package.json.orig` (tracked, BMAD-install vintage)** left untouched — harmless clutter, disposition out of story scope (noted for the founder). **Resolved (close-out appended 2026-08-15, retro action #8):** deleted 2026-08-11 via `a3200a9` (founder-directed).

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

**Created (ATDD/test design — steps 3–4; hardening — step 6; review — step 7):**
- `_bmad-output/test-artifacts/test-design/test-design-story-1-2.md`
- `_bmad-output/test-artifacts/atdd-checklist-1-2-monorepo-skeleton-hygiene-gates.md`
- `_bmad-output/test-artifacts/test-reviews/test-review-story-1-2.md`
- `_bmad-output/test-artifacts/traceability/traceability-story-1-2.md`
- `scripts/tests/lib/expect.sh` + `scripts/tests/test-{skeleton-shape,frozen-lockfile,workspace-protocol,circular-deps,import-boundaries,purity,consistency,mobile-scaffold,gates-hardness,turbo-pipeline}.sh`
- `scripts/tests/fixtures/` {shape-base-good, protocol-bad, cycle-bad, cycle-clean, boundary-bad, boundary-clean, purity-bad, purity-clean, consistency-good, consistency-bad} (+ remediation regression fixtures: multi-line/trailing/absolute boundary plants, multi-line purity plant, comment-quoting FP twins)
- `review-{blind-hunter,edge-case-hunter,acceptance-auditor}-story-1-2.md` (this directory)

**Modified:**
- `pnpm-lock.yaml` (regenerated — single root lockfile)
- `scripts/tests/test-repo-config.sh`, `test-git-auth-bridge.sh`, `test-history-hygiene.sh` (worktree-awareness hardening)
- `scripts/tests/fixtures/consistency-{good,bad}/turbo.json` (four-task pipeline to match gate rule)
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml` (1-2 ready-for-dev → in-progress → review)

## Senior Developer Review (AI)

**Review date:** 2026-08-11 · **Outcome:** Changes Requested → **all action items resolved** (zero-tolerance rule: every finding fixed regardless of severity)

Three independent fresh-context review layers ran in parallel: Blind Hunter (adversarial general), Edge Case Hunter (boundary walk), Acceptance Auditor (AC compliance vs this file + epics + loop manual §3/§4/§5-S2). Reports: `review-blind-hunter-story-1-2.md`, `review-edge-case-hunter-story-1-2.md`, `review-acceptance-auditor-story-1-2.md` (same directory as this file).

**Findings: 26 consolidated — 3 High, 15 Medium, 8 Low — all fixed.** AC verdicts after remediation: AC1–AC5 PROVEN; AC6 PROVEN with one recorded deviation (cold-start render arm proven by bundle-compile proxy strengthened to require the placeholder marker inside the shipped bundle; runtime render proof deferred to the 1.4 Maestro stubs / Epic-2 E2E harness, honestly recorded since the devcontainer has no emulator).

### Action Items

- [x] **BH-1/EC-1 (High)** — specifier regex could not span newlines (formatter-wrapped multi-line imports evaded BOTH import-boundary and purity gates; verified exploit end-to-end). Fixed: `collectSpecifiers` rewritten as a state-machine tokenizer (comments/string literals classified and masked before matching) — multi-line, zero-whitespace (`import{a}from"x"`), side-effect, `require()`, and static-template `import()` forms all collected; regression fixtures (`multiline.ts`) + tests added.
- [x] **BH-2/EC-2 (High → joint fix)** — imports quoted in comments or string literals produced false violations. Fixed by the same tokenizer (comments/strings never scanned); regression fixtures (`comment.ts` in boundary-clean, purity-clean) + tests prove clean trees with quoting comments pass.
- [x] **EC-3/BH-3** — purity gate scanned only `src/`; whole package now walked (non-src tooling files cannot hide deps).
- [x] **EC-5/BH-4** — tsconfig-extends check was substring-based (impostor suffix packages passed; valid two-hop chains failed). Fixed: exact `@forgetfuldrinker/config-typescript/<file>` identity + referenced file must exist in the base package; direct-extends policy codified.
- [x] **EC-4** — `readJsonc` regex-stripper corrupted valid JSONC (string mutation, false extends violations). Fixed: state-machine JSONC reader (comment/trailing-comma stripping outside strings only).
- [x] **EC-6** — relative `[target-root]` broke path containment (10 false violations on the real repo). Fixed: every gate normalizes `path.resolve(argv[2])`; hardness test adds a relative-root regression arm.
- [x] **EC-7** — lockfile sweep was one-level blacklist-only. Fixed: recursive sweep flags any `pnpm-lock.yaml`/`yarn.lock`/`package-lock.json` outside the root + `apps/` allowlist (mobile is the only app, named violations).
- [x] **EC-8/BH-5** — ESLint/Biome remnant sweep missed the target root and deep nesting. Fixed: recursive sweep from root (`biome.json[c]` anywhere but root, `eslint.config.*`, `.eslintrc*`) with fixture-tree exclusion.
- [x] **EC-9** — `file:`/`link:`/`portal:` local-path specs bypassed the protocol gate. Fixed: all local-path specs are violations; `workspace:*` refs must resolve to existing workspace packages (EC-11).
- [x] **EC-10** — trailing-slash deep import (`@forgetfuldrinker/domain/`) unflagged. Fixed (regex now requires only the slash) + fixture + test.
- [x] **EC-12/BH-7** — static backtick template specifiers invisible; absolute-path imports invisible. Fixed: static templates collected (interpolated excluded — documented limitation), absolute-path imports are violations named as non-portable.
- [x] **EC-13** — `.nvmrc` canonical `v24.x` form rejected. Fixed: leading `v` stripped before the 24-line check.
- [x] **EC-14** — malformed manifests/JSON crashed gates with stack traces. Fixed: `parseError` named violations in every consumer + non-string dep-spec guard; fail-closed behavior preserved.
- [x] **EC-15** — duplicate workspace package names silently collapsed the dep graph. Fixed: duplicates are named violations (consists with the `apps/`-allowlist close in EC-7).
- [x] **EC-16** — purity gate passed vacuously on empty `src/` dirs. Fixed: per-package source-file count ≥ 1 required.
- [x] **EC-17** — test-harness portability traps (`date +%s%N`, GNU tar/sha256 assumptions). Fixed: node-ms timing; the `git ls-files` clean-copy semantics documented as intentional (tracked + untracked-non-ignored files == clean checkout).
- [x] **BH-6** — `minimumReleaseAgeExclude` looked like an active ratchet while `minimumReleaseAge` is unset. Fixed: `pnpm-workspace.yaml` annotated NO-OP-until-1.5; `docs/monorepo.md` states the same.
- [x] **BH-8** — `ui-native` extended the jsx-less `base.json` (Epic-2 trap for the first RN component). Fixed: extends `react-native.json`; `docs/monorepo.md` records the convention (RN packages extend `react-native.json`).
- [x] **AA-1** — AC6 "renders its placeholder screen" unproven as written (headless container). Fixed: strengthened the headless proxy — the exported bundle must now contain the placeholder marker string (render-target proven inside the shipped bundle, not just compileable entry); recorded as the story's one deliberate deviation with the runtime proof deferred to 1.4 Maestro stubs / Epic-2 harness. **Post-review update 2026-08-11: founder formally accepted the deviation** (see Completion Notes / change log).
- [x] **AA-2** — Task 8 prematurely checked steps 6–10 before they ran. Fixed: checkboxes now track reality per step.
- [x] **AA-3** — sprint-status jumped ready-for-dev → review (in-progress never persisted mid-burst). Fixed: ledger note recorded in Change Log; status now accurate.
- [x] **AA-4** — `node:` builtins carve-out in the purity gate lacked a formal decision record. Fixed: decision recorded in Dev Notes (above) with rationale and the explicit exclusion of the zod question.

Post-remediation evidence: all 6 gates pass on repo + all fixtures; full suite `scripts/check-all.sh` green (12 Story-1.2 scripts + 9 Story-1.1 regression, including hardened gates and new FF/FP regression arms); Biome clean; `pnpm lint/test/build` FULL TURBO; mobile export re-verified with bundle-marker assertion.

## Traceability

Traceability matrix + quality-gate decision recorded per loop §3 step 9:
`_bmad-output/test-artifacts/traceability/traceability-story-1-2.md` — **GATE DECISION: PASS**
(all 6 ACs green with named tests (AC6 render arm via recorded-deviation proxy); 6/6 design risks
mitigated with evidence; 26/26 review findings fixed with post-remediation re-verification).

## Change Log

| Date | Change |
|---|---|
| 2026-08-11 | Story spec created (step 2) on `agent/E1-S2` worktree; story-scoped test design + ATDD red-phase scaffolds (steps 3–4), all 8 verified RED with named failures. |
| 2026-08-11 | DEV (step 5): full skeleton + 6 hygiene gates + docs; all 8 ATDD tests green, clean-copy frozen-lockfile proof, FULL TURBO cache proof, Story 1.1 regression suite green (3 tests made worktree-aware). |
| 2026-08-11 | Ledger note (AA-3): sprint-status moved ready-for-dev → review in a single DEV burst (the in-progress intermediate was never persisted mid-work; current value is accurate to the phase). |
| 2026-08-11 | Test hardening (step 6): gates-hardness + turbo-pipeline guardrails; test-quality review PASS. |
| 2026-08-11 | Adversarial review (step 7, 3 layers) → zero-tolerance remediation (step 8): all 26 BH/EC/AA findings fixed; specifier extraction rewritten (lexical tokenizer supporting multi-line/zero-whitespace/template forms, comment/string-immune); gates hardened (relative-root normalization, recursive sweeps with fixture exclusion, extends identity+existence, file:/link: ban, dangling refs, duplicate names, vacuity counters, safe JSON reads); portability fixes (node-ms timing, jsonc state machine); ui-native extends react-native.json; AA-1 strengthened (bundle must contain placeholder marker); formal decision record: `node:` builtins carve-out in the purity gate (below). |
| 2026-08-11 | Traceability + quality-gate PASS (step 9); terminal lint/typecheck/format step green (step 10); story done. Branch `agent/E1-S2` handed to integration (sequential rebase per loop §3 batch integration — no per-task PR; not a sensitive-change category). |
| 2026-08-11 | Post-close founder directives: (1) AC6 cold-start deviation **formally accepted by founder** (recorded in Completion Notes + AA-1 line) with host-side Android emulator planned for 1.3/1.4; (2) 7-day `minimumReleaseAge: 10080` policy adopted immediately in `pnpm-workspace.yaml` with dated exclusions for all 69 locked entries younger than 7 days at adoption (full registry `time` audit of all 740 locked packages; exclude list decays to empty by 2026-08-17; `@biomejs/biome@2.5.7` had already crossed 7 days and needs none) — supersedes the NO-OP-until-1.5 note; (3) story-PR evaluation/merge delegated to the agent henceforth (loop manual amended on main); (4) `.worktrees/` scan exclusions added for the new worktree convention. |
| 2026-08-11 | **Founder ratified the AA-4 `node:` builtins carve-out** (purity gate: only `node:`-prefixed builtins allowed in domain/validation) — open ratification closed; decision record above is now founder-confirmed binding. |
| 2026-08-15 | Retro action #8 close-out annotations appended (append-only): both "noted for the founder" legacy-clutter notes resolved — files already deleted 2026-08-11 via `a3200a9` (founder-directed); pointer debt in spine/addendum/design artifacts annotated per Stirling's 2026-08-15 ruling (brief: `docs/decisions/legacy-clutter-disposition-brief-2026-08-14.md`). |


## Original story contract

As a project founder,
I want the Turborepo monorepo skeleton established with all packages scaffolded and hygiene conventions enforced by gates,
so that every later epic lands app code in a governed, consistent structure from its first commit.

**Requirements grounded:** Additional Requirements — Greenfield repo init (Turborepo, `apps/mobile` Expo SDK 57 + Expo Router only, no `apps/web`, no `convex/`; packages: `domain`, `validation`, `design-tokens`, `ui-native`, `config-typescript`, `test-utils`; TS 7.0.2 exact; Node 24 Active LTS; pnpm + Corepack pinned; frozen lockfile; Drizzle pinned 0.x-stable exact per the 2026-08-05 planning decision recorded in AC1) · Monorepo hygiene (`workspace:*`-only internal deps, single frozen root lockfile, shared base tsconfigs, single root Biome config, Turborepo pipeline with explicit task deps + caching, public-entry-point imports only, no circular deps CI-gated, consistent scripts/naming) · Pure domain packages (domain/validation import nothing outside themselves — AD-2/AD-6/AD-9). **Spine rows cited (for Alex's S5 checklist):** Stack (Node/TS/pnpm/Turborepo rows) · Monorepo conventions.

**Interleave contract (E1 no-skip ATDD rule):** TEA ATDD red-phase scaffolds before DEV — the hygiene-gate tests (AC3–AC5) exist and fail before the skeleton is built.

**Acceptance Criteria:**

**Given** the initialized repository from Story 1.1
**When** the skeleton is created
**Then** the workspace contains `apps/mobile` (Expo SDK 57 + Expo Router scaffold) and packages `domain`, `validation`, `design-tokens`, `ui-native`, `config-typescript`, `test-utils` — and no `apps/web`, no `convex/`
**And** `package.json` pins TypeScript 7.0.2 exactly, declares Node 24 Active LTS (`engines` + `.nvmrc`/`.node-version`), and pins pnpm via Corepack (`packageManager` field)
**And** `package.json` pins Drizzle to the 0.x stable line exactly (`drizzle-orm@0.45.2` + matching stable `drizzle-kit`) — decision already made at planning (2026-08-05, founder-delegated): stable line over 1.0-RC per project principles (exact pins, stability over novelty, no pre-release in the foundation; 1.0 was RC, not GA, at decision time); revisit trigger = 1.0 GA, evaluated as a "large dependency upgrade" per-task PR — the agent records the pin and this rationale in the repo docs, it does not re-decide

**Given** the skeleton exists
**When** `pnpm install --frozen-lockfile` runs in a clean checkout
**Then** installation succeeds against the single root lockfile with zero drift
**And** all internal cross-package dependencies use `workspace:*` protocol only (verified by script)

**Given** the skeleton exists
**When** a circular dependency is planted between two packages (e.g., `domain` → `validation` → `domain`)
**Then** the circular-dependency gate fails and names the cycle
**And** removing the planted cycle returns the gate to green

**Given** the skeleton exists
**When** a deep cross-package import is planted (e.g., `packages/ui-native` importing `packages/domain/src/internal/...` bypassing the public entry point)
**Then** the import-boundary gate fails and names the offending import
**And** imports through public entry points pass

**Given** the skeleton exists
**When** a forbidden import is planted inside `packages/domain` or `packages/validation` (anything outside the package itself)
**Then** the purity gate fails, proving domain/validation remain plain-Node testable with zero external imports
**And** `packages/config-typescript` base tsconfigs are extended by every package and app (no per-package reinvention)
**And** a single root Biome config lints the entire workspace; Turborepo runs `lint`, `typecheck`, `test`, `build` through the pipeline with explicit task dependencies and caching enabled

**Given** the skeleton exists
**When** package scripts and names are inspected
**Then** every package exposes the same script names (`lint`, `typecheck`, `test`, `build` where applicable) and follows the workspace naming convention
**And** `apps/mobile` cold-starts its Expo scaffold and renders its placeholder screen

**Out of scope:** app navigation routes and data layer (Epic 2), devcontainer (1.3), CI workflow files (1.4 — the hygiene gates here are local scripts that 1.4 wires into CI).
