import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";

import { announcementGapFor } from "../../src/log/announcement-serializer.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

// A3.1: observe the production channel and committed UI independently. Frames
// are controlled to expose the old handler-before-commit emission; this harness
// does not emulate TalkBack or establish native event/audio completion.
function ownFrames() {
	const pending = new Map<number, (time: number) => void>();
	let nextId = 0;
	jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((callback) => {
		pending.set(++nextId, callback);
		return nextId;
	});
	const cancel = jest.spyOn(globalThis, "cancelAnimationFrame").mockImplementation((id) => {
		if (id != null) pending.delete(id);
	});
	return {
		pending,
		cancel,
		flush() {
			const callbacks = [...pending.values()];
			pending.clear();
			act(() => {
				for (const callback of callbacks) callback(0);
			});
		},
	};
}

beforeEach(() => {
	jest.useFakeTimers();
	jest.replaceProperty(Platform, "OS", "android");
});

afterEach(() => {
	try {
		cleanup();
	} finally {
		jest.useRealTimers();
		jest.restoreAllMocks();
	}
});

function recordAnnouncements() {
	const announce = jest
		.spyOn(AccessibilityInfo, "announceForAccessibility")
		.mockImplementation(() => {});
	announce.mockClear();
	return announce;
}

function chooseScotchAndIslay() {
	fireEvent.press(screen.getByLabelText(strings.logTypeScotch));
	fireEvent.press(screen.getByLabelText("Islay"));
	expect(screen.getByLabelText("Islay")).toHaveAccessibilityState({ selected: true });
}

describe("A3.1 committed Capture type-reset delivery", () => {
	test.each([
		["re-key", strings.logTypeBourbon, true],
		["deselect", strings.logTypeScotch, false],
	] as const)(
		"%s preserves first-choice identity/cask and delivers both reset copies only after the selected/dependent commit",
		(_kind, nextLabel, selected) => {
			const frames = ownFrames();
			const announce = recordAnnouncements();
			const view = render(<LogNew />);
			fireEvent.changeText(screen.getByTestId("log-flow-expression-input"), "Evening");
			fireEvent.press(screen.getByLabelText(strings.logTypeScotch));
			expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Evening");
			expect(announce).not.toHaveBeenCalled();
			expect(frames.pending.size).toBe(0);
			act(() => jest.advanceTimersByTime(7000));
			expect(announce).not.toHaveBeenCalled();
			expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Evening");

			// Preserve the real cask baseline instead of assuming Type owns it.
			fireEvent.press(screen.getByRole("button", { name: strings.flavorCaskCabSauvignon }));
			frames.flush();
			const caskCopy = strings.flavorCaskLensAnnouncementTemplate
				.replace("{cask}", () => strings.flavorCaskCabSauvignon)
				.replace("{flavors}", () => "Red Berries, Grapes, Spice");
			expect(announce.mock.calls.map(([message]) => message)).toEqual([caskCopy]);
			act(() => jest.advanceTimersByTime(announcementGapFor(caskCopy)));
			fireEvent.press(screen.getByRole("button", { name: "Red Berries" }));
			fireEvent.press(screen.getByLabelText("Islay"));

			// State at the actual channel call is the behavioral oracle. On the
			// original source the first reset fires with the old Type/identity.
			announce.mockImplementation(() => {
				expect(screen.getByLabelText(nextLabel)).toHaveAccessibilityState({ selected });
				expect(screen.queryByLabelText("Islay")).toBeNull();
				expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("");
			});
			fireEvent.press(screen.getByLabelText(nextLabel));
			expect(announce.mock.calls.map(([message]) => message)).toEqual([caskCopy]);
			expect(screen.getByLabelText(nextLabel)).toHaveAccessibilityState({ selected });
			expect(screen.queryByLabelText("Islay")).toBeNull();
			expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("");
			expect(
				screen.getByRole("button", { name: strings.flavorCaskCabSauvignon }),
			).toHaveAccessibilityState({ selected: true });
			expect(screen.getByRole("button", { name: "Red Berries" })).toHaveAccessibilityState({
				selected: true,
			});
			expect(
				within(screen.getByTestId("log-flow-flavor-chips"))
					.getAllByRole("button")
					.filter(
						(tile) =>
							typeof tile.props.testID === "string" && tile.props.testID.startsWith("flavor-tile-"),
					)
					.map((tile) => tile.props.accessibilityLabel),
			).toEqual(["Red Berries", "Grapes", "Spice"]);
			view.rerender(<LogNew />);
			expect(frames.pending.size).toBe(1);
			frames.flush();
			expect(announce.mock.calls.map(([message]) => message)).toEqual([
				caskCopy,
				strings.logOriginRekeyAnnouncement,
			]);
			const gap = announcementGapFor(strings.logOriginRekeyAnnouncement);
			act(() => jest.advanceTimersByTime(gap - 1));
			expect(announce).toHaveBeenCalledTimes(2);
			act(() => jest.advanceTimersByTime(1));
			expect(announce.mock.calls.map(([message]) => message)).toEqual([
				caskCopy,
				strings.logOriginRekeyAnnouncement,
				strings.logTypeDependentResetAnnouncement,
			]);
			frames.flush();
			act(() =>
				jest.advanceTimersByTime(announcementGapFor(strings.logTypeDependentResetAnnouncement)),
			);
			expect(announce).toHaveBeenCalledTimes(3);
			view.unmount();
			expect(frames.pending.size).toBe(0);
		},
	);

	test("independently committed re-keys remain FIFO while the frame waits", () => {
		const frames = ownFrames();
		const announce = recordAnnouncements();
		const view = render(<LogNew />);
		chooseScotchAndIslay();
		fireEvent.press(screen.getByLabelText(strings.logTypeBourbon));
		expect(screen.getByLabelText(strings.logTypeBourbon)).toHaveAccessibilityState({
			selected: true,
		});
		fireEvent.press(screen.getByLabelText(strings.logTypeRum));
		expect(screen.getByLabelText(strings.logTypeRum)).toHaveAccessibilityState({ selected: true });
		expect(announce).not.toHaveBeenCalled();
		expect(frames.pending.size).toBe(1);
		frames.flush();
		act(() =>
			jest.advanceTimersByTime(
				announcementGapFor(strings.logOriginRekeyAnnouncement) +
					2 * announcementGapFor(strings.logTypeDependentResetAnnouncement),
			),
		);
		expect(announce.mock.calls.map(([message]) => message)).toEqual([
			strings.logOriginRekeyAnnouncement,
			strings.logTypeDependentResetAnnouncement,
			strings.logTypeDependentResetAnnouncement,
		]);
		view.unmount();
		expect(frames.pending.size).toBe(0);
	});

	test("teardown after the first copy cancels the serialized dependent-reset copy", () => {
		const frames = ownFrames();
		const announce = recordAnnouncements();
		const view = render(<LogNew />);
		chooseScotchAndIslay();
		fireEvent.press(screen.getByLabelText(strings.logTypeBourbon));
		expect(announce).not.toHaveBeenCalled();
		frames.flush();
		expect(announce.mock.calls.map(([message]) => message)).toEqual([
			strings.logOriginRekeyAnnouncement,
		]);
		view.unmount();
		act(() =>
			jest.advanceTimersByTime(
				announcementGapFor(strings.logOriginRekeyAnnouncement) +
					announcementGapFor(strings.logTypeDependentResetAnnouncement),
			),
		);
		expect(announce.mock.calls.map(([message]) => message)).toEqual([
			strings.logOriginRekeyAnnouncement,
		]);
		expect(frames.pending.size).toBe(0);
	});

	test("real teardown cancels pending delivery and a late frame cannot announce", () => {
		const frames = ownFrames();
		const announce = recordAnnouncements();
		const view = render(<LogNew />);
		chooseScotchAndIslay();
		fireEvent.press(screen.getByLabelText(strings.logTypeBourbon));
		const lateFrame = [...frames.pending.values()][0];
		expect(lateFrame).toBeDefined();
		expect(announce).not.toHaveBeenCalled();
		view.unmount();
		expect(frames.cancel).toHaveBeenCalledTimes(1);
		expect(frames.pending.size).toBe(0);
		act(() => lateFrame?.(0));
		act(() => jest.runOnlyPendingTimers());
		expect(announce).not.toHaveBeenCalled();
	});
});
