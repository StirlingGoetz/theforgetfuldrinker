import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { pathToFileURL } from "node:url";

interface DistilleryArtifact {
	distilleries: Array<{ name: string; types: string[] }>;
}

const artifact = JSON.parse(
	readFileSync(join(import.meta.dirname, "../assets/data/distilleries.json"), "utf8"),
) as DistilleryArtifact;
const censusFor = (type: string): string[] =>
	artifact.distilleries.filter((record) => record.types.includes(type)).map(({ name }) => name);

const EXPECTED_CENSUS = {
	scotch: 10,
	bourbon: 8,
	rye: 4,
	rum: 4,
	irish: 3,
	japanese: 3,
	canadian: 3,
	american_single_malt: 2,
	world_whisky: 2,
} as const;

async function importAdapter(): Promise<Record<string, unknown>> {
	const adapterUrl = pathToFileURL(join(import.meta.dirname, "distillery-options.ts")).href;
	try {
		return (await import(adapterUrl)) as Record<string, unknown>;
	} catch (error) {
		assert.fail(
			`Story 3.2 RED: app-internal bundled distillery adapter is missing: ${String(error)}`,
		);
	}
}

describe("Story 3.2 bundled distillery adapter", () => {
	test("Given the bundled distillery artifact, the ratified census preconditions hold", () => {
		for (const [type, expected] of Object.entries(EXPECTED_CENSUS)) {
			assert.equal(
				censusFor(type).length,
				expected,
				`bundled ${type} census must equal the ratified Story 2.5 count`,
			);
		}
		assert.equal(
			censusFor("other").length,
			0,
			"Spirit Type `other` must have zero bundled distillery records",
		);
		assert.notDeepEqual(censusFor("scotch"), censusFor("rum"), "the ATDD corpora must be distinct");
		console.info(
			`[Story 3.2 distillery census] ${Object.entries(EXPECTED_CENSUS)
				.map(([type]) => `${type}=${censusFor(type).length}`)
				.join(" ")} other=0`,
		);
	});

	test("3.2-UNIT-001 [P0] adapter returns each exact type-filtered bundled corpus in artifact order", async () => {
		const adapter = await importAdapter();
		const getDistilleries = adapter.getDistilleriesForType;
		assert.equal(
			typeof getDistilleries,
			"function",
			"adapter exports getDistilleriesForType(type)",
		);
		const resolve = getDistilleries as (type: string) => readonly string[];
		const parseArtifact = adapter.parseDistilleriesArtifact as (value: unknown) => unknown;
		assert.equal(typeof parseArtifact, "function", "adapter exposes its strict runtime boundary");
		assert.deepEqual(
			resolve("scotch"),
			censusFor("scotch"),
			"adapter exposes the exact Scotch corpus in artifact order",
		);
		assert.deepEqual(
			resolve("rum"),
			censusFor("rum"),
			"adapter exposes the exact Rum corpus in artifact order",
		);
		for (const malformed of [
			{ ...artifact, distilleries: [{ name: 42, types: ["scotch"] }] },
			{ ...artifact, distilleries: [] },
			{ ...artifact, distilleries: "nope" },
		]) {
			assert.throws(
				() => parseArtifact(malformed),
				"malformed bundled distillery data must be rejected before becoming trusted adapter data",
			);
		}
	});

	test("3.2-UNIT-002 [P0] Spirit Type `other` resolves to an empty corpus without an error", async () => {
		const adapter = await importAdapter();
		const resolve = adapter.getDistilleriesForType as (type: string) => readonly string[];
		assert.equal(typeof resolve, "function", "adapter exports getDistilleriesForType(type)");
		assert.deepEqual(resolve("other"), [], "`other` has zero bundled records and stays usable");
		assert.deepEqual(resolve("FIXT-unknown-type"), [], "unknown types resolve empty, not an error");
	});
});
