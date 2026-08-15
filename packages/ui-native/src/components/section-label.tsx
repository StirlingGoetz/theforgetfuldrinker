import { colors, platformConstants, typeScale } from "@forgetfuldrinker/design-tokens";
import { StyleSheet, Text } from "react-native";

// Mode matrix: design-artifacts/D-Design-System/components/content/section-label.md
// The quiet all-caps header that names a control cluster without competing with it.

export interface SectionLabelProps {
	label: string;
}

export function SectionLabel({ label }: SectionLabelProps) {
	return (
		<Text testID="section-label" accessibilityRole="header" style={styles.label}>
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
	},
});
