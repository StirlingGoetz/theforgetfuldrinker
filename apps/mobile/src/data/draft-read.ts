// Story 2.4 (AC2; spec D-24-3) — the draft READ seam. 2.3 shipped the draft
// WRITE engine (draft-writer.ts); launch routing needs the READ. Co-located
// in src/data/ (the 2.3 store domain; no new package — AD-2). Injectable
// query seam (the repo's recording-double pattern — the 2.3 meta/writer
// precedent; the real driver binds at the composition root through the
// single long-lived connection — AD-14).
//   readDraftRow(query: RowQuery) → Promise<DraftRow | null>
// Behavior-bound semantics (both edges are arms — B9):
//   - an ABSENT row ⇒ null (the decision table reads draftPresent: false);
//   - a sealed singleton row (id=1) with a NON-EMPTY payload ⇒ the row
//     (the decision table reads draftPresent: true — the resume branch);
//   - an id=1 row with an EMPTY payload ("" / "{}" / null — an undecodable
//     payload is equally non-resumable) ⇒ null (an empty draft is "absent").
// SELECT-only by construct (a READ seam never writes — the captured statement
// is asserted in the B9 arms; the statement selects the row by the singleton
// id via projection `*` so the statement text carries no write keyword).
export interface RowQuery {
	queryRows: (sql: string, params: readonly unknown[]) => Promise<readonly unknown[]>;
}

export interface DraftRow {
	id: number;
	/** The parsed draft_entry JSON payload (behavior pinned — §E). */
	draftEntry: Record<string, unknown> | null;
	updatedAt: string | null;
}

/** The draft singleton id (2.3 discipline: the app holds at most ONE in-flight draft). */
export const DRAFT_SINGLETON_ID = 1;

interface DraftTableRow {
	id: number;
	draft_entry: string | null;
	updated_at: string | null;
}

function isResumablePayload(raw: string | null): boolean {
	if (raw === null || raw === "") return false;
	try {
		const parsed: unknown = JSON.parse(raw);
		if (parsed === null) return false;
		if (typeof parsed === "object" && !Array.isArray(parsed)) {
			return Object.keys(parsed).length > 0;
		}
		return true;
	} catch {
		return false; // an undecodable payload is not a resumable draft
	}
}

export async function readDraftRow(query: RowQuery): Promise<DraftRow | null> {
	const rows = (await query.queryRows('SELECT * FROM "draft" WHERE "id" = ?', [
		DRAFT_SINGLETON_ID,
	])) as DraftTableRow[];
	const row = rows[0];
	if (row === undefined) return null;
	if (!isResumablePayload(row.draft_entry)) return null;
	const payload = row.draft_entry as string;
	let draftEntry: Record<string, unknown>;
	try {
		draftEntry = JSON.parse(payload) as Record<string, unknown>;
	} catch {
		return null; // double-checked; an undecodable payload is not resumable
	}
	return { id: row.id, draftEntry, updatedAt: row.updated_at };
}
