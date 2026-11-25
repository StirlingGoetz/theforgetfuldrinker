// The process snapshot scheduler: one running job and at most one coalesced
// snapshot follow-up, ports bound per enqueue and entries read at execution.
// The production singleton lives in writer-runtime.ts. Provider operations also
// share the acquisition-proof file slot, so remounts cannot race native I/O.
// This scheduler is separate from the store FIFO used for journal/bookkeeping SQL.
// Original-error rejection fans out to every waiting caller and advances the queue.

import {
	runSnapshotWrite,
	type SnapshotWritePorts,
	type SnapshotWriteRequest,
	type SnapshotWriteResult,
} from "./atomicity.ts";
import { isWellFormedFolderReference } from "./ports.ts";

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
	/**
	 * Observe each actual run's settlement exactly once, without enqueueing work.
	 * The optional shape preserves existing injected writer doubles; production
	 * always supplies it. Unsubscription is idempotent and suppresses later calls.
	 */
	observeSettlement?(observer: () => void): () => void;
}

type PendingRun = {
	ports: SnapshotQueuePorts;
	request: SnapshotWriteRequest;
	resolvers: Array<(result: SnapshotWriteResult) => void>;
	rejecters: Array<(error: unknown) => void>;
};

function sameSetupReference(left: unknown, right: unknown): boolean {
	if (left === right) return true;
	return (
		isWellFormedFolderReference(left) &&
		isWellFormedFolderReference(right) &&
		left.platform === right.platform &&
		left.uri === right.uri &&
		left.displayName === right.displayName
	);
}

export function createSnapshotWriterCore(): SnapshotWriterCore {
	let running = false;
	let queued: PendingRun | null = null;
	// The ADDITIVE observational counter (see SnapshotWriterCore.enqueueCount):
	// every accepted enqueue call bumps it — coalesced callers included.
	let enqueueCalls = 0;
	const settlementObservers = new Set<() => void>();
	const notifySettlement = () => {
		// Observers are display reconcilers, never schedulers. Isolate a faulty
		// observer so it cannot change caller outcomes or T-Q queue advancement.
		for (const observer of [...settlementObservers]) {
			try {
				observer();
			} catch {
				// Observation has no writer-side error surface.
			}
		}
	};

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
					notifySettlement();
					for (const resolve of slot.resolvers) resolve(result);
				},
				(error) => {
					notifySettlement();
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
		observeSettlement(observer) {
			settlementObservers.add(observer);
			let subscribed = true;
			return () => {
				if (!subscribed) return;
				subscribed = false;
				settlementObservers.delete(observer);
			};
		},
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
				const setupRequested =
					request.folderReference !== null && request.folderReference !== undefined;
				const scheduledSetupMatches = sameSetupReference(
					request.folderReference,
					queued.request.folderReference,
				);
				queued.resolvers.push((result) => {
					// Sharing a completed run cannot prove setup bookkeeping for an
					// unexecuted different-grant request. Preserve the scheduler and
					// existing manual retry outcome without inventing another slot.
					resolve(
						result.status === "committed" && setupRequested && !scheduledSetupMatches
							? {
									status: "failed",
									failedStep: "bookkeeping",
									cause: "backup setup coalesced into a different folder operation",
								}
							: result,
					);
				});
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
