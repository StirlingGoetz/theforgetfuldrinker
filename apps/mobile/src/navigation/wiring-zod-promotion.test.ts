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
	// (b) lockfile parity (Wave B remediation F2): the workspace-promoted zod line
	// is EXACTLY the pinned version, and the ONLY other zod resolution in the graph
	// is the pinned 3.x transitive of `@expo/cli@57.0.27` — NOT expo-router (the
	// earlier attribution was wrong). The real graph legitimately carries two majors
	// during this upgrade; the strongest available form of D-25-1's "no
	// re-resolution surprise on the promoted line" intent is an EXACT resolved-set
	// assertion plus requester attribution, so any stray zod major (a 4.x other than
	// the pinned 4.6.5, or a new 5.x) still fails closed.
	const lock = readFileSync(join(REPO, "pnpm-lock.yaml"), "utf8");
	assert.ok(lock.length > 0, "X1: pnpm-lock.yaml haystack non-empty guard (three-guard #a)");
	const EXPECTED_TRANSITIVE_ZOD_VERSION = "3.25.76";
	const ZOD_TRANSITIVE_REQUESTER = "@expo/cli@57.0.27"; // exact resolved requester id (name@version)
	const versions = new Set([...lock.matchAll(/^ {2}zod@([^\s:+]+)(?::)/gm)].map((m) => m[1] ?? ""));
	assert.ok(
		versions.size > 0,
		"X1: the lockfile references ZERO zod entries — vacuous parity target (no-false-green #2)",
	);
	assert.deepEqual(
		[...versions].sort(),
		[EXPECTED_TRANSITIVE_ZOD_VERSION, PINNED_ZOD_VERSION].sort(),
		`X1 NAMED RED: the frozen lockfile's zod set must be EXACTLY the promoted ${PINNED_ZOD_VERSION} plus @expo/cli's untouched ${EXPECTED_TRANSITIVE_ZOD_VERSION}; got ${JSON.stringify([...versions])} (R-007)`,
	);
	const requesterIds = new Set<string>();
	let currentPackage = "";
	for (const line of lock.split("\n")) {
		if (/^ {2}\S/.test(line)) currentPackage = line.trim().replace(/:$/, "");
		if (line === `      zod: ${EXPECTED_TRANSITIVE_ZOD_VERSION}`) {
			const id = currentPackage
				.replace(/^'/, "")
				.match(/^(@[^/]+\/[^@]+|[^@]+)@([^(]+)/);
			if (id) requesterIds.add(`${id[1]}@${id[2]}`);
		}
	}
	assert.deepEqual(
		[...requesterIds].sort(),
		[ZOD_TRANSITIVE_REQUESTER],
		`X1 NAMED RED: the un-promoted zod ${EXPECTED_TRANSITIVE_ZOD_VERSION} must be attributed to ${ZOD_TRANSITIVE_REQUESTER} only (never expo-router); got ${JSON.stringify([...requesterIds])}`,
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
