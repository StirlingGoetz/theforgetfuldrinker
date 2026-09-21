// Story 7.1 (DEV Task 2) — the serialized snapshot-writer queue. Replaces the
// ATDD RED scaffold stub (scaffold-correction convention: replaced, never
// extended).
//
// Contract (the story's COMMITTED state-transition table T-Q1…T-Q7 — the shared
// Epic 7 concurrency spine, proven ONCE here over port doubles; 7.2/7.5 consume
// it and never re-derive it): the queue serializes FILESYSTEM snapshot writes —
// ONE writer at a time, at most ONE queued follow-up, the queued job re-reads
// the DB when it RUNS (coalescing to latest — never a payload captured at
// enqueue). The queue is NOT the store's FIFO `writeQueue`, and meta bookkeeping
// NEVER rides the FIFO (direct `StoreRuntime.meta` upserts inside the pipeline).
// A pipeline THROW (the fatal process-death shape) rejects the run's callers
// with the ORIGINAL error and still advances the queue so a queued follow-up is
// never stranded.

import {
	runSnapshotWrite,
	type SnapshotWritePorts,
	type SnapshotWriteRequest,
	type SnapshotWriteResult,
} from "./atomicity.ts";

export type SnapshotQueuePorts = SnapshotWritePorts;

export interface SnapshotWriterQueue {
	enqueue(request: SnapshotWriteRequest): Promise<SnapshotWriteResult>;
}

type PendingRun = {
	request: SnapshotWriteRequest;
	resolvers: Array<(result: SnapshotWriteResult) => void>;
	rejecters: Array<(error: unknown) => void>;
};

export function createSnapshotWriterQueue(ports: SnapshotQueuePorts): SnapshotWriterQueue {
	let running = false;
	let queued: PendingRun | null = null;

	function startRun(slot: PendingRun): void {
		running = true;
		const run = runSnapshotWrite(ports, slot.request);
		// Every caller of THIS run — the original enqueuer plus any request that
		// coalesced into it — settles with the run's outcome (coalescing-to-latest:
		// the queued job read the store at ITS run time, so the outcome is the
		// latest truth for every waiting caller).
		run
			.then(
				(result) => {
					for (const resolve of slot.resolvers) resolve(result);
				},
				(error) => {
					for (const reject of slot.rejecters) reject(error);
				},
			)
			.finally(() => {
				running = false;
				const next = queued;
				queued = null;
				if (next) startRun(next);
			});
	}

	return {
		enqueue(request: SnapshotWriteRequest): Promise<SnapshotWriteResult> {
			return new Promise<SnapshotWriteResult>((resolve, reject) => {
				if (!running) {
					// T-Q1: idle → run on the first request; only one run may exist.
					startRun({ request, resolvers: [resolve], rejecters: [reject] });
					return;
				}
				if (queued === null) {
					// T-Q6: busy → exactly ONE queued follow-up.
					queued = { request, resolvers: [resolve], rejecters: [reject] };
					return;
				}
				// T-Q6: a request arriving while one is already queued COALESCES into
				// it (dropped — the queued job reads latest at its own run time).
				queued.resolvers.push(resolve);
				queued.rejecters.push(reject);
			});
		},
	};
}
