import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import {
	act,
	cleanup,
	cleanupAsync,
	fireEvent,
	render,
	screen,
	userEvent,
} from "@testing-library/react-native";
import { AccessibilityInfo, Platform, View } from "react-native";

import * as announcementSerializer from "../../src/log/announcement-serializer.ts";
import { createTypeAnnouncementHandoff } from "../../src/log/type-announcement-handoff.ts";
import { strings } from "../../src/strings/en.ts";
import LogNew from "./new.tsx";

const { announcementGapFor } = announcementSerializer;

// Replace only the Android event transport. Caller scheduling, serializer,
// committed UI and reset decisions execute. This does not emulate native TTS.
jest.mock(
	"../../modules/project015-type-feedback/index.tsx",
	() => ({
		TypeFeedbackBoundary: jest.requireActual<typeof import("react-native")>("react-native").View,
	}),
	{ virtual: true },
);

function ownFrames() {
	const pending = new Map<number, (time: number) => void>();
	let id = 0;
	jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((callback) => {
		pending.set(++id, callback);
		return id;
	});
	jest.spyOn(globalThis, "cancelAnimationFrame").mockImplementation((key) => {
		if (key != null) pending.delete(key);
	});
	return () => {
		const callbacks = [...pending.values()];
		pending.clear();
		act(() => {
			for (const callback of callbacks) callback(0);
		});
	};
}
beforeEach(() => {
	jest.useFakeTimers();
	jest.replaceProperty(Platform, "OS", "android");
	jest.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(true);
});
afterEach(() => {
	try {
		cleanup();
	} finally {
		jest.useRealTimers();
		jest.restoreAllMocks();
	}
});
async function mount() {
	const view = render(<LogNew />);
	await act(async () => {});
	return view;
}
// Select RN's boolean event overload for typed spy inspection; same API object.
const readerApi: {
	addEventListener: (
		name: "screenReaderChanged",
		listener: (enabled: boolean) => void,
	) => ReturnType<typeof AccessibilityInfo.addEventListener>;
} = AccessibilityInfo;
function record() {
	return jest
		.spyOn(AccessibilityInfo, "announceForAccessibility")
		.mockImplementation(() => {})
		.mockClear();
}
function feedback(label: string, eventType = 4, dispatchedAt = Date.now()) {
	fireEvent(screen.getByTestId("log-flow-type-feedback"), "feedback", {
		nativeEvent: { label, eventType, dispatchedAt },
	});
}
function settle(label: string) {
	act(() => jest.advanceTimersByTime(announcementGapFor(label)));
}
function prepare() {
	fireEvent.press(screen.getByLabelText(strings.logTypeScotch));
	fireEvent.press(screen.getByLabelText("Islay"));
}

describe("A3.1 native Type feedback boundary", () => {
	test("normal reader-OFF use retains no stale batch when the reader is later enabled", async () => {
		jest.mocked(AccessibilityInfo.isScreenReaderEnabled).mockResolvedValue(false);
		const subscribe = jest.spyOn(readerApi, "addEventListener").mockClear();
		const announce = record();
		await mount();
		prepare();
		fireEvent.press(screen.getByLabelText(strings.logTypeBourbon));
		fireEvent.press(screen.getByLabelText(strings.logTypeScotch));
		act(() => jest.advanceTimersByTime(19000));
		expect(announce).not.toHaveBeenCalled();
		const listener = subscribe.mock.calls.find(([name]) => name === "screenReaderChanged")?.[1] as (
			enabled: boolean,
		) => void;
		if (!listener) throw new Error("Missing reader subscription");
		act(() => listener(true));
		feedback(strings.logTypeScotch);
		settle(strings.logTypeScotch);
		expect(announce).not.toHaveBeenCalled();
		fireEvent.press(screen.getByLabelText("Islay"));
		fireEvent.press(screen.getByLabelText(strings.logTypeBourbon));
		feedback(strings.logTypeBourbon);
		settle(strings.logTypeBourbon);
		expect(announce.mock.calls.map(([copy]) => copy)).toEqual([
			`${strings.logOriginRekeyAnnouncement} ${strings.logTypeDependentResetAnnouncement}`,
		]);
	});

	test("newer reader event wins over initial query; OFF discards waiting work without replay", async () => {
		let resolveInitial!: (enabled: boolean) => void;
		jest.mocked(AccessibilityInfo.isScreenReaderEnabled).mockReturnValue(
			new Promise((resolve) => {
				resolveInitial = resolve;
			}),
		);
		const subscribe = jest.spyOn(readerApi, "addEventListener").mockClear();
		const announce = record();
		await mount();
		const listener = subscribe.mock.calls.find(([name]) => name === "screenReaderChanged")?.[1] as (
			enabled: boolean,
		) => void;
		if (!listener) throw new Error("Missing reader subscription");
		act(() => listener(true));
		prepare();
		fireEvent.press(screen.getByLabelText(strings.logTypeBourbon));
		feedback(strings.logTypeBourbon);
		await act(async () => resolveInitial(false));
		settle(strings.logTypeBourbon);
		expect(announce).toHaveBeenCalledTimes(1);
		fireEvent.press(screen.getByLabelText(strings.logTypeScotch));
		feedback(strings.logTypeScotch);
		act(() => listener(false));
		settle(strings.logTypeScotch);
		act(() => listener(true));
		feedback(strings.logTypeScotch);
		act(() => jest.runOnlyPendingTimers());
		expect(announce).toHaveBeenCalledTimes(1);
	});

	test("OFF then ON invalidates transferred Type work behind cask speech without cancelling other owners", async () => {
		const flush = ownFrames();
		const subscribe = jest.spyOn(readerApi, "addEventListener").mockClear();
		const announce = record();
		const createSerializer = announcementSerializer.createAnnouncementSerializer;
		const errors = jest.spyOn(console, "error");
		let serializer!: ReturnType<typeof createSerializer>;
		jest
			.spyOn(announcementSerializer, "createAnnouncementSerializer")
			.mockImplementation((deps) => {
				serializer = createSerializer(deps);
				return serializer;
			});
		const view = await mount();
		try {
			// This spy calls the REAL shared serializer; no fake handoff/queue.
			const submitted = jest.spyOn(serializer, "announce");
			const listener = subscribe.mock.calls.find(([name]) => name === "screenReaderChanged")?.[1];
			if (!listener) throw new Error("Missing reader subscription");
			const caskA = strings.flavorCaskLensAnnouncementTemplate
				.replace("{cask}", () => strings.flavorCaskCabSauvignon)
				.replace("{flavors}", () => "Red Berries, Grapes, Spice");
			const caskB = strings.flavorCaskLensAnnouncementTemplate
				.replace("{cask}", () => strings.flavorCaskPort)
				.replace("{flavors}", () => "Chocolate, Berries, Plums");
			const oldType = `${strings.logOriginRekeyAnnouncement} ${strings.logTypeDependentResetAnnouncement}`;
			prepare();
			await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
			fireEvent.press(screen.getByRole("button", { name: strings.flavorCaskCabSauvignon }));
			flush();
			fireEvent.press(screen.getByLabelText(strings.logTypeBourbon));
			feedback(strings.logTypeBourbon);
			settle(strings.logTypeBourbon);
			// The Type batch has LEFT the handoff while cask A still owns the gap.
			expect(submitted.mock.calls.map(([copy]) => copy)).toEqual([caskA, oldType]);
			expect(announce.mock.calls.map(([copy]) => copy)).toEqual([caskA]);
			fireEvent.press(screen.getByRole("button", { name: strings.flavorCaskPort }));
			flush();
			expect(submitted.mock.calls.map(([copy]) => copy)).toEqual([caskA, oldType, caskB]);
			act(() => listener(false));
			act(() => listener(true));
			const remaining = announcementGapFor(caskA) - announcementGapFor(strings.logTypeBourbon);
			expect(remaining).toBeGreaterThan(0);
			act(() => jest.advanceTimersByTime(remaining - 1));
			expect(announce.mock.calls.map(([copy]) => copy)).toEqual([caskA]);
			act(() => jest.advanceTimersByTime(1));
			expect(announce.mock.calls.map(([copy]) => copy)).toEqual([caskA, caskB]);
			act(() => jest.advanceTimersByTime(announcementGapFor(caskB)));
			expect(announce.mock.calls.map(([copy]) => copy)).toEqual([caskA, caskB]);
			// A genuine new committed Type transition in the new session delivers.
			fireEvent.press(screen.getByLabelText(strings.logTypeRum));
			feedback(strings.logTypeRum);
			settle(strings.logTypeRum);
			act(() =>
				jest.advanceTimersByTime(announcementGapFor(strings.logTypeDependentResetAnnouncement)),
			);
			expect(announce.mock.calls.map(([copy]) => copy)).toEqual([
				caskA,
				caskB,
				strings.logTypeDependentResetAnnouncement,
			]);
			// Real page teardown still owns permanent cancellation of all queued work.
			fireEvent.press(screen.getByRole("button", { name: strings.flavorCaskCabSauvignon }));
			flush();
			fireEvent.press(screen.getByLabelText(strings.logTypeScotch));
			feedback(strings.logTypeScotch);
			settle(strings.logTypeScotch);
			expect(submitted.mock.calls.at(-1)?.[0]).toBe(strings.logTypeDependentResetAnnouncement);
			await view.unmountAsync();
			expect(announce.mock.calls.map(([copy]) => copy)).toEqual([
				caskA,
				caskB,
				strings.logTypeDependentResetAnnouncement,
				caskA,
			]);
		} finally {
			try {
				await view.unmountAsync();
			} finally {
				await cleanupAsync();
				// React's awaited act still schedules a diagnostic microtask. This
				// drains jobs only; it cannot fire or discard a product timeout.
				jest.runAllTicks();
				expect(jest.getTimerCount()).toBe(0);
				expect(errors).not.toHaveBeenCalled();
			}
		}
	});

	test("feedback before the commit effect is retained; abandoned intent and teardown cannot add speech", () => {
		const announce = jest.fn<(copy: string) => void>();
		const owner = createTypeAnnouncementHandoff(announce);
		try {
			owner.setEnabled(true);
			owner.begin(strings.logTypeRum); // never commits
			const activation = owner.begin(strings.logTypeBourbon);
			owner.feedback({ label: strings.logTypeBourbon, eventType: 4, dispatchedAt: Date.now() });
			settle(strings.logTypeBourbon);
			expect(announce).not.toHaveBeenCalled();
			owner.commit(activation, [
				strings.logOriginRekeyAnnouncement,
				strings.logTypeDependentResetAnnouncement,
			]);
			settle(strings.logTypeBourbon);
			expect(announce.mock.calls).toEqual([
				[
					`${strings.logOriginRekeyAnnouncement} ${strings.logTypeDependentResetAnnouncement}`,
					expect.any(Function),
				],
			]);
		} finally {
			owner.cancel();
		}
	});

	test("iOS keeps original separate delivery and the actual boundary does not resolve Android native code", async () => {
		jest.replaceProperty(Platform, "OS", "ios");
		const announce = record();
		const view = await mount();
		prepare();
		fireEvent.press(screen.getByLabelText(strings.logTypeBourbon));
		expect(announce.mock.calls.map(([copy]) => copy)).toEqual([strings.logOriginRekeyAnnouncement]);
		act(() => jest.advanceTimersByTime(announcementGapFor(strings.logOriginRekeyAnnouncement)));
		expect(announce.mock.calls.map(([copy]) => copy)).toEqual([
			strings.logOriginRekeyAnnouncement,
			strings.logTypeDependentResetAnnouncement,
		]);
		view.unmount();
		const { TypeFeedbackBoundary } = jest.requireActual<
			typeof import("../../modules/project015-type-feedback/index.tsx")
		>("../../modules/project015-type-feedback/index.tsx");
		const boundary = render(
			<TypeFeedbackBoundary onFeedback={jest.fn()}>
				<View testID="ios-type-child" />
			</TypeFeedbackBoundary>,
		);
		expect(screen.getByTestId("ios-type-child")).toBeTruthy();
		boundary.unmount();
	});
	test.each([
		{ kind: "re-key", label: strings.logTypeBourbon, selected: true },
		{ kind: "deselect", label: strings.logTypeScotch, selected: false },
	])(
		"$kind waits beyond React/frame and retains identity, cask and exact reset order",
		async ({ label, selected }) => {
			const flush = ownFrames();
			const announce = record();
			const view = await mount();
			fireEvent.changeText(screen.getByTestId("log-flow-expression-input"), "Evening");
			fireEvent.press(screen.getByLabelText(strings.logTypeScotch));
			flush();
			act(() => jest.advanceTimersByTime(19000));
			expect(announce).not.toHaveBeenCalled();
			expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("Evening");
			await userEvent.setup().press(screen.getByTestId("journal-browse-palate"));
			fireEvent.press(screen.getByRole("button", { name: strings.flavorCaskCabSauvignon }));
			flush();
			const caskCopy = strings.flavorCaskLensAnnouncementTemplate
				.replace("{cask}", () => strings.flavorCaskCabSauvignon)
				.replace("{flavors}", () => "Red Berries, Grapes, Spice");
			act(() => jest.advanceTimersByTime(announcementGapFor(caskCopy)));
			fireEvent.press(screen.getByRole("button", { name: "Grapes" }));
			fireEvent.press(screen.getByLabelText("Islay"));
			announce.mockImplementation(() => {
				expect(screen.getByLabelText(label)).toHaveAccessibilityState({ selected });
				expect(screen.queryByLabelText("Islay")).toBeNull();
				expect(screen.getByTestId("log-flow-expression-input").props.value).toBe("");
			});
			fireEvent.press(screen.getByLabelText(label));
			view.rerender(<LogNew />);
			flush();
			// On 165 the frame already delivers Origin before this late native event.
			// Time-only/frame-only fixes fail this oracle regardless of their constant.
			act(() => jest.advanceTimersByTime(19000));
			expect(announce.mock.calls.map(([copy]) => copy)).toEqual([caskCopy]);
			feedback(label, selected ? 4 : 1); // focused deselect emits CLICKED; pressed label remains previous Type
			settle(label);
			expect(announce.mock.calls.map(([copy]) => copy)).toEqual([
				caskCopy,
				`${strings.logOriginRekeyAnnouncement} ${strings.logTypeDependentResetAnnouncement}`,
			]);
			act(() => jest.advanceTimersByTime(announcementGapFor(strings.logOriginRekeyAnnouncement)));
			expect(announce.mock.calls.map(([copy]) => copy)).toEqual([
				caskCopy,
				`${strings.logOriginRekeyAnnouncement} ${strings.logTypeDependentResetAnnouncement}`,
			]);
			expect(
				screen.getByRole("button", { name: strings.flavorCaskCabSauvignon }),
			).toHaveAccessibilityState({ selected: true });
			expect(screen.getByRole("button", { name: "Grapes" })).toHaveAccessibilityState({
				selected: true,
			});
			flush();
			act(() => jest.runOnlyPendingTimers());
			expect(announce).toHaveBeenCalledTimes(2);
		},
	);

	test("late click renews reservation; stale/wrong-label/unrelated events cannot unlock it", async () => {
		const flush = ownFrames();
		const announce = record();
		await mount();
		prepare();
		const stale = Date.now();
		act(() => jest.advanceTimersByTime(1));
		fireEvent.press(screen.getByLabelText(strings.logTypeBourbon));
		flush();
		expect(announce).not.toHaveBeenCalled();
		feedback(strings.logTypeBourbon, 4, stale);
		// Signed21 Mappers rows276/306: TextView SELECTED has null description.
		// Native reports that as empty; only the ViewGroup label can unlock.
		feedback("", 4);
		feedback(strings.logTypeScotch);
		feedback(strings.logTypeBourbon, 2048);
		act(() => jest.advanceTimersByTime(19000));
		expect(announce).not.toHaveBeenCalled();
		feedback(strings.logTypeBourbon);
		const half = announcementGapFor(strings.logTypeBourbon) / 2;
		act(() => jest.advanceTimersByTime(half));
		feedback(strings.logTypeBourbon, 1);
		act(() => jest.advanceTimersByTime(half));
		expect(announce).not.toHaveBeenCalled();
		act(() => jest.advanceTimersByTime(half));
		expect(announce.mock.calls.map(([copy]) => copy)).toEqual([
			`${strings.logOriginRekeyAnnouncement} ${strings.logTypeDependentResetAnnouncement}`,
		]);
	});

	test("separately committed re-keys wait for both native boundaries and retain FIFO", async () => {
		ownFrames();
		const announce = record();
		await mount();
		prepare();
		fireEvent.press(screen.getByLabelText(strings.logTypeBourbon));
		fireEvent.press(screen.getByLabelText(strings.logTypeRum));
		feedback(strings.logTypeRum);
		settle(strings.logTypeRum);
		expect(announce).not.toHaveBeenCalled();
		feedback(strings.logTypeBourbon);
		settle(strings.logTypeRum);
		act(() =>
			jest.advanceTimersByTime(
				announcementGapFor(strings.logOriginRekeyAnnouncement) +
					2 * announcementGapFor(strings.logTypeDependentResetAnnouncement),
			),
		);
		expect(announce.mock.calls.map(([copy]) => copy)).toEqual([
			`${strings.logOriginRekeyAnnouncement} ${strings.logTypeDependentResetAnnouncement}`,
			strings.logTypeDependentResetAnnouncement,
		]);
	});

	test("seeded first choice waits once; mount/unchanged commits do not announce", async () => {
		const flush = ownFrames();
		const announce = record();
		const view = await mount();
		// There is no activation yet: native feedback cannot invent a batch.
		act(() => jest.advanceTimersByTime(1));
		fireEvent.press(screen.getByLabelText(strings.logTypeIrish));
		flush();
		expect(announce).not.toHaveBeenCalled();
		feedback(strings.logTypeIrish);
		settle(strings.logTypeIrish);
		expect(announce.mock.calls.map(([copy]) => copy)).toEqual([
			`${strings.logOriginLabel}: Ireland`,
		]);
		view.rerender(<LogNew />);
		feedback(strings.logTypeIrish, 1);
		act(() => jest.runOnlyPendingTimers());
		expect(announce).toHaveBeenCalledTimes(1);
	});

	test.each(["waiting", "settling", "serializing"] as const)(
		"teardown while %s cancels speech and rejects late feedback",
		async (phase) => {
			ownFrames();
			const announce = record();
			const view = await mount();
			prepare();
			fireEvent.press(screen.getByLabelText(strings.logTypeBourbon));
			const lateFeedback = screen.getByTestId("log-flow-type-feedback").props.onFeedback;
			if (phase !== "waiting") feedback(strings.logTypeBourbon);
			if (phase === "serializing") settle(strings.logTypeBourbon);
			const expected =
				phase === "serializing"
					? [`${strings.logOriginRekeyAnnouncement} ${strings.logTypeDependentResetAnnouncement}`]
					: [];
			expect(announce.mock.calls.map(([copy]) => copy)).toEqual(expected);
			view.unmount();
			act(() => {
				lateFeedback({
					nativeEvent: { label: strings.logTypeBourbon, eventType: 1, dispatchedAt: Date.now() },
				});
				jest.runOnlyPendingTimers();
			});
			expect(announce.mock.calls.map(([copy]) => copy)).toEqual(expected);
		},
	);
});
