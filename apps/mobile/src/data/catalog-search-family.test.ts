// Story 5.4 defect-fix DEV suite (MEDIUM, user-visible): tapping a Palate family
// claim lands the Catalog with the family LABEL as its query. Before this fix the
// matcher only searched tag labels, so 6 of the 7 family labels matched nothing and
// the user hit the frozen no-results state instead of the claim's supporting set.
// The oracle is the REAL bundled flavor lexicon (`../assets/data/flavor-lexicon.json`)
// — family labels and membership come from the artifact, never from the module under
// test — plus the page's own wiring, pinned by source census (the repo's house
// pattern for route-level assertions that cannot load RN in the plain-Node lane).

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import { filterCatalogRows } from "./catalog-search.ts";

type LexiconTag = { id: string; label: string; family: string };

const lexicon = JSON.parse(
	readFileSync(new URL("../assets/data/flavor-lexicon.json", import.meta.url).pathname, "utf8"),
) as { tags: LexiconTag[] };

const LABEL_BY_ID = new Map(lexicon.tags.map((tag) => [tag.id, tag.label]));
const FAMILY_BY_ID = new Map(lexicon.tags.map((tag) => [tag.id, tag.family]));
const FAMILY_LABELS = [...new Set(lexicon.tags.map((tag) => tag.family))];
const TAGS_BY_FAMILY = new Map(
	FAMILY_LABELS.map((family) => [family, lexicon.tags.filter((tag) => tag.family === family)]),
);

type SearchRow = {
	id: string;
	type: string;
	distillery: string | null;
	expression: string | null;
	name_override: string | null;
	origin: string | null;
	verdict: string;
	notes: string | null;
	flavor_tags: readonly string[];
};

function rowForTag(tag: LexiconTag, prefix = "row"): SearchRow {
	return {
		id: `${prefix}-${tag.id}`,
		type: "scotch",
		distillery: null,
		expression: null,
		name_override: null,
		origin: null,
		verdict: "Fine",
		notes: null,
		flavor_tags: [tag.id],
	};
}

/** Legacy matcher options: no `flavorFamilyLabelFor` — behavior must stay byte-identical. */
const LEGACY_OPTIONS = {
	typeLabels: { scotch: "Scotch" },
	originLabelFor: (_type: string, origin: string | null) => origin,
	flavorLabelFor: (tagId: string) => LABEL_BY_ID.get(tagId) ?? null,
};

/** Production-shaped options carrying the additive family resolver. */
const FAMILY_OPTIONS = {
	...LEGACY_OPTIONS,
	flavorFamilyLabelFor: (tagId: string) => FAMILY_BY_ID.get(tagId) ?? null,
};

function idsOf(rows: readonly SearchRow[]): string[] {
	return rows.map((row) => row.id);
}

describe("Story 5.4 defect fix — family-label Catalog search", () => {
	test("5.4-FAM-01 [P0] each of the seven family labels finds every row whose tag belongs to that family", () => {
		// Non-vacuity: the real lexicon exposes exactly the seven closed families,
		// none empty, so a family query has real membership to match.
		assert.equal(FAMILY_LABELS.length, 7, "the real lexicon carries all seven families");
		let totalTags = 0;
		for (const family of FAMILY_LABELS) {
			const familyTags = TAGS_BY_FAMILY.get(family) ?? [];
			totalTags += familyTags.length;
			assert.ok(familyTags.length > 0, `${family} has membership rows`);

			const rows = familyTags.map((tag) => rowForTag(tag, "fam"));
			const matched = filterCatalogRows(rows, family, FAMILY_OPTIONS);
			assert.deepEqual(
				idsOf(matched),
				idsOf(rows),
				`"${family}" returns the full family membership set in authoritative order`,
			);
		}
		assert.equal(totalTags, lexicon.tags.length, "every lexicon tag is represented once");
	});

	test("5.4-FAM-02 [P0] a family query never matches a pour whose tags are all in other families", () => {
		// One row per tag across the WHOLE corpus: each family query must return
		// exactly its own rows — an other-family pour appearing here is the defect.
		const rows = lexicon.tags.map((tag) => rowForTag(tag, "all"));
		for (const family of FAMILY_LABELS) {
			const expected = (TAGS_BY_FAMILY.get(family) ?? []).map((tag) => `all-${tag.id}`);
			assert.deepEqual(
				idsOf(filterCatalogRows(rows, family, FAMILY_OPTIONS)),
				expected,
				`"${family}" matches only its own supporting set`,
			);
		}
	});

	test("5.4-FAM-03 [P1] omitting the option preserves today's results exactly; the option is purely additive", () => {
		const rows: SearchRow[] = [
			{
				...rowForTag({ id: "flavor-smoke", label: "Smoke", family: "Smoke & Earth" }),
				id: "r-smoke",
			},
			{ ...rowForTag({ id: "flavor-caramel", label: "Caramel", family: "Sweet" }), id: "r-sweet" },
			{ ...rowForTag({ id: "flavor-citrus", label: "Citrus", family: "Fruit" }), id: "r-citrus" },
			{
				id: "r-ardbeg",
				type: "scotch",
				distillery: "Ardbeg",
				expression: null,
				name_override: null,
				origin: null,
				verdict: "Fine",
				notes: null,
				flavor_tags: [],
			},
		];
		// Today's pinned behavior (pre-fix): tag-label and identity facts only.
		assert.deepEqual(idsOf(filterCatalogRows(rows, "smoke", LEGACY_OPTIONS)), ["r-smoke"]);
		assert.deepEqual(idsOf(filterCatalogRows(rows, "ardbeg", LEGACY_OPTIONS)), ["r-ardbeg"]);
		assert.deepEqual(
			idsOf(filterCatalogRows(rows, "sweet", LEGACY_OPTIONS)),
			[],
			"an omitted family option keeps the historical no-match for a bare family word",
		);
		// Omitting the option is the backward-compatibility contract: there is no
		// legacy call site that passes it, so the interface keeps it optional.
		assert.deepEqual(idsOf(filterCatalogRows(rows, "fruit", LEGACY_OPTIONS)), []);

		// The additive fact is what fixes the landing: the same query now finds the family set.
		assert.deepEqual(idsOf(filterCatalogRows(rows, "sweet", FAMILY_OPTIONS)), ["r-sweet"]);
		assert.deepEqual(idsOf(filterCatalogRows(rows, "fruit", FAMILY_OPTIONS)), ["r-citrus"]);
		assert.deepEqual(
			idsOf(filterCatalogRows(rows, "smoke & earth", FAMILY_OPTIONS)),
			["r-smoke"],
			"the multi-word family label finds its tag even when the tag label is just 'Smoke'",
		);
	});

	test("5.4-FAM-04 [P0] the Catalog page wires the family resolver into SEARCH_OPTIONS from the real lexicon projection", () => {
		const page = readFileSync(
			new URL("../../app/(tabs)/catalog.tsx", import.meta.url).pathname,
			"utf8",
		);
		assert.match(
			page,
			/FLAVOR_FAMILY_BY_ID\s*=\s*new Map\(\s*flavorOptions\.options\.map\(\(tag\) => \[tag\.id, tag\.family\]\)\s*\)/,
			"the page builds an id → family map from flavorOptions.options",
		);
		const optionsStart = page.indexOf("const SEARCH_OPTIONS");
		assert.notEqual(optionsStart, -1, "the page exposes its search options object");
		const optionsBlock = page.slice(optionsStart, page.indexOf("};", optionsStart));
		assert.match(
			optionsBlock,
			/flavorFamilyLabelFor:\s*\(tagId: string\) => FLAVOR_FAMILY_BY_ID\.get\(tagId\) \?\? null/,
			"SEARCH_OPTIONS resolves each tag id to its family label",
		);
		// The wiring resolves families, never labels: a label fallback would silently
		// reintroduce the defect for every tag whose label differs from its family.
		assert.doesNotMatch(
			optionsBlock,
			/FLAVOR_FAMILY_BY_ID\.get\(tagId\)\s*\?\?\s*FLAVOR_LABEL_BY_ID/,
		);
	});
});
