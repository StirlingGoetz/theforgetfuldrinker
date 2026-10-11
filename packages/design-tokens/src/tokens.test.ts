import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { colors, platformConstants, spacing, typeScale } from "./index.ts";

// AC1 — UX-DR1 completeness: exact sets, exact values, baselines.
// Source-verbatim against design-artifacts/D-Design-System/00-design-system.md
// (12/9/9 adopted 2026-08-02 / 2026-07-31). Counts and values both asserted so
// drift in either is loud. Export shape contract (pinned by ATDD): colors are
// plain hex strings; spacing/type are plain unitless numbers; all are exported
// as flat camelCase / kebab-key records from the package public entry.
// Counters printed (non-vacuous canon).

const EXPECTED_COLORS: Record<string, string> = {
	bgBase: "#14100D",
	bgSurface: "#1E1813",
	bgRaised: "#26201A",
	borderHairline: "#2E2620",
	textPrimary: "#F2EAE0",
	textMuted: "#A89884",
	textDisabled: "#6B5F53",
	accent: "#E8A33D",
	accentPress: "#C9852A",
	onAccent: "#1A1208",
	trackDim: "#3A302A",
	error: "#D97B6C",
};

const EXPECTED_SPACING: Record<string, number> = {
	"space-3xs": 2,
	"space-2xs": 4,
	"space-xs": 8,
	"space-sm": 12,
	"space-md": 16,
	"space-lg": 24,
	"space-xl": 32,
	"space-2xl": 48,
	"space-3xl": 64,
};

const EXPECTED_TYPE: Record<string, number> = {
	"text-3xs": 10,
	"text-2xs": 11,
	"text-xs": 12,
	"text-sm": 14,
	"text-md": 16,
	"text-lg": 18,
	"text-xl": 20,
	"text-2xl": 24,
	"text-3xl": 30,
};

function assertExactRecord(
	actual: Record<string, string | number>,
	expected: Record<string, string | number>,
	setName: string,
) {
	const actualKeys = Object.keys(actual).sort();
	const expectedKeys = Object.keys(expected).sort();
	assert.deepEqual(
		actualKeys,
		expectedKeys,
		`${setName}: token KEY set must be exactly ${expectedKeys.length} tokens`,
	);
	for (const key of expectedKeys) {
		const value = actual[key];
		assert.ok(
			typeof value === "string" || typeof value === "number",
			`${setName}.${key} must be a plain value (string/number), not a wrapper object — export shape contract`,
		);
		assert.equal(
			value,
			expected[key],
			`${setName}.${key} must equal ${JSON.stringify(expected[key])}`,
		);
	}
	console.log(`[${setName}] tokens scanned: ${actualKeys.length} (all values asserted)`);
}

// F085 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("design tokens: the UX-DR1 pinned scales + platform constants", () => {
	test("design-tokens exports exactly the 12 UX-DR1 color tokens with exact hex values", () => {
		assertExactRecord(colors, EXPECTED_COLORS, "colors");
	});

	test("design-tokens exports exactly the 9-token spacing scale with exact values", () => {
		assertExactRecord(spacing, EXPECTED_SPACING, "spacing");
	});

	test("design-tokens exports exactly the 9-token type scale with exact values", () => {
		assertExactRecord(typeScale, EXPECTED_TYPE, "typeScale");
	});

	test("baselines: space-md = 16 and text-md = 16", () => {
		assert.equal(spacing["space-md"], 16);
		assert.equal(typeScale["text-md"], 16);
	});

	test("platform constants: the only sanctioned raw dp/pt (UX-DR3)", () => {
		assert.equal(platformConstants.tapTarget.minPt, 44);
		assert.equal(platformConstants.tapTarget.minDp, 48);
		assert.equal(platformConstants.chromeHeightDp, 56);
		assert.equal(platformConstants.breakpoint.compactDp, 360);
		assert.equal(platformConstants.breakpoint.expandedDp, 480);
	});
});
