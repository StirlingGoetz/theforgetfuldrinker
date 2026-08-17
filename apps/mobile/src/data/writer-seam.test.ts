import assert from "node:assert/strict";
import { test } from "node:test";

// ATDD Story 2.3 — AC2 A2-writer-seam arm (P1; test-design-story-2-3.md Coverage
// Plan: "two concurrent writers enqueue and execute serially (order capture);
// draft-write and meta-write never interleave mid-statement" — AD-4/AD-5 forward
// compat single-writer seam; 3.9's atomic capture and 7.5's restore lock compose
// on it without re-invention).
// L1 recording double with injected control: zero external imports; RED at
// baseline ae77ae4 — ./writer.ts absent.
//
// Pinned contract point from writer.ts:
//   - createWriteQueue() => { enqueue<T>(job: () => Promise<T>): Promise<T> } —
//     jobs execute strictly serially in enqueue order; no job starts before the
//     previously enqueued one settles.

import { createWriteQueue } from "./writer.ts";

test("A2-writer-seam: two concurrent writers execute strictly serially (order capture)", async () => {
	const queue = createWriteQueue();
	const events: string[] = [];
	let resolveA: () => void = () => {}; // executor runs synchronously; reassigned before use
	const gateA = new Promise<void>((resolve) => {
		resolveA = () => resolve();
	});
	const jobA = queue.enqueue(async () => {
		events.push("A:start");
		await gateA;
		events.push("A:end");
	});
	const jobB = queue.enqueue(async () => {
		events.push("B:start");
		events.push("B:end");
	});
	// B is enqueued behind a still-open A: it must not start mid-A.
	await Promise.resolve();
	assert.deepEqual(
		events,
		["A:start"],
		"writer B enqueued concurrently must NOT start while writer A is mid-flight (never interleave mid-statement)",
	);
	resolveA();
	await Promise.all([jobA, jobB]);
	assert.deepEqual(
		events,
		["A:start", "A:end", "B:start", "B:end"],
		"writers serialize: A completes fully before B begins (enqueue order)",
	);
	console.log(`[A2-writer-seam] order captured: ${events.join(" -> ")}`);
});

test("A2-writer-seam: the seam propagates results and rejections per-job, FIFO intact", async () => {
	const queue = createWriteQueue();
	const events: string[] = [];
	const ok = queue.enqueue(async () => {
		events.push("ok");
		return 7;
	});
	const boom = queue.enqueue(async () => {
		events.push("boom");
		throw new Error("writer failure surfaces per-job");
	});
	const tail = queue.enqueue(async () => {
		events.push("tail");
	});
	assert.equal(await ok, 7, "enqueue returns the job result");
	await assert.rejects(boom, /writer failure/, "a failing writer rejects its OWN promise");
	await tail;
	assert.deepEqual(
		events,
		["ok", "boom", "tail"],
		"a mid-queue failure does not strand later writers (queue drains FIFO)",
	);
});
