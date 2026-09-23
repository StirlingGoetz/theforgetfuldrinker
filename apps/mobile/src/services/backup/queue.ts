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
//
// Remediation wave 1 (queue-singleton-concurrency / f1-parallel-snapshot-
// writers / setup-retry-second-writer-path — one root cause, three findings):
// the single-writer state machine is now `createSnapshotWriterCore`, whose
// enqueue binds PORTS PER RUN (the state machine itself is instance-scoped,
// but the ONE process-level instance lives in `writer-runtime.ts` — the
// StoreRuntime/DraftRuntime runtime-accessor precedent — so T-Q1's "only one
// run may exist" holds across the whole process, not merely within one
// factory instance). `createSnapshotWriterQueue(ports)` is retained verbatim
// as the single-ports wrapper over the SAME machine (the committed T-Q1…T-Q7
// proofs ride it unchanged); a coalesced follow-up keeps the slot's own ports
// (the "latest" property lives in the run-time read seam the ports carry, not
// in the ports identity — every consumer resolves the same store/runtime
// singletons).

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

/**
 * The process-level writer core (remediation wave 1): the T-Q1…T-Q7 state
 * machine with ports bound per enqueue. 7.2/7.5 enqueue into and drain THE
 * same instance obtained from `writer-runtime.ts` — never a fresh factory.
 */
export interface SnapshotWriterCore {
	enqueue(ports: SnapshotQueuePorts, request: SnapshotWriteRequest): Promise<SnapshotWriteResult>;
	/**
	 * ADDITIVE observational counter (7.5 remediation wave 1, the straggler
	 * window): the monotonic count of enqueue CALLS this core has accepted —
	 * coalesced callers included (each one is a distinct caller awaiting
	 * settlement). Observation ONLY — it never schedules, never gates, and
	 * changes no T-Q state: the pre-restore drain re-sentinels until one of its
	 * own enqueues lands with no intervening caller. The T-Q1…T-Q7 semantics are
	 * untouched and every committed proof stays byte-green.
	 */
	enqueueCount(): number;
}

type PendingRun = {
	ports: SnapshotQueuePorts;
	request: SnapshotWriteRequest;
	resolvers: Array<(result: SnapshotWriteResult) => void>;
	rejecters: Array<(error: unknown) => void>;
};

export function createSnapshotWriterCore(): SnapshotWriterCore {
	let running = false;
	let queued: PendingRun | null = null;
	// The ADDITIVE observational counter (see SnapshotWriterCore.enqueueCount):
	// every accepted enqueue call bumps it — coalesced callers included.
	let enqueueCalls = 0;

	function startRun(slot: PendingRun): void {
		running = true;
		const run = runSnapshotWrite(slot.ports, slot.request);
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
		enqueueCount: () => enqueueCalls,
		enqueue(
			ports: SnapshotQueuePorts,
			request: SnapshotWriteRequest,
		): Promise<SnapshotWriteResult> {
			enqueueCalls += 1;
			return new Promise<SnapshotWriteResult>((resolve, reject) => {
				if (!running) {
					// T-Q1: idle → run on the first request; only one run may exist.
					startRun({ ports, request, resolvers: [resolve], rejecters: [reject] });
					return;
				}
				if (queued === null) {
					// T-Q6: busy → exactly ONE queued follow-up.
					queued = { ports, request, resolvers: [resolve], rejecters: [reject] };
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

/** The single-ports wrapper over the shared core (the committed T-Q seam shape). */
export function createSnapshotWriterQueue(ports: SnapshotQueuePorts): SnapshotWriterQueue {
	const core = createSnapshotWriterCore();
	return {
		enqueue(request: SnapshotWriteRequest): Promise<SnapshotWriteResult> {
			return core.enqueue(ports, request);
		},
	};
}
