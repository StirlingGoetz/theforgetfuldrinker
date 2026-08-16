// PLANTED VIOLATION (red arm of scripts/tests/test-externalized-strings.sh):
// raw user-facing JSX text outside the strings module must FAIL the gate, named
// as file+value in the VIOLATION line. The planted value below is the fixture
// needle — it must stay unique (absent from gate and harness sources); the
// harness reads it back from needles.txt, never from its own source.
export default function NoticeScreen() {
	return <Text>Porcupine umbrella semaphore lavender</Text>;
}
