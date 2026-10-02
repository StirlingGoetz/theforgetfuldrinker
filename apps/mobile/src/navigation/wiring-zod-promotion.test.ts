import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// ATDD Story 2.5 — D-25-1 (X1; Coverage Plan X1-zod-promotion-pinned, P1). Declaring `zod`
// in packages/validation must be a PROMOTION of the lockfile-resolved version — no
// re-resolution surprise, minimal diff (R-007; 2.3 R-008 rule carried: any other lockfile
// diff is a NAMED red with baseline-identical attribution required). Wave B (2026-10-02)
// moved the pinned line from 3.25.76 to the sanctioned zod 3->4 upgrade 4.6.5.
// NAMED RED at baseline: zod is NOT declared in packages/validation (D-25-1 lands step 5,
// first wave — before the taxonomy modules that import it).

const REPO = join(import.meta.dirname, "../../../.."); // worktree root
const PINNED_ZOD_VERSION = "4.6.5"; // verified in pnpm-lock.yaml (single resolution after the Wave B upgrade)

test("X1-zod-promotion-pinned: validation declares zod at EXACTLY the lockfile-resolved version; frozen install green; the workspace zod line is single", () => {
	// (a) declaration + exact pinned version — NAMED RED at baseline.
	const pkg = JSON.parse(readFileSync(join(REPO, "packages/validation/package.json"), "utf8")) as {
		dependencies?: Record<string, string>;
	};
	const declared = pkg.dependencies?.zod;
	assert.ok(
		declared !== undefined,
		`X1 NAMED RED: 'zod' is UNDECLARED in packages/validation (D-25-1 lands step 5 — the promotion wave precedes the taxonomy modules that import it)`,
	);
	assert.equal(
		declared.replace(/^["']|["']/g, "").replace(/^[~^]/, ""),
		PINNED_ZOD_VERSION,
		`X1 NAMED RED: zod declared as '${declared}' but the lockfile-resolved version is ${PINNED_ZOD_VERSION} — a re-resolution surprise (R-007) requires baseline-identical attribution before it counts as this story's`,
	);
	// (b) lockfile parity: the workspace-promoted zod line is EXACTLY the pinned
	// version. Wave B intentionally promotes 4.6.5 in the two workspace importers;
	// expo-router's un-promoted transitive zod 3.x line is tolerated only while it
	// stays on the untouched 3.x major (any new major is a named red).
	const lock = readFileSync(join(REPO, "pnpm-lock.yaml"), "utf8");
	assert.ok(lock.length > 0, "X1: pnpm-lock.yaml haystack non-empty guard (three-guard #a)");
	const versions = new Set([...lock.matchAll(/^ {2}zod@([^\s:+]+)(?::)/gm)].map((m) => m[1] ?? ""));
	assert.ok(
		versions.size > 0,
		"X1: the lockfile references ZERO zod entries — vacuous parity target (no-false-green #2)",
	);
	assert.ok(
		versions.has(PINNED_ZOD_VERSION),
		`X1 NAMED RED: the frozen lockfile does not carry the promoted zod ${PINNED_ZOD_VERSION}: ${JSON.stringify([...versions])}`,
	);
	for (const version of versions)
		assert.ok(
			version === PINNED_ZOD_VERSION || version.startsWith("3."),
			`X1 NAMED RED: unexpected zod line ${version} — only the promoted ${PINNED_ZOD_VERSION} plus expo-router's untouched 3.x transitive are allowed (supply-chain ratchet noise, R-007)`,
		);
	console.log(
		`[X1] declared '${declared}' == pinned ${PINNED_ZOD_VERSION}; lockfile zod versions = [${[...versions].join(", ")}]`,
	);
	// (c) frozen install green over the promoted manifest.
	try {
		execSync("pnpm install --frozen-lockfile", { cwd: REPO, stdio: "pipe", timeout: 180_000 });
		console.log("[X1] pnpm install --frozen-lockfile rc=0 (promotion is diff-minimal)");
	} catch (e) {
		throw new Error(
			`X1 NAMED RED: pnpm install --frozen-lockfile FAILED after the zod declaration (${String(e).slice(0, 200)}) — manifest/lockfile out of sync`,
		);
	}
});
