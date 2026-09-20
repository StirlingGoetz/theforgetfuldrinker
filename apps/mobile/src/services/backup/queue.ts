// Story 7.1 RED SCAFFOLD — the serialized snapshot-writer queue, intentionally NOT
// implemented. Every invocation throws the fail-closed scaffold marker so the
// T-Q spine's scaffolded case (7.1-UNIT-002 TQ3-1 — the rename atomicity seam)
// fails BEHAVIORALLY with expected-vs-received assertions — never an import/
// compile/skip/zero-work RED (the 3.8 `draft-payload.ts` scaffold precedent).
// Story 7.1 DEV Task 2 REPLACES this stub, never extends it; names are
// scaffold-suggested, final at implementation.
//
// Planned contract (the story's COMMITTED state-transition table T-Q1…T-Q7 — the
// binding before durability/concurrency ATDD; this scaffold pins ONLY row T-Q3,
// the dispatch's bounded floor): the queue serializes FILESYSTEM snapshot writes —
// ONE writer at a time, at most ONE queued follow-up, the queued job re-reads the
// DB when it RUNS (coalescing to latest). The queue is NOT the store's FIFO
// `writeQueue`, and meta bookkeeping NEVER rides the FIFO (direct
// `StoreRuntime.meta` upserts). Rows T-Q1/T-Q2/T-Q4–T-Q7 are the DEV leaf's
// planned cases (7.1-UNIT-002), not this scaffold's.

import type { SnapshotWritePorts, SnapshotWriteRequest, SnapshotWriteResult } from "./atomicity.ts";
import { notImplemented } from "./ports.ts";

export type SnapshotQueuePorts = SnapshotWritePorts;

export interface SnapshotWriterQueue {
	enqueue(request: SnapshotWriteRequest): Promise<SnapshotWriteResult>;
}

export function createSnapshotWriterQueue(_ports: SnapshotQueuePorts): SnapshotWriterQueue {
	notImplemented("createSnapshotWriterQueue");
}
