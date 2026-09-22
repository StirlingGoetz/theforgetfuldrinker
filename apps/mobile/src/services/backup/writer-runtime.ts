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

import type { SnapshotWritePorts } from "./atomicity.ts";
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

/**
 * Story 7.5 (FR-48; ARCHITECTURE §5 item 6; the bound `quiescenceSeamBinding`)
 * — the ADDITIVE pre-restore quiescence seam on the CONSUMED core: quiescence
 * = enqueue ONE sentinel snapshot request into THE `getSnapshotWriterRuntime()`
 * instance with ports bound PER ENQUEUE, using the 7.2 TIMESTAMP-ONLY
 * bookkeeping shape `{folderReference: null}` (never the setup shape — the
 * setup path owns reference/flag), and AWAIT the promise returned by
 * `SnapshotWriterCore.enqueue(ports, request)`. By the consumed T-Q semantics
 * the sentinel settles only after every writer work ahead of it has settled:
 * idle → the sentinel IS the only work (nothing else can exist — T-Q1); busy →
 * the sentinel becomes THE single queued follow-up or coalesces into the
 * queued one (T-Q6 ≤1 queued) and settles only after BOTH the in-flight run
 * AND that follow-up run complete. Therefore sentinel-settle ⟹ the runtime is
 * QUIESCENT (no in-flight, no queued) and no straggler writer can run after
 * the replace.
 *
 * Quiescence is SETTLE-based, not success-based: a REJECTED sentinel (a failed
 * snapshot write — folder unreachable, the 7.2 failure family) still empties
 * the queue, so the rejection is caught here and mapped QUIESCENT and the
 * replace proceeds — the honest staleness signal is the recorded 7.2 class,
 * refreshed by the post-restore final write. The sentinel is a REAL committed
 * snapshot write that reads the store at ITS run time and refreshes
 * `backup_last_timestamp` through the engine's committed bookkeeping ONLY —
 * never a no-op probe, never a second timestamp writer. Additive only: the
 * T-Q1…T-Q7 machine and every committed proof stay byte-green (never a fresh
 * factory, never a second writer path, never a new T-Q state).
 */
export async function drainSnapshotWriterForRestore(ports: SnapshotWritePorts): Promise<void> {
	try {
		await getSnapshotWriterRuntime().enqueue(ports, { folderReference: null });
	} catch {
		// A rejected settle is caught and mapped QUIESCENT — the queue is empty
		// either way; the failed pre-restore write is the 7.2 silence family.
	}
}
