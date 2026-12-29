import { BipolarSlider } from "@forgetfuldrinker/ui-native";
import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { act, fireEvent, render, screen, userEvent, within } from "@testing-library/react-native";
import { AccessibilityInfo, ScrollView, View } from "react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import * as runtime from "../../src/data/runtime-access.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// Heavy composed suites mount the full /log/new screen; the 5,000 ms default
// timed out under post-merge load on byte-identical trees (story 3.8 close).
jest.setTimeout(15000);

const ids = ["sweet-dry", "light-full", "smooth-punchy"];
const controls = () => screen.UNSAFE_getAllByType(BipolarSlider);
const values = () => controls().map((node) => node.props.value);
function tap(axis: number, locationX: number) {
	const track = screen.getByTestId(`log-flow-slider-${ids[axis]}-track`);
	// M5/F044 retained-raw: the measured layout + responderGrant/Release
	// sequence with synthesized touch coordinates is a real responder contract
	// userEvent cannot represent.
	fireEvent(track, "layout", { nativeEvent: { layout: { x: 30, y: 0, width: 200, height: 48 } } });
	const event = {
		nativeEvent: {
			locationX,
			locationY: 20,
			pageX: locationX + 30,
			pageY: 20,
			identifier: "1",
			target: "track",
			timestamp: 1,
			touches: [],
			changedTouches: [],
		},
	};
	fireEvent(track, "responderGrant", event);
	fireEvent(track, "responderRelease", event);
}
afterEach(() => {
	jest.restoreAllMocks();
	__control.reset();
});

describe("Story 3.6 capture intensity sliders", () => {
	test("3.6-C01 [P0] fresh unset axes follow Flavors in the sole vertical scroll without a Spirit Type", async () => {
		render(<LogNew />);
		expect(screen.queryByRole("adjustable")).toBeNull();
		await userEvent.setup().press(screen.getByTestId("journal-intensity"));
		expect(screen.queryByText("How intense?")).not.toBeNull();
		const scroll = screen.getByTestId("log-flow-scroll");
		// Re-pinned 2026-10-31 (cask-complete flavors): the visual flavor
		// picker's cask strip is a horizontal carousel INSIDE the sole vertical
		// page scroll (spec-pinned section anatomy) — the census counts
		// vertical containers only.
		const verticalScrolls = (
			screen.UNSAFE_getAllByType(ScrollView) as unknown as Array<{
				props: { horizontal?: boolean };
			}>
		).filter((node) => node.props.horizontal !== true);
		expect(verticalScrolls).toHaveLength(1);
		const sections = within(scroll)
			.UNSAFE_getAllByType(View)
			.map((node) => node.props.testID);
		expect(sections.indexOf("log-flow-intensity")).toBeGreaterThan(
			sections.indexOf("log-flow-flavors"),
		);
		expect(controls().map((node) => [node.props.leftLabel, node.props.rightLabel])).toEqual([
			["Sweet", "Dry"],
			["Light", "Full"],
			["Smooth", "Punchy"],
		]);
		expect(values()).toEqual([null, null, null]);
		for (const id of ids) expect(screen.queryByTestId(`log-flow-slider-${id}-marker`)).toBeNull();
		for (const control of screen.getAllByRole("adjustable")) {
			expect(control).toBeEnabled();
			expect(control).toHaveAccessibilityValue({ text: "Not answered" });
		}
	});

	for (const axis of [0, 1, 2]) {
		test(`3.6-C10 [P0] axis ${axis} alone becomes an answered midpoint then zero`, async () => {
			render(<LogNew />);
			expect(screen.queryByRole("adjustable")).toBeNull();
			await userEvent.setup().press(screen.getByTestId("journal-intensity"));
			expect(screen.queryByText("How intense?")).not.toBeNull();
			tap(axis, 100);
			const expected: (number | null)[] = [null, null, null];
			expected[axis] = 0.5;
			expect(values()).toEqual(expected);
			tap(axis, 0);
			expected[axis] = 0;
			expect(values()).toEqual(expected);
			expect(screen.getByTestId(`log-flow-slider-${ids[axis]}-marker`)).toBeTruthy();
		});
	}

	test("3.6-C17 [P1] every caller maps null, midpoint, endpoints and sides to plain language", async () => {
		render(<LogNew />);
		expect(screen.queryByRole("adjustable")).toBeNull();
		await userEvent.setup().press(screen.getByTestId("journal-intensity"));
		expect(screen.queryByText("How intense?")).not.toBeNull();
		for (const node of controls()) {
			const { leftLabel: left, rightLabel: right, getValueText } = node.props;
			expect([null, 0, 0.25, 0.5, 0.75, 1].map(getValueText)).toEqual([
				"Not answered",
				left,
				`closer to ${left}`,
				`midway between ${left} and ${right}`,
				`closer to ${right}`,
				right,
			]);
		}
	});

	test("3.6-C20/C21 [P0] mixed axes survive Spirit Type switch and deselect", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		expect(screen.queryByRole("adjustable")).toBeNull();
		await userEvent.setup().press(screen.getByTestId("journal-intensity"));
		expect(screen.queryByText("How intense?")).not.toBeNull();
		tap(0, 100);
		tap(2, 0);
		await user.press(screen.getByRole("button", { name: "Scotch" }));
		await user.press(screen.getByRole("button", { name: "Bourbon" }));
		expect(values()).toEqual([0.5, null, 0]);
		await user.press(screen.getByRole("button", { name: "Bourbon" }));
		expect(values()).toEqual([0.5, null, 0]);
		tap(1, 200);
		expect(values()).toEqual([0.5, 1, 0]);
	});

	// Sanctioned re-pin (cask-complete flavors, 2026-10-31): the "(+ more)"
	// expander driver is retired — the always-open visual picker renders every
	// flavor tile at once, so the arm toggles a tile directly. The slider/
	// invariants half (mixed axes preserved, no network, no navigation) is
	// byte-identical in intent.
	test("3.6-C23/C25 [P1] flavor toggling preserves mixed axes and stays local", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		expect(screen.queryByRole("adjustable")).toBeNull();
		await userEvent.setup().press(screen.getByTestId("journal-intensity"));
		expect(screen.queryByText("How intense?")).not.toBeNull();
		const fetchSpy = jest.spyOn(globalThis, "fetch").mockImplementation(() => {
			throw new Error("Unexpected network call");
		});
		tap(0, 100);
		tap(2, 0);
		await user.press(screen.getByRole("button", { name: "Palate, Honey" }));
		expect(values()).toEqual([0.5, null, 0]);
		expect(fetchSpy).not.toHaveBeenCalled();
		expect(__control.calls).toEqual([]);
	});

	test("3.6-C20/C22/C24 [P0/P1] populated dependent resets and identity preserve mixed intensity", async () => {
		const user = userEvent.setup();
		render(<LogNew />);
		expect(screen.queryByRole("adjustable")).toBeNull();
		await userEvent.setup().press(screen.getByTestId("journal-intensity"));
		tap(0, 100);
		tap(2, 0);
		await user.press(screen.getByRole("button", { name: "Scotch" }));
		await user.press(screen.getByRole("button", { name: "Islay" }));
		await user.press(screen.getByTestId("log-flow-distillery-field"));
		await user.press(screen.getByLabelText("Ardbeg"));
		// M5/F044: wholesale typing on the expression host (clear+type).
		await user.clear(screen.getByTestId("log-flow-expression-input"));
		await user.type(screen.getByTestId("log-flow-expression-input"), "Fixture Cask");
		expect(values()).toEqual([0.5, null, 0]);
		expect(screen.getByTestId("log-flow-distillery-field")).toHaveTextContent("Ardbeg");
		expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Fixture Cask");
		await user.press(screen.getByRole("button", { name: "Bourbon" }));
		expect(values()).toEqual([0.5, null, 0]);
		expect(screen.queryByRole("button", { name: "Islay" })).toBeNull();
		expect(screen.getByTestId("log-flow-distillery-field")).not.toHaveTextContent("Ardbeg");
		expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("");
		await user.press(screen.getByRole("button", { name: "Bourbon" }));
		expect(values()).toEqual([0.5, null, 0]);
	});

	test("3.6-C19/C25 [P1] only the initial focus-landing reads occur; adjustment has no announcement, persistence or network work", async () => {
		const queryRows = jest.fn<() => Promise<readonly unknown[]>>().mockResolvedValue([]);
		jest.spyOn(runtime, "createStoreQuery").mockReturnValue({ queryRows });
		const fetchSpy = jest.spyOn(globalThis, "fetch").mockImplementation(() => {
			throw new Error("network");
		});
		const xhrDescriptor = Object.getOwnPropertyDescriptor(globalThis, "XMLHttpRequest");
		const socketDescriptor = Object.getOwnPropertyDescriptor(globalThis, "WebSocket");
		const xhrSpy = jest.fn(() => {
			throw new Error("network");
		});
		const socketSpy = jest.fn(() => {
			throw new Error("network");
		});
		Object.defineProperty(globalThis, "XMLHttpRequest", { configurable: true, value: xhrSpy });
		Object.defineProperty(globalThis, "WebSocket", { configurable: true, value: socketSpy });
		try {
			const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockClear();
			__control.focus("root");
			render(<LogNew />);
			expect(screen.queryByRole("adjustable")).toBeNull();
			await userEvent.setup().press(screen.getByTestId("journal-intensity"));
			await act(async () => {});
			// Story 3.8: the mount seam reads are the two censuses plus exactly ONE
			// draft read (AD-14: one read); slider adjustment adds no reads.
			expect(queryRows).toHaveBeenCalledTimes(4);
			const timer = jest.spyOn(globalThis, "setTimeout");
			for (let axis = 0; axis < 3; axis++) tap(axis, 46);
			expect(values()).toEqual([0.23, 0.23, 0.23]);
			expect(queryRows).toHaveBeenCalledTimes(4);
			expect(fetchSpy).not.toHaveBeenCalled();
			expect(xhrSpy).not.toHaveBeenCalled();
			expect(socketSpy).not.toHaveBeenCalled();
			expect(timer).not.toHaveBeenCalled();
			expect(announce).not.toHaveBeenCalled();
			expect(__control.calls).toEqual([]);
			expect(screen.queryByTestId("loading-spinner")).toBeNull();
		} finally {
			if (xhrDescriptor) Object.defineProperty(globalThis, "XMLHttpRequest", xhrDescriptor);
			else Reflect.deleteProperty(globalThis, "XMLHttpRequest");
			if (socketDescriptor) Object.defineProperty(globalThis, "WebSocket", socketDescriptor);
			else Reflect.deleteProperty(globalThis, "WebSocket");
		}
	});

	for (const [axis, left, right] of [
		[0, "Sweet", "Dry"],
		[1, "Light", "Full"],
		[2, "Smooth", "Punchy"],
	] as const) {
		test(`3.6-C15/C17 [P1] axis ${axis} sequential actions retain exact poles and midpoint wording`, async () => {
			render(<LogNew />);
			expect(screen.queryByRole("adjustable")).toBeNull();
			await userEvent.setup().press(screen.getByTestId("journal-intensity"));
			tap(axis, 200);
			const control = () => screen.getByRole("adjustable", { name: `${left} to ${right}` });
			expect(control()).toHaveAccessibilityValue({ text: right });
			for (const [actionName, expected, text] of [
				["decrement", 0.5, `midway between ${left} and ${right}`],
				["decrement", 0, left],
				["increment", 0.5, `midway between ${left} and ${right}`],
				["increment", 1, right],
			] as const) {
				for (let step = 0; step < 5; step++)
					// M5/F044 retained-raw: an adjustable's accessibilityAction is an
					// AT/synthetic contract userEvent cannot express (RNTL 13.3.3).
					fireEvent(control(), "accessibilityAction", { nativeEvent: { actionName } });
				expect(values()[axis]).toBe(expected);
				expect(control()).toHaveAccessibilityValue({ text });
				expect(values().filter((_, index) => index !== axis)).toEqual([null, null]);
			}
		});
	}
});
