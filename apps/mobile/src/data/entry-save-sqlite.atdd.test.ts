// Story 3.9 ATDD freeze — real migrated SQLite through the real single-writer
// queue (I01–I04; the 2.3/3.1 harness pattern). No schema/migration change:
// the shipped chain runs as-is, and I03 is the loop-§5 same-runtime cross-mount
// arm — ONE runtime/one DB across remounts within one boot, because this story
// touches boot-scoped singletons (draft singleton row, StoreRuntime.writeQueue,
// DraftRuntime session/suppression). Fresh-runtime-per-test harnesses are
// barred as sole evidence. SQL evidence selects stored values, SQL types and
// null predicates — component simulations never establish database facts.

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { createDraftRuntime } from "./connection.ts";
import { readDraftRow } from "./draft-read.ts";
import { createEntrySaveRuntime, type EntrySaveInput } from "./entry-write.ts";
import { flavorOptions } from "./flavor-options.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { createWriteQueue } from "./writer.ts";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_UTC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

const starter = flavorOptions.starters[0]!;
const starterIds = new Set(flavorOptions.starters.map((tag) => tag.id));
const nonStarter = flavorOptions.options.find((tag) => !starterIds.has(tag.id))!;

function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

function saveInput(): EntrySaveInput {
	return {
		type: "scotch",
		origin: "islay",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		flavorTags: [starter.id, nonStarter.id],
		sliders: { sweetDry: 0, lightFull: 1, smoothPunchy: 0.5 },
		verdict: "Liked",
	};
}

function runtimeOver(db: DatabaseSync) {
	const writeQueue = createWriteQueue();
	let failNextEntryInsert = false;
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) {
				db.exec(sql);
				return undefined;
			}
			if (failNextEntryInsert && sql.startsWith('INSERT INTO "entries"')) {
				failNextEntryInsert = false;
				throw new Error("Story 3.9 harness: entry write failure");
			}
			db.prepare(sql).run(...(params as never[]));
			return undefined;
		},
	};
	let timerFn: (() => void) | null = null;
	const draft = createDraftRuntime({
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
	const save = createEntrySaveRuntime({
		database,
		writeQueue,
		draft,
		uuid: () => randomUUID(),
		now: () => new Date("2026-09-07T12:00:00.000Z"),
	});
	const queryRows = async (sql: string, params: readonly unknown[]) =>
		db.prepare(sql).all(...(params as never[]));
	const drain = async () => {
		await new Promise((resolve) => setImmediate(resolve));
		await new Promise((resolve) => setImmediate(resolve));
	};
	const entryRows = () =>
		db.prepare("SELECT id, type, verdict, logged_at FROM entries").all() as Array<{
			id: string;
			type: string;
			verdict: string;
			logged_at: string;
		}>;
	const draftRow = () =>
		db.prepare("SELECT id, draft_entry FROM draft WHERE id = 1").get() as
			| { id: number; draft_entry: string | null }
			| undefined;
	return {
		db,
		draft,
		save,
		drain,
		queryRows,
		entryRows,
		draftRow,
		fireTimer: () => {
			const fn = timerFn;
			timerFn = null;
			fn?.();
		},
		failNextEntryInsert: () => {
			failNextEntryInsert = true;
		},
	};
}

/** SQL evidence row: stored values, SQL types and null predicates (3.6 rule). */
function entryEvidence(db: DatabaseSync) {
	return db
		.prepare(
			`SELECT id, type, distillery, expression, origin, flavor_tags, verdict,
				typeof(slider_sweet_dry) AS sweet_type, slider_sweet_dry,
				typeof(slider_light_full) AS light_type, slider_light_full,
				typeof(slider_smooth_punchy) AS punch_type, slider_smooth_punchy,
				(name_override IS NULL) AS name_override_null,
				(notes IS NULL) AS notes_null,
				(price_paid IS NULL) AS price_paid_null,
				logged_at, activity_at
			FROM entries`,
		)
		.get() as Record<string, unknown>;
}

function assertIdentityOnly(row: Record<string, unknown>): void {
	assert.match(String(row.id), UUID_RE, "the stored id is a local UUID");
	assert.equal(row.type, "scotch");
	assert.equal(row.distillery, "Ardbeg");
	assert.equal(row.expression, "Uigeadail");
	assert.equal(row.origin, "islay");
	assert.equal(
		row.flavor_tags,
		JSON.stringify([starter.id, nonStarter.id]),
		"closed-lexicon ids as a JSON array",
	);
	assert.equal(row.verdict, "Liked");
	assert.equal(row.name_override_null, 1, "name_override is NULL — identity-only persistence");
	assert.equal(row.notes_null, 1, "notes is NULL");
	assert.equal(row.price_paid_null, 1, "price_paid is NULL");
	assert.equal(row.sweet_type, "real", "an answered slider is stored as a REAL");
	assert.equal(row.light_type, "real");
	assert.equal(row.punch_type, "real");
	assert.equal(row.slider_sweet_dry, 0);
	assert.equal(row.slider_light_full, 1);
	assert.equal(row.slider_smooth_punchy, 0.5);
	assert.match(String(row.logged_at), ISO_UTC_RE, "logged_at is ISO 8601 UTC, set once");
	assert.match(String(row.activity_at), ISO_UTC_RE, "activity_at is ISO 8601 UTC, set once");
	assert.equal(row.logged_at, row.activity_at, "both timestamps are set together at save");
}

describe("Journal save recovery on SQLite", () => {
	test("J2 [P0] rollback recovers the newest pending notes once and a successful retry clears them", async (t) => {
		const db = openMigratedDb();
		t.after(() => db.close());
		const h = runtimeOver(db);
		const journal = {
			nose_flavor_tags: ["flavor-vanilla"],
			finish_flavor_tags: null,
			finish_afterfeel: ["oily"],
			finish_persistence: "long",
		} as const;
		const payload = JSON.stringify({ journal });
		h.draft.scheduleWrite('{"journal":{"finish_persistence":"short"}}');
		h.draft.flushWrite();
		await h.drain();
		h.draft.scheduleWrite(payload);
		h.failNextEntryInsert();
		await assert.rejects(h.save.saveEntry({ ...saveInput(), journal }), /entry write failure/);
		await h.drain();
		assert.equal(h.entryRows().length, 0);
		assert.equal(h.draftRow()?.draft_entry, payload);
		const changes = () => db.prepare("SELECT total_changes() AS count").get()?.count;
		const afterRecovery = changes();
		assert.ok(Number(afterRecovery) >= 2);
		h.failNextEntryInsert();
		await assert.rejects(h.save.retryEntry(), /entry write failure/);
		await h.drain();
		assert.equal(changes(), afterRecovery);
		await h.save.retryEntry();
		h.fireTimer();
		await h.drain();
		assert.equal(h.draftRow(), undefined);
		assert.equal(h.entryRows().length, 1);
		assert.equal(
			db.prepare("SELECT finish_persistence FROM entries").get()?.finish_persistence,
			"long",
		);
	});

	test("J2 [P0] explicit discard invalidates rollback recovery", async (t) => {
		const db = openMigratedDb();
		t.after(() => db.close());
		const h = runtimeOver(db);
		h.draft.scheduleWrite('{"journal":{"finish_afterfeel":["oily"]}}');
		h.failNextEntryInsert();
		const pending = h.save.saveEntry(saveInput());
		h.draft.discardDraft();
		await assert.rejects(pending, /entry write failure/);
		h.fireTimer();
		await h.drain();
		assert.equal(h.draftRow(), undefined);
		assert.equal(h.entryRows().length, 0);
	});

	test("J2 [P0] a stale failed save cannot overwrite the next draft session", async (t) => {
		const db = openMigratedDb();
		t.after(() => db.close());
		const h = runtimeOver(db);
		h.draft.scheduleWrite('{"journal":{"finish_persistence":"short"}}');
		h.failNextEntryInsert();
		const pending = h.save.saveEntry(saveInput());
		h.draft.beginDraftSession();
		const newer = '{"journal":{"finish_persistence":"long"}}';
		h.draft.scheduleWrite(newer);
		h.draft.flushWrite();
		await assert.rejects(pending, /entry write failure/);
		await h.drain();
		assert.equal(h.draftRow()?.draft_entry, newer);
		assert.equal(h.entryRows().length, 0);
	});
});

describe("Story 3.9 atomic save on real migrated SQLite (I01–I04)", () => {
	test("3.9-I01 [P0] the real queue writes exactly one identity-only entry row AND clears the draft singleton in the same transaction — RED: absent at baseline", async () => {
		const db = openMigratedDb();
		const h = runtimeOver(db);
		h.draft.scheduleWrite('{"type":"scotch","origin":"islay"}');
		h.draft.flushWrite();
		await h.drain();
		assert.ok(h.draftRow(), "green prelude: the resumable draft row exists before the save");
		await h.save.saveEntry(saveInput());
		await h.drain();
		const rows = h.entryRows();
		assert.equal(rows.length, 1, "Story 3.9 RED: exactly one entry row must be written");
		assertIdentityOnly(entryEvidence(db));
		assert.ok(
			!h.draftRow(),
			"Story 3.9 RED: the draft singleton must be cleared by the same transaction",
		);
		assert.equal(
			await readDraftRow({ queryRows: h.queryRows }),
			null,
			"restore-after-save never fires",
		);
		db.close();
	});

	test("3.9-I02 [P0] failure before commit leaves no entry and the draft intact; retry yields exactly one entry with set-once timestamps — RED: absent at baseline", async () => {
		const db = openMigratedDb();
		const h = runtimeOver(db);
		const payload = '{"type":"scotch","origin":"islay"}';
		h.draft.scheduleWrite(payload);
		h.draft.flushWrite();
		await h.drain();
		h.failNextEntryInsert();
		await assert.rejects(h.save.saveEntry(saveInput()), /entry write failure/);
		await h.drain();
		assert.equal(
			h.entryRows().length,
			0,
			"failure before commit: no entry row (both statements rolled back)",
		);
		const draft = h.draftRow();
		assert.ok(draft, "the draft survives the failed save");
		assert.equal(draft?.draft_entry, payload, "the draft payload is intact verbatim");
		await h.save.retryEntry();
		await h.drain();
		assert.equal(
			h.entryRows().length,
			1,
			"Story 3.9 RED: the retry must yield exactly one intended entry",
		);
		assertIdentityOnly(entryEvidence(db));
		assert.ok(!h.draftRow(), "the retry's transaction clears the draft too");
		db.close();
	});

	test("3.9-I03 [P0] same-runtime cross-mount arm: save suppression never kills a later session — re-arm, restore, discard, persistence — RED: absent at baseline", async () => {
		const db = openMigratedDb();
		const h = runtimeOver(db);
		// Session A: interact (pending payload), save.
		h.draft.scheduleWrite('{"type":"scotch"}');
		await h.save.saveEntry(saveInput());
		await h.drain();
		assert.equal(h.entryRows().length, 1, "session A: the entry is in");
		assert.ok(!h.draftRow(), "session A: the save cleared the draft");
		h.fireTimer();
		await h.drain();
		assert.ok(
			!h.draftRow(),
			"Story 3.9 RED: suppression must be active for the saving session — the late pending payload resurrected the cleared draft",
		);
		// Remount the SAME runtime: beginDraftSession re-arm → interact → boundary flush lands.
		h.draft.beginDraftSession();
		h.draft.scheduleWrite('{"type":"bourbon","distillery":"Buffalo Trace"}');
		h.draft.flushWrite();
		await h.drain();
		const restored = await readDraftRow({ queryRows: h.queryRows });
		assert.ok(restored, "session B persistence works after the save (re-arm)");
		assert.deepEqual(
			restored?.draftEntry,
			{ type: "bourbon", distillery: "Buffalo Trace" },
			"session B's payload restores verbatim (the read seam's pinned parsed-payload shape)",
		);
		// Session C: discard. Session D: interact → persistence still works.
		h.draft.discardDraft();
		await h.drain();
		assert.ok(!h.draftRow(), "session C: the discard cleared the row");
		h.draft.beginDraftSession();
		h.draft.scheduleWrite('{"type":"rye"}');
		h.draft.flushWrite();
		await h.drain();
		assert.ok(h.draftRow(), "session D persistence still works after save + discard in one boot");
		const after = h.entryRows();
		assert.equal(
			after.length,
			1,
			"the saved entry was never duplicated or rewritten across sessions",
		);
		db.close();
	});

	test("3.9-I04 [P0] real-queue FIFO discipline: a delivered-before upsert is harmless, nothing delivers after the transaction, no resurrection — RED: absent at baseline", async () => {
		const db = openMigratedDb();
		const h = runtimeOver(db);
		h.draft.scheduleWrite('{"type":"scotch"}');
		h.draft.flushWrite();
		await h.drain();
		assert.ok(h.draftRow(), "green prelude: the upsert delivered before the transaction");
		await h.save.saveEntry(saveInput());
		await h.drain();
		assert.equal(h.entryRows().length, 1, "upsert-then-transaction ⇒ exactly one entry");
		assert.ok(
			!h.draftRow(),
			"Story 3.9 RED: the transaction must clear the delivered-before draft row",
		);
		h.draft.scheduleWrite('{"type":"rum"}');
		h.draft.flushWrite();
		h.fireTimer();
		await h.drain();
		assert.ok(
			!h.draftRow(),
			"Story 3.9 RED: nothing may deliver after the transaction — a queued write resurrected the cleared draft",
		);
		assert.equal(h.entryRows().length, 1, "a queued write can never duplicate the entry");
		db.close();
	});
});
