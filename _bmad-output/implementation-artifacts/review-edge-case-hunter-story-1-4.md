# Review — Edge Case Hunter — Story 1.4 (CI/CD & release machinery)

Date: 2026-08-12 · Layer: edge-case-hunter · Target: unified diff `/tmp/story-1-4-review.diff`
(baseline `31acf5d`, branch `agent/E1-S4`, worktree `/workspace/.worktrees/agent-E1-S4`) —
read-only review; no files executed (test-ci-behavior.sh intentionally not run).

Method: exhaustive branch/boundary walk of every diff hunk; only unhandled paths reported
(handled paths discarded silently). Reference-file checks performed read-only in the worktree
(scan.mjs, expect.sh, check-no-secrets.sh, .gitignore, fixtures, lockfile) and with local
`jq`/`node` reproductions only. Deletion check (Step 4): the removed lockfile entries
(esbuild 0.18.20 tree, uuid 7.0.3, js-yaml 4.3.0, brace-expansion 5.0.8) are replaced by
pinned overrides in pnpm-workspace.yaml — intentional, re-established; no deletion findings.

## Findings

### EC-1 — HIGH — scheduled-security report job has no repository context for `gh`

- **Boundary:** `gh issue list/create/comment` invoked in a job with **no `actions/checkout`
  step** and no `GH_REPO` env / `-R` flag. `gh` cannot infer the target repository outside a
  git working tree → the report step fails, so the tracking issue is never created even when
  a sweep legitimately fails (the workflow's own contract: "a red sweep is never silent").
- **Evidence:** `.github/workflows/scheduled-security.yml:83-94` — the `report` job's only
  `env` is `GH_TOKEN`; the file's two `checkout` steps (lines 20, 48) belong to other jobs.
- **Required fix:** add `env: GH_REPO: ${{ github.repository }}` (or pass `-R
  "$GITHUB_REPOSITORY"` to every `gh` call), or check out with `persist-credentials: false`.

### EC-2 — HIGH — issue dedupe: empty search result parses as the literal string "null"

- **Boundary:** on the **first-ever** failure, `gh issue list ... --json number` yields `[]`;
  `--jq '.[0].number'` evaluates `null | .number` → prints the 4-character string `null`
  (verified locally: `echo '[]' | jq '.[0].number'` → `null`, rc 0). `[ -n "$existing" ]`
  is then true → `gh issue comment "null"` fails under `set -euo pipefail` → the step dies
  before `gh issue create` runs → no tracking issue on exactly the first (most likely) red.
- **Evidence:** `.github/workflows/scheduled-security.yml:83` (jq expression),
  `:91` (`gh issue comment "$existing"`).
- **Required fix:** `--jq '.[0].number // empty'` (or `grep -E '^[0-9]+$'` guard).

### EC-3 — HIGH — Semgrep CI scan false-fires on the repo's own tracked fixtures/tests

- **Boundary:** `semgrep scan --config .semgrep.yml --error apps packages scripts` walks all
  of `scripts/`, and the generic-language rule `tfd-no-inline-credential-url`
  (`scheme://user:pass@host` regex) matches literal planted secrets in **tracked** files
  inside `scripts/`: `scripts/tests/test-credential-channel.sh:65`,
  `scripts/tests/fixtures/secrets-gitconfig:2`,
  `scripts/tests/fixtures/secrets-gitconfig-evil:7` (all `git ls-files`-confirmed, none
  gitignored). The ruleset's own header claims fixtures "are excluded by scan-target
  selection in ci.yml" — false: fixtures live under the scanned `scripts` target. Result:
  the Semgrep job is red on a trivial clean PR, violating AC4 ("runs and passes on the
  clean PR") and falsifying the recorded green claim.
- **Evidence:** `.github/workflows/ci.yml` semgrep step (scan targets);
  `.semgrep.yml:13-21` (generic regex); matched-content grep above.
- **Required fix:** exclude planted trees, e.g. `--exclude scripts/tests` on the invocation
  (or `paths: exclude:` in `.semgrep.yml`), and correct the ruleset comment.

### EC-4 — HIGH — network-ban global-usage detector loses matches across files (regex lastIndex)

- **Boundary:** `BANNED_GLOBALS` regexes are module-scope objects with the `/g` flag, reused
  across every scanned file via `re.test(masked)`. After a match, RegExp `lastIndex` persists;
  the next file is searched **from the previous match position**: an occurrence at an earlier
  offset (or any occurrence in a shorter file) is silently missed and `lastIndex` resets to 0
  on the miss, so detection alternates depending on `readdir` order. Reproduced with Node:
  `test(longFileWithFetchLate)=true` then `test("fetch()")=false`. A banned `fetch(` in one
  app file can false-green another → gate is non-deterministic and bypassable by file layout.
- **Evidence:** `scripts/gates/lib/check-network-ban.mjs` (`const BANNED_GLOBALS = [{ re:
  /\bfetch\s*\(/g, ... }, ...]` then `if (re.test(masked))` inside the per-file loop).
- **Required fix:** drop the `g` flag (boolean test only), or set `re.lastIndex = 0` before
  each `test`, or construct per-fresh regexes.

### EC-5 — MEDIUM — unprefixed Node builtin import specifiers bypass both ban layers

- **Boundary:** the banned specifier sets contain only `node:`-prefixed builtins
  (`node:http`, `node:https`, `node:net`, `node:dgram`) plus package names. Node resolves the
  same builtins unprefixed: `import { request } from "https"`, `require("net")`,
  `require("dgram")`, `import("tls")` all produce real network code in app scope and match
  neither the AST gate nor the Biome `noRestrictedImports` `paths` map. (`node:tls`/`tls` are
  absent from every list entirely.)
- **Evidence:** `scripts/gates/lib/check-network-ban.mjs` `BANNED_IMPORTS`;
  `biome.json` overrides `noRestrictedImports.options.paths` (10 entries, no unprefixed
  builtin, no `tls`).
- **Required fix:** extend both lists with unprefixed `http`,`https`,`net`,`dgram` (and
  decide `tls`/`node:tls`), plus fixture plants proving each form is named.

### EC-6 — MEDIUM — JSX/TSX text children are not strings: masked-code scan false-positives

- **Boundary:** the tokenizer masks only `'...'`/`"..."`/`` `...` `` literals and comments.
  JSX text children (`<Text>press fetch(x) to retry</Text>`) remain in the masked code copy,
  so the `\bfetch\s*\(` detector fires on display text in legitimate app screens — precisely
  the false-positive class risk R-005 was mitigating (only comments/string literals are
  fixture-protected, not JSX text).
- **Evidence:** `scripts/gates/lib/scan.mjs` `tokenize()` (no JSX-text state) consumed via
  `maskedSource` in `check-network-ban.mjs` global-usage channel; no clean fixture contains
  JSX text mentioning banned constructs.
- **Required fix:** extend the tokenizer with a JSX-text (or `.tsx` heuristic) string state,
  or constrain global detectors away from JSX children; add a green JSX-text fixture.

### EC-7 — MEDIUM — reference/alias forms bypass the global-usage ban

- **Boundary:** only call-syntactic forms are banned (`fetch(`, `new XMLHttpRequest(`,
  `new WebSocket(`). A two-line alias defeats the gate in app code: `const f = fetch;
  f("https://…")`, `const W = WebSocket; new W(…)`, `const { XMLHttpRequest } = globalThis`,
  `Reflect.construct(...)`. No fixture plants any alias form, so nothing guards against it.
  (The analogous dynamic-interpolated specifier bypass is a documented limitation; the
  alias bypass is undocumented.)
- **Evidence:** `check-network-ban.mjs` `BANNED_GLOBALS` regexes;
  `scripts/tests/test-network-ban.sh` plant set (call forms only).
- **Required fix:** either detect bare-identifier references of `fetch`/`XMLHttpRequest`/
  `WebSocket` outside import/call positions, or record the alias bypass as an explicit
  documented limitation next to the template-interpolation one.

### EC-8 — MEDIUM — tripwire detects real routes only as directories, never as files

- **Boundary:** real-route detection is `for d in "$APP_DIR"/*/` + `[ -d "$d" ]`. Expo Router
  routes are also expressed as **files** (`app/log.tsx`, `app/settings.tsx` are valid
  routes). An app shell that outgrows the placeholder purely via file routes (the most
  natural Story-2.4 first step before the `(tabs)` group) keeps `real_routes=0` → tripwire
  stays green → the placeholder smoke remains the only flow while real routes exist — the
  exact stagnation the tripwire exists to forbid.
- **Evidence:** `scripts/gates/check-maestro-tripwire.sh:21-24` (directory glob only);
  real-flow branch only reached when a directory appears.
- **Required fix:** also treat non-special files under `apps/mobile/app/` (anything beyond
  `index.tsx`, `_layout.tsx`, `+html.tsx`, `+not-found.tsx`) as real routes; add a
  file-route fixture arm (stale → red).

### EC-9 — LOW — tripwire real-flow detection is depth-1 and filename-based

- **Boundary:** (a) `find "$MAESTRO_DIR" -maxdepth 1` — a real flow moved into a `.maestro/`
  sub-directory (a standard Maestro layout option) is invisible → false tripwire fire when
  flows are reorganized; (b) the only exclusion is the literal basename
  `placeholder-smoke.yaml`: a renamed copy `placeholder-smoke.yml` **counts as a real flow**
  → false green with the stale placeholder flow still the de-facto only flow.
- **Evidence:** `scripts/gates/check-maestro-tripwire.sh:42` (`-maxdepth 1`,
  `! -name 'placeholder-smoke.yaml'`).
- **Required fix:** recurse (`maxdepth` unbounded within `.maestro/`) and exclude the
  placeholder flow by both extensions (or by content marker), feeding both arms into
  `test-tripwire.sh`.

### EC-10 — MEDIUM — behavior probes: push/commit/PR-create failures silently skip a case

- **Boundary:** `run_case()` `return 1`s with **no `FAILURES` entry** for `git commit`,
  `git push -u origin`, and `gh pr create` failures; every case is guarded by a bare
  `if run_case; then … fi` with no else arm. Rejected push (403, flake, branch collision),
  or a pre-existing `gh` error, removes the case from the suite silently → the test can
  PASS with zero probes actually executed (violation of its own fail-loud/never-skip header
  contract, and of AC2/AC3 evidence).
- **Evidence:** `scripts/tests/test-ci-behavior.sh:101-113` (unguarded `return 1` paths)
  vs. `:128-131,144-148,158-162,167-169` (case blocks with no else-failure).
- **Required fix:** record `FAILURES+=("$case_name: <stage> failed")` on every early-return
  path inside `run_case` (or convert to explicit `|| FAILURES+=(...)` per stage).

### EC-11 — MEDIUM — behavior-probe cleanup: remote branch leaks when PR creation fails

- **Boundary:** `CLEANUPS+=(...)` is appended only **after** a successful `gh pr create`;
  the `git push -u origin $BRANCH` has already happened. Any PR-create failure (rate limit,
  validation, permissions) leaves `ci-probe/<stamp>-<case>` on origin forever → the
  "probe state cleaned up, repo never left dirty" invariant is violated, and stale branches
  pollute later probes.
- **Evidence:** `scripts/tests/test-ci-behavior.sh:106-110` (push → PR create → CLEANUPS
  registration order) and `cleanup()` (only CLEANUPS entries are remote-deleted).
- **Required fix:** register the cleanup entry (branch known; PR URL optional) immediately
  after a successful push, or remote-delete the branch on the `gh pr create` failure path.

### EC-12 — LOW — network-ban gate: missing target root exits as a violation, not an operational error

- **Boundary:** `process.chdir(targetRoot)` throws uncaught (`ENOENT … chdir`) before any
  validation → Node prints a stack trace and exits with code **1**, the documented
  VIOLATIONS code; the gate contract (exit 2 = operational error/vacuity) is only honored
  for the existing-but-empty-scope path (`scanned === 0`). CI and callers cannot distinguish
  "app code violates the ban" from "the target doesn't exist", and output lacks the gate name.
- **Evidence:** `scripts/gates/lib/check-network-ban.mjs` (`path.resolve(process.argv[2] ??
  ".")` → `process.chdir(targetRoot)` unguarded); gate invariants claim exit-2 semantics.
- **Required fix:** `[ -d "$1" ]` guard in `check-network-ban.sh` (exit 2, named), or
  try/catch around `chdir` mapping to exit 2 with an `ERROR:` line.

### EC-13 — LOW — release-gate static scan classifies steps by name keywords only

- **Boundary:** publish detection is `/publish/i` on the step's `name:` line and artifact
  detection is `/sbom|provenance|attest|upload/i`. A future publish-shaped step named
  without the word "publish" (e.g. `- name: EAS Submit`) silently escapes the gating
  assertion — the ordering proof erodes without any red. Conversely, nameless `uses:` steps
  never start a block in `src.split(/^\s*- name: /m)`, so any future un-named step merges
  into the previous block and is mis-classified by its predecessor's keywords. Multi-job
  layouts also break: a `needs.<check>`-style gate expression doesn't match the asserted
  `steps.gate.outputs.ok` regex.
- **Evidence:** `scripts/tests/test-release-gate.sh:46-59` (split + keyword regexes).
- **Required fix:** classify by command/content (`eas submit|eas update|app-store|publish`
  verb set over the whole block, including `run:`/`uses:` bodies) and assert every step has
  a name, or pin an explicit allowlist of publish-shaped step names.

### EC-14 — LOW — grep-forbid assertions are comment-blind (false-red on documented conventions)

- **Boundary:** `grep_forbid` patterns `pull_request_target`, `--auto`, and
  `\$\{\{[^}]*secrets\.` are applied to raw file text including comment lines. The repo's own
  convention favors in-file records — an explanatory comment such as
  `# pull_request_target forbidden by convention` or `# auto-merge (--auto) intentionally
  absent` inside any workflow trips the forbid → false red with the "needle" being the
  documentation itself. (Inverse casing/whitespace variants of actual violations, e.g. an
  indented `PULL_REQUEST_TARGET`, are equally outside the pattern.)
- **Evidence:** `scripts/tests/test-ci-structure.sh:44-46,76-79` (raw `grep -nE` over files).
- **Required fix:** strip comment lines before forbidding (or assert absence of the YAML
  *key* `pull_request_target:` / of `--auto` outside `#` regions).

### EC-15 — LOW — allowlist expiry divergence: `auditConfig.ignoreGhsas` has no expiry semantics

- **Boundary:** the docs and pnpm-workspace comment claim "BOTH entries expire 2026-09-12".
  The OSV half (`osv-scanner.toml` `ignoreUntil = 2026-09-12`) auto-expires; the
  pnpm-audit half (`pnpm-workspace.yaml auditConfig.ignoreGhsas`) has **no expiry field** —
  after 2026-09-12 `pnpm audit` stays permanently green on the image-size GHSAs while
  OSV-Scanner re-fires them → conflicting gate results and a silently-immortal audit
  acceptance, contradicting the recorded "BOTH expire" claim.
- **Evidence:** `pnpm-workspace.yaml:90-113` (`ignoreGhsas` comment vs. no date field);
  `osv-scanner.toml:9-18` (`ignoreUntil`); `docs/ci-cd.md` ("Both halves expire").
- **Required fix:** add a dated-removal control for the audit half (e.g. a structure-test arm
  failing after 2026-09-12 while the GHSAs remain ignored), or reword the claim to "OSV
  auto-expires; pnpm half is manually re-validated at S5".

---

## Canonical findings JSON (skill output format)

```json
[
  {"location": ".github/workflows/scheduled-security.yml:83-94", "trigger_condition": "report job runs gh issue commands without checkout, GH_REPO, or -R flag", "guard_snippet": "env:\\n  GH_TOKEN: ${{ github.token }}\\n  GH_REPO: ${{ github.repository }}", "potential_consequence": "sweep-failure tracking issue never created; silent red"},
  {"location": ".github/workflows/scheduled-security.yml:83", "trigger_condition": "empty issue search yields jq string 'null', passes -n test", "guard_snippet": "--jq '.[0].number // empty'", "potential_consequence": "first real failure aborts step before issue creation"},
  {"location": ".semgrep.yml:13-21 + ci.yml semgrep step", "trigger_condition": "generic credential-URL rule regex matches tracked planted fixtures under scripts/", "guard_snippet": "semgrep scan --config .semgrep.yml --error --exclude scripts/tests apps packages scripts", "potential_consequence": "semgrep job red on every clean PR (AC4 green claim false)"},
  {"location": "scripts/gates/lib/check-network-ban.mjs:40-44,81-86", "trigger_condition": "/g regexes reused across files; lastIndex persists between files", "guard_snippet": "const BANNED_GLOBALS = [{ re: /\\bfetch\\s*\\(/, label: \"fetch(\" }, ...]", "potential_consequence": "file-order-dependent misses; banned fetch( silently allowed"},
  {"location": "scripts/gates/lib/check-network-ban.mjs:26-37 + biome.json overrides", "trigger_condition": "unprefixed builtin specifiers (https, net, dgram, tls) absent from ban lists", "guard_snippet": "BANNED_IMPORTS adds \"http\",\"https\",\"net\",\"dgram\",\"tls\" (+ biome paths)", "potential_consequence": "require(\"net\") etc. deliver real network code unflagged"},
  {"location": "scripts/gates/lib/scan.mjs:73-75 (maskedSource consumer)", "trigger_condition": "JSX text children are code to the tokenizer", "guard_snippet": "treat JSX text as string state in tokenize(), add green JSX fixture", "potential_consequence": "false-positive violations on display text mentioning fetch("},
  {"location": "scripts/gates/lib/check-network-ban.mjs:41-44", "trigger_condition": "alias/reference forms of fetch/XMLHttpRequest/WebSocket untested and unmatched", "guard_snippet": "detect bare-identifier references or document alias bypass as limitation", "potential_consequence": "two-line alias (const f = fetch) defeats the gate"},
  {"location": "scripts/gates/check-maestro-tripwire.sh:21-24", "trigger_condition": "real routes only detected as directories under apps/mobile/app/", "guard_snippet": "also count non-special route files (≠ index.tsx/_layout.tsx/+*.tsx)", "potential_consequence": "file-route shells never fire the tripwire; stale placeholder passes"},
  {"location": "scripts/gates/check-maestro-tripwire.sh:42", "trigger_condition": "find -maxdepth 1; exclusion matches only basename placeholder-smoke.yaml", "guard_snippet": "drop -maxdepth 1; exclude placeholder-smoke.{yaml,yml}", "potential_consequence": "subdir real flows false-red; renamed stale flow false-green"},
  {"location": "scripts/tests/test-ci-behavior.sh:106-113", "trigger_condition": "run_case early returns on commit/push/pr-create record no failure", "guard_snippet": "git push ... || { FAILURES+=(\"$case_name: push failed\"); return 1; }", "potential_consequence": "suite passes with probes silently un-run (skip-green)"},
  {"location": "scripts/tests/test-ci-behavior.sh:108-110", "trigger_condition": "CLEANUPS entry added only after successful gh pr create", "guard_snippet": "CLEANUPS+=(\"none $BRANCH\") immediately after successful push", "potential_consequence": "ci-probe/* branches leak on origin; repo left dirty"},
  {"location": "scripts/gates/lib/check-network-ban.mjs:22-23 + check-network-ban.sh", "trigger_condition": "nonexistent target root: uncaught chdir throw exits 1 (violation code)", "guard_snippet": "[ -d \"$1\" ] || { echo 'ERROR: target root missing'; exit 2; }", "potential_consequence": "operational error misclassified as violation; no gate name"},
  {"location": "scripts/tests/test-release-gate.sh:46-59", "trigger_condition": "publish/artifact classification by step-name keywords only", "guard_snippet": "scan whole block for publish verbs (eas submit|update, publish); require names", "potential_consequence": "renamed publish step escapes gating assertion silently"},
  {"location": "scripts/tests/test-ci-structure.sh:44-46,76-79", "trigger_condition": "grep_forbid matches comment lines inside workflow files", "guard_snippet": "grep -vE '^\\s*#' before forbid checks", "potential_consequence": "convention comments false-red; casing variants of real keys slip"},
  {"location": "pnpm-workspace.yaml:107-113 + osv-scanner.toml:9-18", "trigger_condition": "auditConfig.ignoreGhsas auto-expiry claimed but has no expiry semantics", "guard_snippet": "structure test fails after 2026-09-12 while GHSAs still ignored (or reword)", "potential_consequence": "audit half of image-size acceptance silently never expires"}
]
```
