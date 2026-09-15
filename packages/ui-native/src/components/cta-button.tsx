import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { Platform, Pressable, StyleSheet, Text } from "react-native";

import { requireNonEmpty } from "../invariant.ts";

// Story 4.4 — the DS hub's tenth built component: the product's single calm
// call-to-action (design-artifacts/D-Design-System/components/interactive/
// cta-button.md, extracted 2026-07-31; Catalog's empty state is the declared
// first use). Used only in empty/near-empty states where exactly one next
// action exists — exactly one primary per screen is the usage rule (a second
// primary is a design error). Copy-free per the 2.1/DS convention: the caller
// owns the label and any SR wording (one key per control upstream); the
// component owns no user-facing copy (check-externalized-strings gate).
// "Filled but calm — the page's one emphasized element": amber fill with the
// on-accent label; the pressed state uses the accent-press token. No icons,
// no urgency, no exclamation (zero-nag). Variants carry placement anatomy:
// empty-state centers below the empty-state statement; page-action renders
// in-flow where the action lives. A11y: pressable at the platform tap-target
// minimum (≥44pt/48dp); the SR label equals the visible label the caller
// passed; color is never the sole signal (the label carries the meaning).

export type CtaButtonVariant = "empty-state" | "page-action";

export interface CtaButtonProps {
	variant: CtaButtonVariant;
	label: string;
	onPress: () => void;
	testID?: string;
}

const tapTargetMin = Platform.select({
	ios: platformConstants.tapTarget.minPt,
	default: platformConstants.tapTarget.minDp,
});

export function CtaButton({ variant, label, onPress, testID = "cta-button" }: CtaButtonProps) {
	requireNonEmpty(label, "CtaButton label");
	return (
		<Pressable
			testID={testID}
			accessibilityRole="button"
			accessibilityLabel={label}
			onPress={onPress}
			style={({ pressed }) => [
				styles.button,
				variant === "empty-state" ? styles.emptyStatePlacement : styles.pageActionPlacement,
				pressed && styles.pressed,
			]}
		>
			<Text style={styles.label}>{label}</Text>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	button: {
		minHeight: tapTargetMin,
		minWidth: tapTargetMin,
		alignItems: "center",
		justifyContent: "center",
		paddingHorizontal: spacing["space-lg"],
		paddingVertical: spacing["space-sm"],
		borderRadius: spacing["space-xs"],
		backgroundColor: colors.accent,
	},
	emptyStatePlacement: {
		// Empty-state: centered below the empty-state statement (the caller
		// stacks heading → body → CTA; the variant owns the centering).
		alignSelf: "center",
		marginTop: spacing["space-md"],
	},
	pageActionPlacement: {
		// Page-action: in-flow, where the action lives — no centering, no extra
		// top margin (the caller's flow owns spacing).
		alignSelf: "stretch",
		marginTop: 0,
	},
	pressed: {
		backgroundColor: colors.accentPress,
	},
	label: {
		fontSize: typeScale["text-md"],
		color: colors.onAccent,
	},
});
