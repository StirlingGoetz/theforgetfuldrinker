import { BipolarSlider, type BipolarSliderProps } from "@forgetfuldrinker/ui-native";
import { describe, expect, jest, test } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Platform, StyleSheet, View } from "react-native";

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
		for (const [value, expectedMarkerCount] of [
			[null, 0],
			[0.23, 1],
		] as const) {
			test(`3.6-C02/C14 [P0] ${mode}/${value}: labels, honest state and no mount/layout/focus emission`, () => {
				const { onValueChange } = subject(mode, value);
				expect(screen.queryByText("Sweet")).not.toBeNull();
				expect(screen.getByText("Dry")).toBeTruthy();
				layout();
				fireEvent(control(), "focus");
				expect(control()).toHaveAccessibilityValue({ text: wording(value) });
				expect(onValueChange).not.toHaveBeenCalled();
				expect(screen.queryAllByTestId("axis-marker")).toHaveLength(expectedMarkerCount);
			});
		}
	}
	for (const [value, expectedMarkerCount, expectedLeft] of [
		[null, 0, undefined],
		[0, 1, "0%"],
		[0.23, 1, "23%"],
	] as const) {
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
			expect(screen.queryAllByTestId("axis-marker")).toHaveLength(expectedMarkerCount);
			expect(StyleSheet.flatten(screen.queryByTestId("axis-marker")?.props.style)?.left).toBe(
				expectedLeft,
			);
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
		[0.5, "decrement", 0.4],
		[0, "decrement", 0],
		[1, "increment", 1],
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
	for (const [value, expectedMarkerCount] of [
		[0.23, 1],
		[0, 1],
		[null, 0],
		[0.5, 1],
	] as const) {
		rerender(<BipolarSlider {...base} mode="edit" value={value} onValueChange={onValueChange} />);
		expect(control()).toHaveAccessibilityValue({ text: wording(value) });
		expect(screen.queryAllByTestId("axis-marker")).toHaveLength(expectedMarkerCount);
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

for (const mode of ["capture", "edit"] as const) {
	test(`3.6-C05/C11 [P0] ${mode} controlled marker follows each dragged position`, () => {
		const { onValueChange, rerender } = subject(mode, 0.23);
		layout();
		expect(screen.getByTestId("axis-marker")).toHaveStyle({ left: "23%" });
		fireEvent(track(), "responderGrant", touch(46));
		for (const [x, expected, left] of [
			[150, 0.75, "75%"],
			[0, 0, "0%"],
			[100, 0.5, "50%"],
		] as const) {
			fireEvent(track(), "responderMove", touch(x));
			expect(onValueChange).toHaveBeenLastCalledWith(expected);
			const calls = onValueChange.mock.calls.length;
			rerender(
				<BipolarSlider {...base} mode={mode} value={expected} onValueChange={onValueChange} />,
			);
			expect(screen.getByTestId("axis-marker")).toHaveStyle({ left });
			expect(control()).toHaveAccessibilityValue({ text: wording(expected) });
			expect(onValueChange).toHaveBeenCalledTimes(calls);
		}
		fireEvent(track(), "responderRelease", touch(100));
	});
}

for (const mode of ["capture", "edit"] as const) {
	test(`3.6-C05/C06/C07 [P1] ${mode} drag uses measured narrow and remeasured local geometry`, () => {
		const { onValueChange } = subject(mode, null);
		fireEvent(track(), "layout", {
			nativeEvent: { layout: { x: 175, y: 0, width: 40, height: 48 } },
		});
		tap(10);
		expect(onValueChange).toHaveBeenLastCalledWith(0.25);
		fireEvent(track(), "layout", {
			nativeEvent: { layout: { x: 175, y: 0, width: 100, height: 48 } },
		});
		tap(10);
		expect(onValueChange).toHaveBeenLastCalledWith(0.1);
		fireEvent(track(), "responderGrant", touch(10));
		for (const [x, expected] of [
			[75, 0.75],
			[-20, 0],
			[120, 1],
		] as const) {
			fireEvent(track(), "responderMove", touch(x));
			expect(onValueChange).toHaveBeenLastCalledWith(expected);
		}
		fireEvent(track(), "responderRelease", touch(120));
	});
	for (const width of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
		test(`3.6-C08 [P1] ${mode} rejects measured width ${width}`, () => {
			const { onValueChange } = subject(mode, null);
			fireEvent(track(), "layout", { nativeEvent: { layout: { x: 0, y: 0, width, height: 48 } } });
			tap(30);
			expect(onValueChange).not.toHaveBeenCalled();
		});
	}
	for (const coordinate of [undefined, Number.NaN, Number.POSITIVE_INFINITY]) {
		test(`3.6-C08 [P1] ${mode} rejects malformed coordinate ${coordinate}`, () => {
			const { onValueChange } = subject(mode, null);
			layout();
			const event = { nativeEvent: { ...touch(0).nativeEvent, locationX: coordinate } };
			fireEvent(track(), "responderGrant", event);
			fireEvent(track(), "responderMove", event);
			fireEvent(track(), "responderRelease", event);
			expect(onValueChange).not.toHaveBeenCalled();
		});
	}
	test(`3.6-C09 [P1] ${mode} yields vertical movement and resets on termination`, () => {
		const { onValueChange } = subject(mode, null);
		layout();
		fireEvent(track(), "responderGrant", touch(30));
		const vertical = { nativeEvent: { ...touch(32).nativeEvent, pageY: 100 } };
		fireEvent(track(), "responderMove", vertical);
		expect(track().props.onResponderTerminationRequest()).toBe(true);
		fireEvent(track(), "responderRelease", vertical);
		expect(onValueChange).not.toHaveBeenCalled();
		fireEvent(track(), "responderGrant", touch(30));
		fireEvent(track(), "responderTerminate", touch(30));
		fireEvent(track(), "responderRelease", touch(50));
		expect(onValueChange).not.toHaveBeenCalled();
		tap(100);
		expect(onValueChange).toHaveBeenLastCalledWith(0.5);
	});
}

for (const [platform, minimum] of [
	["ios", 44],
	["android", 48],
] as const) {
	test(`3.6-C18 [P1] ${platform} target floor and wrapping scalable labels`, () => {
		const original = Platform.OS;
		Object.defineProperty(Platform, "OS", { value: platform, configurable: true });
		try {
			subject("capture", null);
			const style = StyleSheet.flatten(track().props.style);
			expect(style.minHeight).toBeGreaterThanOrEqual(minimum);
			expect(style.minWidth).toBeGreaterThanOrEqual(minimum);
			for (const label of ["Sweet", "Dry"]) {
				const text = screen.getByText(label);
				expect(text.props.allowFontScaling).toBe(true);
				expect(text.props.numberOfLines).toBeUndefined();
				expect(text.props.maxFontSizeMultiplier).toBeUndefined();
			}
		} finally {
			Object.defineProperty(Platform, "OS", { value: original, configurable: true });
		}
	});
}

describe("Story 3.6 sequential controlled accessible adjustment", () => {
	for (const mode of ["capture", "edit"] as const) {
		for (const original of [0.2, 0.3, 0.12345678901234566]) {
			test(`3.6-C12/C15 [P0] ${mode} recovers exact ${original} after accessible reversal`, () => {
				const { onValueChange, rerender } = subject(mode, original);
				layout();
				expect(onValueChange).not.toHaveBeenCalled();
				expect(screen.getByTestId("axis-marker")).toHaveStyle({ left: `${original * 100}%` });
				const step = (actionName: string) => {
					fireEvent(control(), "accessibilityAction", { nativeEvent: { actionName } });
					const next = onValueChange.mock.calls.at(-1)?.[0];
					if (next === undefined) throw new Error("Expected an accessible adjustment");
					rerender(
						<BipolarSlider {...base} mode={mode} value={next} onValueChange={onValueChange} />,
					);
					return next;
				};
				step("increment");
				expect(step("decrement")).toBe(original);
				step("decrement");
				expect(step("increment")).toBe(original);
				// A precise pointer answer replaces any prior accessible origin unchanged.
				const pointer = 0.23456789012345677;
				tap(pointer * 200);
				expect(onValueChange).toHaveBeenLastCalledWith(pointer);
				rerender(
					<BipolarSlider {...base} mode={mode} value={pointer} onValueChange={onValueChange} />,
				);
				step("increment");
				expect(step("decrement")).toBe(pointer);
				// An independently supplied controlled value also starts a new sequence.
				rerender(<BipolarSlider {...base} mode={mode} value={0.3} onValueChange={onValueChange} />);
				expect(step("increment")).toBe(0.4);
				expect(step("decrement")).toBe(0.3);
			});
		}
		test(`3.6-C15/C16 [P1] ${mode} repeated actions reach exact midpoint and both endpoints`, () => {
			const { onValueChange, rerender } = subject(mode, 1);
			const step = (actionName: string) => {
				fireEvent(control(), "accessibilityAction", { nativeEvent: { actionName } });
				const next = onValueChange.mock.calls.at(-1)?.[0];
				if (next === undefined) throw new Error("Expected an accessible adjustment");
				rerender(
					<BipolarSlider {...base} mode={mode} value={next} onValueChange={onValueChange} />,
				);
				return next;
			};
			for (const [action, expected, text] of [
				["decrement", 0.5, "midway between Sweet and Dry"],
				["decrement", 0, "Sweet"],
				["increment", 0.5, "midway between Sweet and Dry"],
				["increment", 1, "Dry"],
			] as const) {
				for (let count = 0; count < 4; count++) step(action);
				expect(step(action)).toBe(expected);
				expect(control()).toHaveAccessibilityValue({ text });
			}
			expect(step("increment")).toBe(1);
			expect(step("decrement")).toBe(0.9);
		});
	}
});
