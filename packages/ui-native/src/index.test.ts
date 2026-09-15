import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// Structural contract for the public entry (node --test stays RN-free by design;
// behavioral coverage is the RNTL render suite driven by apps/mobile test:render).

const here = path.dirname(fileURLToPath(import.meta.url));
const indexSrc = readFileSync(path.join(here, "index.ts"), "utf8");

const CONTRACT_COMPONENTS = [
	"GlobalHeader",
	"BottomBar",
	"DrillInHeader",
	"ActionBar",
	"BipolarSlider",
	"SectionLabel",
	"QuietError",
	"ChipGroup",
	"VerdictSelector",
	"CtaButton",
];
const CONTRACT_RUNTIME_EXPORTS = [
	...CONTRACT_COMPONENTS,
	"CHIP_GROUP_MODES",
	"VERDICT_SELECTOR_MODES",
];

test("public entry exports the exact runtime surface across single- and multi-name declarations", () => {
	const exportMatches = [
		...indexSrc.matchAll(/export\s*\{\s*([^}]+)\s*\}\s*from\s*"\.\/components\//g),
	]
		.flatMap((match) => match[1]?.split(",") ?? [])
		.map((name) => name.trim().split(/\s+as\s+/)[1] ?? name.trim())
		.filter(Boolean);
	assert.deepEqual(
		exportMatches.sort(),
		[...CONTRACT_RUNTIME_EXPORTS].sort(),
		`public entry runtime exports drifted (got ${JSON.stringify(exportMatches)})`,
	);
	// ADV-4 (TQ-3): the old unconditional counter assert was vacuous — the
	// existsSync assert above is the live per-component check.
	for (const name of CONTRACT_COMPONENTS) {
		const componentFile = path.join(
			here,
			"components",
			`${name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}.tsx`,
		);
		assert.ok(existsSync(componentFile), `component file ${componentFile} must exist`);
	}
	console.log(
		`[ui-native] runtime exports exact: ${exportMatches.length}; component files: ${CONTRACT_COMPONENTS.length}`,
	);
});

test("public entry carries NO placeholder marker (Story 1.2 placeholder fully retired)", () => {
	assert.ok(!indexSrc.includes("uiKitVersion"), "placeholder uiKitVersion must be gone");
	assert.ok(
		!indexSrc.includes("tokensVersion"),
		"placeholder tokensVersion must not be re-exported",
	);
});
