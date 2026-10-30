#!/usr/bin/env bash
# Functional regression matrix for sensitive-path routing and exact evidence binding.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="devcontainer qualification gate"
SCRATCH="$(mktemp -d)"
qualify_job=""
cleanup() {
  local outcome=$?
  trap - EXIT
  if [[ -n "$qualify_job" ]] && jobs -pr | grep -qx "$qualify_job"; then
    kill -TERM "$qualify_job" 2>/dev/null || true
    wait "$qualify_job" 2>/dev/null || true
  fi
  rm -rf "$SCRATCH"
  exit "$outcome"
}
trap cleanup EXIT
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
    printf '%s\n' "$workspace" >"$FAKE_STATE/workspace"
    echo build >>"$FAKE_STATE/build.calls"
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
    echo probe >>"$FAKE_STATE/probe.calls"
    if [[ "${FAKE_PROBE_BARRIER:-0}" == 1 ]]; then
      exec 7<>"$FAKE_STATE/probe.release"
      echo waiting >"$FAKE_STATE/probe.ready"
      read -r -t 15 release <&7 || exit 5
      [[ "$release" == release ]] || exit 6
    fi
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
# Explicit bounded barrier proves one proof lifecycle owns admission through cleanup.
lock_inode="$(stat -c %i "$receipt.lock")"
mkfifo "$FAKE_STATE/probe.release"
timeout 20s env FAKE_PROBE_BARRIER=1 DEVCONTAINER_CLI="$FAKE_BIN/devcontainer" DEVCONTAINER_DOCKER="$FAKE_BIN/docker" \
  "$REPO/scripts/dev/devcontainer-qualification.sh" qualify "$UNRELATED" "$SENSITIVE" >"$SCRATCH/admitted.out" 2>&1 &
qualify_job=$!
deadline=$((SECONDS + 10))
until [[ -s "$FAKE_STATE/probe.ready" ]]; do
  (( SECONDS < deadline )) || { cat "$SCRATCH/admitted.out" >&2; fail_case 'admitted probe did not reach barrier'; exit 1; }
  sleep .05
done
first_workspace="$(cat "$FAKE_STATE/workspace")"
first_coordination_metadata="$(stat -c '%a:%z' "$REPO/.git/devcontainer-qualification")"
first_builds="$(wc -l <"$FAKE_STATE/build.calls")"
first_probes="$(wc -l <"$FAKE_STATE/probe.calls")"
if [[ ! -e "$receipt" && -d "$first_workspace" ]]; then pass_case; else fail_case 'admitted writer did not invalidate prior proof or retain worktree'; fi
if "$REPO/scripts/dev/devcontainer-qualification.sh" verify "$UNRELATED" "$SENSITIVE" >"$SCRATCH/busy-verify.out" 2>&1; then
  fail_case 'verify admitted while exclusive qualification owns proof'
elif grep -q 'busy' "$SCRATCH/busy-verify.out"; then pass_case; else fail_case 'verify rejected without proving busy admission'; fi
if DEVCONTAINER_CLI="$FAKE_BIN/devcontainer" DEVCONTAINER_DOCKER="$FAKE_BIN/docker" \
  "$REPO/scripts/dev/devcontainer-qualification.sh" qualify "$UNRELATED" "$SENSITIVE" >"$SCRATCH/busy-qualify.out" 2>&1; then
  fail_case 'overlapping qualifier admitted'
elif grep -q 'busy' "$SCRATCH/busy-qualify.out"; then pass_case; else fail_case 'overlapping qualifier rejected without proving busy admission'; fi
if [[ "$(wc -l <"$FAKE_STATE/build.calls")" == "$first_builds" &&
      "$(wc -l <"$FAKE_STATE/probe.calls")" == "$first_probes" &&
      "$(cat "$FAKE_STATE/workspace")" == "$first_workspace" && -d "$first_workspace" &&
      -s "$FAKE_STATE/probe.ready" && ! -e "$receipt" &&
      "$(stat -c '%a:%z' "$REPO/.git/devcontainer-qualification")" == "$first_coordination_metadata" ]]; then
  pass_case
else
  fail_case 'rejected overlap mutated admitted work/evidence or published proof'
fi
printf 'release\n' >"$FAKE_STATE/probe.release"
if wait "$qualify_job" && "$REPO/scripts/dev/devcontainer-qualification.sh" verify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1; then
  pass_case
else
  fail_case 'admitted writer did not publish verifiable proof after barrier release'
fi
qualify_job=""
if FAKE_PROBE_FAIL=1 DEVCONTAINER_CLI="$FAKE_BIN/devcontainer" DEVCONTAINER_DOCKER="$FAKE_BIN/docker" \
  "$REPO/scripts/dev/devcontainer-qualification.sh" qualify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1; then
  fail_case 'later admitted failed probe returned success'
elif "$REPO/scripts/dev/devcontainer-qualification.sh" verify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1; then
  fail_case 'later admitted failure left earlier overlapping success usable'
else
  pass_case
fi
if DEVCONTAINER_CLI="$FAKE_BIN/devcontainer" DEVCONTAINER_DOCKER="$FAKE_BIN/docker" \
  "$REPO/scripts/dev/devcontainer-qualification.sh" qualify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1 \
  && "$REPO/scripts/dev/devcontainer-qualification.sh" verify "$UNRELATED" "$SENSITIVE" >/dev/null 2>&1; then
  pass_case
else
  fail_case 'qualification did not recover after serialized failure'
fi
if [[ -f "$receipt.lock" && "$(stat -c %i "$receipt.lock")" == "$lock_inode" && ! -s "$receipt.lock" ]]; then
  pass_case
else
  fail_case 'persistent coordination lock inode changed or was removed'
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
