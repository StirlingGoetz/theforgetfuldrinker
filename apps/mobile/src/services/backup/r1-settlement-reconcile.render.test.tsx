import assert from "node:assert/strict";
import { afterEach, describe, test } from "@jest/globals";
import {
	type Run9Case,
	run9Map,
	run9PrimitiveCase,
	run9RecoveryCleanupCase,
	run9ResetMocks,
} from "./r1-run9.test-helper.ts";

afterEach(run9ResetMocks);
const map = run9Map();
describe("R1 run9 R00-R10 verified unconfirmed duplicate cleanup cuts", () => {
	for (const c of map.revision3.cleanupCases as Run9Case[])
		test(c.id, async () => {
			await run9RecoveryCleanupCase(c);
		});
});
describe("R1 run9 real recovery/repair/handoff primitive cuts", () => {
	for (const c of map.revision3.primitiveCases as Run9Case[])
		test(c.id, async () => {
			await run9PrimitiveCase(c);
		});
	test("R1-R9/revision4-primitiveCases40-42/pre-effect-absence-binding", () => {
		for (const index of [40, 42]) {
			const c = map.revision3.primitiveCases[index];
			assert.equal(c.site, "repair/create-F");
			assert.equal(c.providerMutationByThisPrimitive, false);
			assert.match(c.providerProjection, /F absent/);
			assert.doesNotMatch(c.providerProjection, /empty unowned/);
		}
	});
});

import { run9BranchControl, run9PositiveControl } from "./r1-run9.test-helper.ts";

describe("R1 run9 original B03 positive recovery controls", () => {
	for (const c of map.revision3.positiveControls)
		test(c.id, async () => {
			await run9PositiveControl(c);
		});
});
describe("R1 run9 B03 refusal and branch controls", () => {
	for (const c of map.revision3.refusalAndBranchControls)
		test(c.id, async () => {
			await run9BranchControl(c);
		});
});

import { run9MutationPlant } from "./r1-run9.test-helper.ts";

describe("R1 run9 B03 real negative controls", () => {
	for (const c of map.revision3.mutationPlants)
		test(c.id, async () => {
			await run9MutationPlant(c);
		});
});

test("R1-R9/exact-619-new-planned-IDs/no-drop-rename-or-skip", () => {
	const ids = [
		...map.revision3.cleanupCases,
		...map.revision3.primitiveCases,
		...map.revision3.positiveControls,
		...map.revision3.refusalAndBranchControls,
		...map.revision3.mutationPlants,
	].map((c) => c.id);
	assert.equal(ids.length, 619);
	assert.equal(new Set(ids).size, 619);
});
