import { BipolarSlider, type BipolarSliderProps } from "@forgetfuldrinker/ui-native";
import { describe, expect, jest, test } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { View } from "react-native";

const wording = (value: number | null) =>
	value === null
		? "Not answered"
		: value === 0.5
			? "midway between Sweet and Dry"
			: value === 0
				? "Sweet"
				: value === 1
					? "Dry"
					: value < 0.5
						? "closer to Sweet"
						: "closer to Dry";
const base = {
	leftLabel: "Sweet",
	rightLabel: "Dry",
	accessibilityLabel: "Sweet to Dry",
	getValueText: wording,
	testID: "axis",
};
const track = () => screen.getByTestId("axis-track");
const control = () => screen.getByRole("adjustable", { name: "Sweet to Dry" });
const layout = () =>
	fireEvent(track(), "layout", {
		nativeEvent: { layout: { x: 35, y: 0, width: 200, height: 48 } },
	});
const touch = (locationX: number) => ({
	nativeEvent: {
		locationX,
		locationY: 20,
		pageX: locationX + 35,
		pageY: 20,
		identifier: "1",
		target: "track",
		timestamp: 1,
		touches: [],
		changedTouches: [],
	},
});
// A stationary responder lifecycle: deliberately no move event.
const tap = (x: number) => {
	fireEvent(track(), "responderGrant", touch(x));
	fireEvent(track(), "responderRelease", touch(x));
};
function subject(
	mode: BipolarSliderProps["mode"],
	value: number | null,
	onValueChange = jest.fn<(value: number) => void>(),
) {
	return {
		onValueChange,
		...render(<BipolarSlider {...base} mode={mode} value={value} onValueChange={onValueChange} />),
	};
}

describe("Story 3.6 shared six-cell mode matrix", () => {
	for (const mode of ["capture", "edit"] as const) {
		for (const value of [null, 0.23]) {
			test(`3.6-C02/C14 [P0] ${mode}/${value}: labels, honest state and no mount/layout/focus emission`, () => {
				const { onValueChange } = subject(mode, value);
				expect(screen.queryByText("Sweet")).not.toBeNull();
				expect(screen.getByText("Dry")).toBeTruthy();
				layout();
				fireEvent(control(), "focus");
				expect(control()).toHaveAccessibilityValue({ text: wording(value) });
				expect(onValueChange).not.toHaveBeenCalled();
				if (value === null) expect(screen.queryByTestId("axis-marker")).toBeNull();
				else expect(screen.getByTestId("axis-marker")).toBeTruthy();
			});
		}
	}
	for (const value of [null, 0.23]) {
		test(`3.6-C13 [P1] read/${value}: static meaningful text and no adjustment handlers`, () => {
			subject("read", value);
			expect(screen.queryByText("Sweet")).not.toBeNull();
			expect(screen.getByText("Dry")).toBeTruthy();
			expect(screen.getByLabelText("Sweet to Dry")).toHaveAccessibilityValue({
				text: wording(value),
			});
			expect(screen.queryByRole("adjustable")).toBeNull();
			for (const node of screen.UNSAFE_getAllByType(View)) {
				for (const handler of [
					"onPress",
					"onPressIn",
					"onResponderGrant",
					"onResponderMove",
					"onResponderRelease",
					"onAccessibilityAction",
					"onStartShouldSetResponder",
					"onMoveShouldSetResponder",
				])
					expect(node.props[handler]).toBeUndefined();
				expect(node.props.accessibilityActions).toBeUndefined();
			}
			if (value === null) expect(screen.queryByTestId("axis-marker")).toBeNull();
			else expect(screen.getByTestId("axis-marker")).toBeTruthy();
			expect(screen.queryByText(/\d/)).toBeNull();
		});
	}
});

for (const mode of ["capture", "edit"] as const) {
	for (const [x, expected] of [
		[0, 0],
		[100, 0.5],
		[200, 1],
		[46, 0.23],
	] as const) {
		test(`3.6-C03/C04/C05 [P0] ${mode} stationary tap ${x} answers ${expected}`, () => {
			const { onValueChange, rerender } = subject(mode, null);
			expect(screen.queryByTestId("axis-track")).not.toBeNull();
			layout();
			tap(x);
			expect(onValueChange).toHaveBeenLastCalledWith(expected);
			rerender(
				<BipolarSlider {...base} mode={mode} value={expected} onValueChange={onValueChange} />,
			);
			expect(screen.getByTestId("axis-marker")).toBeTruthy();
			expect(control()).toHaveAccessibilityValue({ text: wording(expected) });
		});
	}
	for (const [value, actionName, expected] of [
		[null, "increment", 0.6],
		[null, "decrement", 0.4],
		[0.95, "increment", 1],
		[0.05, "decrement", 0],
		[0.5, "increment", 0.6],
	] as const) {
		test(`3.6-C15/C16 [P1] ${mode}/${value} ${actionName} emits ${expected}`, () => {
			const { onValueChange } = subject(mode, value);
			expect(screen.queryByRole("adjustable")).not.toBeNull();
			fireEvent(control(), "accessibilityAction", { nativeEvent: { actionName } });
			expect(onValueChange).toHaveBeenLastCalledWith(expected);
		});
	}
}

test("3.6-C11 [P0] controlled 0.23 → zero → null → midpoint emits nothing", () => {
	const { onValueChange, rerender } = subject("edit", 0.23);
	expect(screen.queryByRole("adjustable")).not.toBeNull();
	for (const value of [0.23, 0, null, 0.5]) {
		rerender(<BipolarSlider {...base} mode="edit" value={value} onValueChange={onValueChange} />);
		expect(control()).toHaveAccessibilityValue({ text: wording(value) });
		if (value === null) expect(screen.queryByTestId("axis-marker")).toBeNull();
		else expect(screen.getByTestId("axis-marker")).toBeTruthy();
	}
	expect(onValueChange).not.toHaveBeenCalled();
});

test("3.6-C12 [P0] edit away and back returns the exact original value", () => {
	const { onValueChange, rerender } = subject("edit", 0.23);
	expect(screen.queryByTestId("axis-track")).not.toBeNull();
	layout();
	tap(150);
	expect(onValueChange).toHaveBeenLastCalledWith(0.75);
	rerender(<BipolarSlider {...base} mode="edit" value={0.75} onValueChange={onValueChange} />);
	tap(46);
	expect(onValueChange).toHaveBeenLastCalledWith(0.23);
});
