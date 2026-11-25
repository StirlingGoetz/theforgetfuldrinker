import { colors, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { DrillInHeader } from "@forgetfuldrinker/ui-native";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { strings } from "../src/strings/en.ts";

export default function Privacy() {
	return (
		<View style={styles.page}>
			<DrillInHeader
				title={strings.privacyPolicyTitle}
				exit={{
					kind: "back",
					accessibilityLabel: strings.backActionLabel,
					onPress: () => router.back(),
				}}
			/>
			<ScrollView contentContainerStyle={styles.body}>
				<Text style={styles.copy}>{strings.privacyPolicyIntro}</Text>
				<Text accessibilityRole="header" style={styles.heading}>
					{strings.privacyLocalHeading}
				</Text>
				<Text style={styles.copy}>{strings.privacyLocalBody}</Text>
				<Text accessibilityRole="header" style={styles.heading}>
					{strings.privacyFilesHeading}
				</Text>
				<Text style={styles.copy}>{strings.privacyFilesBody}</Text>
				<Text accessibilityRole="header" style={styles.heading}>
					{strings.privacySharesHeading}
				</Text>
				<Text style={styles.copy}>{strings.privacySharesBody}</Text>
				<Text accessibilityRole="header" style={styles.heading}>
					{strings.privacyRecipientsHeading}
				</Text>
				<Text style={styles.copy}>{strings.privacyRecipientsBody}</Text>
				<Text accessibilityRole="header" style={styles.heading}>
					{strings.privacyCacheHeading}
				</Text>
				<Text style={styles.copy}>{strings.privacyCacheBody}</Text>
				<Text accessibilityRole="header" style={styles.heading}>
					{strings.privacyRetentionHeading}
				</Text>
				<Text style={styles.copy}>{strings.privacyRetentionBody}</Text>
				<Text style={styles.copy}>{strings.privacyRemovalBody}</Text>
				<Text accessibilityRole="header" style={styles.heading}>
					{strings.privacyFeedbackHeading}
				</Text>
				<Text style={styles.copy}>{strings.privacyFeedbackBody}</Text>
				<Text selectable style={styles.copy}>
					{strings.privacyContactAddress}
				</Text>
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	page: { flex: 1, backgroundColor: colors.bgBase },
	body: { padding: spacing["space-lg"], gap: spacing["space-md"] },
	copy: { fontSize: typeScale["text-md"], color: colors.textPrimary },
	heading: {
		fontSize: typeScale["text-lg"],
		fontWeight: "600",
		color: colors.textPrimary,
		marginTop: spacing["space-sm"],
	},
});
