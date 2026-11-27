import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

// Keep Jest initialized before hoisted mock factories and workspace imports.
declare const jestImportBarrier: unique symbol;

import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	userEvent,
	waitFor,
} from "@testing-library/react-native";
import { FlatList, View } from "react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import {
	type ClaimIntentPayload,
	setClaimIntent,
	takeClaimIntent,
} from "../../src/data/catalog-claim-intent.ts";
import { seedCatalogPerformanceCorpus } from "../../src/data/catalog-performance-device.ts";
import { createCatalogPerformanceReceipt, readCatalogRows } from "../../src/data/catalog-read.ts";
import { getStoreRuntime, setStoreRuntime } from "../../src/data/runtime-access.ts";
import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";
import { catalogRow } from "../../src/test-fixtures/catalog-row.ts";
import Catalog from "./catalog.tsx";

jest.mock("../../src/data/catalog-read.ts", () => ({
	...jest.requireActual<typeof import("../../src/data/catalog-read.ts")>(
		"../../src/data/catalog-read.ts",
	),
	readCatalogRows: jest.fn(),
	createCatalogPerformanceReceipt: jest.fn(
		jest.requireActual<typeof import("../../src/data/catalog-read.ts")>(
			"../../src/data/catalog-read.ts",
		).createCatalogPerformanceReceipt,
	),
}));

jest.mock("../../src/data/catalog-performance-device.ts", () => ({
	CATALOG_PERFORMANCE_RUNNER_AUTHORIZATION: "story-4.1-native-runner-v1",
	seedCatalogPerformanceCorpus: jest.fn(),
}));

// AC1/css83-001: mount the real route; only the store read and native seeder
// use existing doubles. Projection, filtering, focus and intent consumption run.
const rows = [
	catalogRow(),
	catalogRow({ id: "fixt-b", expression: "Uigeadail", verdict: "Liked" }),
];
const parameterNames = [
	"catalogPerformanceAuthorization",
	"catalogPerformanceRun",
	"catalogPerformanceSeed",
	"catalogPerformanceTrial",
] as const;
const mockRead = jest.mocked(readCatalogRows);
let view: ReturnType<typeof render> | undefined;
let devDescriptor: PropertyDescriptor | undefined;
let savedRuntime: ReturnType<typeof getStoreRuntime>;
let savedIntent: ClaimIntentPayload | null;
let savedTopScroll: (() => void) | null;

beforeEach(() => {
	devDescriptor = Object.getOwnPropertyDescriptor(globalThis, "__DEV__");
	savedRuntime = getStoreRuntime();
	jest.mocked(createCatalogPerformanceReceipt).mockClear();
	jest.mocked(seedCatalogPerformanceCorpus).mockReset().mockResolvedValue(512);
	savedIntent = takeClaimIntent();
	savedTopScroll = tabTopScrollRegistry.topScrollFor("catalog");
	__control.reset();
	mockRead.mockReset().mockResolvedValue(rows);
});

afterEach(async () => {
	// Each cleanup remains reachable even if unmount/reset itself fails. A
	// terminated Jest process destroys these exclusively in-memory resources.
	try {
		await act(async () => view?.unmount());
	} finally {
		view = undefined;
		try {
			cleanup();
		} finally {
			try {
				__control.reset();
			} finally {
				takeClaimIntent();
				if (savedIntent !== null) setClaimIntent(savedIntent);
				tabTopScrollRegistry.unregisterTabTopScroll("catalog");
				if (savedTopScroll !== null) {
					tabTopScrollRegistry.registerTabTopScroll("catalog", savedTopScroll);
				}
				setStoreRuntime(savedRuntime);
				jest.mocked(createCatalogPerformanceReceipt).mockClear();
				jest.mocked(seedCatalogPerformanceCorpus).mockReset();
				jest.restoreAllMocks();
				mockRead.mockReset();
				if (devDescriptor === undefined) Reflect.deleteProperty(globalThis, "__DEV__");
				else Object.defineProperty(globalThis, "__DEV__", devDescriptor);
			}
		}
	}
});

async function mountRoute(dev: boolean, params: Record<string, string>) {
	Object.defineProperty(globalThis, "__DEV__", {
		configurable: true,
		writable: true,
		value: dev,
	});
	__control.setParams(params);
	view = render(<Catalog />);
	await act(async () => __control.focus("root"));
	await waitFor(() => expect(screen.getAllByText("Ardbeg Wee Beastie")[0]).toBeTruthy());
}

function listIds() {
	const list = screen.UNSAFE_getByType(FlatList as never);
	return (list.props.data as readonly { id: string }[]).map((row) => row.id);
}

function captureOffset() {
	// Synthetic native scroll events have no userEvent equivalent (4.4 fixture).
	fireEvent.scroll(screen.UNSAFE_getByType(FlatList as never), {
		nativeEvent: { contentOffset: { x: 0, y: 211 } },
	});
}

async function returnFocus() {
	await act(async () => __control.focus(null));
	await act(async () => __control.focus("root"));
	await waitFor(() => expect(mockRead).toHaveBeenCalledTimes(2));
}

async function retainLovedFilter() {
	const user = userEvent.setup();
	await user.press(screen.getByRole("button", { name: "Filter: Loved" }));
	expect(listIds()).toEqual(["fixt-a"]);
	captureOffset();
	setClaimIntent({ queryText: "Ardbeg", verdict: null });
}

describe("8.3 AC1 production benchmark-parameter isolation (css83-001)", () => {
	test.each(parameterNames)("AC1 [P0] production %s restores return-focus offset", async (name) => {
		const scroll = jest.spyOn(FlatList.prototype, "scrollToOffset").mockImplementation(() => {});
		await mountRoute(false, { [name]: "anything" });
		expect(scroll).not.toHaveBeenCalled();
		captureOffset();
		await returnFocus();
		expect(scroll).toHaveBeenCalledTimes(1);
		expect(scroll).toHaveBeenCalledWith({ offset: 211, animated: false });
		expect(listIds()).toEqual(["fixt-a", "fixt-b"]);
	});

	test.each(parameterNames)(
		"AC1 [P0] production %s applies query and All claim intent",
		async (name) => {
			await mountRoute(false, { [name]: "anything" });
			await retainLovedFilter();
			await returnFocus();
			expect(screen.getByPlaceholderText(strings.catalogSearchPlaceholder).props.value).toBe(
				"Ardbeg",
			);
			expect(
				screen.getByRole("button", { name: "Filter: All" }).props.accessibilityState?.selected,
			).toBe(true);
			expect(listIds()).toEqual(["fixt-a", "fixt-b"]);
			expect(takeClaimIntent()).toBeNull();
		},
	);
});

describe("8.3 AC1 preservation controls", () => {
	test.each([false, true])(
		"AC1 [P0] ordinary route restores scroll with __DEV__=%s",
		async (dev) => {
			const scroll = jest.spyOn(FlatList.prototype, "scrollToOffset").mockImplementation(() => {});
			await mountRoute(dev, {});
			expect(scroll).not.toHaveBeenCalled();
			captureOffset();
			await returnFocus();
			expect(scroll).toHaveBeenCalledTimes(1);
			expect(scroll).toHaveBeenCalledWith({ offset: 211, animated: false });
		},
	);

	test.each([false, true])(
		"AC1 [P0] ordinary route applies query and All claim with __DEV__=%s",
		async (dev) => {
			await mountRoute(dev, {});
			await retainLovedFilter();
			await returnFocus();
			expect(screen.getByPlaceholderText(strings.catalogSearchPlaceholder).props.value).toBe(
				"Ardbeg",
			);
			expect(
				screen.getByRole("button", { name: "Filter: All" }).props.accessibilityState?.selected,
			).toBe(true);
			expect(listIds()).toEqual(["fixt-a", "fixt-b"]);
			expect(takeClaimIntent()).toBeNull();
		},
	);

	test.each(parameterNames)(
		"AC1 [P0] development %s suppresses return-focus restoration",
		async (name) => {
			const scroll = jest.spyOn(FlatList.prototype, "scrollToOffset").mockImplementation(() => {});
			await mountRoute(true, { [name]: "anything" });
			captureOffset();
			await returnFocus();
			expect(scroll).not.toHaveBeenCalled();
			expect(listIds()).toEqual(["fixt-a", "fixt-b"]);
		},
	);

	test.each(parameterNames)(
		"AC1 [P0] development %s drains claim without applying it",
		async (name) => {
			await mountRoute(true, { [name]: "anything" });
			await retainLovedFilter();
			await returnFocus();
			expect(screen.getByPlaceholderText(strings.catalogSearchPlaceholder).props.value).toBe("");
			expect(
				screen.getByRole("button", { name: "Filter: Loved" }).props.accessibilityState?.selected,
			).toBe(true);
			expect(listIds()).toEqual(["fixt-a"]);
			expect(takeClaimIntent()).toBeNull();
		},
	);
});

const benchmarkParams = {
	catalogPerformanceAuthorization: "story-4.1-native-runner-v1",
	catalogPerformanceSeed: "512",
	catalogPerformanceTrial: "1",
	catalogPerformanceRun: "1",
};

describe("8.3 AC1 ordinary store observation isolation", () => {
	test.each([{}, benchmarkParams])(
		"production params %j neither compute nor mount receipt or enable benchmark controls",
		async (params) => {
			const scroll = jest.spyOn(FlatList.prototype, "scrollToOffset").mockImplementation(() => {});
			setStoreRuntime({ database: {}, writeQueue: {} } as never);
			await mountRoute(false, params);
			expect(jest.mocked(createCatalogPerformanceReceipt)).not.toHaveBeenCalled();
			expect(screen.queryByTestId("catalog-performance-receipt")).toBeNull();
			expect(screen.queryByTestId("catalog-performance-ready")).toBeNull();
			expect(
				screen.UNSAFE_getAllByType(View).filter((node) => node.props.corpusCount !== undefined),
			).toEqual([]);
			expect(seedCatalogPerformanceCorpus).not.toHaveBeenCalled();
			expect(scroll).not.toHaveBeenCalled();
		},
	);

	test("development ordinary Catalog still computes and mounts the actual receipt", async () => {
		await mountRoute(true, {});
		expect(createCatalogPerformanceReceipt).toHaveBeenCalledWith(
			expect.objectContaining({ corpusCount: 2, frameDurationsMs: [] }),
		);
		expect(screen.getByTestId("catalog-performance-receipt").props.receipt).toEqual(
			expect.objectContaining({ corpusCount: 2, status: "PRECONDITION-MISSING" }),
		);
		expect(seedCatalogPerformanceCorpus).not.toHaveBeenCalled();
		expect(screen.queryByTestId("catalog-performance-ready")).toBeNull();
	});

	test("authorized development seed enables readiness and automatic scroll; production disables retained readiness", async () => {
		const frames: Parameters<typeof requestAnimationFrame>[0][] = [];
		jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((callback) => {
			frames.push(callback);
			return frames.length;
		});
		jest.spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => {});
		jest.spyOn(console, "info").mockImplementation(() => {});
		const scroll = jest.spyOn(FlatList.prototype, "scrollToOffset").mockImplementation(() => {});
		setStoreRuntime({ database: {}, writeQueue: {} } as never);
		mockRead.mockResolvedValue(
			Array.from({ length: 512 }, (_, i) => catalogRow({ id: `bench-${i}` })),
		);
		await mountRoute(true, benchmarkParams);
		await waitFor(() =>
			expect(screen.getByTestId("catalog-performance-ready").props.corpusCount).toBe(512),
		);
		expect(seedCatalogPerformanceCorpus).toHaveBeenCalledWith(
			getStoreRuntime(),
			benchmarkParams.catalogPerformanceAuthorization,
		);
		await act(async () => {
			for (const frame of frames.splice(0)) frame(0);
		});
		expect(scroll).toHaveBeenCalledWith({ offset: 1_200, animated: true });
		expect(screen.getByTestId("catalog-performance-receipt").props.receipt.corpusCount).toBe(512);
		jest.mocked(createCatalogPerformanceReceipt).mockClear();
		Object.defineProperty(globalThis, "__DEV__", {
			configurable: true,
			writable: true,
			value: false,
		});
		await act(async () => view?.rerender(<Catalog />));
		expect(createCatalogPerformanceReceipt).not.toHaveBeenCalled();
		expect(screen.queryByTestId("catalog-performance-ready")).toBeNull();
		expect(screen.queryByTestId("catalog-performance-receipt")).toBeNull();
	});
});
