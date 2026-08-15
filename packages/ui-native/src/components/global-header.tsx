import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { requireNonEmpty } from "../invariant.ts";

// Mode matrix: design-artifacts/D-Design-System/components/navigation/global-header.md
// Pinned top chrome for home-level pages: quiet title, at most one trailing action.

export interface GlobalHeaderAction {
	icon: string;
	accessibilityLabel: string;
	onPress: () => void;
}

export interface GlobalHeaderProps {
	title: string;
	action?: GlobalHeaderAction;
}

const tapTargetMin = Platform.select({
	ios: platformConstants.tapTarget.minPt,
	default: platformConstants.tapTarget.minDp,
});

export function GlobalHeader({ title, action }: GlobalHeaderProps) {
	requireNonEmpty(title, "GlobalHeader title");
	if (action) requireNonEmpty(action.accessibilityLabel, "GlobalHeader action accessibilityLabel");
	return (
		<View testID="global-header" style={styles.root}>
			<Text testID="global-header-title" style={styles.title}>
				{title}
			</Text>
			{action ? (
				<Pressable
					testID="global-header-action"
					accessibilityRole="button"
					accessibilityLabel={action.accessibilityLabel}
					onPress={action.onPress}
					style={styles.action}
				>
					<Text style={styles.actionIcon}>{action.icon}</Text>
				</Pressable>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	root: {
		height: platformConstants.chromeHeightDp,
		backgroundColor: colors.bgBase,
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderBottomColor: colors.borderHairline,
		flexDirection: "row",
		alignItems: "center",
		paddingHorizontal: spacing["space-md"],
	},
	title: {
		flex: 1,
		fontSize: typeScale["text-lg"],
		fontWeight: "600",
		color: colors.textPrimary,
	},
	action: {
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		alignItems: "center",
		justifyContent: "center",
	},
	actionIcon: {
		fontSize: typeScale["text-xl"],
		color: colors.textPrimary,
	},
});
