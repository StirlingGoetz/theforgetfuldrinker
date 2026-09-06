import { BipolarSlider } from "@forgetfuldrinker/ui-native";
import { afterEach, expect, jest, test } from "@jest/globals";
import { fireEvent, render, screen, userEvent, within } from "@testing-library/react-native";
import { ScrollView, View } from "react-native";
import { __control } from "../../src/__mocks__/expo-router.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

const ids = ["sweet-dry", "light-full", "smooth-punchy"];
const controls = () => screen.UNSAFE_getAllByType(BipolarSlider);
const values = () => controls().map((node) => node.props.value);
function tap(axis: number, locationX: number) {
	const track = screen.getByTestId(`log-flow-slider-${ids[axis]}-track`);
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

test("3.6-C01 [P0] fresh unset axes follow Flavors in the sole scroll without a Spirit Type", () => {
	render(<LogNew />);
	expect(screen.queryByText("How intense?")).not.toBeNull();
	const scroll = screen.getByTestId("log-flow-scroll");
	expect(screen.UNSAFE_getAllByType(ScrollView)).toHaveLength(1);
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
	test(`3.6-C10 [P0] axis ${axis} alone becomes an answered midpoint then zero`, () => {
		render(<LogNew />);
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

test("3.6-C17 [P1] every caller maps null, midpoint, endpoints and sides to plain language", () => {
	render(<LogNew />);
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

test("3.6-C23/C25 [P1] flavor expansion and toggling preserve mixed axes and stay local", async () => {
	const user = userEvent.setup();
	render(<LogNew />);
	expect(screen.queryByText("How intense?")).not.toBeNull();
	const fetchSpy = jest.spyOn(globalThis, "fetch").mockImplementation(() => {
		throw new Error("Unexpected network call");
	});
	tap(0, 100);
	tap(2, 0);
	await user.press(screen.getByRole("button", { name: strings.logFlavorsMoreAccessibilityLabel }));
	await user.press(screen.getByRole("button", { name: "Honey" }));
	expect(values()).toEqual([0.5, null, 0]);
	expect(fetchSpy).not.toHaveBeenCalled();
	expect(__control.calls).toEqual([]);
});
