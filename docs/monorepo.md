# Monorepo conventions — forgetfuldrinker

Authoritative record for the Turborepo monorepo skeleton (Story 1.2). Derived from
ARCHITECTURE-SPINE.md (AD-2, Monorepo hygiene convention, Stack) — **the spine wins
conflicts**. Story 1.4 wires every gate below into CI; Story 1.5 finalizes the
supply-chain ratchet (`pnpm-workspace.yaml` `allowBuilds` + `minimumReleaseAgeExclude`)
with Alex validation.

## Layout (AD-2 — no `apps/web`, no `convex/`, enforced by gate)

```text
apps/mobile/           Expo SDK 57 + Expo Router app (the only app) — Uniwind tailwind
                       styling glue via global.css @theme (AD-8; mirrors design-tokens,
                       sync-locked by apps/mobile/src/global-css-tokens.test.ts);
                       Story 2.2 adds src/strings/ — the single externalized strings
                       module (EN copy table + typed keyed lookup, NFR-6; content/voice
                       node --test suites + maintained brand-deny-list fixture)
                       Story 2.3 adds src/data/ — the encrypted store layer: key.ts
                       (first-launch key lifecycle, SecureStore-only), pragma-key.ts
                       (single canonical key-statement builder), schema.ts + migrations/
                       (drizzle-kit-generated chain, §F forward-only machinery),
                       connection.ts (one long-lived connection — the composition
                       root), draft-writer.ts (≤500 ms debounced singleton writes),
                        meta.ts (seeded-empty key-value seam), writer.ts (single-writer
                        serialization), init-failure-boundary.ts (Quiet Error surface),
                        draft-read.ts / entry-read.ts / runtime-access.ts (2.4: boot-read
                        seams + app-wide StoreRuntime holder, AD-14 single connection);
                        Story 2.4 adds src/navigation/ — the launch-routing layer
                        (node-pure; the zero-network boot closure): launch-decision.ts
                        (decision table), first-open.ts (device-local first-open marker),
                        scroll-registry.ts (tab top-scroll registry), boot.ts (boot
                        orchestration factory), exit-destination.ts (2.4-era FR-10
                        cancel-exit decision — history vs root replace onto Catalog);
                        and the app/ route tree (Expo Router file
                        conventions: _layout.tsx = headerless Stack + the boot composition
                        mount, index.tsx = bare boot surface (placeholder retired),
                        (tabs)/catalog.tsx + (tabs)/palate.tsx = the home group — the
                        BottomBar + GlobalHeader chrome mounts in the group layout
                        (app/(tabs)/_layout.tsx) with the native tab bar suppressed
                        (the project BottomBar is the sole bottom chrome; ⚙ is the sole
                        settings door), log/new.tsx + entry/[id].tsx + settings.tsx =
                        OUTSIDE-(tabs) drill-ins with back-only DrillInHeader —
                        entry/[id] is the single doorway: route-param id only, re-read
                        through the stable readEntryRow seam);
                        apps/mobile/drizzle.config.ts wires generation (dialect sqlite,
                         expo driver);
                        Story 2.5 adds src/assets/data/ — the bundled taxonomy data artifacts
                        (AD-7; statically imported with the app, zero network NFR-3):
                        distilleries.json / flavor-lexicon.json / origin-options.json at v1
                        (compiled from open sources; integer version + meta.sources provenance)
                        + taxonomy-baseline.json beside them ({artifact:{version:sha256}} of the
                        committed bytes — the D-25-6 fingerprint source); and in src/data/ the
                        taxonomy-loader.ts (never-throws typed-failure loader; validation through
                        the package public entry only) + taxonomy-failure-boundary.ts (the boot-time
                        Quiet Error surface, TSX-free by pin); the domain locked set grows seven →
                        eight with ERR_TAXONOMY_LOAD_FAILED (D-25-3 shape A — flagged to Stirling at
                        step 10 close; a fallback-B ruling reverts it)
 packages/domain        pure: entry naming, derivePalate, share composition, backup (de)serialize;
                        Story 2.2 ships the locked error vocabulary + OS-cancellation classifier
                        seam (errors.ts — NFR-9/AD-11); eight codes from Story 2.5's D-25-3 shape A
 packages/validation    pure: zod boundary schemas (Epic 2+); Story 2.5 lands its FIRST real content —
                        the taxonomy schema family (taxonomy.ts: locked-set STRICT Zod schemas;
                        retirement-helpers.ts: activeTags / resolveTagLabel / taxonomyVersionMap)
                        re-exported through the public entry EXACTLY per the pinned surface (V1)
packages/design-tokens 12 color · 9 spacing · 9 type + platformConstants, framework-neutral
                       (Story 2.1 delivered; plain-Node tested; purity-scanned third package)
packages/ui-native     the 10 project-owned DS components (chrome shipped 2.1:
                       global-header · bottom-bar · drill-in-header · action-bar · section-label;
                       Story 2.2: quiet-error — the only error style, UX-DR8)
packages/config-typescript  shared base tsconfigs (base.json, react-native.json)
packages/test-utils    shared test helpers — seeded catalog fixtures · recording store harness + doubles · perf scaffold / frame-timing hook · theme+fontScale render helpers (seeded 1.2 placeholder · filled by Story 2.6 — tsconfig parity fixed 2.5; public entry pinned by the A1 census)

Styling convention (Story 2.1, AD-8): Uniwind is the styling glue for app/screen styling
(global.css @theme mapped 1:1 from design-tokens; tailwind's 0.25rem numeric utilities
carry the 8px grid — p-4 = space-md). DS components' internal static styles use
StyleSheet over token identifiers (resolved-value tests; the token-only styling gate
only scans packages/ui-native). className arbitrary values with raw units/hex are
banned repo-wide for shared components by that gate.
```

## Naming & package conventions

- Packages: `@forgetfuldrinker/<dirname>` — app: `mobile` (unscoped, Expo convention).
- Every package exposes **only** `exports: { ".": { "types": "./src/index.ts", "default": "./src/index.ts" } }`
  — source-first public entry point. Deep imports (`@forgetfuldrinker/<pkg>/src/...` or
  relative escapes) are violations (gate: `check-import-boundaries.sh`).
- Uniform scripts (AC6): `lint` = `biome check .` · `typecheck` = `tsc --noEmit -p tsconfig.json` ·
  `test` = `node --test` (Node 24 type-stripping, default `*.test.ts` discovery) ·
  `build` = `tsc -p tsconfig.build.json` (emits `dist/**`, turbo-cached). `config-typescript`
  ships config only — only `lint` applies. Story 2.1 adds one app-scoped extra script:
  `mobile test:render` = `jest` (jest-expo + RNTL per spine Stack — node stays RN-free;
  ui-native's `node --test` is the structural export-surface contract, behavior lives in
  the render suite rooted at `../../packages/ui-native/src`). Build configs use
  `rewriteRelativeImportExtensions: true` (TS 5.7+/7 — `.ts`-suffixed relative source
  imports required by Node type-stripping now emit as `.js`).
- Internal dependencies: `workspace:*` **only** (gate: `check-workspace-protocol.sh`).
  `config-typescript` must be declared as a `devDependency` of every package that extends it
  (pnpm strict layout does not link undeclared packages — tsconfig `extends` resolution depends on it).

## Exact pins (frozen at init 2026-08-11; `pnpm-lock.yaml` is the single root lockfile)

| Package | Pin | Source |
|---|---|---|
| typescript | `7.0.2` | spine Stack |
| node | `24.x` engines; `.nvmrc`/`.node-version` = `24.18.0` | spine Stack |
| pnpm | `11.28.2` via `packageManager` (Corepack) | current main; toolchain migration held |
| turbo | `2.11.3` | reconciled PR #691 |
| @biomejs/biome | `2.5.14` | reconciled PR #691 |
| expo | `57.0.12` (SDK 57) | spine Stack |
| expo-router | `6.0.24` | SDK 57 stable |
| expo-status-bar | `57.0.1` | SDK 57 stable |
| @expo/metro-runtime | `57.0.9` | required by `expo-router/entry` import graph (even though v1 has no web surface) |
| react / react-native | `19.2.3` / `0.86.2` | SDK 57 template set |
| drizzle-orm | `0.45.2` | **locked 2026-08-05** — see rationale below |
| drizzle-kit | `0.31.10` | matching stable 0.x line |
| @types/node / @types/react | `24.13.3` / `19.2.18` | type pins for Node 24 / React 19.2 |
| BMAD Method | `7.3.0` | [Reviewed skill archives](devcontainer.md) outside the application graph |

PR #691 is reconciled through Project 017 from current main. Its independent Biome/Turbo
updates and Zod 4.6.5 acceptance migration are retained. Expo, Jest, the React/RN
family, safe-area, RNTL and type packages keep their baseline versions and dependency contexts.
The [BMAD 7 migration](../security/dependency-change-bmad-20261229.json) removes the old installer, its exclusive dependencies and its two overrides. The Zod 3.25.76 transitive
of `@expo/cli@57.0.14` remains; only the two direct workspace Zod declarations move.
The original combined candidate remains historical evidence, not qualification
for this new graph. Exact source bindings: `security/dependency-change-pr691-reconciled.json`.

**Drizzle 0.x-stable pin rationale (verbatim, 2026-08-05 founder-delegated planning
decision):** stable line over 1.0-RC per project principles — exact pins, stability over
novelty, no pre-release in the foundation; 1.0 was RC, not GA, at decision time. Revisit
trigger = 1.0 GA, evaluated as a "large dependency upgrade" per-task PR. The agent records
this pin; it does not re-decide. The data layer consuming these pins lands in Epic 2
(`apps/mobile/src/data`) — they live in the root manifest as locked foundation pins.

## Hygiene gates (`scripts/gates/` — call them as `<gate>.sh [target-root]`)

| Gate | Rule | Story AC |
|---|---|---|
| `check-skeleton-shape.sh` | exact package set; `apps/` allowlist (mobile only); no `convex/`; exact pins; no lockfile anywhere but the root `pnpm-lock.yaml` (recursive sweep, incl. rival `yarn.lock`/`package-lock.json`); Node 24 version files | AC1 |
| `check-workspace-protocol.sh` | internal deps `workspace:*` only (exact); refs must resolve to existing workspace packages; no `file:`/`link:`/`portal:` specs | AC2 |
| `check-circular-deps.sh` | workspace graph acyclic; names the cycle; duplicate package names rejected | AC3 |
| `check-import-boundaries.sh` | public-entry imports only; no deep subpaths (incl. trailing slash); no relative escapes; no absolute-path imports; multi-line/zero-whitespace/template forms all detected; comments and string literals never false-match | AC4 |
| `check-purity.sh` | `domain`/`validation`/`design-tokens` stay plain-Node testable — whole package scanned, not just `src/`. Allowed: intra-package relative imports, `node:` builtins (AA-4, ratified 2026-08-11), and npm packages declared in the package's OWN `package.json` `dependencies` (exact or subpath; narrowing ratified 2026-08-15 — decision record `docs/decisions/dr-2026-08-14-zod-in-validation-purity-narrowing-DRAFT.md`). Banned: Expo/RN class categorically, undeclared npm (devDependencies don't count), cross-package, relative escapes, absolute paths. (`design-tokens` added to the scanned set by Story 2.1 AC1) | AC5 / 2.1 AC1 |
| `check-token-only-styling.sh` (2.1) | `packages/ui-native/src` non-test sources carry no raw color/length values: hex literals in any string, numeric literals on length properties (exact `0` = space-zero flush allowed), className arbitrary values with raw hex/units. Comments never fire (tokenizer-classified); platformConstants + annotated identifier-only token math are the sole sanctuaries; zero scanned files = violation naming the emptiness | 2.1 AC2 |
| `check-externalized-strings.sh` (2.2→3.1) | `apps/mobile/{app,src}` and `packages/ui-native/src` non-test TS/TSX carry no hardcoded user-facing strings. The gate recognizes Unicode letters/numbers in JSX text; rejects direct `accessibilityLabel`/`accessibilityHint`/`placeholder` literals; and, in shared UI, traces local standalone/composed literals into `accessibilityLabel` so reusable components receive localized wording from callers. Keyed app-string references, punctuation-only joins, className/testID/route/href/import channels, comments, `*.test.*`, `*.render.test.*`, `*.d.ts`, and the app strings directory are excluded. Residual expression-first limits remain explicit in the gate header: non-literal conditional/concatenated/template expressions, sibling-element text, and comment-positioned/long-window prop literals require review. Zero scanned files is a named violation; counters print files, named-prop literals, and keyed refs. | 2.2 AC3 / 3.1 AC1 |
| `check-consistency.sh` | uniform scripts + naming; every tsconfig directly extends an existing `config-typescript` base (exact package identity + file existence — impostor chains rejected); single root `biome.json` (recursive remnant sweep); no ESLint remnants anywhere; root `turbo.json` tasks+deps+outputs | AC5/AC6 |
| `check-no-secrets.sh` (1.3) | no-secret sweep: repo corpus + publishable history (HEAD, local branches, tags, remote-tracking refs; tool snapshots excluded) + env + git-config channels; `CI=true` CI mode (repo+history+local config only — scope split documented in the script header) | 1.3 AC3 |
| `check-network-ban.sh` (1.4) | AD-1 "no network layer": `fetch(`/`new XMLHttpRequest`/`new WebSocket` usages (incl. inside template `${}` bodies) + network-capable imports (axios, node-fetch, undici, cross-fetch, got, ws; node:http/https/net/dgram/tls prefixed AND unprefixed) banned in app code (`apps/`, `packages/*/src`, minus tests/config/dev packages). State-machine tokenizer — comments/strings never flagged. **Recorded evasion surface:** alias/indirection (`globalThis.fetch`, `Reflect.construct`, bare `XMLHttpRequest()`), interpolation-composed imports, JSX text treated as code — owned by dependency policy + PR review, documented in the gate header and docs/ci-cd.md. Banned-list changes are constitution-level decisions. Biome `noRestrictedImports` (same banned list) covers the import half in the lint gap | 1.4 AC1/AC3 |
| Maestro tripwire gate (1.4) — RETIRED by Story 2.6 | placeholder-romance era rule: once route directories exist under `apps/mobile/app/`, `.maestro/` must carry a real (non-placeholder) flow; the static PR-gated honesty control is retired per D-26-2 — gate + wrapper deleted, see docs/ci-cd.md §Maestro tripwire | 1.4 AC1 / 2.6 AC3 |

Story-2.3 harness additions (under `scripts/tests/`, auto-picked by `scripts/check-all.sh`;
named in the `ci.yml` hygiene loop per the 2.1/2.2 wiring lesson):

| Harness | Rule | Story AC |
|---|---|---|
| `scripts/tests/test-store-key-sweep.sh` (2.3, machine `scripts/tests/lib/store-key-sweep.mjs`) | AC1 key-hygiene sweep (§H of the story test design): scans `apps/mobile/src/data/**` + `apps/mobile/app/**` non-test sources with printed counters — files scanned (>0 else RED naming the emptiness), log-call×key-material sites (=0), export/backup-channel×key sites (=0), 64-hex key-shaped literal sites (=0) — the database key is never logged, exported, or backed up. Planted-needle fixtures (`scripts/tests/fixtures/sweep-key-planted/`) prove the sweep fires on both channels; a clean-corpus control holds false-positive discipline; needles are unique to their fixture and absent from harness source | 2.3 AC1 |

Gate invariants: optional `[target-root]` argument (relative or absolute — normalized);
`VIOLATION:` line per offender naming file + value; non-zero exit; non-vacuous (fails on
missing input). Planted fixture trees under `scripts/tests/fixtures/` are intentional and
excluded from repo sweeps. Specifier extraction is a state-machine tokenizer (comments and
strings classified before matching), so formatter-wrapped multi-line imports are caught and
imports quoted in docs/comments are ignored — **known limitation:** specifiers composed via
template interpolation (`` `...${x}...` ``) and code inside interpolations are not scanned.

`scripts/check-all.sh` runs every gate, then every `scripts/tests/test-*.sh` (ATDD +
hardening + Story 1.1 regression) — the loop's terminal check entry point.

**Purity-rule reconciliation (recorded 2026-08-11; RESOLVED 2026-08-15):** AC5's strict
reading ("anything outside the package itself") conflicted with the stack's Zod-in-
`validation` assignment. The correct-course decision was taken and founder-ratified
2026-08-15 (Epic-1 retro action #2): the purity gate now permits npm packages declared
in the scanned package's own `dependencies` (exact match or subpath) on top of the
`node:` builtins carve-out (AA-4, ratified 2026-08-11). Expo/RN imports remain
categorically banned; undeclared npm, devDependencies, cross-package imports, and
relative escapes remain violations named by the gate. Canonical record:
`docs/decisions/dr-2026-08-14-zod-in-validation-purity-narrowing-DRAFT.md`; gate +
fixtures implemented in `scripts/gates/lib/check-purity.mjs` /
`scripts/tests/test-purity.sh`.

## Turborepo pipeline (`turbo.json`)

Tasks: `build` (explicit `dependsOn: ["^build"]`, outputs `dist/**` — cached), `typecheck`,
`test`, `lint` (explicit empty `dependsOn`). Local cache only; 1.4 considers remote cache.
Proven: repeat runs hit `FULL TURBO`.

## Biome (single root `biome.json`, v2.5.14)

Formatter (tab indent) + linter (`preset: recommended`) + import organization; covers the
whole workspace via per-package `lint` tasks through the root config. Excludes vendored
trees (`_bmad*`, `design-artifacts`, `deliverables`, `_deck_build`), build outputs, and
planted fixture trees (`scripts/tests/fixtures/**`). Story 2.1: `*.css` is excluded —
Tailwind v4 at-rules (`@theme`/`@source`/`@import 'tailwindcss'`) are outside Biome's
CSS grammar; `apps/mobile/global.css` is guarded instead by the design-tokens sync test
(`apps/mobile/src/global-css-tokens.test.ts`). Watch out: `biome.json` accepts NO `//`
comments — Biome silently ascends to the next config upward on parse failure (this
tripped a worktree-located run mid-story; keep comments out).

## TypeScript (7.0.2 native)

`config-typescript/base.json`: strict + `moduleResolution: bundler` +
`allowImportingTsExtensions` + `noEmit` + `types: ["node"]` (test files use `node:` builtins).
`react-native.json`: base + `jsx: react-jsx` — **RN-component packages (`ui-native`, and any
future RN package) extend `react-native.json`, not `base.json`.** `apps/mobile/tsconfig.json`
extends the array `["expo/tsconfig.base", "@forgetfuldrinker/config-typescript/base.json"]` —
pnpm's strict layout cannot resolve `expo/tsconfig.base` from inside `packages/config-typescript`,
so the app composes both bases. Build configs (`tsconfig.build.json`) re-enable emit with explicit
`rootDir: "src"` (TS 7 requires it) and `allowImportingTsExtensions: false`.

## apps/mobile scaffold

Expo SDK 57 + Expo Router. SQLCipher is wired (Story 2.3: `expo-sqlite` config
plugin `useSQLCipher: true`, key generated at first launch into Expo SecureStore) —
SQLCipher is not supported on Expo Go, so the app requires an EAS development build
(Expo Go cannot run this app; the first build is an EAS development build). Placeholder
route only (`app/_layout.tsx`, `app/index.tsx` consuming a `design-tokens` value via the
public entry; Story 2.2: placeholder title referenced by key from `src/strings/en.ts`).
pnpm monorepo Metro config (`watchFolders` + `nodeModulesPaths`).
**Headless cold-start proxy:** the devcontainer has no emulator/simulator, so "cold-starts
and renders placeholder" is proven by full Metro bundle compile (`expo export --platform
android --platform ios`) emitting Hermes `.hbc` bundles for both platforms; runtime render
proof arrives with the Story 1.4 Maestro stubs / Epic-2 E2E harness.

## Supply-chain state additions (Story 1.4, updated 2026-09-02)

- `pnpm-workspace.yaml` `overrides:` pins five OSV/pnpm-audit advisories to
  patched releases (brace-expansion 5.0.9, js-yaml 4.3.1, uuid 11.1.1,
  esbuild 0.28.2 for the drizzle-kit chain, and decode-uri-component 0.5.0;
  the last retains its CommonJS caller contract through the tracked
  `patches/decode-uri-component-0.5.0.patch`). `auditConfig.ignoreGhsas` +
  root `osv-scanner.toml` carry the **dated (2026-12-12, renewed 2026-09-12)**
  image-size acceptance (no patched upstream release; build tooling only).
  Full record + both halves documented in `docs/ci-cd.md` §deferred inventory /
  vulnerability allowlist; revalidation record at
  `docs/security-remediation/image-size-revalidation-2026-09-12.md`.
- CI wiring landed: every gate above runs in `.github/workflows-disabled/ci.yml` (see
  `docs/ci-cd.md` for the full pipeline record, pins table, and Free-tier
  compensating controls).

## Supply-chain state (policy active; fine-tuning finalized in Story 1.5)

`pnpm-workspace.yaml` carries `allowBuilds: esbuild: true` (platform binary link required
by the toolchain — narrowest allowlist) and an **active 7-day `minimumReleaseAge: 10080`**
policy (minutes), adopted 2026-08-11 per founder directive rather than deferred to S5.
`minimumReleaseAgeExclude` lists the exact pins younger than 7 days at adoption — each
entry is dated (`turbo@2.10.9` removable after 2026-08-14; the 2026-08-10 expo-fleet
entries after 2026-08-17) so the exclude list shrinks to zero as pins age out; fresh
re-resolution of anything else is gated by the cooling period. S5 audits/finalizes
`onlyBuiltDependencies`/`allowBuilds` + policy tuning with Alex (E1 S5 gate).
