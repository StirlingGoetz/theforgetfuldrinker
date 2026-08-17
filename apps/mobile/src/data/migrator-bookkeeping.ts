// Story 2.3 (AC3; test-design contract pin-down §F — NFR-14 OTA-safe migrations).
// Forward-only bookkeeping + per-step transactional execution. The chain
// convention is what 3.1's `entries` migration inherits ("OTA-safe per the 2.3
// machinery"):
//   - continuation = strictly-append steps above the contiguous applied prefix;
//   - re-application of an applied chain = a zero-statement no-op (OTAs ship JS
//     only: a binary with an older chain and JS with a newer one reconcile via
//     this bookkeeping, never via destructive rebuild);
//   - a gap (an applied id with an unapplied earlier chain id) fails loudly into
//     the init-failure path (ERR_STORE_READ_FAILED at the composition root) —
//     a "rebuild" kind structurally does not exist here;
//   - per-step execution is transactional (SQLite DDL) WITH the bookkeeping
//     record INSIDE the step transaction (F-7-4 remediation: DDL + applied-id
//     record commit atomically — the commit→record crash window is closed by
//     construction, so applied-DDL-without-bookkeeping and its permanent
//     fail-closed boot loop are structurally impossible); an injected mid-chain
//     fault leaves bookkeeping at the last-good step and ALL prior state
//     readable; the next run resumes at the fault point (R-009); a rollback()
//     fault never masks the original migration error (F-7-5 remediation —
//     guarded rollback, original error wins).
// `runtimeVersion: { policy: "appVersion" }` (app.json) is the native/OTA anchor
// this chain assumes — guarded by wiring-config arm C.
//
// L1 pure core: zero imports; execution is synchronous over the injected driver
// (recording doubles prove the transaction discipline; the real driver adapter
// is wired at the composition root).

export type MigrationPlan =
	| { kind: "work"; ordered: number[] }
	| { kind: "noop"; ordered: [] }
	| { kind: "fail"; reason: "gap"; at: number; ordered: [] };

/**
 * Decision-table core. `appliedIds` = bookkeeping rows; `chainIds` = the
 * drizzle-kit journal order (ascending per drizzle convention — interpreted as
 * the canonical chain order given).
 */
export function planMigrationWork(
	appliedIds: readonly number[],
	chainIds: readonly number[],
): MigrationPlan {
	const applied = new Set(appliedIds);
	// Contiguous applied prefix of the chain (from the chain head).
	let prefixLen = 0;
	while (prefixLen < chainIds.length) {
		const current = chainIds[prefixLen] as number; // bounded by the loop condition
		if (!applied.has(current)) break;
		prefixLen += 1;
	}
	const remainder = chainIds.slice(prefixLen);
	if (remainder.length === 0) {
		return { kind: "noop", ordered: [] };
	}
	// Gap: some id beyond the prefix is already applied → an earlier chain id was
	// skipped (incoming id neither applied nor chain-head position) → fail loudly.
	if (remainder.some((id) => applied.has(id))) {
		const at = remainder[0] as number; // remainder provably non-empty (noop above)
		return { kind: "fail", reason: "gap", at, ordered: [] };
	}
	return { kind: "work", ordered: [...remainder].sort((a, b) => a - b) };
}

export interface MigrationStep {
	id: number;
	sql: string;
}

/** Synchronous transactional driver seam (expo-sqlite adapter lives at the root). */
export interface MigrationDriver {
	begin(): void;
	run(sql: string): void;
	commit(): void;
	rollback(): void;
}

/**
 * Apply the pending chain: plans from the injected bookkeeping, then runs each
 * pending step inside begin/commit with the applied-id record INSIDE the same
 * transaction (F-7-4: the record rides between the step SQL and the commit, so
 * DDL + bookkeeping are atomic — a crash anywhere in the step unwinds BOTH, and
 * the next boot replays the step instead of wedging into a permanent
 * fail-closed loop). On ANY failure: the faulting step is rolled back
 * (guarded — a rollback fault is secondary and never masks the original
 * error, F-7-5), bookkeeping stays at last-good, and the original error is
 * re-thrown (the composition root maps it into the init-failure path — NEVER a
 * destructive rebuild, NEVER a half-migrated state).
 */
export function applyMigrationChain({
	steps,
	driver,
	readApplied,
	recordApplied,
}: {
	steps: readonly MigrationStep[];
	driver: MigrationDriver;
	readApplied: () => readonly number[];
	recordApplied: (id: number) => void;
}): void {
	const byId = new Map(steps.map((s) => [s.id, s] as const));
	const plan = planMigrationWork(
		readApplied(),
		steps.map((s) => s.id),
	);
	if (plan.kind === "fail") {
		throw new Error(
			`migration bookkeeping gap at chain id ${plan.at} — fail loudly into the init-failure path (§F)`,
		);
	}
	for (const id of plan.ordered) {
		const step = byId.get(id);
		if (!step) {
			throw new Error(`chain id ${id} planned but no step ships the SQL (§F)`);
		}
		driver.begin();
		try {
			driver.run(step.sql);
			recordApplied(id);
			driver.commit();
		} catch (error) {
			try {
				driver.rollback();
			} catch {
				// Secondary fault: the original migration error below always wins
				// (F-7-5 — evidence fidelity for the init-failure mapping).
			}
			throw error;
		}
	}
}
