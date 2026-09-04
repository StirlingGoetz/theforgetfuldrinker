import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, test } from "node:test";
import { pathToFileURL } from "node:url";

// Story 3.3 ATDD — own-catalog expression autocomplete read seam (3.3-UNIT-001/002;
// test-design-story-3-3 Contract Pin-Down A). The seam follows the established
// entry-distillery-read.ts/entry-read.ts rules: a narrow screen-invisible READ over
// the `entries` table returning the distinct non-null/non-blank `expression` strings
// that feed the autocomplete row, issued through the RowQuery double — the screen
// never queries Drizzle. RED at the Story 3.3 baseline: src/data/entry-expression-read.ts
// is absent — every red names that missing seam, never a harness error.

interface RowQuery {
	queryRows: (sql: string, params: readonly unknown[]) => Promise<readonly unknown[]>;
}

const seamUrl = pathToFileURL(join(import.meta.dirname, "entry-expression-read.ts")).href;

async function importSeam(): Promise<Record<string, unknown>> {
	try {
		return (await import(seamUrl)) as Record<string, unknown>;
	} catch (error) {
		assert.fail(`Story 3.3 RED: own-catalog expression read seam is missing: ${String(error)}`);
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

describe("Story 3.3 own-catalog expression read seam", () => {
	test("3.3-UNIT-001 [P0] seam returns distinct non-null/non-blank own expressions in first-seen order over one SELECT-only statement", async () => {
		const seam = await importSeam();
		const read = seam.readOwnExpressions;
		assert.equal(
			typeof read,
			"function",
			"entry-expression-read.ts exports readOwnExpressions(query)",
		);
		const { calls, query } = recordingQuery([
			{ id: 1, expression: "12 Year Old" },
			{ id: 2, expression: null },
			{ id: 3, expression: "12 Year Old" },
			{ id: 4, expression: "   " },
			{ id: 5, expression: "Cask Strength 59.1" },
		]);
		const result = await (read as (q: RowQuery) => Promise<readonly string[]>)(query);
		assert.deepEqual(
			result,
			["12 Year Old", "Cask Strength 59.1"],
			"nulls, blanks, and duplicates are filtered; dedupe keeps the first-seen deterministic order (test-design-story-3-3 Pin-Down A.2)",
		);
		assert.equal(calls.length, 1, "one read issues exactly one statement");
		const statement = calls[0]?.sql ?? "";
		assert.ok(/SELECT/i.test(statement), `the seam issues a SELECT (got: ${statement})`);
		assert.ok(
			/"entries"/.test(statement),
			`the SELECT targets the entries table — bundled artifacts are never a source (got: ${statement})`,
		);
		assert.ok(/"expression"/i.test(statement), "the SELECT projects the expression column");
		assert.doesNotMatch(statement, /INSERT|UPDATE|DELETE|DROP|CREATE/i, "a READ seam never writes");
	});

	test("3.3-UNIT-002 [P0] an empty entries table resolves to an empty suggestion set, never an error", async () => {
		const seam = await importSeam();
		const read = seam.readOwnExpressions as (q: RowQuery) => Promise<readonly string[]>;
		assert.equal(typeof read, "function", "entry-expression-read.ts exports readOwnExpressions");
		const { query } = recordingQuery([]);
		assert.deepEqual(await read(query), [], "no entries means no suggestions, never a failure");
	});

	test("3.3-UNIT-002b [P0] a rejected seam (store not booted) resolves to an empty suggestion set, never an error path", async () => {
		const seam = await importSeam();
		const read = seam.readOwnExpressions as (q: RowQuery) => Promise<readonly string[]>;
		assert.equal(typeof read, "function", "entry-expression-read.ts exports readOwnExpressions");
		// 2.4 not-found ownership pattern retained from 3.2 (Pin-Down A.3): the
		// pre-store render shape surfaces ZERO suggestions, never a thrown read.
		const rejecting: RowQuery = {
			queryRows: () => Promise.reject(new Error("store not booted")),
		};
		assert.deepEqual(
			await read(rejecting),
			[],
			"a rejected seam resolves to an empty set — autocomplete is additive, never a gate",
		);
	});
});
