#!/usr/bin/env node
// Story 2.6 (D-26-1) — PR-gated STATIC cold-start budget gate. Zero dispatch cost (E2E-economics
// DR ruling 1): it compares COMMITTED machine-produced measurement records against a checked-in
// baseline fixture, so the AC's "fails the build on regression" holds at zero Actions minutes;
// live re-measurement rides mobile-e2e.yml's existing dispatch+weekly cadence ANNOTATING drift
// (never PR-gated — DR ruling 3).
//
// Pinned contract (test-design-story-2-6.md §B; wrapper: scripts/tests/test-check-cold-start-budget.sh):
//   check-cold-start-budget [root]      root defaults to the repo root (check-all passes it explicitly)
//     baseline fixture  <root>/docs/performance-baseline.json        { "<target>": { "recorded-ms": number, "date": ISO-8601, "build-ref": non-empty } }
//     measurement records <root>/docs/cold-start-measurements.json   { "<target>": { "measured-ms": number, "date": ISO-8601, "build-ref": non-empty } }
//   budget = 2000 ms with STRICT less-than semantics (NFR-11 "< 2 s": exactly 2000 is RED).
//     committed record ≥ budget            ⇒ non-zero + VIOLATION naming target + measured-ms + budget-ms (+ build-ref/date context)
//     declared record, baseline row ABSENT ⇒ NON-ZERO naming the vacuity (never green; no-false-green #2)
//     empty/missing baseline fixture       ⇒ NON-ZERO naming the vacuity
//   check-cold-start-budget --selftest — the gate's OWN planted-drift pair + legal pair over this same
//     comparison core: drift MUST bite AND legal MUST pass; exit 0 only if both hold (anti-rot for the
//     rot guard, D-25-6 house precedent). The selftest reads NO repo files.
//   Records are MACHINE-PRODUCED ms counters from the extended cold-start timing arm in
//   scripts/e2e/run-shell-cold-start-arms.sh (its COLD_START_TO_INTERACTIVE_MS= counter line; D-26-1:
//   never console-text guessed, never estimated). Re-record procedure (docs/ci-cd.md §Performance
//   budgets): a story changing cold-start behavior commits the new record AND re-records the baseline
//   row IN THE SAME CHANGE.
import { existsSync, readFileSync } from "node:fs";

export const BUDGET_MS = 2000; // strict less-than (NFR-11 "< 2 s") — a measurement of exactly 2000 is RED
const BASELINE_REL = "docs/performance-baseline.json";
const RECORDS_REL = "docs/cold-start-measurements.json";

function readJson(root, rel) {
	const abs = `${root}/${rel}`;
	if (!existsSync(abs)) return { ok: false, missing: true };
	let text;
	try {
		text = readFileSync(abs, "utf8");
	} catch (e) {
		return { ok: false, missing: false, error: String(e.message ?? e).slice(0, 120) };
	}
	if (text.trim().length === 0) return { ok: false, missing: true }; // empty file ≙ missing (named the same way)
	try {
		const v = JSON.parse(text);
		if (typeof v !== "object" || v === null || Array.isArray(v)) {
			return {
				ok: false,
				missing: false,
				error: "the fixture is not a JSON object of target → row",
			};
		}
		return { ok: true, value: v };
	} catch (e) {
		return {
			ok: false,
			missing: false,
			error: `unparseable JSON (${String(e.message ?? e).slice(0, 120)})`,
		};
	}
}

/** Validate one row's shape; returns a NAMED problem string or null. */
function rowProblem(target, row, msField) {
	if (typeof row !== "object" || row === null || Array.isArray(row)) return `row is not an object`;
	const ms = row[msField];
	if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0)
		return `${msField}=${String(ms)} (must be a non-negative number)`;
	if (typeof row.date !== "string" || row.date.length === 0) return `date missing/empty`;
	const br = row["build-ref"];
	if (typeof br !== "string" || br.length === 0) return `build-ref missing/empty`;
	return null;
}

/** The single comparison core (root mode and selftest share it — one contract, D-25-6 shape). */
export function evaluate(baseline, records) {
	const violations = [];
	const vacuities = [];
	const checked = [];
	const targets = new Set([...Object.keys(records), ...Object.keys(baseline)]);
	if (targets.size === 0)
		return {
			pass: false,
			violations,
			vacuities: [
				"no recorded baseline rows and no committed measurement records — the corpus is EMPTY",
			],
			checked,
		};
	for (const target of [...targets].sort()) {
		const rec = records[target];
		const base = baseline[target];
		if (rec === undefined) continue; // baseline-only row: nothing newly measured to compare (informational, not a violation)
		const recProblem = rowProblem(target, rec, "measured-ms");
		if (recProblem !== null) {
			vacuities.push(`committed record for '${target}' is malformed — ${recProblem}`);
			continue;
		}
		if (base === undefined) {
			vacuities.push(
				`baseline row absent for target '${target}' — a committed measurement (${String(rec["measured-ms"])} ms) exists without its baseline row: the re-record procedure commits BOTH in one change`,
			);
			continue;
		}
		const baseProblem = rowProblem(target, base, "recorded-ms");
		if (baseProblem !== null) {
			vacuities.push(`baseline row for '${target}' is malformed — ${baseProblem}`);
			continue;
		}
		checked.push(target);
		const measured = rec["measured-ms"];
		// STRICT less-than: a measurement of EXACTLY the budget fails (NFR-11 "< 2 s").
		if (measured >= BUDGET_MS) {
			violations.push(
				`VIOLATION: ${target} — measured-ms=${String(measured)} ≥ budget-ms=${BUDGET_MS} (strict less-than; record date=${rec.date}, build-ref=${rec["build-ref"]}; baseline recorded-ms=${String(base["recorded-ms"])})`,
			);
		}
	}
	return {
		pass: violations.length === 0 && vacuities.length === 0,
		violations,
		vacuities,
		checked,
	};
}

const SELFTEST_PAIR = {
	// planted drift: the record regressed OVER budget while its baseline row exists — MUST bite.
	baseline: {
		cold_start_to_interactive: {
			"recorded-ms": 1500,
			date: "2026-08-28",
			"build-ref": "FIXT-SX-BASELINE",
		},
	},
	records: {
		cold_start_to_interactive: {
			"measured-ms": 2400,
			date: "2026-08-29",
			"build-ref": "FIXT-SX-DRIFT",
		},
	},
};

function selftest() {
	const drift = evaluate(SELFTEST_PAIR.baseline, SELFTEST_PAIR.records);
	const legalRecs = {
		cold_start_to_interactive: {
			"measured-ms": 1500,
			date: "2026-08-29",
			"build-ref": "FIXT-SX-LEGAL",
		},
	};
	const legal = evaluate(SELFTEST_PAIR.baseline, legalRecs);
	let ok = true;
	if (drift.violations.length !== 1) {
		ok = false;
		console.error(
			`SELFTEST RED: the planted-drift pair did NOT bite (violations seen = ${drift.violations.length}) — the gate's comparison logic is rotting`,
		);
	} else {
		console.log(`selftest drift half: planted regression BITES — ${drift.violations[0]}`);
	}
	if (!legal.pass) {
		ok = false;
		console.error(
			`SELFTEST RED: the legal pair FAILED (it must pass over a sub-budget record with its baseline row) — violations=${JSON.stringify(legal.violations)} vacuities=${JSON.stringify(legal.vacuities)}`,
		);
	} else {
		console.log(
			`selftest legal half: sub-budget record + baseline row PASSES (targets checked = ${legal.checked.length}: ${legal.checked.join(", ")})`,
		);
	}
	if (ok)
		console.log(
			"PASS [check-cold-start-budget --selftest]: drift detected AND legal passed — both halves hold",
		);
	process.exit(ok ? 0 : 1);
}

function main(argv) {
	const defaultRoot = new URL("..", import.meta.url).pathname; // scripts/gates/ → repo root
	if (argv[0] === "--selftest") return selftest();
	const root = argv[0] ?? defaultRoot;
	const baselineRes = readJson(root, BASELINE_REL);
	const recordsRes = readJson(root, RECORDS_REL);

	// Vacuity: the baseline fixture is the gate's corpus anchor — missing/empty/unparseable names loudly.
	if (!baselineRes.ok) {
		console.error(
			baselineRes.missing
				? `VACUITY: ${BASELINE_REL} is MISSING (or empty) — no recorded baseline exists, so NO target can be checked; the budget is unproven and this is never a green (no-false-green #2). Re-record procedure: docs/ci-cd.md §Performance budgets`
				: `VACUITY: ${BASELINE_REL} is unusable — ${baselineRes.error}`,
		);
		process.exit(1);
	}
	// Mirror vacuity (F-7-1 fix): a records file that is absent/empty/unparseable while baseline rows exist
	// surfaces its readJson state NAMED — the error string rides the verdict, never dropped into {}. A
	// recorded value with zero machine-produced record behind it IS the fabrication state this gate exists
	// to catch (spec §Task-2 rationale; re-record procedure commits BOTH in one change).
	if (!recordsRes.ok && Object.keys(baselineRes.value).length > 0) {
		const n = Object.keys(baselineRes.value).length;
		console.error(
			recordsRes.missing
				? `VACUITY: ${RECORDS_REL} is MISSING (or empty) while the baseline declares ${n} recorded row(s) — evidence absent; a recorded value with no machine-produced record behind it is never green; re-record procedure commits BOTH in one change (docs/ci-cd.md §Performance budgets)`
				: `VACUITY: ${RECORDS_REL} is unusable — ${recordsRes.error}; the baseline declares ${n} recorded row(s) with zero committed measurement records behind them — evidence absent; re-record procedure commits BOTH in one change (docs/ci-cd.md §Performance budgets)`,
		);
		process.exit(1);
	}
	const records = recordsRes.ok ? recordsRes.value : {}; // non-ok ⇒ zero committed records (named above when the baseline is non-empty)

	if (Object.keys(records).length === 0 && Object.keys(baselineRes.value).length > 0) {
		console.error(
			`VACUITY: baseline rows exist with ZERO committed measurement records — evidence absent; a recorded value with no machine-produced record behind it is never green; re-record procedure commits BOTH in one change (docs/ci-cd.md §Performance budgets)`,
		);
		process.exit(1);
	}

	if (Object.keys(records).length === 0 && Object.keys(baselineRes.value).length === 0) {
		console.error(
			`VACUITY: no recorded baseline rows AND no committed machine-produced measurement records — the cold-start budget is UNPROVEN in this tree. Named pre-first-capture state (never a vacuous green): the first device-side capture commits BOTH rows in one change per docs/ci-cd.md §Performance budgets`,
		);
		process.exit(1);
	}

	const verdict = evaluate(baselineRes.value, records);
	const corpusNames = [
		...new Set([...Object.keys(records), ...Object.keys(baselineRes.value)]),
	].sort();
	console.log(
		`check-cold-start-budget: targets checked = ${verdict.checked.length}${corpusNames.length ? ` (${corpusNames.join(", ")})` : ""} · baseline rows = ${Object.keys(baselineRes.value).length} · committed records = ${Object.keys(records).length} · budget = ${BUDGET_MS} ms (strict less-than)`,
	);
	if (!verdict.pass) {
		for (const v of verdict.violations) console.error(v);
		for (const v of verdict.vacuities) console.error(`VACUITY: ${v}`);
		process.exit(1);
	}
	console.log(
		"PASS [check-cold-start-budget]: every committed record is under the 2000 ms strict budget with its baseline row present",
	);
}

main(process.argv.slice(2));
