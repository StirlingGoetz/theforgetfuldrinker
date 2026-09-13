// Story 4.1 active ATDD RED: RNTL proves component structure/handlers only.
// Native scrolling, spoken output, and frame timing require later device receipts.

import { platformConstants } from "@forgetfuldrinker/design-tokens";
import { generateCatalogFixture } from "@forgetfuldrinker/test-utils";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { FlatList, Platform } from "react-native";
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
		expect(row.props.renderToHardwareTextureAndroid).toBe(true);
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
