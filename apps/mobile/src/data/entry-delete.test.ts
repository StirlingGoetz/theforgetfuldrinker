// Story delete-logged-pour (2026-11-06 founder request) — the delete seam's
// plain-Node proof lane (the 3.9 `entry-write.atdd` harness idiom: a recording
// driver over the REAL single-writer FIFO queue). RN-free, copy-free,
// store-free. The full-file DELETE discipline is frozen here: one guarded
// FIFO transaction (BEGIN → DELETE → COMMIT), best-effort ROLLBACK that never
// masks the original error, a BEGIN failure with nothing to clean, the held
// id for the user-initiated retry, the twice-consulted optional cancel probe,
// strictly no drafts/meta writes, and NO real-save emission (the delete's
// backup refresh rides the 7.2 enqueuer's additive `onRecordMutation` entry
// point from the page — never the exactly-once-per-SAVE event).

import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { buildEntryDeleteStatement, createEntryDeleteRuntime } from "./entry-delete.ts";
import { createWriteQueue } from "./writer.ts";

const FIXT_ID = "fixt-entry-del-01";

interface RecordedStatement {
	sql: string;
	params: unknown[];
}

function harness(
	options: {
		/** Fail the FIRST n delete statements (the retry then succeeds). */
		failFirstDeletes?: number;
		failBegin?: boolean;
		failCommit?: boolean;
	} = {},
) {
	const statements: RecordedStatement[] = [];
	const observedErrors: unknown[] = [];
	let deleteAttempts = 0;
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			if (options.failBegin && sql === "BEGIN") {
				statements.push({ sql, params: [...params] });
				throw new Error("delete harness: begin failure");
			}
			if (options.failCommit && sql === "COMMIT") {
				statements.push({ sql, params: [...params] });
				throw new Error("delete harness: commit failure");
			}
			if (
				sql.startsWith('DELETE FROM "entries"') &&
				deleteAttempts < (options.failFirstDeletes ?? 0)
			) {
				deleteAttempts += 1;
				throw new Error("delete harness: delete failure");
			}
			statements.push({ sql, params: [...params] });
			return undefined;
		},
	};
	const writeQueue = createWriteQueue();
	const runtime = createEntryDeleteRuntime({ database, writeQueue });
	runtime.setDeleteErrorObserver((error) => {
		observedErrors.push(error);
	});
	return { runtime, statements, observedErrors, writeQueue, database };
}

function flush(): Promise<void> {
	return new Promise<void>((resolve) => {
		setImmediate(resolve);
	});
}

describe("Story delete-logged-pour: the guarded FIFO entry DELETE seam", () => {
	test("the pure statement builder emits the single-row DELETE over the shipped entries columns", () => {
		const statement = buildEntryDeleteStatement(FIXT_ID);
		assert.equal(statement.sql, 'DELETE FROM "entries" WHERE "id" = ?');
		assert.deepEqual(statement.params, [FIXT_ID]);
	});

	test("a committed delete is ONE FIFO transaction — BEGIN → DELETE → COMMIT, exactly the target row, nothing held afterwards", async () => {
		const h = harness();
		const outcome = await h.runtime.deleteEntry(FIXT_ID);
		assert.equal(outcome, "committed");
		assert.deepEqual(
			h.statements.map((recorded) => recorded.sql),
			["BEGIN", 'DELETE FROM "entries" WHERE "id" = ?', "COMMIT"],
			"the delete is one FIFO job: BEGIN → DELETE → COMMIT",
		);
		assert.deepEqual(h.statements[1]!.params, [FIXT_ID]);
		assert.equal(h.runtime.heldDelete(), null, "a committed delete holds nothing");
		assert.equal(h.runtime.deleteErrorCount(), 0);
		assert.equal(h.observedErrors.length, 0);
	});

	test("a failing DELETE rolls back fully and raises — the entry is intact, the id is held for retry, the failure channel observes + counts", async () => {
		const h = harness({ failFirstDeletes: 1 });
		await assert.rejects(
			() => h.runtime.deleteEntry(FIXT_ID),
			/delete harness: delete failure/,
			"the original rejection surfaces to the caller",
		);
		assert.deepEqual(
			h.statements.map((recorded) => recorded.sql),
			["BEGIN", "ROLLBACK"],
			"every later-phase failure rolls the still-open transaction back (the DELETE never committed)",
		);
		assert.equal(h.runtime.heldDelete(), FIXT_ID, "the failed id is HELD for the retry");
		assert.equal(h.runtime.deleteErrorCount(), 1);
		assert.equal(h.observedErrors.length, 1);
	});

	test("a COMMIT failure rolls back and raises — the row survives, the connection ends clean", async () => {
		const h = harness({ failCommit: true });
		await assert.rejects(() => h.runtime.deleteEntry(FIXT_ID), /commit failure/);
		assert.deepEqual(
			h.statements.map((recorded) => recorded.sql),
			["BEGIN", 'DELETE FROM "entries" WHERE "id" = ?', "COMMIT", "ROLLBACK"],
		);
		assert.equal(h.runtime.heldDelete(), FIXT_ID);
	});

	test("a BEGIN failure surfaces with nothing to clean — no self-opened transaction, no ROLLBACK", async () => {
		const h = harness({ failBegin: true });
		await assert.rejects(() => h.runtime.deleteEntry(FIXT_ID), /begin failure/);
		assert.deepEqual(
			h.statements.map((recorded) => recorded.sql),
			["BEGIN"],
			"a BEGIN failure has nothing to clean",
		);
		assert.equal(h.runtime.heldDelete(), FIXT_ID);
		assert.equal(h.runtime.deleteErrorCount(), 1);
	});

	test("Try again retries the HELD id exactly once per call — no auto-retry, held clears on success", async () => {
		const h = harness({ failFirstDeletes: 1 });
		await assert.rejects(() => h.runtime.deleteEntry(FIXT_ID));
		// The retry re-attempts the held id (one attempt per call).
		const outcome = await h.runtime.retryDelete();
		assert.equal(outcome, "committed");
		assert.equal(h.runtime.heldDelete(), null);
		const deletes = h.statements.filter((recorded) => recorded.sql.includes("DELETE"));
		assert.equal(
			deletes.length,
			1,
			"exactly ONE retry of the held id (the failed first DELETE never recorded)",
		);
		assert.deepEqual(
			deletes[0]!.params,
			[FIXT_ID],
			"the retry re-attempts the HELD id, not a new one",
		);
		// A retry with nothing held is the silent no-op (never a second delete).
		const idle = await h.runtime.retryDelete();
		assert.equal(idle, "cancelled");
		assert.equal(
			h.statements.filter((recorded) => recorded.sql.includes("DELETE")).length,
			1,
			"no delete fires when nothing is held",
		);
	});

	test("the twice-consulted cancel probe cancels pre-enqueue (zero statements) and skips at job start", async () => {
		const h = harness();
		// Pre-enqueue: cancelled before ANYTHING reaches the queue.
		const preEnqueue = await h.runtime.deleteEntry(FIXT_ID, { isCancelled: () => true });
		assert.equal(preEnqueue, "cancelled");
		assert.equal(h.statements.length, 0, "a pre-enqueue cancellation writes nothing");
		assert.equal(h.runtime.heldDelete(), null, "a cancellation holds nothing");
		// Job-start: the enqueued job skips when the probe fires by start time.
		let cancelledAtStart = false;
		const jobStart = h.runtime.deleteEntry(FIXT_ID, {
			isCancelled: () => {
				if (cancelledAtStart) return true;
				cancelledAtStart = true;
				return false;
			},
		});
		const outcome = await jobStart;
		assert.equal(outcome, "cancelled");
		assert.equal(
			h.statements.some((recorded) => recorded.sql.includes("DELETE")),
			false,
			"an already-enqueued job that starts cancelled skips entirely",
		);
	});

	test("a held id survives EVERY cancellation window — only the committed outcome clears it (pre-enqueue and job-start preserve the retry target)", async () => {
		const h = harness({ failFirstDeletes: 1 });
		// Seed the held id with one failed attempt.
		await assert.rejects(() => h.runtime.deleteEntry(FIXT_ID));
		assert.equal(h.runtime.heldDelete(), FIXT_ID);
		// Pre-enqueue cancellation: the held id is preserved.
		const preEnqueue = await h.runtime.deleteEntry("fixt-entry-del-other", {
			isCancelled: () => true,
		});
		assert.equal(preEnqueue, "cancelled");
		assert.equal(
			h.runtime.heldDelete(),
			FIXT_ID,
			"a pre-enqueue cancellation never clears the held id",
		);
		// Job-start cancellation: the previously held id survives too — a
		// cancellation never deletes, so it never clears the retry target.
		let cancelledAtStart = false;
		const jobStart = await h.runtime.deleteEntry("fixt-entry-del-other", {
			isCancelled: () => {
				if (cancelledAtStart) return true;
				cancelledAtStart = true;
				return false;
			},
		});
		assert.equal(jobStart, "cancelled");
		assert.equal(
			h.runtime.heldDelete(),
			FIXT_ID,
			"a job-start cancellation preserves the held id — only a COMMIT clears it",
		);
	});

	test("the delete rides THE single-writer FIFO — an earlier queued job's statements land before the delete's BEGIN", async () => {
		const h = harness();
		const earlier = h.writeQueue.enqueue(async () => {
			await h.database.runAsync('UPDATE "entries" SET "notes" = ? WHERE "id" = ?', [
				"earlier job",
				"fixt-entry-earlier",
			]);
		});
		const pending = h.runtime.deleteEntry(FIXT_ID);
		await earlier;
		await pending;
		const beginIndex = h.statements.findIndex((recorded) => recorded.sql === "BEGIN");
		assert.equal(
			h.statements.slice(0, beginIndex).length,
			1,
			"the earlier FIFO job's statements precede the delete transaction",
		);
	});

	test("the delete never touches the draft singleton or any meta key — entries only", async () => {
		const h = harness({ failFirstDeletes: 1 });
		await assert.rejects(() => h.runtime.deleteEntry(FIXT_ID));
		for (const recorded of h.statements) {
			assert.doesNotMatch(
				recorded.sql,
				/"draft"|INTO "meta"|UPDATE "meta"|FROM "meta"/i,
				"the delete seam writes the entries table only — never drafts, never meta",
			);
		}
	});

	test("NO real-save emission exists on the delete seam — a delete is not a save (the backup refresh rides onRecordMutation from the page)", () => {
		const h = harness();
		const surface = h.runtime as unknown as Record<string, unknown>;
		assert.equal(
			"onRealSave" in surface,
			false,
			"the 7.2 exactly-once-per-committed-SAVE event has no delete twin on this seam",
		);
		assert.equal(
			"realSaveEventCount" in surface,
			false,
			"no emission counter exists — the delete never emits",
		);
	});
});
