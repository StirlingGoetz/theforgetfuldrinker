import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// ATDD Story 2.6 (X1, design Coverage Plan + spec D-26-4): lockfile-promotion parity for the
// test-utils dependency declarations. AD-2 monorepo hygiene: NO new resolution — every declared
// version MUST equal the set ALREADY resolved by the frozen pnpm-lock.yaml at baseline (promotion,
// not new supply-chain movement; 2.5's zod-promotion precedent). `pnpm install --frozen-lockfile`
// green is part of the contract: a lockfile that must change to satisfy these declarations = drift.
//
// PINNED promotion set at the Story 2.6 baseline — EXACTLY D-26-4's four (verified resolved in the
// frozen lockfile at baseline ef47c8a via installed metadata, context-resolution hierarchy #1):
// @testing-library/react-native@13.3.3 · jest-expo@57.0.4 · react@19.2.3 · @types/react@19.2.18.
// RNTL's peers (jest ≥29 · react ≥18.2 · react-native ≥0.71 · react-test-renderer ≥18.2) were ALL
// already in the frozen lockfile at resolved versions, so declaring them adds IMPORTER entries only.
// The Wave B set below supersedes this baseline pin.

// 2026-10-02 Wave A remediation wave 2: jest-expo 57.0.4→57.0.5; the React family and
// safe-area holds were retargeted back to the Expo SDK-57-aligned line (react 19.2.3,
// @types/react 19.2.18). RNTL does not move (13.3.3). react-native-safe-area-context is
// declared in apps/mobile + packages/ui-native (not test-utils) so it is NOT a member here.
// 2026-10-02 Wave B remediation F3: jest-expo moves 57.0.4 -> 57.0.5 and jest 30.5.2 is
// promoted in so test-utils resolves the SAME jest 30 runner context as apps/mobile/
// ui-native (no jest@29 runner duplicate remains). Both versions are already resolved
// elsewhere in the frozen lockfile — importer entries only. The COMBINED landing keeps
// both waves; `jest` rides the manifest without displacing the promoted four below.
const PROMOTION_SET = {
	"@testing-library/react-native": "13.3.3",
	"jest-expo": "57.0.5",
	react: "19.2.3",
	"@types/react": "19.2.18",
} as const;

const MANIFEST = new URL("../package.json", import.meta.url);

test("X1-lockfile-promotion-parity: declared test-utils deps EXACTLY equal the frozen-lockfile-resolved promotion set (any other movement NAMED)", async () => {
	const manifest = JSON.parse(readFileSync(MANIFEST, "utf8")) as Record<string, unknown>;
	const deps = { ...(manifest.dependencies ?? {}), ...(manifest.devDependencies ?? {}) } as Record<
		string,
		string
	>;

	const missing: string[] = [];
	const drifted: string[] = [];
	for (const [pkg, pinned] of Object.entries(PROMOTION_SET)) {
		if (!(pkg in deps)) missing.push(pkg);
		else if (deps[pkg] !== pinned) drifted.push(`${pkg}@${deps[pkg]} (pinned ${pinned})`);
	}
	console.log(
		`[X1] promotion set checked = ${Object.keys(PROMOTION_SET).length} · declared in test-utils manifest: [${Object.keys(deps).join(", ") || "∅"}]`,
	);

	if (missing.length > 0) {
		assert.fail(
			`X1 NAMED RED: promotion set UNDECLARED in packages/test-utils — missing: [${missing.join(", ")}] (D-26-4 lands step 5; the pinned versions above are the frozen-lockfile-resolved set at baseline ef47c8a)`,
		);
	}
	assert.deepEqual(
		drifted,
		[],
		`X1 NAMED RED: declared version DRIFT from the frozen-lockfile resolution — [${drifted.join("; ")}] (promotion-only discipline: a different version would be NEW resolution, AD-2 violation)`,
	);

	// Frozen-install proof: with the promotion set declared, --frozen-lockfile must stay green
	// (importer entries only; any lockfile snapshot movement = drift named by pnpm itself).
	const out = execFileSync("pnpm", ["install", "--frozen-lockfile"], {
		cwd: new URL("..", import.meta.url),
		encoding: "utf8",
		stdio: "pipe",
	});
	console.log(`[X1] frozen install rc=0 · ${out.trim().split("\n").pop()?.slice(0, 120) ?? ""}`);
});
