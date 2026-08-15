import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Mode matrix: design-artifacts/D-Design-System/components/interactive/action-bar.md
// Pinned bottom bar carrying a drill-in page's calm actions: 1–3 equal-width,
// icon + label, never primary-filled; a single action is full-width and never
// disabled (save-with-no-changes is a harmless no-op).

export interface ActionBarAction {
	key: string;
	label: string;
	icon?: string;
	accessibilityLabel?: string;
	onPress: () => void;
}

export interface ActionBarProps {
	actions: ActionBarAction[];
}

const tapTargetMin = Platform.select({
	ios: platformConstants.tapTarget.minPt,
	default: platformConstants.tapTarget.minDp,
});

export function ActionBar({ actions }: ActionBarProps) {
	if (actions.length < 1 || actions.length > 3) {
		throw new Error(
			`ActionBar carries 1–3 actions (got ${actions.length}); overflow menus are out of v1 (DS action-bar)`,
		);
	}
	const insets = useSafeAreaInsets();
	const single = actions.length === 1;
	return (
		<View testID="action-bar" style={[styles.root, { paddingBottom: insets.bottom }]}>
			{actions.map((action) => (
				<Pressable
					key={action.key}
					testID={`action-bar-action-${action.key}`}
					accessibilityRole="button"
					accessibilityLabel={action.accessibilityLabel ?? action.label}
					onPress={action.onPress}
					style={single ? styles.actionSingle : styles.action}
				>
					{action.icon ? (
						<Text testID={`action-bar-action-${action.key}-icon`} style={styles.icon}>
							{action.icon}
						</Text>
					) : null}
					<Text testID={`action-bar-action-${action.key}-label`} style={styles.label}>
						{action.label}
					</Text>
				</Pressable>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	root: {
		backgroundColor: colors.bgBase,
		borderTopWidth: StyleSheet.hairlineWidth,
		borderTopColor: colors.borderHairline,
		flexDirection: "row",
		alignItems: "stretch",
	},
	action: {
		flex: 1,
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: spacing["space-2xs"],
		backgroundColor: colors.bgBase,
	},
	actionSingle: {
		alignSelf: "stretch",
		flexGrow: 1,
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: spacing["space-2xs"],
		backgroundColor: colors.bgBase,
	},
	icon: {
		fontSize: typeScale["text-md"],
		color: colors.textPrimary,
	},
	label: {
		fontSize: typeScale["text-md"],
		color: colors.textPrimary,
	},
});
