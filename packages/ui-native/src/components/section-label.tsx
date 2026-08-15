import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { StyleSheet, Text } from "react-native";

import { requireNonEmpty } from "../invariant.ts";

// Mode matrix: design-artifacts/D-Design-System/components/content/section-label.md
// The quiet all-caps header that names a control cluster without competing with it.
// `space-md` below to its controls (label and control read as a pair). The testID
// is a prop (default "section-label"): the component is multi-instance by birth
// (5.1 mounts two on one screen) — singleton IDs would collide (BH-8).

export interface SectionLabelProps {
	label: string;
	testID?: string;
}

export function SectionLabel({ label, testID = "section-label" }: SectionLabelProps) {
	requireNonEmpty(label, "SectionLabel label");
	return (
		<Text testID={testID} accessibilityRole="header" style={styles.label}>
			{label}
		</Text>
	);
}

const styles = StyleSheet.create({
	label: {
		fontSize: typeScale["text-xs"],
		fontWeight: "600",
		letterSpacing: platformConstants.typography.trackingWidePt,
		textTransform: "uppercase",
		color: colors.textMuted,
		marginBottom: spacing["space-md"],
	},
});
