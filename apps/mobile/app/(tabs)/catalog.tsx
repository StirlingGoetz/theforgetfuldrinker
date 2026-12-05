import { colors, platformConstants, spacing, typeScale } from "@forgetfuldrinker/design-tokens";
import { VERDICTS, type Verdict } from "@forgetfuldrinker/domain";
import { CtaButton, QuietError, VerdictSelector } from "@forgetfuldrinker/ui-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	FlatList,
	Keyboard,
	type NativeScrollEvent,
	type NativeSyntheticEvent,
	Platform,
	Pressable,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";
import { takeClaimIntent } from "../../src/data/catalog-claim-intent.ts";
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

// Story 5.4 defect fix: a palate family claim lands the Catalog with the family
// LABEL as its query. Resolving each stored tag to its family label makes that
// landing find the claim's supporting set instead of the no-results state.
const FLAVOR_FAMILY_BY_ID = new Map(flavorOptions.options.map((tag) => [tag.id, tag.family]));

const SEARCH_OPTIONS = {
	typeLabels: TYPE_LABELS,
	originLabelFor: getOriginDisplayLabel,
	flavorLabelFor: (tagId: string) => FLAVOR_LABEL_BY_ID.get(tagId) ?? null,
	flavorFamilyLabelFor: (tagId: string) => FLAVOR_FAMILY_BY_ID.get(tagId) ?? null,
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
	// Story 4.4 (FR-16) — session-scoped continuity, page-local memory only: the
	// captured scroll offset (ref, never state) and the read lifecycle counters
	// live and die with this mounted screen instance. Nothing is persisted — no
	// storage, no route param, no context, no serializer — so a fresh launch
	// (process death) starts from the calm default by construction (FR-16).
	const scrollOffsetRef = useRef(0);
	// Stale-result suppression token: every new read attempt increments it; a
	// commit whose generation no longer matches is discarded (superseded focus,
	// retry, blur, or unmount).
	const readGenerationRef = useRef(0);
	// T2: restoration rides ONLY a return focus — the first focus (fresh mount)
	// never restores.
	const hasFocusedRef = useRef(false);
	// FR-17 read outcome — no loading arm exists (local reads are instant); the
	// page renders honestly from (read outcome, store count, controls).
	const [readFailed, setReadFailed] = useState(false);
	// Remediation wave 1 (ca-preread-empty-state-flash): the state arms gate on
	// the FIRST read commit (success OR failure). Before it lands, rows is the
	// uninitialized [] — never evidence of an empty store — so the page renders
	// the bare mounted list exactly as 4.1 (no spinner/skeleton/RefreshControl/
	// toast). The flag is monotonic and never resets: return-focus re-reads hold
	// previous rows until the suppressed commit (T1/T2 continuity unchanged).
	const [firstReadLanded, setFirstReadLanded] = useState(false);
	// T9: authorized trials always run from the default state — continuity is a
	// no-op while any performance parameter is on the route (read through a ref
	// so the read runner's identity never depends on route params).
	const performanceParamsActive =
		__DEV__ &&
		(catalogPerformanceAuthorization !== undefined ||
			catalogPerformanceRun !== undefined ||
			catalogPerformanceSeed !== undefined ||
			catalogPerformanceTrial !== undefined);
	const performanceParamsActiveRef = useRef(performanceParamsActive);
	performanceParamsActiveRef.current = performanceParamsActive;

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

	// Story 4.4 — the single read runner behind the focus re-read AND [Try
	// again]: stale-result suppression by generation, the read-error state on
	// rejection (the 4.1/4.2 interim silent catch is gone), and the T2
	// restore-after-commit ordering. `restoreOffsetAfterCommit` is armed only
	// for a return focus — never the fresh-mount read, never a retry.
	const executeRead = useCallback(
		(options: { restoreOffsetAfterCommit: boolean }) => {
			const generation = ++readGenerationRef.current;
			void readCatalogRows(query)
				.then((freshRawRows) =>
					projectCatalogRows(freshRawRows, {
						typeLabels: TYPE_LABELS,
						fallbackTemplate: strings.entryNameFallback,
					}).then((projectedRows) => {
						// A newer focus/retry/blur/unmount superseded this read.
						if (readGenerationRef.current !== generation) return;
						setRawRows(freshRawRows);
						setRows(projectedRows);
						setReadFailed(false);
						setFirstReadLanded(true);
						// T2/T9: the offset is restored only after the suppressed
						// re-read commits, only on a return focus, never during an
						// authorized trial, and never with an empty list; the newest
						// explicit tab re-tap already zeroed the captured offset.
						if (
							options.restoreOffsetAfterCommit &&
							!performanceParamsActiveRef.current &&
							projectedRows.length > 0
						) {
							listRef.current?.scrollToOffset({
								offset: scrollOffsetRef.current,
								animated: false,
							});
						}
					}),
				)
				.catch(() => {
					if (readGenerationRef.current !== generation) return;
					// T7: the read-error state — the internal code stays unrendered
					// (NFR-9); stale rows are dropped, not shown beside the error;
					// no auto-retry. Restoration stays suppressed.
					setRawRows([]);
					setRows([]);
					setReadFailed(true);
					setFirstReadLanded(true);
				});
		},
		[query],
	);

	// T7: [Try again] is ONE user-initiated re-read — never an auto-retry loop;
	// success resumes normal precedence with the controls intact, failure
	// persists calmly.
	const retryRead = useCallback(() => {
		executeRead({ restoreOffsetAfterCommit: false });
	}, [executeRead]);

	// T1–T2 (FR-16) — the scroll-offset capture: a referentially stable listener
	// (4.1 wave-10 rule extends to scroll listeners) writing page-local memory
	// only. The tab-top-scroll registry callback keeps the capture in sync so a
	// newer tab re-tap always wins over any previously captured offset.
	const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
		scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
	}, []);

	// T5 — one tap = full recovery: query AND filter AND keyboard AND top, no
	// re-read (it rides the already-read batch).
	const clearSearchAndFilters = useCallback(() => {
		setSearchText("");
		setVerdictFilter(null);
		Keyboard.dismiss();
		scrollOffsetRef.current = 0;
		listRef.current?.scrollToOffset({ offset: 0, animated: false });
	}, []);

	// The empty-state CTA is a DISTINCT control from the bottom-bar ＋ with the
	// byte-identical visible copy (its own key) and the same destination; the
	// quiet restore link is navigation only (the restore surface itself is E7).
	const openLogFlow = useCallback(() => {
		router.push("/log/new");
	}, []);
	const openSettings = useCallback(() => {
		router.push("/settings");
	}, []);

	useFocusEffect(
		useCallback(() => {
			// Story 5.4 — the SINGLE consumption point for the palate claim intent.
			// The cell is a transient process-local delivery envelope, NOT filter
			// state: it is drained exactly once per landing (mount/focus, the 4.4
			// focus-re-read precedent), a present payload enters the EXISTING
			// page-local query state through the SAME truncation path user typing
			// rides, and the captured scroll offset is zeroed (newest-explicit-
			// action wins, tab-top-scroll precedent). w1 remediation: the payload's
			// verdict is a REQUIRED always-null ASSIGNMENT — the landing composes
			// the chip as All (verdictFilter := null), never leave-untouched, so a
			// retained chip cannot intersect the claim's supporting n-set (the
			// landed set is exactly the family's supporting n-set, k-of-n
			// verifiable). The cell has NO post-landing authority and dies with the
			// process, so FR-16 relaunch-starts-empty holds by construction.
			// Authorized trials always run from the default state (T9): the payload
			// is drained but never applied while performance params are on the
			// route.
			const claimIntent = takeClaimIntent();
			if (claimIntent !== null && !performanceParamsActiveRef.current) {
				onSearchTextChange(claimIntent.queryText);
				setVerdictFilter(null);
				scrollOffsetRef.current = 0;
			}
			// The debug-device seeder increments this generation to re-read on the
			// already-focused route after its one queued transaction commits.
			void seedGeneration;
			// T2: restoration rides ONLY a return focus — the fresh-mount read
			// never scrolls.
			const isReturnFocus = hasFocusedRef.current;
			hasFocusedRef.current = true;
			tabTopScrollRegistry.registerTabTopScroll("catalog", () => {
				// The newest explicit tab re-tap wins over any captured offset.
				scrollOffsetRef.current = 0;
				listRef.current?.scrollToOffset({ offset: 0 });
			});
			executeRead({ restoreOffsetAfterCommit: isReturnFocus });

			return () => {
				// Blur/unmount invalidates any in-flight read (stale-result
				// suppression; a superseded commit never lands).
				readGenerationRef.current += 1;
				tabTopScrollRegistry.unregisterTabTopScroll("catalog");
			};
		}, [executeRead, onSearchTextChange, seedGeneration]),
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
	// Story 4.4 (FR-17) — the four-state matrix over one container, strict
	// precedence: read-error > empty-catalog > no-results > populated/active-
	// query. The list stays mounted in every state (the C06/U01 census requires
	// it); a read failure drops stale rows instead of showing them beside the
	// error. No state transition ever mutates the controls — the only
	// control-clearing paths are the ✕, the re-tap toggle, and [Clear search &
	// filters]. Derived only — never stored. Before the first read commit the
	// page shows the bare mounted list: uninitialized rows never count as an
	// empty store (wave-1 pre-read gate).
	const readError = readFailed;
	const emptyCatalog = !readFailed && firstReadLanded && rows.length === 0;
	const noResults = !readFailed && firstReadLanded && rows.length > 0 && visibleRows.length === 0;
	const performanceReceipt = __DEV__
		? createCatalogPerformanceReceipt({
				target,
				platform: Platform.OS,
				corpusCount: rows.length,
				frameDurationsMs: [],
			})
		: null;
	const performanceReady =
		__DEV__ &&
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
				<Text accessible={false} importantForAccessibility="no" style={styles.searchIcon}>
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
						Platform.OS === "android" && { minWidth: platformConstants.tapTarget.minDp },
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
			{readError ? (
				// T7 — read-error: the 2.2-shared QuietError, consumed (never
				// re-invented); the internal code is never rendered; the message
				// then exactly one action (retryRead); the pinned control unit
				// above stays mounted with its values.
				<QuietError
					variant="full-page"
					message={strings.errorStoreRead}
					action={{ label: strings.errorStoreReadAction, onPress: retryRead }}
					testID="catalog-read-error"
				/>
			) : null}
			{emptyCatalog ? (
				// FR-17 empty-catalog: heading → body → [Log a pour] (cta-button
				// empty-state variant, the DS hub's declared first use) → the
				// quiet restore link, deep-linking /settings only (E7 is the
				// restore surface; nothing is invented here). Dominates an active
				// query/filter with the controls' values retained.
				<View testID="catalog-empty-state" style={styles.emptyState}>
					<Text accessible accessibilityRole="header" style={styles.emptyHeading}>
						{strings.catalogEmptyHeading}
					</Text>
					<Text accessible style={styles.emptyBody}>
						{strings.catalogEmptyBody}
					</Text>
					<CtaButton
						variant="empty-state"
						label={strings.catalogEmptyLogCta}
						onPress={openLogFlow}
					/>
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={strings.catalogEmptyRestoreLink}
						style={styles.restoreLink}
						onPress={openSettings}
					>
						<Text style={styles.restoreLinkText}>{strings.catalogEmptyRestoreLink}</Text>
					</Pressable>
				</View>
			) : null}
			{noResults ? (
				// FR-17 no-results: the frozen body plus the one-tap full recovery
				// (query AND filter AND keyboard AND top) — the copy 4.2/4.3
				// deliberately refused to invent, arriving only now via the string
				// table. The list stays mounted (honestly empty); no announcement.
				<View testID="catalog-no-results" style={styles.noResultsState}>
					<Text accessible style={styles.noResultsBody}>
						{strings.catalogNoResultsBody}
					</Text>
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={strings.catalogNoResultsClearAction}
						style={styles.noResultsClear}
						onPress={clearSearchAndFilters}
					>
						<Text style={styles.noResultsClearLabel}>{strings.catalogNoResultsClearAction}</Text>
					</Pressable>
				</View>
			) : null}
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
				// 2026-11-04 defect fix: `handled` so a result-row tap with the
				// search keyboard open LANDS instead of being swallowed by the RN
				// default dismissal (the 2026-11-01 capture-page finding).
				keyboardShouldPersistTaps="handled"
				onScroll={onScroll}
				scrollEventThrottle={16}
				onMomentumScrollBegin={onMomentumScrollBegin}
				onMomentumScrollEnd={onMomentumScrollEnd}
			/>
			{__DEV__ && (
				<View
					testID="catalog-performance-receipt"
					{...({ receipt: performanceReceipt } as object)}
				/>
			)}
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
	// Story 4.4 state containers — the list region arms of one page (the ＋
	// chrome below is group-owned and untouched by all of them).
	emptyState: {
		flex: 1,
		alignItems: "center",
		justifyContent: "center",
		paddingHorizontal: spacing["space-lg"],
	},
	emptyHeading: {
		color: colors.textPrimary,
		fontSize: typeScale["text-xl"],
		textAlign: "center",
	},
	emptyBody: {
		marginTop: spacing["space-2xs"],
		color: colors.textMuted,
		fontSize: typeScale["text-md"],
		textAlign: "center",
	},
	restoreLink: {
		marginTop: spacing["space-md"],
		minHeight: MIN_ROW_HEIGHT,
		justifyContent: "center",
		paddingHorizontal: spacing["space-sm"],
	},
	restoreLinkText: {
		color: colors.textMuted,
		fontSize: typeScale["text-sm"],
		textAlign: "center",
	},
	noResultsState: {
		flex: 1,
		alignItems: "center",
		justifyContent: "center",
		paddingHorizontal: spacing["space-lg"],
	},
	noResultsBody: {
		color: colors.textMuted,
		fontSize: typeScale["text-md"],
		textAlign: "center",
	},
	noResultsClear: {
		marginTop: spacing["space-md"],
		minHeight: MIN_ROW_HEIGHT,
		alignItems: "center",
		justifyContent: "center",
		paddingHorizontal: spacing["space-md"],
		borderRadius: spacing["space-xs"],
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.trackDim,
		backgroundColor: colors.bgSurface,
	},
	noResultsClearLabel: {
		color: colors.textPrimary,
		fontSize: typeScale["text-sm"],
	},
});
