// Story 2.4 (AC1; the single-doorway doorway at the data edge — S7-seam).
// `entry/[id]` receives an entry ID from the route params ONLY (no data props
// from any caller) and re-reads from the store through this seam. THE STABLE
// EXPORT is `readEntryRow` — 3.1 implements behind it (at E2 the `entries`
// table does not exist yet — it is 3.1's migration). The seam's contract is
// shape + plumbing (pinned; S7-seam arms):
//   - readEntryRow(query: RowQuery, id: string) → Promise<EntryRow | null>;
//   - the id travels as EXACTLY ONE statement parameter (the recording query
//     double asserts params deep-equal [id] — no extra arguments, no
//     forwarded data — the single-doorway contract at the data edge);
//   - the SELECT targets the `entries` table (projection `*` — the statement
//     text carries no write keyword; a READ seam never writes);
//   - the E2 resolution is the not-found shape: no rows (or a rejected
//     statement over the not-yet-existing table) ⇒ null — the SCREEN renders
//     the string-keyed placeholder detail body (the S7 doorway arm, L2);
//     4.5/4.6 replace the body, the doorway stays.
import type { RowQuery } from "./draft-read.ts";

export type { RowQuery } from "./draft-read.ts";

export interface EntryRow {
	/** The entry id as stored (string or integer form). */
	id: string | number;
	/** The remaining row payload (3.1's typed fields compose over this). */
	data: Record<string, unknown>;
}

export async function readEntryRow(query: RowQuery, id: string): Promise<EntryRow | null> {
	const rows = (await query.queryRows('SELECT * FROM "entries" WHERE "id" = ?', [id])) as Array<
		Record<string, unknown>
	>;
	const row = rows[0];
	if (row === undefined) return null;
	if (typeof row.id === "string" || typeof row.id === "number") {
		const { id: _rowId, ...data } = row;
		return { id: row.id, data };
	}
	return null;
}
