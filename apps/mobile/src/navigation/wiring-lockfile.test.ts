import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// ATDD Story 2.4 — X3 lockfile-parity (test-design-story-2-4.md Coverage Plan X3; R-011
// supply-chain ratchet mis-attribution). Design decision: 2.4 plans ZERO NEW runtime deps
// (the shell reuses 2.1/2.2/2.3 contracts + SDK-pinned packages only) ⇒ the frozen
// `pnpm-lock.yaml` must stay BYTE-IDENTICAL to the baseline. This arm pins the baseline
// hash and fails loudly if the lockfile drifts. The frozen install at ATDD kickoff was a
// no-op ("Already up to date") ⇒ byte-identical at baseline = GREEN (the guard only bites
// if a dep sneaks in). The 2026-08-17 jest-expo/SDK-57 exclusion-batch lapse is the standing
// watchpoint: any ratchet red must first prove byte-identical-on-baseline before attribution
// (2.3 R-008 rule carried verbatim) — this arm is that proof oracle. L1 static (fs + crypto
// only; no dep, no git shell-out — the baseline is pinned, so the arm runs without node_modules).

const REPO = join(import.meta.dirname, "../../../..");

// Pinned at ATDD (commit 8f218cb, the step-3 design baseline): sha256 of the frozen lockfile.
const BASELINE_LOCK_SHA256 = "ab483cc529d0cb85b18f4e29ddeddd21798d9e3c91f989d3912aaa2ef2aa7e6c";
const LOCKFILE = join(REPO, "pnpm-lock.yaml");

const lockBytes = readFileSync(LOCKFILE);
assert.ok(
	lockBytes.length > 0,
	"pnpm-lock.yaml: haystack non-empty guard (a zero-byte lockfile is a broken install, not a parity result)",
);
const currentSha256 = createHash("sha256").update(lockBytes).digest("hex");
console.log(
	`[X3-lockfile] pnpm-lock.yaml bytes ${lockBytes.length}; sha256 ${currentSha256} (baseline ${BASELINE_LOCK_SHA256})`,
);

test("X3-lockfile-parity: the frozen lockfile is BYTE-IDENTICAL to the baseline (zero new runtime deps — 2.4 changes no deps)", () => {
	assert.equal(
		currentSha256,
		BASELINE_LOCK_SHA256,
		`X3: pnpm-lock.yaml DRIFTS from the pinned baseline sha256 ${BASELINE_LOCK_SHA256} (got ${currentSha256}). 2.4 plans ZERO new runtime deps — a drift is a new/changed dep. Before attributing the ratchet red, PROVE it is byte-identical-on-baseline (the 2026-08-17 jest-expo/SDK-57 exclusion-batch lapse is the standing R-011 watchpoint; 2.3 R-008 rule): re-baseline the pinned hash only with that proof, never silently`,
	);
	console.log(
		"[X3-lockfile] lockfile byte-identical to the baseline commit — zero new dependencies (guard held)",
	);
});
