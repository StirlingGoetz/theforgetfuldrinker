import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// ATDD Story 2.4 — AC3 M6 docs/ci-cd.md rows + P2 X7 docs/monorepo.md layout rows
// (test-design-story-2-4.md §I; Coverage Plan M6-docs-cicd, X7-docs-monorepo).
// M6: the §Maestro tripwire + mobile-e2e inventory rows are UPDATED for the real
// flow (docs step-5-owned; this arm is the step-4 honesty needle): the docs name
// the real flow + the new L3 script. The KNOWN-DEFECTS REGISTER is asserted INTACT
// VERBATIM (both entries are 2.6's to close — this story does not close them; the
// flow asserts STATIC string-keyed copy so exact-match is safe today) — honest
// GREEN guard at baseline (classified), the anti-rot half of M6.
// X7: docs/monorepo.md layout rows gain the app/ route tree + src/navigation/
// (P2; step-5-owned; step-4 needle red).
// L1 static doc-content needles (2.3 A1-docs style). Haystack-present guards +
// line counters per arm. RED at baseline: all update-needles absent.

const REPO = join(import.meta.dirname, "../../../..");

function readDoc(rel: string): { text: string; lines: number } {
	const text = readFileSync(join(REPO, rel), "utf8");
	assert.ok(text.length > 0, `${rel}: haystack non-empty guard`);
	const lines = text.split("\n").length;
	console.log(`[${rel}] lines scanned: ${lines}`);
	return { text, lines };
}

// F080 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("docs wiring tripwires (M6/X7)", () => {
	test("M6-tripwire-row: docs/ci-cd.md §Maestro tripwire names the REAL flow (shell-smoke.yaml)", () => {
		const { text } = readDoc("docs/ci-cd.md");
		assert.ok(
			text.includes("shell-smoke.yaml"),
			"docs/ci-cd.md §Maestro tripwire: the real flow (.maestro/shell-smoke.yaml) is not yet named in the contract section (row update pending — step 5)",
		);
	});

	test("M6-inventory-row: docs/ci-cd.md mobile-e2e inventory names the shell flow + the new L3 cold-start script", () => {
		const { text } = readDoc("docs/ci-cd.md");
		assert.ok(
			text.includes("run-shell-cold-start-arms.sh"),
			"docs/ci-cd.md: the mobile-e2e inventory row does not name scripts/e2e/run-shell-cold-start-arms.sh (the shell-cold-start L3 arm at dispatch + weekly cadence — row update pending, step 5)",
		);
	});

	test("M6-known-defects (GREEN GUARD): the 2.6 known-defects register is INTACT verbatim — this story does not close it", () => {
		const { text } = readDoc("docs/ci-cd.md");
		assert.ok(
			text.includes("debug variants carry no JS bundle"),
			"docs/ci-cd.md known-defects register: the debug-variant bundle entry is missing/modified (2.6 owns the closure — 2.4 must not touch the register)",
		);
		assert.ok(
			text.includes("break on interpolated copy (use regex forms in `.maestro` flows)"),
			"docs/ci-cd.md known-defects register: the exact-match/interpolated-copy entry is missing/modified (2.6 owns the closure — the 2.4 flow asserts STATIC string-keyed copy, so exact-match stays safe today)",
		);
		console.log(
			"[M6-known-defects] both register entries intact verbatim (guard held — 2.6's to close)",
		);
	});

	test("X7-monorepo (P2): docs/monorepo.md layout gains the app/ route tree + src/navigation/ rows", () => {
		const { text } = readDoc("docs/monorepo.md");
		assert.ok(
			text.includes("src/navigation") || text.includes("src/navigation/"),
			"docs/monorepo.md layout: the src/navigation/ row (launch decision · first-open · scroll registry · boot) is absent (layout row pending — step 5)",
		);
		assert.ok(
			text.includes("(tabs)/catalog"),
			"docs/monorepo.md layout: the app/ route tree block (Structural-Seed: (tabs)/catalog · (tabs)/palate · log/new · entry/[id] · settings) is absent (layout row pending — step 5)",
		);
	});
});
