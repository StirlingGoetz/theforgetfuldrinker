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
import { FlatList } from "react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import {
	type ClaimIntentPayload,
	setClaimIntent,
	takeClaimIntent,
} from "../../src/data/catalog-claim-intent.ts";
import { readCatalogRows } from "../../src/data/catalog-read.ts";
import { tabTopScrollRegistry } from "../../src/navigation/scroll-registry.ts";
import { strings } from "../../src/strings/en.ts";
import { catalogRow } from "../../src/test-fixtures/catalog-row.ts";
import Catalog from "./catalog.tsx";

jest.mock("../../src/data/catalog-read.ts", () => ({
	...jest.requireActual<typeof import("../../src/data/catalog-read.ts")>(
		"../../src/data/catalog-read.ts",
	),
	readCatalogRows: jest.fn(),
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
let savedIntent: ClaimIntentPayload | null;
let savedTopScroll: (() => void) | null;

beforeEach(() => {
	devDescriptor = Object.getOwnPropertyDescriptor(globalThis, "__DEV__");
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
	await waitFor(() => expect(screen.getByText("Ardbeg Wee Beastie")).toBeTruthy());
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
