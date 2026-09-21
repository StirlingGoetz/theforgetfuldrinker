// Story 7.1 remediation wave 1 (queue-singleton-concurrency) — the
// process-level snapshot-writer runtime. The T-Q1 one-writer invariant is the
// Epic 7 concurrency spine, so the spine instance is PROCESS-LEVEL, not
// per-factory: `getSnapshotWriterRuntime()` returns THE one writer core every
// consumer enqueues into and drains (7.2's post-save automation and 7.5's
// pre-restore quiescence ride the same instance — "no second writer path").
// The holder follows the `runtime-access.ts` StoreRuntime precedent:
// module-local state, the composition-free lazy first access, and a setter
// reserved for the test lanes' seam swaps. Pure engine code — no expo/RN/
// store imports (ST1-2 census); the expo binding stays platform.ts alone.
//
// The page re-entry guard (settings.tsx) is the UX layer above this: a second
// beginSetup while a run is in flight no-ops so the same page never starts a
// second flow; THIS holder is the structural layer — even a second flow from
// a remounted page coalesces into the same pipeline instead of racing it.

import { createSnapshotWriterCore, type SnapshotWriterCore } from "./queue.ts";

let current: SnapshotWriterCore | null = null;

/** THE process-level snapshot writer (lazily created on first access). */
export function getSnapshotWriterRuntime(): SnapshotWriterCore {
	if (current === null) {
		current = createSnapshotWriterCore();
	}
	return current;
}

/** Test-lane seam swap (the setStoreRuntime precedent): null resets to lazy. */
export function setSnapshotWriterRuntime(core: SnapshotWriterCore | null): void {
	current = core;
}
