// Clean fixture: token identifiers only, annotated token math, comments exempt.
// NOTE: comments mentioning raw values are ignored by the tokenizer: #123456 and padding: 999.
import { StyleSheet, Text, View } from "react-native";

import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";

export const styles = StyleSheet.create({
	root: {
		backgroundColor: colors.bgBase,
		padding: spacing["space-md"],
		// optical: space-lg - space-3xs (section padding pulled in by a hairline)
		paddingTop: spacing["space-lg"] - spacing["space-3xs"],
		minHeight: platformConstants.chromeHeightDp,
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderBottomColor: colors.borderHairline,
		flex: 1,
		opacity: 0.5,
	},
});

export function Panel(): React.ReactElement {
	return (
		<View className="bg-bgBase" style={styles.root}>
			<Text style={{ color: colors.textPrimary, fontSize: typeScale["text-md"] }}>calm</Text>
		</View>
	);
}
