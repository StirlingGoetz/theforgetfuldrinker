// PLANTED VIOLATION (red arm of scripts/tests/test-externalized-strings.sh):
// a string literal passed to a maintained user-facing prop (accessibilityLabel)
// must FAIL the gate, named as file+value. The planted value is the fixture
// needle — unique, absent from gate and harness sources; the harness reads it
// back from needles.txt. Exactly one violation lives in this fixture: the prop.
export default function NoticeScreen() {
	return <Pressable accessibilityLabel="Quicksilver candelabra notebook flute" />;
}
