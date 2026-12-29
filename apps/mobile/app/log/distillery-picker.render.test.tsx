import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import {
	act,
	cleanupAsync,
	fireEvent,
	render,
	screen,
	userEvent,
	within,
} from "@testing-library/react-native";
import {
	AccessibilityInfo,
	Alert,
	BackHandler,
	Keyboard,
	KeyboardAvoidingView,
	Platform,
	StyleSheet,
} from "react-native";

import {
	cancelAccessibilityFocus,
	type FocusOutcome,
	requestAccessibilityFocus,
} from "../../modules/project015-accessibility-focus/index.ts";
import { __control } from "../../src/__mocks__/expo-router.ts";
import distilleriesArtifact from "../../src/assets/data/distilleries.json";
import { announcementGapFor } from "../../src/log/announcement-serializer.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Heavy composed suites mount the full /log/new screen; the 5,000 ms default
// timed out under post-merge load on byte-identical trees (story 3.8 close).
jest.setTimeout(15000);

// Story 3.2 ATDD — page-local distillery picker (COMP-001..007 + INT-001; test-design-story-3-2
// Contract Pin-Down B). RED at the Story 3.2 baseline: /log/new renders only the renderless
// distilleryFilterKey seam; the picker field, bottom sheet, live filter, Other path, and the
// externalized copy keys below do not exist yet — every red names that missing contract.
// The own-record read seam is supplied virtually: pinning fixtures never touch a store (3.9
// owns writes); the seam module itself is proven in entry-distillery-read.atdd.test.ts.

// Mutable per-arm pin fixture (remediation wave 1, CR-3.2-04 arm needs a
// case-colliding pin); jest.mock factories may only close over mock-prefixed
// bindings.
let mockPinnedNames: readonly string[] = ["Glenfiddich", "FIXT Own Croft Distillery"];
jest.mock(
	"../../src/data/entry-distillery-read.ts",
	() => ({
		readOwnDistilleryNames: async () => [...mockPinnedNames],
	}),
	{ virtual: true },
);

jest.mock("../../modules/project015-accessibility-focus/index.ts", () => ({
	cancelAccessibilityFocus: jest.fn(),
	requestAccessibilityFocus: jest.fn(),
}));

const nativeReact = jest.requireActual<typeof import("react-native")>("react-native");
function focusTagFor(node: Parameters<typeof nativeReact.findNodeHandle>[0]): number {
	const id = (node as unknown as { props: { testID: string } }).props.testID;
	return id === "log-flow-distillery-overlay"
		? 8602
		: id === "log-flow-distillery-field"
			? 8601
			: 8699;
}
const copy = strings;
// ADV-3.4-02 (A11Y-3.4-01) test-side drain: paired announcements (sheet-open →
// reset enumeration) flush through the serializer only after the inter-utterance
// gap; fake-timer arms advance past the worst reachable pair chain.
const ANNOUNCE_DRAIN_MS =
	announcementGapFor(copy.logDistillerySheetOpenedAnnouncement) +
	announcementGapFor(copy.logTypeDependentResetAnnouncement);
function drainAnnouncements(): void {
	jest.advanceTimersByTime(ANNOUNCE_DRAIN_MS);
}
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
// Cross-type probe corpus (TR-3.2-01): every bundled name NOT typed "scotch" —
// pre-type, none of these may leak into the picker regardless of type filter.
const NON_SCOTCH_BUNDLED = [
	...new Set(
		distilleriesArtifact.distilleries
			.filter((record) => !record.types.includes("scotch"))
			.map(({ name }) => name),
	),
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

/**
 * FULL, unfiltered census of pickable row labels (pins + corpus rows; the Other
 * affordance row excluded). Remediation wave 1 (TR-3.2-01): the previous
 * whitelist filter against scotch+pins masked any cross-type leak — a projection
 * pass, not a census. This helper never filters against expectations, so any
 * leaked row fails the equality below by NAME.
 */
function pickerRowLabels(): string[] {
	const picker = screen.getByTestId("log-flow-distillery-picker");
	return within(picker)
		.getAllByRole("button")
		.map(({ props }) => props.accessibilityLabel as string | undefined)
		.filter(
			(label): label is string =>
				typeof label === "string" && label !== copy.logDistilleryOtherOption,
		);
}

// RNTL 13.3.3 applies iOS modal-sibling hiding even on Android. Use the
// installed RN Android contract instead: View's aria-hidden maps to
// no-hide-descendants; BaseViewManager excludes that entire native subtree.
// accessible=false / importantForAccessibility=no exclude no descendants, and
// accessibilityViewIsModal / accessibilityElementsHidden are iOS-only.
function excludedFromAndroidAccessibility(node: ReturnType<typeof screen.getByTestId>): boolean {
	for (let current: typeof node | null = node; current !== null; current = current.parent) {
		if (
			typeof current.type === "string" &&
			(current.props.importantForAccessibility === "no-hide-descendants" ||
				current.props["aria-hidden"] === true)
		) {
			return true;
		}
	}
	return false;
}

function resetFocusedCapture(): void {
	__control.reset();
	__control.focus("root");
}

beforeEach(() => {
	resetFocusedCapture();
	jest.mocked(requestAccessibilityFocus).mockReset().mockResolvedValue("action-accepted");
	jest.mocked(cancelAccessibilityFocus).mockReset().mockResolvedValue(undefined);
});

afterEach(async () => {
	await cleanupAsync();
	mockPinnedNames = [...OWN_PINS];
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

	test("3.2-COMP-002 [P0] type-to-filter narrows live PER KEYSTROKE and clearing restores the pinned list", async () => {
		const narrow = (needle: string) =>
			EXPECTED_SCOTCH_ROWS.filter((name) => name.toLowerCase().includes(needle.toLowerCase()));
		expect(SCOTCH_DISTILLERIES).toContain("Ardbeg");
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		const filter = await screen.findByTestId("log-flow-distillery-filter");
		// TR-3.2-02: progressive per-keystroke assertions (never one batched end
		// state) — a deferred/microtask narrowing would leave a stale intermediate
		// census and fail the step it missed BY NAME.
		for (const prefix of ["G", "Gl", "Gle"]) {
			await user.clear(filter);
			await user.type(filter, prefix);
			expect(pickerRowLabels()).toEqual(narrow(prefix));
		}
		await user.clear(filter);
		await user.type(filter, "Glen");
		expect(pickerRowLabels()).toEqual(["Glenfiddich", "Glenmorangie"]);
		await user.clear(filter);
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

	// 2026-10-21 device-defect fix — dismissal contract. On the AVD the sheet had
	// no exit at all except re-tapping the field: no scrim, and Android Back fell
	// through to the discard confirmation while the sheet was open.
	test("3.2-DEV-001 [P0] the scrim dismisses the sheet without selecting, exiting, or writing", async () => {
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		resetFocusedCapture();
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		const scrim = await screen.findByTestId("log-flow-distillery-scrim", {
			// The sheet carries `accessibilityViewIsModal`, so the scrim (its
			// sibling, by design) is outside the modal subtree and is hidden from
			// the accessibility tree. It is still a REAL pointer target — that is
			// the dismissal contract under test.
			includeHiddenElements: true,
		});
		// The dismissal surface names itself (never an unnamed button).
		expect(scrim.props.accessibilityLabel).toBe(copy.logDistillerySheetCloseLabel);
		await user.press(scrim);
		expect(screen.queryByTestId("log-flow-distillery-picker")).toBeNull();
		// Dismissal is not an exit and not a discard: no dialog, no navigation.
		expect(alertSpy).not.toHaveBeenCalled();
		expect(__control.calls).toEqual([]);
		// …and it selects nothing.
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent(
			copy.logDistilleryPlaceholder,
		);
	});

	test("3.2-DEV-002 [P0] Android Back closes the sheet first and never reaches the discard gate", async () => {
		const remove = jest.fn();
		const addSpy = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove });
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		resetFocusedCapture();
		const user = userEvent.setup();
		render(<LogNew />);
		// Dirty draft (a type is selected) so the exit gate WOULD prompt.
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await screen.findByTestId("log-flow-distillery-picker");
		const handler = addSpy.mock.calls.find(([event]) => event === "hardwareBackPress")?.[1] as
			| (() => boolean)
			| undefined;
		if (!handler) throw new Error("the hardware-back handler is missing");
		let consumed: boolean | undefined;
		await act(async () => {
			consumed = handler();
		});
		expect(consumed).toBe(true);
		expect(screen.queryByTestId("log-flow-distillery-picker")).toBeNull();
		expect(alertSpy).not.toHaveBeenCalled();
		expect(__control.calls).toEqual([]);
		// The sheet is closed, so a SECOND Back reaches the normal dirty gate.
		await act(async () => {
			consumed = handler();
		});
		expect(consumed).toBe(true);
		expect(alertSpy).toHaveBeenCalledTimes(1);
	});

	// 2026-10-21 device-defect fix — the custom-maker path was unreachable: the
	// Other input rendered at the very bottom of the scrolling row list, so it sat
	// below the whole corpus and (with the sheet over the verdict bar) under it.
	// It is hoisted above the rows now, so it is reachable on activation.
	test("3.2-DEV-003 [P0] the Other free-text input is pinned above the scrolling rows, not inside them", async () => {
		resetFocusedCapture();
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(await screen.findByLabelText(copy.logDistilleryOtherOption));
		const input = await screen.findByTestId("log-flow-distillery-other-input");
		const rows = screen.getByTestId("log-flow-distillery-rows");
		// Structural negative: the input is NOT a descendant of the scrolling list.
		expect(within(rows).queryByTestId("log-flow-distillery-other-input")).toBeNull();
		// …it is a sibling in the sheet, so it renders before the rows in tree order.
		const sheet = screen.getByTestId("log-flow-distillery-picker");
		const order = within(sheet)
			.getAllByTestId(/log-flow-distillery-(other-input|rows)/)
			.map((node) => node.props.testID as string);
		expect(order).toEqual(["log-flow-distillery-other-input", "log-flow-distillery-rows"]);
		await user.type(input, "FIXT Custom Maker");
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("FIXT Custom Maker");
	});

	test("3.2-DEV-004 [P0] the Other path owns exactly ONE free-form field: the custom-maker input replaces the filter (2026-11-04 defect fix)", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		const filter = await screen.findByTestId("log-flow-distillery-filter");
		await user.type(filter, "Glen");
		// Narrowing works before Other takes over the field slot…
		expect(pickerRowLabels()).toEqual(["Glenfiddich", "Glenmorangie"]);
		await user.press(screen.getByLabelText(copy.logDistilleryOtherOption));
		// …and then exactly one free-form input remains (never two stacked).
		expect(screen.queryByTestId("log-flow-distillery-filter")).toBeNull();
		expect(screen.getByTestId("log-flow-distillery-other-input")).toBeTruthy();
		// The stale filter no longer narrows the now-uncontrolled list.
		expect(pickerRowLabels()).toContain("Ardbeg");
		// The page cleared the filter state too: selecting a row and reopening
		// brings back an EMPTY filter over the full list.
		await user.press(screen.getByLabelText("Ardbeg"));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		expect((await screen.findByTestId("log-flow-distillery-filter")).props.value).toBe("");
		expect(pickerRowLabels()).toContain("Glenmorangie");
	});

	test("3.2-DEV-005 [P0] own pins differing only by case/whitespace collapse to one trimmed row, and blank pins never render (2026-11-04 defect fix)", async () => {
		mockPinnedNames = ["Ardbeg", "ardbeg ", "  ARDBEG", "FIXT Own Croft Distillery", "", "   "];
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await screen.findByLabelText("FIXT Own Croft Distillery");
		const rows = pickerRowLabels();
		// Exactly one Ardbeg row, first occurrence's casing, no bundled duplicate.
		expect(rows.filter((label) => label.toLowerCase() === "ardbeg")).toEqual(["Ardbeg"]);
		expect(rows).not.toContain("ardbeg ");
		expect(rows).not.toContain("  ARDBEG");
		// Every rendered label is trimmed (no invisible whitespace variants), and
		// blank/whitespace-only pins never become rows.
		expect(rows.every((label) => label === label.trim())).toBe(true);
		expect(rows.filter((label) => label.trim() === "")).toEqual([]);
	});

	test("3.2-DEV-006 [P0] a custom maker value is trimmed at the capture boundary (2026-11-04 defect fix)", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(await screen.findByLabelText(copy.logDistilleryOtherOption));
		const input = await screen.findByTestId("log-flow-distillery-other-input");
		await user.type(input, "  FIXT Custom Maker  ");
		// The SR label composes the SAME trimmed value (an untrimmed value would
		// surface its padding here verbatim), and the visible text is trimmed too.
		const field = screen.getByTestId("log-flow-distillery-field");
		expect(field.props.accessibilityLabel).toBe(
			`${copy.logDistilleryFieldLabel}: FIXT Custom Maker`,
		);
		expect(field).toHaveTextContent("FIXT Custom Maker");
	});

	test("3.2-DEV-007 [P0] activating Other seeds the custom field from the currently selected value instead of blanking it (2026-11-04 defect fix)", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(await screen.findByLabelText("Ardbeg"));
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(await screen.findByLabelText(copy.logDistilleryOtherOption));
		expect(screen.getByTestId("log-flow-distillery-other-input").props.value).toBe("Ardbeg");
		// The visible value survives the mode switch (never blanked).
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
	});

	test("3.2-DEV-008 [P0] first Spirit Type selection never discards an entered custom maker (2026-11-04 founder defect report)", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		// Enter the maker BEFORE choosing a Spirit Type (the form allows it).
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(await screen.findByLabelText(copy.logDistilleryOtherOption));
		const input = await screen.findByTestId("log-flow-distillery-other-input");
		await user.type(input, "Dingle");
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Dingle");
		// Leave the sheet, then choose the type the user had in mind.
		await user.press(
			screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
		);
		await user.press(screen.getByLabelText(copy.logTypeIrish));
		// The brand the user just typed must survive the first selection.
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Dingle");
		// Reopening the sheet keeps the Other path and its text editable.
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		expect(screen.getByTestId("log-flow-distillery-other-input").props.value).toBe("Dingle");
	});

	test("3.2-DEV-009 [P0] out-of-order happy path: expression, flavor, and custom maker entered BEFORE a Spirit Type all survive the first selection", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		// 1) Bottling first.
		await user.type(screen.getByTestId("log-flow-expression-input"), "Cask X");
		// 2) Flavor first.
		await user.press(screen.getByTestId("journal-palate-flavor-vanilla"));
		expect(screen.getByTestId("journal-palate-flavor-vanilla").props.accessibilityState).toEqual({
			selected: true,
		});
		// 3) Custom maker first (Other path).
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(await screen.findByLabelText(copy.logDistilleryOtherOption));
		const input = await screen.findByTestId("log-flow-distillery-other-input");
		await user.type(input, "Dingle");
		await user.press(
			screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
		);
		// 4) Only NOW choose the Spirit Type.
		await user.press(screen.getByLabelText(copy.logTypeIrish));
		// The first selection invalidates nothing: every entered value survives.
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Dingle");
		expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Cask X");
		expect(screen.getByTestId("journal-palate-flavor-vanilla").props.accessibilityState).toEqual({
			selected: true,
		});
	});

	test("3.2-DEV-010 [P0] the Other row toggles back to the filter field, and the typed custom text survives a round trip (2026-11-04 defect fix)", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(await screen.findByLabelText(copy.logDistilleryOtherOption));
		const input = await screen.findByTestId("log-flow-distillery-other-input");
		await user.type(input, "Dingle");
		// Toggling the selected Other row OFF restores the filter field — a
		// mis-tap never leaves the sheet without search.
		await user.press(screen.getByLabelText(copy.logDistilleryOtherOption));
		expect(screen.queryByTestId("log-flow-distillery-other-input")).toBeNull();
		expect(screen.getByTestId("log-flow-distillery-filter")).toBeTruthy();
		// Re-activating brings the typed custom text back (nothing destroyed).
		await user.press(screen.getByLabelText(copy.logDistilleryOtherOption));
		expect(screen.getByTestId("log-flow-distillery-other-input").props.value).toBe("Dingle");
	});

	test("3.2-COMP-004 [P0] the Other inline free-text input enforces the 80-char cap at its boundary", async () => {
		expect(copy.logDistilleryOtherOption).toBe("Other");
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(screen.getByLabelText(copy.logDistilleryOtherOption));
		const input = await screen.findByTestId("log-flow-distillery-other-input");
		await user.clear(input);
		await user.type(input, "x".repeat(79));
		expect(input.props.value).toHaveLength(79);
		await user.clear(input);
		await user.type(input, "x".repeat(80));
		expect(input.props.value).toHaveLength(80);
		await user.clear(input);
		await user.type(input, "x".repeat(81));
		expect(input.props.value).toHaveLength(80);
		// Callback-boundary witness: userEvent honors native maxLength and
		// cannot deliver an overlength onChangeText payload to the handler.
		fireEvent.changeText(input, "y".repeat(81));
		expect(input.props.value).toBe("y".repeat(80));
	});

	test("3.2-COMP-005 [P0] type re-key visibly resets the picker selection and filter and announces once", async () => {
		// ADV-3.4-02 (A11Y-3.4-01): this arm fires TWO announcements (sheet-open,
		// then the re-key reset) — under the serializer the second flushes after
		// the inter-utterance gap; fake timers drain it, order pinned (strengthened,
		// never weakened).
		jest.useFakeTimers();
		try {
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => {});
			// re-spying the suite-shared native singleton re-adopts earlier arms'
			// recorded calls; clear so this census counts only its own transitions
			// (house precedent: 3.2-COMP-005b).
			announce.mockClear();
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
			// sheet-open fired synchronously first; the reset enumeration is queued
			expect(announce).toHaveBeenNthCalledWith(1, copy.logDistillerySheetOpenedAnnouncement);
			drainAnnouncements();
			expect(announce).toHaveBeenCalledTimes(2);
			expect(announce).toHaveBeenNthCalledWith(2, copy.logTypeDependentResetAnnouncement);
			for (const key of INTERNAL_TYPE_KEYS) {
				expect(screen.queryByText(key)).toBeNull();
				expect(screen.queryByLabelText(key)).toBeNull();
			}
		} finally {
			jest.useRealTimers();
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

	// Story 8.6: assert the actual rendered platform targets in both dimensions.
	test.each<["android" | "ios", number]>([
		["android", 48],
		["ios", 44],
	])(
		"8.6-targets %s distillery opener and every picker row use the platform floor",
		async (platform, floor) => {
			jest.replaceProperty(Platform, "OS", platform);
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			const field = screen.getByTestId("log-flow-distillery-field");
			await user.press(field);
			const picker = await screen.findByTestId("log-flow-distillery-picker");
			const rows = within(picker).getAllByRole("button");
			expect(rows.length).toBeGreaterThan(1);
			for (const control of [field, ...rows]) {
				const style = StyleSheet.flatten(control.props.style);
				expect(style.minHeight).toBe(floor);
				expect(style.minWidth).toBe(floor);
			}
		},
	);

	test("3.2-COMP-007 [P1] picker rows expose role, label, state, 44pt targets, and no internal IDs", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		const field = screen.getByTestId("log-flow-distillery-field");
		expect(field.props.accessible).toBe(true);
		expect(field.props.accessibilityRole).toBe("button");
		// Remediation wave 1 (A11Y-3.2-02): section/field/filter/Other-input labels
		// are DISTINCT (the value re-pins below); the bare field carries its own key.
		expect(field.props.accessibilityLabel).toBe(copy.logDistilleryFieldLabel);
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
		// TR-3.2-01: FULL unfiltered row census (any stray row fails by name) —
		// plus a cross-type probe over every non-scotch bundled name below.
		expect(pickerRowLabels()).toEqual([...OWN_PINS]);
		// a bundled-only Scotch row must not leak in before a type is chosen (B.2 boundary)
		expect(screen.queryByLabelText("Glenmorangie")).toBeNull();
		expect(NON_SCOTCH_BUNDLED.length).toBeGreaterThan(0);
		for (const name of NON_SCOTCH_BUNDLED) {
			expect(screen.queryByLabelText(name)).toBeNull();
		}
		expect(screen.getByLabelText(copy.logDistilleryOtherOption)).toBeTruthy();
	});

	test("3.2-COMP-005b [P0] type deselect resets the picker selection, filter, and sheet and announces once", async () => {
		// ADV-3.4-02: the deselect reset enumeration is the second utterance of the
		// pair — fake timers drain the serializer gap; both copies, in order.
		jest.useFakeTimers();
		try {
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
			await user.clear(filter);
			await user.type(filter, "Ard");
			await user.press(screen.getByLabelText("Ardbeg"));
			expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
			// single-select re-press deselects (ChipGroup toggle contract), exercising the
			// updateType(null) arm of R-3.2-01 that the re-key test cannot reach
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent(
				"Tap to choose — or skip",
			);
			expect(screen.queryByTestId("log-flow-distillery-picker")).toBeNull();
			// wave 1 (A11Y-3.2-04): opening the sheet announces once, then the deselect
			// reset announces once — both through the same house channel, in order.
			expect(announce).toHaveBeenNthCalledWith(1, copy.logDistillerySheetOpenedAnnouncement);
			drainAnnouncements();
			expect(announce).toHaveBeenCalledTimes(2);
			expect(announce).toHaveBeenNthCalledWith(2, copy.logTypeDependentResetAnnouncement);
		} finally {
			jest.useRealTimers();
		}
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
			resetFocusedCapture();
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
			await user.clear(input);
			await user.type(input, "FIXT Other Name");
			// The open modal sheet traps SR focus (its accessibilityViewIsModal hides
			// the backdrop — the correct F-H semantics); the drill-in header exit
			// remains a sighted-tap target above the bottom-anchored sheet, so the
			// composed journey exercises that tap without SR-visibility filtering.
			// Story 3.8 (FR-10): the form is dirty — the exit gates the frozen
			// discard confirmation; Discard completes the exit over the sheet.
			const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
			// The exit remains a REAL sighted tap target (the modal sheet hides it
			// from SR only — never pointer-events), so the user-level press is the
			// honest shape for this composed journey.
			await user.press(screen.getByTestId("drill-in-header-exit", { includeHiddenElements: true }));
			expect(alertSpy).toHaveBeenCalledTimes(1);
			const discardButtons = (alertSpy.mock.calls[0]?.[2] ?? []) as Array<{
				text: string;
				onPress?: () => void;
			}>;
			const discardAction = discardButtons.find(
				(button) => button.text === copy.logDiscardDiscardAction,
			);
			expect(discardAction).toBeTruthy();
			discardAction?.onPress?.();
			expect(__control.calls).toContainEqual({ method: "back", args: [] });
			expect(screen.queryByTestId("loading-spinner")).toBeNull();
			expect(calls).toEqual([]);
		} finally {
			restoreGlobals(descriptors);
		}
	});

	test("3.2-COMP-001c [P1] the own-vs-bundled dedupe is case/trim-symmetric — 'ardbeg' pin absorbs bundled 'Ardbeg' (CR-3.2-04)", async () => {
		expect(SCOTCH_DISTILLERIES).toContain("Ardbeg");
		mockPinnedNames = ["ardbeg"];
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		expect(await screen.findByTestId("log-flow-distillery-picker")).toBeTruthy();
		const rows = pickerRowLabels();
		// exactly ONE row, pin wins, pin casing preserved; the bundled double is absorbed
		expect(rows.filter((label) => label.trim().toLowerCase() === "ardbeg")).toEqual(["ardbeg"]);
		expect(rows).not.toContain("Ardbeg");
		expect(rows[0]).toBe("ardbeg");
	});

	test("3.2-COMP-003b [P0] the field conveys the chosen value via the 3.1 read-mode label concat and exposes expanded state; opening announces (A11Y-3.2-01/04)", async () => {
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		const user = userEvent.setup();
		render(<LogNew />);
		expect(screen.getByTestId("log-flow-distillery-field").props.accessibilityState).toEqual({
			expanded: false,
		});
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await screen.findByTestId("log-flow-distillery-picker");
		// announce-on-open through the house channel (statically provable F-H arm)
		expect(announce).toHaveBeenCalledWith(copy.logDistillerySheetOpenedAnnouncement);
		// While the modal sheet is open its `accessibilityViewIsModal` hides the
		// backdrop from the SR tree (correct modal semantics — F-H); the view-model
		// expanded flip is still pinned beneath via the explicit hidden opt-in.
		expect(
			screen.getByTestId("log-flow-distillery-field", { includeHiddenElements: true }).props
				.accessibilityState,
		).toEqual({
			expanded: true,
		});
		await user.press(screen.getByLabelText("Ardbeg"));
		const field = screen.getByTestId("log-flow-distillery-field");
		// value conveyed IN the label (never hidden behind an unchanging one)
		expect(field.props.accessibilityLabel).toBe(`${copy.logDistilleryFieldLabel}: Ardbeg`);
		expect(field.props.accessibilityState).toEqual({ expanded: false });
		// focus-return target stays a stable, identified accessible field after dismiss
		expect(field.props.accessibilityRole).toBe("button");
		expect(field).toHaveTextContent("Ardbeg");
	});

	test.each([
		{ platform: "android", behavior: "height" },
		{ platform: "ios", behavior: "padding" },
	] as const)(
		"8.6-IME $platform keeps form, picker and pinned bar in one local $behavior viewport",
		async ({ platform, behavior }) => {
			jest.replaceProperty(Platform, "OS", platform);
			const view = render(<LogNew />);
			try {
				const viewport = screen.getByTestId("log-flow-keyboard-viewport");
				const avoiding = screen
					.UNSAFE_getAllByType(KeyboardAvoidingView)
					.find((node) => node.props.testID === "log-flow-keyboard-viewport");
				expect(avoiding?.props.behavior).toBe(behavior);
				expect(StyleSheet.flatten(viewport.props.style).flex).toBe(1);
				expect(within(viewport).queryByTestId("drill-in-header")).toBeNull();
				const scroll = within(viewport).getByTestId("log-flow-scroll");
				expect(StyleSheet.flatten(scroll.props.style).flex).toBe(1);
				const bar = within(viewport).getByTestId("log-flow-verdict-bar");
				expect(StyleSheet.flatten(bar.props.style).flex).toBeUndefined();
				expect(within(scroll).queryByTestId("log-flow-verdict-bar")).toBeNull();
				fireEvent.press(screen.getByTestId("log-flow-distillery-field"));
				expect(within(viewport).getByTestId("log-flow-distillery-overlay")).toBeTruthy();
				expect(within(bar).queryByTestId("log-flow-distillery-overlay")).toBeNull();
			} finally {
				await view.unmountAsync();
			}
		},
	);

	test("8.6-IME Android measured viewport handles floating-to-docked overlap and restores on hide with listener cleanup", async () => {
		jest.replaceProperty(Platform, "OS", "android");
		type Listener = Parameters<typeof Keyboard.addListener>[1];
		const subscriptions: {
			event: string;
			listener: Listener;
			remove: jest.SpiedFunction<() => void>;
		}[] = [];
		const addListener = Keyboard.addListener.bind(Keyboard);
		jest.spyOn(Keyboard, "addListener").mockImplementation((event, listener) => {
			const subscription = addListener(event, listener);
			subscriptions.push({ event, listener, remove: jest.spyOn(subscription, "remove") });
			return subscription;
		});
		const view = render(<LogNew />);
		try {
			const viewport = screen.getByTestId("log-flow-keyboard-viewport");
			await act(async () => {
				await viewport.props.onLayout({
					persist: jest.fn(),
					nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 800 } },
				});
			});
			fireEvent(screen.getByTestId("log-flow-expression-input"), "focus");
			const emit = async (event: string, screenY: number) => {
				await act(async () => {
					for (const subscription of subscriptions.filter((item) => item.event === event)) {
						subscription.listener({
							duration: 0,
							easing: "keyboard",
							endCoordinates: { screenX: 0, screenY, width: 400, height: 800 - screenY },
						});
					}
				});
			};
			expect(subscriptions.filter((item) => item.event === "keyboardDidShow")).toHaveLength(1);
			await emit("keyboardDidShow", 800); // Zero-overlap floating model.
			expect(
				StyleSheet.flatten(screen.getByTestId("log-flow-keyboard-viewport").props.style).flex,
			).toBe(1);
			await emit("keyboardDidShow", 500); // Same focused field, now docked.
			expect(
				StyleSheet.flatten(screen.getByTestId("log-flow-keyboard-viewport").props.style),
			).toMatchObject({ height: 500, flex: 0 });
			expect(
				within(screen.getByTestId("log-flow-keyboard-viewport")).getByTestId(
					"log-flow-verdict-bar",
				),
			).toBeTruthy();
			await emit("keyboardDidHide", 800);
			const restored = StyleSheet.flatten(
				screen.getByTestId("log-flow-keyboard-viewport").props.style,
			);
			expect(restored.flex).toBe(1);
			expect(restored.height).toBeUndefined();
		} finally {
			await view.unmountAsync();
		}
		for (const subscription of subscriptions) expect(subscription.remove).toHaveBeenCalledTimes(1);
	});

	test.each([
		{ platform: "ios", keyboardBehavior: "padding" },
		{ platform: "android", keyboardBehavior: undefined },
	] as const)(
		"3.2-COMP-004b [P1] the sheet is modal, scroll-bounded, and keyboard-avoiding (CR-3.2-02 / A11Y-3.2-04 static arms)",
		async ({ platform, keyboardBehavior }) => {
			jest.replaceProperty(Platform, "OS", platform);
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByTestId("log-flow-distillery-field"));
			const picker = await screen.findByTestId("log-flow-distillery-picker");
			// A11Y-3.2-04 static: the sheet container carries modal semantics
			expect(picker.props.accessibilityViewIsModal).toBe(true);
			// CR-3.2-02: the sheet renders inside KeyboardAvoidingView (iOS padding)…
			const avoiding = screen
				.UNSAFE_getAllByType(KeyboardAvoidingView)
				.find((node) => node.props.testID === "log-flow-distillery-picker");
			expect(avoiding?.props.behavior).toBe(keyboardBehavior);
			// …and the row territory is a bounded ScrollView (row overflow scrolls)
			const rowsList = screen.getByTestId("log-flow-distillery-rows");
			const rowsStyle = StyleSheet.flatten(rowsList.props.style);
			expect(typeof rowsStyle?.maxHeight).toBe("number");
			expect(rowsStyle?.maxHeight).toBeGreaterThan(0);
		},
	);

	test("3.2-COMP-007c [P1] section/field/filter/Other-input labels are four DISTINCT keys and corpus rows expose a non-color selected state (A11Y-3.2-01/02, CR-3.2-03)", async () => {
		// copy-level distinction first (never one shared key across controls)
		expect(
			new Set([
				copy.logDistilleryLabel,
				copy.logDistilleryFieldLabel,
				copy.logDistilleryFilterLabel,
				copy.logDistilleryOtherInputLabel,
			]).size,
		).toBe(4);
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await screen.findByTestId("log-flow-distillery-picker");
		// rendered control labels pin the four distinct keys
		expect(screen.getByTestId("log-flow-distillery-filter").props.accessibilityLabel).toBe(
			copy.logDistilleryFilterLabel,
		);
		await user.press(screen.getByLabelText(copy.logDistilleryOtherOption));
		expect(screen.getByTestId("log-flow-distillery-other-input").props.accessibilityLabel).toBe(
			copy.logDistilleryOtherInputLabel,
		);
		// field label is the bare field key while the Other path owns the value…
		// (the open modal sheet SR-covers the backdrop — F-H correct — so the
		// beneath-the-modal label pin takes the explicit hidden opt-in)
		expect(
			screen.getByTestId("log-flow-distillery-field", { includeHiddenElements: true }).props
				.accessibilityLabel,
		).toBe(copy.logDistilleryFieldLabel);
		// …and a corpus-row selection owns the value + row selected state on reopen
		await user.press(screen.getByLabelText("Ardbeg"));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		expect(screen.getByLabelText("Ardbeg").props.accessibilityState).toEqual({ selected: true });
		expect(screen.getByLabelText("Glenmorangie").props.accessibilityState).toEqual({
			selected: false,
		});
		expect(screen.getByLabelText(copy.logDistilleryOtherOption).props.accessibilityState).toEqual({
			selected: false,
		});
	});

	test("3.2-DEV-011 [P0] closing the sheet takes its keyboard with it — no orphaned IME over the save bar (2026-11-12 device defect)", async () => {
		const dismissSpy = jest.spyOn(Keyboard, "dismiss");
		const user = userEvent.setup();
		render(<LogNew />);
		const openOtherPath = async () => {
			await user.press(screen.getByTestId("log-flow-distillery-field"));
			// Dismissing the sheet keeps the Other path armed, so only activate it
			// when the custom field is not already the sheet's free-form input.
			if (screen.queryByTestId("log-flow-distillery-other-input") === null) {
				await user.press(await screen.findByLabelText(copy.logDistilleryOtherOption));
			}
			await user.type(await screen.findByTestId("log-flow-distillery-other-input"), "Dingle");
			dismissSpy.mockClear();
		};
		// Scrim dismissal — the reported path: the input unmounts, so the IME must too
		// (a lingering keyboard covered the pinned verdict bar and swallowed the save tap).
		await openOtherPath();
		await user.press(
			screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
		);
		expect(dismissSpy).toHaveBeenCalledTimes(1);
		// Row selection closes the same sheet and clears the Other path with it.
		await openOtherPath();
		await user.press(screen.getByLabelText("Glenfiddich"));
		expect(dismissSpy).toHaveBeenCalledTimes(1);
		// Re-tapping the Other row leaves the custom path (its input unmounts).
		await openOtherPath();
		await user.press(screen.getByLabelText(copy.logDistilleryOtherOption));
		expect(dismissSpy).toHaveBeenCalledTimes(1);
	});

	// AC2/A2 native regression: TalkBack moved from Other to the underlying
	// spirit heading. Check every native descendant in all three background
	// regions, not only the form or a platform-blind RNTL modal query.
	test.each(
		["drill-in-header", "log-flow-scroll", "log-flow-verdict-bar"].flatMap((regionId) =>
			(["filter", "other"] as const).map((mode) => ({ regionId, mode })),
		),
	)(
		"8.6-A2 Android hides every background descendant in $regionId ($mode) while keeping the picker exposed",
		async ({ regionId, mode }) => {
			jest.replaceProperty(Platform, "OS", "android");
			const user = userEvent.setup();
			render(<LogNew />);
			expect(excludedFromAndroidAccessibility(screen.getByTestId(regionId))).toBe(false);
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			await user.press(screen.getByTestId("log-flow-distillery-field"));
			if (mode === "other") {
				await user.press(screen.getByRole("button", { name: copy.logDistilleryOtherOption }));
			}
			const picker = screen.getByTestId("log-flow-distillery-picker");
			const pickerControls = [
				picker,
				screen.getByLabelText(
					mode === "other" ? copy.logDistilleryOtherInputLabel : copy.logDistilleryFilterLabel,
				),
				...within(picker).getAllByRole("button"),
			];
			expect(pickerControls.length).toBeGreaterThan(3);
			expect(pickerControls.map(excludedFromAndroidAccessibility)).not.toContain(true);
			const background = screen.getByTestId(regionId, { includeHiddenElements: true });
			const nativeDescendants = background.findAll((node) => typeof node.type === "string");
			expect(nativeDescendants.length).toBeGreaterThan(1);
			expect(
				nativeDescendants
					.filter((node) => !excludedFromAndroidAccessibility(node))
					.map((node) => ({
						testID: node.props.testID,
						label: node.props.accessibilityLabel,
						role: node.props.accessibilityRole,
					})),
			).toEqual([]);
		},
	);

	// Native layout model: exercises Capture's real owner and identities while
	// holding native removal independently from React. This does not execute Kotlin.
	test.each(["scrim", "hardware-back", "changed-selection", "same-selection"] as const)(
		"8.6-C15 %s binds the real removed picker and opener before the sole eligible action",
		async (closePath) => {
			jest.replaceProperty(Platform, "OS", "android");
			mockPinnedNames = ["Example House", "Example Grove"];
			const addBack = jest
				.spyOn(BackHandler, "addEventListener")
				.mockReturnValue({ remove: jest.fn() });
			jest.spyOn(nativeReact, "findNodeHandle").mockImplementation((node) => {
				const id = (node as unknown as { props: { testID: string } }).props.testID;
				if (id === "log-flow-distillery-field") return 8601;
				if (id === "log-flow-distillery-overlay") return 8602;
				return 8699; // RN also resolves passive Type feedback; it is not this focus owner.
			});
			const view = render(<LogNew />);
			let layout: (() => void) | null = null;
			let settle: ((outcome: FocusOutcome) => void) | undefined;
			let attached = true;
			let actions = 0;
			try {
				if (closePath === "same-selection") {
					fireEvent.press(screen.getByTestId("log-flow-distillery-field"));
					fireEvent.press(await screen.findByRole("button", { name: "Example House" }));
					await act(async () => {});
				}
				fireEvent.press(screen.getByTestId("log-flow-distillery-field"));
				const opener = screen.getByTestId("log-flow-distillery-field", {
					includeHiddenElements: true,
				});
				const previousLabel = opener.props.accessibilityLabel;
				const overlay = screen.getByTestId("log-flow-distillery-overlay");
				expect(overlay.props.collapsable).toBe(false);
				jest
					.mocked(requestAccessibilityFocus)
					.mockClear()
					.mockImplementation((tag, _id, pickerTag) => {
						expect(tag).toBe(8601);
						expect(pickerTag).toBe(8602);
						return new Promise<FocusOutcome>((resolve) => {
							settle = resolve;
							layout = () => {
								if (attached) return;
								actions += 1;
								layout = null;
								resolve("action-accepted");
							};
						});
					});
				switch (closePath) {
					case "scrim":
						fireEvent.press(
							screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
						);
						break;
					case "hardware-back": {
						const handler = addBack.mock.calls.find(
							([event]) => event === "hardwareBackPress",
						)?.[1];
						if (!handler) throw new Error("Missing Capture Back owner");
						await act(async () => {
							expect(handler({ type: "hardwareBackPress", timeStamp: 0 })).toBe(true);
						});
						break;
					}
					default:
						fireEvent.press(await screen.findByRole("button", { name: "Example House" }));
				}
				await act(async () => {});
				expect(requestAccessibilityFocus).toHaveBeenCalledTimes(1);
				expect(jest.mocked(requestAccessibilityFocus).mock.calls[0]?.[2]).toBe(8602);
				expect(screen.queryByTestId("log-flow-distillery-overlay")).toBeNull();
				if (closePath !== "changed-selection")
					expect(screen.getByTestId("log-flow-distillery-field").props.accessibilityLabel).toBe(
						previousLabel,
					);
				else
					expect(screen.getByTestId("log-flow-distillery-field").props.accessibilityLabel).toBe(
						`${copy.logDistilleryFieldLabel}: Example House`,
					);
				const fireLayout = () => {
					if (layout) layout();
				};
				await act(async () => fireLayout());
				expect(actions).toBe(0); // React closing alone cannot admit the action.
				attached = false;
				await act(async () => fireLayout());
				expect(actions).toBe(1);
				await act(async () => fireLayout());
				expect(actions).toBe(1);
				expect(__control.calls).toEqual([]);
			} finally {
				layout = null;
				await act(async () => settle?.("cancelled"));
				await view.unmountAsync();
			}
		},
	);

	test.each([
		"target-not-ready",
		"target-missing",
		"accessibility-inactive",
		"native-unavailable",
		"native-error",
		"action-rejected",
	] as const)(
		"8.6-C15 consumes terminal %s by invalidating that request without retry or speech",
		async (outcome) => {
			jest.replaceProperty(Platform, "OS", "android");
			jest
				.spyOn(nativeReact, "findNodeHandle")
				.mockImplementation((node) =>
					(node as unknown as { props: { testID: string } }).props.testID ===
					"log-flow-distillery-overlay"
						? 8602
						: 8601,
				);
			jest.mocked(requestAccessibilityFocus).mockResolvedValueOnce(outcome);
			const view = render(<LogNew />);
			try {
				fireEvent.press(screen.getByTestId("log-flow-distillery-field"));
				const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
				announce.mockClear();
				fireEvent.press(
					screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
				);
				await act(async () => {});
				const id = jest.mocked(requestAccessibilityFocus).mock.calls[0]?.[1];
				expect(cancelAccessibilityFocus).toHaveBeenCalledWith(id);
				expect(requestAccessibilityFocus).toHaveBeenCalledTimes(1);
				expect(announce).not.toHaveBeenCalled();
			} finally {
				await view.unmountAsync();
			}
		},
	);

	test.each(["scrim", "selection", "hardware-back"] as const)(
		"8.6-A2 Android %s restores background accessibility and returns focus to the opener after closing",
		async (closePath) => {
			jest.replaceProperty(Platform, "OS", "android");
			const addBack = jest
				.spyOn(BackHandler, "addEventListener")
				.mockReturnValue({ remove: jest.fn() });
			const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
			const dismissKeyboard = jest.spyOn(Keyboard, "dismiss");
			const focus = jest.mocked(requestAccessibilityFocus);
			const findHandle = jest.spyOn(nativeReact, "findNodeHandle").mockImplementation(focusTagFor);
			const user = userEvent.setup();
			render(<LogNew />);
			// RN 0.86's Jest View mock binds refs to its class instance, not the
			// createNodeMock child host. Capture that actual opener ref target.
			const openerHandle = screen.getByTestId("log-flow-distillery-field").parent?.instance;
			expect(Boolean(openerHandle)).toBe(true);
			expect(openerHandle.props.testID).toBe("log-flow-distillery-field");
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			await user.press(screen.getByTestId("log-flow-distillery-field"));
			await user.press(screen.getByRole("button", { name: copy.logDistilleryOtherOption }));
			await user.type(screen.getByLabelText(copy.logDistilleryOtherInputLabel), "Kestrel Works");
			focus.mockClear();
			const focusStates: { pickerClosed: boolean; backgroundRestored: boolean }[] = [];
			focus.mockImplementation(() => {
				focusStates.push({
					pickerClosed:
						screen.queryByTestId("log-flow-distillery-picker", { includeHiddenElements: true }) ===
						null,
					backgroundRestored: ["drill-in-header", "log-flow-scroll", "log-flow-verdict-bar"].every(
						(id) =>
							!excludedFromAndroidAccessibility(
								screen.getByTestId(id, { includeHiddenElements: true }),
							),
					),
				});
				return Promise.resolve("action-accepted");
			});
			dismissKeyboard.mockClear();
			switch (closePath) {
				case "scrim":
					await user.press(
						screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
					);
					break;
				case "selection":
					await user.press(screen.getByRole("button", { name: "Glenfiddich" }));
					break;
				case "hardware-back": {
					const handler = addBack.mock.calls.find(([event]) => event === "hardwareBackPress")?.[1];
					if (!handler) throw new Error("8.6-A2 hardware-back handler missing");
					await act(async () => {
						expect(handler({ type: "hardwareBackPress", timeStamp: 0 })).toBe(true);
					});
					break;
				}
			}
			expect(
				screen.queryByTestId("log-flow-distillery-picker", { includeHiddenElements: true }),
			).toBeNull();
			for (const regionId of ["drill-in-header", "log-flow-scroll", "log-flow-verdict-bar"]) {
				expect(excludedFromAndroidAccessibility(screen.getByTestId(regionId))).toBe(false);
			}
			expect(screen.getByRole("button", { name: copy.logDiscardEntryActionLabel })).toBeTruthy();
			expect(screen.getByText(copy.logTypeLabel)).toBeTruthy();
			expect(
				within(screen.getByTestId("log-flow-verdict-bar")).getAllByRole("button"),
			).toHaveLength(4);
			expect(screen.getByTestId("log-flow-distillery-field").props.accessibilityState).toEqual({
				expanded: false,
			});
			expect(dismissKeyboard).toHaveBeenCalledTimes(1);
			expect(alert).not.toHaveBeenCalled();
			expect(__control.calls).toEqual([]);
			expect(focus).toHaveBeenCalledTimes(1);
			// Scalar identity avoids serializing a cyclic Fiber tree on failure.
			expect(
				findHandle.mock.calls
					.filter(([node]) => focusTagFor(node) === 8601)
					.map(([node]) => node === openerHandle),
			).toEqual([true]);
			expect(findHandle.mock.calls.filter(([node]) => focusTagFor(node) === 8602)).toHaveLength(1);
			expect(focus.mock.calls[0]?.[2]).toBe(8602);
			expect(focus.mock.calls[0]?.[0]).toBe(8601);
			expect(screen.getByTestId("log-flow-distillery-field").props.accessibilityLabel).toBe(
				`${copy.logDistilleryFieldLabel}: ${closePath === "selection" ? "Glenfiddich" : "Kestrel Works"}`,
			);
			expect(focus).toHaveBeenCalledTimes(1);
			expect(focusStates).toEqual([{ pickerClosed: true, backgroundRestored: true }]);
		},
	);

	test.each(["blur", "unmount"] as const)(
		"8.6-A2 skips dismissal dispatch when %s precedes the closing effect",
		async (interrupt) => {
			jest.replaceProperty(Platform, "OS", "android");
			const findHandle = jest.spyOn(nativeReact, "findNodeHandle").mockImplementation(focusTagFor);
			const user = userEvent.setup();
			const view = render(<LogNew />);
			expect(requestAccessibilityFocus).not.toHaveBeenCalled();
			await user.press(screen.getByTestId("log-flow-distillery-field"));
			const scrim = screen.getByTestId("log-flow-distillery-scrim", {
				includeHiddenElements: true,
			});
			if (interrupt === "blur") {
				await act(async () => __control.focus(null));
				fireEvent.press(scrim);
			} else {
				// Unmount in the same React batch, before a closing effect can dispatch.
				await act(async () => {
					fireEvent.press(scrim);
					await view.unmountAsync();
				});
			}
			expect(findHandle.mock.calls.filter(([node]) => focusTagFor(node) === 8601)).toHaveLength(0);
			expect(findHandle.mock.calls.filter(([node]) => focusTagFor(node) === 8602)).toHaveLength(
				interrupt === "unmount" ? 1 : 0,
			);
			expect(requestAccessibilityFocus).not.toHaveBeenCalled();
		},
	);

	// These deferred bridge responses prove lifecycle cancellation intent and request
	// identity, not Kotlin callback removal, single settlement or TalkBack arbitration.
	test.each(["reopen", "blur", "unmount"] as const)(
		"8.6-A2 %s cancels an already-dispatched opener request",
		async (interrupt) => {
			jest.replaceProperty(Platform, "OS", "android");
			jest.spyOn(nativeReact, "findNodeHandle").mockImplementation(focusTagFor);
			let settle: (value: FocusOutcome) => void = () => {};
			const pending = new Promise<FocusOutcome>((resolve) => {
				settle = resolve;
			});
			jest.mocked(requestAccessibilityFocus).mockReturnValueOnce(pending);
			const view = render(<LogNew />);
			try {
				fireEvent.press(screen.getByTestId("log-flow-distillery-field"));
				fireEvent.press(
					screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
				);
				expect(requestAccessibilityFocus).toHaveBeenCalledTimes(1);
				const id = jest.mocked(requestAccessibilityFocus).mock.calls[0]?.[1];
				expect(Number.isSafeInteger(id)).toBe(true);
				expect(cancelAccessibilityFocus).not.toHaveBeenCalled();
				if (interrupt === "reopen") {
					fireEvent.press(screen.getByTestId("log-flow-distillery-field"));
					expect(screen.getByTestId("log-flow-distillery-picker")).toBeTruthy();
				} else if (interrupt === "blur") {
					await act(async () => __control.focus(null));
				} else {
					await view.unmountAsync();
				}
				expect(cancelAccessibilityFocus).toHaveBeenCalledTimes(1);
				expect(cancelAccessibilityFocus).toHaveBeenCalledWith(id);
				const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
				announce.mockClear();
				await act(async () => settle("cancelled"));
				expect(announce).not.toHaveBeenCalled();
				expect(requestAccessibilityFocus).toHaveBeenCalledTimes(1);
				expect(__control.calls).toEqual([]);
			} finally {
				await act(async () => {
					settle("cancelled");
					await pending;
				});
				await view.unmountAsync();
			}
		},
	);

	test("8.6-A2 close/reopen/close cancels the old identity and retains the new live request", async () => {
		jest.replaceProperty(Platform, "OS", "android");
		jest.spyOn(nativeReact, "findNodeHandle").mockImplementation(focusTagFor);
		const resolvers: ((value: FocusOutcome) => void)[] = [];
		jest
			.mocked(requestAccessibilityFocus)
			.mockImplementation(() => new Promise<FocusOutcome>((resolve) => resolvers.push(resolve)));
		const view = render(<LogNew />);
		const close = () =>
			fireEvent.press(
				screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
			);
		try {
			fireEvent.press(screen.getByTestId("log-flow-distillery-field"));
			close();
			const oldId = jest.mocked(requestAccessibilityFocus).mock.calls[0]?.[1];
			fireEvent.press(screen.getByTestId("log-flow-distillery-field"));
			expect(cancelAccessibilityFocus).toHaveBeenCalledWith(oldId);
			close();
			const newId = jest.mocked(requestAccessibilityFocus).mock.calls[1]?.[1];
			expect(typeof newId === "number" && typeof oldId === "number" && newId > oldId).toBe(true);
			// An obsolete response must not clear the newer pending identity.
			await act(async () => resolvers[0]?.("cancelled"));
			expect(cancelAccessibilityFocus).toHaveBeenCalledTimes(1);
			expect(requestAccessibilityFocus).toHaveBeenCalledTimes(2);
			const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
			announce.mockClear();
			await view.unmountAsync();
			expect(cancelAccessibilityFocus).toHaveBeenCalledTimes(2);
			expect(cancelAccessibilityFocus).toHaveBeenNthCalledWith(2, newId);
			await act(async () => resolvers[1]?.("action-accepted"));
			expect(announce).not.toHaveBeenCalled();
			expect(__control.calls).toEqual([]);
		} finally {
			await act(async () => {
				for (const resolve of resolvers) resolve("cancelled");
			});
			await view.unmountAsync();
		}
	});

	test.each([null, 0, -1, 1.5])(
		"8.6-A2 rejects invalid current opener tag %s without a native action",
		async (tag) => {
			jest.replaceProperty(Platform, "OS", "android");
			const findHandle = jest
				.spyOn(nativeReact, "findNodeHandle")
				.mockImplementation((node) => (focusTagFor(node) === 8602 ? 8602 : tag));
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByTestId("log-flow-distillery-field"));
			fireEvent.press(
				screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
			);
			expect(findHandle.mock.calls.filter(([node]) => focusTagFor(node) === 8601)).toHaveLength(1);
			expect(findHandle.mock.calls.filter(([node]) => focusTagFor(node) === 8602)).toHaveLength(1);
			expect(requestAccessibilityFocus).not.toHaveBeenCalled();
		},
	);

	test.each(["already-focused", "rejected"] as const)(
		"8.6-A2 ignores a late %s outcome after reopening without duplicate action or speech",
		async (outcome) => {
			jest.replaceProperty(Platform, "OS", "android");
			const findHandle = jest.spyOn(nativeReact, "findNodeHandle").mockImplementation(focusTagFor);
			let resolve: (value: FocusOutcome) => void = () => {};
			let reject: (reason: Error) => void = () => {};
			const pending = new Promise<FocusOutcome>((yes, no) => {
				resolve = yes;
				reject = no;
			});
			jest.mocked(requestAccessibilityFocus).mockReturnValueOnce(pending);
			try {
				const user = userEvent.setup();
				render(<LogNew />);
				await user.press(screen.getByTestId("log-flow-distillery-field"));
				// The closing effect resolves the live tag, not the tag from opening.
				findHandle.mockImplementation((node) => (focusTagFor(node) === 8602 ? 8602 : 8603));
				fireEvent.press(
					screen.getByTestId("log-flow-distillery-scrim", { includeHiddenElements: true }),
				);
				expect(requestAccessibilityFocus).toHaveBeenCalledWith(8603, expect.any(Number), 8602);
				fireEvent.press(screen.getByTestId("log-flow-distillery-field"));
				const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
				announce.mockClear();
				await act(async () => {
					if (outcome === "rejected") reject(new Error("obsolete native response"));
					else resolve("already-focused");
				});
				expect(requestAccessibilityFocus).toHaveBeenCalledTimes(1);
				expect(announce).not.toHaveBeenCalled();
				expect(screen.getByTestId("log-flow-distillery-picker")).toBeTruthy();
				expect(__control.calls).toEqual([]);
			} finally {
				resolve("already-focused");
				await pending.catch(() => undefined);
			}
		},
	);

	test.each(["ios", "web"] as const)(
		"8.6-A2 %s retains the existing picker and close behavior",
		async (platform) => {
			jest.replaceProperty(Platform, "OS", platform);
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByTestId("log-flow-distillery-field"));
			expect(screen.getByTestId("log-flow-distillery-picker").props.accessibilityViewIsModal).toBe(
				true,
			);
			await user.press(screen.getByRole("button", { name: "Glenfiddich" }));
			expect(screen.queryByTestId("log-flow-distillery-picker")).toBeNull();
			expect(
				screen.getByRole("button", { name: `${copy.logDistilleryFieldLabel}: Glenfiddich` }),
			).toBeTruthy();
			expect(screen.getByRole("button", { name: copy.logDiscardEntryActionLabel })).toBeTruthy();
			expect(
				within(screen.getByTestId("log-flow-verdict-bar")).getAllByRole("button"),
			).toHaveLength(4);
			expect(requestAccessibilityFocus).not.toHaveBeenCalled();
			expect(cancelAccessibilityFocus).not.toHaveBeenCalled();
		},
	);
});
