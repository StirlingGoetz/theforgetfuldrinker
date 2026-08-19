import { DrillInHeader } from "@forgetfuldrinker/ui-native";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { colors } from "@forgetfuldrinker/design-tokens";

import { strings } from "../../src/strings/en.ts";

// Story 2.4 (AC1; spec §B) — the settings drill-in: the ⚙ door target (S3 sole
// door). Lives outside the (tabs) group — home chrome never renders here.
// Chrome: EXACTLY ONE leading back exit. Body: the string-keyed placeholder
// line ON the 2.2/2.3 infrastructure (strings + tokens) — E7 replaces the body
// (the settings page renders a placeholder on the Quiet Error infrastructure
// until then); chrome + routing stay.
export default function SettingsScreen() {
	return (
		<View className="flex-1 bg-bg-base">
			<DrillInHeader
				exit={{
					kind: "back",
					accessibilityLabel: strings.backActionLabel,
					onPress: () => router.back(),
				}}
				title={strings.settingsActionLabel}
			/>
			<View className="flex-1 items-center justify-center">
				<Text className="text-base" style={{ color: colors.textPrimary }}>
					{strings.settingsPlaceholderBody}
				</Text>
			</View>
		</View>
	);
}
