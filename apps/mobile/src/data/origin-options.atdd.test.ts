import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { pathToFileURL } from "node:url";

interface OriginArtifact {
	types: Record<string, { options: Array<{ name: string }> }>;
}

const TYPE_SCOTCH = "scotch";
const TYPE_RUM = "rum";
const TYPES_UNDER_TEST = [TYPE_SCOTCH, TYPE_RUM] as const;
const artifact = JSON.parse(
	readFileSync(join(import.meta.dirname, "../assets/data/origin-options.json"), "utf8"),
) as OriginArtifact;
const corpora = Object.fromEntries(
	TYPES_UNDER_TEST.map((type) => [
		type,
		artifact.types[type]?.options.map(({ name }) => name) ?? [],
	]),
) as Record<(typeof TYPES_UNDER_TEST)[number], string[]>;

describe("Story 3.1 bundled Origin adapter", () => {
	test("Given two Spirit Types, the bundled artifact provides distinct non-empty corpora", () => {
		assert.ok(corpora.scotch.length > 0, "Scotch bundled Origin corpus must be non-empty");
		assert.ok(corpora.rum.length > 0, "Rum bundled Origin corpus must be non-empty");
		assert.notDeepEqual(corpora.scotch, corpora.rum, "the two ATDD corpora must be distinct");
	});

	test("3.1-UNIT-001 [P0] adapter returns each exact bundled Origin corpus in artifact order", async () => {
		const adapterUrl = pathToFileURL(join(import.meta.dirname, "origin-options.ts")).href;
		let adapter: Record<string, unknown> | undefined;
		try {
			adapter = (await import(adapterUrl)) as Record<string, unknown>;
		} catch (error) {
			assert.fail(
				`Story 3.1 RED: app-internal bundled Origin adapter is missing: ${String(error)}`,
			);
		}
		const getOptions = adapter.getOriginOptionsForType;
		assert.equal(typeof getOptions, "function", "adapter exports getOriginOptionsForType(type)");
		const resolve = getOptions as (type: string) => readonly string[];
		const parseArtifact = adapter.parseOriginOptionsArtifact as (value: unknown) => unknown;
		const toWireId = adapter.originIdFromLabel as (label: string) => string;
		const displayLabel = adapter.getOriginDisplayLabel as (
			type: string,
			storedOrigin: string | null,
		) => string | null;
		assert.equal(typeof parseArtifact, "function", "adapter exposes its strict runtime boundary");
		assert.equal(toWireId("Islay"), "islay", "capture keeps the stable slug as its storage id");
		assert.equal(displayLabel("scotch", "islay"), "Islay");
		assert.equal(displayLabel("scotch", "retired-region"), "retired-region");
		assert.equal(displayLabel("scotch", null), null);
		assert.deepEqual(
			resolve(TYPE_SCOTCH),
			corpora.scotch,
			"adapter exposes exact Scotch artifact order",
		);
		assert.deepEqual(resolve(TYPE_RUM), corpora.rum, "adapter exposes exact Rum artifact order");
		for (const malformed of [
			{ ...artifact, types: { ...artifact.types, scotch: { options: [{ name: 42 }] } } },
			{ ...artifact, types: [] },
		]) {
			assert.throws(
				() => parseArtifact(malformed),
				"malformed bundled Origin data must be rejected before becoming trusted adapter data",
			);
		}
		console.info(
			`[Story 3.1 Origin] types=${TYPES_UNDER_TEST.length}; scotch=${corpora.scotch.length}; rum=${corpora.rum.length}`,
		);
	});
});
