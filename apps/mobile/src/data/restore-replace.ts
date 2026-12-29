// Story 7.5 (FR-48; AD-5; E7-R01/R04) — the ONE guarded FIFO replace
// transaction: replace-NEVER-merge (founder-ruled 2026-08-02) as a single
// all-or-nothing job on THE `StoreRuntime.writeQueue` single-writer queue —
// the `entry-write.ts`/`entry-update.ts` guarded-window discipline reused
// (BEGIN → DELETE all entries → INSERT each validated entry
// with its STORED `logged_at`/`activity_at` VERBATIM → DELETE the draft
// singleton row → exact-set record flags → COMMIT; best-effort ROLLBACK that
// never masks the original error). The restored entries' stored
// timestamps ride the INSERT verbatim — never re-composed, never re-stamped
// (AD-12's immutability is preserved through the restore). The draft
// singleton delete rides the SAME transaction so a 3.8-scheduler pending
// payload can never resurrect a cleared row; the restore's session-external
// `discardDraft()` act belongs to the CONFIRMED record only (a FAILED replace
// with acknowledged rollback preserves it). Only the fixed record-owned meta
// set shares this transaction; device-local keys are never accessed. No schema/
// migration change: the statements target shipped `entries`/`draft`/`meta` columns
// (the 3.9 INSERT precedent — schema-shipped columns only).
//
// Purity: everything injected (the driver surface, the single-writer queue);
// the statement builders are pure and deterministic; zero copy, zero
// instrumentation, zero UI.

/** The restored entry's stored shape (the validated snapshot's entries — the
 * dedicated read seam's column set; declared structurally so this data seam
 * never imports a services module). */
import { type JournalNotes, journalInsert } from "../journal.ts";
import { buildDraftDeleteStatement } from "./draft-writer.ts";
import { RECORD_OWNED_SNAPSHOT_META_KEYS } from "./meta.ts";
import type { WriteQueue } from "./writer.ts";
export type RestoreReplaceEntry = Partial<JournalNotes> & {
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
	const extra = journalInsert(entry);
	return {
		sql:
			'INSERT INTO "entries" ("id", "type", "distillery", "expression", "name_override", ' +
			'"origin", "flavor_tags", "slider_sweet_dry", "slider_light_full", ' +
			'"slider_smooth_punchy", "verdict", "notes", "price_paid", "logged_at", "activity_at"' +
			extra.columns +
			") " +
			"VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?" +
			extra.placeholders +
			")",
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
			...extra.params,
		],
	};
}

/** Pure exact-set emissions: snapshot absence deletes only the fixed key. */
export function buildRestoreRecordMetaStatements(recordMeta: Readonly<Record<string, string>>): {
	sql: string;
	params: readonly unknown[];
}[] {
	if (typeof recordMeta !== "object" || recordMeta === null || Array.isArray(recordMeta)) {
		throw new TypeError("restore: invalid record meta");
	}
	for (const key of Object.keys(recordMeta)) {
		if (!RECORD_OWNED_SNAPSHOT_META_KEYS.includes(key) || recordMeta[key] !== "1") {
			throw new TypeError("restore: invalid record meta");
		}
	}
	return RECORD_OWNED_SNAPSHOT_META_KEYS.map((key) =>
		Object.hasOwn(recordMeta, key)
			? {
					sql:
						'INSERT INTO "meta" ("key", "value") VALUES (?, ?) ' +
						'ON CONFLICT("key") DO UPDATE SET "value" = excluded."value"',
					params: [key, recordMeta[key]],
				}
			: { sql: 'DELETE FROM "meta" WHERE "key" = ?', params: [key] },
	);
}

export type RestoreReplacePhase =
	| "not-started"
	| "begin-attempted"
	| "begin-not-started"
	| "begin-resolved"
	| "commit-attempted"
	| "commit-resolved"
	| "rollback-resolved"
	| "rollback-failed";

export interface RestoreReplaceOptions {
	/** The driver surface the transaction writes through (params cast at the border). */
	database: {
		runAsync(sql: string, params: never): Promise<unknown>;
		isInTransactionAsync?(): Promise<boolean>;
	};
	/** THE store runtime's single-writer FIFO queue (the 7.5 restore lock face). */
	writeQueue: WriteQueue;
	/** The validated entries — the whole restored record, stored truth verbatim. */
	entries: readonly RestoreReplaceEntry[];
	/** Validated record-owned flags; absent keys are removed, never device keys. */
	recordMeta?: Readonly<Record<string, string>>;
	/** Synchronous evidence sink; observational failures cannot change SQL outcomes. */
	onPhase?: (phase: RestoreReplacePhase) => void;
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
 * validated entry → DELETE draft → exact-set record flags → COMMIT. A rejected
 * BEGIN observes this connection once: affirmative no-start skips rollback;
 * otherwise rollback is attempted once. COMMIT rejection and rollback failure
 * remain uncertain, even if cleanup appears successful. The original rejection
 * always surfaces unchanged; phase evidence carries cleanup separately.
 */
export async function runRestoreReplace(
	options: RestoreReplaceOptions,
): Promise<"committed" | "cancelled"> {
	const { database, writeQueue, entries, isCancelled } = options;
	const report = (phase: RestoreReplacePhase): void => {
		try {
			options.onPhase?.(phase);
		} catch {
			// An observer cannot turn an acknowledged COMMIT into a failed replace.
		}
	};
	return await writeQueue.enqueue(async (): Promise<"committed" | "cancelled"> => {
		// The job-start probe window: an already-enqueued replace that starts
		// after a cancel skips entirely — never a commit-against-cancel.
		if (isCancelled?.()) return "cancelled";
		const metaStatements = buildRestoreRecordMetaStatements(
			options.recordMeta === undefined ? {} : options.recordMeta,
		);
		const exec = (sql: string, params: readonly unknown[]): Promise<unknown> =>
			database.runAsync(sql, [...params] as never);
		let open = false;
		try {
			report("begin-attempted");
			await exec("BEGIN", []);
			open = true;
			report("begin-resolved");
			const clear = buildRestoreClearEntriesStatement();
			await exec(clear.sql, clear.params);
			for (const entry of entries) {
				const insert = buildRestoreEntryInsertStatement(entry);
				await exec(insert.sql, insert.params);
			}
			const removeDraft = buildDraftDeleteStatement();
			await exec(removeDraft.sql, removeDraft.params);
			for (const statement of metaStatements) {
				await exec(statement.sql, statement.params);
			}
			report("commit-attempted");
			await exec("COMMIT", []);
			open = false;
			report("commit-resolved");
		} catch (error) {
			if (!open) {
				// Only rejected BEGIN reaches this branch. Missing/throwing state
				// evidence is unknown, never proof that no transaction began.
				let noStart = false;
				try {
					noStart = (await database.isInTransactionAsync?.()) === false;
				} catch {
					// Preserve the BEGIN rejection, then attempt conservative cleanup.
				}
				if (noStart) report("begin-not-started");
				else open = true;
			}
			if (open) {
				try {
					await exec("ROLLBACK", []);
					report("rollback-resolved");
				} catch {
					report("rollback-failed");
				}
			}
			throw error;
		}
		return "committed";
	});
}
