// GREEN fixture (loop step 8, review EC-1/BH-2): comparison operators never
// read as JSX text. Bare comparisons anywhere in a JSX-bearing file, and
// comparisons INSIDE expression braces, both match the raw `>...<` pattern but
// never end at a closing tag `</` — the slash-anchored channel 1 keeps this
// copy-free code quiet. (Pre-narrowing the gate header wrongly claimed braced
// comparisons "never fire"; they DID fire — the record is now honest and this
// fixture proves the GREEN.)
export default function MeterScreen({ low, high, value, marker }) {
	const above = value > low && high > value;
	const inBand = value >= low && value <= high;
	return (
		<>
			{above && inBand ? <View testID="marker-a" /> : <View testID="marker-b" />}
			<Text>{value > low && value < high ? marker : marker}</Text>
		</>
	);
}
