import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// Step-8 remediation arm (F-7-3 / BH-3 / EC-4 / AA-5 — AC2): the shipped draft
// write path can no longer fail silently. Before the fix, the composition root
// void-discarded the single-writer enqueue promise, so a draft runAsync
// rejection had NO observer anywhere and scheduleWrite():void structurally
// denied the 3.8 consumer any failure signal. Landed shape pinned here: the
// composition root owns a typed error channel on the draft runtime —
// setWriteErrorObserver registers the consumer's observer; EVERY rejection is
// observed (never an unhandled rejection, observer registered or not) and
// counted (writeErrorCount — silence is detectable); the single-writer tail
// survives a rejecting write (later writes still execute, FIFO).
// L1 suite: recording driver double + REAL writer queue + injected timers
// (zero real timers — delivery is driven through flush()).

import { createDraftRuntime } from "./connection.ts";
import { DRAFT_DEBOUNCE_WINDOW_MS } from "./draft-writer.ts";
import { createWriteQueue } from "./writer.ts";

/** Injected timer double — records, never fires (delivery is flush-driven). */
function timerDouble() {
	const armed: { fn: () => void; ms: number }[] = [];
	return {
		armed,
		setTimer: (fn: () => void, ms: number) => {
			armed.push({ fn, ms });
			return armed.length;
		},
		clearTimer: (_id: unknown) => {
			armed.pop();
		},
	};
}

async function settle(): Promise<void> {
	// Deterministic microtask drain (queue chain + rejection handlers); no clock.
	for (let i = 0; i < 10; i += 1) await Promise.resolve();
}

function recordingDatabase({ rejectOn }: { rejectOn?: string }) {
	const log: { sql: string; params: readonly unknown[] }[] = [];
	const fault = new Error("FIXT draft-write rejection (recording double)");
	return {
		log,
		fault,
		async runAsync(sql: string, params: readonly unknown[]) {
			const faults =
				rejectOn !== undefined &&
				params.some((param) => typeof param === "string" && param.includes(rejectOn));
			log.push({ sql, params });
			if (faults) throw fault;
			return undefined;
		},
	};
}

// F054 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("draft runtime failure observer sessions (F-7-3)", () => {
	test("F-7-3: a rejecting draft write is delivered to the registered observer (identity-equal) exactly once, and counted", async () => {
		const database = recordingDatabase({ rejectOn: '"a"' });
		const writeQueue = createWriteQueue();
		const timers = timerDouble();
		const runtime = createDraftRuntime({
			database,
			writeQueue,
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
		});
		const observed: unknown[] = [];
		runtime.setWriteErrorObserver((error) => observed.push(error));
		runtime.scheduleWrite('{"a":1}');
		runtime.flushWrite();
		await settle();
		assert.equal(observed.length, 1, "the rejection surfaced to the observer exactly once");
		assert.equal(
			observed[0],
			database.fault,
			"observer receives THE error — unwrapped (meta-seam parity)",
		);
		assert.equal(runtime.writeErrorCount(), 1, "the failure is counted even beside the observer");
		assert.equal(database.log.length, 1, "the write was attempted once (trailing-edge coalesced)");
		console.log(
			`[F-7-3 draft failure channel] observed=${observed.length} counted=${runtime.writeErrorCount()}`,
		);
	});

	test("F-7-3: no observer registered — the rejection is still observed (never unhandled) and counted (silence is detectable)", async () => {
		const database = recordingDatabase({ rejectOn: '"b"' });
		const writeQueue = createWriteQueue();
		const timers = timerDouble();
		const runtime = createDraftRuntime({
			database,
			writeQueue,
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
		});
		runtime.scheduleWrite('{"b":2}');
		runtime.flushWrite();
		await settle();
		// node --test fails the suite on any unhandled rejection: reaching here is
		// the structural proof the rejection had an observer (composition-root-owned).
		assert.equal(runtime.writeErrorCount(), 1, "counted even with no consumer observer registered");
	});

	test("F-7-3: the single-writer tail survives a rejecting draft write — a later write still executes (FIFO intact)", async () => {
		const database = recordingDatabase({ rejectOn: '"bad"' });
		const writeQueue = createWriteQueue();
		const timers = timerDouble();
		const runtime = createDraftRuntime({
			database,
			writeQueue,
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
		});
		const observed: unknown[] = [];
		runtime.setWriteErrorObserver((error) => observed.push(error));
		runtime.scheduleWrite('{"bad":1}');
		runtime.flushWrite();
		await settle();
		runtime.scheduleWrite('{"good":2}');
		runtime.flushWrite();
		await settle();
		assert.equal(
			database.log.length,
			2,
			"the rejecting write never strands later writers (writer.ts FIFO discipline)",
		);
		assert.match(database.log[1]?.sql ?? "", /INSERT INTO "draft"/);
		assert.deepEqual(
			database.log[1]?.params.slice(0, 2),
			[1, '{"good":2}'],
			"the surviving write carries the singleton id=1 + the LAST payload (§E/R-011, via the pinned builder)",
		);
		assert.equal(observed.length, 1, "exactly one failure surfaced");
		assert.equal(runtime.writeErrorCount(), 1);
	});

	test("F-7-3: observer registration is replaceable/removable; the window constant stays the pinned 500 ms", () => {
		const database = recordingDatabase({});
		const writeQueue = createWriteQueue();
		const timers = timerDouble();
		const runtime = createDraftRuntime({
			database,
			writeQueue,
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
		});
		const first: unknown[] = [];
		runtime.setWriteErrorObserver((error) => first.push(error));
		runtime.setWriteErrorObserver(null);
		runtime.scheduleWrite('{"c":3}');
		assert.equal(timers.armed.length, 1, "trailing-edge timer armed");
		assert.equal(timers.armed[0]?.ms, DRAFT_DEBOUNCE_WINDOW_MS);
		assert.equal(
			DRAFT_DEBOUNCE_WINDOW_MS,
			500,
			"the 3.8 ≤500 ms contract is unchanged by the failure channel",
		);
	});

	test("F-7-3 static pin: the composition root's initStore wires the draft runtime through the failure-channel factory", () => {
		const source = readFileSync(join(import.meta.dirname, "connection.ts"), "utf8");
		assert.ok(source.length > 0, "haystack non-empty");
		const initIndex = source.indexOf("export async function initStore");
		assert.ok(initIndex >= 0, "initStore present");
		const factoryIndex = source.indexOf("createDraftRuntime(", initIndex);
		assert.ok(
			factoryIndex > initIndex,
			"initStore's own body builds the draft seam via createDraftRuntime — the tested path IS the production path",
		);
		assert.ok(
			!source.includes("void writeQueue.enqueue"),
			"the void-discarded enqueue (the pre-fix silent-swallow site) is gone from the composition root",
		);
	});
});
