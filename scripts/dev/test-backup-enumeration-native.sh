#!/usr/bin/env bash
# R1 strict-query JVM lane. No device, install, prebuild or implicit fallback.
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/dev/lib-filter.sh"
ANDROID="$REPO_ROOT/apps/mobile/android"
MODULE="$REPO_ROOT/apps/mobile/modules/project015-backup-tree"
SELECTED="expo.modules.project015backuptree.StrictTreeQueryCoreTest"
REPORT="$MODULE/android/build/test-results/testDebugUnitTest/TEST-$SELECTED.xml"
MODE="${1:---test}"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-17-openjdk-amd64}"
export ANDROID_HOME="${ANDROID_HOME:-/opt/android-sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$PATH"
task_pid=""
operation=0
scratch="$(mktemp -d)" || exit 98
cleanup() {
  local result=$?
  trap - EXIT INT TERM
  if [ -n "$task_pid" ] && kill -0 "$task_pid" 2>/dev/null; then
    kill -TERM -- "-$task_pid" 2>/dev/null || result=96
    wait "$task_pid" 2>/dev/null || true
  fi
  # Only this run's exact scratch directory and selected generated report are owned.
  python3 - "$scratch" "$REPORT" <<'PY'
from pathlib import Path
import shutil, sys
shutil.rmtree(sys.argv[1])
Path(sys.argv[2]).unlink(missing_ok=True)
PY
  [ "$?" -eq 0 ] || { echo 'CLEANUP: native wrapper state could not be restored' >&2; result=96; }
  exit "$result"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
gradle_run() {
  operation=$((operation + 1))
  setsid "$ANDROID/gradlew" -p "$ANDROID" --no-daemon --console=plain "$@" > "$scratch/gradle-$operation.log" 2>&1 &
  task_pid=$!
  local result=0
  wait "$task_pid" || result=$?
  task_pid=""
  cat "$scratch/gradle-$operation.log"
  if [ -n "${R1_NATIVE_EVIDENCE_DIR:-}" ]; then
    mkdir -p "$R1_NATIVE_EVIDENCE_DIR"
    cp "$scratch/gradle-$operation.log" "$R1_NATIVE_EVIDENCE_DIR/${MODE#--}-$operation.log"
  fi
  return "$result"
}
native_run() {
  [ -x "$ANDROID/gradlew" ] || { echo 'PRECONDITION-MISSING: canonical Android prebuild absent'; return 95; }
  [ -x "$JAVA_HOME/bin/java" ] || { echo 'PRECONDITION-MISSING: JDK17 absent'; return 95; }
  [ -d "$ANDROID_HOME/platforms" ] || { echo 'PRECONDITION-MISSING: Android SDK absent'; return 95; }
  case "$MODE" in
    --discover)
      (cd "$REPO_ROOT/apps/mobile" && node "$(node -p "require.resolve('expo-modules-autolinking/bin/expo-modules-autolinking.js', {paths:[require.resolve('expo/package.json')]})")" resolve --platform android --json) > "$scratch/autolink.json" || return
      python3 - "$scratch/autolink.json" "${R1_NATIVE_EVIDENCE_DIR:-}" <<'PY'
from pathlib import Path
import sys,json
p=Path(sys.argv[1]);d=json.loads(p.read_text())
selected=[x for x in d['modules'] if x['packageName']=='project015-backup-tree']
assert len(selected)==1, 'missing/duplicate local module registration'
print('Selected native module:',json.dumps(selected))
if sys.argv[2]:
    out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True);(out/'autolink.json').write_bytes(p.read_bytes())
PY
      [ "$?" -eq 0 ] || return 95
      gradle_run projects :project015-backup-tree:tasks --all
      ;;
    --graphs)
      # Exact selected transitive artifacts/checksums; this is evidence, never security approval.
      cat > "$scratch/graphs.gradle" <<'GROOVY'
import groovy.json.JsonOutput
import java.security.MessageDigest
gradle.projectsEvaluated {
  if (rootProject.findProject(':app') == null || rootProject.findProject(':project015-backup-tree') == null) return
  [rootProject, rootProject.project(':app'), rootProject.project(':project015-backup-tree')].each { target ->
  target.tasks.register('r1CaptureSelectedGraphs') {
    doLast {
      def result = []
      def capture = { owner, configuration ->
        def incoming = configuration.incoming
        def artifacts = incoming.artifactView { view ->
          view.componentFilter { id -> id instanceof org.gradle.api.artifacts.component.ModuleComponentIdentifier }
        }.artifacts.artifacts.collect { artifact ->
          def digest = MessageDigest.getInstance('SHA-256')
          artifact.file.withInputStream { stream ->
            byte[] buffer = new byte[65536]; int count
            while ((count = stream.read(buffer)) > 0) digest.update(buffer, 0, count)
          }
          [id: artifact.id.componentIdentifier.displayName, artifact: artifact.id.displayName,
           extension: artifact.file.name.tokenize('.').last(), file: artifact.file.absolutePath,
           sha256: digest.digest().encodeHex().toString()]
        }
        result << [owner: owner, configuration: configuration.name,
          components: incoming.resolutionResult.allComponents.collect { component ->
            [id: component.id.displayName, reasons: component.selectionReason.descriptions.collect { it.description }]
          }, dependencies: incoming.resolutionResult.allDependencies.collect { edge ->
            [from: edge.from.id.displayName, requested: edge.requested.displayName,
             selected: edge instanceof org.gradle.api.artifacts.result.ResolvedDependencyResult ? edge.selected.id.displayName : null,
             constraint: edge.constraint]
          }, artifacts: artifacts]
      }
      if (target.path != ':') {
        def names = target.path == ':app' ? ['debugCompileClasspath','debugRuntimeClasspath','releaseCompileClasspath','releaseRuntimeClasspath'] :
          ['debugCompileClasspath','debugRuntimeClasspath','debugUnitTestCompileClasspath','debugUnitTestRuntimeClasspath']
        names.each { name -> capture(target.path, target.configurations.getByName(name)) }
      }
      capture(target.path + ':buildscript', target.buildscript.configurations.getByName('classpath'))
      def suffix = target.path == ':' ? 'root' : target.name
      new File(System.getenv('R1_GRAPH_OUTPUT') + '-' + suffix + '.json').text = JsonOutput.prettyPrint(JsonOutput.toJson(result)) + '\n'
      println('Selected dependency graphs: ' + result.size())
    }
  }
  }
}
GROOVY
      export R1_GRAPH_OUTPUT="$scratch/selected-graphs.json"
      local graph_result=0
      gradle_run --init-script "$scratch/graphs.gradle" :r1CaptureSelectedGraphs :app:r1CaptureSelectedGraphs :project015-backup-tree:r1CaptureSelectedGraphs || graph_result=$?
      if [ -n "${R1_NATIVE_EVIDENCE_DIR:-}" ]; then
        python3 - "$scratch" "$R1_NATIVE_EVIDENCE_DIR" <<'PY2'
from pathlib import Path
import sys
for source in Path(sys.argv[1]).glob('selected-graphs.json-*.json'):
    (Path(sys.argv[2])/source.name).write_bytes(source.read_bytes())
PY2
      fi
      return "$graph_result"
      ;;
    --test)
      python3 - "$REPORT" "$scratch/start" <<'PY'
from pathlib import Path
import sys,time
Path(sys.argv[1]).unlink(missing_ok=True)
Path(sys.argv[2]).write_text(str(time.time_ns()))
PY
      local task_result=0
      gradle_run :project015-backup-tree:testDebugUnitTest --tests "$SELECTED" --rerun-tasks || task_result=$?
      # Even on behavioral RED, distinguish a fresh, executed assertion failure from compile/discovery errors.
      python3 - "$REPORT" "$scratch/start" "${R1_NATIVE_EVIDENCE_DIR:-}" <<'PY'
from pathlib import Path
import sys,xml.etree.ElementTree as ET,hashlib,json
p=Path(sys.argv[1]); start=int(Path(sys.argv[2]).read_text())
if not p.exists() or p.stat().st_mtime_ns < start:
    raise SystemExit('PRECONDITION-MISSING: no current-run selected JUnit XML (not acceptance RED)')
raw=p.read_bytes(); root=ET.fromstring(raw)
tests=int(root.attrib['tests']); failures=int(root.attrib['failures']); errors=int(root.attrib['errors']); skipped=int(root.attrib.get('skipped','0'))
names=[t.attrib['name'] for t in root.findall('testcase')]
required=[f'EG_J{i:02}' for i in range(1,11)]
if tests <= 0 or skipped or any(not any(n.startswith(k) for n in names) for k in required):
    raise SystemExit('NON-VACUITY: missing/skipped EG-J cases')
print(f'Test Suites: 1 total\nTests: {failures+errors} failed, {tests-failures-errors-skipped} passed, {tests} total')
record={'tests':tests,'failures':failures,'errors':errors,'skipped':skipped,'names':names,'xmlSha256':hashlib.sha256(raw).hexdigest(),'scope':'production pure JVM core only; no Android/provider/bridge/device claim'}
if sys.argv[3]:
    out=Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
    (out/p.name).write_bytes(raw);(out/'junit-counts.json').write_text(json.dumps(record,indent=2)+'\n')
for t in root.findall('testcase'):
    for failure in list(t.findall('failure'))+list(t.findall('error')):
        print(f"FAIL [{t.attrib['name']}]: {failure.attrib.get('message','')}")
raise SystemExit(1 if failures or errors else 0)
PY
      local xml_result=$?
      [ "$xml_result" -eq 0 ] || return "$xml_result"
      return "$task_result"
      ;;
    *) echo 'usage: test-backup-enumeration-native.sh [--test|--discover|--graphs]' >&2; return 2 ;;
  esac
}
run_capped "R1 strict backup enumeration $MODE" -- native_run
