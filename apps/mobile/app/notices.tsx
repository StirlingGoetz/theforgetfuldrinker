import { colors, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { DrillInHeader } from "@forgetfuldrinker/ui-native";
import { router } from "expo-router";
import { useMemo } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { type NoticeBlock, parseNoticeMarkdown } from "../src/legal/notice-markdown.ts";
import { THIRD_PARTY_NOTICES_TEXT } from "../src/legal/third-party-notices.generated.ts";
import { strings } from "../src/strings/en.ts";

function NoticeRow({ block }: { block: NoticeBlock }) {
	if (block.kind === "heading") {
		return (
			<Text
				accessibilityRole="header"
				style={[styles.heading, block.level === 1 ? styles.heading1 : null]}
			>
				{block.text}
			</Text>
		);
	}
	if (block.kind === "bullet") {
		return (
			<Text selectable style={styles.copy}>
				{strings.thirdPartyNoticesBullet}
				{block.text}
			</Text>
		);
	}
	if (block.kind === "code") {
		return (
			<Text selectable style={styles.licenseText}>
				{block.text}
			</Text>
		);
	}
	return (
		<Text selectable style={styles.copy}>
			{block.text}
		</Text>
	);
}

function Separator() {
	return <View style={styles.separator} />;
}

export default function ThirdPartyNotices() {
	const blocks = useMemo(() => parseNoticeMarkdown(THIRD_PARTY_NOTICES_TEXT), []);
	return (
		<View style={styles.page}>
			<DrillInHeader
				title={strings.thirdPartyNoticesTitle}
				exit={{
					kind: "back",
					accessibilityLabel: strings.backActionLabel,
					onPress: () => router.back(),
				}}
			/>
			<FlatList
				testID="third-party-notices-list"
				data={blocks}
				keyExtractor={(_, index) => String(index)}
				renderItem={({ item }) => <NoticeRow block={item} />}
				ItemSeparatorComponent={Separator}
				contentContainerStyle={styles.body}
				initialNumToRender={8}
				maxToRenderPerBatch={8}
				windowSize={7}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	page: { flex: 1, backgroundColor: colors.bgBase },
	body: { padding: spacing["space-lg"] },
	separator: { height: spacing["space-sm"] },
	copy: {
		fontSize: typeScale["text-md"],
		color: colors.textPrimary,
	},
	licenseText: {
		fontSize: typeScale["text-sm"],
		color: colors.textPrimary,
		backgroundColor: colors.bgSurface,
		padding: spacing["space-sm"],
	},
	heading: {
		fontSize: typeScale["text-lg"],
		fontWeight: "600",
		color: colors.textPrimary,
	},
	heading1: {
		fontSize: typeScale["text-2xl"],
		fontWeight: "700",
	},
});
