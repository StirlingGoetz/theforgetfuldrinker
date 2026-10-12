import assert from "node:assert/strict";
import { describe, test } from "node:test";

// Step 6a hardening (Story 2.3 — design *automate row, focus 5: "meta seam
// error-path coverage") — failure-mode and fidelity classes over the meta
// key-value seam (meta.ts). Complements meta.test.ts (seeded-empty, round-trip,
// upsert contract arms) with:
//   - driver fault propagation: exec/queryRows rejections surface UNWRAPPED
//     (same error object — the seam never swallows or rewrites driver faults);
//   - missing-key convention: an empty row set maps to null, never throws;
//   - channel discipline: get touches the read channel only, set the write
//     channel only (statement counters — a seam that reads-on-write or
//     writes-on-read breaks the single-writer composition 3.9/7.5 rely on);
//   - SQL-shape discipline: key/value material is ALWAYS bound params, never
//     spliced into statement text (hostile payloads incl. quote/newline/
//     statement-looking content never appear in the SQL string);
//   - payload fidelity classes: empty, unicode, long, and newline/quote
//     payloads round-trip byte-equal.
// L1 recording-double suite: zero external imports; counters printed.

import { createMetaStore } from "./meta.ts";

function recordingMetaDb() {
	const rows = new Map<string, string>();
	const log: {
		writes: { sql: string; params: readonly unknown[] }[];
		reads: { sql: string; params: readonly unknown[] }[];
	} = { writes: [], reads: [] };
	return {
		log,
		rows,
		exec: async (sql: string, params: readonly unknown[]) => {
			log.writes.push({ sql, params });
			rows.set(String(params[0]), String(params[1]));
		},
		queryRows: async (sql: string, params: readonly unknown[]) => {
			log.reads.push({ sql, params });
			const value = rows.get(String(params[0]));
			return value === undefined ? [] : [{ value }];
		},
	};
}

// F059 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("meta seam error and edge classes (6a-meta)", () => {
	test("6a-meta: exec rejection propagates UNWRAPPED from set (same error object, no swallow/rewrite)", async () => {
		const sentinel = new Error("FIXT.driver-exec-fault marker");
		const store = createMetaStore({
			exec: async () => {
				throw sentinel;
			},
			queryRows: async () => [],
		});
		await assert.rejects(store.set("FIXT.meta/fault-a", "v"), (err: unknown) => {
			assert.equal(
				err,
				sentinel,
				"the seam surfaces the EXACT driver error — never wrapped, never re-messaged",
			);
			return true;
		});
	});

	test("6a-meta: queryRows rejection propagates UNWRAPPED from get (same error object)", async () => {
		const sentinel = new Error("FIXT.driver-read-fault marker");
		const store = createMetaStore({
			exec: async () => undefined,
			queryRows: async () => {
				throw sentinel;
			},
		});
		await assert.rejects(store.get("FIXT.meta/fault-b"), (err: unknown) => {
			assert.equal(err, sentinel, "read-path faults surface verbatim");
			return true;
		});
	});

	test("6a-meta: missing key maps to null on an empty row set — never throws, never fabricates", async () => {
		const store = createMetaStore({
			exec: async () => undefined,
			queryRows: async () => [], // driver truthfully reports zero rows
		});
		const got = await store.get("FIXT.meta/never-written");
		assert.equal(got, null, "absent key ⇒ null (the seam's missing-key convention)");
	});

	test("6a-meta: channel discipline — get emits exactly ONE read statement and ZERO writes; set exactly ONE write and ZERO reads", async () => {
		const db = recordingMetaDb();
		const store = createMetaStore({ exec: db.exec, queryRows: db.queryRows });
		await store.set("FIXT.meta/discipline", "v");
		assert.equal(db.log.writes.length, 1, "set issues exactly one statement");
		assert.equal(db.log.reads.length, 0, "set never touches the read channel");
		db.log.writes.length = 0;
		db.log.reads.length = 0;
		await store.get("FIXT.meta/discipline");
		assert.equal(db.log.reads.length, 1, "get issues exactly one statement");
		assert.equal(
			db.log.writes.length,
			0,
			"get never touches the write channel (read path stays read-only)",
		);
		console.log(`[6a-meta channel discipline] writes-on-set=1/0 reads-on-get=1/0`);
	});

	test("6a-meta: hostile key/value material is ALWAYS bound params — never spliced into statement text", async () => {
		const db = recordingMetaDb();
		const store = createMetaStore({ exec: db.exec, queryRows: db.queryRows });
		const hostileKey = 'k\'); DROP TABLE "meta"; --';
		const hostileValue = 'v\'\n); DELETE FROM "draft"; --\n"quote"';
		await store.set(hostileKey, hostileValue);
		const setStmt = db.log.writes[0];
		assert.ok(setStmt, "non-vacuous: a set statement was recorded");
		assert.ok(
			!setStmt.sql.includes(hostileKey) && !setStmt.sql.includes(hostileValue),
			"hostile material must NOT appear inside the SQL text (bound params only — splice discipline)",
		);
		assert.deepEqual(
			setStmt.params,
			[hostileKey, hostileValue],
			"params carry the hostile material VERBATIM",
		);
		await store.get(hostileKey);
		const getStmt = db.log.reads[0];
		assert.ok(getStmt, "non-vacuous: a get statement was recorded");
		assert.ok(!getStmt.sql.includes(hostileKey), "get SQL text keeps the hostile key out");
		assert.deepEqual(getStmt.params, [hostileKey], "get binds the key verbatim");
		const got = await store.get(hostileKey);
		assert.equal(
			got,
			hostileValue,
			"hostile payload round-trips byte-equal (no escaping drift either way)",
		);
		console.log(
			`[6a-meta splice discipline] hostile shapes bound-verbatim=${2}, sql-text occurrences=0`,
		);
	});

	test("6a-meta: payload fidelity classes — empty, unicode, long, and newline/quote payloads round-trip byte-equal", async () => {
		const db = recordingMetaDb();
		const store = createMetaStore({ exec: db.exec, queryRows: db.queryRows });
		const cases: { label: string; value: string }[] = [
			{ label: "empty string", value: "" },
			{ label: "unicode (emoji + CJK + accented)", value: "🍺 日本語 café — naïve" },
			{ label: "long (10 KiB marker stream)", value: "FIXT-long-".repeat(1200) },
			{ label: "embedded newline + quote", value: "line1\nline2 \"quoted\" 'single'" },
		];
		for (const c of cases) {
			await store.set(`FIXT.meta/fidelity-${c.label}`, c.value);
			const got = await store.get(`FIXT.meta/fidelity-${c.label}`);
			assert.equal(got, c.value, `byte-equal round-trip: ${c.label}`);
		}
		assert.equal(cases.length, 4, "non-vacuous: all fidelity classes exercised");
		console.log(`[6a-meta fidelity] classes=${cases.length} byte-equal round-trips verified`);
	});
});
