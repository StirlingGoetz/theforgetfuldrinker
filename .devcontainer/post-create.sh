#!/usr/bin/env bash
# Devcontainer post-create. Verifies the pinned toolchain, wires the per-project
# credential channel (loop manual 4.4a), bootstraps repo-local git settings, and
# installs the frozen dependency graph (scripts disabled). Idempotent: safe to
# re-run. Modes:
#   (no args)                  full post-create flow
#   --credential-channel-only  run only the 4.4a credential-channel wiring
# Honors GIT_CONFIG_GLOBAL (defaults to the user-global gitconfig) and
# FD_CREDENTIALS_DIR (defaults to /home/node/.credentials) so tests can exercise
# the wiring against a scratch config without mutating the live session.
# When the target IS the canonical /home/node/.git-config.d/gitconfig (the
# containerEnv GIT_CONFIG_GLOBAL), the location is thawed before mutation and
# re-frozen after (0555 dir / 0444 file) — the backstop against Dev Containers
# re-injecting its credential-helper bridge post-attach (see gitconfig-lock.sh).
set -euo pipefail

# shellcheck source=.devcontainer/gitconfig-lock.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)/gitconfig-lock.sh"

readonly EXPECTED_NODE_VERSION="v24.18.0"
readonly EXPECTED_COREPACK_VERSION="0.35.0"
readonly EXPECTED_PNPM_VERSION="11.28.2"
readonly EXPECTED_PNPM_SHA512="755ce2fe3c05bfd7bb412b42aff3c5c55cd38c529c6eca810475497ae36746c571e4b6e1814e6e7e4b97d7ee864b8a0e44673c3b297a50e0ac28771c5ce15d27"
readonly EXPECTED_PYTHON_VERSION="Python 3.14.6"
readonly EXPECTED_UV_VERSION="uv 0.11.31"
readonly EXPECTED_BMAD_LOOP_VERSION="bmad-loop 0.13.2"
readonly EXPECTED_GITLEAKS_VERSION="8.30.1"
readonly EXPECTED_CODEX_VERSION="0.180.0"
readonly EXPECTED_OPENCODE_VERSION="2.7.0"
readonly EXPECTED_T3_VERSION="0.1.18"
readonly EXPECTED_GH_VERSION="gh version 2.96.0 (2026-07-02)"
readonly EXPECTED_PLATFORM_TOOLS_VERSION="37.0.1"

# The canonical per-project credential channel (4.4a). The fd-github-creds named
# volume mounts here; everything sensitive lives only on the volume, never in
# the image, the repo, or other containers.
readonly CANON_CREDENTIALS_DIR="/home/node/.credentials"
readonly STORE_HELPER="store --file ${CANON_CREDENTIALS_DIR}/git-credentials"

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

# Wire the 4.4a credential channel into the effective global gitconfig:
# remove any inherited helper (in particular the VS Code Windows-GCM bridge
# helper, which is a cross-devcontainer shared lookup and must not serve this
# project's write token) at global AND URL-scoped subsections, scrub credentialed
# url.*.insteadOf rewrites, best-effort scrub the system scope (new images ignore
# it entirely via GIT_CONFIG_NOSYSTEM=true in containerEnv), then install the
# file-store helper on the volume.
setup_credential_channel() {
  local creds_dir="${FD_CREDENTIALS_DIR:-$CANON_CREDENTIALS_DIR}"
  local gcfg="${GIT_CONFIG_GLOBAL:-$HOME/.gitconfig}"

  gitconfig_thaw "$gcfg"

  mkdir -p "${creds_dir}/gh"
  touch "${creds_dir}/git-credentials"
  chmod 700 "${creds_dir}" "${creds_dir}/gh"
  chmod 600 "${creds_dir}/git-credentials"

  if git config --global --unset-all credential.helper 2>/dev/null; then :; fi

  # EC-2: [credential "<url>"] scoped helpers survive a plain helper unset —
  # remove every scoped helper as well.
  local scoped_key
  while IFS= read -r scoped_key; do
    git config --global --unset-all "$scoped_key" 2>/dev/null || true
  done < <(git config --global --get-regexp '^credential\..*\.helper$' 2>/dev/null | awk '{print $1}' || true)

  # BH-7: url."<credentialed-base>".insteadOf / pushInsteadOf rewrites smuggle
  # credentials through every https op; this project sanctions no rewrites at
  # the global layer.
  local url_key
  while IFS= read -r url_key; do
    git config --global --unset-all "$url_key" 2>/dev/null || true
  done < <(git config --global --get-regexp '^url\..*insteadof$' 2>/dev/null | awk '{print $1}' || true)

  # EC-2: the current image carries the VS Code bridge at system scope
  # (/etc/gitconfig, root-owned). New images set GIT_CONFIG_NOSYSTEM=true; scrub
  # the current image's system helper best-effort as well.
  if sudo -n true 2>/dev/null; then
    sudo -n git config --system --unset-all credential.helper 2>/dev/null || true
  fi

  git config --global credential.helper "${STORE_HELPER}"

  # Post-condition (BH-7): no credential-embedded URL may survive at the global
  # layer — a violation here means an evasion path this scrub did not cover.
  if git config --global --list 2>/dev/null | grep -qE '[a-zA-Z][a-zA-Z0-9+.-]*://[^/@[:space:]]+:[^/@[:space:]]+@'; then
    printf '%s\n' "global gitconfig still contains a credential-embedded URL after scrub" >&2
    return 1
  fi

  # PII discipline at the global layer: the container must never carry a
  # personal email in its default git identity (dev.containers.copyGitConfig
  # is disabled host-side; this enforces the same rule if a config arrives any other way).
  git config --global user.email "StirlingGoetz@users.noreply.github.com"
  git config --global user.name "StirlingGoetz"

  # Bridge re-injection backstop: re-freeze the canonical location so a later
  # write (e.g. the Dev Containers helper on attach/server restart) fails.
  gitconfig_freeze "$gcfg"

  printf '%s\n' "Credential channel wired: ${STORE_HELPER} (bridge helpers removed; global identity pinned to noreply)."
}

# Image initialization stays exact; runtime startup preserves stable T3 updates.
codex_runtime_version_compatible() {
  local actual="$1" expected="$2" runtime_mode="${3:-false}"
  [[ "$actual" == "codex-cli $expected" ]] && return 0
  [[ "$runtime_mode" == true ]] || return 1
  [[ "$actual" =~ ^codex-cli\ (0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]] || return 1
  local installed="${actual#codex-cli }"
  [[ "$(printf '%s\n' "$expected" "$installed" | LC_ALL=C sort -V | sed -n '1p')" == "$expected" ]]
}

verify_toolchain() {
  assert_equal "Node.js" "$EXPECTED_NODE_VERSION" "$(node --version)"
  assert_equal "Corepack" "$EXPECTED_COREPACK_VERSION" "$(corepack --version)"
  assert_equal "pnpm" "$EXPECTED_PNPM_VERSION" "$(pnpm --version)"
  assert_equal "Python" "$EXPECTED_PYTHON_VERSION" "$(python3.14 --version)"
  assert_equal "uv" "$EXPECTED_UV_VERSION" "$(uv --version | cut -d ' ' -f 1-2)"
  assert_equal "BMAD Loop" "$EXPECTED_BMAD_LOOP_VERSION" "$(bmad-loop --version)"
  assert_equal "Gitleaks" "$EXPECTED_GITLEAKS_VERSION" "$(gitleaks version)"
  assert_equal "GitHub CLI" "$EXPECTED_GH_VERSION" "$(gh --version | head -n 1)"
  assert_equal "OpenCode CLI" "opencode v$EXPECTED_OPENCODE_VERSION" "$(opencode --version)"
  assert_equal "T3 Code" "t3 v${EXPECTED_T3_VERSION}" \
    "$(T3CODE_CLOUDFLARED_PATH=/dev/null T3CODE_TELEMETRY_ENABLED=false /opt/t3/0.1.18/t3 --version)"

  local codex_version
  codex_version="$(codex --version)"
  if ! codex_runtime_version_compatible "$codex_version" "$EXPECTED_CODEX_VERSION" "${1:-false}"; then
    printf 'Expected Codex CLI %s, found %s.\n' \
      "$EXPECTED_CODEX_VERSION" "$codex_version" >&2
    exit 1
  fi

  adb version | grep -qF "${EXPECTED_PLATFORM_TOOLS_VERSION}-" \
    || { printf 'Expected Android platform-tools %s, found: %s\n' \
        "$EXPECTED_PLATFORM_TOOLS_VERSION" "$(adb version | head -n 2 | tr '\n' ' ')" >&2; exit 1; }

  assert_pin ".nvmrc" "24.18.0"
  assert_pin ".node-version" "24.18.0"
  assert_pin ".python-version" "3.14.6"

  if ! unshare --user --map-root-user true; then
    printf '%s\n' \
      "Codex sandbox prerequisite failed: unprivileged user namespaces are unavailable." >&2
    exit 1
  fi
}

bootstrap_repo_git() {
  # Repo-local settings that live in .git (untracked) but are required for the
  # gates to apply on every clone (previously a manual bootstrap — automated
  # here per Story 1.3).
  git config core.hooksPath .githooks
  git config user.email "StirlingGoetz@users.noreply.github.com"
  git config user.name "StirlingGoetz"
}

install_project_deps() {
  if [[ ! -f package.json ]]; then
    printf '%s\n' \
      "Devcontainer toolchain verified." \
      "No package.json exists yet, so no project dependencies were installed."
    return 0
  fi

  local package_manager
  package_manager="$(
    node -e 'const p = require("./package.json"); process.stdout.write(p.packageManager ?? "")'
  )"
  assert_equal "package.json packageManager" \
    "pnpm@${EXPECTED_PNPM_VERSION}+sha512.${EXPECTED_PNPM_SHA512}" "$package_manager"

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
}

main() {
  local runtime_updates=false
  # EC-10: an unknown argument must never fall through into the full flow
  # (the full flow mutates the live global gitconfig).
  case "${1:-}" in
    --credential-channel-only)
      setup_credential_channel
      return 0
      ;;
    --runtime-init) runtime_updates=true ;;
    "") ;;
    *)
      printf 'unknown argument: %s (expected no args, --runtime-init or --credential-channel-only)\n' "$1" >&2
      return 2
      ;;
  esac

  cd /workspace

  # Same volume-ownership normalization as onCreateCommand — single
  # implementation, tolerant of the extension manager's concurrent cleanup.
  bash "$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)/on-create.sh"
  chmod 700 "${CANON_CREDENTIALS_DIR}" "${CANON_CREDENTIALS_DIR}/gh" 2>/dev/null || true

  verify_toolchain "$runtime_updates"
  setup_credential_channel
  bootstrap_repo_git

  install_project_deps

  # BMAD toolchain contract (verify-first; installs only what is missing).
  bash .devcontainer/install-bmad.sh ensure --workspace /workspace

  # The project lock does not install this checkout-local OpenCode factory.
  # Leave a working pointer and its config watcher untouched on restart.
  local adapter="tools/opencode-infinite-header-timeout/verify-dependencies.mjs"
  if ! node "$adapter" ready >/dev/null 2>&1; then
    timeout 240 node "$adapter" install
    node "$adapter" ready
  fi
}

# Serialize the container command and an editor/CLI post-create hook using the
# existing script inode, without creating a writable lock-file path.
if [[ -z "${1:-}" || "${1:-}" == --runtime-init ]]; then
  exec 8<"${BASH_SOURCE[0]}"
  flock -w 600 8 || { printf '%s\n' 'post-create: initialization lock timed out' >&2; exit 1; }
fi
main "$@"
