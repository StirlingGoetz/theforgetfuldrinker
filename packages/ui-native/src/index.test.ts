import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// Structural contract for the public entry (node --test stays RN-free by design;
// behavioral coverage is the RNTL render suite driven by apps/mobile test:render).

const here = path.dirname(fileURLToPath(import.meta.url));
const indexSrc = readFileSync(path.join(here, "index.ts"), "utf8");

const CONTRACT_EXPORTS = [
	"GlobalHeader",
	"BottomBar",
	"DrillInHeader",
	"ActionBar",
	"SectionLabel",
	// Additive (Story 2.2): QuietError — the six-component contract, extended not relaxed.
	"QuietError",
];

test("public entry exports EXACTLY the six DS components (contract, loops 2.1+2.2; BH-9)", () => {
	// Parse-and-count, not substring presence: a seventh export must fail this test.
	const exportMatches = [
		...indexSrc.matchAll(/export \{ ([A-Za-z]+) \} from "\.\/components\//g),
	].map((m) => m[1]);
	assert.deepEqual(
		exportMatches.sort(),
		[...CONTRACT_EXPORTS].sort(),
		`public entry must export exactly the 6 contract components (got ${JSON.stringify(exportMatches)})`,
	);
	let checked = 0;
	for (const name of CONTRACT_EXPORTS) {
		const componentFile = path.join(
			here,
			"components",
			`${name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}.tsx`,
		);
		assert.ok(existsSync(componentFile), `component file ${componentFile} must exist`);
		checked += 1;
	}
	assert.equal(checked, 6, "expected exactly 6 contract component files verified");
	console.log(`[ui-native] contract exports verified exact: ${checked}/6`);
});

test("public entry carries NO placeholder marker (Story 1.2 placeholder fully retired)", () => {
	assert.ok(!indexSrc.includes("uiKitVersion"), "placeholder uiKitVersion must be gone");
	assert.ok(
		!indexSrc.includes("tokensVersion"),
		"placeholder tokensVersion must not be re-exported",
	);
});
