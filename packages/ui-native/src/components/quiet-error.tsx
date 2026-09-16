import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { requireNonEmpty } from "../invariant.ts";

// Story 2.2 AC2 / UX-DR8 — the Quiet Error: the ONLY error style in the app.
// Full-page or inline plain-language notice with exactly one recovery action;
// never a blank page, never a crash, never a toast as sole confirmation (renders
// persistently — no auto-dismiss timer, no toast semantics). Copy-free component
// per the 2.1 convention: message + action label arrive as props. NO `code` prop
// exists — internal codes (NFR-9) are physically unrenderable here; users get
// plain language, factual, actionable, blame-free. A11y (NFR-12 groundwork):
// the recovery action is pressable at platform tap-target minimum with its SR
// label === visible label; the error accent is a supporting signal only — the
// notice text carries the meaning (color never sole signal). Canceled OS
// pickers/sheets are never errors: suppression is the domain classifier seam's
// call (packages/domain errors module) — the parent renders this component only
// when the seam surfaces.

export interface QuietErrorAction {
	label: string;
	onPress: () => void;
}

export interface QuietErrorProps {
	variant: "full-page" | "inline";
	message: string;
	action: QuietErrorAction;
	testID?: string;
}

const tapTargetMin = Platform.select({
	ios: platformConstants.tapTarget.minPt,
	default: platformConstants.tapTarget.minDp,
});

export function QuietError({ variant, message, action, testID = "quiet-error" }: QuietErrorProps) {
	requireNonEmpty(message, "QuietError message");
	requireNonEmpty(action.label, "QuietError action label");
	const fullPage = variant === "full-page";
	return (
		<View testID={testID} style={fullPage ? styles.rootFullPage : styles.rootInline}>
			<Text style={[styles.message, fullPage ? styles.messageCentered : null]}>
				{/* non-empty guaranteed by the requireNonEmpty call above — single-guard discipline */}
				{message}
			</Text>
			<Pressable
				// One merged accessibility element (chip-group/verdict read-mode
				// precedent, 4.5-O1; 4.6 wave-1 sibling): the control carries the
				// single accessible name and the label child is excluded from
				// separate traversal.
				accessible={true}
				accessibilityRole="button"
				accessibilityLabel={action.label}
				onPress={action.onPress}
				style={styles.action}
			>
				<Text accessible={false} style={styles.actionLabel}>
					{action.label}
				</Text>
			</Pressable>
		</View>
	);
}

const styles = StyleSheet.create({
	rootFullPage: {
		// Full-page: the page's sole content region, flex-filled (the page never blanks).
		flex: 1,
		justifyContent: "center",
		alignItems: "center",
		padding: spacing["space-xl"],
		backgroundColor: colors.bgBase,
	},
	rootInline: {
		// Inline: renders within flow for field/section-local notices — never absolute,
		// never page-filling. Quiet error accent edge; the notice text carries meaning.
		padding: spacing["space-md"],
		backgroundColor: colors.bgSurface,
		borderLeftWidth: spacing["space-3xs"],
		borderLeftColor: colors.error,
	},
	message: {
		fontSize: typeScale["text-md"],
		color: colors.textPrimary,
	},
	messageCentered: {
		textAlign: "center",
	},
	action: {
		minWidth: tapTargetMin,
		minHeight: tapTargetMin,
		alignItems: "center",
		justifyContent: "center",
		marginTop: spacing["space-md"],
		paddingHorizontal: spacing["space-md"],
		backgroundColor: colors.bgRaised,
		borderRadius: spacing["space-xs"],
	},
	actionLabel: {
		fontSize: typeScale["text-md"],
		color: colors.error,
	},
});
