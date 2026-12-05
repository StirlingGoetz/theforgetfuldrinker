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
import { AccessibilityInfo, Alert, Keyboard, Platform, StyleSheet } from "react-native";

import { __control } from "../../src/__mocks__/expo-router.ts";
import distilleriesArtifact from "../../src/assets/data/distilleries.json";
import { announcementGapFor } from "../../src/log/announcement-serializer.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Heavy composed suites mount the full /log/new screen; the 5,000 ms default
// timed out under post-merge load on byte-identical trees (story 3.8 close).
jest.setTimeout(15000);

// Story 3.3 ATDD — page-local expression field with own-catalog autocomplete
// (3.3-COMP-001..007 + 3.3-INT-001; test-design-story-3-3 Contract Pin-Down B).
// RED at the Story 3.3 baseline: /log/new ends at the shipped 3.2 distillery field —
// the expression input, its autocomplete row, and the logExpression* copy keys do not
// exist yet, so every red names that missing contract. The own-catalog read seam is
// supplied virtually (suggestion fixtures never touch a store — 3.9 owns writes);
// the seam module itself is proven in entry-expression-read.atdd.test.ts.
// Dedupe/order contract: distinct non-blank own expressions in FIRST-SEEN order
// (test-design-story-3-3 Pin-Down A.2); no recency ordering is pinned by any
// authoritative spec.

// Mutable per-arm catalog fixture (empty-catalog and no-match arms need their own
// census); jest.mock factories may only close over mock-prefixed bindings.
let mockOwnExpressions: readonly string[] = ["12 Year Old", "18 Year Old", "Cask Strength 59.1"];
jest.mock(
	"../../src/data/entry-expression-read.ts",
	() => ({
		readOwnExpressions: async () => [...mockOwnExpressions],
	}),
	{ virtual: true },
);

const copy = strings;
// ADV-3.4-02 (A11Y-3.4-01) test-side drain: a first-appearance utterance arms
// the serializer's inter-utterance gap; fake-timer arms advance past the worst
// reachable pair chain so a following reset enumeration still flushes.
const ANNOUNCE_DRAIN_MS =
	announcementGapFor(copy.logExpressionSuggestionsAnnouncement) +
	announcementGapFor(copy.logTypeDependentResetAnnouncement);
function drainAnnouncements(): void {
	jest.advanceTimersByTime(ANNOUNCE_DRAIN_MS);
}
const OWN_EXPRESSIONS = ["12 Year Old", "18 Year Old", "Cask Strength 59.1"] as const;
const EMPTY_CATALOG: readonly string[] = [];
const BUNDLED_DISTILLERY_NAMES = [
	...new Set(distilleriesArtifact.distilleries.map(({ name }) => name)),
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

/**
 * FULL, unfiltered census of suggestion row labels (own-catalog rows only). Never
 * filters against expectations — any leaked foreign row fails the equality by NAME.
 */
function suggestionRowLabels(): string[] {
	const row = screen.getByTestId("log-flow-expression-suggestions");
	return within(row)
		.getAllByRole("button")
		.map(({ props }) => props.accessibilityLabel as string | undefined)
		.filter((label): label is string => typeof label === "string");
}

/** Flush the focus-landing seam read so absence arms are deterministic, not racy. */
async function flushSeamRead(): Promise<void> {
	await act(async () => {});
}

// Serialized-tree helpers for the in-flow placement regression (3.3-DEV-002).
// RNTL has no native layout: this proves SOURCE structure only — the suggestion
// row is a normal-flow sibling above the pinned verdict bar, never an
// absolutely-positioned bottom overlay. Native geometry/AT stay device evidence.
interface SerializedNode {
	readonly type?: string;
	readonly props: {
		readonly testID?: string;
		readonly style?: unknown;
		readonly [key: string]: unknown;
	};
	readonly children?: ReadonlyArray<SerializedNode | string> | null;
}

function isSerializedNode(value: unknown): value is SerializedNode {
	return typeof value === "object" && value !== null && "props" in value;
}

function findSerializedNode(value: unknown, testID: string): SerializedNode | null {
	if (Array.isArray(value)) {
		for (const child of value) {
			const found = findSerializedNode(child, testID);
			if (found) return found;
		}
		return null;
	}
	if (!isSerializedNode(value)) return null;
	if (value.props.testID === testID) return value;
	return findSerializedNode(value.children, testID);
}

function findSerializedParent(value: unknown, target: SerializedNode): SerializedNode | null {
	if (Array.isArray(value)) {
		for (const child of value) {
			const found = findSerializedParent(child, target);
			if (found) return found;
		}
		return null;
	}
	if (!isSerializedNode(value)) return null;
	if (Array.isArray(value.children) && value.children.includes(target)) return value;
	return findSerializedParent(value.children, target);
}

/** Index of the direct child subtree containing `testID`, or -1. */
function directChildIndexFor(node: SerializedNode | null, testID: string): number {
	const children = node?.children ?? [];
	if (!Array.isArray(children)) return -1;
	return children.findIndex((child) => findSerializedNode(child, testID) !== null);
}

function resetFocusedCapture(): void {
	__control.reset();
	__control.focus("root");
}

beforeEach(resetFocusedCapture);

afterEach(async () => {
	await cleanupAsync();
	mockOwnExpressions = [...OWN_EXPRESSIONS];
	jest.restoreAllMocks();
});

describe("Story 3.3 /log/new expression autocomplete ATDD", () => {
	test("Given the seeded own-catalog census, the presence arm has ≥2 expressions and the absence arm exactly 0", () => {
		expect(OWN_EXPRESSIONS.length).toBeGreaterThanOrEqual(2);
		expect(new Set(OWN_EXPRESSIONS).size).toBe(OWN_EXPRESSIONS.length);
		expect(EMPTY_CATALOG).toHaveLength(0);
		expect(BUNDLED_DISTILLERY_NAMES.length).toBeGreaterThan(0);
	});

	test("3.3-COMP-001 [P0] suggestions derive ONLY from the own catalog and narrow per keystroke; bundled/foreign strings never appear", async () => {
		expect(copy.logExpressionPlaceholder).toBe("Which bottling? (optional)");
		render(<LogNew />);
		const input = screen.getByTestId("log-flow-expression-input");
		const user = userEvent.setup();
		await flushSeamRead();
		// TR-3.2-02 pattern: per-keystroke assertions — a deferred narrowing leaves a
		// stale intermediate census and fails the step it missed BY NAME.
		await user.clear(input);
		await user.type(input, "1");
		expect(await screen.findByTestId("log-flow-expression-suggestions")).toBeTruthy();
		expect(suggestionRowLabels()).toEqual(["12 Year Old", "18 Year Old"]);
		await user.clear(input);
		await user.type(input, "18");
		expect(suggestionRowLabels()).toEqual(["18 Year Old"]);
		await user.clear(input);
		expect(suggestionRowLabels()).toEqual([...OWN_EXPRESSIONS]);
		// bundled artifacts contain no expressions: no corpus name may leak into the row
		await user.clear(input);
		await user.type(input, "Glen");
		for (const name of BUNDLED_DISTILLERY_NAMES) {
			expect(screen.queryByLabelText(name)).toBeNull();
		}
	});

	test("3.3-DEV-001 [P0] case/whitespace-variant own expressions collapse to one trimmed suggestion row (2026-11-04 defect fix)", async () => {
		mockOwnExpressions = ["12 Year Old", "12 year old", " 12 YEAR OLD ", "Cask Strength 59.1"];
		const user = userEvent.setup();
		render(<LogNew />);
		const input = screen.getByTestId("log-flow-expression-input");
		await flushSeamRead();
		await user.type(input, "1");
		expect(await screen.findByTestId("log-flow-expression-suggestions")).toBeTruthy();
		// One row (first occurrence's casing/trimming), never the variants.
		expect(suggestionRowLabels()).toEqual(["12 Year Old"]);
		await user.clear(input);
		expect(suggestionRowLabels()).toEqual(["12 Year Old", "Cask Strength 59.1"]);
	});

	test("3.3-COMP-002 [P0] empty catalog: the row is entirely unmounted (zero dead UI) and the field stays fully functional", async () => {
		mockOwnExpressions = [...EMPTY_CATALOG];
		render(<LogNew />);
		const input = screen.getByTestId("log-flow-expression-input");
		const user = userEvent.setup();
		await flushSeamRead();
		await user.clear(input);
		await user.type(input, "12");
		await flushSeamRead();
		expect(screen.queryByTestId("log-flow-expression-suggestions")).toBeNull();
		expect(input.props.value).toBe("12");
	});

	test("3.3-COMP-003 [P0] Return and keyboard dismiss each keep the exact entered text", async () => {
		render(<LogNew />);
		const input = screen.getByTestId("log-flow-expression-input");
		const user = userEvent.setup();
		await user.clear(input);
		await user.type(input, "FIXT Cask 12");
		// M5/F043 retained-raw: a standalone submitEditing dispatch is an
		// independent IME-submit event userEvent cannot fire by itself (type()
		// only couples it to a typing pass).
		fireEvent(input, "submitEditing");
		expect(input.props.value).toBe("FIXT Cask 12");
		await user.clear(input);
		await user.type(input, "FIXT Cask 13");
		Keyboard.dismiss();
		// M5/F043 retained-raw: blur is a lifecycle event outside any userEvent API.
		fireEvent(input, "blur");
		expect(input.props.value).toBe("FIXT Cask 13");
	});

	test("3.3-COMP-004 [P0] the 80-char cap is enforced at the onChangeText boundary (79/80/81), never an error", async () => {
		render(<LogNew />);
		const input = screen.getByTestId("log-flow-expression-input");
		const user = userEvent.setup();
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

	test("3.3-COMP-005 [P0] type re-key AND deselect visibly reset the expression value and any suggestion row in the same dependent-reset transition", async () => {
		// Remediation wave 1 (R-3.3-CR-01 / A11Y-3.3-03): the announced reset must
		// enumerate EVERY field it destroys — origin, distillery, and bottling.
		expect(copy.logTypeDependentResetAnnouncement).toMatch(/origin/i);
		expect(copy.logTypeDependentResetAnnouncement).toMatch(/distillery/i);
		expect(copy.logTypeDependentResetAnnouncement).toMatch(/bottling/i);
		// ADV-3.4-02 (A11Y-3.4-01): the first-appearance utterance arms the
		// serializer gap, so the re-key reset enumeration flushes only after the
		// gap — fake timers drain it; assertion censuses unchanged.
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
			const input = screen.getByTestId("log-flow-expression-input");
			await flushSeamRead();
			// re-key arm
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			await user.clear(input);
			await user.type(input, "12");
			expect(await screen.findByTestId("log-flow-expression-suggestions")).toBeTruthy();
			await user.press(screen.getByLabelText(copy.logTypeRum));
			expect(input.props.value).toBe("");
			expect(screen.queryByTestId("log-flow-expression-suggestions")).toBeNull();
			drainAnnouncements();
			expect(announce).toHaveBeenCalledWith(copy.logTypeDependentResetAnnouncement);
			// deselect arm (ChipGroup single-select toggle: re-press clears)
			await user.clear(input);
			await user.type(input, "12");
			expect(await screen.findByTestId("log-flow-expression-suggestions")).toBeTruthy();
			await user.press(screen.getByLabelText(copy.logTypeRum));
			expect(input.props.value).toBe("");
			expect(screen.queryByTestId("log-flow-expression-suggestions")).toBeNull();
			drainAnnouncements();
		} finally {
			jest.useRealTimers();
		}
	});

	test("3.3-COMP-006 [P1] non-empty catalog with no match: the row is hidden and the entered text is retained", async () => {
		render(<LogNew />);
		const input = screen.getByTestId("log-flow-expression-input");
		const user = userEvent.setup();
		await flushSeamRead();
		await user.clear(input);
		await user.type(input, "zzz no bottling");
		await flushSeamRead();
		expect(screen.queryByTestId("log-flow-expression-suggestions")).toBeNull();
		expect(input.props.value).toBe("zzz no bottling");
	});

	test.each([
		{ os: "android", minimum: 48 },
		{ os: "ios", minimum: 44 },
	] as const)(
		"3.3-COMP-007 [P1] $os input labels and suggestion buttons honor $minimum minimum axes",
		async ({ os, minimum }) => {
			jest.replaceProperty(Platform, "OS", os);
			mockOwnExpressions = ["1", "12 Year Old"];
			expect(typeof copy.logExpressionInputLabel).toBe("string");
			expect(copy.logExpressionInputLabel).toBeTruthy();
			expect(copy.logExpressionInputLabel).not.toBe(copy.logExpressionPlaceholder);
			render(<LogNew />);
			const input = screen.getByTestId("log-flow-expression-input");
			const user = userEvent.setup();
			expect(input.props.accessibilityLabel).toBe(copy.logExpressionInputLabel);
			await flushSeamRead();
			await user.clear(input);
			await user.type(input, "1");
			const row = await screen.findByTestId("log-flow-expression-suggestions");
			expect(
				within(row)
					.getAllByRole("button")
					.map((node) => node.props.accessibilityLabel),
			).toEqual(["1", "12 Year Old"]);
			for (const suggestion of within(row).getAllByRole("button")) {
				expect(suggestion.props.accessibilityLabel).toBeTruthy();
				expect(INTERNAL_TYPE_KEYS).not.toContain(suggestion.props.accessibilityLabel);
				const style = StyleSheet.flatten(suggestion.props.style);
				expect(Math.max(style?.minHeight ?? 0, style?.height ?? 0)).toBeGreaterThanOrEqual(minimum);
				expect(Math.max(style?.minWidth ?? 0, style?.width ?? 0)).toBeGreaterThanOrEqual(minimum);
			}
		},
	);

	test("3.3-DEV-002 [P0] suggestion row flows directly above the pinned verdict bar and never overlays it (2026-11-28 build-23 overlap fix)", async () => {
		// Regression: the row used to be `position:"absolute", bottom:0`, painting
		// OVER the pinned verdict bar (device build 23: keyboard-open suggestion band
		// y1567-1711 vs verdict y1462-1650; keyboard-closed y2836-2980 vs
		// y2731-2919). The row must be a normal-flow sibling ordered body →
		// suggestions → verdict bar so neither keyboard state can overlap the save
		// controls. Source-structure proof only; native geometry stays device evidence.
		render(<LogNew />);
		const input = screen.getByTestId("log-flow-expression-input");
		const user = userEvent.setup();
		await flushSeamRead();
		await user.clear(input);
		await user.type(input, "1");
		await screen.findByTestId("log-flow-expression-suggestions");
		const tree = screen.toJSON() as unknown;
		const viewport = findSerializedNode(tree, "log-flow-keyboard-viewport");
		const suggestions = findSerializedNode(tree, "log-flow-expression-suggestions");
		const verdictBar = findSerializedNode(tree, "log-flow-verdict-bar");
		expect(viewport).not.toBeNull();
		expect(suggestions).not.toBeNull();
		expect(verdictBar).not.toBeNull();
		const row = findSerializedParent(tree, suggestions as SerializedNode);
		expect(row).not.toBeNull();
		if (!row || !viewport || !verdictBar || !suggestions) {
			throw new Error("in-flow placement census could not resolve the capture layout");
		}
		// The row participates in layout: no absolute pin and no bottom offset.
		const rowStyle = (StyleSheet.flatten(row.props.style as never) ?? {}) as {
			position?: string;
			bottom?: number;
		};
		expect(rowStyle.position).toBeUndefined();
		expect(rowStyle.bottom).toBeUndefined();
		// It is a direct normal-flow child of the single keyboard viewport, and the
		// pinned verdict bar remains its sibling (never a descendant of the row).
		expect(findSerializedParent(tree, row)).toBe(viewport);
		expect(findSerializedParent(tree, verdictBar)).toBe(viewport);
		// Sibling order is body → suggestions → verdict bar: the row sits ABOVE the
		// bar, so it can never paint over the save gesture.
		const suggestionIndex = directChildIndexFor(viewport, "log-flow-expression-suggestions");
		const verdictIndex = directChildIndexFor(viewport, "log-flow-verdict-bar");
		expect(suggestionIndex).toBeGreaterThanOrEqual(0);
		expect(verdictIndex).toBeGreaterThanOrEqual(0);
		expect(suggestionIndex).toBeLessThan(verdictIndex);
		// Horizontal scrolling + tap persistence remain on the row's ScrollView.
		const scroll = screen.getByTestId("log-flow-expression-suggestions");
		expect(scroll.props.horizontal).toBe(true);
		expect(scroll.props.keyboardShouldPersistTaps).toBe("handled");
	});

	test("3.3-A11Y-001 [P0] first type selection PRESERVES a typed expression and stays silent; an empty-form first selection stays silent (2026-11-04 defect report re-pin)", async () => {
		// 2026-11-04 founder defect report: the null→first-type arm used to
		// DESTROY the typed value and announce the loss. A first selection
		// invalidates nothing (no prior type/corpus), so the entered value is
		// preserved and there is no reset to announce. Re-key/deselect keep the
		// wiping cascade (3.3-COMP-005).
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		// the suite-shared native singleton re-adopts earlier tests' recorded
		// calls; clear so this census counts only its own transitions.
		announce.mockClear();
		const user = userEvent.setup();
		const view = render(<LogNew />);
		const input = screen.getByTestId("log-flow-expression-input");
		await flushSeamRead();
		await user.clear(input);
		await user.type(input, "zzz no bottling");
		expect(input.props.value).toBe("zzz no bottling");
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		expect(input.props.value).toBe("zzz no bottling");
		expect(announce).not.toHaveBeenCalledWith(copy.logTypeDependentResetAnnouncement);
		// empty-form arm: first-ever selection with nothing entered destroys
		// nothing — a spurious announcement here would cry wolf.
		announce.mockClear();
		view.unmount();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("");
		expect(announce).not.toHaveBeenCalled();
	});

	test("3.3-A11Y-002 [P0] the suggestion row announces its first appearance exactly once per activation; narrowing keystrokes never re-announce (remediation A11Y-3.3-02)", async () => {
		expect(typeof copy.logExpressionSuggestionsAnnouncement).toBe("string");
		expect(copy.logExpressionSuggestionsAnnouncement.trim().length).toBeGreaterThan(0);
		const announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
		announce.mockClear();
		render(<LogNew />);
		const input = screen.getByTestId("log-flow-expression-input");
		const user = userEvent.setup();
		await flushSeamRead();
		await user.clear(input);
		await user.type(input, "1");
		expect(await screen.findByTestId("log-flow-expression-suggestions")).toBeTruthy();
		expect(announce).toHaveBeenCalledTimes(1);
		expect(announce).toHaveBeenCalledWith(copy.logExpressionSuggestionsAnnouncement);
		await user.clear(input);
		await user.type(input, "18");
		expect(suggestionRowLabels()).toEqual(["18 Year Old"]);
		expect(announce).toHaveBeenCalledTimes(1);
	});

	test("3.3-INT-001 [P0] the composed expression journey remains hermetic across every network API", async () => {
		const descriptors = new Map(
			NETWORK_GLOBALS.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]),
		);
		const calls: string[] = [];
		const fail = (api: string): never => {
			calls.push(api);
			throw new Error(`Story 3.3 offline violation: ${api} invoked`);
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
			await flushSeamRead();
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			const input = screen.getByTestId("log-flow-expression-input");
			await user.clear(input);
			await user.type(input, "18");
			expect(await screen.findByTestId("log-flow-expression-suggestions")).toBeTruthy();
			// M5/F043 retained-raw: a standalone submitEditing dispatch is an
			// independent IME-submit event userEvent cannot fire by itself (type()
			// only couples it to a typing pass).
			fireEvent(input, "submitEditing");
			expect(input.props.value).toBe("18");
			await user.press(screen.getByLabelText(copy.logTypeRum));
			expect(input.props.value).toBe("");
			// Story 3.8 (FR-10): the form is dirty — the exit gates the frozen
			// discard confirmation; Discard completes the composed exit journey.
			const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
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
});
