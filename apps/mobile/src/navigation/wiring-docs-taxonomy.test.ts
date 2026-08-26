import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// ATDD Story 2.5 — Task 7 docs (X5; Coverage Plan X5-docs-inventory, P2). The durable layout
// contracts gain this story's rows at step 5: docs/ci-cd.md gate inventory names the new
// check-taxonomy-version harness; docs/monorepo.md layout gains assets/data/ + the loader
// module + the validation taxonomy modules. L1 static doc-content needles (2.3 A1-docs /
// 2.4 M6-X7 style): haystack-present guards + line counters per arm. NAMED REDS at baseline:
// all inventory rows absent.

const REPO = join(import.meta.dirname, "../../../.."); // worktree root

function readDoc(rel: string): { text: string; lines: number } {
	const path = join(REPO, rel);
	assert.ok(
		readFileSync(path, "utf8").length > 0,
		`X5 NAMED RED (precondition): ${rel} is ABSENT or empty — cannot prove inventory rows over a missing file`,
	);
	const text = readFileSync(path, "utf8");
	const lines = text.split("\n").length;
	console.log(`[${rel}] lines scanned: ${lines}`);
	return { text, lines };
}

test("X5-cicd-gate-row (P2): docs/ci-cd.md gate inventory names check-taxonomy-version", () => {
	const { text } = readDoc("docs/ci-cd.md");
	assert.ok(
		text.includes("check-taxonomy-version"),
		"X5 NAMED RED: docs/ci-cd.md gate inventory does NOT name 'check-taxonomy-version' — the D-25-6 inventory row lands step 5 (needle unique to this event; haystack = ci-cd.md only, no self-match)",
	);
});

test("X5-monorepo-layout-rows (P2): docs/monorepo.md gains assets/data/ + loader module + validation taxonomy modules", () => {
	const { text } = readDoc("docs/monorepo.md");
	assert.ok(
		text.includes("assets/data"),
		"X5 NAMED RED: docs/monorepo.md layout has no 'assets/data' row — the bundled data artifacts directory lands step 5 (Structural Seed :216 materialized)",
	);
	assert.ok(
		text.includes("taxonomy-loader") || text.includes("src/data"),
		"X5 NAMED RED: docs/monorepo.md layout has no loader-module row (src/data/taxonomy-loader) — lands step 5",
	);
	assert.ok(
		text.includes("taxonomy"),
		"X5 NAMED RED: docs/monorepo.md validation-package notes do not mention the taxonomy modules — the package's first real content lands step 5",
	);
});
