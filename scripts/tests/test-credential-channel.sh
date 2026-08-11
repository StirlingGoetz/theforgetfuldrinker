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
  const dc = require(process.argv[1]);
  const mounts = (dc.mounts ?? []).join(" ");
  const env = dc.containerEnv ?? {};
  process.stdout.write([
    "fdvol=" + mounts.includes("fd-github-creds") + ":" + mounts.includes("/home/node/.credentials"),
    "ghcfg=" + (env.GH_CONFIG_DIR ?? ""),
  ].join("\n"));
' "$JSON")"
printf '%s\n' "$shape" | grep -qx 'fdvol=true:true' \
  || FAILURES+=("devcontainer.json: named volume fd-github-creds -> /home/node/.credentials missing")
printf '%s\n' "$shape" | grep -qx 'ghcfg=/home/node/.credentials/gh' \
  || FAILURES+=("devcontainer.json: GH_CONFIG_DIR must resolve to the fd-github-creds volume")

# --- Static arms: post-create carries the channel setup ------------------------
[ -f "$POST" ] || { FAILURES+=("missing .devcontainer/post-create.sh"); summarize "$TEST_NAME"; }
grep -qF "credential-channel-only" "$POST" \
  || FAILURES+=("post-create.sh: no --credential-channel-only testable mode")
grep -qF "store --file" "$POST" \
  || FAILURES+=("post-create.sh: file-store credential helper (store --file) not configured")
grep -qF "unset-all credential.helper" "$POST" \
  || FAILURES+=("post-create.sh: VS Code bridge helper removal (git config --global --unset-all credential.helper) missing")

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
  # exactly one helper line
  helpers="$(grep -cE '^\s*helper\s*=' "$GITCFG")"
  [ "$helpers" -eq 1 ] \
    || FAILURES+=("expected exactly 1 credential.helper after setup, found $helpers")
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
fi

summarize "$TEST_NAME"
