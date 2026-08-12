# shellcheck shell=bash
# Frozen global-gitconfig lock — the in-container backstop against the
# VS Code / Dev Containers credential-helper bridge re-injecting
# credential.helper into the global gitconfig AFTER post-create ran
# (observed 2026-08-12: a push fell back to the bridge even though
# post-create had already installed the project store helper).
#
# Mechanism: container redirects global config via containerEnv
# GIT_CONFIG_GLOBAL=/home/node/.git-config.d/gitconfig; writers of the
# global config thaw before mutating and re-freeze after. Git replaces the
# file atomically (lockfile + rename inside the parent directory), so
# read-only FILE bits alone are not a lock — the freeze sets the file 0444
# AND its directory 0555; any later `git config --global ...` write
# (including bridge re-injection) then fails with EACCES. Reads and
# repo-local config are unaffected.
#
# Writers must source this file and bracket their mutations with
# gitconfig_thaw / gitconfig_freeze (or a freeze-on-exit trap). The helpers
# are no-ops for any path other than the canonical location, so tests can
# exercise the wiring against scratch configs; tests may additionally
# override the canonical location itself via FD_CANON_GITCFG.
#
# Escape hatch (deliberate global-config change):
#   chmod u+w /home/node/.git-config.d /home/node/.git-config.d/gitconfig
#   git config --global <key> <value>
#   bash .devcontainer/post-create.sh --credential-channel-only   # re-freezes

CANON_GITCFG="${FD_CANON_GITCFG:-/home/node/.git-config.d/gitconfig}"

gitconfig_thaw() {
  local file="$1" dir
  [ "$file" = "$CANON_GITCFG" ] || return 0
  dir="$(dirname "$file")"
  mkdir -p "$dir"
  touch "$file"
  chmod u+rwx "$dir"
  chmod u+rw "$file"
}

gitconfig_freeze() {
  local file="$1" dir
  [ "$file" = "$CANON_GITCFG" ] || return 0
  [ -f "$file" ] || return 0
  dir="$(dirname "$file")"
  chmod 0444 "$file"
  chmod 0555 "$dir"
}
