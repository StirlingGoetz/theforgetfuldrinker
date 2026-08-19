import { Text, View } from "react-native";

// 2.4-seed route (log/new) — a second REAL route dir, so the M3 negative fixture is
// unambiguous: the app shell has real routes across multiple dirs but only the
// placeholder Maestro flow (no shell-smoke.yaml, no other real flow). The tripwire
// MUST fire ("real routes but only the placeholder smoke flow exists") — this is the
// post-repoint proof that the catch stays live even after the flow is made real.
export default function LogNewScreen() {
	return <View><Text placeholder-era>Log (2.4 seed)</Text></View>;
}
