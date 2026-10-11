import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// ATDD Story 2.4 — AC3 M5 consumer repoints (test-design-story-2-4.md §I;
// Coverage Plan M5-consumers-repoint). The 1.4 placeholder flow's CONSUMERS are
// re-pointed at the real shell flow (this story, step 5 owns the edits; this arm
// is the step-4 honesty needle):
//   scripts/e2e/run-android-smoke.sh — the hardcoded placeholder flow path must be
//     GONE and the new flow name PRESENT;
//   .github/workflows/mobile-e2e.yml — job/step text no longer "placeholder smoke";
//     the additive shell-cold-start L3 step (the 2.3 pattern: names the new script,
//     continue-on-error until the 6a CI-runtime hardening) is PRESENT; the `on:`
//     trigger block stays workflow_dispatch + schedule ONLY (never PR-gated —
//     structural green guard at baseline, the E2E-economics DR pin).
// L1 static needles (fs-only). Haystack-present guards + line counters per arm.
// RED at baseline 8f218cb (all needles point at the post-implementation state).

const REPO = join(import.meta.dirname, "../../../..");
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

function readRepo(rel: string): { text: string; lines: number } {
	const text = readFileSync(join(REPO, rel), "utf8");
	assert.ok(text.length > 0, `${rel}: haystack non-empty guard`);
	const lines = text.split("\n").length;
	console.log(`[${rel}] lines scanned: ${lines}`);
	return { text, lines };
}

// F079 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("smoke/e2e wiring consumers (M5)", () => {
	test("M5-smoke-runner: run-android-smoke.sh no longer references the placeholder flow (re-point pending — step 5)", () => {
		const { text } = readRepo("scripts/e2e/run-android-smoke.sh");
		assert.ok(
			!text.includes(".maestro/placeholder-smoke.yaml"),
			"run-android-smoke.sh STILL references .maestro/placeholder-smoke.yaml — the AC3 re-point to the real shell flow is pending (step 5 owns the edit; the placeholder deletion with it)",
		);
	});

	test("M5-smoke-runner: run-android-smoke.sh targets the real shell flow (.maestro/shell-smoke.yaml, TD-5 pinned name)", () => {
		const { text } = readRepo("scripts/e2e/run-android-smoke.sh");
		assert.ok(
			text.includes("shell-smoke.yaml"),
			"run-android-smoke.sh does not reference .maestro/shell-smoke.yaml — the real flow (TD-5 pinned name) is not yet the runner's target",
		);
	});

	test("M5-mobile-e2e: job/step text no longer 'placeholder smoke'", () => {
		const { text } = readRepo(`${WORKFLOW_DIR}/mobile-e2e.yml`);
		assert.ok(
			!text.includes("placeholder smoke"),
			"mobile-e2e.yml still carries the 'placeholder smoke' job/step naming — the workflow text must track the real shell flow (step 5 owns the edit)",
		);
	});

	test("M5-mobile-e2e: the additive shell-cold-start L3 step is present (2.3 pattern: script named + continue-on-error)", () => {
		const { text } = readRepo(`${WORKFLOW_DIR}/mobile-e2e.yml`);
		assert.ok(
			text.includes("run-shell-cold-start-arms.sh"),
			"mobile-e2e.yml: the additive shell-cold-start L3 step (scripts/e2e/run-shell-cold-start-arms.sh) is absent — the 2.3-pattern step is pending (step 5 owns the wiring)",
		);
		assert.ok(
			text.includes("continue-on-error"),
			"mobile-e2e.yml: continue-on-error missing — the L3 steps stay signal-visible while the CI runtime is 6a hardening (never a green-by-absence)",
		);
	});

	test("M5-mobile-e2e structural (GREEN GUARD): the on: trigger block is workflow_dispatch + schedule ONLY — never PR-gated (E2E-economics DR)", () => {
		const { text } = readRepo(`${WORKFLOW_DIR}/mobile-e2e.yml`);
		assert.ok(text.includes("workflow_dispatch"), "on: block must keep workflow_dispatch (guard)");
		assert.ok(text.includes("schedule"), "on: block must keep the weekly schedule (guard)");
		assert.ok(
			!text.includes("pull_request"),
			"mobile-e2e.yml references a pull_request trigger — the e2e workflow is NEVER PR-gated (the E2E-economics DR; the PR-gated honesty control is the static tripwire until 2.6)",
		);
		console.log("[M5-structural] trigger block = dispatch + schedule only (guard held)");
	});
});
