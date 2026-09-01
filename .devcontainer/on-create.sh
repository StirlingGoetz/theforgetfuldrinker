#!/usr/bin/env bash
# Devcontainer on-create: normalize named-volume mount-point ownership to the
# remote user (node). Volumes arrive root- or stale-UID-owned (UID remap,
# pre-existing volume data); every later writer (VS Code server, tools,
# post-create) runs as node.
#
# onCreateCommand runs WHILE the VS Code server bootstrap installs and cleans
# extensions in the same tree, so a recursive chown can race a directory the
# extension manager is deleting (observed 2026-08-15: stale openai.chatgpt
# versions removed mid-walk made `chown -R` exit 1 with ENOENT on the vanished
# .vsctmp files; the object-form onCreateCommand entry failed and the CLI
# skipped every later user command — including the waitFor postCreateCommand).
# Tolerate exactly that transient class with bounded retries; any other error
# (permissions, empty-stderr anomalies) still fails the command loudly.
set -euo pipefail

# chown -R node:node <target> with bounded retries. A failure whose stderr is
# entirely "No such file or directory" messages is the concurrent-deletion
# race — retry. Anything else is a real failure: surface and stop.
chown_tree() {
  local target="$1"
  local attempts_left=6 err

  while (( attempts_left > 0 )); do
    err="$(mktemp)"
    if sudo -n chown -R node:node "$target" 2>"$err"; then
      rm -f "$err"
      return 0
    fi
    # grep -qv exits 0 when some line does NOT end with the transient text;
    # an empty stderr is never the deletion race.
    if [[ ! -s "$err" ]] || grep -qv ': No such file or directory$' "$err"; then
      cat "$err" >&2
      rm -f "$err"
      printf 'on-create: chown -R node:node %s failed on a non-transient error.\n' "$target" >&2
      return 1
    fi
    rm -f "$err"
    attempts_left=$(( attempts_left - 1 ))
    if (( attempts_left > 0 )); then
      sleep 2
    fi
  done

  printf 'on-create: %s kept vanishing under concurrent deletions for all retries.\n' "$target" >&2
  return 1
}

main() {
  chown_tree /home/node/.codex
  chown_tree /home/node/.t3
  chown_tree /home/node/.config/kilo
  chown_tree /home/node/.local/share/kilo
  chown_tree /home/node/.config/opencode
  chown_tree /home/node/.local/share/opencode
  chown_tree /home/node/.credentials
  chown_tree /home/node/.local/share/pnpm/store
  chown_tree /home/node/.vscode-server/extensions
  sudo -n chown node:node /home/node/.vscode-server/data
  chown_tree /home/node/.vscode-server/data/User
  chmod 700 /home/node/.t3
  printf '%s\n' 'on-create: volume mount-point ownership normalized to node:node.'
}

main "$@"
