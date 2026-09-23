// Story 7.5 (FR-48; AD-5; E7-R01/R04) — the ONE guarded FIFO replace
// transaction: replace-NEVER-merge (founder-ruled 2026-08-02) as a single
// all-or-nothing job on THE `StoreRuntime.writeQueue` single-writer queue —
// the byte-equivalent `entry-write.ts`/`entry-update.ts` guarded-window
// discipline reused (BEGIN → DELETE all entries → INSERT each validated entry
// with its STORED `logged_at`/`activity_at` VERBATIM → DELETE the draft
// singleton row → COMMIT; best-effort ROLLBACK that never masks the original
// error; a BEGIN failure has nothing to clean). The restored entries' stored
// timestamps ride the INSERT verbatim — never re-composed, never re-stamped
// (AD-12's immutability is preserved through the restore). The draft
// singleton delete rides the SAME transaction so a 3.8-scheduler pending
// payload can never resurrect a cleared row; the restore's session-external
// `discardDraft()` act belongs to the CONFIRMED record only (a FAILED replace
// rolls the deleted row back — the draft is preserved). Record-owned meta is
// NOT touched here: it replaces AFTER the commit through direct PK upserts
// OUTSIDE any transaction (the standing meta rule). No schema/migration
// change: the statements target the shipped `entries`/`draft` columns exactly
// (the 3.9 INSERT precedent — schema-shipped columns only).
//
// Purity: everything injected (the driver surface, the single-writer queue);
// the statement builders are pure and deterministic; zero copy, zero
// instrumentation, zero UI.

import { buildDraftDeleteStatement } from "./draft-writer.ts";
import type { WriteQueue } from "./writer.ts";

/** The restored entry's stored shape (the validated snapshot's entries — the
 * dedicated read seam's column set; declared structurally so this data seam
 * never imports a services module). */
export type RestoreReplaceEntry = {
	id: string;
	type: string;
	distillery: string | null;
	expression: string | null;
	name_override: string | null;
	origin: string | null;
	flavor_tags: readonly string[];
	slider_sweet_dry: number | null;
	slider_light_full: number | null;
	slider_smooth_punchy: number | null;
	// 7.5 remediation wave 2 (restore-replace-verdict-type-still-nullable):
	// the replace seam's row type mirrors the VALIDATED stored shape exactly —
	// the verdict is the locked-vocabulary STRING (RestoreEntryRow.verdict:
	// string; the stored column is NOT NULL), never nullable. Type-only
	// alignment; typecheck asserts the parity.
	verdict: string;
	notes: string | null;
	price_paid: string | null;
	logged_at: string;
	activity_at: string;
};

/**
 * The pure wholesale-clear emission: replace-NEVER-merge starts by removing
 * the whole current catalog inside the same transaction.
 */
export function buildRestoreClearEntriesStatement(): {
	sql: string;
	params: readonly [];
} {
	return { sql: 'DELETE FROM "entries"', params: [] };
}

/**
 * The pure INSERT emission for one restored entry (the 3.9 schema-contract
 * column set): the STORED id, identity facts, and the STORED
 * `logged_at`/`activity_at` ride VERBATIM — the display name stays derived at
 * read time (never a stored column opinion), `flavor_tags` is the JSON text
 * of the stored array, and the nullable stored shapes pass through exactly.
 */
export function buildRestoreEntryInsertStatement(entry: RestoreReplaceEntry): {
	sql: string;
	params: readonly unknown[];
} {
	return {
		sql:
			'INSERT INTO "entries" ("id", "type", "distillery", "expression", "name_override", ' +
			'"origin", "flavor_tags", "slider_sweet_dry", "slider_light_full", ' +
			'"slider_smooth_punchy", "verdict", "notes", "price_paid", "logged_at", "activity_at") ' +
			"VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
		params: [
			entry.id,
			entry.type,
			entry.distillery,
			entry.expression,
			entry.name_override,
			entry.origin,
			JSON.stringify(entry.flavor_tags),
			entry.slider_sweet_dry,
			entry.slider_light_full,
			entry.slider_smooth_punchy,
			entry.verdict,
			entry.notes,
			entry.price_paid,
			entry.logged_at,
			entry.activity_at,
		],
	};
}

export interface RestoreReplaceOptions {
	/** The driver surface the transaction writes through (params cast at the border). */
	database: { runAsync(sql: string, params: never): Promise<unknown> };
	/** THE store runtime's single-writer FIFO queue (the 7.5 restore lock face). */
	writeQueue: WriteQueue;
	/** The validated entries — the whole restored record, stored truth verbatim. */
	entries: readonly RestoreReplaceEntry[];
	/**
	 * Consulted when the transaction job starts (the 4.8/3.9 probe discipline):
	 * a cancelled replace skips entirely — never a commit-against-cancel.
	 */
	isCancelled?: () => boolean;
}

/**
 * Run the ONE guarded replace transaction as a single FIFO job on the
 * single-writer queue (it holds the write slot — inner statements go straight
 * to the driver, never re-enqueue): BEGIN → DELETE all entries → INSERT each
 * validated entry (stored timestamps verbatim) → DELETE the draft singleton →
 * COMMIT. EVERY failure in the window leaves the shared connection clean and
 * non-transactional: the still-open transaction is rolled back best-effort (a
 * failed rollback never masks the original error — the pre-restore catalog
 * and the draft row are restored intact), a BEGIN failure surfaces with
 * nothing to clean, and the original rejection surfaces to the caller (the
 * failed-restore arm's surface family).
 */
export async function runRestoreReplace(
	options: RestoreReplaceOptions,
): Promise<"committed" | "cancelled"> {
	const { database, writeQueue, entries, isCancelled } = options;
	return await writeQueue.enqueue(async (): Promise<"committed" | "cancelled"> => {
		// The job-start probe window: an already-enqueued replace that starts
		// after a cancel skips entirely — never a commit-against-cancel.
		if (isCancelled?.()) return "cancelled";
		const exec = (sql: string, params: readonly unknown[]): Promise<unknown> =>
			database.runAsync(sql, [...params] as never);
		// The guarded window covers BEGIN → clear → INSERTs → draft DELETE →
		// COMMIT; `open` tracks whether THIS job opened a transaction so a BEGIN
		// failure surfaces with nothing to clean while every later phase failure
		// still rolls the transaction back.
		let open = false;
		try {
			await exec("BEGIN", []);
			open = true;
			const clear = buildRestoreClearEntriesStatement();
			await exec(clear.sql, clear.params);
			for (const entry of entries) {
				const insert = buildRestoreEntryInsertStatement(entry);
				await exec(insert.sql, insert.params);
			}
			const removeDraft = buildDraftDeleteStatement();
			await exec(removeDraft.sql, removeDraft.params);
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
}
