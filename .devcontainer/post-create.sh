#!/usr/bin/env bash
set -euo pipefail

readonly EXPECTED_NODE_VERSION="v24.18.0"
readonly EXPECTED_COREPACK_VERSION="0.35.0"
readonly EXPECTED_PNPM_VERSION="11.15.0"
readonly EXPECTED_PYTHON_VERSION="Python 3.14.6"
readonly EXPECTED_UV_VERSION="uv 0.11.31"
readonly EXPECTED_BMAD_LOOP_VERSION="bmad-loop 0.9.0"
readonly EXPECTED_GITLEAKS_VERSION="8.30.1"
readonly EXPECTED_CODEX_VERSION="0.145.0"
readonly EXPECTED_KILO_CLI_VERSION="7.4.15"
readonly EXPECTED_GH_VERSION="gh version 2.96.0 (2026-07-02)"

assert_equal() {
  local label="$1"
  local expected="$2"
  local actual="$3"

  if [[ "$actual" != "$expected" ]]; then
    printf 'Expected %s to report %s, found %s.\n' \
      "$label" "$expected" "$actual" >&2
    return 1
  fi
}

assert_pin() {
  local path="$1"
  local expected="$2"
  local actual

  if [[ ! -f "$path" ]]; then
    printf 'Required version pin is missing: %s\n' "$path" >&2
    return 1
  fi

  actual="$(tr -d '[:space:]' <"$path")"
  assert_equal "$path" "$expected" "$actual"
}

sudo chown -R node:node /home/node/.codex /home/node/.config/gh /home/node/.config/kilo /home/node/.local/share/pnpm/store /home/node/.vscode-server/extensions /home/node/.git-credentials.d
sudo chown node:node /home/node/.git-credentials.d/git-credentials
sudo chmod 600 /home/node/.git-credentials.d/git-credentials

assert_equal "Node.js" "$EXPECTED_NODE_VERSION" "$(node --version)"
assert_equal "Corepack" "$EXPECTED_COREPACK_VERSION" "$(corepack --version)"
assert_equal "pnpm" "$EXPECTED_PNPM_VERSION" "$(pnpm --version)"
assert_equal "Python" "$EXPECTED_PYTHON_VERSION" "$(python3.14 --version)"
assert_equal "uv" "$EXPECTED_UV_VERSION" "$(uv --version | cut -d ' ' -f 1-2)"
assert_equal "BMAD Loop" "$EXPECTED_BMAD_LOOP_VERSION" "$(bmad-loop --version)"
assert_equal "Gitleaks" "$EXPECTED_GITLEAKS_VERSION" "$(gitleaks version)"
assert_equal "GitHub CLI" "$EXPECTED_GH_VERSION" "$(gh --version | head -n 1)"
assert_equal "Kilo Code CLI" "$EXPECTED_KILO_CLI_VERSION" "$(kilo --version)"

codex_version="$(codex --version)"
if [[ "$codex_version" != *"$EXPECTED_CODEX_VERSION"* ]]; then
  printf 'Expected Codex CLI %s, found %s.\n' \
    "$EXPECTED_CODEX_VERSION" "$codex_version" >&2
  exit 1
fi

assert_pin ".nvmrc" "24.18.0"
assert_pin ".node-version" "24.18.0"
assert_pin ".python-version" "3.14.6"

if ! unshare --user --map-root-user true; then
  printf '%s\n' \
    "Codex sandbox prerequisite failed: unprivileged user namespaces are unavailable." >&2
  exit 1
fi

if [[ ! -f package.json ]]; then
  printf '%s\n' \
    "Devcontainer toolchain verified." \
    "No package.json exists yet, so no project dependencies were installed."
  exit 0
fi

package_manager="$(
  node -e 'const p = require("./package.json"); process.stdout.write(p.packageManager ?? "")'
)"
assert_equal "package.json packageManager" \
  "pnpm@${EXPECTED_PNPM_VERSION}" "$package_manager"

if [[ ! -f pnpm-lock.yaml ]]; then
  printf '%s\n' \
    "package.json exists but pnpm-lock.yaml does not." \
    "Refusing to create an unreviewed dependency graph during container creation." >&2
  exit 1
fi

if [[ ! -f pnpm-workspace.yaml ]]; then
  printf '%s\n' \
    "pnpm-workspace.yaml is required for the proposed monorepo and pnpm trust policies." >&2
  exit 1
fi

pnpm install --frozen-lockfile --ignore-scripts
printf '%s\n' "Devcontainer toolchain and locked project dependencies verified."
