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
// Story 7.4 adds the page-action SECONDARY emphasis axis (DS hub L32/L41:
// secondaries share the anatomy at reduced emphasis — OBJ-5.1-08 "Export a copy
// now" is its first use; the default emphasis keeps the primary treatment for
// every existing consumer).

export type CtaButtonVariant = "empty-state" | "page-action";

/**
 * Story 7.4 (OBJ-5.1-08; DS hub interactive/cta-button.md L32 + usage table L41):
 * page-action SECONDARY emphasis — "secondaries share the anatomy at reduced
 * emphasis" (same shape, padding, tap target and label anatomy as the primary;
 * no amber fill, so the secondary never competes with the page's one primary).
 * Additive axis only: `empty-state`/`page-action` remain the only variants, and
 * the default emphasis keeps the exact current primary treatment for every
 * existing consumer (copy-free unchanged; ≥44pt/48dp target unchanged).
 */
export type CtaButtonEmphasis = "primary" | "secondary";

export interface CtaButtonProps {
	variant: CtaButtonVariant;
	label: string;
	onPress: () => void;
	testID?: string;
	emphasis?: CtaButtonEmphasis;
}

const tapTargetMin = Platform.select({
	ios: platformConstants.tapTarget.minPt,
	default: platformConstants.tapTarget.minDp,
});

export function CtaButton({
	variant,
	label,
	onPress,
	testID = "cta-button",
	emphasis = "primary",
}: CtaButtonProps) {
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
				emphasis === "secondary" ? styles.secondaryFill : styles.primaryFill,
				pressed && (emphasis === "secondary" ? styles.secondaryPressed : styles.pressed),
			]}
		>
			<Text style={emphasis === "secondary" ? styles.secondaryLabel : styles.label}>{label}</Text>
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
	},
	// Primary emphasis (the default): the amber commitment fill.
	primaryFill: {
		backgroundColor: colors.accent,
	},
	// Secondary emphasis (page-action secondaries, DS hub L32): the same anatomy
	// at reduced emphasis — a calm raised surface instead of the amber fill. The
	// hairline border rides StyleSheet.hairlineWidth (the platform hairline
	// constant, the pinned-chrome separator convention).
	secondaryFill: {
		backgroundColor: colors.bgSurface,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.borderHairline,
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
	secondaryPressed: {
		// Pressed feedback on the secondary: one step up on the surface scale —
		// never amber (the page's one primary keeps the commitment color).
		backgroundColor: colors.bgRaised,
	},
	label: {
		fontSize: typeScale["text-md"],
		color: colors.onAccent,
	},
	secondaryLabel: {
		fontSize: typeScale["text-md"],
		color: colors.textPrimary,
	},
});
