// Story delete-logged-pour ATDD — the delete seam over REAL migrated
// `node:sqlite` through the real single-writer FIFO queue (the 4.8
// entry-update-sqlite harness lineage; no schema/migration change — the
// shipped chain runs as-is). Both sibling write seams carry this lane; the
// delete does too. SQL evidence selects stored rows and counts — never
// component simulation. The delete is ONE FIFO transaction (BEGIN → DELETE
// the one row → COMMIT); every failure rolls back fully, leaves the row
// intact, and ends with the connection clean and non-transactional.

import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";

import { createEntryDeleteRuntime } from "./entry-delete.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { createWriteQueue } from "./writer.ts";

const ENTRY_ID = "fixt-entry-del-sql-01";

const ENTRY_COLUMNS = [
	"id",
	"type",
	"distillery",
	"expression",
	"name_override",
	"origin",
	"flavor_tags",
	"slider_sweet_dry",
	"slider_light_full",
	"slider_smooth_punchy",
	"verdict",
	"notes",
	"price_paid",
	"logged_at",
	"activity_at",
] as const;

function seedValues(): Record<string, unknown> {
	return {
		id: ENTRY_ID,
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		name_override: null,
		origin: "islay",
		flavor_tags: JSON.stringify(["flavor-smoke", "flavor-vanilla"]),
		slider_sweet_dry: 0.25,
		slider_light_full: 0.75,
		slider_smooth_punchy: null,
		verdict: "Loved",
		notes: "Sherry depth.",
		price_paid: "£85",
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-08T04:00:00.000Z",
	};
}

function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

function seedEntry(db: DatabaseSync): void {
	const values = seedValues();
	const columns = ENTRY_COLUMNS.map((column) => `"${column}"`).join(", ");
	const placeholders = ENTRY_COLUMNS.map(() => "?").join(", ");
	db.prepare(`INSERT INTO "entries" (${columns}) VALUES (${placeholders})`).run(
		...(ENTRY_COLUMNS.map((column) => values[column]) as never[]),
	);
}

/** SQL evidence: the stored-row count for the seeded id (never simulation). */
function rowCount(db: DatabaseSync): number {
	return (
		db.prepare(`SELECT COUNT(*) AS n FROM "entries" WHERE "id" = ?`).get(ENTRY_ID) as {
			n: number;
		}
	).n;
}

/** A clean, non-transactional connection accepts a fresh transaction pair. */
function assertConnectionClean(db: DatabaseSync): void {
	assert.doesNotThrow(() => {
		db.exec("BEGIN");
		db.exec("ROLLBACK");
	}, "the shared connection must end clean and non-transactional (no wedged open transaction)");
}

interface RecordedStatement {
	sql: string;
	params: unknown[];
}

function harness(db: DatabaseSync, options: { failDelete?: boolean } = {}) {
	const statements: RecordedStatement[] = [];
	const flags = { failDelete: options.failDelete === true };
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			const record = (): RecordedStatement => ({ sql, params: [...params] });
			if (flags.failDelete && sql.startsWith('DELETE FROM "entries"')) {
				// The failing statement is attempted, never recorded (the 4.8
				// harness idiom): the guarded window ROLLBACKs it.
				throw new Error("delete sqlite harness: delete failure");
			}
			statements.push(record());
			if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) {
				db.exec(sql);
				return undefined;
			}
			db.prepare(sql).run(...(params as never[]));
			return undefined;
		},
	};
	const writeQueue = createWriteQueue();
	const runtime = createEntryDeleteRuntime({ database, writeQueue });
	const drain = async () => {
		await new Promise((resolve) => setImmediate(resolve));
		await new Promise((resolve) => setImmediate(resolve));
	};
	return { db, runtime, drain, statements, flags };
}

describe("Story delete-logged-pour: the guarded FIFO entry DELETE over real migrated SQLite", () => {
	test("[P0] a committed delete is ONE FIFO transaction over the real connection — BEGIN → DELETE the one row → COMMIT; the row is gone (SQL count), the held id clears, the connection ends clean", async () => {
		const db = openMigratedDb();
		seedEntry(db);
		assert.equal(rowCount(db), 1, "precondition: the seeded pour exists");
		const h = harness(db);
		const outcome = await h.runtime.deleteEntry(ENTRY_ID);
		await h.drain();
		assert.equal(outcome, "committed");
		const phases = h.statements.map((statement) => statement.sql);
		assert.deepEqual(
			phases,
			["BEGIN", 'DELETE FROM "entries" WHERE "id" = ?', "COMMIT"],
			"the delete lands as exactly one FIFO BEGIN → DELETE → COMMIT",
		);
		assert.deepEqual(h.statements[1]!.params, [ENTRY_ID], "exactly the target row");
		assert.equal(rowCount(db), 0, "the row is GONE — SQL count evidence");
		assert.equal(h.runtime.heldDelete(), null, "a committed delete holds nothing");
		assertConnectionClean(db);
		db.close();
	});

	test("[P0] a failing DELETE rolls back fully — BEGIN → ROLLBACK, the row is intact (SQL count), the id is held, the connection ends clean, nothing retries on its own", async () => {
		const db = openMigratedDb();
		seedEntry(db);
		const h = harness(db, { failDelete: true });
		await assert.rejects(h.runtime.deleteEntry(ENTRY_ID), /delete failure/);
		await h.drain();
		const phases = h.statements.map((statement) => statement.sql);
		assert.deepEqual(
			phases,
			["BEGIN", "ROLLBACK"],
			"the guarded window rolls the failed DELETE back",
		);
		assert.equal(rowCount(db), 1, "the failed delete leaves the row INTACT");
		assert.equal(h.runtime.heldDelete(), ENTRY_ID, "the failed id is held for the retry");
		assertConnectionClean(db);
		// No auto-retry: after a further drain, nothing else runs.
		await h.drain();
		assert.equal(h.statements.length, phases.length, "nothing retries on its own");
		db.close();
	});

	test("[P0] the user-initiated retry lands on the REAL database — the held id deletes the row and clears", async () => {
		const db = openMigratedDb();
		seedEntry(db);
		const h = harness(db, { failDelete: true });
		await assert.rejects(h.runtime.deleteEntry(ENTRY_ID), /delete failure/);
		// Repair the driver, then retry the HELD id (user-initiated only).
		h.flags.failDelete = false;
		await h.drain();
		const outcome = await h.runtime.retryDelete();
		await h.drain();
		assert.equal(outcome, "committed");
		assert.deepEqual(
			h.statements.slice(2).map((statement) => statement.sql),
			["BEGIN", 'DELETE FROM "entries" WHERE "id" = ?', "COMMIT"],
			"the retry is its own complete FIFO transaction",
		);
		assert.equal(rowCount(db), 0, "the retried delete removed the row");
		assert.equal(h.runtime.heldDelete(), null, "a committed delete holds nothing");
		assertConnectionClean(db);
		db.close();
	});
});
