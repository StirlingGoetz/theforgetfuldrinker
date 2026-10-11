import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC1 docs clause + P1 wiring inventory (test-design-story-2-3.md
// Coverage Plan: A1-docs; A1/A2-wiring "L3 script inventoried in docs/ci-cd.md").
// L1 static (fs-only, zero external imports — runs without node_modules).
// Red at baseline ae77ae4: both hedge lines verbatim present
//   docs/monorepo.md:153 "development builds (never Expo Go — SQLCipher later)"
//   docs/ci-cd.md:151 "(dev build — never Expo Go)"
// and the "EAS development build" requirement statement absent from both docs,
// and the L3 script inventory row absent.

function readDoc(rel: string) {
	const text = readFileSync(join(import.meta.dirname, "../../../../", rel), "utf8");
	const lines = text.split("\n");
	assert.ok(lines.length > 0, `${rel}: haystack non-empty guard (line counter printed)`);
	return { text, lines };
}

const HEDGE_MONOREPO = "SQLCipher later";
const HEDGE_CICD = "(dev build — never Expo Go)";

// F069 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("wiring docs pins (A1-docs/A1-A2-wiring)", () => {
	test("A1-docs arm A: docs/monorepo.md — hedge removed, dev-build requirement stated", () => {
		const { text, lines } = readDoc("docs/monorepo.md");
		assert.ok(
			!text.includes(HEDGE_MONOREPO),
			`docs/monorepo.md: the "${HEDGE_MONOREPO}" hedge must be removed — SQLCipher is wired this story, no "later" (AC1 And-clause; baseline hedge at line 153)`,
		);
		assert.ok(
			text.includes("EAS development build"),
			"docs/monorepo.md: the EAS-development-build requirement statement must be present (needle: 'EAS development build')",
		);
		assert.ok(
			text.includes("Expo Go"),
			"docs/monorepo.md: the requirement names that Expo Go cannot run this app (needle: 'Expo Go')",
		);
		console.log(`[A1-docs monorepo] lines scanned: ${lines.length}`);
	});

	test("A1-docs arm B: docs/ci-cd.md — hedge removed, dev-build requirement stated", () => {
		const { text, lines } = readDoc("docs/ci-cd.md");
		assert.ok(
			!text.includes(HEDGE_CICD),
			`docs/ci-cd.md: the "${HEDGE_CICD}" hedge must be replaced by the requirement statement (baseline hedge at line 151)`,
		);
		assert.ok(
			text.includes("EAS development build"),
			"docs/ci-cd.md: the EAS-development-build requirement statement must be present (needle: 'EAS development build')",
		);
		assert.ok(
			text.includes("Expo Go"),
			"docs/ci-cd.md: the requirement names that Expo Go cannot run this app (needle: 'Expo Go')",
		);
		console.log(`[A1-docs ci-cd] lines scanned: ${lines.length}`);
	});

	test("A1/A2-wiring arm: docs/ci-cd.md inventories the L3 native-arms script with its cadence", () => {
		const { lines } = readDoc("docs/ci-cd.md");
		// Single-row needle pair (design A1/A2-wiring: 'L3 script inventoried in docs/ci-cd.md';
		// E2E-economics DR cadence: host-emulator-primary + dispatch/weekly, never PR-gated).
		const inventoryRows = lines.filter(
			(line) => line.includes("run-store-native-arms.sh") && /dispatch|weekly/.test(line),
		);
		assert.equal(
			inventoryRows.length,
			1,
			"docs/ci-cd.md must carry exactly one inventory row naming scripts/e2e/run-store-native-arms.sh " +
				"with its E2E-economics cadence (dispatch/weekly) on the same row (2.1/2.2 wiring lesson: harness inventory in docs)",
		);
		console.log(`[wiring inventory] rows matched: ${inventoryRows.length}`);
	});
});
