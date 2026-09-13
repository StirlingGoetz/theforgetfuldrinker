#!/usr/bin/env bash
# No device calls: exercise production capture/wait helpers against shell fixtures.
set -euo pipefail
REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
runner="$REPO_ROOT/scripts/e2e/run-shell-cold-start-arms.sh"
eval "$(awk '/^(adb_dev|fresh_ui_dump|wait_for_settle_paint)\(\) \{/ {capture=1} capture {print} capture && /^}/ {capture=0}' "$runner")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
export PAINT_TEST_TMP="$tmp"
node - "$tmp" <<'EOF'
const fs=require('node:fs');
const dir=process.argv[2];
fs.writeFileSync(`${dir}/uiautomator`, `#!/usr/bin/env bash
case "$PAINT_TEST_MODE" in
  fresh) printf '%s' '<hierarchy><node text="Catalog"/></hierarchy>' > "$2" ;;
  stale) exit 1 ;;
  absent) exit 0 ;;
  unreadable) mkdir "$2"; exit 0 ;;
esac
`, {mode:0o755});
fs.writeFileSync(`${dir}/adb`, '#!/usr/bin/env bash\nsleep 5\n', {mode:0o755});
EOF
export PATH="$tmp:$PATH"
printf '%s' '<hierarchy><node text="Catalog"/></hierarchy>' > "$tmp/window_dump.xml"
adb_owned() {
	[ "$1" = C1 ] && [ "$2" = shell ] || return 90
	printf '%s\n' "$3" >> "$tmp/capture-commands"
	local command="${3//\/sdcard\//$tmp/}"
	bash -c "$command"
}
for mode in stale absent unreadable; do
	export PAINT_TEST_MODE="$mode"
	if out="$(fresh_ui_dump C1)"; then echo "FAIL: $mode capture passed" >&2; exit 1; fi
	[ -z "$out" ] || { echo "FAIL: $mode returned stale paint" >&2; exit 1; }
done
export PAINT_TEST_MODE=fresh
out="$(fresh_ui_dump C1)"
[[ "$out" == *'text="Catalog"'* ]] || { echo 'FAIL: fresh capture missing' >&2; exit 1; }
wait_for_settle_paint C1 2 0 > "$tmp/paint-result"
grep -qF 'painted a pinned landing string' "$tmp/paint-result"
# The unreadable fixture is a directory, deliberately defeating file-only cleanup;
# remove only that known synthetic directory, then prove real captures were cleaned.
node - "$tmp" <<'EOF'
const assert=require('node:assert/strict');
const fs=require('node:fs');
const dir=process.argv[2];
const commands=fs.readFileSync(`${dir}/capture-commands`,'utf8').trim().split('\n');
const paths=commands.map(line=>line.match(/uiautomator dump (\/sdcard\/forgetfuldrinker-paint-[0-9-]+\.xml)/)[1]);
assert.equal(new Set(paths).size, paths.length, 'capture paths must be per-attempt');
for (const file of fs.readdirSync(dir).filter(name=>name.startsWith('forgetfuldrinker-paint-'))) {
  assert(fs.statSync(`${dir}/${file}`).isDirectory(), 'capture file was not cleaned');
  fs.rmdirSync(`${dir}/${file}`);
}
assert.equal(fs.readFileSync(`${dir}/window_dump.xml`,'utf8'), '<hierarchy><node text="Catalog"/></hierarchy>');
EOF
export PAINT_TEST_MODE=stale
started="$SECONDS"
if wait_for_settle_paint C1 1 0 > "$tmp/failed-result" 2>&1; then echo 'FAIL: stale paint satisfied wait' >&2; exit 1; fi
[ "$((SECONDS-started))" -le 2 ]
grep -qF 'within 1s' "$tmp/failed-result"
# A stalled ADB call consumes the remaining global wait budget, not its 30s cap.
ADB_BUDGET=30 SOCKET=tcp:fixture SERIAL=emulator-5554
adb_owned() { shift; adb_dev "$@"; }
started="$SECONDS"
if wait_for_settle_paint C1 1 0 > "$tmp/stalled-result" 2>&1; then echo 'FAIL: stalled ADB passed' >&2; exit 1; fi
[ "$((SECONDS-started))" -le 2 ]
grep -qF 'within 1s' "$tmp/stalled-result"
grep -qF 'wait_for_settle_paint "$label" 120 8' "$runner"
echo 'PASS [cold-start-fresh-paint]: failed-dump-stale-rejected=1 absent-output-rejected=1 failed-read-rejected=1 fresh-accepted=1 unique-cleanup=1 stale-wait-budget=1 stalled-adb-budget=1 original-120s-budget=1 device-calls=0'
