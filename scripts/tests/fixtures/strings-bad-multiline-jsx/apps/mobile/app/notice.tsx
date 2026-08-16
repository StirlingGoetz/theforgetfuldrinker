// PLANTED VIOLATION (hardening arm of scripts/tests/test-externalized-strings.sh):
// a multi-line JSX text node outside the strings module must FAIL the gate —
// the masked-code `>...<` channel admits newlines inside text children, so copy
// cannot hide by wrapping across lines. needles.txt line 1 is the contiguous
// first line (present verbatim in this file AND inside the gate's normalized
// violation report); line 2 names the offending file.
export default function NoticeScreen() {
	return (
		<Text>
			Juniper wagon beacon lullaby
			overture ringing tower bell
		</Text>
	);
}
