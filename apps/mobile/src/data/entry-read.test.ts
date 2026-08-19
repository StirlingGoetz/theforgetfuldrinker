import assert from "node:assert/strict";
import { test } from "node:test";

// ATDD Story 2.4 — AC1/S7-seam entry-read seam (test-design-story-2-4.md §E;
// Coverage Plan S7-seam). The single-doorway drill-in contract at the data edge:
// `entry/[id]` receives an entry ID ONLY (route params — no data props from any
// caller) and re-reads from the store through this seam. At E2 the `entries`
// table does not exist (3.1's migration) — the SEAM AND ITS EXPORT are what 3.1
// implements behind; the seam's contract is shape + plumbing:
//   readEntryRow(query: RowQuery, id: string) → Promise<EntryRow | null>
//   - the seam is called with the route-param id as EXACTLY ONE parameter —
//     the recording query double captures the statement + params and asserts
//     params deep-equals [id] (no extra arguments, no forwarded data);
//   - the SELECT targets the `entries` table; a READ seam never writes;
//   - the E2 resolution is the not-found shape (null — no rows without the table);
//   - the EXPORT is stable by name (3.1 implements behind it; the L2 S7 doorway
//     arm mocks this module path and asserts the call signature).
// RED at baseline 8f218cb: src/data/entry-read.ts absent —
// ERR_MODULE_NOT_FOUND names the module (never a config crash).

const FIXT_ID = "FIXT-ENTRY-0001"; // FIXT-class fictional id (2.3 fixture discipline carried)

interface RowQuery {
	queryRows: (sql: string, params: readonly unknown[]) => Promise<readonly unknown[]>;
}

test("S7-seam: readEntryRow(query, id) — exactly one id parameter; the SELECT targets `entries`; never writes", async () => {
	const mod = await import("./entry-read.ts");
	assert.equal(
		typeof mod.readEntryRow,
		"function",
		"entry-read.ts: the stable named export readEntryRow is absent (3.1 implements behind this export)",
	);
	const calls: { sql: string; params: readonly unknown[] }[] = [];
	const query: RowQuery = {
		async queryRows(sql: string, params: readonly unknown[]) {
			calls.push({ sql, params });
			return [];
		},
	};
	await mod.readEntryRow(query, FIXT_ID);
	assert.equal(calls.length, 1, "one read ⇒ exactly one query statement");
	assert.deepEqual(
		calls[0]!.params,
		[FIXT_ID],
		`the id travels as EXACTLY ONE parameter (single-doorway: the screen passes no data — got params: ${JSON.stringify(calls[0]!.params)})`,
	);
	assert.ok(/SELECT/i.test(calls[0]!.sql), `the seam issues a SELECT (got: ${calls[0]!.sql})`);
	assert.ok(
		/"entries"/.test(calls[0]!.sql),
		`the statement targets the entries table (got: ${calls[0]!.sql})`,
	);
	assert.ok(
		!/INSERT|UPDATE|DELETE/i.test(calls[0]!.sql),
		"a READ seam must never issue a write statement",
	);
});

test("S7-seam: E2 shape — the not-found resolution (no entries table at E2 ⇒ null; the placeholder body is the screen's job)", async () => {
	const mod = await import("./entry-read.ts");
	const query: RowQuery = {
		async queryRows(): Promise<readonly unknown[]> {
			return [];
		},
	};
	const row = await mod.readEntryRow(query, FIXT_ID);
	assert.equal(
		row,
		null,
		"at E2 the re-read resolves the not-found shape (null) — the doorway renders the string-keyed placeholder detail body (S7 doorway arm, L2)",
	);
});
