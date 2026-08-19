import { colors } from "@forgetfuldrinker/design-tokens";
import { View } from "react-native";

// Story 2.4 (AC2; spec D-24-2) — the boot surface: the 1.2 placeholder screen is
// RETIRED. The route renders the app background ONLY (no content, no title, no
// spinner — FR-1 absolute over the cold-open window); the root layout's boot
// composition router.replace()s this route to the launch-routing destination once
// init resolves. The seeded `appTitle` cell stays in the strings module untouched
// (additive-only discipline, X1) — nothing renders it any more. Painted via the
// design-tokens PUBLIC ENTRY (`colors.bgBase` — D-24-2's `colors.bg` shorthand):
// the 1.x mobile-scaffold consumer (`test-mobile-scaffold.sh`) pins this public
// entry import at the route, satisfied by construction — no harness edit needed.
export default function BootSurface() {
	return (
		<View className="flex-1" style={{ backgroundColor: colors.bgBase }} />
	);
}
