# Edge Case Hunter Review — Story 1.2 (Monorepo Skeleton & Hygiene Gates)

Scope: diff `c224968..HEAD` on branch `agent/E1-S2`, focusing on `scripts/gates/**` and `scripts/tests/**`.
Method: every branching path and boundary condition walked; each suspected edge was probed empirically against crafted scratch trees in `/tmp/ec-*` using the real gate scripts. No repo files were modified.

All gate exit-code behavior below was verified on Node v24.18.0 / bash, Linux.

---

## Findings

### EC-1 — HIGH — Multiline and whitespace-free import/export specifiers evade all three scanning gates

**File:** `scripts/gates/lib/scan.mjs:65-67` (regex), consumed by `check-import-boundaries.mjs:23`, `check-purity.mjs:24`

**Triggering input (any of):**
```ts
import {
  thing,
} from "@forgetfuldrinker/domain/src/internal";   // deep cross-package import, multiline
import{a}from"../../escape";                        // whitespace-free relative escape
export {
  bar,
} from "zod";                                       // multiline export-from npm dep in packages/domain
```
All are valid TS/JS. The char class `[^;'"()\n]*?` in the optional `…from…` group cannot cross `\n`, and the group requires `\s` before `from`, so the alternation fails and the specifier is never collected.

**Verified behavior:** crafted trees under `/tmp/ec-ib` and `/tmp/ec-purity`:
- `check-import-boundaries.sh` → `rc=0 PASS` with a multiline deep subpath import present.
- `check-import-boundaries.sh` → `rc=0 PASS` with `import{a}from"@forgetfuldrinker/domain/src/internal"` present.
- `check-purity.sh` → `rc=0 PASS` with a multiline `import { z } from "zod"` inside `packages/domain/src`.

This is not exotic: the root `biome.json` sets `lineWidth: 100` with organize-imports on, so the project's own formatter will wrap any import longer than 100 chars into exactly the multiline shape that bypasses the gates. A >100-char violating import, once formatted, becomes undetectable.

**Fix:** replace the regex scanner with a parser-backed or line-oriented-two-pass approach. Minimum viable hardening: strip comments, then match `/\b(?:import|export)\b[\s\S]*?\bfrom\s*["']([^"']+)["']/` per statement, or use `@babel/parser`/`typescript` compiler AST (typescript is already a root devDep). Also accept zero-whitespace forms (`import{a}from"x"`).

---

### EC-2 — HIGH — Comments containing import-like text produce false violations (clean code blocked)

**File:** `scripts/gates/lib/scan.mjs:65-67`

**Triggering input:** inside any scanned source file:
```ts
// note: never do import { x } from "@forgetfuldrinker/domain/src/internal";
/* import{ d } from "../../also-escape"; */
```

**Verified behavior:** `/tmp/ec-ib` with only the line comment above in `packages/ui-native/src/comment.ts`:
`check-import-boundaries.sh` → `rc=1`, `VIOLATION: ... deep cross-package import "@forgetfuldrinker/domain/src/internal"`. The gate fails a clean repo. The lexer has no string/comment awareness in either direction (EC-1 = under-match, EC-2 = over-match).

**Fix:** same as EC-1 — scan with comment/string stripping or a real parser. Until then the gate cannot coexist with documentation comments that quote import statements.

---

### EC-3 — MED — Purity gate scans only `src/`; imports elsewhere in the package are unchecked

**File:** `scripts/gates/lib/check-purity.mjs:12-22` (`walkSources(srcDir)` rooted at `packages/<pkg>/src`)

**Triggering input:** `packages/domain/tool.ts` (or `packages/domain/scripts/x.ts`, `packages/domain/index.ts` beside `src/`):
```ts
import { z } from "zod";
```

**Verified behavior:** `/tmp/ec-purity`: `rc=0 PASS`. The gate header says "packages/domain and packages/validation import NOTHING outside themselves", but only `src/` is walked. Non-`src` files are still shipped in the workspace package and are reachable (e.g. via root-relative tooling); a purity escape placed outside `src/` is invisible. Same structural gap means `node:` builtins being "allowed" is also only actually checked inside `src/`.

**Fix:** walk `packages/<pkg>` (with `walkSources`, already skips node_modules/dist/etc.), keeping the containment root at the package root.

---

### EC-4 — MED — `readJsonc` corrupts valid JSONC: false "extends chain" violations and silent string mutation

**File:** `scripts/gates/lib/scan.mjs:17-23`, consumed by `check-consistency.mjs:14-18`

**Triggering inputs (all valid JSONC per the tsconfig spec):**
```jsonc
{"extends": "@forgetfuldrinker/config-typescript/base.json"// comment
}
```
```jsonc
{
  // use the "base" config from config-typescript
  "extends": "@forgetfuldrinker/config-typescript/base.json"
}
```
1. The line-comment regex `/(^|[^:"'])\/\/[^\n"]*/g` has no `m` flag and refuses `//` preceded by `"` or `:` — so `"..."//comment` keeps the comment and JSON.parse throws; a comment containing a `"` truncates at the quote and throws.
2. The trailing-comma regex `/,(\s*[}\]])/g` rewrites inside string literals: `"src,]"` → `"src]"` (verified: silent corruption, parseable output).

**Verified behavior:** probe harness: case 1 → `PARSE-ERROR`; case 2 → `PARSE-ERROR`; through the gate, both produce `VIOLATION: consistency: packages/domain/tsconfig.json: extends chain does not include @forgetfuldrinker/config-typescript base` (rc=1) for files that legitimately extend the base. The `https://` URL case survives only by accident of the `:` guard.

**Fix:** parse JSONC properly — e.g. strip comments with a small state machine tracking in-string/in-comment, or reuse the already-installed `typescript` package's `ts.parseConfigFileText`. Do not regex-strip.

---

### EC-5 — MED — tsconfig `extends` check: substring match passes impostors; indirect chains falsely fail

**File:** `scripts/gates/lib/check-consistency.mjs:20-25`

**Triggering inputs:**
- `{"extends": "@forgetfuldrinker/config-typescript-evil/base.json"}` — contains the expected substring.
- Two-hop chain: `tsconfig.json` → `{"extends": "./tsconfig.base.json"}` where `tsconfig.base.json` extends `@forgetfuldrinker/config-typescript/base.json` (valid TS resolution).

**Verified behavior:** impostor suffix package → `rc=0 PASS` (should fail). Two-hop chain → `rc=1` false violation ("extends chain does not include …").

**Fix:** compare parsed identity, not substring — normalize each `extends` entry (strip trailing `.json` path, match `@forgetfuldrinker/config-typescript` exactly as the package segment), and document/enforce that the extends line must name the package directly (or implement chain resolution with cycle guard).

---

### EC-6 — MED — Relative target-root breaks path containment in import-boundaries and purity

**File:** `scripts/gates/lib/check-import-boundaries.mjs:33-36`, `check-purity.mjs:21,33-34` (pkg paths built from unresolved `process.argv[2]`, while imports are `path.resolve`d to absolute)

**Triggering input:** `bash scripts/gates/check-import-boundaries.sh .` (docs/monorepo.md:61 invites `<gate>.sh [target-root]` without requiring an absolute path).

**Verified behavior:** on the real repo: 5 false `relative import escapes package root: "./index.ts"` violations (import-boundaries) and 10 false violations (purity — including `node:test` imports mislabeled as escapes); both `rc=1`. Every relative specifier fails `resolved.startsWith(pkg.absDir + path.sep)` because one side is relative and the other absolute. Fail-closed, but the gates' verdict depends on the caller's path form.

**Fix:** normalize once at gate entry: `const root = path.resolve(process.argv[2])` (and in `check-skeleton-shape.mjs` / all gates for symmetry).

---

### EC-7 — MED — Skeleton shape: nested-lockfile and forbidden-dir checks are one level deep / blacklist-only

**File:** `scripts/gates/lib/check-skeleton-shape.mjs:33-51`

**Triggering inputs (all verified `rc=0 PASS`):**
- `packages/domain/sub/pnpm-lock.yaml` (lockfile two levels down).
- `apps/mobile/tools/pnpm-lock.yaml`.
- Root `yarn.lock` or `package-lock.json` (rival package-manager lockfiles, unchecked anywhere).
- `apps/admin/` (any unexpected dir other than the two blacklisted names `apps/web`, `convex/`).

**Fix:** walk recursively (respecting SKIP_DIRS) for `pnpm-lock.yaml`; flag non-root `yarn.lock`/`package-lock.json`; consider allowlisting top-level dirs rather than blacklisting `apps/web`/`convex` (or at least flag any `apps/*` entry other than `mobile`).

---

### EC-8 — MED — ESLint/Biome remnant sweep misses root-level configs, deeper nesting, and config-file variants

**File:** `scripts/gates/lib/check-consistency.mjs:85-117`

**Triggering inputs (all verified `rc=0 PASS`):**
- `<root>/eslint.config.mjs` (root-level; loops only scan `apps/*` and `packages/*` children).
- `packages/domain/eslint.config.ts`, `.eslintrc.cjs`, `.eslintrc.yaml`/`.yml` (variants not in the hardcoded list).
- `packages/domain/nested/biome.json` (biome check only looks at package root, one level).

**Fix:** run the remnant sweep from the repo root recursively with the same SKIP_DIRS as `walkSources`, and match by pattern (`eslint.config.*`, `.eslintrc*`, `biome.json[c]` excluding the root one).

---

### EC-9 — MED — `file:`/`link:` aliased references to internal packages bypass the workspace-protocol gate

**File:** `scripts/gates/lib/check-workspace-protocol.mjs:18-34`

**Triggering input:** `"dependencies": { "sneaky-alias": "file:../domain" }` or `"link:../domain"` in any workspace package — the dep *name* is not in `internalNames`, so neither branch fires.

**Verified behavior:** both forms → `rc=0 PASS`. The gate only reasons about dep *names*; a path-based reference into a sibling workspace package installs/links it without `workspace:*`, defeating the protocol invariant (and the purity graph, since `check-circular-deps` also keys off names + `workspace:` specs only — a `file:`-linked cycle is invisible to AC3 too).

**Fix:** flag any `file:`/`link:`/`portal:` spec whose (normalized, `path.resolve`d) target lands inside another workspace package dir; optionally ban `link:`/`file:` specs outright.

---

### EC-10 — LOW — Trailing-slash deep subpath `@forgetfuldrinker/<pkg>/` not flagged

**File:** `scripts/gates/lib/check-import-boundaries.mjs:25`

**Triggering input:** `import { t } from "@forgetfuldrinker/domain/";` — regex `/^@forgetfuldrinker\/[^/]+\/.+/` requires ≥1 char after the slash.

**Verified behavior:** `rc=0 PASS`. (Node resolution would fail at runtime, so exploitability is nil, but the gate's defined boundary "public entry point only" includes exactly-as-written specifiers; `@forgetfuldrinker/domain/` is not the bare specifier.)

**Fix:** `/^@forgetfuldrinker\/[^/]+\//` (drop the `.+`, bare option), or normalize the specifier before matching.

---

### EC-11 — LOW — Dangling `workspace:*` to a nonexistent package passes

**File:** `scripts/gates/lib/check-workspace-protocol.mjs:22-28`

**Triggering input:** `"@forgetfuldrinker/nonexistent": "workspace:*"` → `rc=0 PASS` (verified). `pnpm install` will fail later, but AC2's intent ("internal deps use workspace:*") implies workspace refs should resolve.

**Fix:** in the `spec === "workspace:*"` branch, also require `internalNames.has(dep)`.

---

### EC-12 — LOW — Template-literal specifiers for static `import()`/`require()` are invisible

**File:** `scripts/gates/lib/scan.mjs:65-67`

**Triggering input:** `` await import(`../../escape`); `` / `` require(`x`); `` → collected specifiers `[]` (verified). Fully static template literals resolve statically at runtime but bypass boundaries/purity.

**Fix:** extend the scanner to backticks for the `import(`/`require(` arms, or flag backtick dynamic imports outright (dynamic specifiers should be rare in this codebase).

---

### EC-13 — LOW — `.nvmrc`/`.node-version` reject the canonical nvm `v24.x` form

**File:** `scripts/gates/lib/check-skeleton-shape.mjs:83-85`

**Triggering input:** `.nvmrc` containing `v24.18.0` (nvm's canonical written form; `nvm use` accepts both) → verified `VIOLATION: shape: .nvmrc: must declare Node 24 Active LTS, found "v24.18.0"`.

**Fix:** strip a leading `v` before the `startsWith("24")` check.

---

### EC-14 — LOW — Malformed manifest / non-string dep values crash gates with raw stack traces

**File:** `scripts/gates/lib/scan.mjs:13` (`JSON.parse` unguarded), `check-workspace-protocol.mjs:22` (`spec.startsWith` on non-string)

**Triggering inputs (verified):** `package.json` = `{invalid` → SyntaxError stack trace; `"dependencies": {"foo": 123}` → `TypeError: spec.startsWith is not a function`. Both exit `rc=1` (fail-closed: vacuity/hardness tests still hold), but the crash is unattributed to the gate or file, and `check-consistency`'s `readJson(turboPath)` (line 124) has the same gap.

**Fix:** wrap `readJson` per file and report `VIOLATION: <gate>: <path>: unparseable JSON`; coerce/guard dep spec values (`typeof spec === "string"`).

---

### EC-15 — LOW — Duplicate workspace package names silently collapse the dep graph (circular-deps)

**File:** `scripts/gates/lib/check-circular-deps.mjs:26` (`graph.set(pkg.name, …)` overwrite); no gate asserts name uniqueness.

**Triggering input:** two workspace dirs with the same `name` (reachable today via a second `apps/*` dir named `"mobile"` — consistency requires apps to be named exactly `mobile`, so the duplicate *passes*. Verified: gate exits `rc=0` with duplicate names present). The later package's edges replace the earlier one's; a cycle routed through the shadowed manifest disappears from the graph.

**Fix:** detect duplicate names in `workspacePackages` consumers (or centrally) and emit a violation; make `graph.set` an error on collision.

---

### EC-16 — LOW — Purity gate passes vacuously when both `src/` dirs exist but contain no sources

**File:** `scripts/gates/lib/check-purity.mjs:20-22, 41-44` — `scanned` flips on directory *existence*, not on finding any file.

**Triggering input:** `packages/domain/src/` and `packages/validation/src/` present but empty → verified `rc=0 PASS`. Compare import-boundaries, which has a `filesScanned === 0` guard (line 42-43); purity lacks the equivalent.

**Fix:** count walked files and require ≥1 (mirror the import-boundaries vacuity guard).

---

### EC-17 — LOW — Test-harness portability traps (macOS/GNU-vs-BSD) and clean-copy semantics

**Files:** `scripts/tests/test-gates-hardness.sh:21,25` (`date +%s%N` — unsupported on macOS BSD date; `%N` prints literally and the arithmetic expansion aborts the script), `test-frozen-lockfile.sh:14` (`sha256sum` and GNU tar `--null --files-from` are GNU/Linux-only; macOS has `shasum -a 256` / BSD tar).

Also noted, semantics per the comment are as-intended but worth recording: `git ls-files -co --exclude-standard` includes *untracked, non-ignored* files, so a contributor's local uncommitted-but-valid files can change this test's verdict machine-to-machine; in a linked worktree (exactly how this branch is developed) `ls-files -o` sees the worktree's untracked files, not the main checkout's.

**Fix:** use `node -e 'console.log(Date.now())'` for ms timing (node is guaranteed present), `shasum -a 256` fallback, and `tar` file-list via `-T -` without `--null` (repo paths contain no newlines; `git ls-files -z` could be dropped for plain newline output with a guard).

---

## Boundaries checked and cleared (handled correctly)

- **Circular-deps:** self-cycle (`a → a`) detected and named — verified rc=1. 3-node cycle `a → b → c → a` detected, named in order. Two disjoint 2-node cycles each reported exactly once; canonical-rotation dedup works (no double-report of `a→b→a` from both entry points). Disconnected nodes don't produce noise. `peerDependencies`/`optionalDependencies` are scanned (DEP_SECTIONS covers all four).
- **Workspace protocol:** `workspace:^`/`workspace:~` flagged (exact-match on `workspace:*`). `file:../a` under the *internal package name* is flagged via `internalNames`. Empty-dept manifests pass cleanly.
- **Containment prefix safety:** sibling dirs with shared prefixes (`packages/domain` vs `packages/domain-ext`) cannot false-match because checks use `pkgRoot + path.sep` (both import-boundaries and purity). Exact-root equality allowed.
- **Purity `node:` allowance:** `node:test`, `node:assert/strict`, and slash-subpaths (`node:fs/promises`) all pass in `src/` — by design per gate header (plain-Node testability), and the relative-resolution fallback lands inside the package so no false escape fires.
- **Purity missing-dir guards:** missing `packages/domain/src` → violation named; both missing → distinct "vacuous" violation. Self-import via bare package name is treated as external (strict, consistent with gate wording).
- **Vacuity guards:** all six gates fail on an empty target root (verified via the hardness test logic and directly). import-boundaries additionally guards `filesScanned === 0`.
- **readJsonc URL string:** `"see https://example.com/x"` survives stripping (verified) — the `:` exclusion guard happens to cover scheme `//`.
- **Consistency:** naming mismatch vs dirname flagged for packages; apps forced to `mobile`; `config-typescript` correctly exempt from non-`lint` script requirements and tsconfig-extends; empty-string script values flagged (falsy check); missing root `biome.json`/`turbo.json` flagged; turbo `tasks.build` requires `^build` dep and non-empty `outputs`.
- **Import-boundaries:** single-file relative escapes (`../`, `./../../`) normalized by `path.resolve` and caught; planted fixture escapes and deep imports named (test suite passes); bare `@forgetfuldrinker/domain` and `@forgetfuldrinker/design-tokens` public entries green.
- **Shape pins:** exact-value comparison incl. `engines.node`, `packageManager`, typescript/drizzle pins; tampered `^7.0.2` caught by fixture test. `.nvmrc` bare `24` forms pass.
- **Test harness (`expect.sh`):** `GATE_MISSING` short-circuit semantics correct (accumulates failures without set -e pitfalls); `grep -qF --` fixed-string needles used throughout (no regex injection); `mktemp -d` + `trap … EXIT` correct in all four tmp-using tests; `git ls-files -co --exclude-standard | tar` pipeline failure is caught by the `if … else` covering both producers.
- **check-all.sh:** runs every gate then every test, aggregates rc without `set -e` aborting the sweep; PASS/FAIL banner routed correctly.
- **Gates on the real repo:** all six green when invoked with the repo's absolute root (as `check-all.sh` does) — verified; the EC-6 failure mode only triggers on caller-supplied relative roots.

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| HIGH | 2 | EC-1, EC-2 |
| MED | 7 | EC-3, EC-4, EC-5, EC-6, EC-7, EC-8, EC-9 |
| LOW | 8 | EC-10 … EC-17 |
