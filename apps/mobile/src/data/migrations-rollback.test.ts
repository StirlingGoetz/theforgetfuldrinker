import assert from "node:assert/strict";
import { test } from "node:test";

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
	assert.equal(driver.log.rollbacks, 1, "the faulted step 3 rolled back (transactional per-step)");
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
	assert.deepEqual(resume.ordered, [3], "resume-at-fault-point: only the failed step re-attempts");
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
