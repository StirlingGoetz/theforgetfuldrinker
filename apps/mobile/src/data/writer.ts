// Story 2.3 (AC2; A2-writer-seam arm — AD-4/AD-5 forward-compat single-writer
// seam). Writes serialize through ONE path in the store layer so 3.9's atomic
// capture (entry-insert + draft-delete in one transaction) and 7.5's restore
// lock (gate → replace → draft-discard with snapshot-writer drain) compose on
// it WITHOUT re-invention. This story ships the seam minimal; consumers land later.
//
// L1 recording double with injected control: zero imports; determinism by
// promise-chained FIFO — no job starts before the previously enqueued settles,
// results/rejections surface per-job, and a mid-queue failure never strands
// later writers (the tail absorbs rejections without consuming them).

export interface WriteQueue {
	enqueue<T>(job: () => Promise<T>): Promise<T>;
}

export function createWriteQueue(): WriteQueue {
	let tail: Promise<void> = Promise.resolve();
	return {
		enqueue<T>(job: () => Promise<T>): Promise<T> {
			const run = tail.then(() => job());
			// Keep the chain alive past a failing job; the job's own promise still
			// rejects to its caller (per-job result/rejection discipline).
			tail = run.then(
				() => undefined,
				() => undefined,
			);
			return run;
		},
	};
}
