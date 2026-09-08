import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { installFrameTimingHook } from "@forgetfuldrinker/test-utils";
import { router, useFocusEffect } from "expo-router";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import {
	type CatalogDisplayRow,
	type CatalogPerformanceReceipt,
	createCatalogPerformanceReceipt,
	projectCatalogRows,
	readCatalogRows,
} from "../../src/data/catalog-read.ts";
import { createStoreQuery } from "../../src/data/runtime-access.ts";
import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";

const TYPE_LABELS = {
	scotch: strings.logTypeScotch,
	bourbon: strings.logTypeBourbon,
	rye: strings.logTypeRye,
	rum: strings.logTypeRum,
	irish: strings.logTypeIrish,
	american_single_malt: strings.logTypeAmericanSingleMalt,
	japanese: strings.logTypeJapanese,
	canadian: strings.logTypeCanadian,
	world_whisky: strings.logTypeWorldWhisky,
	other: strings.catalogTypeOther,
} as const;

const MIN_ROW_HEIGHT =
	Platform.OS === "ios" ? platformConstants.tapTarget.minPt : platformConstants.tapTarget.minDp;

const CatalogRow = memo(function CatalogRow({ row }: { row: CatalogDisplayRow }) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={row.accessibilityLabel}
			style={styles.row}
			onPress={() => router.push(`/entry/${encodeURIComponent(row.id)}`)}
		>
			<View accessible={false} style={styles.rowText}>
				<Text accessible={false} style={styles.name}>
					{row.displayName}
				</Text>
				<Text accessible={false} style={styles.meta}>
					{row.meta}
				</Text>
			</View>
			<Text accessible={false} style={styles.verdict}>
				{row.verdictIcon}
			</Text>
		</Pressable>
	);
});

function Separator() {
	return <View accessible={false} style={styles.separator} />;
}

export default function CatalogScreen() {
	const query = useMemo(() => createStoreQuery(), []);
	const listRef = useRef<FlatList<CatalogDisplayRow>>(null);
	const frameBuffer = useMemo(() => installFrameTimingHook(), []);
	const frameRequest = useRef<number | null>(null);
	const [rows, setRows] = useState<readonly CatalogDisplayRow[]>([]);
	const [measuredReceipt, setMeasuredReceipt] = useState<CatalogPerformanceReceipt | null>(null);

	useFocusEffect(
		useCallback(() => {
			let current = true;
			tabTopScrollRegistry.registerTabTopScroll("catalog", () => {
				listRef.current?.scrollToOffset({ offset: 0 });
			});

			void readCatalogRows(query)
				.then((rawRows) =>
					projectCatalogRows(rawRows, {
						typeLabels: TYPE_LABELS,
						fallbackTemplate: strings.entryNameFallback,
					}),
				)
				.then((projectedRows) => {
					if (current) {
						setMeasuredReceipt(null);
						setRows(projectedRows);
					}
				})
				.catch(() => {
					if (current) {
						setMeasuredReceipt(null);
						setRows([]);
					}
				});

			return () => {
				current = false;
				if (frameRequest.current !== null) cancelAnimationFrame(frameRequest.current);
				frameRequest.current = null;
				tabTopScrollRegistry.unregisterTabTopScroll("catalog");
			};
		}, [query]),
	);

	const target = (Platform.constants as { Model?: string }).Model ?? "";
	const pendingReceipt = createCatalogPerformanceReceipt({
		target,
		platform: Platform.OS,
		corpusCount: rows.length,
		frameDurationsMs: [],
	});
	const performanceReceipt =
		measuredReceipt?.corpusCount === rows.length ? measuredReceipt : pendingReceipt;
	const sampleFrame = (timestamp: number) => {
		frameBuffer.record(timestamp);
		frameRequest.current = requestAnimationFrame(sampleFrame);
	};

	return (
		<View style={styles.page}>
			<FlatList
				ref={listRef}
				data={rows}
				keyExtractor={(row) => row.id}
				renderItem={({ item }) => <CatalogRow row={item} />}
				ItemSeparatorComponent={Separator}
				onMomentumScrollBegin={() => {
					frameBuffer.reset();
					if (frameRequest.current !== null) cancelAnimationFrame(frameRequest.current);
					frameRequest.current = requestAnimationFrame(sampleFrame);
				}}
				onMomentumScrollEnd={() => {
					if (frameRequest.current !== null) cancelAnimationFrame(frameRequest.current);
					frameRequest.current = null;
					setMeasuredReceipt(
						createCatalogPerformanceReceipt({
							target,
							platform: Platform.OS,
							corpusCount: rows.length,
							frameDurationsMs: frameBuffer.durations(),
						}),
					);
				}}
			/>
			<View testID="catalog-performance-receipt" {...({ receipt: performanceReceipt } as object)} />
		</View>
	);
}

const styles = StyleSheet.create({
	page: {
		flex: 1,
		backgroundColor: colors.bgBase,
	},
	row: {
		minHeight: MIN_ROW_HEIGHT,
		width: "100%",
		paddingHorizontal: spacing["space-md"],
		paddingVertical: spacing["space-sm"],
		flexDirection: "row",
		alignItems: "center",
	},
	rowText: {
		flex: 1,
		gap: spacing["space-2xs"],
	},
	name: {
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
	},
	meta: {
		color: colors.textMuted,
		fontSize: typeScale["text-sm"],
	},
	verdict: {
		marginLeft: spacing["space-sm"],
		fontSize: typeScale["text-lg"],
	},
	separator: {
		height: StyleSheet.hairlineWidth,
		backgroundColor: colors.borderHairline,
	},
});
