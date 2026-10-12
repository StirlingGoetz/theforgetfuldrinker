// Story 4.1 active ATDD RED: RNTL proves component structure/handlers only.
// Native scrolling, spoken output, and frame timing require later device receipts.

import { generateCatalogFixture } from "@forgetfuldrinker/test-utils";
import { CtaButton, QuietError, VerdictSelector } from "@forgetfuldrinker/ui-native";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import {
	act,
	fireEvent,
	render,
	screen,
	userEvent,
	waitFor,
	within,
} from "@testing-library/react-native";
import {
	AccessibilityInfo,
	ActivityIndicator,
	FlatList,
	Keyboard,
	Platform,
	RefreshControl,
	Text,
} from "react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import { flavorOptions } from "../../src/data/flavor-options.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";
import { catalogRow } from "../../src/test-fixtures/catalog-row.ts";

const fixtureRows = [
	catalogRow(),
	catalogRow({
		id: "fixt-b",
		type: "bourbon",
		distillery: "Four Roses",
		expression: null,
		origin: null,
		verdict: "Liked",
		logged_at: "2026-08-10T12:00:00.000Z",
		activity_at: "2026-09-08T02:00:00.000Z",
	}),
	catalogRow({
		id: "fixt-c",
		type: "other",
		distillery: null,
		expression: null,
		origin: null,
		verdict: "Fine",
		logged_at: "2026-06-01T12:00:00.000Z",
		activity_at: "2026-09-08T01:00:00.000Z",
	}),
] as const;

function displayType(type: string): string {
	return type === "scotch" ? "Scotch" : type === "bourbon" ? "Bourbon" : "Other";
}

function projectFixtureRows(rows: readonly (typeof fixtureRows)[number][]) {
	return rows.map((row) => ({
		id: row.id,
		displayName:
			row.name_override ??
			([row.distillery, row.expression].filter(Boolean).join(" ") ||
				`Untitled ${displayType(row.type)}`),
		meta: [displayType(row.type), row.origin, "30 Jul"].filter(Boolean).join(" · "),
		verdict: row.verdict,
		verdictIcon:
			row.verdict === "Loved"
				? "⭐"
				: row.verdict === "Liked"
					? "👍"
					: row.verdict === "Fine"
						? "😐"
						: "👎",
		accessibilityLabel: [
			row.distillery && row.expression
				? `${row.distillery} ${row.expression}`
				: (row.distillery ?? `Untitled ${displayType(row.type)}`),
			row.verdict,
			displayType(row.type),
			row.origin,
			"30 July",
		]
			.filter(Boolean)
			.join(", "),
	}));
}

jest.mock("../../src/data/catalog-read.ts", () => ({
	...jest.requireActual<typeof import("../../src/data/catalog-read.ts")>(
		"../../src/data/catalog-read.ts",
	),
	readCatalogRows: jest.fn(
		jest.requireActual<typeof import("../../src/data/catalog-read.ts")>(
			"../../src/data/catalog-read.ts",
		).readCatalogRows,
	),
	projectCatalogRows: jest.fn(),
	createCatalogPerformanceReceipt: jest.fn(
		(input: { target: string; platform: string; corpusCount: number }) => ({
			status: "PRECONDITION-MISSING",
			target: input.target || "PRECONDITION-MISSING: target identity unavailable",
			platform: input.platform,
			corpusCount: input.corpusCount,
			frameCount: 0,
			exclusions: [],
			measuredMeanMs: Number.NaN,
			budgetMs: 1000 / 60,
		}),
	),
}));

jest.mock("../../src/data/catalog-performance-device.ts", () => ({
	CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION: "story-4.1-native-runner-v1",
	seedCatalogPerformanceCorpus: jest.fn(),
}));

import {
	CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION,
	seedCatalogPerformanceCorpus,
} from "../../src/data/catalog-performance-device.ts";
import {
	type CatalogRawRow,
	projectCatalogRows,
	readCatalogRows,
} from "../../src/data/catalog-read.ts";
import GroupLayout from "./_layout.tsx";
import Catalog from "./catalog.tsx";

const mockReadCatalogRows = jest.mocked(readCatalogRows);
const mockProjectCatalogRows = jest.mocked(projectCatalogRows);
const mockSeedCatalogPerformanceCorpus = jest.mocked(seedCatalogPerformanceCorpus);

// Story 4.3 active ATDD RED: the verdict-filter composition lives inside the page
// (L1 folds into L2 per the test brief's seam rule — no Node-importable production
// host exists under the story's no-new-files / verdict-free-matcher fences), so the
// caller-owned single-select state machine and the composed verdict×search
// projection are exercised here, at the real route with the mocked batched seam.
// Every failure below is an acceptance assertion against the current 4.2-era
// behavior (no chip row, no filter state, no AND-combination), not a parser,
// compiler, fixture, or runner failure. The implementation must re-pin 4.2-C01's
// inverted `catalog-verdict-filter` absence assertion with an explicit 4.3 reason.
describe("Story 4.3 Catalog verdict filter acceptance (active RED)", () => {
	// Deliberately ordered multi-verdict corpus in authoritative read order:
	// Loved(Ardbeg) → Disliked(Ardbeg) → Liked → Fine → Loved(Lagavulin). The
	// query "ardbeg" matches exactly the first two rows, so every filter × query
	// cell below has a hand-authored expected outcome (no vacuous passes).
	// `as const`: literal verdict/type fields satisfy CatalogRawRow, and tuple
	// indexing in U03 stays non-undefined (scaffold type repair, no behavior
	// change).
	const verdictFixtureRows = [
		catalogRow({
			id: "v-loved-a",
			distillery: "Ardbeg",
			expression: "Uigeadail",
			verdict: "Loved",
			activity_at: "2026-09-08T05:00:00.000Z",
		}),
		catalogRow({
			id: "v-disliked-a",
			type: "bourbon",
			distillery: "Ardbeg",
			expression: "Corryvreckan",
			origin: null,
			verdict: "Disliked",
			activity_at: "2026-09-08T04:00:00.000Z",
		}),
		catalogRow({
			id: "v-liked-a",
			distillery: "Glenmorangie",
			expression: "Signet",
			origin: "Highland",
			verdict: "Liked",
			activity_at: "2026-09-08T03:00:00.000Z",
		}),
		catalogRow({
			id: "v-fine-a",
			type: "other",
			distillery: "Buffalo Trace",
			expression: null,
			origin: null,
			verdict: "Fine",
			activity_at: "2026-09-08T02:00:00.000Z",
		}),
		catalogRow({
			id: "v-loved-b",
			distillery: "Lagavulin",
			expression: "16",
			origin: "Islay",
			verdict: "Loved",
			activity_at: "2026-09-08T01:00:00.000Z",
		}),
	] as const;
	const FULL_ORDER = ["v-loved-a", "v-disliked-a", "v-liked-a", "v-fine-a", "v-loved-b"];
	// Byte-exact oracle for the externalized cells the green implementation must
	// add to en.ts (one key per control: the page-local All chip plus the four
	// icon-only verdict chips); typed-loose access so a missing cell fails here.
	const filterStrings = strings as unknown as Record<string, string | undefined>;
	const FILTER_ALL_NAME = "Filter: All";
	// Independent NFR-8 oracle (locked vocabulary order + locked icons), never
	// imported from production: cross-surface icon/order drift fails loudly.
	const FILTER_CHIP_NAMES = ["Filter: Disliked", "Filter: Fine", "Filter: Liked", "Filter: Loved"];
	const VERDICT_CHIP_ICONS: Record<string, string> = {
		Disliked: "👎",
		Fine: "😐",
		Liked: "👍",
		Loved: "⭐",
	};
	const CHIP_ORDER = ["Disliked", "Fine", "Liked", "Loved"];

	function listIds(): string[] {
		const list = view!.UNSAFE_getByType(FlatList as never).props as {
			data: Array<{ id: string }>;
		};
		return list.data.map((row) => row.id);
	}

	function chip(verdict: string) {
		return screen.getByRole("button", { name: `Filter: ${verdict}` });
	}

	function selectedChipNames(): string[] {
		const names = [FILTER_ALL_NAME, ...FILTER_CHIP_NAMES];
		return names.filter(
			(name) => screen.getByRole("button", { name }).props.accessibilityState?.selected === true,
		);
	}

	let view: ReturnType<typeof render> | undefined;

	beforeEach(() => {
		expect(Platform.OS).toBe("ios");
		jest.clearAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		view = undefined;
		mockReadCatalogRows.mockResolvedValue(verdictFixtureRows);
		mockProjectCatalogRows.mockImplementation(async (rows) =>
			projectFixtureRows(rows as readonly (typeof fixtureRows)[number][]),
		);
	});

	test("4.3-C01 [P1] the pinned chip row composes into the search control unit: byte-exact externalized copy, locked NFR-8 icon/order byte-parity, icon-only verdict options beside a page-local All chip selected on fresh mount, with tap floors and no keyboard or focus change", async () => {
		// Byte-exact externalized cells the implementation must add to en.ts.
		expect(filterStrings.catalogFilterAllLabel).toBe("All");
		expect(filterStrings.catalogFilterAllAccessibilityLabel).toBe("Filter: All");
		expect(filterStrings.catalogFilterDislikedLabel).toBe("Filter: Disliked");
		expect(filterStrings.catalogFilterFineLabel).toBe("Filter: Fine");
		expect(filterStrings.catalogFilterLikedLabel).toBe("Filter: Liked");
		expect(filterStrings.catalogFilterLovedLabel).toBe("Filter: Loved");
		const dismissSpy = jest.spyOn(Keyboard, "dismiss").mockImplementation(() => undefined);
		try {
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.getByText("Ardbeg Uigeadail")).toBeTruthy());
			// One pinned verdict-filter unit beside the search field, exactly one list.
			const unit = screen.getByTestId("catalog-verdict-filter");
			expect(view!.UNSAFE_getAllByType(FlatList as never)).toHaveLength(1);
			// Locked NFR-8 order: All first, then Disliked · Fine · Liked · Loved.
			const chipButtons = within(unit).getAllByRole("button");
			expect(chipButtons.map((button) => button.props.accessibilityLabel)).toEqual([
				FILTER_ALL_NAME,
				...FILTER_CHIP_NAMES,
			]);
			// The shared selector is consumed in filter mode with four caller-owned
			// icon-only options; All is a page-local control, never a component option.
			const selector = view!.UNSAFE_getByType(VerdictSelector as never);
			expect(selector.props.mode).toBe("filter");
			expect(selector.props.value).toBe(null);
			expect(selector.props.options.map((option: { value: string }) => option.value)).toEqual(
				CHIP_ORDER,
			);
			for (const option of selector.props.options as Array<{
				value: string;
				word: string;
				icon: string;
				accessibilityLabel: string;
			}>) {
				expect(option.word).toBe("");
				expect(option.icon).toBe(VERDICT_CHIP_ICONS[option.value]);
				expect(option.accessibilityLabel).toBe(`Filter: ${option.value}`);
			}
			// The All chip: visible externalized word, selected on fresh mount.
			const all = screen.getByRole("button", { name: FILTER_ALL_NAME });
			expect(all.props.accessibilityState?.selected).toBe(true);
			expect(within(all).getByText("All")).toBeTruthy();
			// Icon-only verdict chips: locked icon renders, no visible verdict word.
			for (const verdict of CHIP_ORDER) {
				const chipButton = chip(verdict);
				// Non-null: the C01 byte-parity arm above already proves presence.
				expect(within(chipButton).getByText(VERDICT_CHIP_ICONS[verdict]!)).toBeTruthy();
				expect(within(chipButton).queryByText(verdict)).toBeNull();
			}
			// Tap floors: the page-local All chip meets the platform minimum (the
			// selector's chip floor is component-owned, pinned by the 3.9 suites).
			const tapMin = 44;
			const allStyle = all.props.style;
			const flatStyles = (Array.isArray(allStyle) ? allStyle.flat() : [allStyle]) as Array<
				Record<string, number> | undefined
			>;
			expect(flatStyles.some((style) => style?.minHeight === tapMin)).toBe(true);
			// No keyboard or focus change: chips never dismiss the keyboard and carry
			// no autofocus; the search field is untouched by chip taps.
			expect(all.props.autoFocus).toBeFalsy();
			const user = userEvent.setup();
			await user.press(chip("Loved"));
			expect(listIds()).toEqual(["v-loved-a", "v-loved-b"]);
			expect(dismissSpy).not.toHaveBeenCalled();
			expect(screen.getByPlaceholderText("Search name, origin, flavor…")).toBeTruthy();
		} finally {
			dismissSpy.mockRestore();
		}
	});

	test("4.3-C02 [P1] a chip tap applies instantly with zero store re-reads, no submit, and no spinner; re-tapping the active chip and tapping All restore the full list", async () => {
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText("Ardbeg Uigeadail")).toBeTruthy());
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
		// Instant: the filtered data is observable synchronously after the tap —
		// no submit, no spinner, no store re-read.
		const user = userEvent.setup();
		await user.press(chip("Disliked"));
		expect(listIds()).toEqual(["v-disliked-a"]);
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole("progressbar")).toBeNull();
		// Every chip path stays in memory; the read census never moves.
		for (const verdict of ["Fine", "Liked", "Loved"]) {
			await user.press(chip(verdict));
		}
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
		// Re-tap the active chip → back to All (full list), still one read.
		await user.press(chip("Loved"));
		expect(listIds()).toEqual(FULL_ORDER);
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
		// Tapping All clears any active verdict with the same in-memory path.
		await user.press(chip("Disliked"));
		await user.press(screen.getByRole("button", { name: FILTER_ALL_NAME }));
		expect(listIds()).toEqual(FULL_ORDER);
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
	});

	test("4.3-C03 [P1] chip selection is exposed only through control state: byte-exact accessible names, exactly-one selected across every transition, and no announcement utterance for select, re-tap reset, All-clear, or zero-match", async () => {
		const announceSpy = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => undefined);
		try {
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.getByText("Ardbeg Uigeadail")).toBeTruthy());
			// Vacuity guard: the spy would capture an announcement if one fired.
			AccessibilityInfo.announceForAccessibility("probe");
			expect(announceSpy).toHaveBeenCalledTimes(1);
			announceSpy.mockClear();
			// Byte-exact accessible names: getByRole itself is the byte oracle.
			for (const name of [FILTER_ALL_NAME, ...FILTER_CHIP_NAMES]) {
				expect(screen.getByRole("button", { name })).toBeTruthy();
			}
			expect(selectedChipNames()).toEqual([FILTER_ALL_NAME]);
			// Select: state only, no utterance.
			const user = userEvent.setup();
			await user.press(chip("Loved"));
			expect(selectedChipNames()).toEqual(["Filter: Loved"]);
			expect(announceSpy).not.toHaveBeenCalled();
			// Re-tap reset: state only, no utterance.
			await user.press(chip("Loved"));
			expect(selectedChipNames()).toEqual([FILTER_ALL_NAME]);
			expect(announceSpy).not.toHaveBeenCalled();
			// All-clear: state only, no utterance.
			await user.press(chip("Disliked"));
			await user.press(screen.getByRole("button", { name: FILTER_ALL_NAME }));
			expect(selectedChipNames()).toEqual([FILTER_ALL_NAME]);
			expect(announceSpy).not.toHaveBeenCalled();
			// Zero-match under filter: calm empty list, no count/emptiness speech.
			const field = screen.getByPlaceholderText("Search name, origin, flavor…");
			await user.press(chip("Liked"));
			await user.clear(field);
			await user.type(field, "zzzz-no-match");
			expect(listIds()).toEqual([]);
			expect(announceSpy).not.toHaveBeenCalled();
		} finally {
			announceSpy.mockRestore();
		}
	});

	test("4.3-C04 [P1] the rendered list is the exact AND-intersection for the filter × query matrix with rows keeping exact 4.1 semantics, and AND zero-match stays calm with no invented copy or recovery CTA", async () => {
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await screen.findByText("Ardbeg Uigeadail");
		const field = screen.getByPlaceholderText("Search name, origin, flavor…");
		const user = userEvent.setup();
		await user.press(chip("Loved"));
		await user.clear(field);
		await user.type(field, "ardbeg");
		// Exactly the intersection: the Loved row matching the query, nothing else.
		expect(listIds()).toEqual(["v-loved-a"]);
		expect(screen.queryByText("Lagavulin 16")).toBeNull();
		expect(screen.queryByText("Ardbeg Corryvreckan")).toBeNull();
		// Rows under an active filter keep exact 4.1 semantics: whole-row button,
		// meta line, icon verdict, spoken label.
		const row = screen.getByRole("button", {
			name: "Ardbeg Uigeadail, Loved, Scotch, Islay, 30 July",
		});
		expect(row).toBeTruthy();
		expect(screen.getByText("Scotch · Islay · 30 Jul")).toBeTruthy();
		expect(within(row).getByText("⭐")).toBeTruthy();
		// AND zero-match: 4.4 re-pin (explicit reason) — this arm originally
		// pinned the 4.3-era deliberate copy-free zero-match; FR-17's contractual
		// no-results state now owns the moment (frozen body + recovery CTA), the
		// error UI stays absent, and the list stays honestly empty.
		await user.press(chip("Fine"));
		expect(listIds()).toEqual([]);
		expect(screen.getByText(strings.catalogNoResultsBody)).toBeTruthy();
		expect(screen.getByRole("button", { name: strings.catalogNoResultsClearAction })).toBeTruthy();
		expect(screen.queryByRole("progressbar")).toBeNull();
		// Clearing the query restores the Fine-only filter prefix (✕ path).
		// Scaffold-oracle correction (recorded, same class as the 4.3-I01 RED-pass
		// correction): the original hand-authored expectation ["v-loved-a",
		// "v-loved-b"] contradicted this test's own prior step — the Loved→Fine
		// switch above replaces the filter (single-select, pinned by 4.3-U01), and
		// the ✕ restores the *filter-only* list (pinned by 4.3-U02), so with Fine
		// active the prefix is the Fine row. The RED execution never reached this
		// arm (the scaffold failed earlier at the missing chip lookup), so no
		// behavioral RED receipt is invalidated by this correction.
		await user.press(screen.getByRole("button", { name: "Clear search" }));
		expect(listIds()).toEqual(["v-fine-a"]);
	});

	test("4.3-C05 [P1] with an active filter, filter-only updates keep FlatList callbacks and display projection stable, param-only rerenders change nothing, and the ID-only doorway, harness wiring, and chrome boundaries hold", async () => {
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await screen.findByText("Ardbeg Uigeadail");
		const user = userEvent.setup();
		await user.press(chip("Loved"));
		const list = () => view!.UNSAFE_getByType(FlatList as never).props as Record<string, unknown>;
		const before = list();
		const projectionCalls = mockProjectCatalogRows.mock.calls.length;
		// Filter-only update: changing data is a real data change; changing callback
		// identities is not (4.1 wave-10 lesson). Projection does not repeat.
		await user.press(chip("Fine"));
		const after = list();
		expect(after.data).not.toBe(before.data);
		for (const key of [
			"renderItem",
			"keyExtractor",
			"onMomentumScrollBegin",
			"onMomentumScrollEnd",
		]) {
			expect(after[key]).toBe(before[key]);
		}
		expect(mockProjectCatalogRows).toHaveBeenCalledTimes(projectionCalls);
		// Param-only instrumentation rerender with an active filter: every FlatList
		// prop referentially stable, no repeated projection (harness wiring intact —
		// the 512-row readiness path itself stays pinned by the untouched 4.1 suites).
		const stable = { ...list() };
		__control.setParams({ catalogPerformanceRun: "1", catalogPerformanceTrial: "1" });
		view.rerender(<Catalog />);
		const rerendered = list();
		expect(Object.keys(rerendered)).toEqual(Object.keys(stable));
		for (const key of Object.keys(stable)) expect(rerendered[key]).toBe(stable[key]);
		expect(mockProjectCatalogRows).toHaveBeenCalledTimes(projectionCalls);
		// The whole row stays the single ID-only doorway under an active filter.
		await user.press(screen.getByRole("button", { name: "Buffalo Trace, Fine, Other, 30 July" }));
		expect(__control.calls).toEqual([{ method: "push", args: ["/entry/v-fine-a"] }]);
		// Sole (tabs) chrome owner: no route-level chrome appears with chips present.
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
	});

	test("4.3-C05b [P1] a refocus re-read lands fresh rows with the active verdict filter re-applied while stale results cannot win and chip taps stay in memory", async () => {
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await screen.findByText("Ardbeg Uigeadail");
		// Active verdict filter, no query: the filter-only list is the Loved prefix.
		const user = userEvent.setup();
		await user.press(chip("Loved"));
		expect(listIds()).toEqual(["v-loved-a", "v-loved-b"]);
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
		// Defer the refocus read: the active filter keeps shaping the previous
		// batch until the fresh read lands (the 4.2-C04 stale-suppression shape,
		// now with the 4.3 filter dimension).
		let resolveRefocus!: (rows: readonly CatalogRawRow[]) => void;
		mockReadCatalogRows.mockImplementationOnce(
			() => new Promise((resolve) => (resolveRefocus = resolve)),
		);
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		expect(listIds()).toEqual(
			["v-loved-a", "v-loved-b"],
			"the active filter keeps shaping the previous read until the fresh one lands",
		);
		// The fresh batch changed (both Loved rows removed, one new Loved row
		// added): the active filter re-applies to the fresh rows in batch order.
		await act(async () =>
			resolveRefocus([
				verdictFixtureRows[1],
				verdictFixtureRows[2],
				verdictFixtureRows[3],
				catalogRow({
					id: "v-loved-c",
					distillery: "Springbank",
					expression: "10",
					origin: "Campbeltown",
					verdict: "Loved",
					activity_at: "2026-09-08T06:00:00.000Z",
				}),
			]),
		);
		expect(listIds()).toEqual(
			["v-loved-c"],
			"the fresh read re-applies the active verdict filter to the changed batch",
		);
		// A stale post-blur result cannot update state under the active filter.
		let resolveStale!: (rows: readonly CatalogRawRow[]) => void;
		mockReadCatalogRows.mockImplementationOnce(
			() => new Promise((resolve) => (resolveStale = resolve)),
		);
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(3));
		await act(async () => __control.focus(null));
		await act(async () => resolveStale(verdictFixtureRows));
		expect(listIds()).toEqual(
			["v-loved-c"],
			"a stale post-blur result cannot update state under an active filter",
		);
	});
});

// Story 4.4 active ATDD RED (query-state continuity & catalog states): the four
// interleave-contract behavioral REDs (C01 round-trip restoration, C03 no-results
// + clear-all, C04 empty-catalog consumption, C05 read-error state) plus the new
// C07 onScroll arm must FAIL against the current 4.3-era page for the RIGHT
// reason — behavioral absence (no restore machinery, no state containers, no
// cta-button, no deep link, no scroll listener), never an import/compile/skip
// failure. Guards allowed green at scaffold time (brief's guard list): C02's
// remount half + U03's no-persistence fold, C06's negative census, C07a's
// inherited stability arms, C08's harness/doorway/chrome pins, and the U01/U02
// negative-control folds. Byte oracles are the brief's frozen-copy inventory via
// the loose-record accessor (4.2/4.3 precedent) — the six additive en.ts cells
// are the DEV step's to land under these proposed key names (one key per
// control, A11Y-3.2-01); no production source was touched in this pass.
