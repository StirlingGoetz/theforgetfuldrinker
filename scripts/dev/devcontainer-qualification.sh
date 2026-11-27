#!/usr/bin/env bash
# Commit-bound Dev Containers qualification. Builds only disposable resources;
# it never runs `devcontainer up` and never addresses the live 015 container.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMMAND="${1:-}"
BASE_REF="${2:-}"
CANDIDATE_REF="${3:-}"

fail() {
  echo "devcontainer qualification: RED — $*" >&2
  exit 1
}

usage() {
  echo "usage: $0 detect|qualify|verify <base-commit> <candidate-commit>" >&2
  exit 2
}

[ -n "$COMMAND" ] && [ -n "$BASE_REF" ] && [ -n "$CANDIDATE_REF" ] || usage

BASE="$(git -C "$REPO_ROOT" rev-parse --verify "${BASE_REF}^{commit}" 2>/dev/null)" \
  || fail "base is not a commit: $BASE_REF"
if [ "$COMMAND" = "detect" ]; then
  CANDIDATE="$(git -C "$REPO_ROOT" rev-parse --verify "$CANDIDATE_REF" 2>/dev/null)" \
    || fail "candidate is not a Git object: $CANDIDATE_REF"
else
  CANDIDATE="$(git -C "$REPO_ROOT" rev-parse --verify "${CANDIDATE_REF}^{commit}" 2>/dev/null)" \
    || fail "candidate is not a commit: $CANDIDATE_REF"
fi
TREE="$(git -C "$REPO_ROOT" rev-parse "${CANDIDATE}^{tree}")"
COMMON_GIT_DIR="$(git -C "$REPO_ROOT" rev-parse --path-format=absolute --git-common-dir)"
RECEIPT_DIR="$COMMON_GIT_DIR/devcontainer-qualification"
RECEIPT="$RECEIPT_DIR/${TREE}.receipt"

is_sensitive_path() {
  case "$1" in
    .devcontainer|.devcontainer/*|Dockerfile|Dockerfile.*|*/Dockerfile|*/Dockerfile.*|.dockerignore|*/.dockerignore|package.json|pnpm-lock.yaml|pnpm-workspace.yaml|scripts/dev/devcontainer-qualification.sh|scripts/gates/check-devcontainer-qualification.sh|scripts/dev/test-integration.sh|scripts/check-all.sh|.githooks/pre-merge-commit|.githooks/prepare-commit-msg)
      return 0
      ;;
    *)
      return 1
      ;;
  esac
}

sensitive_paths() {
  local path
  while IFS= read -r -d '' path; do
    if is_sensitive_path "$path"; then
      printf '%s\n' "$path"
    fi
  done < <(git -C "$REPO_ROOT" diff --name-only -z --diff-filter=ACDMRT "$BASE" "$CANDIDATE")
}

SENSITIVE_PATHS="$(sensitive_paths)"
if [ "$COMMAND" = "detect" ]; then
  if [ -n "$SENSITIVE_PATHS" ]; then
    printf 'devcontainer qualification: REQUIRED\n%s\n' "$SENSITIVE_PATHS"
    exit 0
  fi
  echo "devcontainer qualification: not required"
  exit 1
fi

if [ -z "$SENSITIVE_PATHS" ]; then
  echo "devcontainer qualification: PASS — no sensitive paths changed in ${BASE}..${CANDIDATE}"
  exit 0
fi

receipt_value() {
  local key="$1"
  awk -F '\t' -v key="$key" '$1 == key { print substr($0, index($0, "\t") + 1); exit }' "$RECEIPT"
}

verify_receipt() {
  [ -f "$RECEIPT" ] || fail "sensitive changes require evidence for candidate $CANDIDATE (run: scripts/dev/devcontainer-qualification.sh qualify $BASE $CANDIDATE)"
  [ "$(receipt_value format)" = "1" ] || fail "unsupported receipt format: $RECEIPT"
  [ "$(receipt_value result)" = "pass" ] || fail "receipt is not green: $RECEIPT"
  [ "$(receipt_value base_commit)" = "$BASE" ] || fail "receipt base does not match $BASE"
  [ "$(receipt_value candidate_commit)" = "$CANDIDATE" ] || fail "receipt candidate does not match $CANDIDATE"
  [ "$(receipt_value candidate_tree)" = "$TREE" ] || fail "receipt tree does not match $TREE"
  local recorded_checksum actual_checksum
  recorded_checksum="$(receipt_value receipt_sha256)"
  actual_checksum="$(sed '/^receipt_sha256[[:space:]]/d' "$RECEIPT" | sha256sum | awk '{print $1}')"
  [ -n "$recorded_checksum" ] && [ "$recorded_checksum" = "$actual_checksum" ] \
    || fail "receipt checksum mismatch: $RECEIPT"
  local -a native_proof=()
  mapfile -t native_proof < <(awk -F '\t' '$1 == "probe_log_sha256" { print $2 }' "$RECEIPT")
  [[ "${#native_proof[@]}" -eq 1 && "${native_proof[0]}" =~ ^[a-f0-9]{64}$ ]] \
    || fail "missing, duplicated or malformed native probe digest: $RECEIPT"
  echo "devcontainer qualification: PASS — exact candidate $CANDIDATE ($TREE) has verified evidence"
}

[ "$COMMAND" = "verify" ] || [ "$COMMAND" = "qualify" ] || usage
command -v flock >/dev/null 2>&1 || fail "flock is unavailable"
umask 077
mkdir -p "$RECEIPT_DIR"
# Retain this inode permanently: unlinking a locked file permits split admission.
exec 8>>"$RECEIPT.lock" || fail "cannot open candidate receipt lock"

if [ "$COMMAND" = "verify" ]; then
  flock --shared --nonblock 8 || fail "candidate receipt is busy with qualification"
  verify_receipt
  exit 0
fi
flock --exclusive --nonblock 8 || fail "candidate receipt is busy with qualification"

# Pipeline admission requires successful invalidation; refusal preserves the original proof unchanged.
rm -f -- "$RECEIPT" || fail "could not invalidate prior candidate receipt: $RECEIPT"
chmod 700 "$RECEIPT_DIR"

command -v git >/dev/null 2>&1 || fail "git is unavailable"
command -v sha256sum >/dev/null 2>&1 || fail "sha256sum is unavailable"

TMP_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/devcontainer-qualification.XXXXXX")"
WORKSPACE="$TMP_ROOT/workspace"
USER_DATA="$TMP_ROOT/user-data"
CONFIG_LOG="$TMP_ROOT/read-configuration.log"
BUILD_LOG="$TMP_ROOT/build.log"
PROBE_LOG="$TMP_ROOT/probe.log"
IMAGE="devcontainer-qualification-015:${TREE:0:24}"
WORKTREE_ADDED=0
IMAGE_CREATED=0

CLEANUP_ATTEMPTED=0
CLEANUP_STATUS=1
RECEIPT_TMP=""
cleanup_owned_resources() {
  local failed=0 images registrations
  CLEANUP_ATTEMPTED=1
  if [ "$IMAGE_CREATED" -eq 1 ]; then
    if images="$("$DOCKER_BIN" image ls --no-trunc --quiet --filter "reference=$IMAGE")"; then
      if [ -n "$images" ]; then
        "$DOCKER_BIN" image rm "$IMAGE" >/dev/null 2>&1 || failed=1
      fi
      if images="$("$DOCKER_BIN" image ls --no-trunc --quiet --filter "reference=$IMAGE")" && [ -z "$images" ]; then
        IMAGE_CREATED=0
      else
        failed=1
      fi
    else
      failed=1
    fi
  fi
  if [ "$WORKTREE_ADDED" -eq 1 ]; then
    if git -C "$REPO_ROOT" worktree remove --force "$WORKSPACE"; then
      if registrations="$(git -C "$REPO_ROOT" worktree list --porcelain)"; then
        if [[ "$registrations" == worktree\ * ]] && ! grep -Fxq "worktree $WORKSPACE" <<<"$registrations" && [ ! -e "$WORKSPACE" ]; then
          WORKTREE_ADDED=0
        else
          failed=1
        fi
      else
        failed=1
      fi
    else
      failed=1
    fi
  fi
  if [ "$failed" -eq 0 ]; then
    rm -rf -- "$TMP_ROOT" || failed=1
    [ ! -e "$TMP_ROOT" ] && [ ! -L "$TMP_ROOT" ] || failed=1
  fi
  CLEANUP_STATUS="$failed"
  if [ "$failed" -ne 0 ]; then
    echo "devcontainer qualification: cleanup failed/unknown; retained owned recovery paths: $TMP_ROOT (image $IMAGE; worktree $WORKSPACE)" >&2
  fi
  return "$failed"
}
cleanup() {
  local rc=$?
  if [ "$CLEANUP_ATTEMPTED" -eq 0 ]; then
    cleanup_owned_resources || rc=1
  elif [ "$CLEANUP_STATUS" -ne 0 ]; then
    rc=1
  fi
  if [ "$rc" -ne 0 ]; then
    rm -f -- "$RECEIPT"
    [ -z "$RECEIPT_TMP" ] || rm -f -- "$RECEIPT_TMP"
  fi
  exit "$rc"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

WORKTREE_ADDED=1
git -C "$REPO_ROOT" worktree add --quiet --detach "$WORKSPACE" "$CANDIDATE" \
  || fail "could not create disposable worktree for $CANDIDATE"
mkdir -p "$USER_DATA"

DOCKER_BIN="${DEVCONTAINER_DOCKER:-docker}"
command -v "$DOCKER_BIN" >/dev/null 2>&1 || fail "Docker CLI is unavailable: $DOCKER_BIN"
DOCKER_VERSIONS="$("$DOCKER_BIN" version --format '{{.Client.Version}}\t{{.Server.Version}}' 2>/dev/null)" \
  || fail "Docker client/server is unavailable"

CLI_MODE=""
CLI_BIN=""
if [ -n "${DEVCONTAINER_CLI:-}" ]; then
  CLI_MODE="native"
  CLI_BIN="$DEVCONTAINER_CLI"
elif command -v devcontainer >/dev/null 2>&1 && devcontainer --version >/dev/null 2>&1; then
  CLI_MODE="native"
  CLI_BIN="$(command -v devcontainer)"
elif command -v cmd.exe >/dev/null 2>&1 && cmd.exe /d /c devcontainer.cmd --version >/dev/null 2>&1; then
  CLI_MODE="windows"
  CLI_BIN="devcontainer.cmd"
else
  fail "a runnable Dev Containers CLI is required"
fi

run_devcontainer() {
  if [ "$CLI_MODE" = "native" ]; then
    "$CLI_BIN" "$@"
  else
    cmd.exe /d /c "$CLI_BIN" "$@"
  fi
}

if [ "$CLI_MODE" = "windows" ]; then
  CLI_WORKSPACE="$(wslpath -w "$WORKSPACE")"
  CLI_USER_DATA="$(wslpath -w "$USER_DATA")"
else
  CLI_WORKSPACE="$WORKSPACE"
  CLI_USER_DATA="$USER_DATA"
fi

CLI_VERSION="$(run_devcontainer --version 2>/dev/null | tr -d '\r' | head -1)"
[ -n "$CLI_VERSION" ] || fail "Dev Containers CLI version could not be read"

run_devcontainer read-configuration \
  --workspace-folder "$CLI_WORKSPACE" \
  --user-data-folder "$CLI_USER_DATA" \
  --include-merged-configuration >"$CONFIG_LOG" 2>&1 \
  || fail "real Dev Containers configuration resolution failed"

IMAGE_CREATED=1
run_devcontainer build \
  --workspace-folder "$CLI_WORKSPACE" \
  --user-data-folder "$CLI_USER_DATA" \
  --no-cache \
  --image-name "$IMAGE" >"$BUILD_LOG" 2>&1 \
  || fail "cache-free Dev Containers build failed"

"$DOCKER_BIN" image inspect "$IMAGE" >/dev/null 2>&1 \
  || fail "qualified image is absent after a successful build"

"$DOCKER_BIN" run --rm --network none --read-only \
  --tmpfs /tmp:rw,nosuid,nodev,noexec,size=64m \
  --user node --entrypoint /bin/bash "$IMAGE" -lc \
  'set -euo pipefail; test "$(id -u)" -ne 0; command -v node pnpm codex >/dev/null; node --version; pnpm --version; codex --version; test "$(T3CODE_CLOUDFLARED_PATH=/hostile T3CODE_TELEMETRY_ENABLED=true t3 --version)" = "t3 v0.1.11"; test "$(/opt/t3/0.1.11/t3 --version)" = "t3 v0.1.11"; test "$(stat -c %u /opt/t3/0.1.11/t3)" = 0; test -z "$(find /opt/t3 -xdev -perm /0222 -print -quit)"; test -d /opt/t3/0.1.11/client; test -d /opt/t3/0.1.11/lib; test -d /opt/t3/0.1.11/resource-monitor; test -d /opt/t3/0.1.11/node_modules; test ! -e /opt/devcontainer-tools/node_modules/t3; case "$(uname -m)" in x86_64) count=3752; digest=f13dd1f37eb2f719b41f45219b3800412799c80f724b022839b8a133e21aced1 ;; aarch64) count=3743; digest=0006f3ed819f7517205bf6a211b1df1e49b1479d31e1f43d4f42391453e3d5ac ;; *) exit 1 ;; esac; test "$(find /opt/t3/0.1.11 -type f | wc -l)" = "$count"; printf "%s  %s\n" "$digest" /opt/t3/0.1.11/t3 | sha256sum --check --strict; printf "native-t3-payload: pass\n"' \
  >"$PROBE_LOG" 2>&1 || fail "networkless non-root login-shell probe failed"

CONFIG_SHA="$(sha256sum "$CONFIG_LOG" | awk '{print $1}')"
BUILD_SHA="$(sha256sum "$BUILD_LOG" | awk '{print $1}')"
PROBE_SHA="$(sha256sum "$PROBE_LOG" | awk '{print $1}')"
DIFF_SHA="$(git -C "$REPO_ROOT" diff --binary "$BASE" "$CANDIDATE" | sha256sum | awk '{print $1}')"
IMAGE_ID="$("$DOCKER_BIN" image inspect --format '{{.Id}}' "$IMAGE")" || fail "image identity query failed"
[ -n "$IMAGE_ID" ] || fail "image identity is empty"
CANDIDATE_STATUS="$(git -C "$WORKSPACE" status --porcelain=v1)" || fail "candidate status query failed"
[ -z "$CANDIDATE_STATUS" ] || fail "qualification mutated the disposable candidate worktree"
# Evidence is publishable only after owned resources are verifiably absent.
cleanup_owned_resources || fail "owned resource cleanup was not confirmed"
mkdir -p "$RECEIPT_DIR"
chmod 700 "$RECEIPT_DIR"
RECEIPT_TMP="$RECEIPT.tmp.$$"
umask 077
{
  printf 'format\t1\n'
  printf 'result\tpass\n'
  printf 'base_commit\t%s\n' "$BASE"
  printf 'candidate_commit\t%s\n' "$CANDIDATE"
  printf 'candidate_tree\t%s\n' "$TREE"
  printf 'critical_diff_sha256\t%s\n' "$DIFF_SHA"
  printf 'devcontainer_cli_version\t%s\n' "$CLI_VERSION"
  printf 'docker_versions\t%s\n' "$DOCKER_VERSIONS"
  printf 'image_id\t%s\n' "$IMAGE_ID"
  printf 'read_configuration_sha256\t%s\n' "$CONFIG_SHA"
  printf 'build_log_sha256\t%s\n' "$BUILD_SHA"
  printf 'probe_log_sha256\t%s\n' "$PROBE_SHA"
  printf 'qualified_at_utc\t%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
} >"$RECEIPT_TMP"
printf 'receipt_sha256\t%s\n' "$(sha256sum "$RECEIPT_TMP" | awk '{print $1}')" >>"$RECEIPT_TMP"
mv "$RECEIPT_TMP" "$RECEIPT"
verify_receipt
echo "devcontainer qualification: evidence stored outside the worktree at $RECEIPT"
