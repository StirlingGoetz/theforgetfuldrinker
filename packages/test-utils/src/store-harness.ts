// Story 2.6 AC2 Then (design §F) — the shared store-test harness: recording doubles over 2.3's
// injected seam shapes. L1 BY CONSTRUCTION (D-26-4): plain Node, zero imports beyond node builtins.
//
// Structural compatibility is proven by INVERSION at the consuming suite (design concern #3): this
// package cannot import apps/mobile (down-only arrows), so StoreRecordingDoubles mirrors 2.3's seam
// shapes verbatim — KeyedDriver { execAsync(sql) } · MetaStore { get/set } · WriteQueue { enqueue<T> }.
// The consuming suite pins the compatibility at TYPE level (S1 witnesses: a divergence is a NAMED
// compile red there, never a silent double) and proves behavioral fidelity on a known call sequence
// (S2: open → PRAGMA key FIRST → meta read recorded exactly → write enqueue/serialize FIFO).

/** Keyed-driver recording double — structurally a 2.3 `KeyedDriver` plus its ordered statement log. */
export interface RecordingKeyedDriver {
	execAsync(sql: string): Promise<unknown>;
	/** Recorded SQL statements, in execution order (house recording-double pattern; S2 asserts on it). */
	log: string[];
}

/** Meta-seam recording double — structurally a 2.3 `MetaStore` plus its ordered per-call record. */
export interface RecordingMetaStore {
	get(key: string): Promise<string | null>;
	set(key: string, value: string): Promise<void>;
	/** Story 7.5's ADDITIVE `MetaStore.delete` member — a recording arm (the
	 * witness double mirrors the widened seam; the delete call is recorded with
	 * the same per-seam counter shape). */
	delete(key: string): Promise<void>;
	/** Recorded meta calls in order (per-seam counter surface; S2 asserts the exact sequence). */
	calls: Array<{ method: "get" | "set" | "delete"; key: string }>;
}

/** Write-queue recording double — structurally a 2.3 `WriteQueue` plus its monotonic enqueue counter. */
export interface RecordingWriteQueue {
	enqueue<T>(job: () => Promise<T>): Promise<T>;
	/** Monotonic per-seam counter of enqueued jobs (S2 asserts the exact count). */
	enqueued: number;
}

/** The three seam doubles as one factory result — S1's witnesses type-check each onto 2.3's real seams. */
export interface StoreRecordingDoubles {
	keyedDriver: RecordingKeyedDriver;
	metaStore: RecordingMetaStore;
	writeQueue: RecordingWriteQueue;
}

/**
 * Create a fresh set of recording doubles (one per seam). The write queue serializes FIFO with the
 * promise-chained tail pattern 2.3's real `createWriteQueue` uses, so enqueue/serialize behavior is
 * observed through the harness exactly as it happens in production (results/rejections surface
 * per-job; a failing job never strands later writers — mirrored from writer.ts semantics).
 */
export function createRecordingStoreHarness(): StoreRecordingDoubles {
	const log: string[] = [];
	const calls: Array<{ method: "get" | "set" | "delete"; key: string }> = [];

	let tail: Promise<void> = Promise.resolve();

	return {
		keyedDriver: {
			log,
			async execAsync(sql) {
				log.push(sql); // record in order; resolve undefined (the seam returns no value)
			},
		},
		metaStore: {
			calls,
			async get(key) {
				calls.push({ method: "get", key }); // recording doubles hold no store: a read returns null (named by the caller's assertions)
				return null;
			},
			async set(key, _value) {
				calls.push({ method: "set", key });
			},
			async delete(key) {
				calls.push({ method: "delete", key });
			},
		},
		writeQueue: {
			enqueued: 0,
			enqueue<T>(job: () => Promise<T>): Promise<T> {
				this.enqueued += 1; // per-seam counter (monotonic)
				const run = tail.then(() => job());
				tail = run.then(
					() => undefined,
					() => undefined, // keep the chain alive past a failing job — production writer.ts semantics mirrored
				);
				return run; // the caller's promise carries this job's own result/rejection (FIFO: no job starts before its predecessor settles)
			},
		},
	};
}
