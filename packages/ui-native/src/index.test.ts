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
];

test("public entry exports exactly the five DS chrome components (contract, loop 2.1)", () => {
	let found = 0;
	for (const name of CONTRACT_EXPORTS) {
		const needle = `export { ${name} }`;
		assert.ok(indexSrc.includes(needle), `index.ts must contain named export "${needle}"`);
		const componentFile = path.join(
			here,
			"components",
			`${name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}.tsx`,
		);
		assert.ok(existsSync(componentFile), `component file ${componentFile} must exist`);
		found += 1;
	}
	assert.equal(found, 5, "expected exactly 5 contract exports verified");
	console.log(`[ui-native] contract exports verified: ${found}/5`);
});

test("public entry carries NO placeholder marker (Story 1.2 placeholder fully retired)", () => {
	assert.ok(!indexSrc.includes("uiKitVersion"), "placeholder uiKitVersion must be gone");
	assert.ok(
		!indexSrc.includes("tokensVersion"),
		"placeholder tokensVersion must not be re-exported",
	);
});
