import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// ATDD Story 2.4 — AC1 S1 chrome placement boundary + S3 sole settings door
// (test-design-story-2-4.md §B pin + Coverage Plan S1-chrome-place, S3-settings-door
// static half). The chrome contract holds BY CONSTRUCTION: the project BottomBar +
// GlobalHeader are mounted IN THE (tabs) GROUP LAYOUT (visible on home-level pages
// only); home route files import NEITHER; drill-in route files import DrillInHeader
// exactly once and NO BottomBar/GlobalHeader (they live outside (tabs)); ⚙ is the
// SOLE settings door — exactly ONE /settings push site in app/** non-test sources
// (the two mandated contextual deep links are E4/E5 content, absent by design).
// L1 static import scan (fs-only). Three needle/guard disciplines per arm
// (loop manual §3 no-false-green #3): each arm proves its file present before any
// match (absence is a NAMED failure, never a vacuous pass); needles match IMPORT
// STATEMENTS (not comment/prose spans); per-file counts are printed.
// The 2.1 chrome is consumed, never re-invented (AD-8) — this arm guards the
// IMPORT SURFACE; the 2.1 RNTL suites guard the component behavior.
// RED at baseline 8f218cb: the five new route files are absent (named per arm)
// and the /settings push-site count is 0 (the door is not wired).

const APP = join(import.meta.dirname, "../../app");

function routeFile(rel: string): string {
	const abs = join(APP, rel);
	try {
		const text = readFileSync(abs, "utf8");
		assert.ok(text.length > 0, `${rel}: haystack non-empty guard`);
		return text;
	} catch {
		assert.fail(
			`route file ABSENT — the arm's scanning precondition is not met: app/${rel} (named per no-false-green #2: an arm whose target is empty is RED naming the emptiness, never a pass)`,
		);
		return "";
	}
}

/** Count import-statement occurrences of a named binding (comment/prose spans never match). */
function importCount(text: string, name: string): number {
	const re = new RegExp(
		`import\\s*(?:type\\s+)?\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from|import\\s+\\b${name}\\b\\s*from`,
		"g",
	);
	return (text.match(re) ?? []).length;
}

test("S1-chrome-place: the (tabs) GROUP LAYOUT imports BottomBar + GlobalHeader (mounted in the group)", () => {
	const text = routeFile("(tabs)/_layout.tsx");
	const bb = importCount(text, "BottomBar");
	const gh = importCount(text, "GlobalHeader");
	assert.ok(
		bb >= 1,
		`(tabs)/_layout.tsx: BottomBar import count ${bb} — the project bottom bar MUST be mounted in the group layout (chrome visibility by construction)`,
	);
	assert.ok(
		gh >= 1,
		`(tabs)/_layout.tsx: GlobalHeader import count ${gh} — the global header MUST be mounted in the group layout`,
	);
	console.log(
		`[S1-chrome-place] (tabs)/_layout.tsx: BottomBar imports=${bb}, GlobalHeader imports=${gh}`,
	);
});

for (const home of ["(tabs)/catalog.tsx", "(tabs)/palate.tsx"]) {
	test(`S1-chrome-place: home route ${home} imports NEITHER BottomBar nor GlobalHeader (they live in the group layout)`, () => {
		const text = routeFile(home);
		const bb = importCount(text, "BottomBar");
		const gh = importCount(text, "GlobalHeader");
		assert.equal(
			bb,
			0,
			`${home}: BottomBar import count ${bb} — home routes must NOT import the bottom bar (group-level chrome, visible by construction)`,
		);
		assert.equal(
			gh,
			0,
			`${home}: GlobalHeader import count ${gh} — home routes must NOT import the global header (group-level chrome)`,
		);
		console.log(
			`[S1-chrome-place] ${home}: BottomBar=${bb}, GlobalHeader=${gh} (0 by construction)`,
		);
	});
}

for (const drill of ["log/new.tsx", "entry/[id].tsx", "settings.tsx"]) {
	test(`S1-chrome-place: drill-in ${drill} imports DrillInHeader exactly once and NO BottomBar/GlobalHeader`, () => {
		const text = routeFile(drill);
		const dih = importCount(text, "DrillInHeader");
		const bb = importCount(text, "BottomBar");
		const gh = importCount(text, "GlobalHeader");
		assert.equal(
			dih,
			1,
			`${drill}: DrillInHeader import count ${dih} — each drill-in carries EXACTLY ONE back-only drill-in header (2.1 reuse)`,
		);
		assert.equal(
			bb,
			0,
			`${drill}: BottomBar import count ${bb} — drill-ins hide the bottom bar by living OUTSIDE (tabs)`,
		);
		assert.equal(
			gh,
			0,
			`${drill}: GlobalHeader import count ${gh} — drill-ins show no global header (back-only exit)`,
		);
		console.log(
			`[S1-chrome-place] ${drill}: DrillInHeader=${dih}, BottomBar=${bb}, GlobalHeader=${gh}`,
		);
	});
}

test("S3-settings-door static: EXACTLY ONE /settings push site in app/** non-test sources (⚙ sole door)", () => {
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
	console.log(`[S3-settings-door] app/ non-test files scanned: ${files.length}`);
	assert.ok(
		files.length > 0,
		"S3 corpus empty — the sole-door count is vacuous (named emptiness, never a pass)",
	);
	const pushRe = /push\s*\(\s*(["'`])\/settings\1/;
	let sites = 0;
	const siteFiles: string[] = [];
	for (const f of files) {
		const n = readFileSync(f, "utf8")
			.split("\n")
			.filter((l) => pushRe.test(l)).length;
		if (n > 0) siteFiles.push(`${f.substring(APP.length + 1)}×${n}`);
		sites += n;
	}
	assert.equal(
		sites,
		1,
		`⚙ sole settings door: /settings push sites = ${sites} (exactly 1 required — the ⚙ action wiring; sites: ${siteFiles.join(", ") || "none"}) — 0 = the door is unwired (baseline state); >1 = a second navigation-chrome settings door (forbidden: the contextual links are E4/E5 content, never chrome)`,
	);
});
