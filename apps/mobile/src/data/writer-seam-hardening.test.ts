import assert from "node:assert/strict";
import { describe, test } from "node:test";

// Step 6a hardening (Story 2.3 — design *automate row, focus 4: "writer-seam
// starvation/cancel shapes") — adversarial shapes over the AD-4/AD-5 single-
// writer seam (writer.ts). Complements writer-seam.test.ts (serial-order and
// per-job rejection contract arms) with the failure-mode classes 3.9's atomic
// capture and 7.5's restore lock will lean on:
//   - starvation resistance (burst behind a gated long job, wide FIFO bursts);
//   - synchronous-throw jobs (fail before returning a promise);
//   - caller-abandonment ("cancel") — no cancel API exists by pinned contract;
//     an abandoned job still executes exactly once and never strands the tail;
//   - re-entrant enqueue from inside a running job (no deadlock, tail order);
//   - mixed-batch per-job independence at scale.
// Injected gates only — deterministic, zero real timers. Counters printed.

import { createWriteQueue } from "./writer.ts";

// F071 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("single-writer queue hardening: starvation/throw/re-entry/burst (6a-writer)", () => {
	test("6a-writer: starvation resistance — a burst behind a gated long job eventually all executes, exactly once, in order", async () => {
		const queue = createWriteQueue();
		const events: string[] = [];
		const runs = new Map<string, number>();
		let releaseLong: () => void = () => {};
		const longGate = new Promise<void>((resolve) => {
			releaseLong = () => resolve();
		});
		const long = queue.enqueue(async () => {
			events.push("long:start");
			await longGate;
			events.push("long:end");
			runs.set("long", (runs.get("long") ?? 0) + 1);
		});
		const burstJobs: Promise<void>[] = [];
		const BURST = 10;
		for (let i = 0; i < BURST; i++) {
			burstJobs.push(
				queue.enqueue(async () => {
					events.push(`burst-${i}`);
					runs.set(`burst-${i}`, (runs.get(`burst-${i}`) ?? 0) + 1);
				}),
			);
		}
		await Promise.resolve();
		assert.deepEqual(
			events,
			["long:start"],
			"no burst job starts while the long job holds the seam (never starve-split)",
		);
		releaseLong();
		await Promise.all([long, ...burstJobs]);
		assert.deepEqual(
			events,
			["long:start", "long:end", ...Array.from({ length: BURST }, (_, i) => `burst-${i}`)],
			"every queued job runs once the holder settles — strict enqueue order (no starvation, no reordering)",
		);
		for (const [job, count] of runs) assert.equal(count, 1, `${job} executed exactly once`);
		assert.equal(runs.size, BURST + 1, "non-vacuous: long job + full burst accounted");
		console.log(`[6a-writer starvation] jobs settled: ${runs.size}; each exactly once`);
	});

	test("6a-writer: a job that throws SYNCHRONOUSLY (before returning a promise) rejects its own promise and never poisons the tail", async () => {
		const queue = createWriteQueue();
		const events: string[] = [];
		const syncThrow = queue.enqueue(() => {
			events.push("sync-throw");
			throw new Error("sync-throw-before-promise");
		});
		const after = queue.enqueue(async () => {
			events.push("after");
		});
		await assert.rejects(syncThrow, /sync-throw-before-promise/, "sync throw surfaces per-job");
		await after;
		assert.deepEqual(
			events,
			["sync-throw", "after"],
			"the tail absorbs a sync throw; later jobs drain in order",
		);
	});

	test("6a-writer: caller-abandonment (cancel shape) — an un-awaited job still executes exactly once; the queue never skips it, the tail never strands", async () => {
		const queue = createWriteQueue();
		const events: string[] = [];
		let releaseAbandoned: () => void = () => {};
		const abandonedGate = new Promise<void>((resolve) => {
			releaseAbandoned = () => resolve();
		});
		// Enqueue, then the caller ABANDONS the promise (the pinned seam exposes no
		// cancel API by design). Rejection hygiene is kept by ATTACHING a settlement
		// tracker instead of a blind swallow: 6b review probe (mutant: the abandoned
		// job's returned promise rejecting post-effect) proved a bare hygiene catch
		// masks the settlement channel — the arm's event assertions alone stay green
		// while the abandoned job rejects. The tracker keeps the arm red on that
		// class without ever awaiting the job (the abandonment shape is preserved).
		let abandonedSettled: string | null = null;
		const abandoned = queue.enqueue(async () => {
			events.push("abandoned:start");
			await abandonedGate;
			events.push("abandoned:end");
		});
		void abandoned.then(
			() => {
				abandonedSettled = "resolved";
			},
			(err: unknown) => {
				abandonedSettled = `rejected: ${err instanceof Error ? err.name : String(err)}`;
			},
		); // caller walks away; settlement tracked, never awaited
		const follower = queue.enqueue(async () => {
			events.push("follower");
		});
		await Promise.resolve();
		assert.deepEqual(
			events,
			["abandoned:start"],
			"abandoned job begins and holds the seam like any other",
		);
		releaseAbandoned();
		await follower; // awaiting the FOLLOWER forces the chain past the abandoned job
		assert.deepEqual(
			events,
			["abandoned:start", "abandoned:end", "follower"],
			"abandonment never skips the job and never strands the tail",
		);
		assert.equal(
			abandonedSettled,
			"resolved",
			"the abandoned job still settles RESOLVED — hygiene is no settlement waiver " +
				"(6b probe: a bare catch masked a rejecting abandoned job green)",
		);
		console.log(
			`[6a-writer abandon] events: ${events.join(" -> ")}; settlement: ${abandonedSettled}`,
		);
	});

	test("6a-writer: re-entrant enqueue from INSIDE a running job — no deadlock; the inner job runs after the outer completes", async () => {
		const queue = createWriteQueue();
		const events: string[] = [];
		let innerPromise: Promise<void> | null = null;
		const outer = queue.enqueue(async () => {
			events.push("outer:start");
			innerPromise = queue.enqueue(async () => {
				events.push("inner:start");
				events.push("inner:end");
			});
			events.push("outer:end");
		});
		await outer;
		assert.ok(innerPromise, "the inner enqueue was captured");
		await innerPromise;
		assert.deepEqual(
			events,
			["outer:start", "outer:end", "inner:start", "inner:end"],
			"re-entrant enqueue appends to the tail — the inner job never preempts its own outer job",
		);
	});

	test("6a-writer: mixed batch independence at scale — 5×[resolve,reject] cycle; every resolve/rejection surfaces to ITS caller only", async () => {
		const queue = createWriteQueue();
		const events: string[] = [];
		const settled = { resolved: 0, rejected: 0 };
		const jobs: Promise<void>[] = [];
		for (let i = 0; i < 5; i++) {
			jobs.push(
				queue
					.enqueue(async () => {
						events.push(`ok-${i}`);
					})
					.then(() => {
						settled.resolved += 1;
					}),
			);
			jobs.push(
				queue
					.enqueue(async () => {
						events.push(`fail-${i}`);
						throw new Error(`fail-${i}-sentinel`);
					})
					.catch((err: unknown) => {
						assert.ok(
							err instanceof Error && err.message === `fail-${i}-sentinel`,
							"rejection carries ITS sentinel",
						);
						settled.rejected += 1;
					}),
			);
		}
		await Promise.all(jobs);
		assert.deepEqual(
			events,
			Array.from({ length: 5 }, (_, i) => [`ok-${i}`, `fail-${i}`]).flat(),
			"effects stay strictly FIFO across interleaved outcomes",
		);
		assert.deepEqual(settled, { resolved: 5, rejected: 5 }, "every job's outcome surfaced per-job");
		console.log(
			`[6a-writer mixed batch] resolved=${settled.resolved} rejected=${settled.rejected} events=${events.length}`,
		);
	});

	test("6a-writer: 100-job burst preserves exact FIFO end-to-end (wide-burst integrity)", async () => {
		const queue = createWriteQueue();
		const order: number[] = [];
		const jobs: Promise<void>[] = [];
		for (let i = 0; i < 100; i++) {
			jobs.push(
				queue.enqueue(async () => {
					order.push(i);
				}),
			);
		}
		await Promise.all(jobs);
		assert.deepEqual(
			order,
			Array.from({ length: 100 }, (_, i) => i),
			"all 100 jobs executed exactly once, in strict enqueue order",
		);
		console.log(`[6a-writer wide burst] jobs=${order.length} FIFO-verified`);
	});
});
