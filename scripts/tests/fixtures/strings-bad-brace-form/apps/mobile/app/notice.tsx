// PLANTED VIOLATION (hardening arm of scripts/tests/test-externalized-strings.sh):
// the attr={"..."} expression-brace form of a direct literal at a maintained
// user-facing prop must FAIL the gate exactly like the attr="..." form —
// the brace does not launder copy into a keyed reference (design §B channel 2).
// Exactly one violation lives in this fixture: the braced literal.
export default function NoticeScreen() {
	return <Pressable accessibilityLabel={"Kernel harbinger plumbago sonnet"} />;
}
