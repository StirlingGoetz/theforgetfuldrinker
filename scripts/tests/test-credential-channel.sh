#!/usr/bin/env bash
# ATDD gate — Story 1.3 AC1/AC2 (+ risk R-001): per-project credential channel
# (loop manual 4.4a). Static arms assert devcontainer.json wiring; the dynamic arm
# runs the post-create credential setup against a SCRATCH gitconfig + credentials
# dir only — the live session's global gitconfig is never mutated in-session.
# Red-phase scaffold: FAILS until the 4.4a channel is wired.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC1/AC2 credential channel (4.4a)"
cd "$REPO_ROOT"

source "$REPO_ROOT/scripts/tests/lib/expect.sh"

JSON="$REPO_ROOT/.devcontainer/devcontainer.json"
POST="$REPO_ROOT/.devcontainer/post-create.sh"

# --- Static arms: devcontainer.json wiring -------------------------------------
[ -f "$JSON" ] || { FAILURES+=("missing .devcontainer/devcontainer.json"); summarize "$TEST_NAME"; }
shape="$(node -e '
  const fs = require("fs");
  let s = fs.readFileSync(process.argv[1], "utf8").replace(/^﻿/, "");
  s = s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/([^:"'"'"'])\/\/[^\n"]*/g, "$1").replace(/,(\s*[}\]])/g, "$1");
  const dc = JSON.parse(s);
  const mounts = (dc.mounts ?? []).join(" ");
  const env = dc.containerEnv ?? {};
  process.stdout.write([
    "fdvol=" + mounts.includes("fd-github-creds") + ":" + mounts.includes("/home/node/.credentials"),
    "ghcfg=" + (env.GH_CONFIG_DIR ?? ""),
    "gitnosys=" + (env.GIT_CONFIG_NOSYSTEM ?? ""),
  ].join("\n"));
' "$JSON")"
printf '%s\n' "$shape" | grep -qx 'fdvol=true:true' \
  || FAILURES+=("devcontainer.json: named volume fd-github-creds -> /home/node/.credentials missing")
printf '%s\n' "$shape" | grep -qx 'ghcfg=/home/node/.credentials/gh' \
  || FAILURES+=("devcontainer.json: GH_CONFIG_DIR must resolve to the fd-github-creds volume")
printf '%s\n' "$shape" | grep -qx 'gitnosys=true' \
  || FAILURES+=("devcontainer.json: containerEnv GIT_CONFIG_NOSYSTEM must be true (system-scope smuggling guard, EC-2)")

# --- Static arms: post-create carries the channel setup ------------------------
[ -f "$POST" ] || { FAILURES+=("missing .devcontainer/post-create.sh"); summarize "$TEST_NAME"; }
grep -qF "credential-channel-only" "$POST" \
  || FAILURES+=("post-create.sh: no --credential-channel-only testable mode")
grep -qF "store --file" "$POST" \
  || FAILURES+=("post-create.sh: file-store credential helper (store --file) not configured")
grep -qF "unset-all credential.helper" "$POST" \
  || FAILURES+=("post-create.sh: VS Code bridge helper removal (git config --global --unset-all credential.helper) missing")
grep -qF "gitconfig-lock.sh" "$POST" \
  || FAILURES+=("post-create.sh: gitconfig lock (thaw/freeze bridge re-injection backstop) not sourced")
grep -qF "gitconfig_freeze" "$POST" \
  || FAILURES+=("post-create.sh: canonical gitconfig is not re-frozen after wiring")

# --- Dynamic arm: scratch config + scratch credentials dir ---------------------
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
GITCFG="$scratch/gitconfig"
CREDS="$scratch/creds"
cat > "$GITCFG" <<'SEED'
[user]
	name = StirlingGoetz
[credential]
	helper = !f() { /home/node/.vscode-server/bin/deadbeef/node /tmp/vscode-remote-containers-deadbeef.js git-credential-helper $*; }; f
[credential "https://github.com"]
	helper = !f() { /home/node/.vscode-server/bin/deadbeef/node /tmp/vscode-remote-containers-deadbeef.js git-credential-helper $*; }; f
[url "https://oauth2:0123456789abcdef0123456789abcdef01234567@github.com/"]
	insteadOf = https://github.com/
SEED

GIT_CONFIG_GLOBAL="$GITCFG" FD_CREDENTIALS_DIR="$CREDS" \
  bash "$POST" --credential-channel-only >/dev/null 2>"$scratch/err.log" \
  || FAILURES+=("post-create --credential-channel-only failed on scratch setup: $(head -3 "$scratch/err.log")")

if [ "${#FAILURES[@]}" -eq 0 ]; then
  # bridge helper removed
  if grep -qF "vscode-remote-containers" "$GITCFG"; then
    FAILURES+=("bridge helper still present in scratch config after setup")
  fi
  # file-store helper set on the volume path
  grep -qF "store --file /home/node/.credentials/git-credentials" "$GITCFG" \
    || FAILURES+=("file-store helper (store --file /home/node/.credentials/git-credentials) not set after setup")
  # exactly one helper line (global and URL-scoped alike — EC-2 scrub)
  helpers="$(grep -cE '^\s*helper\s*=' "$GITCFG")"
  [ "$helpers" -eq 1 ] \
    || FAILURES+=("expected exactly 1 credential.helper after setup, found $helpers")
  # URL-scoped helper keys removed (EC-2; an emptied section header may remain,
  # which is inert — the single-helper count above is the authoritative check)
  if git config --file "$GITCFG" --get-regexp '^credential\..*\.helper$' 2>/dev/null | grep -qF "vscode-remote-containers"; then
    FAILURES+=("URL-scoped bridge helper survived setup (EC-2)")
  fi
  # credentialed url.insteadOf rewrite scrubbed (BH-7)
  ! grep -qE '^\s*(push)?[iI]nstead[oO]f\s*=' "$GITCFG" \
    || FAILURES+=("url.insteadOf rewrite survived setup (credentialed-rewrite evasion, BH-7)")
  # credentials dir + file modes
  mode_dir="$(stat -c '%a' "$CREDS")"
  [ "$mode_dir" = "700" ] \
    || FAILURES+=("credentials dir mode must be 700, found $mode_dir")
  mode_file="$(stat -c '%a' "$CREDS/git-credentials" 2>/dev/null || echo missing)"
  [ "$mode_file" = "600" ] \
    || FAILURES+=("git-credentials file mode must be 600, found $mode_file")
  [ -d "$CREDS/gh" ] \
    || FAILURES+=("GH_CONFIG_DIR target $CREDS/gh not created")
  # idempotence: second run leaves identical config
  snap="$(sha256sum "$GITCFG" | cut -d' ' -f1)"
  GIT_CONFIG_GLOBAL="$GITCFG" FD_CREDENTIALS_DIR="$CREDS" \
    bash "$POST" --credential-channel-only >/dev/null 2>&1 \
    || FAILURES+=("second --credential-channel-only run failed (not idempotent)")
  snap2="$(sha256sum "$GITCFG" | cut -d' ' -f1)"
  [ "$snap" = "$snap2" ] \
    || FAILURES+=("second --credential-channel-only run changed the config (not idempotent)")

  # Non-canonical targets are never locked (scratch/test freedom).
  GIT_CONFIG_GLOBAL="$GITCFG" git config --global fd.test value \
    || FAILURES+=("wiring must not lock a non-canonical GIT_CONFIG_GLOBAL")
  git config --unset --file="$GITCFG" fd.test

  # Freeze semantics (bridge re-injection backstop): when the target IS the
  # canonical location (FD_CANON_GITCFG override for tests), a pre-locked
  # location must be thawed, written, and re-frozen; external writes then fail.
  LOCKDIR="$scratch/locked"
  LOCKCFG="$LOCKDIR/gitconfig"
  mkdir -p "$LOCKDIR"
  cp "$GITCFG" "$LOCKCFG"
  chmod 0444 "$LOCKCFG"
  chmod 0555 "$LOCKDIR"
  FD_CANON_GITCFG="$LOCKCFG" GIT_CONFIG_GLOBAL="$LOCKCFG" FD_CREDENTIALS_DIR="$CREDS" \
    bash "$POST" --credential-channel-only >/dev/null 2>"$scratch/err2.log" \
    || FAILURES+=("wiring against a pre-frozen canonical location failed (thaw broken): $(head -3 "$scratch/err2.log")")
  grep -qF "store --file /home/node/.credentials/git-credentials" "$LOCKCFG" \
    || FAILURES+=("frozen-target wiring lost the file-store helper")
  [ "$(stat -c '%a' "$LOCKCFG")" = "444" ] \
    || FAILURES+=("canonical gitconfig must be re-frozen to 0444, found $(stat -c '%a' "$LOCKCFG")")
  [ "$(stat -c '%a' "$LOCKDIR")" = "555" ] \
    || FAILURES+=("canonical gitconfig dir must be re-frozen to 0555, found $(stat -c '%a' "$LOCKDIR")")
  if GIT_CONFIG_NOSYSTEM=true GIT_CONFIG_GLOBAL="$LOCKCFG" \
      git config --global fd.test value 2>/dev/null; then
    FAILURES+=("external write to the frozen canonical gitconfig succeeded (lock not holding)")
  fi
  chmod 0755 "$LOCKDIR"
fi

summarize "$TEST_NAME"
