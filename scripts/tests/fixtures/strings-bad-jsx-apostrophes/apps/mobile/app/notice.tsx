// PLANTED VIOLATION (loop step 8, review EC-4/BH-6):
// ASCII-apostrophe JSX text — the app's sanctioned punctuation (six seeded
// values carry U+0027). The tokenizer is contraction-safe (letter-flanked `'`
// is never a string delimiter), so text with an ODD number of apostrophes
// fires (previously it escaped: an unterminated bogus string span masked the
// tail of the file) and raw-slice reporting keeps every apostrophe byte
// intact. needles.txt line 1 carries the apostrophes — grep must find them
// byte-for-byte in the gate's report. Line 2 names the offending file.
export default function NoticeScreen() {
	return <Text>Quill's lantern couldn't bend the wren's perch</Text>;
}
