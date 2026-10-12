import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
} from "node:fs";
import { tmpdir } from "node:os";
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
// H3/F011: the required implementation lives in scripts/gates/lib (the wrapper+lib gate
// shape); the previously recorded scripts/gates/check-taxonomy-version.mjs path never
// existed, which let a deleted gate flip this test into an "absent" regime that PASSES.
const GATE_MJS = "scripts/gates/lib/check-taxonomy-version.mjs";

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

	// (c) H3/F011 — REQUIRED harness existence is UNCONDITIONAL: a missing wrapper, gate,
	// or required implementation FAILS this wiring test. There is no production-presence-
	// selected success criterion; absence never re-selects the expected outcome.
	assert.ok(
		existsSync(join(REPO, WRAPPER_REL)),
		`W1: the ATDD wrapper ${WRAPPER_REL} is REQUIRED — its absence fails this wiring test (never a regime-selected pass)`,
	);
	assert.ok(
		existsSync(join(REPO, GATE_SH)),
		`W1: the gate wrapper ${GATE_SH} is REQUIRED — a deleted gate harness must fail CI wiring, never pass it`,
	);
	assert.ok(
		existsSync(join(REPO, GATE_MJS)),
		`W1: the required gate implementation ${GATE_MJS} is REQUIRED — a deleted implementation must fail CI wiring, never pass it`,
	);

	// (d) Execution half — the live wrapper must pass and name its gate (no-false-green #1:
	// a green run must evidence WHAT passed, never a bare exit 0).
	let rc = 1;
	let out = "";
	try {
		out = execFileSync("bash", [join(REPO, WRAPPER_REL)], {
			encoding: "utf8",
			timeout: 120_000,
		});
		rc = 0;
	} catch (e) {
		const err = e as { status?: number; stdout?: string; stderr?: string };
		rc = err.status ?? 1;
		out = `${err.stdout ?? ""}${err.stderr ?? ""}`;
	}
	assert.equal(
		rc,
		0,
		`W1: the wrapper FAILED with the required harness present — the live gate/G1–G7 matrix is broken (never regime-selected): ${out.slice(0, 300)}`,
	);
	assert.ok(
		out.includes("PASS [check-taxonomy-version gate (D-25-6; G1–G7)]"),
		"W1: the wrapper's green output must NAME the passing gate (the existing non-vacuous pass line for the D-25-6 matrix)",
	);
	console.log("[W1] execution: wrapper exited rc=0 naming the D-25-6 gate (G1–G7 green)");

	// (e) Live counters — run the gate itself once over the real repo root and require its
	// existing per-artifact + summary counters (positive, non-vacuous evidence the live
	// artifacts/actually got checked — a silent gate must never pass the wiring test).
	let gateRc = 1;
	let gateOut = "";
	try {
		gateOut = execFileSync("bash", [join(REPO, GATE_SH), REPO], {
			encoding: "utf8",
			timeout: 120_000,
		});
		gateRc = 0;
	} catch (e) {
		const err = e as { status?: number; stdout?: string; stderr?: string };
		gateRc = err.status ?? 1;
		gateOut = `${err.stdout ?? ""}${err.stderr ?? ""}`;
	}
	assert.equal(
		gateRc,
		0,
		`W1: the live gate FAILED over the real repo root (the bundled taxonomy data is drifting): ${gateOut.slice(0, 300)}`,
	);
	for (const artifact of ["distilleries", "flavorLexicon", "originOptions"]) {
		const artifactCounterLine = gateOut
			.split("\n")
			.some((line) => line.includes(`] ${artifact}:`) && line.includes("sha=match"));
		assert.ok(
			artifactCounterLine,
			`W1: the live gate's counters must evidence artifact '${artifact}' was checked and matched (a per-artifact sha=match line)`,
		);
	}
	assert.ok(
		gateOut.includes("PASS — 0 violations, artifacts checked = 3"),
		"W1: the live gate's summary counter must be the existing non-vacuous form 'PASS — 0 violations, artifacts checked = 3'",
	);
	console.log(`[W1] live gate counters: ${gateOut.split("\n").at(-2) ?? ""}`);

	// (f) Absent-diagnostic fixture — the wrapper's fail-loudly contract (absent gate ⇒
	// non-zero exit NAMING the absence) stays proven ONLY on a deliberately broken
	// isolated mirror under a temp dir; the live repository never treats absence as a
	// legal regime for this wiring test.
	const mirror = mkdtempSync(join(tmpdir(), "w1-taxonomy-absent-"));
	try {
		mkdirSync(join(mirror, "scripts/tests/lib"), { recursive: true });
		cpSync(
			join(REPO, "scripts/tests/test-check-taxonomy-version.sh"),
			join(mirror, "scripts/tests/test-check-taxonomy-version.sh"),
		);
		cpSync(join(REPO, "scripts/tests/lib/expect.sh"), join(mirror, "scripts/tests/lib/expect.sh"));
		let absentRc = 0;
		let absentOut = "";
		try {
			absentOut = execFileSync(
				"bash",
				[join(mirror, "scripts/tests/test-check-taxonomy-version.sh")],
				{ encoding: "utf8", timeout: 120_000 },
			);
		} catch (e) {
			const err = e as { status?: number; stdout?: string; stderr?: string };
			absentRc = err.status ?? 1;
			absentOut = `${err.stdout ?? ""}${err.stderr ?? ""}`;
		}
		assert.notEqual(
			absentRc,
			0,
			"W1 fixture: the wrapper exited 0 while the D-25-6 harness is ABSENT in the isolated mirror — a silent pass over the absence contract (no-false-green #1 violation)",
		);
		assert.ok(
			absentOut.includes("ABSENT"),
			"W1 fixture: the wrapper's red output must NAME the absent harness ('ABSENT' marker) — the fail-loudly contract",
		);
		console.log(
			`[W1] absent-diagnostic fixture: wrapper exited rc=${absentRc} naming the absent harness (fail-loudly contract holds on the isolated mirror)`,
		);
	} finally {
		rmSync(mirror, { recursive: true, force: true });
	}
});
