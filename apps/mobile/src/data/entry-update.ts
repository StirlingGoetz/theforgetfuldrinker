// Story 4.8 (FR-25/FR-27/FR-28; AD-4) — the edit-save seam: the pure entry
// UPDATE emission and the guarded save runtime, additive sibling of the 3.9
// `entry-write.ts` capture INSERT seam (which stays byte-identical — the 3.9
// guarded-window/rollback/held/probe discipline is REUSED, never the draft
// coupling; the edit page has no draft session to arm, story S-table). ONE
// FIFO transaction through the single-writer queue carries
// BEGIN → UPDATE → COMMIT. The UPDATE names CHANGED columns + `activity_at`
// ONLY — never `logged_at` (AD-12 immutable), never `id`, never an untouched
// column (touched-only persistence with untouched columns byte-identical);
// `activity_at` = save-time ISO 8601 UTC, landing the entry at the catalog
// top through the existing order SQL on the next read. EVERY failure in the
// window leaves the shared connection clean and non-transactional: the
// still-open transaction is rolled back best-effort (a failed rollback never
// masks the original error; a BEGIN failure has nothing to clean) and the
// rejection surfaces to the caller (the page's only error,
// ERR_ENTRY_WRITE_FAILED) and through the composition-root failure channel
// (3.9 parity: observed + counted). An explicit user Discard always wins over
// an in-flight save: the twice-consulted cancel probe (pre-enqueue AND at job
// start) cancels or skips the save — never a commit-against-Discard. The
// input is held across a failure so the recovery action retries it without
// retyping; a successful save holds nothing. Exactly ONE real-save event is
// emitted per committed real save — never on a no-op, a failure, or a cancel
// — fire-and-forget so a future backup writer never blocks the save path
// (PRD §559; emission seam only — E7 owns consumption, zero consumers here).
// No schema/migration change: the UPDATE targets the shipped `entries`
// columns exactly.

import {
	diffEditSave,
	type EditSaveDecisionInput,
	projectEditSave,
} from "./edit-form-decisions.ts";
import type { WriteQueue } from "./writer.ts";

/**
 * The pure UPDATE emission (U03): CHANGED columns + `activity_at` ONLY —
 * never `logged_at`, never `id`, never an untouched column. Deterministic:
 * the same changed record and clock emit the identical statement. The params
 * carry the stored shapes exactly (flavor_tags JSON text, REAL-typed slider
 * numbers, explicit NULLs for cleared nullable columns, `activity_at` ISO
 * 8601 UTC) with the id as the final parameter.
 */
export function buildEntryUpdateStatement(
	changed: Readonly<Record<string, unknown>>,
	id: string,
	now: Date,
): { sql: string; params: readonly unknown[] } {
	const names = Object.keys(changed);
	const setNames = [...names, "activity_at"];
	const setSql = setNames.map((name) => `"${name}" = ?`).join(", ");
	return {
		sql: `UPDATE "entries" SET ${setSql} WHERE "id" = ?`,
		params: [...names.map((name) => changed[name]), now.toISOString(), id],
	};
}

/** Per-attempt save controls (the twice-consulted Discard probe — S9). */
export interface EditSaveAttemptOptions {
	/**
	 * Consulted pre-enqueue AND again when the transaction job starts: while
	 * the page has requested an explicit Discard, the save is CANCELLED —
	 * nothing is enqueued or committed against the Discard, no error is
	 * reported, and nothing is held (the screen is leaving; discard wins over
	 * an in-flight save, unconditional).
	 */
	isCancelled?: () => boolean;
}

/** Every reachable save outcome (S7/S8/S9). */
export type EditSaveOutcome = "saved" | "no-op" | "cancelled";

/** The edit-save runtime contract the page consumes (S6–S10). */
export interface EditUpdateRuntime {
	/** Compose + diff + enqueue one guarded UPDATE — or the harmless no-op. */
	saveEdits(
		input: EditSaveDecisionInput,
		options?: EditSaveAttemptOptions,
	): Promise<EditSaveOutcome>;
	/** Re-attempt the held (failed) input; a no-op when nothing is held. */
	retryEdits(options?: EditSaveAttemptOptions): Promise<EditSaveOutcome>;
	/** The held failed input, or null (nothing held / already saved). */
	heldEdits(): EditSaveDecisionInput | null;
	/** Composition-root failure channel, parity with the 3.9 save seam. */
	setSaveErrorObserver(observer: ((error: unknown) => void) | null): void;
	saveErrorCount(): number;
	/** Exactly one increment per COMMITTED real save — never no-op/failure/cancel. */
	realSaveEventCount(): number;
}

/**
 * Build the edit-update runtime over the booted store seams (the shared
 * long-lived connection + the single-writer queue — AD-14; the composed page
 * owns the Discard probe). The save attempt diffs the touched-only projection
 * against the stored shape FIRST: an empty diff is the harmless no-op (zero
 * writes, no timestamp, no event — S8) and never reaches the queue. A real
 * save enqueues ONE job that runs BEGIN → UPDATE → COMMIT as a single FIFO
 * transaction (it holds the write slot — inner statements go straight to the
 * driver, never re-enqueue), guarded exactly as 3.9: a BEGIN failure has
 * nothing to clean, every later phase failure rolls the transaction back
 * best-effort (a failed rollback never masks the original error), and the
 * original rejection surfaces. The committed save clears the held input and
 * emits exactly one real-save event, fire-and-forget.
 */
export function createEditUpdateRuntime({
	database,
	writeQueue,
	now = () => new Date(),
	onRealSave,
}: {
	/** The driver surface the transaction writes through (the 3.9 DraftWriteDriver border idiom: params cast at the border). */
	database: { runAsync(sql: string, params: never): Promise<unknown> };
	writeQueue: WriteQueue;
	now?: () => Date;
	onRealSave?: () => void;
}): EditUpdateRuntime {
	let observer: ((error: unknown) => void) | null = null;
	let saveErrors = 0;
	let held: EditSaveDecisionInput | null = null;
	let realSaveEvents = 0;
	const report = (error: unknown): void => {
		saveErrors += 1;
		try {
			observer?.(error);
		} catch {
			// An observer's own fault never escapes the failure channel.
		}
	};
	const emitRealSaveEvent = (): void => {
		realSaveEvents += 1;
		// Fire-and-forget: the future backup writer must never block the save
		// path (PRD §559) — the emission resolves off the critical path and an
		// observer's own fault never rejects the save.
		void Promise.resolve()
			.then(() => {
				onRealSave?.();
			})
			.catch(() => undefined);
	};
	const attempt = async (
		input: EditSaveDecisionInput,
		options?: EditSaveAttemptOptions,
	): Promise<EditSaveOutcome> => {
		const isCancelled = options?.isCancelled;
		// The pre-enqueue probe window: a discard decision cancels the save
		// before ANYTHING is enqueued — zero statements, nothing held.
		if (isCancelled?.()) return "cancelled";
		const diff = diffEditSave(input);
		if (diff.length === 0) return "no-op";
		const projection = projectEditSave(input);
		const changed: Record<string, unknown> = {};
		for (const column of diff) {
			changed[column] = projection.columns[column];
		}
		const statement = buildEntryUpdateStatement(changed, input.id, now());
		try {
			const outcome = await writeQueue.enqueue(async (): Promise<"committed" | "cancelled"> => {
				// The job-start probe window: an already-enqueued transaction that
				// starts after an explicit Discard skips entirely — never a
				// commit-against-Discard (3.9 probe discipline).
				if (isCancelled?.()) return "cancelled";
				const exec = (sql: string, params: readonly unknown[]): Promise<unknown> =>
					database.runAsync(sql, [...params] as never);
				// The guarded window covers BEGIN → UPDATE → COMMIT; `open` tracks
				// whether THIS job opened a transaction so a BEGIN failure surfaces
				// with nothing to clean while every later phase failure still rolls
				// the transaction back.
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
			if (outcome === "cancelled") return "cancelled";
		} catch (error) {
			// EVERY failure in the window: the connection ends clean (the job's
			// guarded window rolled back), the original rejection surfaces to the
			// caller, the failure channel observes + counts it, and the input is
			// HELD so the recovery action retries it without retyping.
			report(error);
			held = input;
			throw error;
		}
		held = null;
		emitRealSaveEvent();
		return "saved";
	};
	return {
		async saveEdits(input, options) {
			return attempt(input, options);
		},
		async retryEdits(options) {
			const target = held;
			if (target === null) return "no-op";
			return attempt(target, options);
		},
		heldEdits() {
			return held;
		},
		setSaveErrorObserver(next) {
			observer = next;
		},
		saveErrorCount() {
			return saveErrors;
		},
		realSaveEventCount() {
			return realSaveEvents;
		},
	};
}
