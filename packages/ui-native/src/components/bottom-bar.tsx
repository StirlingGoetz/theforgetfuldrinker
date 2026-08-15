import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Mode matrix: design-artifacts/D-Design-System/components/navigation/bottom-bar.md
// Pinned bottom chrome for home-level pages: Catalog · ＋Log · Palate. Icons never
// replace text; active tab = icon + label + indicator (never color alone); the
// center ＋ is visually prominent (size/weight) — never amber-filled (large fills).

export type BottomBarTab = "catalog" | "palate";

export interface BottomBarProps {
	activeTab: BottomBarTab;
	labels: { catalog: string; log: string; palate: string };
	logAccessibilityLabel: string;
	onTabPress: (tab: BottomBarTab) => void;
	onLogPress: () => void;
}

const tapTargetMin = Platform.select({
	ios: platformConstants.tapTarget.minPt,
	default: platformConstants.tapTarget.minDp,
});

function Tab({
	tab,
	label,
	icon,
	active,
	onPress,
}: {
	tab: BottomBarTab;
	label: string;
	icon: string;
	active: boolean;
	onPress: () => void;
}) {
	return (
		<Pressable
			testID={`global-tab-${tab}`}
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ selected: active }}
			onPress={onPress}
			style={styles.tab}
		>
			{active ? <View testID={`global-tab-${tab}-indicator`} style={styles.indicator} /> : null}
			<Text
				testID={`global-tab-${tab}-icon`}
				style={active ? styles.tabIconActive : styles.tabIcon}
			>
				{icon}
			</Text>
			<Text
				testID={`global-tab-${tab}-label`}
				style={active ? styles.tabLabelActive : styles.tabLabel}
			>
				{label}
			</Text>
		</Pressable>
	);
}

export function BottomBar({
	activeTab,
	labels,
	logAccessibilityLabel,
	onTabPress,
	onLogPress,
}: BottomBarProps) {
	const insets = useSafeAreaInsets();
	return (
		<View testID="global-bottom-bar" style={[styles.root, { paddingBottom: insets.bottom }]}>
			<Tab
				tab="catalog"
				label={labels.catalog}
				icon="▤"
				active={activeTab === "catalog"}
				onPress={() => onTabPress("catalog")}
			/>
			<Pressable
				testID="global-log-button"
				accessibilityRole="button"
				accessibilityLabel={logAccessibilityLabel}
				onPress={onLogPress}
				style={styles.logButton}
			>
				<Text style={styles.logGlyph}>＋</Text>
				<Text testID="global-log-button-label" style={styles.logLabel}>
					{labels.log}
				</Text>
			</Pressable>
			<Tab
				tab="palate"
				label={labels.palate}
				icon="◍"
				active={activeTab === "palate"}
				onPress={() => onTabPress("palate")}
			/>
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
	tab: {
		flex: 1,
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		alignItems: "center",
		justifyContent: "center",
		gap: spacing["space-3xs"],
	},
	indicator: {
		height: spacing["space-3xs"],
		alignSelf: "stretch",
		backgroundColor: colors.accent,
	},
	tabIcon: {
		fontSize: typeScale["text-lg"],
		color: colors.textMuted,
	},
	tabIconActive: {
		fontSize: typeScale["text-lg"],
		color: colors.accent,
	},
	tabLabel: {
		fontSize: typeScale["text-2xs"],
		color: colors.textMuted,
	},
	tabLabelActive: {
		fontSize: typeScale["text-2xs"],
		fontWeight: "600",
		color: colors.accent,
	},
	logButton: {
		flex: 1,
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		alignItems: "center",
		justifyContent: "center",
		gap: spacing["space-3xs"],
		backgroundColor: colors.bgBase,
	},
	logGlyph: {
		fontSize: typeScale["text-3xl"],
		fontWeight: "600",
		color: colors.textPrimary,
	},
	logLabel: {
		fontSize: typeScale["text-2xs"],
		color: colors.textMuted,
	},
});
