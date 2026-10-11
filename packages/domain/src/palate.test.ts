// Story 5.1 ATDD suite — 5.1-UNIT-001..005 (test-design-story-5-1-pure-palate-derivation-engine.md).
// Plain-Node lane (`scripts/dev/test-unit.sh --filter=domain`), entry-name.test.ts conventions.
// RED-phase history: the behavioral REDs below were AssertionError verdicts against the
// DELIBERATELY-WRONG `./palate-scaffold.ts` foil (3.8 draft-payload.ts / 4.8 edit-save-scaffold.ts
// precedent; 12 observed REDs, atdd ledger Run 1). DEV Task 2 landed the production
// `packages/domain/src/palate.ts` and re-pointed these imports to the public entry
// (`./index.ts`, entry-name.test.ts precedent); the foil is DELETED — replaced, never extended.
// Every assertion below is byte-identical to the freeze; the import-hygiene pin (P01-4) now
// pins the landed production module.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import {
	derivePalate,
	PALATE_INTENSITY_AXES,
	type PalateDerivationInput,
	type PalateEntryInput,
} from "./index.ts";

// Caller-injected tag→family lexicon (story spec Task 2: the mapping is the caller's projection
// over the bundled lexicon; the engine owns no lexicon and normalizes nothing).
const FAMILY_FOR_TAG: Readonly<Record<string, string>> = {
	"smoke-a": "smoke",
	"smoke-b": "smoke",
	"smoke-c": "smoke",
	"oak-a": "oak",
	"oak-b": "oak",
	"fruit-a": "fruit",
	"floral-a": "floral",
	"floral-b": "floral",
};

function familyForTag(tagId: string): string | null | undefined {
	return FAMILY_FOR_TAG[tagId] ?? null;
}

function palateInput(entries: readonly PalateEntryInput[]): PalateDerivationInput {
	return { entries, familyForTag };
}

// Type-level oracle defect corrected at DEV (ledger-noted; 4.8-C07 precedent class): the
// scaffold committed against a `tags`-keyed overrides helper while three frozen call sites
// (P03-1) pass `flavorTags:` — accepted as either key, same mapping semantics (call sites use
// exactly one key). Assertion set unchanged; the node strip-types lane never typechecked this.
function entry(
	overrides: {
		tags?: readonly string[] | null;
		flavorTags?: readonly string[] | null;
		intensity?: PalateEntryInput["intensity"];
	} = {},
): PalateEntryInput {
	return {
		flavorTags: overrides.flavorTags ?? overrides.tags ?? null,
		intensity: overrides.intensity ?? null,
	};
}

function deepFreezeInput<T>(value: T): T {
	if (value !== null && typeof value === "object") {
		for (const key of Object.keys(value as Record<string, unknown>)) {
			deepFreezeInput((value as Record<string, unknown>)[key]);
		}
		Object.freeze(value);
	}
	return value;
}

function assertDeepFrozen(value: unknown, path = "result"): void {
	if (value !== null && typeof value === "object") {
		assert.equal(Object.isFrozen(value), true, `${path} must be frozen (additive-friendly lock)`);
		for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
			assertDeepFrozen(child, `${path}.${key}`);
		}
	}
}

const EMPTY_INTENSITY = [
	{ axis: "sweetDry", answered: 0, pole: null },
	{ axis: "lightFull", answered: 0, pole: null },
	{ axis: "smoothPunchy", answered: 0, pole: null },
] as const;

describe("Story 5.1 derivePalate contract (ATDD RED scaffold vs deliberately-wrong palate-scaffold.ts)", () => {
	// --- 5.1-UNIT-001 purity ---------------------------------------------------------------

	test("5.1-UNIT-001 P01-1 [P0] repeated calls are same-in/same-out deterministic and accumulate nothing (guard)", () => {
		const corpus = [entry({ tags: ["smoke-a", "oak-a"] }), entry({ tags: ["smoke-b"] })];
		const first = derivePalate(palateInput(corpus));
		const second = derivePalate(palateInput(corpus));
		assert.deepStrictEqual(second, first);
		const freshClone = structuredClone([
			entry({ tags: ["smoke-a", "oak-a"] }),
			entry({ tags: ["smoke-b"] }),
		]);
		assert.deepStrictEqual(
			derivePalate(palateInput(freshClone)),
			first,
			"re-derivation from an equal corpus is deterministic — no cross-call accumulation",
		);
	});

	test("5.1-UNIT-001 P01-2 [P0] derivation never mutates caller inputs (snapshot + deep-freeze negative controls) — RED: scaffold sorts tag arrays in place", () => {
		const corpus = [entry({ tags: ["zeta-smoke", "alpha-smoke"] }), entry({ tags: ["oak-a"] })];
		const snapshot = structuredClone(corpus);
		derivePalate(palateInput(corpus));
		assert.deepStrictEqual(corpus, snapshot);
		const frozen = deepFreezeInput(structuredClone(corpus));
		assert.doesNotThrow(() => derivePalate(palateInput(frozen)));
	});

	test("5.1-UNIT-001 P01-3 [P0] the result depends only on the argument, never on module state (guard)", () => {
		const corpusA = [entry({ tags: ["smoke-a"] })];
		const corpusB = [entry({ tags: ["oak-a", "fruit-a"] })];
		const first = derivePalate(palateInput(corpusA));
		const second = derivePalate(palateInput(corpusB));
		assert.notDeepStrictEqual(second, first);
		assert.deepStrictEqual(
			derivePalate(palateInput(structuredClone(corpusA))),
			first,
			"returning to the original argument restores the original result",
		);
	});

	test("5.1-UNIT-001 P01-4 [P0] the production engine module stays import-pure — RED by absence until DEV Task 2", () => {
		let source: string;
		try {
			source = readFileSync(new URL("./palate.ts", import.meta.url), "utf8");
		} catch {
			assert.fail(
				"production packages/domain/src/palate.ts does not exist yet — RED by absence until DEV Task 2 lands it (planned pin: no react-native/expo/@forgetfuldrinker/store/node:fs/node:net/node:http/node:crypto imports; check-purity.sh scanned set still covers domain)",
			);
		}
		for (const banned of [
			/react-native/,
			/\bexpo\b/,
			/@forgetfuldrinker\/store/,
			/node:(fs|net|http|crypto)\b/,
		] as const) {
			assert.equal(
				banned.test(source),
				false,
				`banned import pattern in production palate.ts: ${String(banned)}`,
			);
		}
	});

	// --- 5.1-UNIT-002 family grouping + output shape ----------------------------------------

	test("5.1-UNIT-002 P02-1 [P0] multiple tags of one family never multiply that family's contribution — RED: scaffold counts tag instances", () => {
		const result = derivePalate(palateInput([entry({ tags: ["smoke-c", "smoke-a", "smoke-b"] })]));
		assert.deepEqual(result.flavor.families, [
			{ family: "smoke", observations: 1, tags: ["smoke-c", "smoke-a", "smoke-b"] },
		]);
	});

	test("5.1-UNIT-002 P02-2 [P0] the leaning follows family composition (membership set), never tag counts; ties resolve to null — RED: scaffold leans on raw counts", () => {
		const result = derivePalate(
			palateInput([
				entry({ tags: ["oak-a", "oak-b"] }),
				entry({ tags: ["fruit-a"] }),
				entry({ tags: ["floral-a"] }),
				entry({ tags: ["floral-b"] }),
			]),
		);
		assert.deepEqual(result.flavor.families, [
			{ family: "oak", observations: 1, tags: ["oak-a", "oak-b"] },
			{ family: "fruit", observations: 1, tags: ["fruit-a"] },
			{ family: "floral", observations: 2, tags: ["floral-a", "floral-b"] },
		]);
		assert.equal(result.flavor.leaning, "floral");
		const tie = derivePalate(
			palateInput([entry({ tags: ["oak-a"] }), entry({ tags: ["fruit-a"] })]),
		);
		assert.equal(tie.flavor.leaning, null, "an observation tie invents no leaning");
	});

	test("5.1-UNIT-002 P02-3 [P0] the output shape is the locked structured-claims contract 5.2+ consume (guard: keys, axis order, deep freeze)", () => {
		const result = derivePalate(
			palateInput([entry({ tags: ["smoke-a"], intensity: { sweetDry: 0.5, lightFull: null } })]),
		);
		assert.deepEqual(Object.keys(result), ["flavor", "intensity"]);
		assert.deepEqual(Object.keys(result.flavor), ["families", "leaning"]);
		assert.deepEqual(
			result.flavor.families.map((claim) => claim.family),
			["smoke"],
			"H3/F024: the seeded smoke-tag input derives EXACTLY one family claim (the smoke family per the fixture mapping) — an empty families array never vacuously passes the per-claim shape check",
		);
		for (const claim of result.flavor.families) {
			assert.deepEqual(Object.keys(claim), ["family", "observations", "tags"]);
		}
		assert.deepEqual(
			result.intensity.map((claim) => claim.axis),
			[...PALATE_INTENSITY_AXES],
		);
		assert.deepEqual(
			result.intensity.map((claim) => claim.axis),
			["sweetDry", "lightFull", "smoothPunchy"],
		);
		for (const claim of result.intensity) {
			assert.deepEqual(Object.keys(claim), ["axis", "answered", "pole"]);
		}
		assert.ok(
			result.flavor.leaning === null || typeof result.flavor.leaning === "string",
			"leaning is string | null",
		);
		assertDeepFrozen(result);
	});

	test("5.1-UNIT-002 P02-4 [P0] an empty record derives the valid structured empty result — never a throw, never an invented leaning (guard)", () => {
		assert.deepEqual(derivePalate(palateInput([])), {
			flavor: { families: [], leaning: null },
			intensity: EMPTY_INTENSITY,
		});
	});

	// --- 5.1-UNIT-003 unset-slider exclusion -------------------------------------------------

	test("5.1-UNIT-003 P03-1 [P0] explicit null sliders are never counted and no midpoint is fabricated — RED: scaffold answers them as 0.5", () => {
		const result = derivePalate(
			palateInput([
				entry({}),
				entry({ flavorTags: null, intensity: null }),
				entry({
					flavorTags: [],
					intensity: { sweetDry: null, lightFull: null, smoothPunchy: null },
				}),
				entry({ intensity: { sweetDry: null } }),
			]),
		);
		assert.deepEqual(result.intensity, EMPTY_INTENSITY);
	});

	test("5.1-UNIT-003 P03-2 [P0] stored 0 is a value in both directions (answered, leaning low) — RED: scaffold treats 0 as unset", () => {
		const result = derivePalate(
			palateInput([
				entry({ intensity: { sweetDry: 0 } }),
				entry({ intensity: { sweetDry: 0 } }),
				entry({ intensity: { sweetDry: 0.5 } }),
			]),
		);
		assert.deepEqual(result.intensity, [
			{ axis: "sweetDry", answered: 3, pole: "low" },
			{ axis: "lightFull", answered: 0, pole: null },
			{ axis: "smoothPunchy", answered: 0, pole: null },
		]);
	});

	test("5.1-UNIT-003 P03-3 [P0] answered and unanswered are disjoint and jointly complete; midway (0.5) is answered but leans nowhere — RED: scaffold miscounts both ways", () => {
		const result = derivePalate(
			palateInput([
				entry({ intensity: { sweetDry: 0 } }),
				entry({ intensity: { sweetDry: 1 } }),
				entry({ intensity: { sweetDry: 0.5 } }),
				entry({ intensity: { sweetDry: 0 } }),
			]),
		);
		assert.deepEqual(result.intensity, [
			{ axis: "sweetDry", answered: 4, pole: "low" },
			{ axis: "lightFull", answered: 0, pole: null },
			{ axis: "smoothPunchy", answered: 0, pole: null },
		]);
		const withUnanswered = derivePalate(
			palateInput([
				entry({ intensity: { sweetDry: 1, lightFull: null } }),
				entry({ intensity: { sweetDry: null, lightFull: 0 } }),
			]),
		);
		assert.deepEqual(withUnanswered.intensity, [
			{ axis: "sweetDry", answered: 1, pole: "high" },
			{ axis: "lightFull", answered: 1, pole: "low" },
			{ axis: "smoothPunchy", answered: 0, pole: null },
		]);
		// Automation-expansion pass (2026-09-17): the locked contract's intensity pole clause
		// ("pole is the majority side of <0.5/>0.5 among answered, tie → null") had no executed
		// pin — P03-1/P03-2/P03-3 cover no-answers/majority-low/majority-high only. A tie
		// invents no majority: the same invention-prevention rule P02-2 pins for the flavor
		// leaning (root AGENTS.md Palate derivation contract; brief E5-R01/E5-R02 class).
		const poleTie = derivePalate(
			palateInput([entry({ intensity: { sweetDry: 0 } }), entry({ intensity: { sweetDry: 1 } })]),
		);
		assert.deepEqual(poleTie.intensity, [
			{ axis: "sweetDry", answered: 2, pole: null },
			{ axis: "lightFull", answered: 0, pole: null },
			{ axis: "smoothPunchy", answered: 0, pole: null },
		]);
	});

	// --- 5.1-UNIT-004 retired/unknown exclusion ----------------------------------------------

	test("5.1-UNIT-004 P04-1 [P0] tag ids absent from the injected lexicon contribute nothing: no floor support, no leanings, no observations — RED: scaffold buckets them as __retired", () => {
		const result = derivePalate(
			palateInput([entry({ tags: ["retired-1", "retired-2"] }), entry({ tags: ["retired-1"] })]),
		);
		assert.deepEqual(result.flavor, { families: [], leaning: null });
	});

	test("5.1-UNIT-004 P04-2 [P0] active ids in the same mixed corpus derive normally while retired ids contribute nothing — RED: scaffold counts the retired bucket and leans on it", () => {
		const result = derivePalate(
			palateInput([
				entry({ tags: ["smoke-a", "retired-1"] }),
				entry({ tags: ["retired-2"] }),
				entry({ tags: ["oak-a"] }),
			]),
		);
		assert.deepEqual(result.flavor.families, [
			{ family: "smoke", observations: 1, tags: ["smoke-a"] },
			{ family: "oak", observations: 1, tags: ["oak-a"] },
		]);
		assert.equal(result.flavor.leaning, null, "a 1/1 observation tie invents no leaning");
		const tagIds = result.flavor.families.flatMap((claim) => [...claim.tags]);
		assert.equal(tagIds.includes("retired-1"), false);
		assert.equal(tagIds.includes("retired-2"), false);
	});

	test("5.1-UNIT-004 P04-3 [P0] unknown ids and case/whitespace variants are excluded exactly like retired — the engine normalizes nothing — RED: scaffold counts them", () => {
		const result = derivePalate(
			palateInput([
				entry({ tags: ["SMOKE-A"] }),
				entry({ tags: [" smoke-a "] }),
				entry({ tags: ["never-bundled-x"] }),
				entry({ tags: ["smoke-a"] }),
			]),
		);
		assert.deepEqual(result.flavor.families, [
			{ family: "smoke", observations: 1, tags: ["smoke-a"] },
		]);
		assert.equal(result.flavor.leaning, "smoke");
	});

	// --- 5.1-UNIT-005 defensive inputs --------------------------------------------------------

	test("5.1-UNIT-005 P05-1 [P0] malformed inputs fail closed with TypeError — RED: scaffold validates nothing", () => {
		for (const bad of [
			{ entries: "nope", familyForTag },
			{ entries: [entry({ tags: ["smoke-a"] })], familyForTag: "not-a-function" },
		] as const) {
			assert.throws(() => derivePalate(bad as unknown as PalateDerivationInput), {
				name: "TypeError",
			});
		}
		assert.throws(
			() =>
				derivePalate({
					entries: [entry({ tags: ["smoke-a"] })],
					// Deliberately malformed resolver (the runtime fail-closed contract under
					// test) — type-level cast only (P05-2's `as unknown as` house pattern);
					// runtime semantics unchanged. Type-level oracle defect corrected at DEV
					// (ledger-noted): the scaffold never typechecked this line.
					familyForTag: (() => 42) as unknown as PalateDerivationInput["familyForTag"],
				}),
			{
				name: "TypeError",
				message: /familyForTag/,
			},
		);
	});

	test("5.1-UNIT-005 P05-2 [P0] malformed entries, tag arrays, and intensity values fail closed with TypeError — RED: scaffold tolerates them silently", () => {
		const cases: readonly PalateEntryInput[] = [
			42 as unknown as PalateEntryInput,
			{ flavorTags: "smoke-a" } as unknown as PalateEntryInput,
			{ flavorTags: [42] } as unknown as PalateEntryInput,
			{ intensity: "high" } as unknown as PalateEntryInput,
			{ intensity: { sweetDry: "high" } } as unknown as PalateEntryInput,
			{ intensity: { sweetDry: 1.5 } } as unknown as PalateEntryInput,
			{ intensity: { sweetDry: -0.1 } } as unknown as PalateEntryInput,
			{ intensity: { sweetDry: Number.NaN } } as unknown as PalateEntryInput,
		];
		for (const bad of cases) {
			assert.throws(() => derivePalate(palateInput([bad])), { name: "TypeError" });
		}
	});

	test("5.1-UNIT-005 P05-3 [P0] degenerate corpora never throw falsely and keep the locked shape (guard)", () => {
		const empty = derivePalate(palateInput([]));
		assert.deepEqual(Object.keys(empty), ["flavor", "intensity"]);
		assert.doesNotThrow(() => derivePalate(palateInput([entry({ tags: ["smoke-a"] })])));
		const single = derivePalate(palateInput([entry({ tags: ["smoke-a"] })]));
		assert.deepEqual(Object.keys(single), ["flavor", "intensity"]);
		assert.deepEqual(
			single.intensity.map((claim) => claim.axis),
			[...PALATE_INTENSITY_AXES],
		);
	});
});
