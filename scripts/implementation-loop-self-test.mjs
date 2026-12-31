#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const suites = [
	"scripts/tests/implementation-loop-serial-review.test.mjs",
	"scripts/tests/implementation-loop-release-review-discovery.test.mjs",
	"scripts/tests/implementation-loop.test.mjs",
	"scripts/tests/implementation-loop-supersede.test.mjs",
	"scripts/tests/implementation-loop-limits.test.mjs",
	// The preflight suite is split by validator subject (registry H5/M3/M4); the
	// shared fixture module (implementation-loop-preflight-fixtures.mjs) is not a
	// suite and is never listed here, but it is fingerprinted dynamically.
	"scripts/tests/implementation-loop-preflight.test.mjs",
	"scripts/tests/implementation-loop-preflight-native.test.mjs",
	"scripts/tests/implementation-loop-preflight-runtime.test.mjs",
	"scripts/tests/implementation-loop-preflight-catalog.test.mjs",
	"scripts/tests/implementation-loop-preflight-readiness.test.mjs",
	"scripts/tests/implementation-loop-synthetic-aliases.atdd.test.mjs",
	"scripts/tests/codex-loop-catalog.test.mjs",
	"scripts/tests/codex-loop-stdio.test.mjs",
	"scripts/tests/codex-loop-launch.test.mjs",
];
// The native reporter is authoritative; a skipped or empty required suite fails.
let total = 0;
for (const suite of suites) {
	const result = spawnSync(process.execPath, ["--test", "--test-reporter=tap", suite], {
		encoding: "utf8",
		timeout: 180000,
		maxBuffer: 16 * 1024 * 1024,
	});
	const output = (result.stdout || "") + (result.stderr || "");
	const count = (name) => {
		const matches = [...output.matchAll(new RegExp(`^# ${name} (\\d+)$`, "gm"))];
		return matches.length === 1 ? Number(matches[0][1]) : NaN;
	};
	if (
		result.status !== 0 ||
		!(count("tests") > 0) ||
		count("pass") !== count("tests") ||
		count("fail") !== 0 ||
		count("cancelled") !== 0 ||
		count("skipped") !== 0 ||
		count("todo") !== 0
	) {
		process.stdout.write(output);
		if (result.error) console.error(`FAIL ${suite}: ${result.error.code}: ${result.error.message}`);
		console.error(`FAIL required suite ${suite}: incomplete or nonpassing execution`);
		process.exit(1);
	}
	total += count("tests");
	console.log(`PASS ${suite}: ${count("tests")} tests, zero skipped`);
}
console.log(`# tests ${total}\n# pass ${total}\n# fail 0\n# skipped 0\n# suites ${suites.length}`);
