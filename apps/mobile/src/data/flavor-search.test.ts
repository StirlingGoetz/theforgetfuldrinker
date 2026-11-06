import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { flavorOptions } from "./flavor-options.ts";
import {
	FLAVOR_QUERY_MAX_LENGTH,
	filterFlavorOptions,
	truncateFlavorQuery,
} from "./flavor-search.ts";

// Cask-complete flavors + visual flavor finder (spec 2026-10-31) — the pure
// flavor matcher proofs: NFD + mark-strip + case-fold substring over labels,
// the 120-char cap, degenerate/malformed queries never throw, and the result
// is always an order-preserving prefix of the injected sequence (the
// catalog-search semantics on the matcher's OWN seam).

const OPTIONS = flavorOptions.options;

describe("flavor search matcher", () => {
	test("U01 case-fold substring matches; order-preserving prefix over the artifact sequence", () => {
		assert.deepEqual(
			filterFlavorOptions(OPTIONS, "grape").map((option) => option.label),
			["Grapes"],
		);
		assert.deepEqual(
			filterFlavorOptions(OPTIONS, "GRAPES").map((option) => option.label),
			["Grapes"],
		);
		const fruit = filterFlavorOptions(OPTIONS, "fruit").map((option) => option.label);
		// Re-pinned 2026-11-06 (spec-exhaustive-flavor-coverage): the v3 corpus
		// adds Fruit Cake — the artifact-order prefix now carries three hits.
		assert.deepEqual(fruit, ["Tropical Fruit", "Dried Fruit", "Fruit Cake"]);
		// Empty/whitespace queries return the input identity (no filtering).
		assert.equal(filterFlavorOptions(OPTIONS, ""), OPTIONS);
		assert.equal(filterFlavorOptions(OPTIONS, "   "), OPTIONS);
	});

	test("U02 NFD + mark-strip: diacritic-insensitive matching on both sides", () => {
		const corpus = [
			{ id: "a", label: "Café" },
			{ id: "b", label: "Creme" },
		];
		assert.deepEqual(
			filterFlavorOptions(corpus, "cafe").map((option) => option.id),
			["a"],
		);
		assert.deepEqual(
			filterFlavorOptions(corpus, "CAFÉ").map((option) => option.id),
			["a"],
		);
	});

	test("U03 the 120 cap truncates; degenerate and malformed inputs never throw", () => {
		assert.equal(truncateFlavorQuery("x".repeat(200)).length, FLAVOR_QUERY_MAX_LENGTH);
		assert.equal(truncateFlavorQuery("abc"), "abc");
		// Malformed query shapes degrade to the empty query (never a throw).
		assert.equal(truncateFlavorQuery(undefined as unknown as string), "");
		assert.equal(truncateFlavorQuery(null as unknown as string), "");
		assert.equal(truncateFlavorQuery(123 as unknown as string), "");
		// A 200-char repeated letter matches nothing without throwing.
		assert.deepEqual([...filterFlavorOptions(OPTIONS, "z".repeat(200))], []);
		// Malformed option rows contribute nothing and never throw.
		assert.deepEqual(
			(
				filterFlavorOptions(
					[null, undefined, {}, { id: "a" }, { id: "b", label: "Grapes" }] as never,
					"grape",
				) as unknown as ReadonlyArray<{ id: string }>
			).map((option) => option.id),
			["b"],
		);
		assert.deepEqual(filterFlavorOptions("nope" as never, "grape"), []);
	});
});
