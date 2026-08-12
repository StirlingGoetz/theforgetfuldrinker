# Edge Case Hunter Review — Story 1.3 (devcontainer toolchain persistence & secret management)

**Date:** 2026-08-12 · **Worktree reviewed:** `/workspace/.worktrees/agent-E1-S3` (`f692fcf..HEAD`)
**Layer:** Edge Case Hunter (zero-tolerance: every finding requires remediation)
**Method:** code walk of the diff + read-only probes against scratch repos/gitconfigs/env files under `mktemp`. No live config mutated; all reproductions below are the verbatim probe results.

---

## EC-1 (HIGH) — Secret sweep false-green when the target is a subdirectory inside a git repo

**File:** `scripts/gates/check-no-secrets.sh:46-60`

`git -C "$TARGET" rev-parse --git-dir` walks UP to the enclosing repo root, but `git ls-files` then emits paths relative to the REPO root, while the corpus copy is anchored at `$TARGET`:

```bash
if git -C "$TARGET" rev-parse --git-dir >/dev/null 2>&1; then
  ...
  cp -- "$TARGET/$rel" "$corpus/$rel"
done < <(git -C "$TARGET" ls-files -co --exclude-standard -z)
```

Every `cp` fails (`$TARGET/<repo-root-relative-path>` does not exist), the failures land on stderr only (no `set -e`, no check), `count` still increments, so the vacuity guard passes, and gitleaks scans a near-empty corpus → **CLEAN while a real secret sits in the repo**.

**Reproduction (probed 2026-08-12):**

```text
proj/  (git repo; secret.txt at root contains a realistic-shaped ghp_ token)
└── sub/clean.txt
$ check-no-secrets.sh proj        → VIOLATION: github-pat in secret.txt   (correct)
$ check-no-secrets.sh proj/sub    → NO-SECRET-SWEEP: clean                (FALSE GREEN)
```

**Fix:** when in a git repo, resolve `ROOT="$(git -C "$TARGET" rev-parse --show-toplevel)"` and refuse to run (exit 2, "target must be the repo root") unless `TARGET == ROOT`; alternatively anchor the corpus at `ROOT` and filter `ls-files` to paths under the target.

---

## EC-2 (HIGH) — Credential-channel setup does NOT actually remove the bridge: system-scope and URL-scoped helpers survive

**File:** `.devcontainer/post-create.sh:69-70` (also docs claims: `docs/devcontainer.md` §2 row 1, `.devcontainer/README.md` "Startup behavior" step 1)

`setup_credential_channel` only unsets the **global** scope:

```bash
if git config --global --unset-all credential.helper 2>/dev/null; then :; fi
```

Two surviving shapes, both probed:

1. **System scope.** The live container carries the VS Code bridge in `/etc/gitconfig` (root-owned, written 2026-08-11 by the VS Code server) *and* in `~/.gitconfig`. After running `--credential-channel-only` against a scratch global that already contained a legacy helper, the effective stack was (verbatim probe):

   ```text
   !f() { /home/node/.vscode-server/.../git-credential-helper ...; }; f   ← system (/etc/gitconfig), listed FIRST
   store --file /home/node/.credentials/git-credentials                    ← new global helper
   ```

   Git queries helpers in config order; the system bridge precedes the new store helper and answers first. The AC1 claim "the VS Code Windows-GCM bridge helper no longer serves this project's write path" is false in the live container.

2. **URL-scoped sections.** With a gitconfig containing `[credential "https://github.com"] helper = !bridge...`, `unset-all credential.helper` left the URL-scoped bridge intact; `git config --get-all credential.https://github.com.helper` returned the bridge afterwards (probed).

**Fix:** also run `sudo git config --system --unset-all credential.helper || true` (or, cleaner, pin `GIT_CONFIG_NOSYSTEM=true` in `containerEnv` so the image's system config can't smuggle helpers), and unset every URL-scoped helper: iterate `git config --global --get-regexp '^credential\.[^/]*//.*\.helper$'` and unset each. Update the docs/`README` claims to match what is actually removed, and state the behavior for system-scope.

---

## EC-3 (HIGH) — test-git-auth-bridge's stack detection only inspects global scope; can green State A while the effective stack is still bridge-first

**File:** `scripts/tests/test-git-auth-bridge.sh:27`

```bash
helpers="$(git config --global --get-all credential.helper 2>/dev/null || true)"
```

`--get-all` with no scope reads only global. System (`/etc/gitconfig` — proven live, see EC-2), repo-local, and URL-scoped helpers are invisible. Verbatim probe with a scratch global containing only the store helper:

```text
global view (what the test sees):  store --file /home/node/.credentials/git-credentials      → count 1, "State A"-shaped
effective view (what git uses):    bridge (system) → store (global) → !bridge-helper-js (local)
```

The "stacked helpers FAIL" and "unknown helper FAIL" guarantees are silently bypassed by anything outside global scope, which is exactly where VS Code writes the bridge.

**Fix:** enumerate with `git config --show-scope --get-all credential.helper` (all scopes) plus `git config --get-all credential.https://github.com.helper`, and fail on any helper in any scope that isn't the canonical store helper.

---

## EC-4 (MEDIUM) — Corpus `cp` follows tracked symlinks (out-of-boundary content scanned, false-positive violations) and silently skips broken symlinks / deleted-index files / submodule gitlinks

**File:** `scripts/gates/check-no-secrets.sh:51-57`

`cp -- "$TARGET/$rel"` (no `-P`/`--no-dereference`) **follows** symlinks. Three probed consequences:

1. A tracked absolute symlink pointing at a secret file *outside* the repo is dereferenced: the secret content is copied into the mktemp corpus and flagged — `VIOLATION: secret-content finding: github-pat in ext-link` — a false positive, because git publishes only the link target path, never the content. (Also: out-of-target arbitrary host files get read and copied into a temp dir.)
2. Broken symlinks and tracked files deleted from the worktree (still in the index — publishable) produce `cp: cannot stat ...` on stderr and are **silently unscanned**.
3. Submodule gitlink entries produce `cp: -r not specified; omitting directory ...` and are silently skipped.

**Fix:** copy with `cp -P`, treat unreadable entries (broken link, missing worktree file, gitlink) as collected warnings printed on the summary line, or error out (rc 2) when the corpus count of successfully-copied entries ≠ the `ls-files` count — never silently shrink the scanned set. Positive: probed — binaries ARE scanned (realistic-shaped token in a NUL-containing file was flagged), so no finding on the binary axis.

---

## EC-5 (MEDIUM) — Env channel misses `export`-prefixed token variables in `--env-file` mode

**File:** `scripts/gates/check-no-secrets.sh:98`

```bash
done < <(sed -n 's/^\(GH_TOKEN\|GITHUB_TOKEN\|GH_ENTERPRISE_TOKEN\)=.*/\1/p' "$dump")
```

Anchored to `^NAME=`, so the standard sourced-env-file format `export GH_TOKEN=...` (and any leading whitespace) is not matched. Probed: a file containing `export GH_TOKEN=abc123` + `GH_TOKEN=def456` produced exactly **1** finding (only the bare form). `printenv` output (the default mode) is fine, but the `--env-file` parameter exists precisely for fixture/CI env captures, which are commonly `export`-formatted.

**Fix:** `s/^[[:space:]]*(export[[:space:]]+)?\(GH_TOKEN\|GITHUB_TOKEN\|GH_ENTERPRISE_TOKEN\)[[:space:]]*=.*/\1/p`.

---

## EC-6 (MEDIUM) — Git-config channel misses `http.*.extraHeader` credentials

**File:** `scripts/gates/check-no-secrets.sh:114-126`

Only credential-embedded `url = scheme://user:pass@host` (line 116) and non-noreply identities are checked. `[http "https://github.com"] extraHeader = Authorization: basic <base64 user:token>` — the standard CI automation form of a persisted credential — passes **clean** (probed: gate rc 0, "clean", no findings).

**Fix:** add a grep for `^[[:space:]]*extraheader[[:space:]]*=` (and/or `Authorization:`) values in the config dump, reporting a VIOLATION without printing the base64 body.

---

## EC-7 (MEDIUM) — adb live arm honors an ambient `ADB_SERVER_SOCKET`, probing the wrong socket and blaming the host

**File:** `scripts/tests/test-adb-connectivity.sh:52`

```bash
devices_out="$(ADB_SERVER_SOCKET="${ADB_SERVER_SOCKET:-$SOCKET}" timeout 15 adb devices 2>&1)" || true
```

If the var is set to anything else (user shell rc, another devcontainer's env, a stale export), `${ADB_SERVER_SOCKET:-$SOCKET}` keeps the ambient value and the contract socket `tcp:host.docker.internal:5037` is never tested. Verbatim probed output with `ADB_SERVER_SOCKET=tcp:127.0.0.1:1`:

```text
FAIL: adb devices shows no attached emulator: ...failed to connect to '127.0.0.1:1': Connection refused ...
— HOST PRECONDITION: enable the adb TCP listener on the Windows host
```

The failure then misdirects the founder to host-side steps when the actual defect is env override. Same code path green-arm: a stray socket with a device attached would green the test while `devcontainer.json`'s contract socket is broken.

**Fix:** in the live arm, explicitly probe the contract socket (`ADB_SERVER_SOCKET="$SOCKET" timeout 15 adb devices`); if you also want to tolerate pre-rebuild shells, report the ambient value in the failure message and/or probe both sockets and name which one answered.

---

## EC-8 (MEDIUM) — install-bmad manifest patcher crashes on unusual-but-legal manifest shapes, and the `- name: infra` substring needle can patch the WRONG module (verify then still passes)

**File:** `.devcontainer/install-bmad.sh:128-143` (python heredoc); companion weakness in `scripts/tests/test-bmad-toolchain.sh:44-49` (awk block capture)

Probed:

1. Manifest **without** an infra entry → `text.index("- name: infra")` raises `ValueError: substring not found` → raw Python traceback, `set -e` abort, no named error. Same crash risk when `\nides:` is absent (e.g. infra is the last entry and no `ides:` section follows).
2. A module named `infra-extra` (or `infrastructure-*`) declared *before* `infra`: the substring needle matches it first and the patcher writes `repoUrl`/`sha` into the **wrong block** (probed — `infra-extra` ended up carrying the pin, real `infra` untouched). Worse, `verify()` greps the whole file for `$INFRA_SHA`, so ensure then exits 0: the pin is recorded against the wrong module and the guarantee "manifest records the infra pin" is unenforced.
3. `test-bmad-toolchain.sh` awk: `in_infra && /^\nides:/` is a dead condition (an awk record can never begin with `\n`), so capture starts at the FIRST module whose name starts with `infra` and runs to `^ides:` — the greps only assert the strings appear *somewhere after* that point.

**Fix:** match the entry exactly (e.g. Python: parse lines, `re.match(r'^\s*- name: infra\s*$', line)`; fail with a named message when not found — `infra entry missing from manifest`, exit 1; end the block at the next `^\s*- name:` or `^ides:`). Mirror the exact-match capture in the test.

---

## EC-9 (MEDIUM) — Contract-test pin checks are substring matches; a coincidental or superseding occurrence false-passes "single source of truth"

**File:** `scripts/tests/test-devcontainer-contract.sh:46-47,52`

```js
if (!docker.includes(val)) ...
if (!docs.includes(val)) ...
if (!post.includes(val)) ...
```

`String.includes` is a substring test. Probed semantics: `"version 10.35.015 available".includes("0.35.0") === true`. Any future pin that is a prefix/substring of another token (e.g. `0.35.0` vs `0.35.01`, a version embedded in a date or a longer SHA, a superseded value left in the docs prose) passes the "appears in all four sources" check while the actual drift goes undetected — precisely R-004 the test exists to catch.

**Fix:** compare parsed values, not substrings: extract `ARG KEY=VALUE` from the Dockerfile, `EXPECTED_<KEY>=` from post-create.sh, and the pins-table cell from docs, and assert equality; or at minimum match with value boundaries (`new RegExp(String.raw`\b${escapeRegExp(val)}\b`)` is insufficient for SHAs/dots — parse properly).

---

## EC-10 (LOW) — Argument-shape crashes: unbound-variable aborts instead of usage; unknown arg to post-create silently runs the FULL flow

**Files:** `.devcontainer/install-bmad.sh:46`, `scripts/gates/check-no-secrets.sh:25-26`, `.devcontainer/post-create.sh:156-176`

Probed:

- `install-bmad.sh verify --workspace` (missing value) → `line 46: $2: unbound variable`, rc 1 — bypasses `usage()` (which documents exit 2).
- `check-no-secrets.sh <root> --env-file` (missing value) → `line 27: $2: unbound variable`.
- `post-create.sh --credential-channel-oops` (any typo) → `main()` falls through to the **full** flow: `cd /workspace`, `sudo chown`, toolchain asserts, then `setup_credential_channel` **mutating the live global gitconfig in-session** — the exact "session suicide" hazard the story's own risk register R-001 warns about and mitigates with scratch configs in tests, but the script itself has no guard.

**Fix:** for the arg parsers, check `[[ $# -ge 2 ]]` before consuming `--flag` values (exit 2 + usage); for post-create, `case "${1:-}" in ""|--credential-channel-only) ;; *) echo "unknown arg: $1" >&2; exit 2;; esac`.

---

## EC-11 (LOW) — devcontainer.json is parsed as strict JSON (and inconsistently); a single JSONC comment silently skips the pin single-source block of the contract test

**Files:** `scripts/tests/test-devcontainer-contract.sh:34`, `scripts/tests/test-adb-connectivity.sh:21`, `scripts/tests/test-credential-channel.sh:23`

- The devcontainer spec permits JSONC (comments, trailing commas). The contract test uses `JSON.parse` (line 34), the adb and credential tests use `node -e require(...)` — all choke on a single `// comment`. Only the contract test strips a BOM; the adb test doesn't (inconsistent).
- Worse, the contract test's pin block is `pin_violations="$(node ...)"` under `set -uo pipefail` **without `-e`** (probed bash semantics: after `node` fails on JSONC, execution continues with `pin_violations=""` and the block records NOTHING — the single-source pin check (R-004's only guard) is silently skipped). The later env/mount greps still fail, so the test goes red, but with misleading messages ("fd volume missing" rather than "devcontainer.json unparseable").

**Fix:** parse once with a JSONC-tolerant loader (e.g. strip `//` and `/* */` or use `node --experimental-json-module`-style preprocessing) and export the parsed object to subsequent checks; add `if ! pin_violations="$(...)"; then FAILURES+=("devcontainer.json failed to parse"); fi` so a parse failure is a named red, never a silent green-ish skip.

---

## EC-12 (LOW) — Dead build arg: `INFRA_MODULE_SHA256` declared in the Dockerfile but consumed by no RUN instruction

**File:** `.devcontainer/Dockerfile:35`

`ARG INFRA_MODULE_SHA256=dcaaf...` is declared but referenced by nothing in the image build (the infra tarball fetch/verify happens in `install-bmad.sh` at container runtime, with its own `INFRA_TARBALL_SHA256` constant). The contract test treats every devcontainer.json `build.args` entry as needing Dockerfile/docs presence, so this arg exists only to satisfy that loop — it is a documentary pin in the wrong layer, and a rebuild bumps it for no effect. Either drop it (and from `devcontainer.json` args, with a contract-test exemption list), or document inline why the image declares a runtime-only pin.

---

## Non-findings verified during the hunt (recorded so remediation doesn't chase them)

- Binary files with embedded realistic-shaped tokens ARE caught by gitleaks (probed).
- Realistic-shaped GitHub tokens ARE caught; homogeneous filler strings (`ghp_` + 36 identical chars) are NOT — gitleaks default rules require structural variety. Fixtures use plausible fictional values; fine, but future hand-rolled "obviously fake" fixtures of the form `ghp_xxxx...` may silently not self-trigger.
- Missing/nonexistent target root → named `ERROR: ... exit 2` (correct).
- Empty target dir → non-vacuity guard catches (correct).
- Empty gitconfig / gitconfig without `[credential]` / missing `GIT_CONFIG_GLOBAL` target file → `unset-all` tolerated, set works (correct `if ...; then :; fi` idiom).
- Idempotence of dir-mode 700 / pre-set store helper: re-run is a no-op (set, not `--add`) (correct).
- `adb version | grep -F "37.0.1-"` build assertion and platform-tools arg fallback for non-amd64 (fail at build) are sound.
- main-worktree skill resolution in `test-bmad-toolchain.sh` via `--git-common-dir` yields absolute paths here (probed `/workspace/.git`) — comment matches behavior; note it depends on the worktree layout but fails named if it can't resolve.
