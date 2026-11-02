import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { FlavorLexiconSchema } from "@forgetfuldrinker/validation";
import corpus from "../assets/data/flavor-lexicon.json" with { type: "json" };
import { CASK_LENS, validateCaskLens } from "./flavor-casks.ts";
import { flavorOptions } from "./flavor-options.ts";

// Cask-complete flavors + visual flavor finder (spec 2026-10-31) — the pure
// cask-lens data proofs. The five owner-specified casks (Ex-Bourbon, Cabernet
// Sauvignon, Madeira, Port, Rum — no sixth cask may appear), the spec-pinned
// signatures (Rum = Dried Fruit · Raisin · Molasses; Ex-Bourbon = Vanilla ·
// Honey · Caramel), artifact-order preservation, and the fail-closed import
// validation over the bundled validated lexicon.

const OPTION_IDS = new Set(flavorOptions.options.map((option) => option.id));

describe("cask lens data (visual flavor finder)", () => {
	test("U01 the lens carries exactly the five owner-specified casks in card order", () => {
		assert.deepEqual(
			CASK_LENS.map((cask) => cask.id),
			["ex-bourbon", "cab-sauvignon", "madeira", "port", "rum"],
		);
		let checked = 0;
		for (const cask of CASK_LENS) {
			assert.ok(cask.flavorIds.length > 0, `cask ${cask.id} must carry a signature`);
			checked += 1;
		}
		assert.equal(checked, 5, "counter: five casks validated (non-vacuous)");
		console.log(`[flavor-casks] casks = ${CASK_LENS.length}/5; every signature non-empty`);
	});

	test("U02 every cask flavor id resolves in the validated bundled projection (spec-pinned signatures byte-exact)", () => {
		const byId = new Map(CASK_LENS.map((cask) => [cask.id, cask]));
		// Every signature is byte-pinned to the owner-specified 2026-10 lists —
		// all five, not a sample (the 2026-11-01 audit: only two were pinned and
		// the cab-sauvignon/madeira signatures had drifted from the owner's
		// explicit flavor sets).
		assert.deepEqual(byId.get("ex-bourbon")?.flavorIds, [
			"flavor-vanilla",
			"flavor-honey",
			"flavor-caramel",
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
});
