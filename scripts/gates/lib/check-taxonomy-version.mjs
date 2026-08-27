// Story 2.5 AC2 Then (D-25-6; test-design-story-2-5.md §H) — the version-integrity gate.
// Contract (pinned by scripts/tests/test-check-taxonomy-version.sh, G1–G4):
//   <root> mode: scan <root>/apps/mobile/src/assets/data/ for the three artifacts. Fingerprint
//     = sha256 of the committed file bytes (strictest — ANY byte change under an unchanged
//     version is RED; no normalization ambiguity). Each artifact's declared `version` must have
//     a baseline row in <same dir>/taxonomy-baseline.json shaped { "<artifact>": { "<version>": "<sha256>" } }:
//       - hash mismatch under the declared version ⇒ non-zero exit + a "VIOLATION" line naming
//         BOTH the artifact AND its version (G1);
//       - declared version ABSENT from the baseline — incl. an empty/missing baseline file ⇒
//         NON-ZERO exit NAMING THE VACUITY, never green (no-false-green #2; G3 greps 'baseline').
//     Stale rows for UNDECLARED versions are legal history (G2 carries some and must pass).
//   --selftest mode: the gate's OWN planted-drift pair + legal pair over a temp tree — drift MUST
//     bite, legal MUST pass; exit 0 only if both hold (anti-rot for the rot guard; G4 greps 'selftest').
// Artifact file lookup is dual-spelling by design: the shipped repo artifacts use hyphenated names
// (flavor-lexicon.json / origin-options.json — AC1 verbatim) while the self-contained gate fixtures
// mirror camelCase baseline keys (flavorLexicon.json / originOptions.json); ONE contract serves both.
// Invariants (docs/monorepo.md §Hygiene gates): optional [target-root]; a missing target root is an
// OPERATIONAL error (exit 2), never a finding; VIOLATION: per offender; non-zero exit; non-vacuous
// counters printed in every regime. Stdlib only (node:crypto/fs/path/os).

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DATA_REL = "apps/mobile/src/assets/data";

/** Baseline key → candidate file spellings (camelCase first — the fixture mirror; hyphenated — the shipped repo). */
const ARTIFACTS = [
	["distilleries", ["distilleries.json"]],
	["flavorLexicon", ["flavor-lexicon.json", "flavorLexicon.json"]],
	["originOptions", ["origin-options.json", "originOptions.json"]],
];

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

/**
 * Core check over one data dir. Pure with respect to the process: returns findings, never exits.
 * @returns {{ failures: string[], counters: string[] }}
 */
function checkDataDir(dataDir) {
	const failures = [];
	const counters = [];
	const baselinePath = join(dataDir, "taxonomy-baseline.json");

	let baseline = {};
	let baselineState = "present"; // present | missing | empty | unparseable
	if (!existsSync(baselinePath)) {
		baselineState = "missing";
	} else {
		try {
			const parsed = JSON.parse(readFileSync(baselinePath, "utf8"));
			if (
				typeof parsed !== "object" ||
				parsed === null ||
				Array.isArray(parsed) ||
				Object.keys(parsed).length === 0
			) {
				baselineState = "empty";
			} else {
				baseline = parsed;
			}
		} catch {
			baselineState = "unparseable";
		}
	}

	for (const [key, candidates] of ARTIFACTS) {
		const file = candidates.find((c) => existsSync(join(dataDir, c)));
		if (!file) {
			failures.push(
				`VIOLATION: ${key}: artifact file ABSENT from the data dir — a missing corpus is vacuity, never green`,
			);
			counters.push(
				`[check-taxonomy-version] ${key}: file=ABSENT bytes=- baseline-row=n/a (data-dir scan)`,
			);
			continue;
		}
		const bytes = readFileSync(join(dataDir, file));
		let doc;
		try {
			doc = JSON.parse(bytes.toString("utf8"));
		} catch (e) {
			failures.push(`VIOLATION: ${key}: artifact is not valid JSON (${String(e).slice(0, 120)})`);
			counters.push(
				`[check-taxonomy-version] ${key}: file=${file} bytes=${bytes.length} baseline-row=n/a (unparseable)`,
			);
			continue;
		}
		const version =
			doc && typeof doc.version === "number" && Number.isInteger(doc.version) ? doc.version : null;
		if (version === null) {
			failures.push(
				`VIOLATION: ${key}: artifact carries no declared integer version — the baseline contract cannot anchor`,
			);
			counters.push(
				`[check-taxonomy-version] ${key}: file=${file} bytes=${bytes.length} version=ABSENT`,
			);
			continue;
		}
		const actual = sha256(bytes);
		const rowFor = (artifact) => {
			const perVersion = baseline[artifact];
			if (typeof perVersion !== "object" || perVersion === null) return undefined;
			return perVersion[String(version)];
		};
		let expected;
		if (baselineState !== "present") {
			failures.push(
				`VIOLATION: ${key} v${version}: taxonomy-baseline.json is ${baselineState} — the declared version has NO baseline row ` +
					`(a legitimate bump lands its baseline row in the SAME change; empty/missing baselines never pass green)`,
			);
			counters.push(
				`[check-taxonomy-version] ${key}: file=${file} bytes=${bytes.length} version=${version} baseline-row=ABSENT (${baselineState})`,
			);
			continue;
		}
		if (!(key in baseline)) {
			failures.push(
				`VIOLATION: ${key} v${version}: artifact key ABSENT from taxonomy-baseline.json — declared version has no baseline row (vacuity, never green)`,
			);
			counters.push(
				`[check-taxonomy-version] ${key}: file=${file} bytes=${bytes.length} version=${version} baseline-row=ABSENT (no key)`,
			);
			continue;
		}
		expected = rowFor(key);
		if (typeof expected !== "string") {
			failures.push(
				`VIOLATION: ${key} v${version}: declared version ABSENT from the taxonomy-baseline.json rows — bump the baseline in the same change (vacuity, never green)`,
			);
			counters.push(
				`[check-taxonomy-version] ${key}: file=${file} bytes=${bytes.length} version=${version} baseline-row=ABSENT`,
			);
			continue;
		}
		if (expected !== actual) {
			failures.push(
				`VIOLATION: ${key} v${version}: content fingerprint drift — declared version unchanged but the committed bytes differ ` +
					`(baseline ${expected.slice(0, 12)}… ≠ actual ${actual.slice(0, 12)}…); bump the version AND its baseline row in the same change`,
			);
			counters.push(
				`[check-taxonomy-version] ${key}: file=${file} bytes=${bytes.length} version=${version} sha=MISMATCH`,
			);
		} else {
			counters.push(
				`[check-taxonomy-version] ${key}: file=${file} bytes=${bytes.length} version=${version} baseline-row=present sha=match`,
			);
		}
	}
	return { failures, counters };
}

function runSelftest() {
	const root = mkdtempSync(join(tmpdir(), "check-taxonomy-version-selftest-"));
	try {
		const dataDir = join(root, DATA_REL);
		mkdirSync(dataDir, { recursive: true });
		const docs = {
			distilleries: JSON.stringify({
				version: 1,
				distilleries: [{ name: "SELFTEST One", types: ["scotch"] }],
			}),
			flavorLexicon: JSON.stringify({
				version: 1,
				tags: [{ id: "s1", label: "Smoke", family: "Smoke & Earth" }],
			}),
			originOptions: JSON.stringify({
				version: 1,
				types: { scotch: { kind: "region", options: [{ name: "Islay" }] } },
			}),
		};
		const files = {
			distilleries: "distilleries.json",
			flavorLexicon: "flavor-lexicon.json",
			originOptions: "origin-options.json",
		};
		for (const key of Object.keys(docs)) writeFileSync(join(dataDir, files[key]), docs[key]);

		// Phase 1 — legal pair: baseline rows = sha256 of the exact bytes ⇒ must pass.
		const baselineLegal = {};
		for (const key of Object.keys(docs)) {
			baselineLegal[key] = { 1: sha256(Buffer.from(docs[key])) };
		}
		writeFileSync(join(dataDir, "taxonomy-baseline.json"), JSON.stringify(baselineLegal));
		const legal = checkDataDir(dataDir);

		// Phase 2 — planted drift: distilleries bytes change under the SAME declared v1 ⇒ MUST bite.
		docs.distilleries = JSON.stringify({
			version: 1,
			distilleries: [{ name: "SELFTEST ONE-DRIFTED", types: ["scotch"] }],
		});
		writeFileSync(join(dataDir, files.distilleries), docs.distilleries);
		const drifted = checkDataDir(dataDir);

		const legalOk = legal.failures.length === 0;
		const driftLine = drifted.failures.find(
			(l) => l.includes("VIOLATION") && l.includes("distilleries") && l.includes("v1"),
		);
		const driftOk = typeof driftLine === "string";
		for (const c of [...legal.counters, ...drifted.counters]) console.log(c);
		if (!legalOk || !driftOk) {
			console.error(`SELFTEST FAILED: legal-pass=${legalOk} drift-detected=${driftOk}`);
			for (const f of drifted.failures) console.error(f);
			return 1;
		}
		console.log(
			"[check-taxonomy-version] selftest: legal pair passed ✓ · planted-drift pair detected ✓ (named artifact + version on the VIOLATION line — anti-rot held)",
		);
		return 0;
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
}

const args = process.argv.slice(2);
if (args[0] === "--selftest") {
	process.exit(runSelftest());
}

const targetRoot = process.argv[2] ?? "."; // default: caller's cwd (= the repo root when invoked bare from the repo root) — house convention across all sibling gate libs (F-7r-1 fix)
if (!existsSync(targetRoot)) {
	console.error(`ERROR: check-taxonomy-version: target root missing: ${targetRoot}`);
	process.exit(2); // operational error contract — never a finding
}
const dataDir = join(targetRoot, DATA_REL);
if (!existsSync(dataDir)) {
	console.error(
		`ERROR: check-taxonomy-version: data dir missing under the target root: ${dataDir}`,
	);
	process.exit(2);
}

const { failures, counters } = checkDataDir(dataDir);
for (const c of counters) console.log(c);
if (failures.length > 0) {
	for (const f of failures) console.error(f);
	console.error(
		`check-taxonomy-version: FAIL — ${failures.length} violation(s), ${counters.length} artifact(s) checked`,
	);
	process.exit(1);
}
console.log(
	`check-taxonomy-version: PASS — 0 violations, artifacts checked = ${ARTIFACTS.length}, baseline state = present`,
);
