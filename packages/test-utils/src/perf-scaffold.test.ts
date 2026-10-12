import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.6 AC2 And (F family, design §G + Coverage Plan F1–F2): the scroll/derivation PERF
// SCAFFOLD — pure assertion helpers with CLOSED threshold semantics pinned NOW so E4/E5 inherit a
// closed contract (R-010: no under-pinned strictness may drift into the flagship NFR-11 gates).
// THE GATES THEMSELVES ARE OUT OF SCOPE HERE (§Forward-consumer pins — recorded, never arms):
//   E4 catalog scroll 60 fps @ 500+ · E5 palate derivation < 100 ms wire against EXACTLY this contract.
//
// CLOSED CONTRACT (pinned; a semantic change = recorded deviation requiring re-pin):
//   judgeFps(frameDurationsMs: number[], opts?): verdict { pass, measuredMs, budgetMs } — PURE,
//     deterministic, plain-node testable. measured = arithmetic mean of the FULL series by default
//     (windowing/warmup are DOCUMENTED parameters, never implicit: any exclusion must be an explicit
//     option; the default path excludes NOTHING). Budget 60 fps ⇒ frame budget 1000/60 ≈ 16.67 ms
//     (exported as FPS_FRAME_BUDGET_MS so forward consumers cite the constant, not a re-derivation).
//     Comparison strictness NAMED: over-budget FAILS AT ≥ threshold (a mean of EXACTLY the budget is RED).
//     Domain gate (F-7-2 fix): frame values must be physical — finite AND non-negative; a single invalid
//     frame fails the verdict closed, mirroring the empty-corpus NaN fail-closed (exactly-zero stays green).
//   judgeDerivationBudget(wallTimeMs): same discipline over the derivation wall-time — budget 100 ms,
//     STRICT less-than (NFR-11 "< 100 ms": exactly 100 is RED); verdict names measured + budget. Same domain
//     gate: a negative wall time fails the verdict closed (exactly-zero stays green).

const FPS_BUDGET = 1000 / 60; // ≈16.67 ms — the pinned 60 fps frame budget
const DERIVATION_BUDGET = 100; // ms — the pinned derivation budget (strict less-than)

// String-typed specifier deliberately (tsc resolves LITERAL dynamic specifiers statically); export
// absence surfaces as each arm's NAMED red while typecheck stays clean at baseline.
const TU_INDEX_SPEC: string = "./index.ts";

async function loadFamily(): Promise<Record<string, unknown>> {
	return (await import(TU_INDEX_SPEC)) as Record<string, unknown>;
}

function requireExport(
	mod: Record<string, unknown>,
	name: string,
): (...args: Array<unknown>) => unknown {
	assert.equal(
		typeof mod[name],
		"function",
		`NAMED RED: public-entry export '${name}' absent — the perf-scaffold family lands step 5 (design §G; E4/E5 forward pins cite this contract verbatim)`,
	);
	return mod[name] as (...args: Array<unknown>) => unknown;
}

function requireConstant(mod: Record<string, unknown>, name: string): number {
	assert.equal(
		typeof mod[name],
		"number",
		`NAMED RED: public-entry export '${name}' absent — the pinned budget constant lands step 5 (forward consumers import it, never re-derive)`,
	);
	return mod[name] as number;
}

function frames(n: number, ms: number): number[] {
	return Array.from({ length: n }, () => ms);
}

// F088 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("perf-scaffold frame/derivation verdict boundaries (F2)", () => {
	test("F2a-fps-under-budget-green: a 16.0 ms frame series (under the ≈16.67 ms budget) ⇒ pass:true, verdict names measured + budget", async () => {
		const mod = await loadFamily();
		const judge = requireExport(mod, "judgeFps");
		const v = judge(frames(120, 16)) as Record<string, unknown>;
		console.log(
			`[F2a] frames = ${frames(120, 16).length} · measuredMs=${String(v?.measuredMs)} budgetMs=${String(v?.budgetMs)}`,
		);
		assert.equal(
			typeof v?.pass,
			"boolean",
			"F2 verdict shape: 'pass' missing — the closed contract names a boolean verdict",
		);
		assert.equal(
			v.pass,
			true,
			`F2a NAMED RED: under-budget series (16.0 ms mean < ${FPS_BUDGET} ms) must PASS`,
		);
		assert.ok(
			Math.abs((v.measuredMs as number) - 16) < 1e-9,
			"F2 verdict names the MEASURED value (mean of the series)",
		);
		assert.ok(
			Math.abs((v.budgetMs as number) - FPS_BUDGET) < 1e-9,
			`F2 verdict names the BUDGET (pinned ${FPS_BUDGET} ms ≈ 16.67 ms for 60 fps)`,
		);
	});

	test("F2b-fps-over-budget-red: a 20 ms frame series ⇒ pass:false with measured + budget named", async () => {
		const mod = await loadFamily();
		const judge = requireExport(mod, "judgeFps");
		const v = judge(frames(120, 20)) as Record<string, unknown>;
		console.log(
			`[F2b] frames = ${frames(120, 20).length} · measuredMs=${String(v?.measuredMs)} budgetMs=${String(v?.budgetMs)}`,
		);
		assert.equal(typeof v?.pass, "boolean", "F2 verdict shape: 'pass' missing");
		assert.equal(
			v.pass,
			false,
			`F2b NAMED RED: over-budget series (20 ms mean ≥ ${FPS_BUDGET} ms) must FAIL — the budget gate's whole purpose`,
		);
	});

	test("F2c-fps-boundary-at-threshold-red: a mean of EXACTLY 1000/60 ms is RED (comparison strictness NAMED: fails at ≥ threshold)", async () => {
		const mod = await loadFamily();
		const judge = requireExport(mod, "judgeFps");
		// Exactly-two identical frames on purpose: B+B is an exact doubling and /2 the exact inverse in
		// binary FP, so ANY mean implementation (naive sum/len or Kahan) yields measured === budget bit-
		// exactly. Longer equal series accumulate representational rounding of 1000/60 and would make a
		// boundary probe flaky against its own contract.
		const v = judge(frames(2, FPS_BUDGET)) as Record<string, unknown>;
		console.log(
			`[F2c] frames = ${frames(2, FPS_BUDGET).length} · measuredMs=${String(v?.measuredMs)} (exactly the budget)`,
		);
		assert.equal(typeof v?.pass, "boolean", "F2 verdict shape: 'pass' missing");
		assert.equal(
			v.pass,
			false,
			`F2c NAMED RED: a mean of EXACTLY the ${FPS_BUDGET} ms budget must FAIL — strictness is 'over-budget fails at ≥ threshold' (design §G pinned; E4 inherits this verbatim)`,
		);
	});

	test("F2d-derivation-under-100-green: a 50 ms derivation wall-time ⇒ pass:true naming measured + the 100 ms budget", async () => {
		const mod = await loadFamily();
		const judge = requireExport(mod, "judgeDerivationBudget");
		const v = judge(50) as Record<string, unknown>;
		console.log(
			`[F2d] wallTimeMs=50 · measuredMs=${String(v?.measuredMs)} budgetMs=${String(v?.budgetMs)}`,
		);
		assert.equal(typeof v?.pass, "boolean", "derivation verdict shape: 'pass' missing");
		assert.equal(v.pass, true, "F2d NAMED RED: 50 ms < 100 ms must PASS (NFR-11 '< 100 ms')");
		assert.ok(
			Math.abs((v.budgetMs as number) - DERIVATION_BUDGET) < 1e-9,
			`derivation verdict names the BUDGET (pinned ${DERIVATION_BUDGET} ms)`,
		);
	});

	test("F2e-derivation-at-100-red: EXACTLY 100 ms is RED (strict less-than — same discipline as the cold-start budget pin)", async () => {
		const mod = await loadFamily();
		const judge = requireExport(mod, "judgeDerivationBudget");
		const v = judge(DERIVATION_BUDGET) as Record<string, unknown>;
		console.log(`[F2e] wallTimeMs=100 (exactly the budget)`);
		assert.equal(typeof v?.pass, "boolean", "derivation verdict shape: 'pass' missing");
		assert.equal(
			v.pass,
			false,
			`F2e NAMED RED: exactly ${DERIVATION_BUDGET} ms must FAIL — '< 100 ms' is strict (E5 inherits this verbatim)`,
		);
	});

	test("F2f-default-path-never-windowing: the default verdict measures the FULL series (windowing/warmup are documented parameters, never implicit)", async () => {
		const mod = await loadFamily();
		requireConstant(mod, "FPS_FRAME_BUDGET_MS"); // the pinned constant must ride the public entry
		const judge = requireExport(mod, "judgeFps");
		// A non-uniform series whose FIRST frames are slow: any hidden warmup exclusion would change the mean.
		const series = [50, 50, 16, 16, 16, 16];
		const v = judge(series) as Record<string, unknown>;
		const fullMean = series.reduce((a, b) => a + b, 0) / series.length;
		console.log(
			`[F2f] frames = ${series.length} · measuredMs=${String(v?.measuredMs)} · full-series mean=${fullMean}`,
		);
		assert.equal(typeof v?.pass, "boolean", "F2 verdict shape: 'pass' missing");
		assert.ok(
			Math.abs((v.measuredMs as number) - fullMean) < 1e-9,
			`F2f NAMED RED: default verdict measured ${v.measuredMs as number} ms but the FULL series mean is ${fullMean} — an implicit warmup/window exclusion is hiding (design §G: never implicit)`,
		);
	});

	// F2g/F2h (step 5 RE-ENTRY #2 · D-26a-21 · fix of F-7-2): the judges' documented fail-closed intent
	// ("never a silent pass") extended to NEGATIVE inputs — non-physical values must RED named, exactly-zero
	// stays a legitimate physical value (both directions pinned per the review's authoritative guidance).

	test("F2g-fps-negative-frame-red: a negative frame duration is non-physical ⇒ verdict fails closed named; exactly-zero frames stay a legitimate pass", async () => {
		const mod = await loadFamily();
		const judge = requireExport(mod, "judgeFps");
		// Exactly zero is physical (a degenerate but valid measurement) — must stay GREEN.
		const vZero = judge(frames(2, 0)) as Record<string, unknown>;
		console.log(
			`[F2g] frames = ${frames(2, 0).length} · measuredMs=${String(vZero?.measuredMs)} (exactly zero)`,
		);
		assert.equal(typeof vZero?.pass, "boolean", "F2 verdict shape: 'pass' missing");
		assert.equal(
			vZero.pass,
			true,
			`F2g NAMED RED: exactly-zero frame durations are physical — must PASS`,
		);
		// A single NEGATIVE frame fails the whole verdict closed (mirrors the empty-corpus NaN fail-closed).
		const vNeg = judge([-5]) as Record<string, unknown>;
		console.log(`[F2g] frames = 1 · measuredMs=${String(vNeg?.measuredMs)} (negative)`);
		assert.equal(typeof vNeg?.pass, "boolean", "F2 verdict shape: 'pass' missing");
		assert.equal(
			vNeg.pass,
			false,
			`F2g NAMED RED: a negative frame duration is non-physical — the verdict must fail closed (documented fail-closed intent; E4 inherits this verbatim)`,
		);
	});

	test("F2h-derivation-negative-walltime-red: a negative wall time is non-physical ⇒ verdict fails closed named; exactly-zero stays a legitimate pass", async () => {
		const mod = await loadFamily();
		const judge = requireExport(mod, "judgeDerivationBudget");
		// Exactly zero is physical — must stay GREEN.
		const vZero = judge(0) as Record<string, unknown>;
		console.log(`[F2h] wallTimeMs=0 (exactly zero)`);
		assert.equal(typeof vZero?.pass, "boolean", "derivation verdict shape: 'pass' missing");
		assert.equal(vZero.pass, true, `F2h NAMED RED: exactly-zero wall time is physical — must PASS`);
		// A NEGATIVE wall time fails the verdict closed (mirrors the NaN fail-closed).
		const vNeg = judge(-5) as Record<string, unknown>;
		console.log(`[F2h] measuredMs=${String(vNeg?.measuredMs)} (negative)`);
		assert.equal(typeof vNeg?.pass, "boolean", "derivation verdict shape: 'pass' missing");
		assert.equal(
			vNeg.pass,
			false,
			`F2h NAMED RED: a negative wall time is non-physical — the verdict must fail closed (documented fail-closed intent; E5 inherits this verbatim)`,
		);
	});
});
