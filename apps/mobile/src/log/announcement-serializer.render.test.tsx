import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

import {
	ANNOUNCE_GAP_FLOOR_MS,
	ANNOUNCE_GAP_PER_CHAR_MS,
	announcementGapFor,
	createAnnouncementSerializer,
} from "./announcement-serializer.ts";

// Advisory remediation ADV-3.4-02 (A11Y-3.4-01) — serializer unit pins. The
// module imports react-native (house announcement channel), so it lives in the
// RENDER lane even though these arms are pure timing/ordering/cancel contracts
// driven entirely by jest fake timers through the injectable seams.

const SHORT_COPY = "Short."; // 6 chars → 300ms < floor → floor-bound gap
const LONG_COPY = "Origin options changed. Previous origin cleared."; // 48 chars → per-char bound

function makePair() {
	const announce = jest.fn<(message: string) => void>();
	const serializer = createAnnouncementSerializer({ announce });
	return { announce, serializer };
}

beforeEach(() => {
	jest.useFakeTimers();
});

afterEach(() => {
	jest.useRealTimers();
});

describe("ADV-3.4-02 announcement serializer (unit)", () => {
	test("a LONE announcement fires immediately and synchronously through the channel", () => {
		const { announce, serializer } = makePair();
		serializer.announce(SHORT_COPY);
		expect(announce).toHaveBeenCalledTimes(1);
		expect(announce).toHaveBeenCalledWith(SHORT_COPY);
		serializer.cancel();
	});

	test("the inter-utterance gap is max(1200ms floor, 50ms per announced char) on the copy just spoken", () => {
		expect(announcementGapFor(SHORT_COPY)).toBe(ANNOUNCE_GAP_FLOOR_MS);
		expect(announcementGapFor(LONG_COPY)).toBe(ANNOUNCE_GAP_PER_CHAR_MS * LONG_COPY.length);
		expect(ANNOUNCE_GAP_PER_CHAR_MS * LONG_COPY.length).toBeGreaterThan(ANNOUNCE_GAP_FLOOR_MS);
		const boundary = "x".repeat(ANNOUNCE_GAP_FLOOR_MS / ANNOUNCE_GAP_PER_CHAR_MS);
		expect(announcementGapFor(boundary)).toBe(ANNOUNCE_GAP_FLOOR_MS);
	});

	test("a back-to-back burst serializes: first sync, second only after the gap, both exactly once", () => {
		const { announce, serializer } = makePair();
		serializer.announce(LONG_COPY);
		serializer.announce(SHORT_COPY);
		// first fires synchronously; the second is NOT fired before the gap elapses
		expect(announce).toHaveBeenCalledTimes(1);
		expect(announce).toHaveBeenNthCalledWith(1, LONG_COPY);
		jest.advanceTimersByTime(announcementGapFor(LONG_COPY) - 1);
		expect(announce).toHaveBeenCalledTimes(1);
		jest.advanceTimersByTime(1);
		expect(announce).toHaveBeenCalledTimes(2);
		expect(announce).toHaveBeenNthCalledWith(2, SHORT_COPY);
		serializer.cancel();
	});

	test("three queued messages flush one at a time in push order, each gated on the previous copy's gap", () => {
		const { announce, serializer } = makePair();
		serializer.announce(SHORT_COPY);
		serializer.announce(LONG_COPY);
		serializer.announce(SHORT_COPY);
		expect(announce).toHaveBeenCalledTimes(1);
		jest.advanceTimersByTime(announcementGapFor(SHORT_COPY));
		expect(announce).toHaveBeenNthCalledWith(2, LONG_COPY);
		jest.advanceTimersByTime(announcementGapFor(LONG_COPY));
		expect(announce).toHaveBeenNthCalledWith(3, SHORT_COPY);
		expect(announce).toHaveBeenCalledTimes(3);
		serializer.cancel();
	});

	test("cancel clears the pending timer and drops every queued message; post-cancel announcements are no-ops", () => {
		const { announce, serializer } = makePair();
		serializer.announce(LONG_COPY);
		serializer.announce(SHORT_COPY);
		serializer.announce(SHORT_COPY);
		serializer.cancel();
		jest.advanceTimersByTime(1_000_000);
		expect(announce).toHaveBeenCalledTimes(1);
		expect(jest.getTimerCount()).toBe(0);
		serializer.announce(SHORT_COPY);
		expect(announce).toHaveBeenCalledTimes(1);
		expect(jest.getTimerCount()).toBe(0);
	});

	test("instances are fully independent — no module-level sticky timing state leaks across mounts", () => {
		const first = makePair();
		const second = makePair();
		first.serializer.announce(LONG_COPY);
		// a second instance announces its own lone copy synchronously even while
		// the first instance is mid-articulation (per-mount isolation)
		second.serializer.announce(SHORT_COPY);
		expect(second.announce).toHaveBeenCalledTimes(1);
		expect(second.announce).toHaveBeenCalledWith(SHORT_COPY);
		first.serializer.cancel();
		// cancelling the first never disturbs the second's pending flush
		second.serializer.announce(LONG_COPY);
		jest.advanceTimersByTime(announcementGapFor(SHORT_COPY));
		expect(second.announce).toHaveBeenNthCalledWith(2, LONG_COPY);
		second.serializer.cancel();
	});

	test("the injectable timer seams intercept scheduling verbatim (no dependency on globals)", () => {
		const announce = jest.fn<(message: string) => void>();
		const scheduled: Array<{ callback: () => void; delayMs: number }> = [];
		const setTimer = jest.fn((callback: () => void, delayMs: number) => {
			scheduled.push({ callback, delayMs });
			return scheduled.length as unknown as ReturnType<typeof setTimeout>;
		});
		const clearTimer = jest.fn();
		const serializer = createAnnouncementSerializer({ announce, setTimer, clearTimer });
		serializer.announce(LONG_COPY);
		serializer.announce(SHORT_COPY);
		expect(announce).toHaveBeenCalledTimes(1);
		expect(setTimer).toHaveBeenCalledTimes(1);
		expect(scheduled[0]?.delayMs).toBe(announcementGapFor(LONG_COPY));
		scheduled[0]?.callback();
		expect(announce).toHaveBeenNthCalledWith(2, SHORT_COPY);
		serializer.announce(LONG_COPY);
		serializer.cancel();
		expect(clearTimer).toHaveBeenCalledTimes(1);
	});
});
