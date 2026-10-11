import assert from "node:assert/strict";
import { describe, test } from "node:test";

// Step 6a hardening (Story 2.3 — design *automate row: "debounce edge-timing
// matrix") — sub-window boundary matrix over createDraftWriteScheduler
// (test-design-story-2-3.md contract pin-down §E). Complements debounce.test.ts
// (contract arms) with EDGE-TIMING shapes: trailing-edge at exactly 500 ms,
// changes inside the window resetting the edge, flush at/mid/after the edge,
// revert dances (pending and delivered), single-timer invariant, wide bursts.
//
// Time is INJECTED (deterministic manual clock) — zero real timers anywhere
// (§E flake ban). The fake clock fires due timers in chronological order
// (lowest id first on ties) and lets a firing timer reschedule.

import { createDraftWriteScheduler } from "./draft-writer.ts";

interface PendingTimer {
	fn: () => void;
	at: number;
}

/** Time-aware injected clock: absolute-time timers + deterministic advance. */
function fakeClock() {
	let now = 0;
	let nextId = 0;
	const timers = new Map<number, PendingTimer>();
	return {
		now: (): number => now,
		liveTimers: (): number => timers.size,
		setTimer(fn: () => void, ms: number): unknown {
			const id = ++nextId;
			timers.set(id, { fn, at: now + ms });
			return id;
		},
		clearTimer(id: unknown): void {
			timers.delete(id as number);
		},
		/** Advance the clock; fire every timer that comes due, in time order. */
		advance(ms: number): void {
			const target = now + ms;
			for (;;) {
				let pick: number | null = null;
				for (const [id, t] of timers) {
					if (t.at > target) continue;
					if (pick === null) {
						pick = id;
						continue;
					}
					const cur = timers.get(pick);
					if (cur && (t.at < cur.at || (t.at === cur.at && id < pick))) pick = id;
				}
				if (pick === null) break;
				const due = timers.get(pick);
				if (!due) break;
				timers.delete(pick);
				now = due.at;
				due.fn();
			}
			now = target;
		},
	};
}

function rig() {
	const clock = fakeClock();
	const writes: string[] = [];
	const scheduler = createDraftWriteScheduler({
		write: (payload) => writes.push(payload),
		setTimer: clock.setTimer,
		clearTimer: clock.clearTimer,
	});
	return { clock, writes, scheduler };
}

// F051 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("draft debounce timing window: the 500 ms trailing edge (6a-timing)", () => {
	test("6a-timing: sub-window burst (changes at 0/100/200/300/400 ms) coalesces to ONE write at the last payload's trailing edge", () => {
		const { clock, writes, scheduler } = rig();
		scheduler.schedule("p1"); // t=0, edge 500
		clock.advance(100);
		scheduler.schedule("p2"); // t=100, edge 600
		clock.advance(100);
		scheduler.schedule("p3"); // t=200, edge 700
		clock.advance(100);
		scheduler.schedule("p4"); // t=300, edge 800
		clock.advance(100);
		scheduler.schedule("p5"); // t=400, edge 900
		assert.equal(writes.length, 0, "nothing written inside the burst window");
		clock.advance(499); // t=899 — strictly before the trailing edge
		assert.equal(writes.length, 0, "edge-exact discipline: no write one ms early (t=899 < 900)");
		clock.advance(1); // t=900 — trailing edge of the LAST change
		assert.deepEqual(writes, ["p5"], "one write, LAST payload, exactly at last-change + 500 ms");
		assert.equal(clock.liveTimers(), 0, "no stray timers after the trailing edge");
		console.log(`[6a-timing sub-window burst] writes=${writes.length} fired at t=${clock.now()}`);
	});

	test("6a-timing: trailing edge fires at EXACTLY 500 ms — not at 499", () => {
		const { clock, writes, scheduler } = rig();
		scheduler.schedule("edge-payload"); // t=0, edge 500
		clock.advance(499);
		assert.equal(writes.length, 0, "1 ms before the edge: still debounced");
		clock.advance(1);
		assert.deepEqual(writes, ["edge-payload"], "at exactly +500 ms the write lands");
	});

	test("6a-timing: sustained typing across multiple window boundaries resets the edge every time (0/499/998 changes)", () => {
		const { clock, writes, scheduler } = rig();
		scheduler.schedule("type-1"); // edge 500
		clock.advance(499); // t=499
		scheduler.schedule("type-2"); // resets edge to 999
		clock.advance(499); // t=998
		scheduler.schedule("type-3"); // resets edge to 1498
		clock.advance(499); // t=1497
		assert.equal(
			writes.length,
			0,
			"three reschedules, three sub-window gaps: still zero writes at t=1497",
		);
		clock.advance(1); // t=1498 — last trailing edge
		assert.deepEqual(writes, ["type-3"], "only the final payload is ever written");
		assert.equal(clock.liveTimers(), 0);
		console.log(`[6a-timing sustained typing] reschedules=3 writes=${writes.length}`);
	});

	test("6a-timing: edge-tie order — a change 1 ms before the due edge fully resets it; the pre-change payload never lands", () => {
		const { clock, writes, scheduler } = rig();
		scheduler.schedule("about-to-expire"); // edge 500
		clock.advance(499); // t=499 — edge due in 1 ms
		scheduler.schedule("fresher"); // clears the due timer; new edge 999
		clock.advance(500); // t=999
		assert.deepEqual(writes, ["fresher"], "the expiring payload is superseded — exactly one write");
	});

	test("6a-timing: changes paced a full window apart write every time (edge at exactly +500, next change after it fires)", () => {
		const { clock, writes, scheduler } = rig();
		scheduler.schedule("paced-1"); // edge 500
		clock.advance(500); // t=500 — edge fires
		scheduler.schedule("paced-2"); // t=500, edge 1000
		clock.advance(500); // t=1000 — second edge fires
		assert.deepEqual(
			writes,
			["paced-1", "paced-2"],
			"≥500 ms pacing never coalesces across the edge",
		);
	});

	test("6a-timing: flush mid-window writes immediately and drains the pending timer (no re-fire at the edge)", () => {
		const { clock, writes, scheduler } = rig();
		scheduler.schedule("mid-window"); // edge 500
		clock.advance(250);
		scheduler.flush(); // t=250 — boundary flush
		assert.deepEqual(writes, ["mid-window"], "flush writes NOW, inside the window");
		assert.equal(clock.liveTimers(), 0, "flush drains the scheduled trailing edge");
		clock.advance(250); // t=500 — where the edge WOULD have fired
		assert.deepEqual(writes, ["mid-window"], "no second write at the drained edge");
	});

	test("6a-timing: flush after the trailing edge already fired is a no-op (edge and flush never double-write)", () => {
		const { clock, writes, scheduler } = rig();
		scheduler.schedule("already-fired"); // edge 500
		clock.advance(500); // edge fires
		scheduler.flush();
		assert.deepEqual(writes, ["already-fired"], "edge + late flush = exactly one write");
	});

	test("6a-timing: pending revert dance (p1 → p2 → p1 before the edge) writes p1 once — pending content rules, not history", () => {
		const { clock, writes, scheduler } = rig();
		scheduler.schedule("p1");
		scheduler.schedule("p2");
		scheduler.schedule("p1"); // differs from pending p2 — accepted (delivered=null)
		clock.advance(500);
		assert.deepEqual(
			writes,
			["p1"],
			"one write of the final pending payload, even when it equals an earlier change",
		);
		assert.equal(clock.liveTimers(), 0);
	});

	test("6a-timing: delivered revert dance (p1 flushed, then p2, then back to p1) re-writes p1; scheduling p1 unchanged afterwards never re-arms", () => {
		const { clock, writes, scheduler } = rig();
		scheduler.schedule("p1");
		scheduler.flush(); // delivered p1
		scheduler.schedule("p2"); // new pending
		scheduler.schedule("p1"); // pending p1 ≠ p2 — accepted (≠ delivered check applies only when idle)
		scheduler.flush();
		assert.deepEqual(
			writes,
			["p1", "p1"],
			"content returned to p1 differs from nothing pending — written again",
		);
		scheduler.schedule("p1"); // identical to delivered, idle — §E no-op discipline
		assert.equal(clock.liveTimers(), 0, "unchanged-after-delivery never re-arms a timer");
		clock.advance(2000);
		assert.deepEqual(writes, ["p1", "p1"], "no phantom third write");
	});

	test("6a-timing: single-timer invariant across a 40-op deterministic mix; burst of 50 coalesces to one write", () => {
		const { clock, writes, scheduler } = rig();
		const ops: string[] = [];
		for (let i = 0; i < 40; i++) {
			if (i % 5 === 4) {
				clock.advance(120);
				scheduler.flush();
				ops.push("flush");
			} else if (i % 3 === 2) {
				clock.advance(700);
				ops.push("advance-700");
			} else {
				scheduler.schedule(`mix-${i}`);
				ops.push(`schedule-mix-${i}`);
			}
			assert.ok(
				clock.liveTimers() <= 1,
				`single-timer invariant violated after op #${i} (${ops[ops.length - 1]}): ${clock.liveTimers()} live`,
			);
		}
		scheduler.flush();
		assert.equal(clock.liveTimers(), 0, "quiescent at end of mix");
		const mixWrites = writes.length;
		assert.ok(mixWrites > 0, "non-vacuous: the mixed schedule produced writes");

		const wide = rig();
		for (let i = 1; i <= 50; i++) {
			wide.scheduler.schedule(`burst-${i}`);
			assert.ok(wide.clock.liveTimers() <= 1, `burst invariant at #${i}`);
		}
		assert.equal(wide.clock.liveTimers(), 1, "a full burst holds exactly one pending timer");
		wide.clock.advance(500);
		assert.deepEqual(
			wide.writes,
			["burst-50"],
			"burst of 50 ⇒ exactly one write of the LAST payload",
		);
		console.log(
			`[6a-timing invariance] ops=${ops.length} mixWrites=${mixWrites} burstChanges=50 burstWrites=${wide.writes.length}`,
		);
	});
});
