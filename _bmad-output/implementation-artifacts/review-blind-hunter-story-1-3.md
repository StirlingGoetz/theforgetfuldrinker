# Blind Hunter review — Story 1.3 (devcontainer toolchain persistence & secret management)

> Commit-gate note: fictional token literals below are middle-truncated (`…`) because Story 1.1's pre-commit gate blocks token-shaped strings on the publishable boundary; each truncated literal is a 32-char alnum (EXPO_TOKEN) or 40-hex (password) value.

Layer: Blind Hunter (adversarial general, no trust in author narrative) · BMAD loop step 7
Reviewed: worktree `/workspace/.worktrees/agent-E1-S3`, `git diff f692fcf..HEAD` (branch `agent/E1-S3`), all change-set files plus the story spec.
Method: read full diff, read full files with line references, executed read-only evasion proofs against `scripts/gates/check-no-secrets.sh` and `.devcontainer/install-bmad.sh` in `/tmp` scratch trees (no git-config mutation, no installs, all scratch cleaned up). Ran the change-set's own gates in-session: `test-devcontainer-contract.sh`, `test-credential-channel.sh`, `test-bmad-toolchain.sh`, `test-no-secret-sweep.sh` all PASS green.
PoC scratch dirs used: `/tmp/bh-evasion-repo`, `/tmp/bh-empty-skills`, `/tmp/bh-fresh-clone` (removed after proof).

---

## BH-1 — HIGH — post-create BMAD-ensure ordering breaks the fresh-clone devcontainer (the exact §7 "new-clone" promise)

**Evidence:** `.devcontainer/post-create.sh:171` runs `bash .devcontainer/install-bmad.sh ensure --workspace /workspace` **before** `install_project_deps` (post-create.sh:173, `pnpm install` at :151). `install-bmad.sh:90` requires `node_modules/bmad-method/tools/installer/bmad-cli.js` — which only exists *after* `pnpm install`. On a new clone (`.agents/skills` gitignored → absent; `node_modules` absent from the bind-mounted fresh checkout) `verify` fails, `ensure` takes a backup, then `install_modules` aborts rc=1; under post-create's own `set -euo pipefail` (post-create.sh:11) the whole postCreateCommand fails and, with `"waitFor": "postCreateCommand"` (devcontainer.json:71), **container creation fails**. This contradicts `docs/devcontainer.md` §7 "New-clone / fresh-container behavior" and AC1 ("rebuilt from scratch … installed and functional").

**Reproduced (exact commands, read-only scratch):**
```bash
S=/tmp/bh-fresh-clone; mkdir -p "$S"
cp -r <repo>/_bmad "$S/_bmad"          # fresh-clone state: tracked _bmad only; no .agents, no node_modules
bash <repo>/.devcontainer/install-bmad.sh ensure --workspace "$S"
# → "MISSING skill asset: …/bmad-*/SKILL.md" ×5
# → "Backed up _bmad -> /tmp/bh-fresh-clone/_bmad-backup/…"
# → "bmad-method@6.10.0 installer not found at …/node_modules/bmad-method/tools/installer/bmad-cli.js"
# → ENSURE rc=1
```
Only a rebuild over an existing bind-mount (node_modules + .agents persist) is saved by verify-first; the fresh-clone path always takes the install branch. Additionally, a backup cluttered into `_bmad-backup/` was taken for a no-op pre-existing `_bmad`.

**Fix:** reorder post-create: run `pnpm install --frozen-lockfile --ignore-scripts` **before** `install-bmad.sh ensure` (ensure then finds the repo-frozen installer), and make `backup_bmad` conditional on an install that will actually mutate (skip when installer is unavailable). Add a scratch fresh-clone dynamic arm to `test-bmad-toolchain.sh` that asserts ensure succeeds against a workspace *without* node_modules beyond a first `pnpm install`.

---

## BH-2 — HIGH — no-secret sweep is blind to secrets committed in git history

**Evidence:** `scripts/gates/check-no-secrets.sh:46-69` builds a corpus from `git ls-files -co` (current working tree only) and runs `gitleaks dir` on it. Nothing ever scans `git log`/objects. A secret committed and then "cleaned up" remains recoverable and is pushed to GitHub with the branch; AC3's claim "no GitHub token, EAS token, or personal email is found persisted anywhere in the image or repo" is materially untrue for the repo surface. The `.gitleaks.toml` header concedes the history scan is "Story 1.4 (CI)" — deferred, but the story's own gate is being presented (docs/devcontainer.md §4 acceptance step 3) as proof of "clean".

**Reproduced (exact commands, proof in-session):**
```bash
R=/tmp/bh-evasion-repo; git init -q $R; cd $R
printf 'export EXPO_TOKEN="kQ8m2Zp4Rv7N…Yb9Ue0Ca2"\n' > leak.sh
git add leak.sh && git commit -q -m 'add token'     # same fictional token the gate catches on disk
git rm -q leak.sh && git commit -q -m 'delete token'
echo benign > README.md && git add . && git commit -q -m 'add benign file'
git grep -c kQ8m2Zp $(git rev-list --all)            # → b4c9482:leak.sh:1  (token STILL in history, pushable)
bash <repo>/scripts/gates/check-no-secrets.sh $R --env-file /tmp/bh-empty.env
# → "NO-SECRET-SWEEP: clean (/tmp/bh-evasion-repo)"  rc=0   ← FALSE GREEN
# Control: restoring leak.sh into the working tree → VIOLATION: generic-api-key in leak.sh (caught)
```

**Fix:** run `gitleaks git --no-banner --config "$REPO_CONFIG" "$TARGET"` for the history channel (in addition to the current worktree/`dir` corpus for untracked-nested content), or at minimum add a `--history` mode and wire it as default when the target is a repo; record any remaining deferral (CI layer) explicitly in `docs/devcontainer.md` §4 step 3 as "worktree-only sweep" so the acceptance line stops claiming repo-wide cleanliness.

---

## BH-3 — HIGH — git-config sweep only regexes remote-URL `url=` lines; three live credential channels pass unflagged

**Evidence:** `scripts/gates/check-no-secrets.sh:112-126`. Channel 3 only matches `url[[:space:]]*=[[:space:]]*<scheme>://user:pass@`. Secrets persisted through git's *other* standard credential persistence mechanisms are invisible:

1. `credential.helper = "!f() { … echo password=<TOKEN>…; }; f"` — token literal in the helper itself,
2. `url."https://oauth2:<TOKEN>@github.com/".insteadOf = …` — credential in the insteadOf base URL (this rewrites every https: github push through the token),
3. `http."https://github.com/".extraheader = AUTHORIZATION: Basic <base64>` — base64-encoded Basic auth header, not URL-shaped at all.

All three are honored by `git push`/`credential fill`, are committed in `~/.gitconfig` / `.git/config`, and survive *outside* the sanctioned volume.

**Reproduced (exact commands, proof in-session):** scratch gitconfig containing all three evasion lines + a clean remote URL + noreply identity:
```bash
cat > /tmp/bh-evil-gitconfig <<'EOF'
[remote "origin"]
	url = https://github.com/StirlingGoetz/theforgetfuldrinker.git
[credential]
	helper = "!f() { echo username=StirlingGoetz; echo password=0123456789abcdef…01234567; }; f"
[http "https://github.com/"]
	extraheader = AUTHORIZATION: Basic MTIzNDU2Nzg5YWJjZGVmMDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3Cg==
[url "https://oauth2:<40-hex-token>@github.com/"]
	insteadOf = https://github.com/
[user]
	email = StirlingGoetz@users.noreply.github.com
EOF
bash <repo>/scripts/gates/check-no-secrets.sh <repo> --env-file /tmp/empty --gitconfig /tmp/bh-evil-gitconfig
# → "NO-SECRET-SWEEP: clean (<repo>)" rc=0   ← all three channels invisible
# Control (the committed fixture with URL-embedded cred + personal email): 2 findings, rc=1 as expected.
```

**Fix:** channel 3 must also flag: (a) any credential.helper value containing `password`, `token`, `secret`, a `!` shell function, or any `://[^ /@[:space:]]+:[^ /@[:space:]]+@` substring; (b) any `insteadOf`/`pushInsteadOf` line (key or value) containing `://user:pass@`; (c) any `http.*.extraheader` value (these are trivially decodable base64 — treat its mere presence as a finding). Add a planted `secrets-gitconfig` fixture variant for each.

---

## BH-4 — Medium — `test-git-auth-bridge.sh` green-lights the deprecated bridge ("State B") with no expiry

**Evidence:** `scripts/tests/test-git-auth-bridge.sh:5-12,37-38` — if the global helper matches `vscode-remote-containers` the test sets `state="B"` and the gate passes after proving auth works *through the cross-devcontainer shared credential namespace* — the exact hazard §4.4a retires. There is no deadline/flag; every run until someone manually rebuilds stays green, and it actively exercises the broad-scope GCM token in its API call. `docs/devcontainer.md` §4 step 6 demands "State A green", but nothing enforces convergence onto State A. (Related: post-create's helper removal (:69) runs once; VS Code re-injects the bridge helper every time it attaches/reconfigures a container *after* post-create — stacked-helper detection catches that only if someone re-runs this test.)

**Fix:** gate State B behind an expiry (e.g. fail once `docs/devcontainer.md` §4 checklist is marked complete or after a recorded deadline), or invert: B emits a hard WARNING line and only passes when `TEST_GIT_AUTH_ALLOWED_TRANSITION=1` is explicitly set; after the founder rebuild + token placement, remove the B arm entirely.

---

## BH-5 — Medium — `install-bmad.sh verify()` checks file *existence* only; a tampered/emptied materialization is declared "toolchain present" and never installed, backed up, or re-verified against the pinned tarball

**Evidence:** `.devcontainer/install-bmad.sh:58-74` — five `[[ -f SKILL.md ]]` checks plus `grep -qF INFRA_SHA` anywhere in the manifest (not scoped to the infra block). The tarball sha256 (`INFRA_TARBALL_SHA256`, :25) is verified only during `vendor_infra` (:109) — never on any subsequent run. `docs/devcontainer.md` §1 pins-table column claims infra integrity is "Verified by: `install-bmad.sh` verify", which is false.

**Reproduced (exact commands, proof in-session):**
```bash
S=/tmp/bh-empty-skills; mkdir -p "$S/_bmad/_config"
for s in bmad-brainstorming bmad-create-story bmad-testarch-atdd bmad-cis-storytelling bmad-agent-devops; do
  mkdir -p "$S/.agents/skills/$s"; : > "$S/.agents/skills/$s/SKILL.md"   # EMPTY files
done
cp <repo>/_bmad/_config/manifest.yaml "$S/_bmad/_config/manifest.yaml"
bash <repo>/.devcontainer/install-bmad.sh ensure --workspace "$S"
# → "BMAD toolchain present — verify-first no-op (workspace: /tmp/bh-empty-skills)." rc=0 ← FALSE GREEN
ls "$S/_bmad-backup"  # → absent (no backup taken, nothing installed for the destroyed materialization)
```

**Fix:** verify content, not presence: minimum non-empty + expected marker per SKILL.md (e.g. `grep -q "^---" SKILL.md` front-matter and a module marker), scoped manifest pin assertion (infra block only, like the awk slice in test-bmad-toolchain.sh), and store the vendored tarball's per-file checksums (or a tree hash of `bmad-agent-devops/`) at vendor time so re-verify detects post-vendoring tamper.

---

## BH-6 — Medium — dead build arg `INFRA_MODULE_SHA256` (and the "build-time pin" illusion)

**Evidence:** `Dockerfile:35` declares `ARG INFRA_MODULE_SHA256=…` but the arg is *never referenced by any RUN* — the tarball is fetched at runtime by `install-bmad.sh vendor_infra` (:107-109), not at image build. The contract test (test-devcontainer-contract.sh:30-50) forces this unused value to appear verbatim in four places, so a future pin bump has a silently dead fourth copy; meanwhile nothing about the infra module is actually pinned or verified "at image build" as the surrounding pipeline is for gh/gitleaks/platform-tools.

**Fix:** either (a) vendor at build time — download + sha256-check the tarball in the Dockerfile and `COPY` the skill assets into the image (then ensure just links/copies from the image), or (b) delete the dead ARG and record the single source of the pin as `install-bmad.sh` + docs, narrowing the contract assertion accordingly.

---

## BH-7 — Medium — `dev.containers.copyGitConfigToContainer: false` inside container customizations is inert; the claimed control doesn't exist

**Evidence:** `devcontainer.json:91-92` places the setting in `customizations.vscode.settings`, which lands in the *in-container* vscode-server's settings (`/home/node/.vscode-server/data/Machine/settings.json`). `dev.containers.copyGitConfigToContainer` is a **host/client-side** VS Code setting evaluated by the Dev Containers extension on the host *before* the container is created — the copy decision is already made by the time container customizations are applied. `.devcontainer/README.md:35` and `docs/devcontainer.md:34` claim it "stops host gitconfig sync"; it does not. The salvaging behavior is post-create's identity/helper overwrite (post-create.sh:69-76), but that scrubs only `credential.helper` and `user.*` — a host global gitconfig carrying `url.insteadOf` with embedded credentials or a 40-helper chain of `credential.*` entries would still be copied in and post-create never removes it (and per BH-3 the sweep can't see it either).

**Fix:** document the setting as a required HOST user setting (verbatim step, like the adb steps), and harden `setup_credential_channel` to scrub all high-risk global keys: `git config --global --unset-all url.insteadOf || true` per `git config --global --get-regexp '^url\.'` enumeration, plus assert `git config --global --list` afterwards contains no `://user:pass@` (folds into BH-3's fix).

---

## BH-8 — Medium — env channel is name-eq-only for 3 names; pointer mechanisms and value-bearing config injection evade

**Evidence:** `check-no-secrets.sh:88-99` — only `GH_TOKEN|GITHUB_TOKEN|GH_ENTERPRISE_TOKEN` name-matched, values never examined. Real persistence paths that pass clean: `GIT_CONFIG_PARAMETERS="'credential.helper=!f() { echo password=<tok>;};f'"` (env-carried git config, honored by every git invocation; `--global --list` never sees it), `GIT_ASKPASS`/`SSH_ASKPASS` pointing to a script containing a token (outside the repo → channel 1 can't see it either if it's gitignored or outside the tree), `GH_PAT`/`GH_API_TOKEN`-style arbitrary names, and any process env visible to the container that the gate's own shell doesn't inherit (`printenv` only sees the caller's env).

**Fix:** scan *values* too: grep env dump for token shape-classes (ghp_/github_pat_/gho_/expo-shaped 32+ alnum secrets) with explicit allowlist of sanctioned names (`EXPO_TOKEN` only, and only when injected per docs §2); add `GIT_CONFIG_PARAMETERS`, `GIT_CONFIG_COUNT`, `GIT_ASKPASS`, `SSH_ASKPASS` to the flagged-name list (they are never sanctioned in this design). Add a planted fixture exercising `GIT_CONFIG_PARAMETERS` env-injected helper.

---

## BH-9 — Low — gate corpus build silently drops files it can't copy; no `set -e`/trap cleanup

**Evidence:** `check-no-secrets.sh` uses `set -uo pipefail` (no `-e`). In the corpus loop (:53-57) `mkdir -p`/`cp` failures (dangling symlink, gitlink/submodule directory listed by `ls-files -c`) print nothing and the file simply never lands in the corpus — the scan proceeds over a silently reduced surface (non-vacuity only guards count>0). No `trap` cleanup either: on SIGINT/SIGTERM, `scan_out`/`dump`/`cfg` and the corpus temp dir are leaked in `/tmp` (:42,51,89,102).

**Fix:** `set -euo pipefail` with deliberate `||` handling; collect and report any `cp` failure as an operational error (exit 2); `trap 'rm -rf "$corpus" "$scan_out" "$dump" "$cfg"' EXIT TERM INT` after creation.

---

## BH-10 — Low — `_bmad-backup` timestamp has 1-second resolution; concurrent/same-second ensures silently merge backups — and backups are taken even when the install then fails

**Evidence:** `install-bmad.sh:78-82` — `date -u +%Y%m%dT%H%M%SZ` + `mkdir -p` (succeeds on an existing same-second dir) + `cp -a _bmad/.` merges a second backup over the first inside the same directory. Also observed during the BH-1 repro: a backup of a pristine `_bmad` is made even though the subsequent install immediately failed — `_bmad-backup/` accumulates noise snapshots (two appeared within one simulation minute).

**Fix:** create the backup dir without `-p` (fail loud on collision → it's an invariant violation, not noise) or append nanoseconds/PID (`%N`-portable fallback `$$`); sequence backup only after install prerequisites are confirmed (installer present) so aborted runs leave no snapshot.

---

## BH-11 — Low — `vendor_infra` leaks its mktemp dir on any failure between creation (:106) and cleanup (:145)

**Evidence:** `install-bmad.sh:106,145` — `tmp="$(mktemp -d)"`, then `curl`/`sha256sum`/`tar -xzf`/`find`/layout check all run under `set -euo pipefail`; any failure aborts before `rm -rf "$tmp"` (:145), leaving the (possibly downloaded-but-wrong) tarball in `/tmp` with no trace.

**Fix:** `tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' RETURN` (or EXIT with a guard) immediately after creation.

---

## BH-12 — Low — system-scope gitconfig (`/etc/gitconfig`) is never swept

**Evidence:** `check-no-secrets.sh:106-108` enumerates only `--local` and `--global`. A credential-bearing entry in `/etc/gitconfig` (written at image build as root, or by any root process in the container) is never seen — and `--global` of root (`/root/.gitconfig`) is likewise invisible when the gate runs as `node`. These are exactly the scopes the review prompt flagged: credentials written during root phases.

**Fix:** append `git config --system --list` (guard 2>/dev/null || true) to the cfg corpus, and note in the gate header that root-scope configs are the gate runner's responsibility (or add an opt-in `--root` mode run via sudo scanning `/root/.gitconfig`).

---

## Verified-clean items (checked, no finding)

- Dockerfile platform-tools install (:128-139): sha256 `--check --strict`, arch gate, `unzip` apt dep added (:80), `install -m 0755` of the binaries, build-time version assertion; `/home/node/.credentials` created 0700 node-owned (:200-214) so the volume inherits clean modes.
- `install-bmad.sh` vendor path when it *runs*: tarball fetched at pinned commit, sha256 `--strict` checked before extraction, `npm install` never invoked in the module tree, manifest patch preserves block layout (python heredoc handles both list-tail and `ides:`-adjacent positions present in this manifest), `verify`-after-install gate present.
- post-create `--credential-channel-only` sandbox (`GIT_CONFIG_GLOBAL`/`FD_CREDENTIALS_DIR`) works and is idempotent (test-credential-channel green in-session); helper unset-all→set sequence is order-stable and the canonical store path is enforced.
- Gate corpus sweep correctly anchors gitleaks CWD at the scan root so planted fixtures scanned standalone get no `scripts/tests/` exemption — the fixture/control arms of test-no-secret-sweep are honest.
- No real-looking tokens in the change-set docs/fixtures (`<TOKEN>` placeholders; `.invalid`/RFC-2606 emissions only; the 40-hex strings in fixtures are all-zeros sequences).
- devcontainer.json parses, mounts/env/ports shape validated by the in-repo contract test (green); Story 1.1's pre-commit metadata gate additionally blocked a stray commit with a non-noreply identity during this review — the hook chain works.
