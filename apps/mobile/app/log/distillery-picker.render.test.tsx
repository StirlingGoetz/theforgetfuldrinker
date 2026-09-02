import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { fireEvent, render, screen, userEvent, within } from "@testing-library/react-native";
import { AccessibilityInfo, StyleSheet } from "react-native";

import { __control } from "../../src/__mocks__/expo-router.ts";
import distilleriesArtifact from "../../src/assets/data/distilleries.json";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Story 3.2 ATDD — page-local distillery picker (COMP-001..007 + INT-001; test-design-story-3-2
// Contract Pin-Down B). RED at the Story 3.2 baseline: /log/new renders only the renderless
// distilleryFilterKey seam; the picker field, bottom sheet, live filter, Other path, and the
// externalized copy keys below do not exist yet — every red names that missing contract.
// The own-record read seam is supplied virtually: pinning fixtures never touch a store (3.9
// owns writes); the seam module itself is proven in entry-distillery-read.atdd.test.ts.

jest.mock(
	"../../src/data/entry-distillery-read.ts",
	() => ({
		readOwnDistilleryNames: async () => ["Glenfiddich", "FIXT Own Croft Distillery"],
	}),
	{ virtual: true },
);

const copy = strings;
const corpusFor = (type: string): string[] =>
	distilleriesArtifact.distilleries
		.filter((record) => record.types.includes(type))
		.map(({ name }) => name);
const SCOTCH_DISTILLERIES = corpusFor("scotch");
const OWN_PINS = ["Glenfiddich", "FIXT Own Croft Distillery"] as const;
const EXPECTED_SCOTCH_ROWS = [
	...OWN_PINS,
	...SCOTCH_DISTILLERIES.filter((name) => !(OWN_PINS as readonly string[]).includes(name)),
];
const INTERNAL_TYPE_KEYS = [
	"scotch",
	"bourbon",
	"rye",
	"rum",
	"irish",
	"other",
	"american_single_malt",
	"japanese",
	"canadian",
	"world_whisky",
];
const NETWORK_GLOBALS = ["fetch", "XMLHttpRequest", "WebSocket"] as const;

function restoreGlobals(
	descriptors: Map<(typeof NETWORK_GLOBALS)[number], PropertyDescriptor | undefined>,
) {
	for (const name of NETWORK_GLOBALS) {
		const descriptor = descriptors.get(name);
		if (descriptor) Object.defineProperty(globalThis, name, descriptor);
		else Reflect.deleteProperty(globalThis, name);
	}
}

function pickerRowLabels(): string[] {
	const picker = screen.getByTestId("log-flow-distillery-picker");
	return within(picker)
		.getAllByRole("button")
		.map(({ props }) => props.accessibilityLabel as string | undefined)
		.filter(
			(label): label is string =>
				typeof label === "string" &&
				label !== copy.logDistilleryOtherOption &&
				(SCOTCH_DISTILLERIES.includes(label) || (OWN_PINS as readonly string[]).includes(label)),
		);
}

afterEach(() => {
	jest.restoreAllMocks();
});

describe("Story 3.2 /log/new distillery picker ATDD", () => {
	test("Given the bundled artifact, the Scotch corpus is positive and distinct from the pins", () => {
		expect(SCOTCH_DISTILLERIES.length).toBe(10);
		expect(EXPECTED_SCOTCH_ROWS).toHaveLength(SCOTCH_DISTILLERIES.length + 1);
		expect(new Set(EXPECTED_SCOTCH_ROWS).size).toBe(EXPECTED_SCOTCH_ROWS.length);
	});

	test("3.2-COMP-001 [P0] picker lists the type-filtered corpus with own pins on top, deduped", async () => {
		expect(copy.logDistilleryLabel).toBe("Distillery or brand");
		expect(copy.logDistilleryPlaceholder).toBe("Tap to choose — or skip");
		const user = userEvent.setup();
		render(<LogNew />);
		const field = screen.getByTestId("log-flow-distillery-field");
		expect(field).toHaveTextContent("Tap to choose — or skip");
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(field);
		expect(await screen.findByTestId("log-flow-distillery-picker")).toBeTruthy();
		expect(pickerRowLabels()).toEqual(EXPECTED_SCOTCH_ROWS);
		// a name in both seams appears exactly once, pin first
		expect(pickerRowLabels().filter((label) => label === "Glenfiddich")).toHaveLength(1);
	});

	test("3.2-COMP-002 [P0] type-to-filter narrows live per keystroke and clearing restores the pinned list", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		const filter = await screen.findByTestId("log-flow-distillery-filter");
		await user.type(filter, "Glen");
		expect(pickerRowLabels()).toEqual(["Glenfiddich", "Glenmorangie"]);
		fireEvent.changeText(filter, "");
		expect(pickerRowLabels()).toEqual(EXPECTED_SCOTCH_ROWS);
	});

	test("3.2-COMP-003 [P0] one tap fills the field and dismisses the picker in the same transition", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(screen.getByLabelText("Ardbeg"));
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
		expect(screen.queryByTestId("log-flow-distillery-picker")).toBeNull();
	});

	test("3.2-COMP-004 [P0] the Other inline free-text input enforces the 80-char cap at its boundary", async () => {
		expect(copy.logDistilleryOtherOption).toBe("Other");
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(screen.getByLabelText(copy.logDistilleryOtherOption));
		const input = await screen.findByTestId("log-flow-distillery-other-input");
		fireEvent.changeText(input, "x".repeat(79));
		expect(input.props.value).toHaveLength(79);
		fireEvent.changeText(input, "x".repeat(80));
		expect(input.props.value).toHaveLength(80);
		fireEvent.changeText(input, "x".repeat(81));
		expect(input.props.value).toHaveLength(80);
	});

	test("3.2-COMP-005 [P0] type re-key visibly resets the picker selection and filter and announces once", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(screen.getByLabelText("Ardbeg"));
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
		await user.press(screen.getByLabelText(copy.logTypeRum));
		expect(screen.getByTestId("log-flow-distillery-field")).not.toHaveTextContent("Ardbeg");
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent(
			"Tap to choose — or skip",
		);
		expect(announce).toHaveBeenCalledWith(copy.logTypeDependentResetAnnouncement);
		for (const key of INTERNAL_TYPE_KEYS) {
			expect(screen.queryByText(key)).toBeNull();
			expect(screen.queryByLabelText(key)).toBeNull();
		}
	});

	test("3.2-COMP-006 [P1] Spirit Type `other` opens the picker with pins and the Other path, never a dead UI", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeOtherExpanded));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		expect(await screen.findByTestId("log-flow-distillery-picker")).toBeTruthy();
		expect(screen.getByLabelText(copy.logDistilleryOtherOption)).toBeTruthy();
		expect(screen.getByLabelText("FIXT Own Croft Distillery")).toBeTruthy();
		expect(screen.queryByTestId("loading-spinner")).toBeNull();
	});

	test("3.2-COMP-007 [P1] picker rows expose role, label, state, 44pt targets, and no internal IDs", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		const field = screen.getByTestId("log-flow-distillery-field");
		expect(field.props.accessible).toBe(true);
		expect(field.props.accessibilityRole).toBe("button");
		expect(field.props.accessibilityLabel).toBe(copy.logDistilleryLabel);
		const fieldStyle = StyleSheet.flatten(field.props.style);
		expect(Math.max(fieldStyle?.minHeight ?? 0, fieldStyle?.height ?? 0)).toBeGreaterThanOrEqual(
			44,
		);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(field);
		const picker = await screen.findByTestId("log-flow-distillery-picker");
		for (const row of within(picker).getAllByRole("button")) {
			expect(row.props.accessibilityLabel).toBeTruthy();
			expect(INTERNAL_TYPE_KEYS).not.toContain(row.props.accessibilityLabel);
		}
	});

	test("3.2-COMP-001b [P1] before any type selection the picker shows only pins and the Other path, never the full corpus", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		expect(await screen.findByTestId("log-flow-distillery-picker")).toBeTruthy();
		expect(pickerRowLabels()).toEqual([...OWN_PINS]);
		// a bundled-only Scotch row must not leak in before a type is chosen (B.2 boundary)
		expect(screen.queryByLabelText("Glenmorangie")).toBeNull();
		expect(screen.getByLabelText(copy.logDistilleryOtherOption)).toBeTruthy();
	});

	test("3.2-COMP-005b [P0] type deselect resets the picker selection, filter, and sheet and announces once", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		// re-spying the suite-shared native singleton re-adopts the earlier spy's recorded
		// calls (COMP-005 announced once); clear so this arm counts only its own transition.
		announce.mockClear();
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		const filter = await screen.findByTestId("log-flow-distillery-filter");
		fireEvent.changeText(filter, "Ard");
		await user.press(screen.getByLabelText("Ardbeg"));
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
		// single-select re-press deselects (ChipGroup toggle contract), exercising the
		// updateType(null) arm of R-3.2-01 that the re-key test cannot reach
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent(
			"Tap to choose — or skip",
		);
		expect(screen.queryByTestId("log-flow-distillery-picker")).toBeNull();
		expect(announce).toHaveBeenCalledTimes(1);
		expect(announce).toHaveBeenCalledWith(copy.logTypeDependentResetAnnouncement);
	});

	test("3.2-COMP-007b [P1] the Other row exposes a non-color selected state and every row honors the 44pt floor", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		const picker = await screen.findByTestId("log-flow-distillery-picker");
		for (const row of within(picker).getAllByRole("button")) {
			const style = StyleSheet.flatten(row.props.style);
			expect(Math.max(style?.minHeight ?? 0, style?.height ?? 0)).toBeGreaterThanOrEqual(44);
		}
		expect(screen.getByLabelText(copy.logDistilleryOtherOption).props.accessibilityState).toEqual({
			selected: false,
		});
		await user.press(screen.getByLabelText(copy.logDistilleryOtherOption));
		expect(screen.getByLabelText(copy.logDistilleryOtherOption).props.accessibilityState).toEqual({
			selected: true,
		});
	});

	test("3.2-INT-001 [P0] the composed picker journey remains hermetic across every network API", async () => {
		const descriptors = new Map(
			NETWORK_GLOBALS.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]),
		);
		const calls: string[] = [];
		const fail = (api: string): never => {
			calls.push(api);
			throw new Error(`Story 3.2 offline violation: ${api} invoked`);
		};
		Object.defineProperty(globalThis, "fetch", {
			configurable: true,
			writable: true,
			value: jest.fn(() => fail("fetch")),
		});
		Object.defineProperty(globalThis, "XMLHttpRequest", {
			configurable: true,
			writable: true,
			value: class FailXMLHttpRequest {
				constructor() {
					fail("XMLHttpRequest");
				}
			},
		});
		Object.defineProperty(globalThis, "WebSocket", {
			configurable: true,
			writable: true,
			value: class FailWebSocket {
				constructor() {
					fail("WebSocket");
				}
			},
		});

		try {
			__control.reset();
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			await user.press(screen.getByTestId("log-flow-distillery-field"));
			const filter = await screen.findByTestId("log-flow-distillery-filter");
			await user.type(filter, "Ard");
			await user.press(screen.getByLabelText("Ardbeg"));
			expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
			await user.press(screen.getByTestId("log-flow-distillery-field"));
			await user.press(screen.getByLabelText(copy.logDistilleryOtherOption));
			const input = await screen.findByTestId("log-flow-distillery-other-input");
			fireEvent.changeText(input, "FIXT Other Name");
			await user.press(screen.getByTestId("drill-in-header-exit"));
			expect(__control.calls).toContainEqual({ method: "back", args: [] });
			expect(screen.queryByTestId("loading-spinner")).toBeNull();
			expect(calls).toEqual([]);
		} finally {
			restoreGlobals(descriptors);
		}
	});
});
