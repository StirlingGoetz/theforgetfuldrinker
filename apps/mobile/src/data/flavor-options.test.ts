import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	FLAVOR_FAMILIES,
	FLAVOR_STARTER_10,
	FlavorLexiconSchema,
} from "@forgetfuldrinker/validation";
import corpus from "../assets/data/flavor-lexicon.json" with { type: "json" };
import { flavorOptions, parseFlavorOptions } from "./flavor-options.ts";

const active = FlavorLexiconSchema.parse(corpus).tags.filter((tag) => !tag.retired);

describe("Story 3.5 flavor adapter", () => {
	test("3.5-U01 canonical starter IDs and complete family union retain artifact order", () => {
		assert.deepEqual(
			flavorOptions.starters.map((tag) => tag.label),
			[...FLAVOR_STARTER_10],
		);
		assert.deepEqual(
			flavorOptions.starters.map((tag) => tag.id),
			FLAVOR_STARTER_10.map((label) => active.find((tag) => tag.label === label)?.id),
		);
		assert.deepEqual(
			flavorOptions.families.map((group) => group.family),
			[...FLAVOR_FAMILIES],
		);
		for (const group of flavorOptions.families) {
			assert.deepEqual(
				group.options,
				active
					.filter((tag) => tag.family === group.family)
					.map(({ id, label, family }) => ({ id, label, family })),
			);
		}
		const ids = flavorOptions.families.flatMap((group) => group.options.map((tag) => tag.id));
		assert.equal(new Set(ids).size, ids.length);
		assert.deepEqual(ids.sort(), active.map((tag) => tag.id).sort());
	});

	test("3.5-U01 shuffled artifact cannot redefine starter membership/order", () => {
		const shuffled = parseFlavorOptions({ ...corpus, tags: [...corpus.tags].reverse() });
		assert.deepEqual(shuffled.starters, flavorOptions.starters);
		assert.deepEqual(
			shuffled.families.map((group) => group.family),
			[...FLAVOR_FAMILIES],
		);
		for (const group of shuffled.families) {
			assert.deepEqual(
				group.options,
				[
					...(flavorOptions.families.find((original) => original.family === group.family)
						?.options ?? []),
				].reverse(),
			);
		}
	});

	test("3.5-U02 retired non-starter and starter are excluded from every selectable projection", () => {
		for (const label of ["Peat", "Smoke"]) {
			const fixture = structuredClone(corpus);
			const retired = fixture.tags.find((tag) => tag.label === label);
			assert.ok(retired);
			Object.assign(retired, { retired: true });
			const parsed = parseFlavorOptions(fixture);
			for (const options of [
				parsed.options,
				parsed.starters,
				...parsed.families.map((group) => group.options),
			]) {
				assert.ok(options.every((tag) => tag.id !== retired.id));
			}
			assert.equal(parsed.options.length, active.length - 1);
		}
		assert.equal(flavorOptions.options.length, active.length);
	});

	test("3.5-U02 malformed input, unknown family and duplicated identities fail before selection", () => {
		for (const value of [
			null,
			"invented-id",
			{ ...corpus, tags: [{ id: "invented", label: "Custom", family: "Unknown" }] },
			{ ...corpus, tags: [corpus.tags[0], corpus.tags[0]] },
			{ ...corpus, tags: [{ ...corpus.tags[0], id: 42 }] },
		]) {
			assert.throws(() => parseFlavorOptions(value));
		}
	});
});
