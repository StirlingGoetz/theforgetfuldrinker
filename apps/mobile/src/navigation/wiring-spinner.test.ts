import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// ATDD Story 2.4 — AC2/NFR-4 B4 spinner-absence (test-design-story-2-4.md;
// Coverage Plan B4-spinner-absence). FR-1 is ABSOLUTE: no spinner anywhere in the
// app — including the in-flight boot window (milliseconds in reality, so a visual
// ActivityIndicator slips past humans; R-004). THE arm: NO `ActivityIndicator`
// (import or JSX) in app/** non-test TS/TSX — zero matches.
// HONEST GREEN GUARD at baseline 8f218cb (classified per the design's
// green-guard convention, 2.3 precedent): the baseline app/ (scaffold pair) is
// already clean — its value is catching the creep when DEV wires the boot
// composition (a "harmless" spinner while initStore() resolves is the exact
// FR-1 violation this alarms on). The O2 flow cold-open is the indirect NATIVE
// check (host evidence, L3); this needle is the structural drift alarm.
// Non-vacuity: the corpus counter (files scanned) must be > 0 — an empty corpus
// would make the zero-match arm vacuous; the guard fires first.

const APP = join(import.meta.dirname, "../../app");

const files: string[] = [];
const walk = (dir: string) => {
	for (const name of readdirSync(dir)) {
		const abs = join(dir, name);
		if (statSync(abs).isDirectory()) {
			walk(abs);
		} else if (/\.(tsx|ts)$/.test(name) && !/\.test\.(tsx|ts)$/.test(name)) {
			files.push(abs);
		}
	}
};
walk(APP);

console.log(`[B4-spinner] app/ non-test corpus: files scanned: ${files.length}`);
assert.ok(
	files.length > 0,
	"app/ non-test corpus is EMPTY — the zero-spinner arm is vacuous without a corpus (named emptiness, never a pass)",
);

test("B4-spinner-absence (GREEN GUARD): NO ActivityIndicator (import or JSX) in app/** non-test sources — FR-1 absolute", () => {
	const offenders: string[] = [];
	for (const f of files) {
		const text = readFileSync(f, "utf8");
		if (text.includes("ActivityIndicator")) {
			offenders.push(f.substring(APP.length + 1));
		}
	}
	assert.deepEqual(
		offenders,
		[],
		`FR-1 violation (no spinner ANYWHERE): ActivityIndicator present in: ${offenders.join(", ")} — an in-flight boot spinner is the R-004 creep this guard alarms on`,
	);
	console.log(
		`[B4-spinner] ActivityIndicator matches: 0 across ${files.length} files (guard held — the in-flight window may never gain a spinner)`,
	);
});
