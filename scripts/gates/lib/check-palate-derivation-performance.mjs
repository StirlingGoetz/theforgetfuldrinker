// Story 5.1 development-integrity benchmark gate (NFR-11 < 100 ms; FR-29) — lib for
// scripts/gates/check-palate-derivation-performance.sh. Headless pure computation over the
// 2.6 public fixture/judge surface (generateCatalogFixture/censusCatalogFixture/judgeDerivationBudget
// — consumed verbatim, never re-implemented; packages/test-utils is unmodified). This lane is
// development-integrity evidence ONLY — never device/frame/diagnostic evidence; the Story 4.1
// retained receipts and RQ-4.1 machinery are untouched and never consumed here.
//
// Non-vacuity discipline: the corpus census is printed by censusCatalogFixture itself
// (entries generated = 512 · … = 512/512), every timed pass is judged STRICTLY
// (< 100 ms; exactly 100 is RED), the derivation must actually produce family claims
// (a zero-derivation corpus is a named VIOLATION, never a silent pass), and every failure
// prints `VIOLATION:` per offender and exits non-zero.

import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const V1_VOLUME_ROWS = 512; // the ≥500 floor (2.6 G2) — generateCatalogFixture's own default volume
const FIXTURE_SEED = 20260917; // pinned seed: same corpus, every run
const PASSES = 25; // every pass judged independently (4.1 per-trial discipline)
const JUDGE_LABEL = "judge=judgeDerivationBudget";
const BUDGET_LABEL = "budget<100ms";
const DERIVATION_BUDGET_LINE = "development-integrity benchmark lane — headless pure computation";

// Deterministic gate-owned tag pool for the injected mapping (the gate is the caller here;
// a fixed pool keeps the benchmark corpus closed and reproducible — never a product-lexicon
// fidelity claim, only a volume/perf corpus).
const TAG_POOL = [
	["smoke-a", "smoke"],
	["smoke-b", "smoke"],
	["oak-a", "oak"],
	["oak-b", "oak"],
	["fruit-a", "fruit"],
	["fruit-b", "fruit"],
	["floral-a", "floral"],
	["floral-b", "floral"],
];

const AXIS_NAMES = ["sweetDry", "lightFull", "smoothPunchy"];

/** Deterministic 32-bit hash over the fixture entry's own fields (no clock, no randomness). */
function stableHash(text) {
	let hash = 0;
	for (let index = 0; index < text.length; index += 1) {
		hash = (Math.imul(hash, 31) + text.charCodeAt(index)) >>> 0;
	}
	return hash;
}

/** Deterministic fixture→palate-entry mapping: 0–3 pool tags + sparse [0,1] slider truth. */
function palateEntryFromFixture(entry) {
	const hash = stableHash(`${entry.id}\u0000${entry.label}`);
	const tagCount = hash % 4;
	const offset = (hash >>> 8) % TAG_POOL.length;
	const flavorTags = [];
	for (let step = 0; step < tagCount; step += 1) {
		flavorTags.push(TAG_POOL[(offset + step * 3) % TAG_POOL.length]?.[0]);
	}
	const intensity = {};
	for (let axisIndex = 0; axisIndex < AXIS_NAMES.length; axisIndex += 1) {
		if (((hash >>> (axisIndex + 2)) & 3) === 0) continue; // some axes stay unset (stored null)
		intensity[AXIS_NAMES[axisIndex] ?? "sweetDry"] = ((hash >>> (axisIndex + 5)) % 21) / 20;
	}
	return { flavorTags, intensity };
}

function parseArgs(argv) {
	let derivationOverride = null;
	let selftest = false;
	let root = null;
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		if (arg === "--derivation") {
			derivationOverride = argv[index + 1];
			index += 1;
		} else if (arg === "--selftest") {
			selftest = true;
		} else if (root === null) {
			root = arg;
		}
	}
	return { derivationOverride, selftest, root };
}

async function main() {
	const { derivationOverride, selftest, root: rootArg } = parseArgs(process.argv.slice(2));
	const root = rootArg ?? resolve(import.meta.dirname, "..", "..", "..");

	const testUtils = await import(
		pathToFileURL(resolve(root, "packages/test-utils/src/index.ts")).href
	);
	const { generateCatalogFixture, censusCatalogFixture, judgeDerivationBudget } = testUtils;
	for (const [name, value] of Object.entries({
		generateCatalogFixture,
		censusCatalogFixture,
		judgeDerivationBudget,
	})) {
		if (typeof value !== "function") {
			console.error(`FAIL check-palate-derivation-performance: 2.6 surface export ${name} missing`);
			process.exit(1);
		}
	}

	if (selftest) {
		// Closed six-case judge-semantics selftest — STRICT less-than; equality, negative,
		// and non-finite all fail closed (never a silent pass in either direction).
		const cases = [
			[0, true],
			[99.9, true],
			[100, false],
			[100.1, false],
			[-1, false],
			[Number.NaN, false],
		];
		let checked = 0;
		let failed = 0;
		for (const [measuredMs, expectedPass] of cases) {
			const verdict = judgeDerivationBudget(measuredMs);
			const ok = verdict.pass === expectedPass && verdict.budgetMs === 100;
			console.log(
				`  selftest case ${String(measuredMs)}ms → pass=${verdict.pass} expected=${String(expectedPass)} ${ok ? "ok" : "MISMATCH"}`,
			);
			if (!ok) failed += 1;
			checked += 1;
		}
		console.log(`checked=${checked}`);
		if (checked !== 6 || failed > 0) {
			console.log(`VIOLATION: judge selftest semantics drifted (${failed} mismatched cases)`);
			process.exit(1);
		}
		console.log(`PASS check-palate-derivation-performance --selftest (${DERIVATION_BUDGET_LINE})`);
		return;
	}

	let derive = null;
	if (derivationOverride === null) {
		const domain = await import(pathToFileURL(resolve(root, "packages/domain/src/index.ts")).href);
		derive = domain.derivePalate;
	} else {
		const override = await import(pathToFileURL(resolve(derivationOverride)).href);
		derive = override.derivePalate;
	}
	if (typeof derive !== "function") {
		console.log(
			`VIOLATION: the derivation module exposes no derivePalate function (override: ${String(derivationOverride)})`,
		);
		process.exit(1);
	}

	const fixture = generateCatalogFixture(FIXTURE_SEED, V1_VOLUME_ROWS);
	const census = censusCatalogFixture(fixture);
	if (census.count !== V1_VOLUME_ROWS || census.conforming !== census.count) {
		console.log(
			`VIOLATION: corpus census is not non-vacuous (count=${census.count}, conforming=${census.conforming}, expected ${V1_VOLUME_ROWS}/${V1_VOLUME_ROWS})`,
		);
		process.exit(1);
	}

	const entries = fixture.map(palateEntryFromFixture);
	const familyForTag = new Map(TAG_POOL.map(([tagId, family]) => [tagId, family]));
	const resolveFamily = (tagId) => familyForTag.get(tagId);

	let violations = 0;
	let familiesDerived = 0;
	let observationsDerived = 0;
	let slowestMs = 0;
	for (let pass = 1; pass <= PASSES; pass += 1) {
		const started = performance.now();
		const derivation = derive({ entries, familyForTag: resolveFamily });
		const elapsedMs = performance.now() - started;
		slowestMs = Math.max(slowestMs, elapsedMs);
		familiesDerived += derivation?.flavor?.families?.length ?? 0;
		observationsDerived += (derivation?.flavor?.families ?? []).reduce(
			(sum, claim) => sum + (claim?.observations ?? 0),
			0,
		);
		const verdict = judgeDerivationBudget(elapsedMs);
		if (!verdict.pass) {
			// Fail fast: one offending pass names its VIOLATION and stops the run (a planted
			// regression must not multiply its wait; every judged pass is STRICT < 100 ms).
			console.log(
				`VIOLATION: derivation pass ${pass} measured ${elapsedMs.toFixed(3)}ms — ${JUDGE_LABEL} ${BUDGET_LABEL} (STRICT less-than; exactly 100ms is RED)`,
			);
			violations += 1;
			break;
		}
	}

	console.log(
		`${JUDGE_LABEL} ${BUDGET_LABEL} rows=${census.count} passes=${PASSES} families-derived=${familiesDerived} observations-derived=${observationsDerived} slowest=${slowestMs.toFixed(3)}ms`,
	);
	if (familiesDerived === 0 || observationsDerived === 0) {
		console.log(
			"VIOLATION: the benchmark corpus derived no family claims — a vacuous derivation is never a pass",
		);
		process.exit(1);
	}
	if (violations > 0) process.exit(1);
	console.log(`PASS check-palate-derivation-performance (${DERIVATION_BUDGET_LINE})`);
}

main().catch((error) => {
	console.error(`FAIL check-palate-derivation-performance: ${error?.message ?? String(error)}`);
	process.exit(1);
});
