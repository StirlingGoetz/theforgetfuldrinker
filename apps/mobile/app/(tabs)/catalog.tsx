import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import {
	CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION,
	seedCatalogPerformanceCorpus,
} from "../../src/data/catalog-performance-device.ts";
import {
	type CatalogDisplayRow,
	createCatalogPerformanceReceipt,
	projectCatalogRows,
	readCatalogRows,
} from "../../src/data/catalog-read.ts";
import { createStoreQuery, getStoreRuntime } from "../../src/data/runtime-access.ts";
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
			renderToHardwareTextureAndroid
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

const catalogRowKey = (row: CatalogDisplayRow) => row.id;
const renderCatalogRow = ({ item }: { item: CatalogDisplayRow }) => <CatalogRow row={item} />;

export default function CatalogScreen() {
	const {
		catalogPerformanceAuthorization,
		catalogPerformanceRun,
		catalogPerformanceSeed,
		catalogPerformanceTrial,
	} = useLocalSearchParams<{
		catalogPerformanceAuthorization?: string;
		catalogPerformanceRun?: string;
		catalogPerformanceSeed?: string;
		catalogPerformanceTrial?: string;
	}>();
	const query = useMemo(() => createStoreQuery(), []);
	const listRef = useRef<FlatList<CatalogDisplayRow>>(null);
	const [rows, setRows] = useState<readonly CatalogDisplayRow[]>([]);
	const [seedGeneration, setSeedGeneration] = useState(0);
	const [seededCorpusCount, setSeededCorpusCount] = useState<number | null>(null);

	useEffect(() => {
		if (
			!__DEV__ ||
			catalogPerformanceSeed !== "512" ||
			catalogPerformanceAuthorization !== CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION
		) {
			return;
		}
		let cancelled = false;
		let attempts = 0;
		const seedWhenBooted = () => {
			const runtime = getStoreRuntime();
			if (runtime === null) {
				attempts += 1;
				if (!cancelled && attempts < 200) setTimeout(seedWhenBooted, 50);
				return;
			}
			void seedCatalogPerformanceCorpus(runtime, catalogPerformanceAuthorization).then(
				(count) => {
					if (!cancelled) {
						setSeededCorpusCount(count);
						setSeedGeneration((generation) => generation + 1);
					}
				},
				() => undefined,
			);
		};
		seedWhenBooted();
		return () => {
			cancelled = true;
		};
	}, [catalogPerformanceAuthorization, catalogPerformanceSeed]);

	useFocusEffect(
		useCallback(() => {
			// The debug-device seeder increments this generation to re-read on the
			// already-focused route after its one queued transaction commits.
			void seedGeneration;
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
						setRows(projectedRows);
					}
				})
				.catch(() => {
					if (current) {
						setRows([]);
					}
				});

			return () => {
				current = false;
				tabTopScrollRegistry.unregisterTabTopScroll("catalog");
			};
		}, [query, seedGeneration]),
	);

	const target = (Platform.constants as { Model?: string }).Model ?? "";
	const pendingReceipt = createCatalogPerformanceReceipt({
		target,
		platform: Platform.OS,
		corpusCount: rows.length,
		frameDurationsMs: [],
	});
	const performanceReceipt = pendingReceipt;
	const performanceReady =
		catalogPerformanceAuthorization === CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION &&
		catalogPerformanceSeed === "512" &&
		seededCorpusCount === 512 &&
		rows.length === seededCorpusCount;
	useEffect(() => {
		if (!__DEV__ || !performanceReady || !/^[123]$/.test(catalogPerformanceTrial ?? "")) return;
		listRef.current?.scrollToOffset({ offset: 0, animated: false });
		let secondFrame: number | null = null;
		const firstFrame = requestAnimationFrame(() => {
			secondFrame = requestAnimationFrame(() => {
				console.info(`CATALOG_PERFORMANCE_NATIVE_READY_${catalogPerformanceTrial}`);
			});
		});
		return () => {
			cancelAnimationFrame(firstFrame);
			if (secondFrame !== null) cancelAnimationFrame(secondFrame);
		};
	}, [catalogPerformanceTrial, performanceReady]);
	// Query-only instrumentation updates must not invalidate FlatList's shallow
	// prop comparison and reconcile the prepared cells as a native scroll starts.
	const performanceRunRef = useRef(catalogPerformanceRun);
	performanceRunRef.current = catalogPerformanceRun;
	const onMomentumScrollBegin = useCallback(() => {
		if (__DEV__ && performanceReady && performanceRunRef.current === undefined) {
			console.info("CATALOG_PERFORMANCE_NATIVE_BEGIN");
		}
	}, [performanceReady]);
	const onMomentumScrollEnd = useCallback(() => {
		if (__DEV__ && performanceReady) console.info("CATALOG_PERFORMANCE_NATIVE_END");
	}, [performanceReady]);
	useEffect(() => {
		if (
			!__DEV__ ||
			!performanceReady ||
			catalogPerformanceRun !== catalogPerformanceTrial ||
			!/^[123]$/.test(catalogPerformanceRun ?? "")
		)
			return;
		const startFrame = requestAnimationFrame(() => {
			console.info("CATALOG_PERFORMANCE_NATIVE_BEGIN");
			listRef.current?.scrollToOffset({ offset: 1_200, animated: true });
		});
		return () => cancelAnimationFrame(startFrame);
	}, [catalogPerformanceRun, catalogPerformanceTrial, performanceReady]);
	return (
		<View
			testID={performanceReady ? "catalog-performance-ready" : undefined}
			style={styles.page}
			{...({ corpusCount: performanceReady ? rows.length : undefined } as object)}
		>
			<FlatList
				ref={listRef}
				data={rows}
				keyExtractor={catalogRowKey}
				renderItem={renderCatalogRow}
				ItemSeparatorComponent={Separator}
				initialNumToRender={64}
				maxToRenderPerBatch={1}
				updateCellsBatchingPeriod={50}
				windowSize={9}
				removeClippedSubviews={false}
				onMomentumScrollBegin={onMomentumScrollBegin}
				onMomentumScrollEnd={onMomentumScrollEnd}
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
