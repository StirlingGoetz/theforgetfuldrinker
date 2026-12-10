import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// ATDD Story 2.4 — AC1 S1 route seed + negative route set (test-design-story-2-4.md
// §B; Coverage Plan S1-route-set). The app/ block materializes as EXACTLY the
// Structural-Seed table — no route file beyond the seed (the edit/share entries
// are E4, NOT seeded here; a stray route file is a seed violation, not a surprise).
// L1 static census (fs-only; runs without node_modules). Non-vacuous: the corpus
// counter (files seen) is printed before every assertion; an empty corpus would
// RED naming the emptiness (never a vacuous pass).
// RED at baseline 8f218cb: app/ carries ONLY _layout.tsx + index.tsx — the six new
// seed paths are each NAMED in the failure.

const APP = join(import.meta.dirname, "../../app");

/** Recursively collect route source files under app/ as relative posix paths.
 * Step-5 refinement (same era rule as the ATDD Fix #4 tripwire detector):
 * co-located *.test.* suites are TEST SCAFFOLDING, not routes — the census
 * scans production route sources only (production route files can never match
 * *.test.* under the repo's lane-discovery conventions, so the catch cannot be
 * evaded). */
function census(dir: string, base: string, out: string[]): void {
	for (const name of readdirSync(dir)) {
		const abs = join(dir, name);
		const rel = base === "" ? name : `${base}/${name}`;
		const st = statSync(abs);
		if (st.isDirectory()) {
			census(abs, rel, out);
		} else if (/\.(tsx|ts|jsx|js)$/.test(name) && !/\.test\.(tsx|ts|jsx|js)$/.test(name)) {
			out.push(rel);
		}
	}
}

// The exact-set pin is the Structural-Seed table. Story 3.2's UX-DR9
// page-local picker joined temporarily at Story 3.2 implementation time and was
// relocated out of the scanned app/ route surface to `src/log/` by remediation
// wave 1 (CR-3.2-01): expo-router registers every nested production file under
// app/ as a route, so page-local production modules live under src/ — the census
// here returns to the pinned seed set (placement re-pinned in
// picker-extraction.atdd).
// 4.6 re-pin (explicit reason): Story 4.6 IS the E4 story the 2.4 negative arm
// deferred the edit/share routes to — the two handoff-destination stubs join
// the seed table at their AD-13 paths (`entry/[id]/edit.tsx`, `share.tsx`,
// Task 3; 4.7/E6 own their bodies).
// INF01/R5 re-pin: the authorized offline privacy policy adds ONLY privacy.tsx;
// preserve the ten prior paths and both missing/unexpected route comparisons.
// App notice delivery re-pin (2026-12-10): the in-app third-party notice adds
// ONLY notices.tsx; every prior path and both comparisons stay exact.
const expected = [
	"_layout.tsx",
	"index.tsx",
	"(tabs)/_layout.tsx",
	"(tabs)/catalog.tsx",
	"(tabs)/palate.tsx",
	"log/new.tsx",
	"entry/[id].tsx",
	"entry/[id]/edit.tsx",
	"entry/[id]/share.tsx",
	"settings.tsx",
	"privacy.tsx",
	"notices.tsx",
];

const actual: string[] = [];
census(APP, "", actual);
console.log(
	`[S1-route-set] census: files seen: ${actual.length} (expected: ${expected.length}) — corpus non-empty guard: ${actual.length > 0 ? "present" : "EMPTY (RED: app/ corpus is empty — every seed path below is missing)"}`,
);
assert.ok(
	actual.length > 0,
	"app/ census is EMPTY — the route-corpus arms below are vacuous without it (named emptiness, never a pass)",
);

test("S1-route-set: app/ file set is EXACTLY the Structural-Seed table (12 files, exact paths; R5 privacy + app notice additions only)", () => {
	const missing = expected.filter((p) => !actual.includes(p));
	const unexpected = actual.filter((p) => !expected.includes(p));
	assert.deepEqual(
		missing,
		[],
		`seed route files MISSING (named in full): ${missing.join(", ") || "none"}`,
	);
	assert.deepEqual(
		unexpected,
		[],
		`route files beyond the seed (named in full — the seed table is exact): ${unexpected.join(", ") || "none"}`,
	);
});

test("S1-route-set negative (4.6 re-pin — Story 4.6 IS the E4 story that seeds the edit/share handoff destinations): the two stub routes exist at their exact AD-13 paths and no OTHER stray route files exist", () => {
	// 4.6 re-pin (explicit reason): the 2.4-era premise "edit/share NOT seeded
	// (E4-owned)" is superseded by this story's Task 3 — the stubs are seeded
	// (the exact-set arm above pins them). The negative arm keeps its value:
	// no route file beyond the seeded table may exist (a stray edit/share
	// SIBLING — e.g. app/share.tsx or entry/share/… — is still a violation).
	const seeded = ["entry/[id]/edit.tsx", "entry/[id]/share.tsx"];
	for (const p of seeded) {
		assert.ok(
			actual.includes(p),
			`4.6 handoff stub route MISSING from app/: ${p} (Task 3's AD-13 path)`,
		);
	}
	const stray = actual.filter(
		(p) => /(^|\/)(edit|share)(\.tsx|\/).*$/.test(p) && !seeded.includes(p),
	);
	assert.deepEqual(
		stray,
		[],
		`stray route files beyond the 4.6 seeded stubs (named in full): ${stray.join(", ") || "none"}`,
	);
	console.log(`[S1-route-set] names scanned for stray entries: ${actual.length}`);
});
