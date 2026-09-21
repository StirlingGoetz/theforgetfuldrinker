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

// 7.1 SANCTIONED RE-PIN (recorded; explicit reason — never a silent relaxation):
// Story 7.1 (FR-41; page-spec 5.1 State E) lands the ONE mandated loading state —
// the invoked setup button's spinner REPLACING its label while the proof/snapshot
// runs (pinned by 7.1-COMP-001 C01-4; section 2's ONLY loading state; a
// user-initiated operation, never an in-flight boot window). The guard's creep
// alarm keeps its full value: every OTHER app/ file must stay spinner-free, and
// settings.tsx is the single sanctioned carrier. The FR-1 "no boot spinner"
// intent is untouched — the boot composition gains no ActivityIndicator.
const SANCTIONED_SPINNER_FILES = ["settings.tsx"] as const;

test("B4-spinner-absence (GREEN GUARD): NO ActivityIndicator (import or JSX) in app/** non-test sources outside the sanctioned 7.1 State E spinner — FR-1 boot-window absolute", () => {
	const offenders: string[] = [];
	for (const f of files) {
		const text = readFileSync(f, "utf8");
		if (!text.includes("ActivityIndicator")) continue;
		const rel = f.substring(APP.length + 1);
		if ((SANCTIONED_SPINNER_FILES as readonly string[]).includes(rel)) continue;
		offenders.push(rel);
	}
	assert.deepEqual(
		offenders,
		[],
		`FR-1 violation (no boot/loading spinner creep): ActivityIndicator present in: ${offenders.join(", ")} — an in-flight boot spinner is the R-004 creep this guard alarms on (the sanctioned carrier is exactly: ${SANCTIONED_SPINNER_FILES.join(", ")})`,
	);
	console.log(
		`[B4-spinner] ActivityIndicator matches: sanctioned ${SANCTIONED_SPINNER_FILES.length} (settings.tsx State E) / 0 creep across ${files.length} files (guard held)`,
	);
});
