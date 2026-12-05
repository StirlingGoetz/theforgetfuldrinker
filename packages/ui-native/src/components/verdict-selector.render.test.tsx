import { afterEach, describe, expect, jest, test } from "@jest/globals";

declare const verdictTestImportBoundary: unique symbol;

import { colors } from "@forgetfuldrinker/design-tokens";
import {
	VerdictSelector,
	type VerdictSelectorOption,
	type VerdictSelectorProps,
} from "@forgetfuldrinker/ui-native";
import {
	act,
	cleanupAsync,
	fireEvent,
	render,
	screen,
	userEvent,
	within,
} from "@testing-library/react-native";
import { StrictMode, useLayoutEffect } from "react";
import { Platform, StyleSheet } from "react-native";

// Story 3.9 ATDD freeze — the shared VerdictSelector four-mode matrix (C05).
// The component is copy-free: every word, icon and accessible name below is
// caller-supplied, and the test asserts the component renders exactly those
// (the externalized-strings gate owns the no-literals rule for the package).
// The component at baseline is a deliberately wrong RED scaffold — replaced,
// not extended, by Task 2.

const ICONS = ["👎", "😐", "👍", "⭐"] as const;
const WORDS = ["Disliked", "Fine", "Liked", "Loved"] as const;
const LOCKED_LABEL = (word: string) => `Save entry as ${word}`;

const options: VerdictSelectorOption[] = WORDS.map((word, index) => ({
	value: word,
	word,
	icon: ICONS[index] ?? word,
	accessibilityLabel: LOCKED_LABEL(word),
}));

function mount(overrides: Partial<VerdictSelectorProps> = {}) {
	const onSelect = jest.fn<(value: string) => void>();
	render(
		<VerdictSelector
			mode="capture"
			options={options}
			value={null}
			onSelect={onSelect}
			{...overrides}
		/>,
	);
	return onSelect;
}

function button(word: string) {
	return screen.getByLabelText(LOCKED_LABEL(word));
}

function flattenMinSize(node: { props: { style?: unknown } }): {
	minWidth?: number | undefined;
	minHeight?: number | undefined;
} {
	const style = node.props.style;
	const resolved =
		typeof style === "function"
			? (style as (state: { pressed: boolean }) => unknown)({ pressed: false })
			: style;
	const flat = StyleSheet.flatten(resolved as never) ?? {};
	const sizeProps = flat as Record<string, number | undefined>;
	return {
		minWidth: sizeProps.minWidth,
		minHeight: sizeProps.minHeight,
	};
}

const tapFloor = 44; // The existing render fixture is iOS.

function assertSelected(word: string, selected: boolean): void {
	const state = button(word).props.accessibilityState as { selected?: boolean } | undefined;
	expect(state?.selected ?? false).toBe(selected);
}

describe("Story 3.9 VerdictSelector mode matrix (C05)", () => {
	test("3.9-C05 [P0] capture mode: every option is a pinned save gesture firing immediately with word+icon and caller SR labels — RED: wrong at baseline", async () => {
		const onSelect = mount({ mode: "capture" });
		const user = userEvent.setup();
		for (const [index, word] of WORDS.entries()) {
			const node = button(word);
			expect(within(node).getByText(WORDS[index] ?? word)).toBeTruthy();
			expect(within(node).getByText(ICONS[index] ?? "")).toBeTruthy();
			expect(node.props.accessibilityLabel).toBe(LOCKED_LABEL(word));
			await user.press(node);
			expect(onSelect).toHaveBeenCalledWith(word);
		}
		expect(onSelect).toHaveBeenCalledTimes(WORDS.length);
	});

	test("3.9-C05 [P0] capture mode states and tap floors: value marks selected; every target meets the platform minimum — RED: wrong at baseline", () => {
		expect(Platform.OS).toBe("ios");
		mount({ mode: "capture", value: "Liked" });
		assertSelected("Liked", true);
		assertSelected("Disliked", false);
		for (const word of WORDS) {
			const { minWidth, minHeight } = flattenMinSize(button(word));
			expect(minWidth ?? 0).toBeGreaterThanOrEqual(tapFloor);
			expect(minHeight ?? 0).toBeGreaterThanOrEqual(tapFloor);
		}
	});

	test("3.9-C05 [P0] filter mode: chip-style single-select with the All default (null ⇒ nothing selected) — RED: wrong at baseline", async () => {
		const onSelect = mount({ mode: "filter", value: null });
		const user = userEvent.setup();
		for (const word of WORDS) assertSelected(word, false);
		await user.press(button("Liked"));
		expect(onSelect).toHaveBeenCalledWith("Liked");
		expect(onSelect).toHaveBeenCalledTimes(1);
	});

	test("3.9-C05 [P0] filter mode: a recorded value selects exactly one chip (single-select) — RED: wrong at baseline", () => {
		mount({ mode: "filter", value: "Fine" });
		assertSelected("Fine", true);
		assertSelected("Liked", false);
		assertSelected("Loved", false);
	});

	test("3.9-C05 [P0] display mode: read-only word/icon for the recorded value — pressing never fires — RED: wrong at baseline", async () => {
		const onSelect = mount({ mode: "display", value: "Loved" });
		const node = button("Loved");
		expect(within(node).getByText("Loved")).toBeTruthy();
		expect(within(node).getByText("⭐")).toBeTruthy();
		const user = userEvent.setup();
		await user.press(node);
		expect(onSelect).not.toHaveBeenCalled();
	});

	// Story 4.5 wave-1 remediation (review obligation O1): the display branch
	// follows the chip-group read-mode house merge — ONE accessibility element
	// per option, the caller's label as the accessible name, the icon/word
	// children excluded from separate traversal, and NO selection state on a
	// read-only display element. Capture/filter keep their own controls.
	test("4.5-O1 [P0] display mode exposes exactly one merged accessibility element per option: accessible name = caller label, children not separately traversable, no selected state announced", () => {
		mount({ mode: "display", value: "Loved" });
		const merged = screen.getByLabelText(LOCKED_LABEL("Loved"));
		expect(merged.props.accessible).toBe(true);
		expect(merged.props.accessibilityLabel).toBe(LOCKED_LABEL("Loved"));
		// A read-only display element announces no selection state.
		expect(merged.props.accessibilityState).toBeUndefined();
		// Exactly one merged accessibility element carries the option's label.
		expect(screen.getAllByLabelText(LOCKED_LABEL("Loved"))).toHaveLength(1);
		// The icon and the word ride inside the merged element — neither is a
		// separately traversable accessibility element.
		expect(within(merged).getByText("⭐").props.accessible).toBe(false);
		expect(within(merged).getByText("Loved").props.accessible).toBe(false);
	});

	test("3.9-C05 [P0] edit mode: pre-selected at the recorded value; a single tap changes it immediately — RED: wrong at baseline", async () => {
		const onSelect = mount({ mode: "edit", value: "Fine" });
		const user = userEvent.setup();
		assertSelected("Fine", true);
		await user.press(button("Loved"));
		expect(onSelect).toHaveBeenCalledWith("Loved");
		expect(onSelect).toHaveBeenCalledTimes(1);
	});

	// Story 3.9 automation pass (loop step 7) — the pressed arm of the planned
	// default/selected/pressed matrix (ChipGroup 3.1 precedent): the shared
	// pressable target resolves the pressed background for capture buttons and
	// filter chips alike, driven through the real responder on the host view.
	test("3.9-C05 [P0] pressed state: capture buttons and filter chips resolve the pressed background through the shared target", async () => {
		// H1/F027 — the deferred press-out is advanced by a CONTROLLED clock
		// (Jest fake timers past Pressability's production minimum press
		// duration), never real elapsed time; the clock restores in finally on
		// every path so no fake timer leaks across the two mounts or to a
		// sibling suite.
		jest.useFakeTimers();
		try {
			const touch = {
				nativeEvent: {
					locationX: 0,
					locationY: 0,
					pageX: 0,
					pageY: 0,
					identifier: "1",
					target: "verdict-target",
					timestamp: 1,
					touches: [],
					changedTouches: [],
				},
				currentTarget: { measure: () => {} },
				persist: () => {},
			};
			const assertPressed = (word: string) => {
				const flatten = () =>
					(StyleSheet.flatten(button(word).props.style as never) ?? {}) as Record<string, unknown>;
				// M5/F092 retained-raw: the real responder grant/release probes are
				// Pressability contracts measured on the fake clock (F027) — userEvent
				// cannot represent the raw responder sequence.
				fireEvent(button(word), "responderGrant", touch);
				expect(flatten().backgroundColor).toBe(colors.bgRaised);
				fireEvent(button(word), "responderRelease", touch);
				// Pressability defers press-out past its 130 ms minimum press
				// duration: the controlled clock advances deterministically past
				// it inside act, so the reset assert samples the intended
				// boundary — never a 200 ms wall-clock guess.
				act(() => {
					jest.advanceTimersByTime(200);
				});
				expect(flatten().backgroundColor).toBeUndefined();
			};
			const capture = render(
				<VerdictSelector mode="capture" options={options} value={null} onSelect={() => {}} />,
			);
			assertPressed("Liked");
			capture.unmount();
			const filter = render(
				<VerdictSelector mode="filter" options={options} value={null} onSelect={() => {}} />,
			);
			assertPressed("Liked");
			filter.unmount();
		} finally {
			jest.useRealTimers();
		}
	});
});

function savedSelector(value: string | null, onSettled: () => void) {
	return (
		<VerdictSelector
			mode="capture"
			options={options}
			savedValue={value}
			savedLabel="Saved"
			savedAnimated={false}
			onSavedMorphSettled={onSettled}
		/>
	);
}

function ownedFrameClock() {
	const queued: Parameters<typeof requestAnimationFrame>[0][] = [];
	const request = jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((callback) => {
		queued.push(callback);
		return queued.length;
	});
	const cancel = jest.spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => {});
	const fire = async (index: number) => {
		const callback = queued[index];
		if (!callback) throw new Error(`Missing owned frame ${index}`);
		await act(async () => callback(0));
	};
	return { queued, request, cancel, fire };
}

afterEach(async () => {
	await cleanupAsync();
	jest.restoreAllMocks();
});

describe("8.6-A6 owned reduced-motion settlement", () => {
	test("8.6-A6 ownership latest callback rerender retains one pending handoff and settles once", async () => {
		const clock = ownedFrameClock();
		const first = jest.fn<() => void>();
		const latest = jest.fn<() => void>();
		const view = render(savedSelector("Liked", first));
		try {
			expect(screen.getByText("Saved")).toBeTruthy();
			expect(first).not.toHaveBeenCalled();
			expect(clock.request).toHaveBeenCalledTimes(1);
			await view.rerenderAsync(savedSelector("Liked", latest));
			expect(clock.request).toHaveBeenCalledTimes(1);
			expect(clock.cancel).not.toHaveBeenCalled();
			await clock.fire(0);
			await clock.fire(0);
			expect(first).not.toHaveBeenCalled();
			expect(latest).toHaveBeenCalledTimes(1);
			await view.rerenderAsync(savedSelector("Liked", latest));
			expect(clock.request).toHaveBeenCalledTimes(1);
		} finally {
			await view.unmountAsync();
		}
	});

	test("8.6-A6 ownership reset and replacement invalidate stale callbacks and permit a fresh save", async () => {
		const clock = ownedFrameClock();
		const settled = jest.fn<() => void>();
		const view = render(savedSelector("Liked", settled));
		try {
			expect(settled).not.toHaveBeenCalled();
			await view.rerenderAsync(savedSelector("Loved", settled));
			expect(clock.cancel).toHaveBeenCalledWith(1);
			await clock.fire(0);
			expect(settled).not.toHaveBeenCalled();
			await view.rerenderAsync(savedSelector(null, settled));
			expect(clock.cancel).toHaveBeenCalledWith(2);
			await clock.fire(1);
			expect(settled).not.toHaveBeenCalled();
			await view.rerenderAsync(savedSelector("Liked", settled));
			expect(clock.request).toHaveBeenCalledTimes(3);
			await clock.fire(2);
			await clock.fire(2);
			expect(settled).toHaveBeenCalledTimes(1);
		} finally {
			await view.unmountAsync();
		}
	});

	test("8.6-A6 ownership reset commit invalidates a queued callback before passive cleanup", async () => {
		const clock = ownedFrameClock();
		const settled = jest.fn<() => void>();
		function CommitBoundary({ value }: { value: string | null }) {
			useLayoutEffect(() => {
				if (value === null) clock.queued[0]?.(0);
			}, [value]);
			return savedSelector(value, settled);
		}
		const view = render(<CommitBoundary value="Liked" />);
		try {
			expect(clock.request).toHaveBeenCalledTimes(1);
			expect(settled).not.toHaveBeenCalled();
			await view.rerenderAsync(<CommitBoundary value={null} />);
			expect(settled).not.toHaveBeenCalled();
			expect(clock.cancel).toHaveBeenCalledWith(1);
		} finally {
			await view.unmountAsync();
		}
	});

	test("8.6-A6 ownership unmount cancels pending work and an already-queued callback stays inert", async () => {
		const clock = ownedFrameClock();
		const settled = jest.fn<() => void>();
		const view = render(savedSelector("Liked", settled));
		expect(settled).not.toHaveBeenCalled();
		await view.unmountAsync();
		expect(clock.cancel).toHaveBeenCalledWith(1);
		await clock.fire(0);
		expect(settled).not.toHaveBeenCalled();
	});

	test("8.6-A6 ownership effect replay replaces cancelled pending work without stranding or duplicate settlement", async () => {
		const clock = ownedFrameClock();
		const settled = jest.fn<() => void>();
		const view = render(<StrictMode>{savedSelector("Liked", settled)}</StrictMode>);
		try {
			expect(settled).not.toHaveBeenCalled();
			expect(clock.request).toHaveBeenCalledTimes(2);
			expect(clock.cancel).toHaveBeenCalledWith(1);
			await clock.fire(0);
			expect(settled).not.toHaveBeenCalled();
			await clock.fire(1);
			await clock.fire(1);
			expect(settled).toHaveBeenCalledTimes(1);
		} finally {
			await view.unmountAsync();
		}
	});
});
