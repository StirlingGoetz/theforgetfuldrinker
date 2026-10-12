import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.6 AC2 Then (A family, design §C + Coverage Plan A1): the public-surface census.
// The placeholder entry exports ONLY PACKAGE_NAME at baseline — the NAMED per-family absence IS
// the interleave evidence for every harness family (DEV fills test-utils in step 5). Both
// directions are policed: a missing export is a NAMED red PER FAMILY; an EXCESS export is a
// scope-creep red (2.5 V1 pattern — AD-2 exact package set, public-entry-only surface).
//
// PINNED PROPOSED EXPORT NAMES (names DEV-final per §C; any rename = same-pass re-anchor of this
// one constant block with the deviation recorded in the ATDD checklist, house pattern):
const EXPECTED_FAMILIES = {
	"render-helpers (§D)": ["renderWithTheme"],
	"catalog-fixture-generator (§E)": ["generateCatalogFixture", "censusCatalogFixture"],
	"store-test-harness (§F)": ["createRecordingStoreHarness"],
	"perf-scaffold (§G)": [
		"FPS_FRAME_BUDGET_MS",
		"installFrameTimingHook",
		"judgeFps",
		"judgeDerivationBudget",
	],
} as const;

/** Always-present placeholder export (the package boundary marker). */
const ALWAYS = ["PACKAGE_NAME"];

async function loadEntry(): Promise<Record<string, unknown>> {
	return (await import("./index.ts")) as Record<string, unknown>;
}

describe("test-utils public export surface", () => {
	test("A1-public-surface-census: the public entry exports EXACTLY PACKAGE_NAME + the four pinned families (seen/expected counters; creep either direction is a named red)", async () => {
		const mod = await loadEntry();
		const seen = Object.keys(mod).sort();
		const expected = [...ALWAYS, ...Object.values(EXPECTED_FAMILIES).flat()].sort();
		console.log(
			`[A1] exports seen = ${seen.length} (${seen.join(", ") || "∅"}) / expected = ${expected.length}`,
		);
		assert.ok(
			seen.length > 0,
			"A1 census: the public entry resolved to ZERO exports — vacuous (no-false-green #2), never a pass",
		);
		const missing = expected.filter((n) => !seen.includes(n));
		const excess = seen.filter((n) => !expected.includes(n));
		assert.deepEqual(
			missing,
			[],
			`A1 NAMED RED: ${missing.length} of ${expected.length} pinned exports absent from the public entry — missing: [${missing.join(", ")}] (the four §C families land step 5; placeholder carries PACKAGE_NAME only at baseline)`,
		);
		assert.deepEqual(
			excess,
			[],
			`A1 SCOPE-CREEP RED: ${excess.length} UNPINNED export(s) on the public entry — excess: [${excess.join(", ")}] (AD-2 exact surface; anything new earns a recorded pin first)`,
		);
	});

	for (const [family, names] of Object.entries(EXPECTED_FAMILIES)) {
		test(`A1 census ${family}: all pinned exports present (per-family NAMED absence at baseline)`, async () => {
			const mod = await loadEntry();
			const seenHere = names.filter((n) => n in mod);
			console.log(`[A1:${family}] exports seen = ${seenHere.length} / expected = ${names.length}`);
			assert.equal(
				seenHere.length,
				names.length,
				`A1 NAMED RED (${family}): export(s) [${names.filter((n) => !(n in mod)).join(", ")}] absent from the public entry — this family lands step 5 (DEV fills test-utils per §C–§G contracts)`,
			);
		});
	}
});
