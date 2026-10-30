#!/usr/bin/env bash
# Functional regression matrix for sensitive-path routing and exact evidence binding.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="devcontainer qualification gate"
SCRATCH="$(mktemp -d)"
trap 'rm -rf "$SCRATCH"' EXIT
FAILURES=()
PASSES=0

fail_case() { FAILURES+=("$1"); }
pass_case() { PASSES=$((PASSES + 1)); }

REPO="$SCRATCH/repo"
FAKE_BIN="$SCRATCH/bin"
FAKE_STATE="$SCRATCH/state"
mkdir -p "$REPO/scripts/dev" "$FAKE_BIN" "$FAKE_STATE"
cp "$REPO_ROOT/scripts/dev/devcontainer-qualification.sh" "$REPO/scripts/dev/"
chmod +x "$REPO/scripts/dev/devcontainer-qualification.sh"
git -C "$REPO" init -q -b main
git -C "$REPO" config user.email test@example.invalid
git -C "$REPO" config user.name Test
printf 'baseline\n' >"$REPO/README.md"
git -C "$REPO" add .
git -C "$REPO" commit -q -m baseline
BASE="$(git -C "$REPO" rev-parse HEAD)"

printf 'ordinary documentation\n' >"$REPO/notes.md"
git -C "$REPO" add notes.md
git -C "$REPO" commit -q -m unrelated
UNRELATED="$(git -C "$REPO" rev-parse HEAD)"
if "$REPO/scripts/dev/devcontainer-qualification.sh" detect "$BASE" "$UNRELATED" >/dev/null 2>&1; then
  fail_case "unrelated documentation incorrectly required qualification"
else
  pass_case
fi

mkdir -p "$REPO/.devcontainer"
printf '{"name":"fixture"}\n' >"$REPO/.devcontainer/devcontainer.json"
git -C "$REPO" add .devcontainer/devcontainer.json
git -C "$REPO" commit -q -m sensitive
SENSITIVE="$(git -C "$REPO" rev-parse HEAD)"
DETECTED="$($REPO/scripts/dev/devcontainer-qualification.sh detect "$UNRELATED" "$SENSITIVE" 2>&1 || true)"
if printf '%s\n' "$DETECTED" | grep -q '^.devcontainer/devcontainer.json$'; then
  pass_case
else
  fail_case "real .devcontainer edit was not selected by base-to-candidate diff"
fi

cat >"$FAKE_BIN/devcontainer" <<'FAKECLI'
#!/usr/bin/env bash
set -euo pipefail
if [ "${1:-}" = "--version" ]; then echo 0.80.test; exit 0; fi
command="$1"; shift
workspace=""; image=""; no_cache=0
while [ "$#" -gt 0 ]; do
  case "$1" in
    --workspace-folder) workspace="$2"; shift 2 ;;
    --image-name) image="$2"; shift 2 ;;
    --no-cache) no_cache=1; shift ;;
    --user-data-folder) test -d "$2"; shift 2 ;;
    --include-merged-configuration) shift ;;
    *) shift ;;
  esac
done
test -f "$workspace/.devcontainer/devcontainer.json"
case "$command" in
  read-configuration) printf '{"workspace":"%s"}\n' "$workspace" ;;
  build)
    test "$no_cache" -eq 1
    test -n "$image"
    printf '%s\n' "$image" >"$FAKE_STATE/image"
    echo build-complete
    ;;
  *) exit 2 ;;
esac
FAKECLI
cat >"$FAKE_BIN/docker" <<'FAKEDOCKER'
#!/usr/bin/env bash
set -euo pipefail
case "$1" in
  version) printf '29.test\t29.test\n' ;;
  image)
    case "$2" in
      inspect) exit 0 ;;
      rm) exit 0 ;;
      *) exit 2 ;;
    esac
    ;;
  run)
    probe="${!#}"
    [[ "$probe" == *'/opt/t3/0.1.2/t3 --version'* && "$probe" == *'T3CODE_CLOUDFLARED_PATH=/hostile'* && "$probe" == *'sha256sum --check --strict'* && "$probe" == *'resource-monitor'* && "$probe" != *'node /opt/devcontainer-tools'* ]] || exit 3
    [[ "${FAKE_PROBE_FAIL:-0}" != 1 ]] || exit 4
    echo 'native-t3-payload: pass'
    ;;
  *) exit 2 ;;
esac
FAKEDOCKER
chmod +x "$FAKE_BIN/devcontainer" "$FAKE_BIN/docker"
export FAKE_STATE

if DEVCONTAINER_CLI="$FAKE_BIN/devcontainer" DEVCONTAINER_DOCKER="$FAKE_BIN/docker" \
  "$REPO/scripts/dev/devcontainer-qualification.sh" qualify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1 \
  && "$REPO/scripts/dev/devcontainer-qualification.sh" verify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1; then
  pass_case
else
  fail_case "real qualification flow did not create verifiable exact-candidate evidence"
fi

# Consumer must reject missing/malformed proof even with a fresh envelope checksum.
receipt="$REPO/.git/devcontainer-qualification/$(git -C "$REPO" rev-parse "${SENSITIVE}^{tree}").receipt"
cp "$receipt" "$SCRATCH/original.receipt"
for proof in missing failed malformed duplicate; do
  sed '/^receipt_sha256[[:space:]]/d; /^probe_log_sha256[[:space:]]/d' "$SCRATCH/original.receipt" >"$receipt"
  case "$proof" in
    failed) printf 'probe_log_sha256\tfailed\n' >>"$receipt" ;;
    duplicate) grep '^probe_log_sha256[[:space:]]' "$SCRATCH/original.receipt" >>"$receipt"; grep '^probe_log_sha256[[:space:]]' "$SCRATCH/original.receipt" >>"$receipt" ;;
    malformed) printf 'probe_log_sha256\tdeadbeef\n' >>"$receipt" ;;
  esac
  checksum="$(sha256sum "$receipt" | awk '{print $1}')"
  printf 'receipt_sha256\t%s\n' "$checksum" >>"$receipt"
  if "$REPO/scripts/dev/devcontainer-qualification.sh" verify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1; then
    fail_case "consumer accepted $proof native probe digest"
  else
    pass_case
  fi
done
cp "$SCRATCH/original.receipt" "$receipt"
if "$REPO/scripts/dev/devcontainer-qualification.sh" verify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1; then
  pass_case
else
  fail_case 'prior genuine successful receipt was not usable before repeat failure'
fi
if FAKE_PROBE_FAIL=1 DEVCONTAINER_CLI="$FAKE_BIN/devcontainer" DEVCONTAINER_DOCKER="$FAKE_BIN/docker" \
  "$REPO/scripts/dev/devcontainer-qualification.sh" qualify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1; then
  fail_case 'failed native probe produced green qualification'
else
  pass_case
fi
if "$REPO/scripts/dev/devcontainer-qualification.sh" verify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1; then
  fail_case 'failed native probe left usable proof'
else
  pass_case
fi
if DEVCONTAINER_CLI="$FAKE_BIN/devcontainer" DEVCONTAINER_DOCKER="$FAKE_BIN/docker" \
  "$REPO/scripts/dev/devcontainer-qualification.sh" qualify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1 \
  && "$REPO/scripts/dev/devcontainer-qualification.sh" verify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1; then
  pass_case
else
  fail_case 'successful requalification did not recover from failed repeat probe'
fi
printf 'candidate moved\n' >>"$REPO/notes.md"
git -C "$REPO" add notes.md
git -C "$REPO" commit -q -m moved
MOVED="$(git -C "$REPO" rev-parse HEAD)"
if "$REPO/scripts/dev/devcontainer-qualification.sh" verify "$UNRELATED" "$MOVED" >/dev/null 2>&1; then
  fail_case "evidence for the previous candidate remained valid after HEAD moved"
else
  pass_case
fi

git -C "$REPO" rm -q .devcontainer/devcontainer.json
git -C "$REPO" commit -q -m delete-sensitive
DELETED="$(git -C "$REPO" rev-parse HEAD)"
if "$REPO/scripts/dev/devcontainer-qualification.sh" detect "$MOVED" "$DELETED" >/dev/null 2>&1; then
  pass_case
else
  fail_case "deleting a devcontainer file did not require qualification"
fi

if [ "${#FAILURES[@]}" -gt 0 ]; then
  printf 'FAIL [%s]: %s\n' "$TEST_NAME" "${FAILURES[*]}" >&2
  exit 1
fi
echo "PASS [$TEST_NAME]: $PASSES cases — unrelated bypass, critical edit/delete routing, disposable real-flow evidence, exact-candidate invalidation"
