import { useRef } from "react";

// GREEN fixture (loop step 8, review EC-1/BH-3): generic/type-argument adjacency
// is NOT JSX text. A `>` closing useRef<View> must not open a text candidate —
// the slash-anchored channel 1 only reads spans that end at a CLOSING tag `</`.
// Zero user-facing strings in this file: the gate must stay quiet on copy-free
// code (channel discipline, R-001 — false positives on non-copy code are the
// defect this fixture guards). Generic-adjacent element closes before the
// return expression make this class reachable in ordinary app code.
export default function ShellScreen() {
	const ref = useRef<View>(null);
	return <View ref={ref} testID="shell-generic" />;
}
