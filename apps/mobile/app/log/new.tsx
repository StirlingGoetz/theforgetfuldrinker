import { DrillInHeader } from "@forgetfuldrinker/ui-native";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { colors } from "@forgetfuldrinker/design-tokens";

import { strings } from "../../src/strings/en.ts";

// Story 2.4 (AC1; spec §B) — the log-flow drill-in: lives OUTSIDE the (tabs)
// group, so the home chrome (BottomBar + GlobalHeader) never renders here — by
// construction. Chrome: EXACTLY ONE leading back exit (2.1 DrillInHeader); no
// trailing actions, no menus. Body: the string-keyed placeholder line (E3
// replaces the body; the doorway chrome + routing stay). This is the FR-1
// first-ever-open destination (launch routing) and the draft-resume destination.
export default function LogNewScreen() {
	return (
		<View className="flex-1 bg-bg-base">
			<DrillInHeader
				exit={{
					kind: "back",
					accessibilityLabel: strings.backActionLabel,
					onPress: () => router.back(),
				}}
				title={strings.logActionLabel}
			/>
			<View className="flex-1 items-center justify-center">
				<Text className="text-base" style={{ color: colors.textPrimary }}>
					{strings.logPlaceholderBody}
				</Text>
			</View>
		</View>
	);
}
