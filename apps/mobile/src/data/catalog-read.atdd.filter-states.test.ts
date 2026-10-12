import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { ERR_STORE_READ_FAILED, VERDICTS } from "@forgetfuldrinker/domain";
import { strings } from "../strings/en.ts";
import type { CatalogModule } from "./catalog-read-atdd-harness.ts";
import { projectionOptions, rawRow } from "./catalog-read-atdd-harness.ts";
import { filterCatalogRows } from "./catalog-search.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";

// F009 (H5): the Story 4.3/4.4 arms split from catalog-read.atdd.test.ts
// into their own focused file (per-subject files; assertions byte-preserved).

// F009 (H5): verbatim copy of the test-local loader (the static-corpus gate
// red-lines computed dynamic-import specifiers in non-test modules, so the
// loader rides per test file).
async function loadCatalogModule(): Promise<CatalogModule | null> {
	const modulePath = "./catalog-read.ts";
	try {
		return (await import(modulePath)) as CatalogModule;
	} catch (error) {
		if (error instanceof Error && /Cannot find module|ERR_MODULE_NOT_FOUND/.test(error.message))
			return null;
		throw error;
	}
}

describe("Story 4.3 Catalog verdict filter data acceptance", () => {
	const filterStrings = strings as unknown as Record<string, string | undefined>;

	test("4.3-U04 [P1] the read seam is untouched: byte-identical single zero-parameter read-only SELECT with zero verdict predicates, unchanged 4.1/4.2 row boundary, a verdict-free matcher contract, and the locked vocabulary", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.3-U04 RED: the Catalog batched read is not implemented");
		const calls: Array<{ sql: string; params: readonly unknown[] }> = [];
		await mod!.readCatalogRows!({
			queryRows: async (sql: string, params: readonly unknown[]) => {
				calls.push({ sql, params });
				return [];
			},
		} as never);
		assert.equal(calls.length, 1, "the read stays exactly one batched query");
		assert.deepEqual(calls[0]!.params, []);
		// Byte-identical to the 4.1/4.2 anchored pin: the SELECT itself gains
		// nothing for the verdict filter — no widened or narrowed boundary.
		assert.match(
			calls[0]!.sql,
			/^\s*SELECT\s+"?id"?,\s*"?type"?,\s*"?distillery"?,\s*"?expression"?,\s*"?name_override"?,\s*"?origin"?,\s*"?verdict"?,\s*"?logged_at"?,\s*"?activity_at"?,\s*"?notes"?,\s*"?flavor_tags"?\s+FROM\s+"?entries"?\s+ORDER BY\s+"?activity_at"? DESC,\s*"?logged_at"? DESC,\s*"?id"? ASC\s*;?\s*$/i,
			"4.3-U04 RED: the batched SELECT must stay byte-identical (zero verdict predicates, unchanged row boundary)",
		);
		// Zero verdict predicates: no narrowing clause of any kind exists.
		assert.doesNotMatch(calls[0]!.sql, /WHERE|LIKE|MATCH|INSERT|UPDATE|DELETE/i);
		// Unknown/retired verdict values reject at the read boundary and can never
		// reach the filter — degenerate verdict inputs never crash the projection.
		await assert.rejects(
			() =>
				mod!.readCatalogRows!({
					queryRows: async () => [rawRow({ verdict: "Best" })],
				} as never) as never,
			Error,
			"a verdict outside the locked vocabulary must reject the read",
		);
		// filterCatalogRows keeps its (rows, query, options) shape: no verdict
		// parameter exists, and rows differing only in verdict match identically.
		assert.equal(filterCatalogRows.length, 3, "the matcher stays verdict-free by signature");
		const options = { typeLabels: {}, originLabelFor: () => null, flavorLabelFor: () => null };
		// The matcher consumes the parsed-array row shape (CatalogSearchRow), so
		// the parity probes re-shape the raw JSON-text fixture field to the parsed
		// empty array — scaffold type repair, no behavior change.
		const liked = { ...rawRow({ id: "parity-a", verdict: "Liked" }), flavor_tags: [] as string[] };
		const loved = { ...rawRow({ id: "parity-a", verdict: "Loved" }), flavor_tags: [] as string[] };
		assert.deepEqual(
			filterCatalogRows([liked], "ardbeg", options).map((row) => row.id),
			["parity-a"],
			"verdict-only differences never change search outcomes",
		);
		assert.deepEqual(
			filterCatalogRows([loved], "ardbeg", options).map((row) => row.id),
			["parity-a"],
		);
		assert.deepEqual(
			filterCatalogRows([loved], "Loved", options),
			[],
			"verdict words stay outside the searchable scope (verdict-free contract)",
		);
		// The locked NFR-8 vocabulary, in locked order, from the domain owner.
		assert.deepEqual([...VERDICTS], ["Disliked", "Fine", "Liked", "Loved"]);
	});

	test("4.3-I01 [P1] real migrated SQLite stores exactly the locked verdict enum and delivers it through one unchanged batched query in authoritative order", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.3-I01 RED: the production read is not implemented");
		const db = new DatabaseSync(":memory:");
		try {
			for (const step of MIGRATION_CHAIN) db.exec(step.sql);
			const insert = db.prepare(
				"INSERT INTO entries (id,type,flavor_tags,verdict,logged_at,activity_at) VALUES (?,?,?,?,?,?)",
			);
			// All four locked verdicts, seeded so the authoritative sequence
			// interleaves them (the stored values that drive the page's composed
			// intersection; the intersection itself is exercised at L2 — folded L1).
			for (const [id, verdict, at] of [
				["v-loved", "Loved", "2026-09-01T00:00:00.000Z"],
				["v-disliked", "Disliked", "2026-08-20T00:00:00.000Z"],
				["v-liked", "Liked", "2026-08-10T00:00:00.000Z"],
				["v-fine", "Fine", "2026-08-01T00:00:00.000Z"],
			] as const) {
				insert.run(id, "scotch", "[]", verdict, at, at);
			}
			// The stored dimension is enum-of-locked-vocabulary at the schema level.
			assert.throws(
				() =>
					insert.run(
						"v-bogus",
						"scotch",
						"[]",
						"Best",
						"2026-07-01T00:00:00.000Z",
						"2026-07-01T00:00:00.000Z",
					),
				"the entries_verdict_check constraint must reject non-vocabulary verdicts",
			);
			let queryCount = 0;
			const rows = (await mod!.readCatalogRows!({
				queryRows: async (sql: string, params: readonly unknown[]) => {
					queryCount += 1;
					return db.prepare(sql).all(...(params as never[])) as never;
				},
			} as never)) as Array<Record<string, unknown>>;
			assert.equal(queryCount, 1, "exactly one batched query per read, zero per-row access");
			assert.deepEqual(
				rows.map((row) => row.id),
				["v-loved", "v-disliked", "v-liked", "v-fine"],
				"the authoritative order survives the unchanged selection",
			);
			assert.deepEqual(
				rows.map((row) => row.verdict),
				["Loved", "Disliked", "Liked", "Fine"],
				"stored enum values are delivered byte-exactly as stored, no normalization",
			);
			// Explicit per-input expected outcomes (in locked VERDICTS order): each
			// locked verdict owns exactly its hand-authored stored rows, pairwise
			// disjoint, no hidden criteria.
			const delivered = rows as Array<{ id: string; verdict: string }>;
			assert.deepEqual(
				VERDICTS.map((verdict) =>
					delivered.filter((row) => row.verdict === verdict).map((row) => row.id),
				),
				[["v-disliked"], ["v-fine"], ["v-liked"], ["v-loved"]],
			);
		} finally {
			db.close();
		}
	});

	test("4.3-G01 [P1] chip copy is externalized byte-exactly in the string table (one key per control) and the search surface stays verdict-free", async () => {
		// 4.3-G01 RED: the six additive chip cells do not exist yet; the byte
		// values below are the frozen oracle the implementation must add.
		assert.equal(filterStrings.catalogFilterAllLabel, "All");
		assert.equal(filterStrings.catalogFilterAllAccessibilityLabel, "Filter: All");
		assert.equal(filterStrings.catalogFilterDislikedLabel, "Filter: Disliked");
		assert.equal(filterStrings.catalogFilterFineLabel, "Filter: Fine");
		assert.equal(filterStrings.catalogFilterLikedLabel, "Filter: Liked");
		assert.equal(filterStrings.catalogFilterLovedLabel, "Filter: Loved");
		// Protective: the matcher module gains no verdict-typed export and no
		// composition entry point (the AND-combination lives in the page).
		const search = await import("./catalog-search.ts");
		assert.deepEqual(Object.keys(search).sort(), [
			"CATALOG_QUERY_MAX_LENGTH",
			"filterCatalogRows",
			"truncateCatalogQuery",
		]);
	});
});

// Story 4.4 active ATDD scaffolds (catalog states + continuity, data lane): the
// brief's seam rule keeps the read-seam guard class in the Node lane. Both
// scaffolds are PROTECTIVE GUARDS allowed green at scaffold time (brief guard
// list) — I01 records the read-failure contract the page's C05 mocked-rejection
// arm builds on; G01 pins the frozen/consumed copy cells the four-state
// containers must consume (the six ADDITIVE cells are the DEV step's to land
// and are asserted at L2 through the loose-record byte oracles, not here).
// Recorded I01 oracle decision: the story fence keeps `catalog-read.ts`
// unchanged ("read failure already rejects the promise; the page's handling is
// 4.4's"), so the ERR_STORE_READ_FAILED identity cannot attach at
// `readCatalogRows` without a forbidden seam change; the L3 guard therefore
// pins (a) fault-injected rejection PROPAGATION (never resolved empty, never
// swallowed), (b) the domain-owned identity consumed by the read-path boundary
// (exactly the imported specifier, zero literal re-declaration), and (c) the
// one-query census + byte-identical SELECT. Never asserts presentation.
describe("Story 4.4 catalog states + continuity data acceptance", () => {
	// Typed-loose accessor (4.2/4.3 precedent) so a missing cell fails loudly.
	const stateStrings = strings as unknown as Record<string, string | undefined>;

	test("4.4-I01 [P1] real migrated SQLite fault injection: the read seam keeps rejecting (never swallows, never resolves empty) while the store-read identity stays domain-owned and the one-query census and SELECT gain nothing", async () => {
		const mod = await loadCatalogModule();
		assert.notEqual(mod, null, "4.4-I01 RED: the Catalog batched read is not implemented");
		const db = new DatabaseSync(":memory:");
		try {
			for (const step of MIGRATION_CHAIN) db.exec(step.sql);
			const insert = db.prepare(
				"INSERT INTO entries (id,type,flavor_tags,verdict,logged_at,activity_at) VALUES (?,?,?,?,?,?)",
			);
			insert.run(
				"i01-a",
				"scotch",
				"[]",
				"Loved",
				"2026-09-01T00:00:00.000Z",
				"2026-09-01T00:00:00.000Z",
			);
			insert.run(
				"i01-b",
				"bourbon",
				"[]",
				"Fine",
				"2026-08-01T00:00:00.000Z",
				"2026-08-01T00:00:00.000Z",
			);
			const calls: Array<{ sql: string; params: readonly unknown[] }> = [];
			const runRead = async () => {
				calls.length = 0;
				return (await mod!.readCatalogRows!({
					queryRows: async (sql: string, params: readonly unknown[]) => {
						calls.push({ sql, params });
						return db.prepare(sql).all(...(params as never[])) as never;
					},
				} as never)) as readonly unknown[];
			};
			// Baseline: the unchanged single batched read over the real store.
			const baseline = await runRead();
			assert.equal(calls.length, 1, "exactly one batched query per read, zero per-row access");
			assert.equal(baseline.length, 2);
			// The SELECT gains nothing: byte-identical to the 4.1/4.2/4.3 anchored pin
			// (zero new predicates/columns — AC6's read-seam fence, re-pinned for 4.4).
			assert.match(
				calls[0]!.sql,
				/^\s*SELECT\s+"?id"?,\s*"?type"?,\s*"?distillery"?,\s*"?expression"?,\s*"?name_override"?,\s*"?origin"?,\s*"?verdict"?,\s*"?logged_at"?,\s*"?activity_at"?,\s*"?notes"?,\s*"?flavor_tags"?\s+FROM\s+"?entries"?\s+ORDER BY\s+"?activity_at"? DESC,\s*"?logged_at"? DESC,\s*"?id"? ASC\s*;?\s*$/i,
				"4.4-I01 guard: the batched SELECT must stay byte-identical (zero new predicates/columns)",
			);
			// Fault injection against the REAL SQLite layer: the read failure must
			// propagate through the unchanged seam — never resolve empty, never be
			// swallowed at the data lane (the page's C05 arm owns the presentation).
			db.exec("DROP TABLE entries");
			await assert.rejects(
				() => runRead(),
				Error,
				"the store read failure must reject the read seam's promise, not resolve to empty rows",
			);
			assert.equal(calls.length, 1, "the failed read still owns exactly one batched query attempt");
			// The store-read failure identity is domain-owned and CONSUMED, never
			// re-declared: the composition-root boundary classifies with the exact
			// imported specifier and zero quoted literals (static-corpus §G shape).
			assert.equal(typeof ERR_STORE_READ_FAILED, "string");
			assert.equal(ERR_STORE_READ_FAILED, "ERR_STORE_READ_FAILED");
			const connectionSource = readFileSync(
				new URL("./connection.ts", import.meta.url).pathname,
				"utf8",
			);
			assert.match(
				connectionSource,
				/import \{\s*ERR_STORE_READ_FAILED\s*\} from "@forgetfuldrinker\/domain"/,
				"the read-path boundary consumes the domain-owned identity",
			);
			assert.doesNotMatch(
				connectionSource,
				/["']ERR_STORE_READ_FAILED["']/,
				"the identity is never re-declared as a literal at the read-path boundary",
			);
		} finally {
			db.close();
		}
	});

	test("4.4-G01 [P1] the frozen read-error pair stays byte-exact and consumed (never re-added), the existing Catalog copy cells stay byte-identical, and the page source gains no hard-coded user-facing copy", () => {
		// Consumed, never re-added: the 2.2-frozen pair the read-error state must
		// consume (byte oracle; the six 4.4 ADDITIVE cells are DEV's — L2 oracles
		// pin their proposed key names, this guard pins what already exists).
		assert.equal(stateStrings.errorStoreRead, "Couldn't load your record.");
		assert.equal(stateStrings.errorStoreReadAction, "Try again");
		// Zero mutation of the frozen/consumed Catalog cells (one key per control).
		assert.equal(stateStrings.catalogSearchPlaceholder, "Search name, origin, flavor…");
		assert.equal(stateStrings.catalogSearchFieldLabel, "Search your record");
		assert.equal(stateStrings.catalogSearchClearLabel, "Clear search");
		assert.equal(stateStrings.catalogSearchGlyph, "🔍");
		assert.equal(stateStrings.catalogSearchClearGlyph, "✕");
		assert.equal(stateStrings.catalogFilterAllLabel, "All");
		assert.equal(stateStrings.catalogFilterAllAccessibilityLabel, "Filter: All");
		assert.equal(stateStrings.catalogFilterDislikedLabel, "Filter: Disliked");
		assert.equal(stateStrings.catalogFilterFineLabel, "Filter: Fine");
		assert.equal(stateStrings.catalogFilterLikedLabel, "Filter: Liked");
		assert.equal(stateStrings.catalogFilterLovedLabel, "Filter: Loved");
		assert.equal(stateStrings.catalogHeading, "Your Record");
		// The orphaned 2.4 placeholder cell's fate is an explicit recorded DEV
		// decision (Task 4) — until then the cell stays present and unconsumed by
		// production (the 4.1-C06 render absence pin remains untouched).
		assert.equal(typeof stateStrings.catalogPlaceholderBody, "string");
		// The page gains no hard-coded user-facing copy for the new states (the
		// externalized-strings gate owns the corpus; this pins the read-error
		// quartet can only arrive through the string table).
		const route = readFileSync(
			new URL("../../app/(tabs)/catalog.tsx", import.meta.url).pathname,
			"utf8",
		);
		assert.doesNotMatch(
			route,
			/No matches|Clear search & filters|Nothing here yet|Log your first pour|Restoring from a backup|Couldn't load your record/,
			"4.4 frozen copy reaches the page only through externalized string-table cells",
		);
	});
});
