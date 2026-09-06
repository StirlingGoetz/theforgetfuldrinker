// Story 3.8 automation-expansion pass — behavioral discard evidence the ATDD
// freeze suites do not provide (they assert seam presence only). Existing 2.3
// scheduling pins and the 3.8 freeze suites are not duplicated: these tests
// execute the real discard path and falsify the resurrection risk (R38-3).

import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { createDraftRuntime } from "./connection.ts";
import { readDraftRow } from "./draft-read.ts";
import { buildDraftDeleteStatement, buildDraftUpsertStatement } from "./draft-writer.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { createWriteQueue } from "./writer.ts";

interface RecordedStatement {
	sql: string;
	params: unknown[];
}

function harness() {
	const statements: RecordedStatement[] = [];
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			statements.push({ sql, params: [...params] });
			return undefined;
		},
	};
	const writeQueue = createWriteQueue();
	let timerFn: (() => void) | null = null;
	const runtime = createDraftRuntime({
		database,
		writeQueue,
		setTimer: (fn) => {
			timerFn = fn;
			return 1;
		},
		clearTimer: () => {
			timerFn = null;
		},
	});
	const drain = async () => {
		await new Promise((resolve) => setImmediate(resolve));
		await new Promise((resolve) => setImmediate(resolve));
	};
	return { statements, runtime, drain, pendingTimer: () => timerFn };
}

function isUpsert(s: RecordedStatement): boolean {
	return s.sql.startsWith('INSERT INTO "draft"');
}
function isDelete(s: RecordedStatement): boolean {
	return s.sql.startsWith('DELETE FROM "draft"');
}

describe("Story 3.8 discard behavior (automation expansion: U07 shape, U08/U09 ordering + suppression)", () => {
	test("3.8-U07 [P0] the delete builder pins the exact singleton statement and leaves the upsert builder unaltered", () => {
		const del = buildDraftDeleteStatement();
		assert.equal(del.sql, 'DELETE FROM "draft" WHERE "id" = ?');
		assert.deepEqual(del.params, [1]);
		assert.equal(Object.isFrozen(del.params as unknown[]), false);
		// Params carry no payload columns: exactly one element, the singleton id.
		assert.equal(del.params.length, 1);

		const upsert = buildDraftUpsertStatement('{"type":"scotch"}', new Date(0));
		assert.match(upsert.sql, /^INSERT INTO "draft" \("id", "draft_entry", "updated_at"\)/);
		assert.match(upsert.sql, /ON CONFLICT\("id"\) DO UPDATE SET/);
		assert.deepEqual(upsert.params, [1, '{"type":"scotch"}', new Date(0).toISOString()]);
	});

	test("3.8-U08 [P0] an already-delivered payload precedes the delete (FIFO upsert-then-delete)", async () => {
		const h = harness();
		h.runtime.scheduleWrite('{"type":"scotch"}');
		h.runtime.flushWrite();
		await h.drain();
		assert.equal(h.statements.filter(isUpsert).length, 1);
		h.runtime.discardDraft();
		await h.drain();
		assert.equal(h.statements.filter(isDelete).length, 1);
		const deleteIndex = h.statements.findIndex(isDelete);
		const upsertIndex = h.statements.findIndex(isUpsert);
		assert.ok(deleteIndex > upsertIndex, "delete must be enqueued after the delivered upsert");
		const deleteStatement = h.statements[deleteIndex];
		if (!deleteStatement) throw new Error("harness: the recorded delete statement is missing");
		assert.equal(deleteStatement.params[0], 1);
	});

	test("3.8-U08 [P0] a pending (undelivered) payload is cancelled by discard and never lands", async () => {
		const h = harness();
		h.runtime.scheduleWrite('{"type":"scotch"}');
		assert.ok(h.pendingTimer(), "prelude: a pending write is scheduled");
		h.runtime.discardDraft();
		await h.drain();
		assert.equal(
			h.statements.filter(isUpsert).length,
			0,
			"the deliver-or-cancel arm must cancel the pending payload",
		);
		assert.equal(h.statements.filter(isDelete).length, 1);
		assert.equal(h.pendingTimer(), null, "the pending timer must be cleared");
	});

	test("3.8-U09 [P0] after discard, schedule and flush are suppressed — a later write cannot resurrect", async () => {
		const h = harness();
		h.runtime.discardDraft();
		await h.drain();
		assert.equal(h.statements.length, 1);
		assert.ok(isDelete(h.statements[0]!));

		h.runtime.scheduleWrite('{"type":"scotch"}');
		h.runtime.scheduleWrite('{"distillery":"Late"}');
		assert.equal(h.pendingTimer(), null, "post-discard scheduling must be rejected at the seam");
		h.runtime.flushWrite();
		await h.drain();
		assert.equal(h.statements.filter(isUpsert).length, 0, "post-discard flush must be suppressed");
		assert.equal(h.statements.length, 1, "nothing may be emitted after the delete");

		// The unmount flush alone never clears (pin repeated behaviorally here).
		const h2 = harness();
		h2.runtime.flushWrite();
		await h2.drain();
		assert.equal(h2.statements.length, 0);
	});

	test("3.8-R5 [P0] the discard suppression is session-scoped: beginDraftSession re-arms the seam, and a byte-identical payload schedules again", async () => {
		const h = harness();
		h.runtime.scheduleWrite('{"type":"scotch"}');
		h.runtime.flushWrite();
		await h.drain();
		assert.equal(h.statements.filter(isUpsert).length, 1, "prelude: the payload delivered");

		h.runtime.discardDraft();
		await h.drain();
		assert.equal(h.statements.filter(isDelete).length, 1);

		// Still inside the discarding session: schedule and flush stay suppressed.
		h.runtime.scheduleWrite('{"type":"bourbon"}');
		h.runtime.flushWrite();
		await h.drain();
		assert.equal(
			h.statements.filter(isUpsert).length,
			1,
			"the discarding session stays suppressed",
		);
		assert.equal(h.pendingTimer(), null, "the discarding session never re-arms the window");

		// The next draft session re-arms (CR-3.8-01): even a payload byte-equal to
		// a pre-discard delivery must schedule — the delete emptied the row, so
		// the scheduler's delivered-payload no-op tracking reset with it.
		h.runtime.beginDraftSession();
		h.runtime.scheduleWrite('{"type":"scotch"}');
		assert.ok(h.pendingTimer(), "the re-armed session schedules again");
		h.runtime.flushWrite();
		await h.drain();
		assert.equal(h.statements.filter(isUpsert).length, 2, "the new session's write lands");
		assert.equal(
			h.statements.filter(isDelete).length,
			1,
			"the re-arm never re-runs or undoes the delete",
		);
	});

	test("3.8-I02 [P0] on real migrated SQLite, discard through the real queue clears the row and post-discard writes cannot resurrect it", async () => {
		const db = new DatabaseSync(":memory:");
		try {
			for (const step of MIGRATION_CHAIN) db.exec(step.sql);
			const statements: RecordedStatement[] = [];
			const database = {
				async runAsync(sql: string, params: readonly unknown[]) {
					statements.push({ sql, params: [...params] });
					db.prepare(sql).run(...(params as never[]));
					return undefined;
				},
			};
			const writeQueue = createWriteQueue();
			let timerFn: (() => void) | null = null;
			const runtime = createDraftRuntime({
				database,
				writeQueue,
				setTimer: (fn) => {
					timerFn = fn;
					return 1;
				},
				clearTimer: () => {
					timerFn = null;
				},
			});
			const queryRows = async (sql: string, params: readonly unknown[]) =>
				db.prepare(sql).all(...(params as never[]));
			const drain = async () => {
				await new Promise((resolve) => setImmediate(resolve));
				await new Promise((resolve) => setImmediate(resolve));
			};

			// Green prelude: a delivered dirty draft exists.
			runtime.scheduleWrite('{"type":"scotch","flavors":["peat_smoke"]}');
			runtime.flushWrite();
			await drain();
			const before = await readDraftRow({ queryRows });
			assert.ok(before, "prelude: the real queue persists the draft row");

			// Discard, then race a post-discard write.
			runtime.discardDraft();
			runtime.scheduleWrite('{"type":"scotch"}');
			runtime.flushWrite();
			await drain();
			assert.equal(
				statements.filter(isDelete).length,
				1,
				"discard deletes the singleton exactly once through the real queue",
			);
			assert.equal(
				statements.filter(isUpsert).length,
				1,
				"the only upsert is the green-prelude one — post-discard writes never land",
			);
			const after = await readDraftRow({ queryRows });
			assert.equal(after, null, "the cleared draft row cannot be resurrected");
			const raw = db.prepare("SELECT draft_entry FROM draft WHERE id = 1").get();
			assert.equal(raw, undefined);
		} finally {
			db.close();
		}
	});
});
