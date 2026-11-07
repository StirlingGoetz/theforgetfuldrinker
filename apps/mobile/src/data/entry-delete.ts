// Story delete-logged-pour (2026-11-06 founder request; spec
// `spec-delete-logged-pour.md`) — the destructive entry DELETE seam: the
// guarded sibling of the 3.9 `entry-write.ts` capture INSERT and the 4.8
// `entry-update.ts` UPDATE seams (both byte-untouched — the
// guarded-window/rollback/held/probe discipline is REUSED, never forked).
// ONE FIFO transaction through the single-writer queue carries
// BEGIN → DELETE the one row → COMMIT. EVERY failure in the window leaves
// the shared connection clean and non-transactional: the still-open
// transaction is rolled back best-effort (a failed rollback never masks the
// original error; a BEGIN failure has nothing to clean) and the rejection
// surfaces to the caller — the detail page's ONLY error,
// ERR_ENTRY_WRITE_FAILED (the locked vocabulary is unchanged; no new code).
// The twice-consulted cancel probe (pre-enqueue AND at job start) is the
// house discipline's optional control; the detail page arms no exit gate, so
// production leaves it unset — the seam stays honest for a future caller.
// The failed input is HELD so the recovery action retries the held id
// without retyping; ONLY a committed delete clears it — a cancelled attempt
// (either probe window) preserves the retry target, and a failed one keeps
// it.
//
// Deliberate NON-features (the spec's boundaries):
//   - NO real-save emission: the 7.2 `onRealSave` event fires exactly once
//     per committed real SAVE — a delete is not a save. The committed
//     delete's backup refresh rides the ADDITIVE `onRecordMutation` entry
//     point on the 7.2 auto-snapshot enqueuer, called by the page after the
//     commit (founder decision A). This runtime exposes no emission hook.
//   - NO drafts/meta writes: the DELETE targets the shipped `entries`
//     columns only — the draft singleton and every meta key are untouched.
//   - No undo, no trash, no multi-row delete: exactly one row per job.

import type { WriteQueue } from "./writer.ts";

/**
 * The pure DELETE emission for one logged pour (the statement-builder
 * precedent): the whole statement is the id — deterministic, schema-shaped,
 * and single-row by construction (the id is the primary key).
 */
export function buildEntryDeleteStatement(id: string): { sql: string; params: readonly unknown[] } {
	return {
		sql: 'DELETE FROM "entries" WHERE "id" = ?',
		params: [id],
	};
}

/** Per-attempt delete controls (the twice-consulted cancel probe — house discipline). */
export interface EntryDeleteAttemptOptions {
	/**
	 * Consulted pre-enqueue AND again when the transaction job starts: while
	 * the caller has requested a cancellation, the delete is CANCELLED —
	 * nothing is enqueued or committed and no error is reported. A
	 * cancellation never deletes, so it never clears a previously held id
	 * (only the committed outcome does). The detail page arms no exit gate
	 * and never sets this; the optional probe keeps the seam byte-equivalent
	 * with the 3.9/4.8 windows.
	 */
	isCancelled?: () => boolean;
}

/** Every reachable delete outcome. */
export type EntryDeleteOutcome = "committed" | "cancelled";

/** The delete seam contract the detail page consumes. */
export interface EntryDeleteRuntime {
	/** Enqueue one guarded FIFO DELETE for exactly this row id. */
	deleteEntry(id: string, options?: EntryDeleteAttemptOptions): Promise<EntryDeleteOutcome>;
	/** Re-attempt the held (failed) id; a no-op when nothing is held. */
	retryDelete(options?: EntryDeleteAttemptOptions): Promise<EntryDeleteOutcome>;
	/** The held failed id, or null (nothing held / already committed). */
	heldDelete(): string | null;
	/** Composition-root failure channel, parity with the 3.9/4.8 write seams. */
	setDeleteErrorObserver(observer: ((error: unknown) => void) | null): void;
	deleteErrorCount(): number;
}

/**
 * Build the delete runtime over the booted store seams (the shared
 * long-lived connection + the single-writer queue — AD-14). The delete
 * enqueues ONE job that runs BEGIN → DELETE → COMMIT as a single FIFO
 * transaction (it holds the write slot — inner statements go straight to the
 * driver, never re-enqueue), guarded exactly as the 3.9/4.8 windows: a BEGIN
 * failure has nothing to clean, every later phase failure rolls the
 * transaction back best-effort (a failed rollback never masks the original
 * error), and the original rejection surfaces. ONLY a committed delete
 * clears the held id; a failed one holds it for the user-initiated retry; a
 * cancelled attempt preserves any previously held id.
 */
export function createEntryDeleteRuntime({
	database,
	writeQueue,
}: {
	/** The driver surface the transaction writes through (the params-cast border idiom). */
	database: { runAsync(sql: string, params: never): Promise<unknown> };
	writeQueue: WriteQueue;
}): EntryDeleteRuntime {
	let observer: ((error: unknown) => void) | null = null;
	let deleteErrors = 0;
	let held: string | null = null;
	const report = (error: unknown): void => {
		deleteErrors += 1;
		try {
			observer?.(error);
		} catch {
			// An observer's own fault never escapes the failure channel.
		}
	};
	const attempt = async (
		id: string,
		options?: EntryDeleteAttemptOptions,
	): Promise<EntryDeleteOutcome> => {
		const isCancelled = options?.isCancelled;
		// The pre-enqueue probe window: a cancellation stops the delete before
		// ANYTHING is enqueued — zero statements, nothing held.
		if (isCancelled?.()) return "cancelled";
		const statement = buildEntryDeleteStatement(id);
		try {
			const outcome = await writeQueue.enqueue(async (): Promise<EntryDeleteOutcome> => {
				// The job-start probe window: an already-enqueued transaction
				// that starts after a cancellation skips entirely.
				if (isCancelled?.()) return "cancelled";
				const exec = (sql: string, params: readonly unknown[]): Promise<unknown> =>
					database.runAsync(sql, [...params] as never);
				// The guarded window covers BEGIN → DELETE → COMMIT; `open`
				// tracks whether THIS job opened a transaction so a BEGIN
				// failure surfaces with nothing to clean while every later
				// phase failure still rolls the transaction back.
				let open = false;
				try {
					await exec("BEGIN", []);
					open = true;
					await exec(statement.sql, statement.params);
					await exec("COMMIT", []);
					open = false;
				} catch (error) {
					if (open) {
						try {
							await exec("ROLLBACK", []);
						} catch {
							// A failed rollback never masks the original rejection.
						}
					}
					throw error;
				}
				return "committed";
			});
			// ONLY a committed delete clears the held id — a job-start
			// cancellation resolves without deleting, so a previously held id
			// must survive it (the retry still targets the row that never got
			// deleted; the 4.8 "a successful save holds nothing" discipline
			// applies to the COMMITTED outcome only).
			if (outcome === "committed") held = null;
			return outcome;
		} catch (error) {
			// EVERY failure in the window: the connection ends clean (the job's
			// guarded window rolled back), the original rejection surfaces to
			// the caller, the failure channel observes + counts it, and the id
			// is HELD so the recovery action retries it without retyping.
			report(error);
			held = id;
			throw error;
		}
	};
	return {
		async deleteEntry(id, options) {
			return await attempt(id, options);
		},
		async retryDelete(options) {
			const target = held;
			if (target === null) return "cancelled";
			return await attempt(target, options);
		},
		heldDelete() {
			return held;
		},
		setDeleteErrorObserver(next) {
			observer = next;
		},
		deleteErrorCount() {
			return deleteErrors;
		},
	};
}
