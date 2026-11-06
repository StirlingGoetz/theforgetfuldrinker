import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { FlavorLexiconSchema } from "@forgetfuldrinker/validation";
import corpus from "../assets/data/flavor-lexicon.json" with { type: "json" };
import { CASK_LENS, validateCaskLens } from "./flavor-casks.ts";
import { flavorOptions } from "./flavor-options.ts";

// Cask-complete flavors + visual flavor finder (spec 2026-10-31; sixth lens per
// spec-exhaustive-flavor-coverage.md 2026-11-06) — the pure cask-lens data
// proofs. The SIX casks (Ex-Bourbon, Sherry, Cabernet Sauvignon, Madeira,
// Port, Rum — Sherry second per the founder-named Irish quick-access gap; no
// seventh cask may appear), the spec-pinned signatures (Rum = Dried Fruit ·
// Raisin · Molasses; Ex-Bourbon = Vanilla · Honey · Caramel; Sherry = Dried
// Fruit · Walnut · Raisin — the oloroso/PX trio), artifact-order preservation,
// and the fail-closed import validation over the bundled validated lexicon.

const OPTION_IDS = new Set(flavorOptions.options.map((option) => option.id));

describe("cask lens data (visual flavor finder)", () => {
	test("U01 the lens carries exactly the six casks in card order (Sherry second — 2026-11-06)", () => {
		assert.deepEqual(
			CASK_LENS.map((cask) => cask.id),
			["ex-bourbon", "sherry", "cab-sauvignon", "madeira", "port", "rum"],
		);
		let checked = 0;
		for (const cask of CASK_LENS) {
			assert.ok(cask.flavorIds.length > 0, `cask ${cask.id} must carry a signature`);
			checked += 1;
		}
		assert.equal(checked, 6, "counter: six casks validated (non-vacuous)");
		console.log(`[flavor-casks] casks = ${CASK_LENS.length}/6; every signature non-empty`);
	});

	test("U02 every cask flavor id resolves in the validated bundled projection (spec-pinned signatures byte-exact)", () => {
		const byId = new Map(CASK_LENS.map((cask) => [cask.id, cask]));
		// Every signature is byte-pinned — all six (the 2026-11-01 audit: only
		// two were pinned; the addition is byte-pinned in the SAME pass), with
		// the 2026-11-06 Sherry trio (the oloroso/PX signature) pinned with its
		// landing.
		assert.deepEqual(byId.get("ex-bourbon")?.flavorIds, [
			"flavor-vanilla",
			"flavor-honey",
			"flavor-caramel",
		]);
		assert.deepEqual(byId.get("sherry")?.flavorIds, [
			"flavor-dried-fruit",
			"flavor-walnut",
			"flavor-raisin",
		]);
		assert.deepEqual(byId.get("cab-sauvignon")?.flavorIds, [
			"flavor-red-berries",
			"flavor-grapes",
			"flavor-spice",
		]);
		assert.deepEqual(byId.get("madeira")?.flavorIds, [
			"flavor-dried-fruit",
			"flavor-ginger",
			"flavor-spice",
		]);
		assert.deepEqual(byId.get("port")?.flavorIds, [
			"flavor-chocolate",
			"flavor-berries",
			"flavor-plums",
		]);
		assert.deepEqual(byId.get("rum")?.flavorIds, [
			"flavor-dried-fruit",
			"flavor-raisin",
			"flavor-molasses",
		]);
		let resolved = 0;
		for (const cask of CASK_LENS) {
			for (const id of cask.flavorIds) {
				assert.ok(OPTION_IDS.has(id), `cask ${cask.id} flavor '${id}' must be an active tag`);
				resolved += 1;
			}
		}
		assert.equal(
			resolved,
			CASK_LENS.reduce((sum, cask) => sum + cask.flavorIds.length, 0),
		);
		console.log(`[flavor-casks] flavor ids resolved = ${resolved} (all active bundled tags)`);
	});

	test("U03 validateCaskLens is fail-closed on unknown ids, duplicates, empties and malformed shapes", () => {
		const corpus = [{ id: "flavor-smoke", label: "Smoke" }];
		assert.throws(
			() => validateCaskLens([{ id: "c", flavorIds: ["flavor-ghost"] }], corpus),
			TypeError,
		);
		assert.throws(
			() =>
				validateCaskLens(
					[
						{ id: "c", flavorIds: ["flavor-smoke"] },
						{ id: "c", flavorIds: ["flavor-smoke"] },
					],
					corpus,
				),
			TypeError,
		);
		assert.throws(() => validateCaskLens([{ id: "c", flavorIds: [] }], corpus), TypeError);
		assert.throws(
			() => validateCaskLens([{ id: "c", flavorIds: ["flavor-smoke", ""] }], corpus),
			TypeError,
		);
		assert.throws(
			() => validateCaskLens([{ id: "", flavorIds: ["flavor-smoke"] }], corpus),
			TypeError,
		);
		assert.throws(() => validateCaskLens([{ id: "c", flavorIds: "nope" }], corpus), TypeError);
		assert.throws(() => validateCaskLens([null], corpus), TypeError);
		assert.throws(() => validateCaskLens("nope" as never, corpus), TypeError);
		assert.throws(() => validateCaskLens([], corpus), TypeError);
		// The happy path returns a frozen copy equal to the input.
		const ok = validateCaskLens([{ id: "c", flavorIds: ["flavor-smoke"] }], corpus);
		assert.deepEqual(ok, [{ id: "c", flavorIds: ["flavor-smoke"] }]);
		assert.equal(Object.isFrozen(ok), true);
	});

	test("U04 the bundled lens validates through the same pure gate that the tests plant against", () => {
		const roundTrip = validateCaskLens(
			CASK_LENS.map((cask) => ({ id: cask.id, flavorIds: [...cask.flavorIds] })),
			flavorOptions.options,
		);
		assert.deepEqual(roundTrip, CASK_LENS);
	});

	test("U05 the eight cask-complete tags land in their owner-specified families (independent schema parse, not the projection)", () => {
		// The 2026-11-01 audit: the eight v2 tags' family assignments were
		// pinned nowhere, so a family drift shipped green. This pin parses the
		// bundled corpus through `FlavorLexiconSchema` directly — independent of
		// the `flavorOptions` projection — and byte-pins the owner-specified
		// split for ALL EIGHT new ids.
		const parsed = FlavorLexiconSchema.parse(corpus);
		const familyById = new Map(parsed.tags.map((tag) => [tag.id, tag.family]));
		const expected = [
			["flavor-red-berries", "Fruit"],
			["flavor-grapes", "Fruit"],
			["flavor-berries", "Fruit"],
			["flavor-plums", "Fruit"],
			["flavor-raisin", "Fruit"],
			["flavor-ginger", "Spice & Herbal"],
			["flavor-chocolate", "Sweet"],
			["flavor-molasses", "Sweet"],
		] as const;
		let checked = 0;
		for (const [id, family] of expected) {
			assert.equal(familyById.get(id), family, `${id} must stay in the ${family} family`);
			checked += 1;
		}
		assert.equal(checked, 8, "counter: eight family pins validated (non-vacuous)");
		console.log(`[flavor-casks] family pins = ${checked}/8 for the cask-complete tag set`);
	});

	test("U06 the forty-six exhaustive-coverage tags land in their researched families (independent parse — same anti-drift discipline as U05)", () => {
		// 2026-11-06 (spec-exhaustive-flavor-coverage.md): the v3 expansion's
		// family split is byte-pinned for ALL 46 new ids — the same audit
		// class as U05 (a family drift must never ship green).
		const parsed = FlavorLexiconSchema.parse(corpus);
		const familyById = new Map(parsed.tags.map((tag) => [tag.id, tag.family]));
		const expected = [
			["flavor-butterscotch", "Sweet"],
			["flavor-toffee", "Sweet"],
			["flavor-brown-sugar", "Sweet"],
			["flavor-maple-syrup", "Sweet"],
			["flavor-treacle", "Sweet"],
			["flavor-licorice", "Sweet"],
			["flavor-creamy", "Sweet"],
			["flavor-coffee", "Sweet"],
			["flavor-marzipan", "Sweet"],
			["flavor-peach-apricot", "Fruit"],
			["flavor-banana", "Fruit"],
			["flavor-cherry", "Fruit"],
			["flavor-fig-date", "Fruit"],
			["flavor-prune", "Fruit"],
			["flavor-marmalade", "Fruit"],
			["flavor-fruit-cake", "Fruit"],
			["flavor-cinnamon", "Spice & Herbal"],
			["flavor-clove", "Spice & Herbal"],
			["flavor-nutmeg", "Spice & Herbal"],
			["flavor-black-pepper", "Spice & Herbal"],
			["flavor-mint", "Spice & Herbal"],
			["flavor-fresh-herbs", "Spice & Herbal"],
			["flavor-rose", "Floral & Green"],
			["flavor-violet", "Floral & Green"],
			["flavor-honeysuckle", "Floral & Green"],
			["flavor-heather", "Floral & Green"],
			["flavor-grass-hay", "Floral & Green"],
			["flavor-tea", "Floral & Green"],
			["flavor-green-pepper", "Floral & Green"],
			["flavor-medicinal", "Smoke & Earth"],
			["flavor-charcoal", "Smoke & Earth"],
			["flavor-brine", "Smoke & Earth"],
			["flavor-earth", "Smoke & Earth"],
			["flavor-tar", "Smoke & Earth"],
			["flavor-almond", "Aged & Woody"],
			["flavor-hazelnut", "Aged & Woody"],
			["flavor-walnut", "Aged & Woody"],
			["flavor-pecan", "Aged & Woody"],
			["flavor-coconut", "Aged & Woody"],
			["flavor-cedar", "Aged & Woody"],
			["flavor-tobacco", "Aged & Woody"],
			["flavor-leather", "Aged & Woody"],
			["flavor-corn", "Grain"],
			["flavor-wheat", "Grain"],
			["flavor-malt", "Grain"],
			["flavor-bread-biscuit", "Grain"],
		] as const;
		let checked = 0;
		for (const [id, family] of expected) {
			assert.equal(familyById.get(id), family, `${id} must stay in the ${family} family`);
			checked += 1;
		}
		assert.equal(checked, 46, "counter: forty-six family pins validated (non-vacuous)");
		assert.equal(parsed.tags.length, 70, "the v3 corpus carries exactly the 70 active tags");
		console.log(`[flavor-casks] family pins = ${checked}/46 for the exhaustive-coverage tag set`);
	});
});
