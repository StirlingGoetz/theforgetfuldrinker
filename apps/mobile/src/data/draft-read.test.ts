import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.4 — AC2/B9 draft-read seam (spec D-24-3; test-design-story-2-4.md §E;
// Coverage Plan B9-draft-read). 2.3 shipped the draft WRITE engine; launch routing
// needs the READ. The seam (co-located in src/data/, 2.3 store domain; injectable
// query seam = the repo's recording-double pattern; no new package — AD-2):
//   readDraftRow(query: RowQuery) → Promise<DraftRow | null>
//   DraftRow = { id: number; draftEntry: Record<string, unknown> | null; updatedAt: string | null }
// Behavior-bound semantics (both edges are arms):
//   - an ABSENT row ⇒ null;
//   - a sealed singleton row (id=1) with a NON-EMPTY payload ⇒ the row;
//   - an id=1 row with an EMPTY payload (""/{}/null) ⇒ null (an empty draft is
//     "absent" — the decision table treats it as draftPresent: false);
//   - recording query double: statements captured; the read seam NEVER writes
//     (captured SQL is SELECT-only, no INSERT/UPDATE/DELETE).
// RED at baseline 8f218cb: src/data/draft-read.ts absent —
// ERR_MODULE_NOT_FOUND names the module (never a config crash).

interface Row {
	id: number;
	draft_entry: string | null;
	updated_at: string | null;
}

interface RowQuery {
	queryRows: (sql: string, params: readonly unknown[]) => Promise<readonly unknown[]>;
}

function recordingQuery(rows: Row[]): {
	query: RowQuery;
	calls: { sql: string; params: readonly unknown[] }[];
} {
	const calls: { sql: string; params: readonly unknown[] }[] = [];
	return {
		query: {
			async queryRows(sql: string, params: readonly unknown[]) {
				calls.push({ sql, params });
				return rows;
			},
		},
		calls,
	};
}

// F053 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("draft read seam: absent/empty semantics (B9, D-24-3)", () => {
	test("B9-draft-read: absent row ⇒ null; the read seam issues SELECT-only (it never writes)", async () => {
		const mod = await import("./draft-read.ts");
		const { query, calls } = recordingQuery([]);
		const row = await mod.readDraftRow(query);
		assert.equal(
			row,
			null,
			"no draft row in the table ⇒ null (the decision table reads draftPresent: false)",
		);
		assert.equal(calls.length, 1, "exactly one query statement for one read");
		assert.ok(
			/SELECT/i.test(calls[0]!.sql),
			`the read seam issues a SELECT (got: ${calls[0]!.sql})`,
		);
		assert.ok(
			/"draft"/.test(calls[0]!.sql),
			`the statement targets the draft table (got: ${calls[0]!.sql})`,
		);
		assert.ok(
			!/INSERT|UPDATE|DELETE/i.test(calls[0]!.sql),
			"a READ seam must never issue a write statement",
		);
	});

	test("B9-draft-read: sealed singleton id=1 with a NON-EMPTY payload ⇒ the row", async () => {
		const mod = await import("./draft-read.ts");
		const payload = { drink: "fixture-pour", notes: "FIXT-class fictional entry" };
		const { query } = recordingQuery([
			{ id: 1, draft_entry: JSON.stringify(payload), updated_at: "2026-08-19T00:00:00.000Z" },
		]);
		const row = await mod.readDraftRow(query);
		assert.ok(
			row !== null,
			"a non-empty id=1 draft row resolves THE row (draftPresent: true — the resume branch)",
		);
		assert.equal(row.id, 1, "the row carries the singleton id");
		assert.deepEqual(
			row.draftEntry,
			payload,
			"the payload is the parsed draft_entry JSON (behavior pinned in §E)",
		);
	});

	test("B9-draft-read: id=1 with an EMPTY payload ⇒ null (an empty draft is absent — the D-24-3 edge)", async () => {
		const mod = await import("./draft-read.ts");
		for (const empty of ["{}", "", null]) {
			const { query } = recordingQuery([
				{ id: 1, draft_entry: empty, updated_at: "2026-08-19T00:00:00.000Z" },
			]);
			const row = await mod.readDraftRow(query);
			assert.equal(
				row,
				null,
				`id=1 EMPTY payload (${JSON.stringify(empty)}) ⇒ null — an empty draft is "absent" (decision treats it as draftPresent: false)`,
			);
		}
	});
});
