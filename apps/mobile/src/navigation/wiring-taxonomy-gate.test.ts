import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// ATDD Story 2.5 — AC2 Then (W1; Coverage Plan W1-ci-wiring). The D-25-6 gate must be
// named EXPLICITLY in the ci.yml Quality job (the 2.1/2.2 wiring lesson: auto-pick alone
// is not a contract) AND locally auto-picked by check-all.sh / test-integration.sh.
// NAMED RED at baseline: neither name nor harness exists yet — lands step 5 with the gate.

const REPO = join(import.meta.dirname, "../../../.."); // worktree root (this file: apps/mobile/src/navigation/)
const WORKFLOW_DIR = execFileSync(
	"bash",
	[
		"-c",
		'source "$1/scripts/tests/lib/workflow-location.sh"; workflow_definitions_dir "$1"',
		"workflow-location",
		REPO,
	],
	{ encoding: "utf8" },
).trim();
const WRAPPER_REL = "scripts/tests/test-check-taxonomy-version.sh";
const GATE_SH = "scripts/gates/check-taxonomy-version.sh";
const GATE_MJS = "scripts/gates/check-taxonomy-version.mjs";

function readDoc(rel: string): { text: string; lines: number } {
	const path = join(REPO, rel);
	assert.ok(
		existsSync(path),
		`W1 NAMED RED (precondition): ${rel} is ABSENT from the repo — cannot prove wiring over a missing file`,
	);
	const text = readFileSync(path, "utf8");
	assert.ok(text.length > 0, `W1: ${rel} haystack non-empty guard (three-guard #a)`);
	const lines = text.split("\n").length;
	console.log(`[${rel}] lines scanned: ${lines}`);
	return { text, lines };
}

test("W1-ci-wiring: ci.yml Quality job names the harness EXPLICITLY + local auto-pick verified by execution with counters", () => {
	// (a) The explicit-naming half — NAMED RED at baseline. Needle is a fixed gate name:
	// unique to this event, and the haystack is ONLY ci.yml (three-guard #b: no self-match).
	const { text } = readDoc(`${WORKFLOW_DIR}/ci.yml`);
	assert.ok(
		text.includes("check-taxonomy-version"),
		"W1 NAMED RED: .github/workflows/ci.yml does NOT name 'check-taxonomy-version' in the Quality job — the D-25-6 CI wiring lands step 5 (named explicitly, per the 2.1/2.2 lesson; never auto-pick-only)",
	);

	// (b) Structural auto-pick: both local loops glob scripts/tests/test-*.sh and our wrapper
	// matches that pattern with its executable bit set (the harness-existence regime is
	// proven by the EXECUTION half below, not by this structural check).
	const wrappers = readdirSync(join(REPO, "scripts/tests")).filter(
		(f) => f.startsWith("test-") && f.endsWith(".sh"),
	);
	assert.ok(
		wrappers.length > 0,
		"W1: zero test-*.sh wrappers found under scripts/tests — vacuous auto-pick target (no-false-green #2)",
	);
	assert.ok(
		existsSync(join(REPO, WRAPPER_REL)),
		`W1 NAMED RED: the ATDD wrapper ${WRAPPER_REL} is absent (this story authors it at step 4)`,
	);
	const st = statSync(join(REPO, WRAPPER_REL));
	assert.ok(
		(st.mode & 0o111) !== 0,
		"W1: the wrapper must carry its executable bit for the loops to run it",
	);
	console.log(
		`[W1] auto-pick corpus: test-*.sh wrappers = ${wrappers.length}; ours present + executable`,
	);

	// (c) Execution half — run OUR wrapper once and hold it to the no-false-green #1 contract:
	// pre-step-5 it must exit non-zero AND name the absent harness; post-step-5 it must pass.
	const regime =
		existsSync(join(REPO, GATE_SH)) || existsSync(join(REPO, GATE_MJS))
			? "harness-present"
			: "harness-absent";
	let rc = 0;
	let out = "";
	try {
		out = execFileSync("bash", [join(REPO, WRAPPER_REL)], { encoding: "utf8", timeout: 120_000 });
	} catch (e) {
		const err = e as { status?: number; stdout?: string; stderr?: string };
		rc = err.status ?? 1;
		out = `${err.stdout ?? ""}${err.stderr ?? ""}`;
	}
	if (regime === "harness-absent") {
		assert.notEqual(
			rc,
			0,
			`W1: the wrapper exited 0 while the D-25-6 harness is ABSENT — a silent pass over the named precondition (no-false-green #1 violation)`,
		);
		assert.ok(
			out.includes("ABSENT"),
			"W1: the wrapper's red output must NAME the absent harness ('...ABSENT' marker)",
		);
		console.log(
			`[W1] execution regime = ${regime}: wrapper exited rc=${rc} naming the absent D-25-6 harness (fail-loudly contract held)`,
		);
	} else {
		assert.equal(rc, 0, `W1: the wrapper FAILED with the harness present: ${out.slice(0, 300)}`);
		console.log(`[W1] execution regime = ${regime}: wrapper exited rc=0 (gate + cases green)`);
	}
});
