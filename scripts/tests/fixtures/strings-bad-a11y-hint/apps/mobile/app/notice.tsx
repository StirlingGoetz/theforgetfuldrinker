// PLANTED VIOLATION (hardening arm of scripts/tests/test-externalized-strings.sh):
// the maintained user-facing prop list pins accessibilityHint alongside
// accessibilityLabel/placeholder — a literal here must FAIL the gate, named
// file+value. The planted value is the fixture needle — unique, absent from
// gate and harness sources; the harness reads it back from needles.txt.
// Exactly one violation lives in this fixture: the hint prop literal.
export default function NoticeScreen() {
	return <TextInput accessibilityHint="Zephyr mandolin corncob velvet" />;
}
