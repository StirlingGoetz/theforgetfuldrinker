import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, test } from "node:test";
import { pathToFileURL } from "node:url";

// Story 3.2 ATDD — own-record distillery pinning read seam (UNIT-003; test-design-story-3-2
// Contract Pin-Down A.3). The seam follows the established entry-read.ts/draft-read.ts rules:
// a narrow screen-invisible READ over the `entries` table returning the distinct non-null
// `distillery` name strings for pinning, issued through the RowQuery double — the screen never
// queries Drizzle. RED at the Story 3.2 baseline: src/data/entry-distillery-read.ts absent.

interface RowQuery {
	queryRows: (sql: string, params: readonly unknown[]) => Promise<readonly unknown[]>;
}

const seamUrl = pathToFileURL(join(import.meta.dirname, "entry-distillery-read.ts")).href;

async function importSeam(): Promise<Record<string, unknown>> {
	try {
		return (await import(seamUrl)) as Record<string, unknown>;
	} catch (error) {
		assert.fail(`Story 3.2 RED: own-record distillery read seam is missing: ${String(error)}`);
	}
}

function recordingQuery(rows: Array<Record<string, unknown>>) {
	const calls: { sql: string; params: readonly unknown[] }[] = [];
	const query: RowQuery = {
		async queryRows(sql: string, params: readonly unknown[]) {
			calls.push({ sql, params });
			return rows;
		},
	};
	return { calls, query };
}

describe("Story 3.2 own-record distillery pinning seam", () => {
	test("3.2-UNIT-003 [P0] seam returns distinct non-null own-record names in first-seen order over a read-only SELECT", async () => {
		const seam = await importSeam();
		const read = seam.readOwnDistilleryNames;
		assert.equal(
			typeof read,
			"function",
			"entry-distillery-read.ts exports readOwnDistilleryNames(query)",
		);
		const { calls, query } = recordingQuery([
			{ id: 1, distillery: "Glenfiddich" },
			{ id: 2, distillery: null },
			{ id: 3, distillery: "Glenfiddich" },
			{ id: 4, distillery: "   " },
			{ id: 5, distillery: "FIXT Own Croft" },
		]);
		const result = await (read as (q: RowQuery) => Promise<readonly string[]>)(query);
		assert.deepEqual(
			result,
			["Glenfiddich", "FIXT Own Croft"],
			"nulls, blanks, and duplicates are filtered in first-seen deterministic order",
		);
		assert.equal(calls.length, 1, "one read issues exactly one statement");
		const statement = calls[0]?.sql ?? "";
		assert.ok(/SELECT/i.test(statement), `the seam issues a SELECT (got: ${statement})`);
		assert.ok(
			/"entries"/.test(statement),
			`the SELECT targets the entries table (got: ${statement})`,
		);
		assert.ok(/"distillery"/i.test(statement), `the SELECT projects the distillery column`);
		assert.doesNotMatch(statement, /INSERT|UPDATE|DELETE|DROP|CREATE/i, "a READ seam never writes");
	});

	test("3.2-UNIT-003b [P1] an empty entries table resolves to an empty pin set, not an error", async () => {
		const seam = await importSeam();
		const read = seam.readOwnDistilleryNames as (q: RowQuery) => Promise<readonly string[]>;
		assert.equal(
			typeof read,
			"function",
			"entry-distillery-read.ts exports readOwnDistilleryNames",
		);
		const { query } = recordingQuery([]);
		assert.deepEqual(await read(query), [], "no entries means no pins, never a failure");
	});
});
