import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC3 §F rollback readability pure arm (test-design-story-2-3.md
// contract pin-down §F: per-step execution transactional; an injected mid-chain
// fault leaves bookkeeping at the last-good step and ALL prior state readable;
// resume continues at the fault point — R-009).
// L1 pure core against a fault-injecting recording double; zero external imports;
// RED at baseline ae77ae4 — ./migrator-bookkeeping.ts absent.
//
// Pinned contract point (beside planMigrationWork):
//   - applyMigrationChain({ steps, driver, readApplied, recordApplied })
//     where steps = [{ id, sql }]; driver = { begin(), run(sql), commit(), rollback(), readRows() }.
//     Runs each step inside begin/commit; on failure rolls back THAT step,
//     records applied ids up to last-good, then throws.

import { applyMigrationChain, planMigrationWork } from "./migrator-bookkeeping.ts";

/** Fault-injecting recording double: per-step transaction counters + seeded prior rows. */
function recordingDouble({ failStepId, seededRows }: { failStepId: number; seededRows: string[] }) {
	const rows = [...seededRows];
	const log = { begins: 0, commits: 0, rollbacks: 0, statements: [] as string[] };
	let inTx = false;
	return {
		log,
		begin() {
			inTx = true;
			log.begins += 1;
		},
		run(sql: string) {
			if (!inTx) throw new Error("statement outside transaction");
			log.statements.push(sql);
			if (sql.includes(`STEP_${failStepId}`)) throw new Error("injected mid-chain fault");
			rows.push(sql);
		},
		commit() {
			inTx = false;
			log.commits += 1;
		},
		rollback() {
			inTx = false;
			log.rollbacks += 1;
			// Transactional semantics: the failed step's partial writes unwind.
			// Guard fix (DEV-in-flight, intent-preserving — loop step 5 recorded decision):
			// findIndex is -1 when the faulted statement never entered the row log
			// (the double's own run() throws before pushing it); an unguarded
			// splice(-1, 1) would destructively remove the last COMMITTED row — the
			// opposite of this double's declared semantics ("nothing unwinds when the
			// faulted step wrote nothing"). Every arm assertion and counter is
			// unchanged; the seam contract (private module surfaces under test) is
			// untouched.
			const faultedIndex = rows.findIndex((r) => r.includes(`STEP_${failStepId}`));
			if (faultedIndex >= 0) rows.splice(faultedIndex, 1);
		},
		readRows() {
			return [...rows];
		},
	};
}

// F062 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("migration rollback purity + guarded bookkeeping (A3/F-7-4/F-7-5)", () => {
	test("A3-rollback-pure: injected mid-chain fault leaves bookkeeping at last-good; prior state readable; resume at fault point", () => {
		const driver = recordingDouble({
			failStepId: 3,
			seededRows: ["row:meta-seed-0", "row:draft-seed-1"],
		});
		const applied: number[] = [];
		const steps = [1, 2, 3].map((id) => ({ id, sql: `STEP_${id}` }));

		const rowsBefore = driver.readRows();
		assert.ok(rowsBefore.length > 0, "populated prior state (non-vacuous seeded corpus)");

		assert.throws(() =>
			applyMigrationChain({
				steps,
				driver,
				readApplied: () => [...applied],
				recordApplied: (id) => applied.push(id),
			}),
		);

		assert.equal(driver.log.begins, 3, "every attempted step opened its transaction");
		assert.equal(driver.log.commits, 2, "steps 1-2 committed");
		assert.equal(
			driver.log.rollbacks,
			1,
			"the faulted step 3 rolled back (transactional per-step)",
		);
		assert.deepEqual(
			applied,
			[1, 2],
			"bookkeeping sits at the last-good step (never a half-recorded chain)",
		);

		const rowsAfter = driver.readRows();
		assert.deepEqual(
			rowsAfter,
			[...rowsBefore, "STEP_1", "STEP_2"],
			"prior state remains readable post-fault — exactly last-good content, nothing stranded half-migrated",
		);

		const resume = planMigrationWork(applied, [1, 2, 3]);
		assert.equal(resume.kind, "work", "next boot resumes as a continuation");
		assert.deepEqual(
			resume.ordered,
			[3],
			"resume-at-fault-point: only the failed step re-attempts",
		);
		console.log(
			`[A3-rollback-pure] tx counters begins=${driver.log.begins} commits=${driver.log.commits} rollbacks=${driver.log.rollbacks}; rows before=${rowsBefore.length} after=${rowsAfter.length}`,
		);
	});

	test("A3-rollback-pure: a clean chain commits every step and records full bookkeeping", () => {
		const driver = recordingDouble({ failStepId: -1, seededRows: ["row:seed"] });
		const applied: number[] = [];
		applyMigrationChain({
			steps: [1, 2].map((id) => ({ id, sql: `STEP_${id}` })),
			driver,
			readApplied: () => [...applied],
			recordApplied: (id) => applied.push(id),
		});
		assert.deepEqual(applied, [1, 2]);
		assert.equal(driver.log.commits, 2);
		assert.equal(driver.log.rollbacks, 0);
	});

	// ─── Step-8 remediation arms (F-7-4 / EC-1 / AA-3 + F-7-5 / EC-2 — AC3) ───────
	// F-7-4: before the fix, recordApplied fired AFTER the try block — a crash in
	// the commit→record window left applied-DDL-without-bookkeeping ⇒ next boot
	// re-planned the step ⇒ CREATE failed ⇒ permanent fail-closed boot loop. The
	// record now lands INSIDE the step transaction (DDL + bookkeeping atomic).
	// F-7-5: before the fix, a rollback() throw masked the original migration
	// fault; the rollback is now guarded and the original error wins.
	// Both arms were RED against the pre-fix implementation (verified at step 8).

	/** Event-stream double: interleaves driver ops + record events; tx-journaled rows. */
	function eventDouble({ recordFaultAt }: { recordFaultAt?: number } = {}) {
		const events: string[] = [];
		const rows: string[] = [];
		const applied: number[] = [];
		let txStart = -1;
		const log = { begins: 0, commits: 0, rollbacks: 0 };
		const recordFault = new Error("FIXT bookkeeping-record fault (crash-window injection)");
		return {
			events,
			rows,
			applied,
			log,
			recordFault,
			driver: {
				begin() {
					log.begins += 1;
					txStart = rows.length;
					events.push("begin");
				},
				run(sql: string) {
					if (txStart < 0) throw new Error("statement outside transaction");
					rows.push(sql);
					events.push(`run:${sql}`);
				},
				commit() {
					log.commits += 1;
					txStart = -1;
					events.push("commit");
				},
				rollback() {
					log.rollbacks += 1;
					rows.length = txStart < 0 ? rows.length : txStart;
					txStart = -1;
					events.push("rollback");
				},
			},
			recordApplied(id: number) {
				events.push(`record:${id}`);
				if (id === recordFaultAt) throw recordFault;
				applied.push(id);
			},
		};
	}

	test("F-7-4: the applied-id record lands INSIDE the step transaction (begin → run → record → commit per step)", () => {
		const d = eventDouble();
		applyMigrationChain({
			steps: [1, 2, 3].map((id) => ({ id, sql: `STEP_${id}` })),
			driver: d.driver,
			readApplied: () => [...d.applied],
			recordApplied: d.recordApplied,
		});
		assert.deepEqual(
			d.events,
			[
				"begin",
				"run:STEP_1",
				"record:1",
				"commit",
				"begin",
				"run:STEP_2",
				"record:2",
				"commit",
				"begin",
				"run:STEP_3",
				"record:3",
				"commit",
			],
			"per-step order: record strictly between run and commit — the commit→record crash window is closed by construction",
		);
		assert.deepEqual(d.applied, [1, 2, 3]);
		console.log(`[F-7-4 atomicity] event stream steps: ${d.log.begins}`);
	});

	test("F-7-4: a bookkeeping-record fault inside the transaction rolls the step back — last-good consistency, replay on resume, no terminal fail-closed loop", () => {
		const d = eventDouble({ recordFaultAt: 2 });
		let thrown: unknown;
		try {
			applyMigrationChain({
				steps: [1, 2, 3].map((id) => ({ id, sql: `STEP_${id}` })),
				driver: d.driver,
				readApplied: () => [...d.applied],
				recordApplied: d.recordApplied,
			});
		} catch (error) {
			thrown = error;
		}
		assert.equal(
			thrown,
			d.recordFault,
			"the record fault propagates (into the init-failure mapping at the root)",
		);
		assert.equal(
			d.log.rollbacks,
			1,
			"the faulted step's ROLLBACK fires (record inside the tx: DDL is unwound)",
		);
		assert.equal(d.log.commits, 1, "only step 1 committed");
		assert.deepEqual(d.events, [
			"begin",
			"run:STEP_1",
			"record:1",
			"commit",
			"begin",
			"run:STEP_2",
			"record:2",
			"rollback",
		]);
		assert.deepEqual(
			d.rows,
			["STEP_1"],
			"step 2's DDL is unwound with its unrecorded state — applied-DDL-without-bookkeeping is structurally impossible",
		);
		assert.deepEqual(d.applied, [1], "bookkeeping at last-good");
		const resume = planMigrationWork(d.applied, [1, 2, 3]);
		assert.equal(
			resume.kind,
			"work",
			"the NEXT boot replays the rolled-back step — no permanent fail-closed boot loop",
		);
		assert.deepEqual(resume.ordered, [2, 3]);
	});

	test("F-7-5: a rollback() fault never masks the original migration error (guarded rollback, original wins)", () => {
		const originalFault = new Error("FIXT original step fault (the informative one)");
		const rollbackFault = new Error("FIXT secondary rollback fault (must never mask)");
		const d = eventDouble();
		const driver = {
			...d.driver,
			run(_sql: string) {
				throw originalFault;
			},
			rollback() {
				d.log.rollbacks += 1;
				throw rollbackFault;
			},
		};
		let thrown: unknown;
		try {
			applyMigrationChain({
				steps: [1].map((id) => ({ id, sql: `STEP_${id}` })),
				driver,
				readApplied: () => [],
				recordApplied: d.recordApplied,
			});
		} catch (error) {
			thrown = error;
		}
		assert.equal(
			thrown,
			originalFault,
			"the ORIGINAL migration fault reaches the init-failure mapping — evidence fidelity preserved (F-7-5)",
		);
		assert.equal(d.log.rollbacks, 1, "the rollback was attempted (guarded, secondary)");
		assert.equal(d.log.commits, 0);
	});
});
