import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createIntensityState, projectIntensity } from "./intensity-state.ts";

describe("Story 3.6 intensity state and projection", () => {
	test("D01 [P0] a fresh capture owns three explicit null axes", () => {
		assert.deepEqual(createIntensityState(), {
			sweetDry: null,
			lightFull: null,
			smoothPunchy: null,
		});
	});

	test("D01-projection [P0] untouched projection retains every explicit null key", () => {
		assert.deepEqual(projectIntensity(createIntensityState()), {
			sliderSweetDry: null,
			sliderLightFull: null,
			sliderSmoothPunchy: null,
		});
	});

	const fixtures = [
		{ name: "midpoint-zero-one", input: [0.5, 0, 1], expected: [0.5, 0, 1] },
		{ name: "null-fraction-zero", input: [null, 0.23, 0], expected: [null, 0.23, 0] },
		{ name: "one-null-midpoint", input: [1, null, 0.5], expected: [1, null, 0.5] },
		{ name: "zero-one-null", input: [0, 1, null], expected: [0, 1, null] },
	] as const;
	for (const fixture of fixtures) {
		test(`D02-${fixture.name} [P0] exact projection survives JSON without answering null`, () => {
			const [sweetDry, lightFull, smoothPunchy] = fixture.input;
			const state = Object.freeze({ sweetDry, lightFull, smoothPunchy });
			const expected = {
				sliderSweetDry: fixture.expected[0],
				sliderLightFull: fixture.expected[1],
				sliderSmoothPunchy: fixture.expected[2],
			};
			const actual = projectIntensity(state);
			assert.deepEqual(actual, expected);
			assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected);
			assert.deepEqual(state, { sweetDry, lightFull, smoothPunchy });
		});
	}
});
