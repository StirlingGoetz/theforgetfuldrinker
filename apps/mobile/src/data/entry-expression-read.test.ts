import assert from "node:assert/strict";
import { describe, test } from "node:test";

// Story 3.3 — developer unit coverage of own-catalog expression seam edge
// cases beyond the ATDD scaffold (test-design-story-3-3 R-3.3-02; Pin-Down A).
// The scaffold pins distinct/filter/empty/rejected arms over happy-path rows;
// this suite pins the seam's behavior against malformed store rows (missing
// key, non-string values), the zero-param statement shape, and exact dedupe
// semantics (case-sensitive, stored casing/whitespace preserved verbatim).

import { readOwnExpressions } from "./entry-expression-read.ts";

interface RowQuery {
	queryRows: (sql: string, params: readonly unknown[]) => Promise<readonly unknown[]>;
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

describe("entry-expression-read developer edge coverage", () => {
	test("the single statement carries zero bound params (parameterless projection)", async () => {
		const { calls, query } = recordingQuery([{ expression: "12 Year Old" }]);
		await readOwnExpressions(query);
		assert.equal(calls.length, 1, "one read issues exactly one statement");
		assert.deepEqual(calls[0]?.params, [], "the own-catalog projection binds no params");
	});

	test("malformed rows (missing key, non-string values) are skipped, never thrown", async () => {
		const { query } = recordingQuery([
			{},
			{ expression: undefined },
			{ expression: 42 },
			{ expression: false },
			{ other: "Cask Strength 59.1" },
			{ expression: "Cask Strength 59.1" },
		]);
		assert.deepEqual(
			await readOwnExpressions(query),
			["Cask Strength 59.1"],
			"only string expression values survive; malformed rows never fail the read",
		);
	});

	test("dedupe is exact-string: case variants stay distinct and stored casing is preserved", async () => {
		const { query } = recordingQuery([
			{ expression: "12 Year Old" },
			{ expression: "12 year old" },
			{ expression: "12 Year Old" },
		]);
		assert.deepEqual(
			await readOwnExpressions(query),
			["12 Year Old", "12 year old"],
			"the seam dedupes byte-identical values only; original casing survives verbatim",
		);
	});

	test("leading/trailing whitespace in stored values is preserved verbatim (blank-only still filtered)", async () => {
		const { query } = recordingQuery([
			{ expression: "  Padded Cask  " },
			{ expression: "\t" },
			{ expression: "Padded Cask" },
		]);
		assert.deepEqual(
			await readOwnExpressions(query),
			["  Padded Cask  ", "Padded Cask"],
			"the stored fact is the raw string — blank-only values are filtered, padded values stay untouched",
		);
	});
});
