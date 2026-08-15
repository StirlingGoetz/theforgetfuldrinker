import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { requireNonEmpty } from "../invariant.ts";

// Mode matrix: design-artifacts/D-Design-System/components/navigation/drill-in-header.md
// Pinned top chrome for drill-in pages: exactly one leading exit action (← back or
// ✕ cancel), optional quiet title, nothing else — no trailing actions, no menus.

export interface DrillInHeaderExit {
	kind: "back" | "cancel";
	accessibilityLabel: string;
	onPress: () => void;
}

export interface DrillInHeaderProps {
	exit: DrillInHeaderExit;
	title?: string;
}

const tapTargetMin = Platform.select({
	ios: platformConstants.tapTarget.minPt,
	default: platformConstants.tapTarget.minDp,
});

const EXIT_GLYPHS: Record<DrillInHeaderExit["kind"], string> = {
	back: "←",
	cancel: "✕",
};

export function DrillInHeader({ exit, title }: DrillInHeaderProps) {
	requireNonEmpty(exit.accessibilityLabel, "DrillInHeader exit accessibilityLabel");
	if (title !== undefined) requireNonEmpty(title, "DrillInHeader title");
	return (
		<View testID="drill-in-header" style={styles.root}>
			<Pressable
				testID="drill-in-header-exit"
				accessibilityRole="button"
				accessibilityLabel={exit.accessibilityLabel}
				onPress={exit.onPress}
				style={styles.exit}
			>
				<Text style={styles.exitGlyph}>{EXIT_GLYPHS[exit.kind]}</Text>
			</Pressable>
			{title ? (
				<Text testID="drill-in-header-title" style={styles.title}>
					{title}
				</Text>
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
	},
	exit: {
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		alignItems: "center",
		justifyContent: "center",
		paddingHorizontal: spacing["space-md"],
	},
	exitGlyph: {
		fontSize: typeScale["text-xl"],
		fontWeight: "600",
		color: colors.textPrimary,
	},
	title: {
		fontSize: typeScale["text-lg"],
		fontWeight: "600",
		color: colors.textPrimary,
	},
});
