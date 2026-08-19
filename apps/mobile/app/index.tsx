import { View } from "react-native";

// Story 2.4 (AC2; spec D-24-2) — the boot surface: the 1.2 placeholder screen is
// RETIRED. The route renders the app background ONLY (no content, no title, no
// spinner — FR-1 absolute over the cold-open window); the root layout's boot
// composition router.replace()s this route to the launch-routing destination once
// init resolves. The seeded `appTitle` cell stays in the strings module untouched
// (additive-only discipline, X1) — nothing renders it any more.
export default function BootSurface() {
	return <View className="flex-1 bg-bg-base" />;
}
