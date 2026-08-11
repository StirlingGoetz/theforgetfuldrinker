# Blind Hunter Review — Story 1.2 (branch agent/E1-S2 vs c224968)

Layer: BLIND HUNTER (general adversarial, fresh context). RESEARCH ONLY — no files were
modified except this report. All empirical checks were run on a read-only basis against the
worktree `/tmp/worktrees/agent-E1-S2` and scratch fixtures under `/tmp/bh-scratch`.

## Findings

### BH-1 — High: specifier regex cannot span newlines → multi-line imports evade BOTH specifier-based gates (import-boundaries + purity)

- **File:** `scripts/gates/lib/scan.mjs:68-69` (`collectSpecifiers`)
- **Root cause:** the import clause matcher is `import\s*(?:[^;'"()\n]*?\sfrom\s*)?...` and
  `export\s[^;'"()\n]*?\sfrom\s*` — the character classes explicitly exclude `\n`, so any
  `import { ... } from "x"` / `export { ... } from "x"` whose clause spans a line break is
  never matched. Node's regex is not run in `s` mode and there is no multi-line alternative.
- **Verified end-to-end (not just at collector level):**
  - A tree with `packages/ui-native/src/leak.ts` containing
    `import {\n  x\n} from "@forgetfuldrinker/domain/src/index";`
    → `check-import-boundaries.sh` prints `PASS: import-boundaries ...` rc=0 (deep import missed).
  - A tree with `packages/domain/src/schema.ts` containing
    `import {\n  z\n} from "zod";`
    → `check-purity.sh` prints `PASS: purity ...` rc=0 (npm dep in a "pure" package missed).
  - Multi-line `export { ... } from "..."` is missed identically.
- **Failure scenario:** this is not an exotic attacker trick — **Biome itself will reformat
  any import line > 100 chars into multi-line form** (`lineWidth: 100` in `biome.json`), and
  `organizeImports` merges/sorts clauses. Real code in Epics 2–7 will therefore routinely
  have imports these gates cannot see. The AC4/AC5 enforcement silently degrades exactly as
  the codebase grows — precisely the defect class these gates were commissioned to prevent.
- **Fix:** normalize the source before extraction — strip comments/strings (see BH-2) and
  collapse whitespace, or run the clause regex over a whitespace-folded copy while mapping
  offsets, or (best) stop regexing and parse with the TypeScript compiler API (already a
  devDependency) via `ts.createSourceFile` + `forEachChild` for
  `ImportDeclaration`/`ExportDeclaration`/`CallExpression(require|import)`.

### BH-2 — Medium: same regex matches import-like text inside comments and string literals (false positives, fail-closed)

- **File:** `scripts/gates/lib/scan.mjs:68-69` (`collectSpecifiers`)
- **Evidence (collector-level, gate behavior identical since it consumes the collector):**
  input file containing only
  `// import { x } from "@forgetfuldrinker/domain/src/internal/commented-out";`,
  a string literal `'import { a } from "@forgetfuldrinker/domain/src/internal/in-a-string"'`,
  and a block comment with `require("...in-block-comment")`
  returns all three as "specifiers".
- **Failure scenario:** a doc comment in `packages/domain` such as
  `// never do this: import { z } from "zod" here` makes the purity gate fail on clean code;
  a code example string literal does the same. Fail-closed, so CI gets red-herring blocks
  and developers learn to distrust/route around the gate. Combined with BH-1 the gate is
  simultaneously too blind and too jumpy because it operates on raw text with no lexical
  awareness.
- **Fix:** same as BH-1 — strip comments and string literals lexically first, or use the TS
  parser. One fix resolves BH-1 + BH-2.

### BH-3 — Low: purity gate scans only `packages/<pkg>/src`, not the whole package

- **File:** `scripts/gates/lib/check-purity.mjs:13-31`
- **Failure:** a TS/JS file anywhere else in `packages/domain` (e.g. `tools/gen.ts`,
  `scripts/x.mjs`) importing npm/cross-package modules is invisible — the AC5 claim "the
  package imports nothing outside itself" holds only for `src/`. Runtime surface is src-only
  (exports map + `rootDir`), so impact is limited to tooling/utility files sneaking deps in.
- **Fix:** walk `packages/<pkg>` (with the existing SKIP_DIRS) instead of only `src/`, keeping
  the containment root at the package dir as it already is.

### BH-4 — Low: tsconfig-extends check is a substring test; resolution/existence never validated

- **File:** `scripts/gates/lib/check-consistency.mjs:21-24`
- **Failure:** `extends: "@forgetfuldrinker/config-typescript/does-not-exist.json"` passes the
  gate (string contains the scope) but bombs `tsc` with TS6053; conversely nothing verifies
  the referenced base file actually exists in `config-typescript`. Backstop: the turbo
  `typecheck` task would fail, so this is a naming-quality issue in the gate, not an
  unguarded hole.
- **Fix:** after the string check, resolve the specifier against
  `packages/config-typescript/` and assert the file exists.

### BH-5 — Low: single-lint-stack checks are one-level-deep and miss the target root itself

- **File:** `scripts/gates/lib/check-consistency.mjs:88-112`
- **Failure:** nested `biome.json`/`biome.jsonc` and ESLint remnants are only detected at
  exactly `apps/<dir>/` and `packages/<dir>/` (one level). An `eslint.config.mjs` at the
  *target root* (the most natural place to scaffold one) or `packages/x/sub/biome.json`
  evades the "Biome is the single linting stack" rule entirely.
- **Fix:** check the root too, and either walk recursively (with SKIP_DIRS) or reuse
  `walkSources`-style enumeration for config filenames.

### BH-6 — Low (informational): `minimumReleaseAgeExclude` is inert dead config today

- **File:** `pnpm-workspace.yaml:9-20`
- **Verified:** `pnpm config get minimum-release-age` → `undefined`; no `minimumReleaseAge`
  in the workspace yaml or lockfile `settings:`. The 11-entry exclusion list only takes
  effect when `minimumReleaseAge` is set; as committed it does nothing. `docs/monorepo.md:116-119`
  and the dev record both flag it as interim-for-1.5, so this is documented forward-prep,
  not an error — but anyone reading the file could reasonably assume a release-age ratchet
  exists when none does.
- **Fix (1.5 or comment tweak now):** either set the age now or annotate the block "NO-OP
  until `minimumReleaseAge` is set in Story 1.5".

### BH-7 — Low: absolute-path and template-literal specifiers are invisible to both specifier gates

- **File:** `scripts/gates/lib/scan.mjs:64-71` + `check-import-boundaries.mjs:23-38`
- **Failure:** `import x from "/tmp/worktrees/.../packages/domain/src/index"` is neither
  `.`-prefixed nor `@forgetfuldrinker/`-prefixed → silently accepted by the boundary gate;
  ``await import(`./${x}`)`` / backtick imports use `` ` `` quotes, which the `"[^"']+"`
  capture never matches. Absolute imports are practically dead-on-arrival (non-portable,
  Metro/tsc choke), and template imports are inherently dynamic — so impact is low — but the
  gates' docstrings claim coverage they don't have.
- **Fix:** document as known limitation, or treat absolute-path specifiers in the boundary
  gate as violations (non-portable regardless), or resolve via the BH-1 parser fix.

### BH-8 — Low (forward-compat): `ui-native` tsconfig extends the DOM-less, jsx-less `base.json`

- **Files:** `packages/ui-native/tsconfig.json:1`, `packages/config-typescript/react-native.json:1-7`
- **Failure:** the package whose entire purpose is RN components (AD-8, Epic 2 onward) extends
  a base with no `jsx` and `lib: ["ES2022"]`; the first `.tsx` component lands → typecheck
  fails until someone discovers they must switch to `react-native.json`. The consistency gate
  accepts *any* `config-typescript` base, so nothing flags it. `react-native.json` exists but
  is currently referenced by nothing (Epic 2 trap, documented nowhere in the package).
- **Fix:** extend `react-native.json` in `ui-native` (and `apps/mobile` already composes via
  expo base), or add a comment/`docs/monorepo.md` note that RN-component packages must extend
  `react-native.json`.

---

## Checked and cleared (non-issues)

- **All 6 gates pass on the real repo** (ran each wrapper directly; all `PASS`, rc=0).
- **Non-vacuity**: `test-gates-hardness.sh` green; every gate fails on an empty target root
  by construction (`pkgs.length === 0` guards) and empirically.
- **Cycle detection** (`check-circular-deps.mjs`): exercised against a synthetic graph with
  a 3-cycle, a 2-cycle, and a self-loop — all three cycles found, named, and deduped by
  canonical rotation; rc=1. DFS visited-set logic (`-1` tombstone) is correct; no missed-back-edge
  case reproduced.
- **Workspace-protocol gate**: `workspace:^` in `peerDependencies` correctly rejected;
  non-workspace spec for an internal name correctly rejected (fixture + synthetic).
- **No injection/TOCTOU surface in gates**: gates are strictly read-only (`fs.readFileSync`,
  `readdirSync`, `JSON.parse`); the target root comes from `argv[2]`/quoted bash var and is
  only used for reads; no writes, no shell-out, no eval of scanned content, no regex with
  catastrophic backtracking. Unparseable manifest = uncaught throw = non-zero exit =
  fail-closed (cosmetically ugly stack trace instead of a named violation — noted, not
  reported as a finding).
- **Containment checks** (`path.resolve` + `startsWith(pkgRoot + path.sep)`) are prefix-safe;
  `../` escapes and `../../domain/src/index`-style imports correctly flagged (fixtures green).
- **Specifier extraction — single-line forms**: static, side-effect, `require()`, and
  dynamic `import()` specifiers with `'`/`"` quotes all captured (verified).
- **`readJsonc`**: `//` comments (incl. after-URL `https://` pitfalls) and trailing commas
  handled correctly for realistic tsconfig content (verified with probes); the
  `"extends": "base"// comment` no-space corner throws → fail-closed "unparseable" in the
  consistency gate (acceptable direction).
- **Biome config is live, not dead**: probed `biome check` with the root config —
  `noExplicitAny`, `noDebugger`, organizeImports and formatter all fire (rc=1). The earlier
  stdin oddity (empty diff via `--stdin-file-path`) is a Biome stdin display artifact, not a
  config problem. `lines 68: "preset": "recommended"` is a valid Biome 2.5 key.
- **Turbo pipeline genuinely executes**: `pnpm typecheck/test/build/lint` each 6–7/6–7
  successful; forced (`--force`) typecheck+test re-ran 0-cached and passed; repeat run is
  `FULL TURBO` (cache works). Task graph `^build` respected.
- **Frozen lockfile**: `test-frozen-lockfile.sh` ran a clean-copy `pnpm install
  --frozen-lockfile` → PASS, lockfile hash unchanged, `tsc` delivered. (Took real install
  time; not vacuous.)
- **`node --test` discovers `.ts` on Node 24.18.0** (ran in `packages/domain`: 1 test
  found and passed — no vacuous-zero-tests pass).
- **Lockfile top-level structure** (only area reviewed, per instructions): `lockfileVersion
  9.0`, importers for `.`, `apps/mobile`, all 6 packages; exact pins in root manifest match
  lockfile specifiers one-to-one (typescript 7.0.2, turbo 2.10.9, biome 2.5.7, drizzle-orm
  0.45.2, drizzle-kit 0.31.10, bmad-method 6.10.0); internal deps resolve as
  `link:../../packages/*` — correct pnpm strict layout.
- **esbuild `allowBuilds`**: esbuild binaries are linked and executable in
  `node_modules/.pnpm` (3 platform versions, bin runs) — the allowlist did its job.
- **Expo scaffold**: `apps/mobile/node_modules` populated with expo/react-native/etc.;
  `expo --version` → 57.0.14 CLI over `expo@57.0.12`; `expo-router/entry` + `@expo/metro-runtime`
  dependency requirement honored per dev record; `mobile:build` (`expo export`) ran and
  emitted `dist/export` during the turbo build (cached run shows `Exported: dist/export`).
- **Mobile tsconfig array-extends** loads: `mobile:typecheck` passes under Node 24 / TS 7.0.2,
  so `expo/tsconfig.base` + `@forgetfuldrinker/config-typescript/base.json` composition works
  under pnpm strict layout as designed.
- **`.gitignore`** covers `dist/`, `.turbo/`, `.expo/`, `node_modules` — turbo outputs won't
  pollute the tree (hardness test's `git status --porcelain` check also green).
- **Story-1.1 hardening diffs** (`[ -d .git ]` → `git rev-parse --git-dir`; HEAD==main →
  `refs/heads/main` existence) are correct worktree-awareness changes; full 1.1-adjacent
  test set (`test-repo-config.sh` etc.) green in this worktree.
- **Uniform scripts / naming / single biome / turbo wiring** gate (`check-consistency`) —
  verified against both fixtures and the repo; all 7 requirement arms enforced, none duplicate.
- **No dependency-hygiene problems**: no unused deps (even `@expo/metro-runtime` is justified
  by the `expo-router/entry` import graph); placement decisions (drizzle at root, `@types/node`
  at root only) are deliberate, documented, and backed by resolution-walking.
- **PT docs/purity carve-out** (`node:` builtins) is codified consistently between gate
  implementation, docs, and tests.

## Areas where nothing was found (explicit zero-findings so nothing reads as unexamined)

- Bash wrappers (`scripts/gates/check-*.sh`, `scripts/check-all.sh`, `scripts/tests/lib/expect.sh`):
  quoting correct, no injection sinks, no glob hazards, rc-accumulation logic sound.
- `turbo.json`: tasks/deps/outputs sane for a source-first workspace; no dead tasks.
- `biome.json` excludes: complete against the generated-tree inventory.
- Fixture trees: violations are genuinely planted and each expected needle is genuinely
  produced by the corresponding gate (all 8 ATDD tests green on rerun, not tautological —
  e.g. negative-arm fixtures fail with the planted needles when run by hand).
- Expo/RN/babel/metro config: standard SDK-57 pnpm-monorepo shape; matches dev-record claims.

## Summary

8 findings: 1 High, 1 Medium, 5 Low, 1 informational-Low. The High (BH-1) and Medium (BH-2)
share one root cause — regex-based specifier extraction over raw text — and one fix
(comment/string stripping + multi-line support, or TS-API parsing) clears both. Everything
empirically verifiable in the dev record's green claims reproduced.
