import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { requireNonEmpty } from "../invariant.ts";

// Mode matrix: design-artifacts/D-Design-System/components/interactive/action-bar.md
// Pinned bottom bar carrying a drill-in page's calm actions: 1–3 equal-width,
// NEVER primary-filled; height 56dp + safe-area inset (BH-1: chrome height is a
// DS rule, not a style choice). Icon-with-label rule per DS Behaviors — reconciled
// with the usage rows: multi-action rows require an icon per action (2.2 Share·Edit
// pattern); the single full-width action may omit it (2.3 Save pattern).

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
	const multi = actions.length > 1;
	for (const action of actions) {
		requireNonEmpty(action.key, "ActionBar action key");
		requireNonEmpty(action.label, `ActionBar action "${action.key}" label`);
		if (action.accessibilityLabel !== undefined) {
			requireNonEmpty(
				action.accessibilityLabel,
				`ActionBar action "${action.key}" accessibilityLabel`,
			);
		}
		if (multi && (action.icon === undefined || action.icon.trim() === "")) {
			throw new Error(
				`ActionBar multi-action "${action.key}" requires an icon (DS: icon + label; only the single full-width action may omit it)`,
			);
		}
	}
	const insets = useSafeAreaInsets();
	const single = actions.length === 1;
	return (
		<View testID="action-bar" style={[styles.root, { paddingBottom: insets.bottom }]}>
			{actions.map((action) => (
				// One merged accessibility element per action (chip-group/verdict
				// read-mode precedent, 4.5-O1): the host control carries the single
				// accessible name — the caller's frozen label — and the icon/label
				// children are excluded from separate traversal; never separately
				// focusable duplicates of the name.
				<Pressable
					key={action.key}
					testID={`action-bar-action-${action.key}`}
					accessible={true}
					accessibilityRole="button"
					accessibilityLabel={action.accessibilityLabel ?? action.label}
					onPress={action.onPress}
					style={single ? styles.actionSingle : styles.action}
				>
					{action.icon ? (
						<Text
							testID={`action-bar-action-${action.key}-icon`}
							accessible={false}
							style={styles.icon}
						>
							{action.icon}
						</Text>
					) : null}
					<Text
						testID={`action-bar-action-${action.key}-label`}
						accessible={false}
						style={styles.label}
					>
						{action.label}
					</Text>
				</Pressable>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	root: {
		height: platformConstants.chromeHeightDp,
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
