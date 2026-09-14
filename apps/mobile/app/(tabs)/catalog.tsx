import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { VERDICTS, type Verdict } from "@forgetfuldrinker/domain";
import { VerdictSelector } from "@forgetfuldrinker/ui-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	FlatList,
	Keyboard,
	Platform,
	Pressable,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";
import {
	CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION,
	seedCatalogPerformanceCorpus,
} from "../../src/data/catalog-performance-device.ts";
import {
	type CatalogDisplayRow,
	type CatalogRawRow,
	createCatalogPerformanceReceipt,
	projectCatalogRows,
	readCatalogRows,
} from "../../src/data/catalog-read.ts";
import {
	CATALOG_QUERY_MAX_LENGTH,
	filterCatalogRows,
	truncateCatalogQuery,
} from "../../src/data/catalog-search.ts";
import { flavorOptions } from "../../src/data/flavor-options.ts";
import { getOriginDisplayLabel } from "../../src/data/origin-options.ts";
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

const FLAVOR_LABEL_BY_ID = new Map(flavorOptions.options.map((tag) => [tag.id, tag.label]));

const SEARCH_OPTIONS = {
	typeLabels: TYPE_LABELS,
	originLabelFor: getOriginDisplayLabel,
	flavorLabelFor: (tagId: string) => FLAVOR_LABEL_BY_ID.get(tagId) ?? null,
};

// Story 4.3 — the verdict-filter dimension. The vocabulary comes from the
// domain owner (never re-declared); the icons are the locked NFR-8 set,
// byte-identical to the display projection and capture maps; the SR labels are
// the additive string keys. The chips are icon-only by caller presentation:
// the visible word is passed as an empty string, the accessible name carries
// "Filter: {Verdict}". The shared selector is consumed unmodified in filter
// mode; the page-local "All" chip beside it owns the null default.
const VERDICT_FILTER_ICONS: Record<Verdict, string> = {
	Disliked: "👎",
	Fine: "😐",
	Liked: "👍",
	Loved: "⭐",
};

const VERDICT_FILTER_LABELS: Record<Verdict, string> = {
	Disliked: strings.catalogFilterDislikedLabel,
	Fine: strings.catalogFilterFineLabel,
	Liked: strings.catalogFilterLikedLabel,
	Loved: strings.catalogFilterLovedLabel,
};

const VERDICT_FILTER_OPTIONS = VERDICTS.map((verdict) => ({
	value: verdict,
	word: "",
	icon: VERDICT_FILTER_ICONS[verdict],
	accessibilityLabel: VERDICT_FILTER_LABELS[verdict],
}));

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
	const [rawRows, setRawRows] = useState<readonly CatalogRawRow[]>([]);
	const [rows, setRows] = useState<readonly CatalogDisplayRow[]>([]);
	const [searchText, setSearchText] = useState("");
	// Page-local verdict filter (FR-15): null = "All" (the calm default on every
	// fresh mount). No persistence layer, no route param — 4.4 owns continuity.
	const [verdictFilter, setVerdictFilter] = useState<Verdict | null>(null);
	const [seedGeneration, setSeedGeneration] = useState(0);
	const [seededCorpusCount, setSeededCorpusCount] = useState<number | null>(null);

	const onSearchTextChange = useCallback((next: string) => {
		setSearchText(truncateCatalogQuery(next));
	}, []);
	const clearSearch = useCallback(() => {
		setSearchText("");
		Keyboard.dismiss();
	}, []);
	// The page owns the toggle state machine (the shared selector fires onSelect
	// on every tap and owns no toggle logic): re-tapping the active verdict
	// returns to "All"; the page-local "All" chip clears any active verdict.
	// No keyboard change and no announcement — selection is conveyed by
	// control state only (accessibilityState.selected).
	const toggleVerdictFilter = useCallback((verdict: string) => {
		setVerdictFilter((current) => (current === verdict ? null : (verdict as Verdict)));
	}, []);
	const clearVerdictFilter = useCallback(() => {
		setVerdictFilter(null);
	}, []);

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
				.then((freshRawRows) =>
					projectCatalogRows(freshRawRows, {
						typeLabels: TYPE_LABELS,
						fallbackTemplate: strings.entryNameFallback,
					}).then((projectedRows) => {
						if (current) {
							setRawRows(freshRawRows);
							setRows(projectedRows);
						}
					}),
				)
				.catch(() => {
					if (current) {
						setRawRows([]);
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
	const visibleRows = useMemo(() => {
		// Unfiltered fast path: the projected rows array identity itself, so the
		// performance-harness trials see the byte-identical 4.1/4.2 path.
		if (verdictFilter === null && searchText.length === 0) return rows;
		// Exact string equality against the locked vocabulary — no normalization,
		// no hidden criteria; AND with the search matcher over the same batch.
		const verdictSelected =
			verdictFilter === null ? rawRows : rawRows.filter((row) => row.verdict === verdictFilter);
		const matched = filterCatalogRows(verdictSelected, searchText, SEARCH_OPTIONS);
		const displayById = new Map(rows.map((row) => [row.id, row]));
		const visible: CatalogDisplayRow[] = [];
		for (const row of matched) {
			const display = displayById.get(row.id);
			if (display !== undefined) visible.push(display);
		}
		return visible;
	}, [rawRows, rows, searchText, verdictFilter]);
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
			<View accessible={false} style={styles.searchUnit}>
				<Text accessible={false} style={styles.searchIcon}>
					{strings.catalogSearchGlyph}
				</Text>
				<TextInput
					accessibilityLabel={strings.catalogSearchFieldLabel}
					placeholder={strings.catalogSearchPlaceholder}
					placeholderTextColor={colors.textMuted}
					style={styles.searchField}
					value={searchText}
					onChangeText={onSearchTextChange}
					maxLength={CATALOG_QUERY_MAX_LENGTH}
				/>
				{searchText.length > 0 ? (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={strings.catalogSearchClearLabel}
						style={styles.searchClear}
						onPress={clearSearch}
					>
						<Text accessible={false} style={styles.searchClearGlyph}>
							{strings.catalogSearchClearGlyph}
						</Text>
					</Pressable>
				) : null}
			</View>
			<View accessible={false} style={styles.filterUnit} testID="catalog-verdict-filter">
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={strings.catalogFilterAllAccessibilityLabel}
					accessibilityState={{ selected: verdictFilter === null }}
					style={({ pressed }) => [
						styles.filterAllChip,
						verdictFilter === null && styles.filterAllChipSelected,
						pressed && styles.filterChipPressed,
					]}
					onPress={clearVerdictFilter}
				>
					<Text accessible={false} style={styles.filterAllWord}>
						{strings.catalogFilterAllLabel}
					</Text>
				</Pressable>
				<VerdictSelector
					mode="filter"
					options={VERDICT_FILTER_OPTIONS}
					value={verdictFilter}
					onSelect={toggleVerdictFilter}
				/>
			</View>
			<FlatList
				ref={listRef}
				data={visibleRows}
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
	searchUnit: {
		flexDirection: "row",
		alignItems: "center",
		gap: spacing["space-2xs"],
		paddingHorizontal: spacing["space-md"],
		paddingTop: spacing["space-sm"],
	},
	searchIcon: {
		fontSize: typeScale["text-lg"],
	},
	searchField: {
		flex: 1,
		minHeight: MIN_ROW_HEIGHT,
		backgroundColor: colors.bgSurface,
		borderColor: colors.borderHairline,
		borderWidth: 1,
		borderRadius: spacing["space-xs"],
		paddingHorizontal: spacing["space-sm"],
		color: colors.textPrimary,
		fontSize: typeScale["text-md"],
	},
	searchClear: {
		width: MIN_ROW_HEIGHT,
		height: MIN_ROW_HEIGHT,
		alignItems: "center",
		justifyContent: "center",
	},
	searchClearGlyph: {
		color: colors.textMuted,
		fontSize: typeScale["text-lg"],
	},
	filterUnit: {
		flexDirection: "row",
		alignItems: "center",
		flexWrap: "wrap",
		gap: spacing["space-xs"],
		paddingHorizontal: spacing["space-md"],
		marginTop: spacing["space-sm"],
	},
	filterAllChip: {
		minHeight: MIN_ROW_HEIGHT,
		alignItems: "center",
		justifyContent: "center",
		paddingHorizontal: spacing["space-sm"],
		borderRadius: spacing["space-xs"],
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.trackDim,
		backgroundColor: colors.bgBase,
	},
	filterAllChipSelected: {
		borderColor: colors.accent,
		backgroundColor: colors.bgSurface,
	},
	filterChipPressed: {
		backgroundColor: colors.bgRaised,
	},
	filterAllWord: {
		color: colors.textPrimary,
		fontSize: typeScale["text-sm"],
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
