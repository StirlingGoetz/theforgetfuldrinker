// Story 2.6 AC2 And (design §G) — the scroll/derivation PERF SCAFFOLD's assertion helpers with CLOSED
// threshold semantics pinned NOW so E4/E5 inherit a closed contract (R-010: no under-pinned strictness
// may drift into the flagship NFR-11 gates). PURE functions, plain-node testable (L1 by construction).
//
// THE GATES THEMSELVES ARE OUT OF SCOPE HERE (design §Forward-consumer pins — recorded, never arms):
// E4 wires its 60 fps @ 500+ entries gate and E5 its < 100 ms derivation gate against EXACTLY this
// contract; forward consumers import the constants below, never re-derive them.

/** Pinned 60 fps frame budget: 1000/60 ≈ 16.67 ms (forward consumers cite THIS constant). */
export const FPS_FRAME_BUDGET_MS = 1000 / 60;

const DERIVATION_BUDGET_MS = 100; // pinned derivation budget — STRICT less-than (NFR-11 "< 100 ms": exactly 100 is RED)

/** A closed verdict: names measured + budget both directions, so a consumer never re-derives the comparison. */
export interface PerfVerdict {
	pass: boolean;
	/** The measured value the verdict was computed from (mean of the judged series / the given wall time). */
	measuredMs: number;
	/** The budget the measurement was judged against. */
	budgetMs: number;
}

/**
 * Documented judgment parameters — windowing/warmup are NEVER implicit: any exclusion must be an
 * explicit option, and the default path excludes NOTHING (it measures the FULL series). F2f pins this:
 * a non-uniform series whose first frames are slow must yield the full-series mean by default.
 */
export interface JudgeOptions {
	/** Number of LEADING frames to exclude (explicit warmup; default 0 — nothing excluded). */
	warmupFrames?: number;
	/** Cap on how many TRAILING frames are judged after any warmup exclusion (default: no cap). */
	window?: number;
}

function mean(values: readonly number[]): number {
	if (values.length === 0) return Number.NaN; // empty corpus is unjudgeable — the verdict fails closed, never a silent pass
	let sum = 0;
	for (const v of values) sum += v;
	return sum / values.length;
}

/**
 * Judge a per-frame duration series against the pinned 60 fps frame budget. Comparison strictness is
 * NAMED: over-budget FAILS AT ≥ threshold — a mean of EXACTLY the budget is RED (design §G closed
 * contract; E4 inherits this verbatim). The default path measures the FULL series; warmupFrames/window
 * are documented, explicit exclusions only.
 */
export function judgeFps(frameDurationsMs: readonly number[], opts?: JudgeOptions): PerfVerdict {
	const budgetMs = FPS_FRAME_BUDGET_MS;
	const start = Math.max(0, Math.floor(opts?.warmupFrames ?? 0)); // documented exclusion, never implicit
	let judged = frameDurationsMs.slice(start);
	if (opts?.window !== undefined) judged = judged.slice(-Math.max(0, Math.floor(opts.window))); // documented cap, never implicit
	const measuredMs = mean(judged);
	// STRICT: pass only when measured < budget — exactly the budget fails (≥ threshold is over-budget).
	return { pass: Number.isFinite(measuredMs) && measuredMs < budgetMs, measuredMs, budgetMs };
}

/**
 * Judge a derivation wall time against the pinned 100 ms budget. Same discipline as the cold-start
 * pin and the fps judge: STRICT less-than — exactly 100 ms is RED (NFR-11 "< 100 ms"; E5 inherits this verbatim).
 */
export function judgeDerivationBudget(wallTimeMs: number): PerfVerdict {
	return {
		pass: Number.isFinite(wallTimeMs) && wallTimeMs < DERIVATION_BUDGET_MS,
		measuredMs: wallTimeMs,
		budgetMs: DERIVATION_BUDGET_MS,
	};
}
