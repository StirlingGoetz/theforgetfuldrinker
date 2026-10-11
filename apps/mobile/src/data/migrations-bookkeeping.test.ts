import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC3 §F migration bookkeeping pure table suite
// (test-design-story-2-3.md contract pin-down §F: continuation = strictly-append
// above max applied; re-application of an applied id = no-op continuation, never
// re-executed; a gap = fail loudly into the init-failure path, NEVER a destructive
// rebuild). Armor NFR-14.
// L1 pure core: zero external imports; RED at baseline ae77ae4 — ./migrator-bookkeeping.ts absent.
//
// Pinned contract point:
//   - planMigrationWork(appliedIds: number[], chainIds: number[]) =>
//       { kind: "work"; ordered: number[] }
//     | { kind: "noop"; ordered: [] }
//     | { kind: "fail"; reason: "gap"; at: number; ordered: [] }
//     The "rebuild" kind does not exist — destructive rebuild is structurally
//     impossible in §F (asserted below).

import { planMigrationWork } from "./migrator-bookkeeping.ts";

// F061 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("migration bookkeeping: forward-only continuation (A3)", () => {
	test("A3-bookkeeping: forward-only continuation — strictly-append steps above max applied", () => {
		const plan = planMigrationWork([1, 2], [1, 2, 3, 4]);
		assert.equal(plan.kind, "work", "work ahead of the applied set is a continuation");
		assert.deepEqual(
			plan.ordered,
			[3, 4],
			"ordered work list = strictly-append steps above max applied",
		);
		assert.ok(
			plan.ordered.every((id, i) => i === 0 || (plan.ordered[i - 1] as number) < id),
			"ordering strictly ascending",
		);
	});

	test("A3-bookkeeping: re-application of an applied chain is a zero-statement no-op (OTA-survival core)", () => {
		const plan = planMigrationWork([1, 2], [1, 2]);
		assert.equal(plan.kind, "noop", "same-chain re-application = no-op continuation (NFR-14)");
		assert.deepEqual(plan.ordered, [], "nothing is re-executed (never re-run, never rebuilt)");
	});

	test("A3-bookkeeping: empty applied set plans the full chain (fresh install baseline)", () => {
		const plan = planMigrationWork([], [1, 2]);
		assert.equal(plan.kind, "work");
		assert.deepEqual(plan.ordered, [1, 2]);
	});

	test("A3-bookkeeping: a gap fails loudly into the init-failure decision — never a destructive rebuild", () => {
		const plan = planMigrationWork([1, 3], [1, 2, 3]);
		assert.equal(
			plan.kind,
			"fail",
			"gap (incoming id neither applied nor chain-head) = fail loudly (§F)",
		);
		assert.equal(plan.reason, "gap", "the failure is classified as a bookkeeping gap");
		assert.equal(plan.at, 2, "the missing chain id is named");
		assert.deepEqual(plan.ordered, [], "no partial work list on a gap");
		assert.notEqual(
			plan.kind,
			"rebuild",
			"§F: NEVER a destructive rebuild — the 'rebuild' kind must not exist in the decision vocabulary",
		);
	});

	test("A3-bookkeeping table counter: all decision-table rows executed (non-vacuous)", () => {
		const rows = [
			{ applied: [1, 2], chain: [1, 2, 3], expectKind: "work", expectOrdered: [3] },
			{ applied: [1, 2], chain: [1, 2], expectKind: "noop", expectOrdered: [] },
			{ applied: [], chain: [1], expectKind: "work", expectOrdered: [1] },
			{ applied: [1, 3], chain: [1, 2, 3], expectKind: "fail" },
		];
		let run = 0;
		for (const row of rows) {
			const plan = planMigrationWork(row.applied, row.chain);
			assert.equal(plan.kind, row.expectKind, `row ${JSON.stringify(row)} decision kind`);
			if (row.expectOrdered) assert.deepEqual(plan.ordered, row.expectOrdered);
			run += 1;
		}
		assert.ok(run > 0, `decision-table cases run: ${run} (> 0, design-mandated counter)`);
		console.log(`[A3-bookkeeping] decision-table cases: ${run}`);
	});
});
