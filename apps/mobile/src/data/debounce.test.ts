import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC2 §E debounce contract (test-design-story-2-3.md contract
// pin-down §E: trailing-edge ≤500 ms coalescing into exactly one write with the
// LAST payload; boundary flush executes pending immediately; unchanged payload
// never schedules; timer/clock injected — zero real timers in tests, flake ban).
// L1 pure core: zero external imports; RED at baseline ae77ae4 — ./draft-writer.ts absent.
//
// Pinned contract points from draft-writer.ts:
//   - DRAFT_DEBOUNCE_WINDOW_MS === 500 (the 3.8 contract's persistence half).
//   - createDraftWriteScheduler({ write, setTimer, clearTimer }) =>
//     { schedule(payloadJson), flush() } — payloadJson is the serialized draft
//     string; write(payloadJson) is the store write seam (recording in-test).

import { createDraftWriteScheduler, DRAFT_DEBOUNCE_WINDOW_MS } from "./draft-writer.ts";

/** Injected timer harness — no real timers anywhere (§E flake ban). */
function fakeTimers() {
	let nextId = 0;
	const pending = new Map();
	return {
		pending,
		setTimer(fn: () => void, ms: number) {
			const id = ++nextId;
			pending.set(id, { fn, ms });
			return id;
		},
		clearTimer(id: unknown) {
			pending.delete(id);
		},
		/** Fire every timer whose delay <= windowMs (deterministic manual advance). */
		fireAll() {
			const fns = [...pending.values()].map((p) => p.fn);
			pending.clear();
			for (const fn of fns) fn();
		},
	};
}

// F052 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("draft debounce scheduler: the E-section 500 ms coalescing window (A2)", () => {
	test("§E window pin: DRAFT_DEBOUNCE_WINDOW_MS is 500 (3.8 contract, ≤500 ms batching)", () => {
		assert.equal(DRAFT_DEBOUNCE_WINDOW_MS, 500);
	});

	test("A2-debounce: burst of 5 changes coalesces into exactly ONE write carrying the LAST payload", () => {
		const timers = fakeTimers();
		const writes: string[] = [];
		const scheduler = createDraftWriteScheduler({
			write: (payload) => writes.push(payload),
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
		});
		const burst = ["p1", "p2", "p3", "p4", "p5"];
		for (const payload of burst) scheduler.schedule(payload);
		timers.fireAll();
		assert.deepEqual(
			writes,
			["p5"],
			"trailing-edge coalescing: a burst within ≤500 ms becomes one write of the LAST payload",
		);
		assert.equal(timers.pending.size, 0, "no stray scheduled timer after the trailing edge fires");
		console.log(`[A2-debounce burst] writes recorded: ${writes.length}`);
	});

	test("A2-debounce: a leading change waits for the trailing edge (no immediate write)", () => {
		const timers = fakeTimers();
		const writes: string[] = [];
		const scheduler = createDraftWriteScheduler({
			write: (payload) => writes.push(payload),
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
		});
		scheduler.schedule("first");
		assert.equal(writes.length, 0, "leading change never writes before the trailing edge");
		scheduler.schedule("second");
		assert.equal(writes.length, 0, "further changes reset the trailing edge — still no write");
		timers.fireAll();
		assert.deepEqual(writes, ["second"]);
	});

	test("A2-debounce: boundary flush executes the pending write immediately", () => {
		const timers = fakeTimers();
		const writes: string[] = [];
		const scheduler = createDraftWriteScheduler({
			write: (payload) => writes.push(payload),
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
		});
		scheduler.schedule("pending-at-background");
		scheduler.flush();
		assert.deepEqual(
			writes,
			["pending-at-background"],
			"app-background/close boundary: flush() writes the pending payload immediately (§E)",
		);
		assert.equal(
			timers.pending.size,
			0,
			"flush drains the pending timer (no trailing-edge re-fire)",
		);
		timers.fireAll();
		assert.deepEqual(
			writes,
			["pending-at-background"],
			"after flush, no trailing-edge re-fire duplicates the write (last-write-once)",
		);
	});

	test("A2-debounce: flush with nothing pending is a no-op", () => {
		const timers = fakeTimers();
		const writes: string[] = [];
		const scheduler = createDraftWriteScheduler({
			write: (payload) => writes.push(payload),
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
		});
		scheduler.flush();
		assert.equal(writes.length, 0);
	});

	test("A2-debounce: an unchanged payload never schedules", () => {
		const timers = fakeTimers();
		const writes: string[] = [];
		const scheduledDelays: number[] = [];
		const scheduler = createDraftWriteScheduler({
			write: (payload) => writes.push(payload),
			setTimer: (fn: () => void, ms: number) => {
				scheduledDelays.push(ms);
				return timers.setTimer(fn, ms);
			},
			clearTimer: timers.clearTimer,
		});
		scheduler.schedule("unchanged-payload");
		scheduler.flush();
		const baselineScheduled = scheduledDelays.length;
		scheduler.schedule("unchanged-payload");
		assert.equal(
			scheduledDelays.length,
			baselineScheduled,
			"a no-op interaction (identical serialized payload) must not schedule a write (§E no-op discipline)",
		);
		assert.deepEqual(writes, ["unchanged-payload"], "only the first write recorded");
	});
});
