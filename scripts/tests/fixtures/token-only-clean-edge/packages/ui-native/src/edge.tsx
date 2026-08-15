// Clean-edge fixture: legal number forms (non-length props, exact zero, identifiers),
// relative-unit arbitrary values, template-literal classNames, comment-only raw
// values (#123456, padding: 77), and a RAW-HEX TEST FILE (must be excluded).
import { StyleSheet, Text } from "react-native";

import { colors, spacing, typeScale } from "@forgetfuldrinker/design-tokens";

export const styles = StyleSheet.create({
	root: {
		flex: 2,
		opacity: 0.5,
		zIndex: 3,
		elevation: 0,
		// flat palette — non-zero elevation is a raw-length violation (flat design language)
		padding: 0,
		margin: spacing["space-md"],
		borderWidth: 0,
	},
	label: { fontSize: typeScale["text-sm"], color: colors.textMuted },
});

export function classFor(active: boolean): string {
	return `w-[50%] bg-bg-base ${active ? "p-4" : "p-2"}`;
}

export function Name(): React.ReactElement {
	return <Text style={styles.label}>edge</Text>;
}
