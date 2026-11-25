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

type SettlementSubscription = { observer: () => void; detach: () => void };
const settlementSubscriptions = new Set<SettlementSubscription>();
const noDetachment = () => undefined;

function attachSettlementSubscriptions(core: SnapshotWriterCore): void {
	for (const subscription of settlementSubscriptions) {
		subscription.detach();
		subscription.detach = core.observeSettlement?.(subscription.observer) ?? noDetachment;
	}
}

/** THE process-level snapshot writer (lazily created on first access). */
export function getSnapshotWriterRuntime(): SnapshotWriterCore {
	if (current === null) {
		current = createSnapshotWriterCore();
		attachSettlementSubscriptions(current);
	}
	return current;
}

/**
 * Subscribe without constructing a writer merely because Settings mounted.
 * If work starts later, the lazy core inherits every live observer; an
 * unsubscription suppresses both the registry entry and the core listener.
 */
export function observeSnapshotWriterSettlement(observer: () => void): () => void {
	const subscription: SettlementSubscription = { observer, detach: noDetachment };
	settlementSubscriptions.add(subscription);
	if (current) subscription.detach = current.observeSettlement?.(observer) ?? noDetachment;
	let active = true;
	return () => {
		if (!active) return;
		active = false;
		settlementSubscriptions.delete(subscription);
		subscription.detach();
		subscription.detach = noDetachment;
	};
}

/** Test-lane seam swap (the setStoreRuntime precedent): null resets to lazy. */
export function setSnapshotWriterRuntime(core: SnapshotWriterCore | null): void {
	current = core;
	if (current) {
		attachSettlementSubscriptions(current);
		return;
	}
	for (const subscription of settlementSubscriptions) subscription.detach();
	settlementSubscriptions.clear();
}

/**
 * Story 7.5 (FR-48; ARCHITECTURE §5 item 6; the bound `quiescenceSeamBinding`)
 * — the ADDITIVE pre-restore quiescence seam on the CONSUMED core: quiescence
 * = enqueue sentinel snapshot requests into THE `getSnapshotWriterRuntime()`
 * instance with ports bound PER ENQUEUE, using the 7.2 TIMESTAMP-ONLY
 * bookkeeping shape `{folderReference: null}` (never the setup shape — the
 * setup path owns reference/flag), and AWAIT the promise returned by
 * `SnapshotWriterCore.enqueue(ports, request)`. By the consumed T-Q semantics
 * a sentinel settles only after every writer work enqueued BEFORE it has
 * settled: idle → the sentinel IS the only work (nothing else can exist —
 * T-Q1); busy → the sentinel becomes THE single queued follow-up or coalesces
 * into the queued one (T-Q6 ≤1 queued) and settles only after BOTH the
 * in-flight run AND that follow-up run complete.
 *
 * REMEDIATION WAVE 1 (the straggler window) — the settle-and-recheck drain
 * loop: one sentinel settle alone does NOT prove quiescence, because a request
 * arriving DURING the sentinel's own run creates a fresh queued slot (T-Q6)
 * that settles after the sentinel. The drain therefore RE-SENTINELS after
 * every settle until one of its own enqueues lands with NO intervening caller
 * (observed through the core's ADDITIVE `enqueueCount()` — the count of
 * enqueue calls accepted while the sentinel was in flight; coalesced callers
 * included), bounded at `DRAIN_MAX_SENTINELS` attempts. Exhausting the bound
 * proceeds anyway (the honest best-effort quiescence: every pre-sentinel
 * writer has still settled) and is REPORTED, never thrown — the same
 * silent-counted failure semantics as a rejected settle. Never a fresh
 * factory, never a second writer path, never a new T-Q state: the T-Q1…T-Q7
 * machine and every committed proof stay byte-green.
 *
 * Quiescence is SETTLE-based, not success-based: a REJECTED sentinel (a failed
 * snapshot write — folder unreachable, the 7.2 failure family) still empties
 * the queue, so the rejection is caught here, mapped QUIESCENT, and REPORTED
 * (the caller counts it silently — the 7.2 silence family; the honest
 * staleness signal is the recorded 7.2 class, refreshed by the post-restore
 * final write). The sentinel is a REAL committed snapshot write that reads the
 * store at ITS run time and refreshes `backup_last_timestamp` through the
 * engine's committed bookkeeping ONLY — never a no-op probe, never a second
 * timestamp writer. The bound ports object is reused only SEQUENTIALLY across
 * re-sentinel attempts — the prior sentinel has settled before the next
 * enqueues, so the ports object is never concurrently held by two runs (the
 * run-time-read property rides the ports' own read closures, never the
 * identity).
 */
export type DrainSnapshotWriterOutcome = {
	/** The number of sentinel enqueues the drain performed (≥ 1). */
	attempts: number;
	/** Sentinel settles that REJECTED (the 7.2 failure family — counted
	 * silently by the caller, never surfaced). */
	rejectedSettles: number;
	/** True when the bounded loop exhausted without an uncontended enqueue —
	 * the drain proceeded on best-effort quiescence. */
	exhausted: boolean;
};

/** The bounded re-sentinel budget (the straggler window's loop bound). 7.5
 * remediation wave 2: EXPORTED so the exhaustion arm observes the bound VALUE
 * at runtime — the loop stops at exactly this recorded constant. */
export const DRAIN_MAX_SENTINELS = 4;

export async function drainSnapshotWriterForRestore(
	ports: SnapshotWritePorts,
): Promise<DrainSnapshotWriterOutcome> {
	const core = getSnapshotWriterRuntime();
	let attempts = 0;
	let rejectedSettles = 0;
	while (attempts < DRAIN_MAX_SENTINELS) {
		// The count of enqueue calls accepted BEFORE this sentinel: any caller
		// enqueuing while the sentinel is in flight bumps the counter past
		// `before + 1` (coalesced callers included).
		const before = core.enqueueCount();
		attempts += 1;
		try {
			await core.enqueue(ports, { folderReference: null });
		} catch {
			// A rejected settle is caught and mapped QUIESCENT — the queue is
			// empty either way; the failed pre-restore write is the 7.2 silence
			// family (reported, counted silently by the caller).
			rejectedSettles += 1;
		}
		if (core.enqueueCount() === before + 1) {
			// No caller enqueued during this sentinel's lifetime: everything
			// enqueued before it has settled and nothing newer exists — QUIESCENT.
			return { attempts, rejectedSettles, exhausted: false };
		}
		// A straggler landed during the sentinel's run (a fresh queued slot that
		// settles after it) — re-sentinel: the next sentinel queues behind (or
		// coalesces into) the straggler and settles only after it completes.
	}
	return { attempts, rejectedSettles, exhausted: true };
}
