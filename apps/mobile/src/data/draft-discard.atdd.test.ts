// Story 3.8 ATDD freeze — discard seam and sequencing (U07–U09). Existing 2.3
// scheduling pins (window/no-op/last-wins/flush/singleton/failure channel) live
// in the debounce/debounce-timing/draft-singleton/draft-runtime tests and are
// not duplicated; this file freezes only the discard capability that is absent
// at baseline.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createDraftRuntime } from "./connection.ts";
import * as writer from "./draft-writer.ts";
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
	const setTimer = (fn: () => void) => {
		timerFn = fn;
		return 1;
	};
	const clearTimer = () => {
		timerFn = null;
	};
	const runtime = createDraftRuntime({ database, writeQueue, setTimer, clearTimer });
	const drain = async () => {
		await new Promise((resolve) => setImmediate(resolve));
		await new Promise((resolve) => setImmediate(resolve));
	};
	return { statements, runtime, drain, pendingTimer: () => timerFn };
}

describe("Story 3.8 draft discard seam (U07–U09)", () => {
	test("3.8-U07 [P0] delete-statement builder targets the draft singleton — RED: absent at baseline", () => {
		const candidate = (writer as unknown as { buildDraftDeleteStatement?: unknown })
			.buildDraftDeleteStatement;
		assert.equal(
			typeof candidate,
			"function",
			"Story 3.8 RED: buildDraftDeleteStatement (the draft-discard delete statement beside the upsert builder) is absent at baseline",
		);
	});

	test("3.8-U08 [P0] discard seam delivers-or-cancels then deletes through the queue — RED: absent at baseline", async () => {
		const h = harness();
		h.runtime.scheduleWrite('{"type":"scotch"}');
		h.runtime.flushWrite();
		await h.drain();
		assert.equal(
			h.statements.length,
			1,
			"green prelude: the live draft seam delivers exactly one statement through the queue",
		);
		const delivered = h.statements[0];
		assert.ok(delivered, "green prelude: the delivered statement is recorded");
		assert.match(delivered.sql, /^INSERT INTO "draft"/);
		assert.match(delivered.sql, /ON CONFLICT/);
		assert.equal(delivered.params[0], 1);
		assert.equal(delivered.params[1], '{"type":"scotch"}');
		const seam = (h.runtime as unknown as { discardDraft?: unknown }).discardDraft;
		assert.equal(
			typeof seam,
			"function",
			"Story 3.8 RED: the composition-root discard seam (cancel pending + FIFO delete + suppression) is absent at baseline",
		);
	});

	test("3.8-U09 [P0] post-discard scheduling and boundary flush are suppressed at the seam — RED: absent at baseline", async () => {
		const h = harness();
		h.runtime.scheduleWrite('{"type":"scotch","origin":"islay"}');
		assert.equal(
			h.statements.length,
			0,
			"green prelude: a pending schedule without a flush persists nothing",
		);
		h.runtime.flushWrite();
		await h.drain();
		assert.equal(
			h.statements.length,
			1,
			"green prelude: the boundary flush delivers exactly the pending payload as one upsert",
		);
		const delivered = h.statements[0];
		assert.ok(delivered, "green prelude: the delivered statement is recorded");
		assert.match(delivered.sql, /^INSERT/);
		assert.equal(delivered.params[1], '{"type":"scotch","origin":"islay"}');
		const seam = (h.runtime as unknown as { discardDraft?: unknown }).discardDraft;
		assert.equal(
			typeof seam,
			"function",
			"Story 3.8 RED: post-discard suppression cannot be pinned because the discard seam is absent at baseline",
		);
	});

	test("3.8-U09 [P0] pin: the boundary flush and navigation-alone unmount path never emit a delete", async () => {
		const h = harness();
		h.runtime.scheduleWrite('{"type":"scotch"}');
		h.runtime.flushWrite();
		await h.drain();
		assert.equal(h.statements.length, 1, "the delivered draft write is recorded");
		for (const statement of h.statements) {
			assert.match(statement.sql, /^INSERT/i);
			assert.doesNotMatch(statement.sql, /DELETE/i);
		}
		h.runtime.flushWrite();
		await h.drain();
		assert.equal(
			h.statements.length,
			1,
			"an idle boundary flush on the unmount path emits nothing new — never a delete",
		);
	});
});
