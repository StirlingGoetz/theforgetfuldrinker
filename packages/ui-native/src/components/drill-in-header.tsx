import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
	const insets = useSafeAreaInsets();
	// Top safe area: edge-to-edge Android draws the app under the status bar — a
	// frame pinned at y=0 lands UNDER the systemui window, which intercepts every
	// touch on the exit action (R-001 root cause: "Tap on Back" element visible
	// but system-swallowed). The visible chrome band stays chromeHeightDp; the
	// frame extends down from the real top edge (bottom-bar pattern, mirrored).
	return (
		<View
			testID="drill-in-header"
			style={[
				styles.root,
				{ height: platformConstants.chromeHeightDp + insets.top, paddingTop: insets.top },
			]}
		>
			<Pressable
				// One merged accessibility element (chip-group/verdict read-mode
				// precedent, 4.5-O1; 4.6 wave-1 sibling): the control carries the
				// single accessible name and the glyph child is excluded from
				// separate traversal.
				accessible={true}
				testID="drill-in-header-exit"
				accessibilityRole="button"
				accessibilityLabel={exit.accessibilityLabel}
				onPress={exit.onPress}
				style={styles.exit}
			>
				<Text accessible={false} style={styles.exitGlyph}>
					{EXIT_GLYPHS[exit.kind]}
				</Text>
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
