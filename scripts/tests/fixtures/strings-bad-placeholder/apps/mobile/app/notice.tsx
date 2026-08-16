// PLANTED VIOLATION (hardening arm of scripts/tests/test-externalized-strings.sh):
// placeholder is the third maintained user-facing prop — a literal here must
// FAIL the gate, named file+value. The planted value is the fixture needle —
// unique, absent from gate and harness sources; the harness reads it back from
// needles.txt. Exactly one violation lives in this fixture: the placeholder.
export default function NoticeScreen() {
	return <TextInput placeholder="Tangerine wheelbarrow opal freight" />;
}
