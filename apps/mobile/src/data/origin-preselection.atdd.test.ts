import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import { PRESELECT_MAP } from "@forgetfuldrinker/validation";

// Story 3.4 ATDD — preselection seam on the app-internal Origin adapter
// (3.4-UNIT-001/002; test-design-story-3-4 Contract Pin-Down A). The existing
// adapter gains ONE narrow accessor, getPreselectedOriginForType(type), that
// consumes the exported PRESELECT_MAP (EXACTLY irish→Ireland, japanese→Japan,
// canadian→Canada; every other type resolves null) — screens never import
// packages/validation and never carry a re-derived private map (R-3.4-02).
// RED at the Story 3.4 baseline: the adapter exports only
// parseOriginOptionsArtifact/getOriginOptionsForType — every red names that
// missing accessor, never a harness error. Asserted corpora derive from the
// bundled artifact through the adapter (F-7-13: never re-typed literals).

interface OriginArtifact {
	types: Record<string, { options: Array<{ name: string }> }>;
}

const ALL_TYPE_KEYS = [
	"scotch",
	"bourbon",
	"rye",
	"american_single_malt",
	"rum",
	"irish",
	"japanese",
	"canadian",
	"world_whisky",
	"other",
] as const;
const FREE_KINDS = ["world_whisky", "other"] as const;
const INVENTORY_PROBES = ["scotch", "rum", "japanese"] as const;
const EXPECTED_PAIRS: ReadonlyArray<readonly [string, string]> = [
	["canadian", "Canada"],
	["irish", "Ireland"],
	["japanese", "Japan"],
];

const artifact = JSON.parse(
	readFileSync(join(import.meta.dirname, "../assets/data/origin-options.json"), "utf8"),
) as OriginArtifact;
const corpusFor = (type: string): string[] =>
	artifact.types[type]?.options.map(({ name }) => name) ?? [];

const adapterUrl = pathToFileURL(join(import.meta.dirname, "origin-options.ts")).href;

async function importAdapter(): Promise<Record<string, unknown>> {
	try {
		return (await import(adapterUrl)) as Record<string, unknown>;
	} catch (error) {
		assert.fail(`Story 3.4 RED: app-internal Origin adapter is missing: ${String(error)}`);
	}
}

describe("Story 3.4 Origin preselection seam (adapter)", () => {
	test("Given the bundled artifact, the scotch/rum/japanese corpora are distinct non-empty sets and free kinds are empty", () => {
		for (const type of INVENTORY_PROBES) {
			assert.ok(corpusFor(type).length > 0, `${type} bundled Origin corpus must be non-empty`);
		}
		assert.notDeepEqual(corpusFor("scotch"), corpusFor("rum"));
		assert.notDeepEqual(corpusFor("scotch"), corpusFor("japanese"));
		assert.notDeepEqual(corpusFor("rum"), corpusFor("japanese"));
		for (const type of FREE_KINDS) {
			assert.deepEqual(corpusFor(type), [], `${type} is a free kind with zero bundled options`);
		}
		assert.deepEqual(
			Object.entries(PRESELECT_MAP).sort(([a], [b]) => a.localeCompare(b)),
			EXPECTED_PAIRS,
			"exported PRESELECT_MAP pins EXACTLY the three founder-ruled pairs — no other type key",
		);
	});

	test("3.4-UNIT-001 [P0] getPreselectedOriginForType resolves EXACTLY the exported PRESELECT_MAP pairs and null for every other type", async () => {
		const adapter = await importAdapter();
		const preselect = adapter.getPreselectedOriginForType as
			| undefined
			| ((type: string) => string | null);
		if (typeof preselect !== "function") {
			assert.fail(
				"Story 3.4 RED: origin-options.ts exports getPreselectedOriginForType(type): string | null — absent at baseline",
			);
		}
		for (const [type, expected] of EXPECTED_PAIRS) {
			assert.equal(preselect(type), expected, `exported PRESELECT_MAP pins ${type} → ${expected}`);
			assert.equal(PRESELECT_MAP[type], expected, `PRESELECT_MAP[${type}] is the asserted source`);
		}
		for (const type of ALL_TYPE_KEYS.filter((key) => !(key in PRESELECT_MAP))) {
			assert.equal(preselect(type), null, `${type} carries NO preselection`);
		}
		assert.equal(preselect("not-a-type"), null, "unknown type keys resolve null, never a throw");
		// Advisory remediation ADV-3.4-04 (FCR-3.4-01-ADV): PRESELECT_MAP is a plain
		// object literal, so a bare `PRESELECT_MAP[type] ?? null` resolves INHERITED
		// Object-prototype members to built-ins instead of null. The own-property
		// guard must return null for every prototype key of this identical class.
		for (const probe of ["toString", "constructor", "hasOwnProperty", "valueOf"]) {
			assert.equal(
				preselect(probe),
				null,
				`prototype-chain key '${probe}' resolves null, never an inherited built-in`,
			);
		}
	});

	test("3.4-UNIT-002 [P0] the pinned preselection is a member of its adapter-keyed corpus; keyed inventories derive from the artifact", async () => {
		const adapter = await importAdapter();
		const preselect = adapter.getPreselectedOriginForType as
			| undefined
			| ((type: string) => string | null);
		if (typeof preselect !== "function") {
			assert.fail(
				"Story 3.4 RED: origin-options.ts exports getPreselectedOriginForType(type): string | null — absent at baseline",
			);
		}
		const getOptions = adapter.getOriginOptionsForType as (type: string) => readonly string[];
		assert.equal(
			typeof getOptions,
			"function",
			"adapter keeps its shipped getOriginOptionsForType export",
		);
		for (const [type, expected] of Object.entries(PRESELECT_MAP)) {
			assert.ok(
				getOptions(type).includes(preselect(type) ?? ""),
				`pinned preselection ${expected} must be a member of the ${type} keyed corpus (Pin-Down A.3)`,
			);
		}
		for (const type of INVENTORY_PROBES) {
			assert.deepEqual(
				getOptions(type),
				corpusFor(type),
				`the ${type} inventory is the exact artifact corpus in order (never re-typed literals)`,
			);
		}
		for (const type of FREE_KINDS) {
			assert.deepEqual(getOptions(type), [], `${type} free kind keys an empty option set`);
		}
		console.info(
			`[Story 3.4 preselection] pairs=${Object.keys(PRESELECT_MAP).length}; types=${ALL_TYPE_KEYS.length}; probes=${INVENTORY_PROBES.length}`,
		);
	});
});
