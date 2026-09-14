// Story 4.2 acceptance suite: every assertion pins the AD-13 contract (scope matrix, NFD both
// sides, literal wildcards, 120-char cap, order preservation). Frozen RED at 4441ae8, green since
// the wave-1 scaffold-defect fixes (989f313); wave 2 strengthens the degenerate-input,
// activity_at-exclusion, and dedup pins. Native assistive-technology, representative-ARM, and
// RQ-4.1 performance evidence stay pending/no-claim.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

type CatalogSearchRow = {
	id: string;
	type: string;
	distillery: string | null;
	expression: string | null;
	name_override: string | null;
	origin: string | null;
	verdict: string;
	notes: string | null;
	flavor_tags: readonly string[];
	// Real rows carry activity_at; it is presentation-only and must never become a search key.
	activity_at: string | null;
};

type CatalogSearchOptions = {
	typeLabels: Readonly<Record<string, string>>;
	originLabelFor: (type: string, origin: string | null) => string | null;
	flavorLabelFor: (tagId: string) => string | null;
};

type CatalogSearchModule = {
	filterCatalogRows: (
		rows: readonly CatalogSearchRow[],
		query: string,
		options: CatalogSearchOptions,
	) => readonly CatalogSearchRow[];
	truncateCatalogQuery: (input: string) => string;
	CATALOG_QUERY_MAX_LENGTH: number;
};

async function loadCatalogSearchModule(): Promise<CatalogSearchModule | null> {
	const modulePath = "./catalog-search.ts";
	try {
		return (await import(modulePath)) as CatalogSearchModule;
	} catch (error) {
		if (error instanceof Error && /Cannot find module|ERR_MODULE_NOT_FOUND/.test(error.message))
			return null;
		throw error;
	}
}

function searchRow(overrides: Partial<CatalogSearchRow> = {}): CatalogSearchRow {
	return {
		id: "fixt-row",
		type: "scotch",
		distillery: null,
		expression: null,
		name_override: null,
		origin: null,
		verdict: "Fine",
		notes: null,
		flavor_tags: [],
		activity_at: null,
		...overrides,
	};
}

/** Hand-authored display mappings are the independent oracle; the module owns no copy. */
const searchOptions: CatalogSearchOptions = {
	typeLabels: {
		scotch: "Scotch",
		bourbon: "Bourbon",
		other: "Other",
		american_single_malt: "American Single Malt",
	},
	originLabelFor: (type, origin) => {
		if (origin === null || origin.trim().length === 0) return null;
		return origin === "islay" ? "Islay" : origin === "highlands" ? "The Highlands" : origin;
	},
	flavorLabelFor: (tagId) =>
		tagId === "f-peat" ? "Peat" : tagId === "f-vanilla" ? "Vanilla" : null,
};

function idsOf(rows: readonly CatalogSearchRow[]): string[] {
	return rows.map((row) => row.id);
}

describe("Story 4.2 Catalog search matcher acceptance (active RED)", () => {
	test("4.2-U01 [P1] the matcher matches every scoped fact independently, never a non-scope fact, and preserves authoritative order", async () => {
		const mod = await loadCatalogSearchModule();
		assert.notEqual(
			mod,
			null,
			"4.2-U01 RED: the Catalog in-memory search matcher is not implemented",
		);
		assert.equal(
			typeof mod!.filterCatalogRows,
			"function",
			"4.2-U01 RED: filterCatalogRows is absent",
		);
		const rows = [
			searchRow({
				id: "row-override",
				name_override: "Private Cask",
				distillery: "Ardbeg",
				expression: "Wee Beastie",
			}),
			searchRow({ id: "row-type-other", type: "other" }),
			searchRow({ id: "row-type-asm", type: "american_single_malt" }),
			searchRow({ id: "row-type-retired", type: "moonshine" }),
			searchRow({ id: "row-origin", origin: "highlands" }),
			searchRow({ id: "row-flavor", flavor_tags: ["f-peat", "f-lost-tag"], notes: "peat smoke" }),
			searchRow({
				id: "row-notes",
				notes: "Birthday pour with Dad",
				activity_at: "2026-09-08T04:00:00.000Z",
			}),
			searchRow({ id: "row-plain", verdict: "Loved" }),
			searchRow({ id: "row-dual", distillery: "Ardbeg", notes: "dram" }),
		];
		const filter = (query: string) => mod!.filterCatalogRows(rows, query, searchOptions);
		assert.deepEqual(idsOf(filter("private cask")), ["row-override"], "name_override matches");
		assert.deepEqual(
			idsOf(filter("ardbeg")),
			["row-override", "row-dual"],
			"distillery facts match every Ardbeg entry in authoritative order",
		);
		assert.deepEqual(
			idsOf(filter("wee beastie")),
			["row-override"],
			"an override-set entry stays findable by its expression",
		);
		assert.deepEqual(
			idsOf(filter("Other")),
			["row-type-other"],
			"sanctioned other id matches as its display label",
		);
		assert.deepEqual(
			idsOf(filter("single malt")),
			["row-type-asm"],
			"the display-ready type label matches",
		);
		assert.deepEqual(idsOf(filter("single_malt")), [], "the raw type id is never a search key");
		assert.deepEqual(
			idsOf(filter("moonshine")),
			["row-type-retired"],
			"unknown/retired type values match verbatim",
		);
		assert.deepEqual(
			idsOf(filter("the highlands")),
			["row-origin"],
			"the display-ready Origin label matches",
		);
		assert.deepEqual(idsOf(filter("peat")), ["row-flavor"], "flavor-tag labels match");
		assert.deepEqual(idsOf(filter("f-peat")), [], "raw flavor tag ids are never search keys");
		assert.deepEqual(
			idsOf(filter("f-lost-tag")),
			[],
			"stored tag ids absent from the lexicon contribute nothing and never crash",
		);
		assert.deepEqual(idsOf(filter("birthday")), ["row-notes"], "notes match");
		assert.deepEqual(idsOf(filter("loved")), [], "the Verdict word is not a scoped fact");
		assert.deepEqual(
			idsOf(filter("2026-09-08")),
			[],
			"activity_at is never exposed as a search key even though row-notes carries the queried date",
		);
		assert.deepEqual(idsOf(filter("row-")), [], "entry ids are not search keys");
		// Wave 1/10 fixed the unsatisfiable "h" pin by pinning the verified letter "d"; wave 2/10 adds
		// row-dual, which matches "d" via two distinct facts (distillery + notes), so a per-fact
		// duplicate-emitting matcher fails the exactly-once pin.
		const multi = filter("d");
		assert.deepEqual(
			idsOf(multi),
			["row-override", "row-origin", "row-notes", "row-dual"],
			"a row matching via two facts appears exactly once and results keep the authoritative input order",
		);
		assert.deepEqual(
			idsOf(filter("h")),
			[
				"row-override",
				"row-type-other",
				"row-type-retired",
				"row-origin",
				"row-flavor",
				"row-notes",
				"row-plain",
				"row-dual",
			],
			"a broad single-letter query matches the full containment superset in authoritative order",
		);
		assert.deepEqual(
			filter(""),
			rows,
			"an empty query returns the full authoritative sequence unchanged",
		);
	});

	test("4.2-U02 [P1] both sides are NFD-normalized with marks stripped and case-folded, and wildcards are literal", async () => {
		const mod = await loadCatalogSearchModule();
		assert.notEqual(mod, null, "4.2-U02 RED: the normalized matcher is not implemented");
		const rows = [
			searchRow({ id: "row-precomposed", notes: "Château Branaire" }),
			searchRow({ id: "row-decomposed", notes: "Cha\u0302teau Branaire" }),
			searchRow({ id: "row-acute-precomposed", name_override: "Café Morjim" }),
			searchRow({ id: "row-acute-decomposed", name_override: "Cafe\u0301 Central" }),
			searchRow({ id: "row-case", distillery: "Skye" }),
			searchRow({ id: "row-percent", notes: "50% rye blend" }),
			searchRow({ id: "row-underscore", notes: "under_score dram" }),
			searchRow({ id: "row-no-wildcards", notes: "fifty percent dram" }),
		];
		const filter = (query: string) => mod!.filterCatalogRows(rows, query, searchOptions);
		assert.deepEqual(
			idsOf(filter("chateau")),
			["row-precomposed", "row-decomposed"],
			"a plain query matches precomposed and decomposed haystacks alike",
		);
		assert.deepEqual(
			idsOf(filter("ch\u00e2teau")),
			["row-precomposed", "row-decomposed"],
			"a precomposed query matches decomposed haystacks (marks stripped both sides)",
		);
		assert.deepEqual(
			idsOf(filter("cafe\u0301")),
			["row-acute-precomposed", "row-acute-decomposed"],
			"a decomposed query matches precomposed haystacks (both directions)",
		);
		assert.deepEqual(idsOf(filter("SKYE")), ["row-case"], "matching is case-folded on both sides");
		assert.deepEqual(idsOf(filter("%")), ["row-percent"], "a literal % matches only a literal %");
		assert.deepEqual(
			idsOf(filter("_")),
			["row-underscore"],
			"a literal _ matches only a literal _",
		);
		assert.deepEqual(
			idsOf(filter("%_%")),
			[],
			"no LIKE wildcard semantics exist: % and _ never act as wildcards",
		);
		assert.deepEqual(
			idsOf(filter("fifty percent")),
			["row-no-wildcards"],
			"ordinary text still contains-match",
		);
	});

	test("4.2-U02b [P1] degenerate queries (regex-significant, control, emoji, whitespace, quote, SQL-comment, oversized) never throw and match nothing calmly", async () => {
		const mod = await loadCatalogSearchModule();
		assert.notEqual(mod, null, "4.2-U02b RED: the normalized matcher is not implemented");
		const rows = [
			searchRow({ id: "row-precomposed", notes: "Château Branaire" }),
			searchRow({ id: "row-decomposed", notes: "Cha\u0302teau Branaire" }),
			searchRow({ id: "row-acute-precomposed", name_override: "Café Morjim" }),
			searchRow({ id: "row-acute-decomposed", name_override: "Cafe\u0301 Central" }),
			searchRow({ id: "row-case", distillery: "Skye" }),
			searchRow({ id: "row-percent", notes: "50% rye blend" }),
			searchRow({ id: "row-underscore", notes: "under_score dram" }),
			searchRow({ id: "row-no-wildcards", notes: "fifty percent dram" }),
		];
		const filter = (query: string) => mod!.filterCatalogRows(rows, query, searchOptions);
		const degenerate: ReadonlyArray<{ query: string; expected: readonly string[] }> = [
			{ query: "(", expected: [] },
			{ query: "[a-z]+", expected: [] },
			{ query: "\\", expected: [] },
			{ query: ".*", expected: [] },
			{ query: "\u0000\u0007", expected: [] },
			{ query: "🥃", expected: [] },
			{ query: "   ", expected: [] },
			{ query: "'\"", expected: [] },
			{ query: "--", expected: [] },
			{ query: "x".repeat(1000), expected: [] },
		];
		for (const { query, expected } of degenerate) {
			const result = filter(query);
			assert.ok(
				Array.isArray(result),
				`malformed input must resolve, never throw: ${JSON.stringify(query)}`,
			);
			assert.ok(
				result.every((row) => rows.includes(row)),
				"results are always a subset of the authoritative input",
			);
			assert.deepEqual(
				idsOf(result),
				expected,
				`AC-6 calm no-match: degenerate input resolves to its pinned outcome, never invented rows: ${JSON.stringify(query)}`,
			);
		}
	});

	test("4.2-U03 [P1] the 120-character cap truncates defensively at 119/120/121 boundaries without error or bypass", async () => {
		const mod = await loadCatalogSearchModule();
		assert.notEqual(mod, null, "4.2-U03 RED: the query cap is not implemented");
		assert.equal(
			mod!.CATALOG_QUERY_MAX_LENGTH,
			120,
			"4.2-U03 RED: the pinned cap constant must be 120",
		);
		assert.equal(
			typeof mod!.truncateCatalogQuery,
			"function",
			"4.2-U03 RED: truncateCatalogQuery is absent",
		);
		const truncate = (input: string) => mod!.truncateCatalogQuery(input);
		assert.equal(truncate("q".repeat(119)), "q".repeat(119), "119 chars pass through");
		assert.equal(truncate("q".repeat(120)), "q".repeat(120), "exactly 120 chars pass through");
		const capped = truncate("1q".repeat(80));
		assert.equal(capped.length, 120, "121+ chars are truncated at the cap, never an error");
		assert.equal(capped, "1q".repeat(60).slice(0, 120), "truncation keeps the leading prefix");
		assert.equal(truncate("").length, 0, "the empty query stays empty");
		const rows = [
			searchRow({ id: "row-long", notes: "x".repeat(130) }),
			searchRow({ id: "row-short", notes: "short dram" }),
		];
		const filter = (query: string) => mod!.filterCatalogRows(rows, query, searchOptions);
		assert.deepEqual(
			idsOf(filter("x".repeat(121))),
			["row-long"],
			"the 121st character is never observable through the matcher path",
		);
		assert.deepEqual(
			filter("x".repeat(1000)),
			filter("x".repeat(120)),
			"no code path can observe a longer query",
		);
		assert.deepEqual(
			idsOf(filter(`y${"x".repeat(999)}`)),
			[],
			"a query whose tail beyond the cap would uniquely match stays unmatched",
		);
	});

	test("4.2-G01 [P1] the matcher module stays pure, copy-free, and free of React Native/store/network boundaries", () => {
		let source: string;
		try {
			source = readFileSync(new URL("./catalog-search.ts", import.meta.url).pathname, "utf8");
		} catch {
			assert.fail("4.2-G01 RED: catalog-search.ts does not exist yet");
		}
		// Wave 1/10 remediation: module names are word-boundary qualified so the "export" keyword no longer trips the "expo" arm.
		assert.doesNotMatch(
			source,
			/\breact-native\b|\bexpo\b|runtime-access|store-runtime|@forgetfuldrinker\/validation|strings\/en|fetch\(|axios|telemetry|WebSocket|XMLHttpRequest/i,
			"the matcher imports no React Native, store, taxonomy-validation, or network boundary",
		);
		assert.doesNotMatch(
			source,
			/[\u2018\u2019\u201C\u201D]/,
			"the matcher owns no user-facing copy",
		);
	});
});
