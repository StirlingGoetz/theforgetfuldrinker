// Story 4.1 active ATDD RED: RNTL proves component structure/handlers only.
// Native scrolling, spoken output, and frame timing require later device receipts.

import { platformConstants } from "@forgetfuldrinker/design-tokens";
import { generateCatalogFixture } from "@forgetfuldrinker/test-utils";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { FlatList, Keyboard, Platform } from "react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import * as runtimeAccess from "../../src/data/runtime-access.ts";
import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";

const fixtureRows = [
	{
		id: "fixt-a",
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Wee Beastie",
		name_override: null,
		origin: "Islay",
		verdict: "Loved",
		logged_at: "2026-07-30T12:00:00.000Z",
		activity_at: "2026-09-08T03:00:00.000Z",
		// 4.2 re-pin: 4.1-C04 drives the REAL widened reader, whose boundary now
		// validates nullable notes + JSON-text flavor_tags on every raw row.
		notes: null,
		flavor_tags: [] as string[],
	},
	{
		id: "fixt-b",
		type: "bourbon",
		distillery: "Four Roses",
		expression: null,
		name_override: null,
		origin: null,
		verdict: "Liked",
		logged_at: "2026-08-10T12:00:00.000Z",
		activity_at: "2026-09-08T02:00:00.000Z",
		notes: null,
		flavor_tags: [] as string[],
	},
	{
		id: "fixt-c",
		type: "other",
		distillery: null,
		expression: null,
		name_override: null,
		origin: null,
		verdict: "Fine",
		logged_at: "2026-06-01T12:00:00.000Z",
		activity_at: "2026-09-08T01:00:00.000Z",
		notes: null,
		flavor_tags: [] as string[],
	},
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
import { projectCatalogRows, readCatalogRows } from "../../src/data/catalog-read.ts";
import GroupLayout from "./_layout.tsx";
import Catalog from "./catalog.tsx";

const mockReadCatalogRows = jest.mocked(readCatalogRows);
const mockProjectCatalogRows = jest.mocked(projectCatalogRows);
const mockSeedCatalogPerformanceCorpus = jest.mocked(seedCatalogPerformanceCorpus);

describe("Story 4.1 populated Catalog acceptance (active RED)", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		mockReadCatalogRows.mockResolvedValue(fixtureRows);
		mockSeedCatalogPerformanceCorpus.mockResolvedValue(512);
		mockProjectCatalogRows.mockImplementation(async (rows) =>
			projectFixtureRows(rows as readonly (typeof fixtureRows)[number][]),
		);
	});

	test("4.1-C01 [P1] one FlatList preserves repository order, stable IDs, wrapping rows, separators, and no nested/plain mapped scroll body", async () => {
		const view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		const lists = view.UNSAFE_getAllByType(FlatList as never);
		expect(lists).toHaveLength(1);
		expect(lists[0]!.props.data.map((row: { id: string }) => row.id)).toEqual([
			"fixt-a",
			"fixt-b",
			"fixt-c",
		]);
		expect(lists[0]!.props.keyExtractor(fixtureRows[0])).toBe("fixt-a");
		expect(lists[0]!.props.getItemLayout).toBeUndefined();
		expect(lists[0]!.props.ItemSeparatorComponent).toEqual(expect.any(Function));
		expect({
			initialNumToRender: lists[0]!.props.initialNumToRender,
			maxToRenderPerBatch: lists[0]!.props.maxToRenderPerBatch,
			updateCellsBatchingPeriod: lists[0]!.props.updateCellsBatchingPeriod,
			windowSize: lists[0]!.props.windowSize,
		}).toEqual({
			initialNumToRender: 64,
			maxToRenderPerBatch: 1,
			updateCellsBatchingPeriod: 50,
			windowSize: 9,
		});
		expect(lists[0]!.props.removeClippedSubviews).toBe(false);
		expect(screen.getByText("Ardbeg Wee Beastie").props.numberOfLines).toBeUndefined();
	});

	test("4.1-C08 [P1] changing only the device trial token preserves every FlatList prop and does no projection work", async () => {
		const view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await screen.findByText("Ardbeg Wee Beastie");
		const before = { ...view.UNSAFE_getByType(FlatList as never).props };
		const projectionCalls = mockProjectCatalogRows.mock.calls.length;
		__control.setParams({ catalogPerformanceTrial: "1", catalogPerformanceRun: "1" });
		view.rerender(<Catalog />);
		const after = view.UNSAFE_getByType(FlatList as never).props;
		expect(Object.keys(after)).toEqual(Object.keys(before));
		for (const key of Object.keys(before)) expect(after[key]).toBe(before[key]);
		expect(mockProjectCatalogRows).toHaveBeenCalledTimes(projectionCalls);
	});

	test("4.1-C02 [P1] each row is one accessible whole-row button with word Verdict, optional Origin, target floor, and ID-only navigation", async () => {
		render(<Catalog />);
		await act(async () => __control.focus("root"));
		const row = await screen.findByRole("button", {
			name: "Ardbeg Wee Beastie, Loved, Scotch, Islay, 30 July",
		});
		expect(
			screen
				.getAllByRole("button")
				.filter((node) => node.props.accessibilityLabel?.includes("Ardbeg Wee Beastie")),
		).toHaveLength(1);
		expect(row.props.style).toEqual(
			expect.objectContaining({
				minHeight:
					Platform.OS === "ios"
						? platformConstants.tapTarget.minPt
						: platformConstants.tapTarget.minDp,
			}),
		);
		expect(row.props.onLongPress).toBeUndefined();
		expect(screen.getByText("Ardbeg Wee Beastie").props.accessible).toBe(false);
		expect(screen.getByText("Scotch · Islay · 30 Jul").props.accessible).toBe(false);
		expect(screen.getByText("⭐").props.accessible).toBe(false);
		fireEvent.press(row);
		expect(__control.calls).toEqual([{ method: "push", args: ["/entry/fixt-a"] }]);
	});

	test("4.1-C03 [P1] every focus performs exactly one read and late blur/unmount results cannot update state", async () => {
		let resolveLate!: (rows: typeof fixtureRows) => void;
		mockReadCatalogRows.mockImplementationOnce(
			() => new Promise((resolve) => (resolveLate = resolve)),
		);
		const view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		await act(async () => __control.focus(null));
		await act(async () => resolveLate(fixtureRows));
		expect(screen.queryByText("Ardbeg Wee Beastie")).toBeNull();
		expect(tabTopScrollRegistry.topScrollFor("catalog")).toBeNull();
		view.unmount();
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
	});

	test("4.1-C04 [P1] one boot/runtime survives A unmount to B mount while stale A result/callback cannot win and B refocus rereads", async () => {
		const resolvers: Array<(rows: typeof fixtureRows) => void> = [];
		const database = {
			getAllAsync: jest.fn(
				() => new Promise<readonly unknown[]>((resolve) => resolvers.push(resolve as never)),
			),
		};
		const runtime = { database, meta: {}, writeQueue: {}, draft: {} };
		runtimeAccess.setStoreRuntime(runtime as never);
		const actualRead = jest.requireActual<typeof import("../../src/data/catalog-read.ts")>(
			"../../src/data/catalog-read.ts",
		).readCatalogRows;
		mockReadCatalogRows.mockImplementation(actualRead);
		const scrollSpy = jest
			.spyOn(FlatList.prototype, "scrollToOffset")
			.mockImplementation(() => undefined);
		const a = render(<Catalog />);
		await act(async () => __control.focus("root"));
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
		expect(database.getAllAsync).toHaveBeenCalledTimes(1);
		const callbackA = tabTopScrollRegistry.topScrollFor("catalog");
		expect(callbackA).not.toBeNull();
		await act(async () => __control.focus(null));
		a.unmount();
		expect(tabTopScrollRegistry.topScrollFor("catalog")).toBeNull();
		const b = render(<Catalog />);
		await act(async () => __control.focus("root"));
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(2);
		expect(database.getAllAsync).toHaveBeenCalledTimes(2);
		const callbackB = tabTopScrollRegistry.topScrollFor("catalog");
		expect(callbackB).not.toBeNull();
		expect(callbackB).not.toBe(callbackA);
		await act(async () => {
			resolvers[0]!(fixtureRows);
		});
		expect(screen.queryByText("Ardbeg Wee Beastie")).toBeNull();
		callbackA?.();
		callbackB?.();
		expect(scrollSpy).toHaveBeenCalledTimes(1);
		await act(async () => resolvers[1]!(fixtureRows));
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(3);
		expect(database.getAllAsync).toHaveBeenCalledTimes(3);
		await act(async () => resolvers[2]!(fixtureRows));
		b.unmount();
		scrollSpy.mockRestore();
		runtimeAccess.setStoreRuntime(null);
	});

	test("4.1-C05 [P1] group owns Your Record chrome and active Catalog reselection scrolls only the current FlatList to offset zero", async () => {
		const scrollSpy = jest
			.spyOn(FlatList.prototype, "scrollToOffset")
			.mockImplementation(() => undefined);
		__control.setScreen("catalog", () => <Catalog />);
		render(<GroupLayout />);
		__control.setSegments(["(tabs)", "catalog"]);
		await act(async () => __control.focus("catalog"));
		expect(screen.getByText(strings.catalogHeading)).toBeTruthy();
		expect(screen.getAllByTestId("global-header")).toHaveLength(1);
		expect(screen.getAllByTestId("global-bottom-bar")).toHaveLength(1);
		fireEvent.press(screen.getByTestId("global-tab-catalog"));
		expect(scrollSpy).toHaveBeenCalledTimes(1);
		expect(scrollSpy).toHaveBeenCalledWith({ offset: 0 });
		scrollSpy.mockRestore();
	});

	test("4.1-C06 [P1] zero rows and rejected reads remain safe without loading, pull-to-refresh, invented error/retry copy, stale rows, or unhandled promises", async () => {
		mockReadCatalogRows.mockResolvedValueOnce([]);
		const empty = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		expect(screen.queryByText(strings.catalogPlaceholderBody)).toBeNull();
		expect(screen.queryByRole("progressbar")).toBeNull();
		empty.unmount();
		__control.reset();
		mockReadCatalogRows.mockRejectedValueOnce(new Error("fixt read rejected"));
		render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		expect(screen.queryByText(/retry|loading/i)).toBeNull();
	});

	test("4.1-B01 [P1] actual 512-row virtualized Catalog exposes a three-state machine frame receipt rather than synthetic PASS", async () => {
		const volumeRows = generateCatalogFixture(41, 512).map((entry) => ({
			...fixtureRows[0],
			id: entry.id,
			name_override: entry.label,
		}));
		mockReadCatalogRows.mockResolvedValueOnce(volumeRows);
		render(<Catalog />);
		await act(async () => __control.focus("root"));
		const receipt = await screen.findByTestId("catalog-performance-receipt");
		expect(receipt.props.receipt).toEqual(
			expect.objectContaining({
				status: expect.stringMatching(/^(PASS|FAIL|PRECONDITION-MISSING)$/),
				target: expect.any(String),
				platform: expect.any(String),
				corpusCount: 512,
				frameCount: expect.any(Number),
				exclusions: expect.any(Array),
				measuredMeanMs: expect.any(Number),
				budgetMs: 1000 / 60,
			}),
		);
	});

	test("4.1-B02 [P0] native readiness waits for the authorized delayed seed and its 512-row reread; the generic heading cannot release scroll", async () => {
		let resolveSeed!: (count: number) => void;
		const volumeRows = generateCatalogFixture(41, 512).map((entry) => ({
			...fixtureRows[0],
			id: entry.id,
			name_override: entry.label,
		}));
		mockSeedCatalogPerformanceCorpus.mockImplementationOnce(
			() => new Promise((resolve) => (resolveSeed = resolve)),
		);
		mockReadCatalogRows.mockResolvedValueOnce([]).mockResolvedValueOnce(volumeRows);
		runtimeAccess.setStoreRuntime({ database: {}, writeQueue: {} } as never);
		__control.setParams({
			catalogPerformanceSeed: "512",
			catalogPerformanceAuthorization: CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION,
		});
		__control.setScreen("catalog", () => <Catalog />);
		__control.setSegments(["(tabs)", "catalog"]);
		render(<GroupLayout />);
		await act(async () => __control.focus("catalog"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(1));
		expect(screen.getByText(strings.catalogHeading)).toBeTruthy();
		expect(screen.queryByTestId("catalog-performance-ready")).toBeNull();

		await act(async () => resolveSeed(512));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		const ready = await screen.findByTestId("catalog-performance-ready");
		expect(ready.props.corpusCount).toBe(512);
		expect(mockSeedCatalogPerformanceCorpus).toHaveBeenCalledWith(
			expect.any(Object),
			CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION,
		);
	});

	test("preserves the existing route-level no-chrome boundary", () => {
		render(<Catalog />);
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
		expect(tabTopScrollRegistry).toBeTruthy();
	});
});

// Story 4.2 active ATDD RED: the Catalog route has no search surface yet, so every
// failure below is an acceptance assertion against the pinned composition contract
// (byte-exact placeholder, conditional ✕, live filtering, focus re-apply, callback
// stability), not a parser, compiler, fixture, or runner failure.
describe("Story 4.2 Catalog live search acceptance (active RED)", () => {
	const searchFixtureRows = [
		{ ...fixtureRows[0], notes: "Peaty, briny, coastal", flavor_tags: ["f-peat"] },
		{ ...fixtureRows[1], notes: null, flavor_tags: [] },
		{ ...fixtureRows[2], notes: null, flavor_tags: [] },
	];
	const fieldPlaceholder = "Search name, origin, flavor…";
	// Byte-exact oracle for the externalized cells the green implementation must add
	// to en.ts; typed access stays on the strings record so a missing cell fails here.
	const searchStrings = strings as unknown as Record<string, string | undefined>;

	function listIds(): string[] {
		const list = view!.UNSAFE_getByType(FlatList as never).props as {
			data: Array<{ id: string }>;
		};
		return list.data.map((row) => row.id);
	}

	let view: ReturnType<typeof render> | undefined;

	beforeEach(() => {
		jest.clearAllMocks();
		__control.reset();
		runtimeAccess.setStoreRuntime(null);
		view = undefined;
		mockReadCatalogRows.mockResolvedValue(searchFixtureRows);
		mockProjectCatalogRows.mockImplementation(async (rows) =>
			projectFixtureRows(rows as readonly (typeof fixtureRows)[number][]),
		);
	});

	test("4.2-C01 [P1] the pinned search field renders page-local above the list with the byte-exact externalized placeholder, decorative 🔍, 120 cap, and no autofocus or submit", async () => {
		expect(searchStrings.catalogSearchPlaceholder).toBe(fieldPlaceholder);
		expect(searchStrings.catalogSearchFieldLabel).toBe("Search your record");
		expect(searchStrings.catalogSearchClearLabel).toBe("Clear search");
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		const field = screen.getByPlaceholderText(fieldPlaceholder);
		expect(field.props.maxLength).toBe(120);
		expect(field.props.autoFocus).toBeFalsy();
		expect(field.props.multiline).toBeFalsy();
		expect(field.props.onSubmitEditing).toBeUndefined();
		expect(field.props.accessibilityLabel).toBe("Search your record");
		expect(field.props.style).toEqual(
			expect.objectContaining({
				minHeight:
					Platform.OS === "ios"
						? platformConstants.tapTarget.minPt
						: platformConstants.tapTarget.minDp,
			}),
		);
		expect(screen.getByText("🔍").props.accessible).toBe(false);
		expect(screen.queryByRole("button", { name: "🔍" })).toBeNull();
		expect(view.UNSAFE_getAllByType(FlatList as never)).toHaveLength(1);
		expect(screen.queryByTestId("catalog-verdict-filter")).toBeNull();
		expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
	});

	test("4.2-C02 [P1] typing live-filters on the keystroke with zero store re-reads and malformed zero-match input degrades calmly without invented copy", async () => {
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
		const field = screen.getByPlaceholderText(fieldPlaceholder);
		fireEvent.changeText(field, "Ardbeg");
		expect(listIds()).toEqual(["fixt-a"]);
		expect(screen.queryByText("Four Roses")).toBeNull();
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole("progressbar")).toBeNull();
		fireEvent.changeText(field, "%_(🥃");
		expect(listIds()).toEqual([]);
		expect(screen.queryByText(/No matches|Clear search & filters/i)).toBeNull();
	});

	test("4.2-C03 [P1] the ✕ exists only with text, empties the field, restores the full catalog, and dismisses the keyboard at the Keyboard seam", async () => {
		const dismissSpy = jest.spyOn(Keyboard, "dismiss").mockImplementation(() => undefined);
		try {
			view = render(<Catalog />);
			await act(async () => __control.focus("root"));
			await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
			const field = screen.getByPlaceholderText(fieldPlaceholder);
			expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
			fireEvent.changeText(field, "Ardbeg");
			const clear = screen.getByRole("button", { name: "Clear search" });
			fireEvent.press(clear);
			expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
			expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
			expect(listIds()).toEqual(["fixt-a", "fixt-b", "fixt-c"]);
			expect(dismissSpy).toHaveBeenCalled();
		} finally {
			dismissSpy.mockRestore();
		}
	});

	test("4.2-C04 [P1] a refocus re-read lands fresh rows with the active query re-applied while stale results cannot win", async () => {
		let resolveRefocus!: (rows: typeof searchFixtureRows) => void;
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await screen.findByText("Ardbeg Wee Beastie");
		const field = screen.getByPlaceholderText(fieldPlaceholder);
		fireEvent.changeText(field, "ardbeg");
		expect(listIds()).toEqual(["fixt-a"]);
		const refocusRows = [
			...searchFixtureRows,
			{
				...fixtureRows[0],
				id: "fixt-d",
				name_override: "Ardbeg Supernova",
				notes: null,
				flavor_tags: [],
			},
		] as typeof searchFixtureRows;
		mockReadCatalogRows.mockImplementationOnce(
			() => new Promise((resolve) => (resolveRefocus = resolve)),
		);
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(2));
		expect(listIds()).toEqual(
			["fixt-a"],
			"the active query filters the previous read until the fresh one lands",
		);
		await act(async () => resolveRefocus(refocusRows));
		expect(listIds()).toEqual(["fixt-a", "fixt-d"], "the fresh read re-applies the active query");
		let resolveStale!: (rows: typeof searchFixtureRows) => void;
		mockReadCatalogRows.mockImplementationOnce(
			() => new Promise((resolve) => (resolveStale = resolve)),
		);
		await act(async () => __control.focus(null));
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(mockReadCatalogRows).toHaveBeenCalledTimes(3));
		await act(async () => __control.focus(null));
		await act(async () => resolveStale(refocusRows));
		expect(listIds()).toEqual(["fixt-a", "fixt-d"], "a stale post-blur result cannot update state");
	});

	test("4.2-C05 [P1] an active query keeps FlatList callbacks and display projection stable across query-only changes and preserves the harness wiring, doorway, and chrome", async () => {
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await screen.findByText("Ardbeg Wee Beastie");
		const field = screen.getByPlaceholderText(fieldPlaceholder);
		fireEvent.changeText(field, "a");
		const list = () => view!.UNSAFE_getByType(FlatList as never).props as Record<string, unknown>;
		const before = list();
		const projectionCalls = mockProjectCatalogRows.mock.calls.length;
		fireEvent.changeText(field, "ard");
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
		const stable = { ...list() };
		const projectionBeforeRerender = mockProjectCatalogRows.mock.calls.length;
		__control.setParams({ catalogPerformanceRun: "1", catalogPerformanceTrial: "1" });
		view.rerender(<Catalog />);
		const rerendered = list();
		expect(Object.keys(rerendered)).toEqual(Object.keys(stable));
		for (const key of Object.keys(stable)) expect(rerendered[key]).toBe(stable[key]);
		expect(mockProjectCatalogRows).toHaveBeenCalledTimes(projectionBeforeRerender);
		fireEvent.press(
			screen.getByRole("button", {
				name: "Ardbeg Wee Beastie, Loved, Scotch, Islay, 30 July",
			}),
		);
		expect(__control.calls).toEqual([{ method: "push", args: ["/entry/fixt-a"] }]);
		// Wave 1/10 remediation: removed the "Your Record" assertion — route-owned headings are forbidden by the chrome contract; group-owned headings render only via GroupLayout.
	});

	// Automation expansion (loop step 7): AC3's second, page-side cap enforcement —
	// RNTL changeText bypasses native maxLength simulation, so the defensive clamp
	// in onSearchTextChange (the "no programmatic bypass" clause) is observable here
	// and nowhere else; U03 pins only the pure function.
	test("4.2-C01b [P1] an over-cap programmatic input is clamped to the 120-character leading prefix in page query state without a store re-read", async () => {
		view = render(<Catalog />);
		await act(async () => __control.focus("root"));
		await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
		const field = screen.getByPlaceholderText(fieldPlaceholder);
		const overCap = "ardbeg" + "q".repeat(130);
		fireEvent.changeText(field, overCap);
		const clamped = field.props.value as string;
		expect(clamped).toBe(overCap.slice(0, 120));
		expect(clamped.length).toBe(120);
		expect(mockReadCatalogRows).toHaveBeenCalledTimes(1);
	});
});
