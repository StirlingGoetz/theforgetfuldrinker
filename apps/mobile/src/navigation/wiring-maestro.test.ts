import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";

// ATDD Story 2.4 — AC3 M1 flow-exists + M2 placeholder-deleted (test-design-story-2-4.md
// §H flow contract, §J/TD-5 pinned name; Coverage Plan M1/M2). L1 static (fs-only; runs
// without node_modules). No-new-deps: the flow is read as plain text (needle checks +
// step-shape census), no YAML parser dependency.
//   M1 (RED at baseline): `.maestro/shell-smoke.yaml` (TD-5 pinned name, the AC3 real
//       flow) does NOT exist yet — it is DEV's step-5 artifact. The arm names the absent
//       flow; post-DEV it parses to a `com.forgetfuldrinker` Maestro flow carrying the §H
//       step shapes (launchApp / label asserts / ＋ tap / log-new assert / back / tab pair
//       / ⚙ settings / back) with counters (steps seen > 0, contract strings matched > 0).
//   M2 (RED at baseline): `.maestro/placeholder-smoke.yaml` is STILL PRESENT — AC3 requires
//       DELETION, not an in-place swap (an in-place swap would keep the placeholder name in
//       the gate's excluded-from-real-flow set and TRIP the tripwire; R-008). The arm asserts
//       absence over a NON-EMPTY `.maestro/` corpus (never a vacuous pass over an empty dir).
// Counters printed for vacuity visibility (loop §3 no-false-green #2).

const REPO = join(import.meta.dirname, "../../../..");
const MAESTRO = join(REPO, ".maestro");

const flowYamls = existsSync(MAESTRO)
	? readdirSync(MAESTRO).filter((f) => f.endsWith(".yaml"))
	: [];
console.log(
	`[maestro] .maestro/ corpus: ${flowYamls.length} flow file(s) — ${flowYamls.join(", ") || "EMPTY"}`,
);
assert.ok(
	flowYamls.length > 0,
	".maestro/ corpus is EMPTY — the M1/M2 flow arms below are vacuous without a flow file (named emptiness, never a pass)",
);

const FLOW = "shell-smoke.yaml"; // TD-5 pinned name (the AC3 real shell flow)
const PLACEHOLDER = "placeholder-smoke.yaml";

const flowPath = join(MAESTRO, FLOW);
const flow = existsSync(flowPath) ? readFileSync(flowPath, "utf8") : null;

test("M1-flow-exists: .maestro/shell-smoke.yaml exists, is a com.forgetfuldrinker Maestro flow, and carries the §H step shapes", () => {
	const rel = relative(REPO, flowPath);
	assert.ok(
		flow !== null,
		`M1: ${rel} ABSENT (the AC3 real shell flow is DEV's step-5 artifact) — the named ATDD red; post-DEV this parses as a com.forgetfuldrinker Maestro flow`,
	);
	assert.ok(
		/[Bb]undle ?id|appId:\s*["']?com\.forgetfuldrinker/.test(flow),
		`M1: ${rel} must declare appId com.forgetfuldrinker`,
	);
	const stepsSeen = (flow.match(/^-\s+\S/gm) ?? []).length;
	assert.ok(
		stepsSeen > 0,
		`M1: ${rel} step census EMPTY (a flow that runs zero steps is vacuous — named emptiness)`,
	);
	const shapeNeedles = ["launchApp", "assertVisible", "tapOn"];
	const shapesPresent = shapeNeedles.filter((n) => flow.includes(n));
	assert.equal(
		shapesPresent.length,
		shapeNeedles.length,
		`${rel} missing required step shapes: ${shapeNeedles.filter((n) => !flow.includes(n)).join(", ")}`,
	);
	const contractStrings = ["Catalog", "Palate", "Log a pour", "Settings"].filter((s) =>
		flow.includes(s),
	);
	assert.ok(
		contractStrings.length > 0,
		`${rel} matches ZERO §C contract strings (the flow copy is not single-sourced — the M4 extractor bites post-DEV)`,
	);
	console.log(
		`[M1] ${rel}: steps seen ${stepsSeen}; step-shapes ${shapesPresent.join(",")}; contract strings matched ${contractStrings.length}/${contractStrings.length ? "Catalog,Palate,Log a pour,Settings" : 4}`,
	);
});

test("M2-placeholder-deleted: .maestro/placeholder-smoke.yaml is ABSENT (AC3: deletion, not an in-place swap — R-008)", () => {
	const rel = relative(REPO, join(MAESTRO, PLACEHOLDER));
	assert.ok(
		!existsSync(join(MAESTRO, PLACEHOLDER)),
		`M2: ${rel} STILL PRESENT at baseline — AC3 requires the placeholder flow be DELETED (an in-place edit keeps its name in the gate's excluded-from-real-flow set and TRIPs the tripwire); DEV deletes it in step 5`,
	);
	console.log(
		`[M2] ${rel} absent (placeholder deleted — the tripwire's real-routes branch can now go green)`,
	);
});
