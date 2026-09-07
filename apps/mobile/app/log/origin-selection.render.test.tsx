import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { render, screen, userEvent, within } from "@testing-library/react-native";
import { AccessibilityInfo, Alert, StyleSheet, TextInput } from "react-native";

import { __control } from "../../src/__mocks__/expo-router.ts";
import {
	getOriginOptionsForType,
	getPreselectedOriginForType,
} from "../../src/data/origin-options.ts";
import { announcementGapFor } from "../../src/log/announcement-serializer.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Heavy composed suites mount the full /log/new screen; the 5,000 ms default
// timed out under post-merge load on byte-identical trees (story 3.8 close).
jest.setTimeout(15000);

// Story 3.4 ATDD — adaptive Origin selection on /log/new (3.4-COMP-001..007 +
// 3.4-INT-001; test-design-story-3-4 Contract Pin-Downs B/C). The 3.1 shell
// already keys the Origin row to the selected type; this story raises it to
// full FR-5: pre-selected country for irish/japanese/canadian (PRESELECT_MAP
// via the app-internal adapter, seeded as a real changeable selected chip),
// tap-to-change, re-tap deselect, and the type re-key clearing a selected
// origin visibly with the frozen SR copy "Origin options changed. Previous
// origin cleared." (verbatim, founder-level change control) fired once per
// transition — additive to the pinned 3.2/3.3 announcement arms. RED at the
// Story 3.4 baseline: no preselection seeding, no re-key announcement, and no
// logOriginRekeyAnnouncement copy key exist — every red names that missing
// behavior. Corpora derive from the bundled artifact through the app adapter
// (F-7-13: never re-typed literals); internal IDs never render (F-7-9).

const copy = strings;
const SCOTCH_ORIGINS = [...getOriginOptionsForType("scotch")];
const RUM_ORIGINS = [...getOriginOptionsForType("rum")];
const JAPANESE_ORIGINS = [...getOriginOptionsForType("japanese")];
const IRISH_ORIGINS = [...getOriginOptionsForType("irish")];
const CANADIAN_ORIGINS = [...getOriginOptionsForType("canadian")];
const FROZEN_REKEY_COPY = "Origin options changed. Previous origin cleared.";
// Safe probe: the copy key is ABSENT at the Story 3.4 baseline — every red names
// that missing key as a runtime assertion (never a compile/harness error); the
// typed `strings` surface keeps tsc green at baseline.
const REKEY_COPY = (strings as unknown as Record<string, string | undefined>)
	.logOriginRekeyAnnouncement;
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

/** FULL unfiltered census of rendered Origin chip labels (group row excluded). */
function originChipLabels(): string[] {
	const group = screen.getByTestId("log-flow-origin-chips");
	return within(group)
		.queryAllByRole("button")
		.filter((button) => button !== group)
		.map(({ props }) => props.accessibilityLabel as string | undefined)
		.filter((label): label is string => typeof label === "string");
}

/** Expand the type row (selection lands on `other` per the shipped contract). */
async function expandTypes(user: ReturnType<typeof userEvent.setup>): Promise<void> {
	if (screen.queryByLabelText(copy.logTypeJapanese) === null) {
		await user.press(screen.getByLabelText(copy.logTypeOtherExpanded));
	}
}

/** Census of frozen re-key copy firings through the house announcement channel. */
function rekeyCalls(announce: { mock: { calls: readonly (readonly unknown[])[] } }) {
	return announce.mock.calls.filter(([message]) => message === REKEY_COPY);
}

// ADV-3.4-02 (A11Y-3.4-01) test-side drain: with the announcement serializer
// in the flow, a paired copy flushes only after the inter-utterance gap; arms
// below run under jest fake timers and drain deterministically. The drain is
// computed programmatically as the exact sum of the reachable pair's gaps via
// announcementGapFor — sufficient for every chain reachable here, and never a
// sleep on real time.
const ANNOUNCE_DRAIN_MS =
	announcementGapFor(copy.logOriginRekeyAnnouncement) +
	announcementGapFor(copy.logTypeDependentResetAnnouncement);
function drainAnnouncements(): void {
	jest.advanceTimersByTime(ANNOUNCE_DRAIN_MS);
}

/** Tap-target probe: Pressable ships a callback style; resolve one phase and flatten. */
function chipMinTarget(accessible: { props: Record<string, unknown> }): number {
	const style = accessible.props.style as
		| ((state: { pressed: boolean }) => unknown)
		| object
		| undefined;
	const resolved = typeof style === "function" ? style({ pressed: false }) : style;
	const flattened = (StyleSheet.flatten as (value: unknown) => unknown)(resolved) as
		| Record<string, unknown>
		| undefined;
	return Math.max(Number(flattened?.minHeight ?? 0), Number(flattened?.height ?? 0));
}

afterEach(() => {
	jest.restoreAllMocks();
});

describe("Story 3.4 /log/new adaptive Origin selection ATDD", () => {
	test("Given the bundled artifact derived through the app adapter, probe corpora are distinct non-empty sets and free kinds are empty", () => {
		expect(SCOTCH_ORIGINS.length).toBeGreaterThan(0);
		expect(RUM_ORIGINS.length).toBeGreaterThan(0);
		expect(JAPANESE_ORIGINS.length).toBeGreaterThan(0);
		expect(IRISH_ORIGINS).toContain("Ireland");
		expect(CANADIAN_ORIGINS).toContain("Canada");
		expect(SCOTCH_ORIGINS).not.toEqual(RUM_ORIGINS);
		expect(SCOTCH_ORIGINS).not.toEqual(JAPANESE_ORIGINS);
		expect(RUM_ORIGINS).not.toEqual(JAPANESE_ORIGINS);
		expect(getOriginOptionsForType("world_whisky")).toHaveLength(0);
		expect(getOriginOptionsForType("other")).toHaveLength(0);
	});

	test("3.4-COMP-001 [P0] the Origin row renders the type-keyed artifact inventory and a re-key swaps the rendered set", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeScotch));
		expect(originChipLabels()).toEqual(SCOTCH_ORIGINS);
		await user.press(screen.getByLabelText(copy.logTypeRum));
		expect(originChipLabels()).toEqual(RUM_ORIGINS);
		await expandTypes(user);
		await user.press(screen.getByLabelText(copy.logTypeJapanese));
		expect(originChipLabels()).toEqual(JAPANESE_ORIGINS);
		for (const key of INTERNAL_TYPE_KEYS) {
			expect(screen.queryByText(key)).toBeNull();
			expect(screen.queryByLabelText(key)).toBeNull();
		}
	});

	test("3.4-COMP-002 [P0] type selection seeds the pinned country as a REAL selected chip (irish→Ireland, japanese→Japan, canadian→Canada)", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeIrish));
		expect(screen.getByLabelText("Ireland")).toHaveAccessibilityState({
			selected: true,
			disabled: false,
		});
		expect(screen.getByTestId("chip-checkmark-ireland")).toBeTruthy();
		for (const other of IRISH_ORIGINS.filter((name) => name !== "Ireland")) {
			expect(screen.getByLabelText(other)).toHaveAccessibilityState({ selected: false });
		}
		await expandTypes(user);
		await user.press(screen.getByLabelText(copy.logTypeJapanese));
		expect(screen.getByLabelText("Japan")).toHaveAccessibilityState({
			selected: true,
			disabled: false,
		});
		await user.press(screen.getByLabelText(copy.logTypeCanadian));
		expect(screen.getByLabelText("Canada")).toHaveAccessibilityState({
			selected: true,
			disabled: false,
		});
		for (const other of CANADIAN_ORIGINS.filter((name) => name !== "Canada")) {
			expect(screen.getByLabelText(other)).toHaveAccessibilityState({ selected: false });
		}
	});

	test("3.4-COMP-003 [P0] tap-to-change moves the selection off the pre-set value and re-tap deselects to none (FR-5)", async () => {
		const changeTarget = IRISH_ORIGINS.find((name) => name !== "Ireland");
		expect(changeTarget).toBeDefined();
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeIrish));
		expect(screen.getByLabelText("Ireland")).toHaveAccessibilityState({ selected: true });
		await user.press(screen.getByLabelText(changeTarget as string));
		expect(screen.getByLabelText("Ireland")).toHaveAccessibilityState({ selected: false });
		expect(screen.getByLabelText(changeTarget as string)).toHaveAccessibilityState({
			selected: true,
		});
		await user.press(screen.getByLabelText(changeTarget as string));
		for (const name of IRISH_ORIGINS) {
			expect(screen.getByLabelText(name)).toHaveAccessibilityState({ selected: false });
		}
		expect(within(screen.getByTestId("log-flow-origin-chips")).queryByText(/^✓$/)).toBeNull();
	});

	test("3.4-COMP-004 [P0] a type re-key/deselect clears a selected origin visibly and fires the frozen announcement byte-exact, once, additive to the reset enumeration", async () => {
		expect(REKEY_COPY).toBe(FROZEN_REKEY_COPY);
		// ADV-3.4-02 (A11Y-3.4-01): fake timers control the announcement serializer;
		// the re-key copy fires synchronously first and the reset enumeration
		// flushes after the gap — same censuses, serialized (strengthened, never
		// weakened: the "queued until the gap" window is now pinned explicitly).
		jest.useFakeTimers();
		try {
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => {});
			// re-spying the suite-shared native singleton re-adopts the earlier arms'
			// recorded calls; clear so this census counts only its own transition
			// (house precedent: 3.2-COMP-005b).
			announce.mockClear();
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			await user.press(screen.getByLabelText(SCOTCH_ORIGINS[0] as string));
			expect(screen.getByLabelText(SCOTCH_ORIGINS[0] as string)).toHaveAccessibilityState({
				selected: true,
			});
			await user.press(screen.getByLabelText(copy.logTypeRum));
			expect(screen.queryByLabelText(SCOTCH_ORIGINS[0] as string)).toBeNull();
			expect(originChipLabels()).toEqual(RUM_ORIGINS);
			for (const name of RUM_ORIGINS) {
				expect(screen.getByLabelText(name)).toHaveAccessibilityState({ selected: false });
			}
			expect(announce).toHaveBeenCalledWith(REKEY_COPY);
			expect(rekeyCalls(announce)).toHaveLength(1);
			// serializer pin: the reset enumeration is queued, not lost
			expect(announce).not.toHaveBeenCalledWith(copy.logTypeDependentResetAnnouncement);
			drainAnnouncements();
			expect(announce).toHaveBeenCalledWith(copy.logTypeDependentResetAnnouncement);
			// Deselect arm (Pin-Down C.1): re-tap the type with an origin selected —
			// the same clear-and-announce contract, still once per transition.
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			await user.press(screen.getByLabelText(SCOTCH_ORIGINS[0] as string));
			drainAnnouncements(); // flush the rum→scotch change's reset enumeration → idle
			const beforeDeselect = rekeyCalls(announce).length;
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			expect(originChipLabels()).toEqual([]);
			drainAnnouncements();
			expect(rekeyCalls(announce)).toHaveLength(beforeDeselect + 1);
			// Render re-entry after a firing transition never re-fires in-place below;
			// the narrowing/gating census stays in COMP-005.
		} finally {
			jest.useRealTimers();
		}
	});

	test("3.4-COMP-005 [P0] gating: chip taps, selections without a clear, and render re-entries never fire the re-key announcement", async () => {
		expect(typeof REKEY_COPY).toBe("string");
		// ADV-3.4-02: fake timers — the firing transition's re-key copy must land
		// synchronously, so each announcing step is drained back to idle first.
		jest.useFakeTimers();
		try {
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => {});
			announce.mockClear(); // suite-shared singleton re-adoption — count only this arm
			const user = userEvent.setup();
			const view = render(<LogNew />);
			// Fresh selection (null→type) cleared no origin: no re-key fire.
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			expect(rekeyCalls(announce)).toHaveLength(0);
			// Chip taps (select / move / deselect) never announce a re-key.
			await user.press(screen.getByLabelText(SCOTCH_ORIGINS[0] as string));
			await user.press(screen.getByLabelText(SCOTCH_ORIGINS[1] as string));
			await user.press(screen.getByLabelText(SCOTCH_ORIGINS[1] as string));
			expect(rekeyCalls(announce)).toHaveLength(0);
			// Type change with NO origin selected clears nothing: no re-key fire.
			await user.press(screen.getByLabelText(copy.logTypeRum));
			drainAnnouncements(); // flush the change's reset enumeration → idle
			expect(rekeyCalls(announce)).toHaveLength(0);
			// A firing transition announces once; a prop re-entry never re-fires it.
			await user.press(screen.getByLabelText(RUM_ORIGINS[0] as string));
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			expect(rekeyCalls(announce)).toHaveLength(1);
			drainAnnouncements();
			view.rerender(<LogNew />);
			expect(rekeyCalls(announce)).toHaveLength(1);
		} finally {
			jest.useRealTimers();
		}
	});

	test("3.4-COMP-006 [P1] free kinds render the enabled zero-chip row with NO invented input affordance (world_whisky + other)", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await expandTypes(user);
		await user.press(screen.getByLabelText(copy.logTypeWorldWhisky));
		const originRow = screen.getByTestId("log-flow-origin-chips");
		expect(originRow).toHaveAccessibilityState({ disabled: false });
		expect(originChipLabels()).toEqual([]);
		const section = within(screen.getByTestId("log-flow-origin-section"));
		expect(section.UNSAFE_queryAllByType(TextInput)).toHaveLength(0);
		expect(
			StyleSheet.flatten(screen.getByTestId("log-flow-origin-section").props.style),
		).not.toMatchObject({ opacity: 0.5 });
	});

	// `other` free-kind arm (same scenario ID, house equal-named-execution
	// convention): expandTypes presses the logTypeOtherExpanded chip, selection
	// landing on `other` per the shipped contract — then the same four contracts.
	test("3.4-COMP-006 [P1] free kinds render the enabled zero-chip row with NO invented input affordance (world_whisky + other)", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await expandTypes(user);
		const originRow = screen.getByTestId("log-flow-origin-chips");
		expect(originRow).toHaveAccessibilityState({ disabled: false });
		expect(originChipLabels()).toEqual([]);
		const section = within(screen.getByTestId("log-flow-origin-section"));
		expect(section.UNSAFE_queryAllByType(TextInput)).toHaveLength(0);
		expect(
			StyleSheet.flatten(screen.getByTestId("log-flow-origin-section").props.style),
		).not.toMatchObject({ opacity: 0.5 });
	});

	test("3.4-COMP-007 [P1] the pre-selected chip keeps 44pt targets, a non-color selected signal, and never leaks internal IDs", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		await user.press(screen.getByLabelText(copy.logTypeIrish));
		const ireland = screen.getByLabelText("Ireland");
		expect(ireland).toHaveAccessibilityState({ selected: true, disabled: false });
		expect(chipMinTarget(ireland)).toBeGreaterThanOrEqual(44);
		// Non-color signal: the shared checkmark accompanies the selected state.
		expect(screen.getByTestId("chip-checkmark-ireland")).toBeTruthy();
		expect(ireland.props.accessibilityLabel).toBe("Ireland");
		for (const key of INTERNAL_TYPE_KEYS) {
			expect(screen.queryByText(key)).toBeNull();
			expect(screen.queryByLabelText(key)).toBeNull();
		}
	});

	test("3.4-INT-001 [P0] hermetic composed route: type → preselected seed → change → deselect → re-key with frozen announcement, zero network calls", async () => {
		const descriptors = new Map(
			NETWORK_GLOBALS.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]),
		);
		const calls: string[] = [];
		const fail = (api: string): never => {
			calls.push(api);
			throw new Error(`Story 3.4 offline violation: ${api} invoked`);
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
			// ADV-3.4-02: fake timers — the irish first selection announces the seed
			// (ADV-3.4-03) and arms the serializer gap; drain to idle so the later
			// re-key transition's frozen copy still lands synchronously.
			jest.useFakeTimers();
			__control.reset();
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => {});
			announce.mockClear(); // suite-shared singleton re-adoption — count only this arm
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeIrish));
			expect(screen.getByLabelText("Ireland")).toHaveAccessibilityState({ selected: true });
			drainAnnouncements();
			const target = IRISH_ORIGINS.find((name) => name !== "Ireland") as string;
			await user.press(screen.getByLabelText(target));
			expect(screen.getByLabelText(target)).toHaveAccessibilityState({ selected: true });
			await user.press(screen.getByLabelText(target));
			expect(screen.getByLabelText(target)).toHaveAccessibilityState({ selected: false });
			await user.press(screen.getByLabelText("Ireland"));
			expect(screen.getByLabelText("Ireland")).toHaveAccessibilityState({ selected: true });
			await user.press(screen.getByLabelText(copy.logTypeRum));
			expect(screen.queryByLabelText("Ireland")).toBeNull();
			expect(rekeyCalls(announce)).toHaveLength(1);
			expect(screen.queryByTestId("loading-spinner")).toBeNull();
			// Story 3.8 (FR-10): the form is dirty — the exit gates the frozen
			// discard confirmation; Discard completes the composed exit journey.
			const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
			await user.press(screen.getByTestId("drill-in-header-exit"));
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
			expect(calls).toEqual([]);
		} finally {
			jest.useRealTimers();
			restoreGlobals(descriptors);
		}
	});

	const seedMessageFor = (type: string) => {
		const label = getPreselectedOriginForType(type);
		expect(label).not.toBeNull();
		return `${copy.logOriginLabel}: ${label}`;
	};
	const seedCalls = (announce: { mock: { calls: readonly (readonly unknown[])[] } }) =>
		announce.mock.calls.filter(
			([message]) => typeof message === "string" && message.startsWith(`${copy.logOriginLabel}: `),
		);

	// Advisory remediation ADV-3.4-03 (A11Y-3.4-02, silent preselection seeding):
	// a seeded preselection on the otherwise-SILENT path (first-ever null→irish,
	// empty form) names itself through the serializer — composed at the call
	// site from frozen copies only, `${logOriginLabel}: <adapter label>`.
	test("ADV-3.4-03(i) [P0] first-ever selection of irish announces the composed seed copy exactly once (silent path)", async () => {
		jest.useFakeTimers();
		try {
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => {});
			announce.mockClear(); // suite-shared singleton re-adoption — count only this arm
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeIrish));
			expect(screen.getByLabelText("Ireland")).toHaveAccessibilityState({ selected: true });
			const seedMessage = seedMessageFor("irish");
			expect(announce).toHaveBeenCalledTimes(1);
			expect(announce).toHaveBeenNthCalledWith(1, seedMessage);
			drainAnnouncements(); // the seed is a lone copy — nothing follows it
			expect(announce).toHaveBeenCalledTimes(1);
			expect(seedCalls(announce)).toHaveLength(1);
		} finally {
			jest.useRealTimers();
		}
	});

	test("ADV-3.4-03(ii) [P0] first-ever selection of a non-preselect type announces nothing (no spurious seed)", async () => {
		jest.useFakeTimers();
		try {
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => {});
			announce.mockClear();
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeScotch));
			expect(announce).not.toHaveBeenCalled();
			drainAnnouncements();
			expect(announce).not.toHaveBeenCalled();
			await user.press(screen.getByLabelText(copy.logTypeBourbon));
			drainAnnouncements();
			// the re-key announces the enumeration (non-preselect kinds never seed)
			expect(seedCalls(announce)).toHaveLength(0);
		} finally {
			jest.useRealTimers();
		}
	});

	test("ADV-3.4-03(iii) [P0] a re-key that clears the seeded origin fires re-key + enumeration and NEVER the seed copy on the new seed (no triple-announce)", async () => {
		jest.useFakeTimers();
		try {
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => {});
			announce.mockClear();
			const user = userEvent.setup();
			render(<LogNew />);
			await expandTypes(user); // null→other: silent empty-form selection
			await user.press(screen.getByLabelText(copy.logTypeJapanese));
			// other→japanese: enumeration-only announce (no cleared origin) — the
			// japanese seed copy is suppressed because the transition announces.
			expect(screen.getByLabelText("Japan")).toHaveAccessibilityState({ selected: true });
			expect(announce).toHaveBeenCalledWith(copy.logTypeDependentResetAnnouncement);
			expect(seedCalls(announce)).toHaveLength(0);
			drainAnnouncements();
			expect(seedCalls(announce)).toHaveLength(0);
			// Cleared-origin leg: japanese (seeded Japan selected) → irish re-key
			// clears Japan — frozen re-key + enumeration fire, in order, and the
			// irish seed copy NEVER joins the new seed (no triple-announce).
			announce.mockClear();
			await user.press(screen.getByLabelText(copy.logTypeIrish));
			expect(screen.getByLabelText("Ireland")).toHaveAccessibilityState({ selected: true });
			expect(announce).toHaveBeenCalledWith(REKEY_COPY);
			expect(rekeyCalls(announce)).toHaveLength(1);
			expect(announce).not.toHaveBeenCalledWith(copy.logTypeDependentResetAnnouncement);
			drainAnnouncements();
			expect(announce).toHaveBeenCalledWith(copy.logTypeDependentResetAnnouncement);
			expect(seedCalls(announce)).toHaveLength(0);
		} finally {
			jest.useRealTimers();
		}
	});

	test("ADV-3.4-03(iv) [P1] the composed seed copy uses the adapter-derived label — never a retyped literal, never an internal id", async () => {
		jest.useFakeTimers();
		try {
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => {});
			announce.mockClear();
			const user = userEvent.setup();
			render(<LogNew />);
			await user.press(screen.getByLabelText(copy.logTypeIrish));
			const seedMessage = `${copy.logOriginLabel}: ${getPreselectedOriginForType("irish")}`;
			expect(announce).toHaveBeenCalledWith(seedMessage);
			for (const internalId of INTERNAL_TYPE_KEYS) {
				expect(announce.mock.calls.some(([message]) => message === internalId)).toBe(false);
			}
			expect(seedMessage).not.toContain("irish");
			expect(getPreselectedOriginForType("not-a-type")).toBeNull();
		} finally {
			jest.useRealTimers();
		}
	});

	test("ADV-3.4-03(v) expanded kinds [P1] japanese/canadian selections suppress the seed copy — any reachable transition already announces the enumeration", async () => {
		jest.useFakeTimers();
		try {
			const announce = jest
				.spyOn(AccessibilityInfo, "announceForAccessibility")
				.mockImplementation(() => {});
			announce.mockClear();
			const user = userEvent.setup();
			render(<LogNew />);
			await expandTypes(user); // selection lands on `other` — silent, empty form
			drainAnnouncements();
			await user.press(screen.getByLabelText(copy.logTypeJapanese));
			expect(screen.getByLabelText("Japan")).toHaveAccessibilityState({ selected: true });
			expect(announce).toHaveBeenCalledWith(copy.logTypeDependentResetAnnouncement);
			expect(seedCalls(announce)).toHaveLength(0);
			drainAnnouncements();
			await user.press(screen.getByLabelText(copy.logTypeCanadian));
			expect(screen.getByLabelText("Canada")).toHaveAccessibilityState({ selected: true });
			expect(seedCalls(announce)).toHaveLength(0);
			drainAnnouncements();
			expect(seedCalls(announce)).toHaveLength(0);
		} finally {
			jest.useRealTimers();
		}
	});
});
