import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC2 A2-meta arm (P1; test-design-story-2-3.md Coverage Plan:
// "get/set seam round-trip via recording double; meta seeded-empty at init (zero
// key rows — consumer keys are 2.5/5.5/7.x); ownership is by key naming
// per the founder-ruled split documented at the schema").
// L1 recording-double suite: zero external imports; RED at baseline ae77ae4 —
// ./meta.ts absent.
//
// Pinned contract points from meta.ts:
//   - META_SEED_ROWS — the rows the init migration inserts into meta: an EMPTY
//     array (consumer keys are their owning stories' to create, never 2.3's).
//   - createMetaStore({ exec, queryRows }) => { set(key, value), get(key) } —
//     value round-trips byte-equal; set overwrites the existing key (upsert).

import { createMetaStore, META_SEED_ROWS } from "./meta.ts";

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

// F060 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("meta get/set seam (A2-meta)", () => {
	test("A2-meta: seeded EMPTY at init — zero key rows (R-012 consumer-key pre-creation discipline)", () => {
		assert.ok(Array.isArray(META_SEED_ROWS), "META_SEED_ROWS is an array");
		assert.equal(
			META_SEED_ROWS.length,
			0,
			"meta ships seeded-empty: consumer keys belong to 2.5/5.5/7.x — 2.3 ships the table + seam ONLY",
		);
		console.log(`[A2-meta] seed rows: ${META_SEED_ROWS.length}`);
	});

	test("A2-meta: get/set seam round-trips a value byte-equal via the recording double", async () => {
		const db = recordingMetaDb();
		const store = createMetaStore({ exec: db.exec, queryRows: db.queryRows });
		await store.set("FIXT.meta/device-local-alpha", "stand-in-value");
		const got = await store.get("FIXT.meta/device-local-alpha");
		assert.equal(got, "stand-in-value", "byte-equal round-trip through the seam");
		assert.ok(db.log.writes.length > 0 && db.log.reads.length > 0, "write+read channels recorded");
	});

	test("A2-meta: set upserts — writing the same key overwrites rather than duplicates", async () => {
		const db = recordingMetaDb();
		const store = createMetaStore({ exec: db.exec, queryRows: db.queryRows });
		await store.set("FIXT.meta/overwrite", "first");
		await store.set("FIXT.meta/overwrite", "second");
		const got = await store.get("FIXT.meta/overwrite");
		assert.equal(got, "second");
		assert.equal(
			[...db.rows.keys()].filter((k) => k === "FIXT.meta/overwrite").length,
			1,
			"one row per key (PK discipline — never a second row)",
		);
	});
});
