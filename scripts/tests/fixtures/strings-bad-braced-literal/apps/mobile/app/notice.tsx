// PLANTED VIOLATION (loop step 8, review EC-2/BH-5):
// a bare string literal spanning an entire JSX expression-brace pair is the
// cheapest smuggle of hardcoded copy — the brace does not launder raw copy
// into a keyed reference. Channel 1.5 fires here (literal flanked by { and }
// in the masked code, not an attribute assignment); {strings.x} keyed refs
// carry no literal and stay legal. needles.txt line 1 is the planted value
// (unique; report asserts it is named byte-intact), line 2 names the file.
export default function NoticeScreen() {
	return <Text>{"Copper lighthouse madrigal fern"}</Text>;
}
