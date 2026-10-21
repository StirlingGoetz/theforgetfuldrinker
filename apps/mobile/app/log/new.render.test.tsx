import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { act, render, screen, userEvent, within } from "@testing-library/react-native";
import { AccessibilityInfo, Alert, StyleSheet } from "react-native";

import { __control } from "../../src/__mocks__/expo-router.ts";
import originOptionsArtifact from "../../src/assets/data/origin-options.json";
import {
	ANNOUNCE_GAP_FLOOR_MS,
	announcementGapFor,
} from "../../src/log/announcement-serializer.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Heavy composed suites mount the full /log/new screen; the 5,000 ms default
// timed out under post-merge load on byte-identical trees (story 3.8 close).
jest.setTimeout(15000);

const copy = strings;
const EXPECTED_SPIRIT_TYPE_LABEL = "What kind of spirit?";
const EXPECTED_ORIGIN_LABEL = "Where's it from?";
const SCOTCH_ORIGINS = originOptionsArtifact.types.scotch.options.map(({ name }) => name);

function firstOrigin(options: readonly { name: string }[]): string {
	const first = options[0];
	if (!first) throw new Error("Story 3.1 taxonomy fixture must contain an Origin option");
	return first.name;
}

const ROUTE_TAXONOMY = {
	scotch: {
		key: "scotch",
		label: copy.logTypeScotch,
		origin: firstOrigin(originOptionsArtifact.types.scotch.options),
	},
	rum: {
		key: "rum",
		label: copy.logTypeRum,
		origin: firstOrigin(originOptionsArtifact.types.rum.options),
	},
} as const;

/** Read the discard confirmation's title and buttons from an INSTALLED Alert
 *  spy (the 3.8 draft-continuity precedent — the harness owns no exported
 *  capture). The spy is passed in so a missing mock surfaces as its own
 *  failure instead of a misleading "confirmation was not shown". */
function readDiscardConfirmation(alertSpy: jest.SpiedFunction<typeof Alert.alert>): {
	title: unknown;
	buttons: { text: string; style?: string; onPress?: () => void }[];
} {
	const call = alertSpy.mock.calls[0];
	if (!call) throw new Error("the discard confirmation was not shown");
	const buttons = (call[2] ?? []) as { text: string; style?: string; onPress?: () => void }[];
	return { title: call[0], buttons };
}
const NETWORK_GLOBALS = ["fetch", "XMLHttpRequest", "WebSocket"] as const;

function restoreGlobals(
	descriptors: Map<(typeof NETWORK_GLOBALS)[number], PropertyDescriptor | undefined>,
) {
	const failures: unknown[] = [];
	for (const name of NETWORK_GLOBALS) {
		try {
			const descriptor = descriptors.get(name);
			if (descriptor) Object.defineProperty(globalThis, name, descriptor);
			else Reflect.deleteProperty(globalThis, name);
		} catch (error) {
			failures.push(error);
		}
	}
	if (failures.length > 0) throw new AggregateError(failures, "network global restoration failed");
}

afterEach(() => {
	jest.restoreAllMocks();
});

describe("Story 3.1 /log/new ATDD", () => {
	test("3.1-COMP-001 [P0] renders the real scaffold with back-only drill-in chrome", () => {
		render(<LogNew />);
		expect(screen.getAllByTestId("drill-in-header-exit")).toHaveLength(1);
		expect(screen.queryByTestId("global-bottom-bar")).toBeNull();
		expect(screen.queryByTestId("global-header")).toBeNull();
		expect(screen.getByTestId("log-flow-scaffold")).not.toHaveTextContent(
			strings.logPlaceholderBody,
		);
	});

	test("Given the capture scaffold, it has no loading state and all visible copy is externalized", () => {
		render(<LogNew />);
		expect(screen.queryByTestId("loading-spinner")).toBeNull();
		expect(screen.getByTestId("log-flow-type-chips")).toBeTruthy();
		expect(copy.logTypeLabel).toBe(EXPECTED_SPIRIT_TYPE_LABEL);
		expect(copy.logOriginLabel).toBe(EXPECTED_ORIGIN_LABEL);
		expect(screen.getByTestId("log-flow-type-label")).toHaveTextContent(EXPECTED_SPIRIT_TYPE_LABEL);
		expect(screen.getByTestId("log-flow-origin-label")).toHaveTextContent(EXPECTED_ORIGIN_LABEL);
	});

	test("3.1-COMP-009 [P0] begins with Origin visibly and accessibly disabled and empty dependent seams", async () => {
		const user = userEvent.setup();
		const onDependencyStateChange = jest.fn();
		render(<LogNew onDependencyStateChange={onDependencyStateChange} />);
		const origin = screen.getByTestId("log-flow-origin-chips");
		expect(origin).toHaveAccessibilityState({ disabled: true });
		expect(origin.props.accessible).toBe(true);
		expect(origin.props.accessibilityRole).toBe("button");
		expect(
			StyleSheet.flatten(screen.getByTestId("log-flow-origin-section").props.style),
		).toMatchObject({
			opacity: 0.5,
		});
		expect(
			within(origin)
				.queryAllByRole("button")
				.filter((button) => button !== origin),
		).toHaveLength(0);
		expect(onDependencyStateChange).toHaveBeenLastCalledWith({
			distilleryFilterKey: null,
		});
		expect(screen.queryByTestId("distillery-filter-key")).toBeNull();
		await user.press(origin);
		expect(
			within(origin)
				.queryAllByRole("button")
				.filter((button) => button !== origin),
		).toHaveLength(0);
	});

	test("3.1-COMP-010 [P0] selection synchronously enables exact bundled Origin options and filter key", async () => {
		const user = userEvent.setup();
		const initialDependencyObserver = jest.fn();
		const replacementDependencyObserver = jest.fn();
		const view = render(<LogNew onDependencyStateChange={initialDependencyObserver} />);
		expect(initialDependencyObserver).toHaveBeenCalledTimes(1);
		view.rerender(<LogNew onDependencyStateChange={replacementDependencyObserver} />);
		expect(replacementDependencyObserver).not.toHaveBeenCalled();
		await user.press(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label));
		expect(screen.getByTestId("log-flow-origin-chips")).toHaveAccessibilityState({
			disabled: false,
		});
		expect(
			StyleSheet.flatten(screen.getByTestId("log-flow-origin-section").props.style),
		).not.toMatchObject({ opacity: 0.5 });
		const origin = within(screen.getByTestId("log-flow-origin-chips"));
		expect(origin.getAllByRole("button").map(({ props }) => props.accessibilityLabel)).toEqual(
			SCOTCH_ORIGINS,
		);
		expect(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label)).toHaveAccessibilityState({
			selected: true,
		});
		expect(replacementDependencyObserver).toHaveBeenCalledTimes(1);
		expect(replacementDependencyObserver).toHaveBeenLastCalledWith({
			distilleryFilterKey: ROUTE_TAXONOMY.scotch.key,
		});
		expect(screen.queryByText(ROUTE_TAXONOMY.scotch.key)).toBeNull();
		expect(screen.queryByLabelText(ROUTE_TAXONOMY.scotch.key)).toBeNull();
		expect(screen.queryByTestId("loading-spinner")).toBeNull();
	});

	test("3.1-COMP-011 [P0] re-tap clears Type, Origin selection/options, and distillery filter and announces each pinned copy exactly once", async () => {
		// ADV-3.4-01 (CR-3.4-01-ADV): title precision — the census pins TWO additive
		// copies, so "announces once" misread the contract; the test ID is kept
		// byte-identical. ADV-3.4-02 (A11Y-3.4-01): this arm is now the paired-
		// announcement SERIALIZATION pin — jest fake timers fully control the
		// serializer; the first copy fires synchronously, the second only after
		// the inter-utterance gap, in frozen order, each exactly once.
		jest.useFakeTimers();
		try {
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => {});
			// re-spying the suite-shared native singleton re-adopts earlier arms'
			// recorded calls; clear so this census counts only its own transitions
			// (house precedent: 3.2-COMP-005b).
			announce.mockClear();
			const onDependencyStateChange = jest.fn();
			const user = userEvent.setup();
			render(<LogNew onDependencyStateChange={onDependencyStateChange} />);
			await user.press(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label));
			expect(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label)).toHaveAccessibilityState({
				selected: true,
			});
			await user.press(screen.getByLabelText(ROUTE_TAXONOMY.scotch.origin));
			expect(screen.getByLabelText(ROUTE_TAXONOMY.scotch.origin)).toHaveAccessibilityState({
				selected: true,
			});
			await user.press(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label));
			expect(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label)).toHaveAccessibilityState({
				selected: false,
			});
			expect(screen.queryByLabelText(ROUTE_TAXONOMY.scotch.origin)).toBeNull();
			expect(onDependencyStateChange).toHaveBeenLastCalledWith({
				distilleryFilterKey: null,
			});
			expect(screen.queryByText(ROUTE_TAXONOMY.scotch.key)).toBeNull();
			expect(screen.queryByLabelText(ROUTE_TAXONOMY.scotch.key)).toBeNull();
			expect(copy.logTypeDependentResetAnnouncement).toBeTruthy();
			// Serialization pin: the re-key copy fires synchronously FIRST...
			const rekeyGap = announcementGapFor(copy.logOriginRekeyAnnouncement);
			expect(rekeyGap).toBeGreaterThanOrEqual(ANNOUNCE_GAP_FLOOR_MS);
			expect(announce).toHaveBeenCalledTimes(1);
			expect(announce).toHaveBeenNthCalledWith(1, copy.logOriginRekeyAnnouncement);
			// ...the reset enumeration is queued and never fires before the gap...
			jest.advanceTimersByTime(rekeyGap - 1);
			expect(announce).toHaveBeenCalledTimes(1);
			// ...then fires exactly once at the gap, in frozen order.
			jest.advanceTimersByTime(1);
			expect(announce).toHaveBeenCalledTimes(2);
			expect(announce).toHaveBeenNthCalledWith(2, copy.logTypeDependentResetAnnouncement);
			jest.advanceTimersByTime(announcementGapFor(copy.logTypeDependentResetAnnouncement));
			expect(announce).toHaveBeenCalledTimes(2);
		} finally {
			jest.useRealTimers();
		}
	});

	test("3.1-COMP-012 [P0] cross-type switch excludes the stale Type/Origin pair", async () => {
		const user = userEvent.setup();
		const onDependencyStateChange = jest.fn();
		render(<LogNew onDependencyStateChange={onDependencyStateChange} />);
		await user.press(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label));
		await user.press(screen.getByLabelText(ROUTE_TAXONOMY.scotch.origin));
		expect(screen.getByLabelText(ROUTE_TAXONOMY.scotch.origin)).toHaveAccessibilityState({
			selected: true,
		});
		await user.press(screen.getByLabelText(ROUTE_TAXONOMY.rum.label));
		expect(screen.queryByLabelText(ROUTE_TAXONOMY.scotch.origin)).toBeNull();
		expect(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label)).toHaveAccessibilityState({
			selected: false,
		});
		expect(screen.getByLabelText(ROUTE_TAXONOMY.rum.origin)).toBeTruthy();
		expect(screen.getByLabelText(ROUTE_TAXONOMY.rum.label)).toHaveAccessibilityState({
			selected: true,
		});
		expect(onDependencyStateChange).toHaveBeenLastCalledWith({
			distilleryFilterKey: ROUTE_TAXONOMY.rum.key,
		});
		expect(screen.queryByText(ROUTE_TAXONOMY.rum.key)).toBeNull();
		expect(screen.queryByLabelText(ROUTE_TAXONOMY.rum.key)).toBeNull();
	});

	test("3.1-COMP-013 [P1] capture body owns exactly one scroll container between pinned chrome", () => {
		render(<LogNew />);
		expect(screen.getAllByTestId("log-flow-scroll")).toHaveLength(1);
	});

	test("3.1-COMP-014 [P1] Other expands the exact closed Spirit Type taxonomy inline", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		const typeGroup = within(screen.getByTestId("log-flow-type-chips"));

		expect(typeGroup.getAllByRole("button")).toHaveLength(6);
		expect(typeGroup.queryByLabelText(copy.logTypeAmericanSingleMalt)).toBeNull();
		expect(typeGroup.getByLabelText(copy.logTypeOtherExpanded)).toHaveAccessibilityState({
			expanded: false,
		});
		await user.press(typeGroup.getByLabelText(copy.logTypeOtherExpanded));

		expect(typeGroup.getAllByRole("button")).toHaveLength(10);
		expect(typeGroup.getByLabelText(copy.logTypeOtherExpanded)).toHaveAccessibilityState({
			expanded: true,
		});
		for (const label of [
			copy.logTypeAmericanSingleMalt,
			copy.logTypeJapanese,
			copy.logTypeCanadian,
			copy.logTypeWorldWhisky,
		]) {
			expect(typeGroup.getByLabelText(label)).toBeTruthy();
		}
	});

	test("3.1-INT-012 [P1] composed route cascade remains hermetic across every network API", async () => {
		const descriptors = new Map(
			NETWORK_GLOBALS.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]),
		);
		const calls: string[] = [];
		const fail = (api: string): never => {
			calls.push(api);
			throw new Error(`Story 3.1 offline violation: ${api} invoked`);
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
			await user.press(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label));
			expect(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label)).toHaveAccessibilityState({
				selected: true,
			});
			expect(screen.getByLabelText(ROUTE_TAXONOMY.scotch.origin)).toBeTruthy();
			await user.press(screen.getByLabelText(ROUTE_TAXONOMY.scotch.origin));
			expect(screen.getByLabelText(ROUTE_TAXONOMY.scotch.origin)).toHaveAccessibilityState({
				selected: true,
			});
			await user.press(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label));
			expect(screen.getByLabelText(ROUTE_TAXONOMY.scotch.label)).toHaveAccessibilityState({
				selected: false,
			});
			expect(screen.queryByLabelText(ROUTE_TAXONOMY.scotch.origin)).toBeNull();
			await user.press(screen.getByTestId("drill-in-header-exit"));
			expect(__control.calls).toContainEqual({ method: "back", args: [] });
			expect(calls).toEqual([]);
		} finally {
			restoreGlobals(descriptors);
		}
	});

	test("Given the drill-in header, pressing back exits through Expo Router", async () => {
		__control.reset();
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByTestId("drill-in-header-exit"));
		expect(__control.calls).toContainEqual({ method: "back", args: [] });
	});

	// FR-10/FR-18 bugfix — the launch-surface arm. The flow is the navigation
	// ROOT on a first-ever open and on a draft resume (the boot launch table
	// replaces the boot surface with /log/new), so a bare back() has nothing to
	// pop: expo-router logged "The action 'GO_BACK' was not handled by any
	// navigator" and the user stayed trapped on the capture form. The exit must
	// land on the home Catalog surface instead.
	test("Given the flow is the launch surface, pressing ✕ exits to Catalog instead of firing GO_BACK", async () => {
		__control.reset();
		__control.setCanGoBack(false);
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByTestId("drill-in-header-exit"));
		// Empty draft: the immediate exit arm — and exactly one replace, zero back
		// calls (the unhandled GO_BACK action can no longer be dispatched).
		expect(alertSpy).not.toHaveBeenCalled();
		expect(__control.calls).toEqual([{ method: "replace", args: ["/(tabs)/catalog"] }]);
	});

	test("Given the flow is the launch surface, the confirmed discard exits to Catalog instead of firing GO_BACK", async () => {
		__control.reset();
		__control.setCanGoBack(false);
		const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		await user.press(screen.getByTestId("drill-in-header-exit"));
		const { title, buttons } = readDiscardConfirmation(alertSpy);
		// The frozen confirmation is untouched by the exit fix.
		expect(title).toBe(copy.logDiscardConfirmTitle);
		const discard = buttons.find((button) => button.text === copy.logDiscardDiscardAction);
		if (!discard) throw new Error("the frozen Discard action is missing");
		discard.onPress?.();
		await act(async () => {});
		expect(__control.calls).toEqual([{ method: "replace", args: ["/(tabs)/catalog"] }]);
	});
});
