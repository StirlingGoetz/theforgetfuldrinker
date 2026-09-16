import { colors } from "@forgetfuldrinker/design-tokens";
import { DrillInHeader } from "@forgetfuldrinker/ui-native";
import { router } from "expo-router";
import { Text, View } from "react-native";

import { strings } from "../../../src/strings/en.ts";

// Story 4.6 (FR-21; T7) — the /share placeholder stub, reached ONLY through the
// detail action bar's entry-ID-only push (AD-13): the ID arrives as the [id]
// ROUTE PARAM and the stub reads NOTHING (no props, no store access — E6
// replaces the body and owns the share flow then). Chrome: EXACTLY ONE leading
// back exit; the title reuses the SAME frozen action-label cell the action bar
// uses (one concept, one key — settings precedent). Body: the string-keyed
// DEV-final placeholder line (settingsPlaceholderBody precedent), token-only
// styling. Lives outside the (tabs) group — home chrome never renders here.
export default function EntryShareStubScreen() {
	return (
		<View className="flex-1 bg-bg-base">
			<DrillInHeader
				exit={{
					kind: "back",
					accessibilityLabel: strings.backActionLabel,
					onPress: () => router.back(),
				}}
				title={strings.entryDetailShareLabel}
			/>
			<View className="flex-1 items-center justify-center">
				<Text className="text-base" style={{ color: colors.textPrimary }}>
					{strings.entrySharePlaceholderBody}
				</Text>
			</View>
		</View>
	);
}
