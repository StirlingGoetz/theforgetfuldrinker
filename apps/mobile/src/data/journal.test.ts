import assert from "node:assert/strict";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { test } from "node:test";
import { EMPTY_JOURNAL, type JournalNotes, readJournal } from "../journal.ts";
import { isCompleteSnapshot } from "../services/backup/replacement-journal.ts";
import {
	admitRestoreText,
	RESTORE_BYTE_LIMIT,
	RESTORE_CHUNK_BYTES,
} from "../services/backup/restore-admission.ts";
import { validateSnapshotFile } from "../services/backup/restore-decisions.ts";
import { isAppOwnedSnapshotText, serializeSnapshot } from "../services/backup/serializer.ts";
import { createBackupSnapshotReader } from "./backup-read.ts";
import { hasDraftUserContent, parseDraftPayload, serializeDraftPayload } from "./draft-payload.ts";
import { buildEntryInsertStatement } from "./entry-write.ts";
import {
	defaultShortcuts,
	journalLabels,
	mouthfeelId,
	readShortcuts,
} from "./journal-shortcuts.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { applyMigrationChain } from "./migrator-bookkeeping.ts";
import { buildRestoreEntryInsertStatement } from "./restore-replace.ts";

const date = "2026-12-15T02:31:00.000Z";
const notes: JournalNotes = {
	nose_flavor_tags: ["flavor-vanilla", "Wild basil"],
	finish_flavor_tags: ["flavor-smoke", "flavor-retired"],
	finish_afterfeel: ["oily", "warming"],
	finish_persistence: "long",
};
const example = {
	id: "example",
	type: "irish",
	distillery: "Bay House",
	expression: null,
	name_override: null,
	origin: null,
	flavor_tags: ["flavor-vanilla", "flavor-oak"],
	slider_sweet_dry: 0,
	slider_light_full: 0.5,
	slider_smooth_punchy: null,
	verdict: "Loved",
	notes: null,
	price_paid: null,
	logged_at: date,
	activity_at: date,
};
function driver(db: DatabaseSync) {
	return {
		queryRows: async (sql: string, params: readonly unknown[]) =>
			db.prepare(sql).all(...(params as SQLInputValue[])),
	};
}
test("Journal upgrades 55 historical records intact, rolls back a failed upgrade and reopens without replay", async (t) => {
	const db = new DatabaseSync(":memory:");
	t.after(() => db.close());
	for (const step of MIGRATION_CHAIN.slice(0, 2)) db.exec(step.sql);
	db.exec("CREATE TABLE applied (id INTEGER PRIMARY KEY); INSERT INTO applied VALUES (1),(2)");
	db.prepare("INSERT INTO draft VALUES(1,?,?)").run('{"flavors":["flavor-retired"]}', date);
	const seed = db.prepare(
		"INSERT INTO entries(id,type,flavor_tags,verdict,logged_at,activity_at,slider_sweet_dry,slider_light_full,notes) VALUES(?,?,?,?,?,?,?,?,?)",
	);
	for (let i = 0; i < 55; i++) {
		seed.run(
			"record-" + i,
			"irish",
			i % 2
				? '[ "flavor-oak", "flavor-retired", " Wild basil ", "flavor-oak" ]'
				: '["flavor-vanilla","flavor-smoke"]',
			"Liked",
			date,
			new Date(Date.parse(date) + i).toISOString(),
			0,
			0.5,
			"A note " + i,
		);
	}
	const all = () => db.prepare("SELECT * FROM entries ORDER BY activity_at DESC,id").all();
	const before = all();
	const draft = db.prepare("SELECT * FROM draft").all();
	let attempts = 0;
	const migrate = (fail = false) =>
		applyMigrationChain({
			steps: MIGRATION_CHAIN,
			driver: {
				begin: () => db.exec("BEGIN"),
				commit: () => db.exec("COMMIT"),
				rollback: () => db.exec("ROLLBACK"),
				run: (sql) => {
					attempts++;
					db.exec(sql);
				},
			},
			readApplied: () =>
				db
					.prepare("SELECT id FROM applied")
					.all()
					.map((r) => Number(r.id)),
			recordApplied: (id) => {
				db.prepare("INSERT INTO applied VALUES(?)").run(id);
				if (fail) throw new Error("interrupted");
			},
		});
	assert.throws(() => migrate(true), /interrupted/);
	assert.deepEqual(all(), before);
	migrate();
	migrate();
	assert.equal(attempts, 2);
	assert.deepEqual(db.prepare("SELECT * FROM draft").all(), draft);
	const after = all();
	assert.equal(after.length, 55);
	for (const [i, row] of after.entries())
		assert.deepEqual({ ...row }, { ...before[i], ...EMPTY_JOURNAL });
	assert.deepEqual((await readShortcuts(driver(db))).slice(0, 3), [
		"flavor-smoke",
		"flavor-vanilla",
		"flavor-oak",
	]);
	assert.throws(() => db.exec("UPDATE entries SET nose_flavor_tags='{}'"));
	assert.throws(() => db.exec("UPDATE entries SET finish_persistence='forever'"));
	const save = buildEntryInsertStatement(
		{
			type: example.type,
			origin: null,
			expression: null,
			distillery: null,
			verdict: "Loved",
			flavorTags: example.flavor_tags,
			journal: notes,
			sliders: { sweetDry: 0, lightFull: 0.5, smoothPunchy: null },
		},
		new Date(date),
		() => example.id,
	);
	db.prepare(save.sql).run(...(save.params as SQLInputValue[]));
	const reader = createBackupSnapshotReader(driver(db));
	const entries = await reader.readEntries();
	assert.equal(entries.length, 56);
	assert.deepEqual(
		readJournal(entries.find((row) => row.id === example.id) as unknown as Record<string, unknown>),
		notes,
	);
	const bytes = serializeSnapshot(entries, date);
	const parsed = validateSnapshotFile(bytes);
	assert.ok(parsed.ok);
	assert.ok(isCompleteSnapshot(bytes));
	db.exec("DELETE FROM entries");
	for (const item of parsed.snapshot.entries) {
		const insert = buildRestoreEntryInsertStatement(item);
		db.prepare(insert.sql).run(...(insert.params as SQLInputValue[]));
	}
	assert.deepEqual(await reader.readEntries(), entries);
});
test("Legacy and Journal envelopes remain separate, bounded and complete, including the large-file path", () => {
	const legacy = serializeSnapshot([example], date);
	assert.equal(JSON.parse(legacy).version, 1);
	assert.ok(isCompleteSnapshot(legacy) && validateSnapshotFile(legacy).ok);
	for (const padding of ["", "a".repeat(1_048_576)]) {
		const bytes = serializeSnapshot([{ ...example, ...notes, notes: padding }], date);
		const envelope = JSON.parse(bytes);
		assert.equal(envelope.version, 2);
		assert.equal(envelope.format, "forgetfuldrinker-backup-v2");
		assert.notEqual(
			envelope.format,
			JSON.parse(legacy).format,
			"legacy format-only ownership must refuse v2",
		);
		assert.ok(
			isAppOwnedSnapshotText(bytes) && isCompleteSnapshot(bytes) && validateSnapshotFile(bytes).ok,
		);
		for (const corruption of [
			{ finish_afterfeel: ["oily", "oily"] },
			{ finish_afterfeel: ["smoky"] },
			{ finish_persistence: "slow" },
			{ nose_flavor_tags: ["x".repeat(129)] },
			{ finish_flavor_tags: [false] },
			{ nose_flavor_tags: undefined },
			{ extra: true },
		]) {
			const invalid = JSON.stringify({
				...envelope,
				entries: [{ ...envelope.entries[0], ...corruption }],
			});
			assert.equal(validateSnapshotFile(invalid).ok, false);
			assert.equal(isCompleteSnapshot(invalid), false);
		}
		for (const invalid of [
			{ ...envelope, version: 1 },
			{ ...envelope, format: JSON.parse(legacy).format },
			{ ...JSON.parse(legacy), entries: envelope.entries },
		]) {
			assert.equal(validateSnapshotFile(JSON.stringify(invalid)).ok, false);
			assert.equal(isCompleteSnapshot(JSON.stringify(invalid)), false);
		}
	}
});
test("Draft continuity preserves even a single Finish fact without inventing stage data", () => {
	const blank = parseDraftPayload("{}");
	assert.equal(serializeDraftPayload({ ...blank, journal: EMPTY_JOURNAL }), "{}");
	assert.deepEqual(parseDraftPayload('{"flavors":["flavor-oak"]}').flavors, ["flavor-oak"]);
	for (const journal of [
		notes,
		{ ...EMPTY_JOURNAL, finish_afterfeel: ["oily"] as const },
		{ ...EMPTY_JOURNAL, finish_persistence: "long" as const },
	]) {
		const state = { ...blank, journal };
		assert.equal(hasDraftUserContent(state), true);
		assert.deepEqual(parseDraftPayload(serializeDraftPayload(state)).journal, journal);
	}
});
test("Quick picks use an ordered fallback, skip retired/custom IDs, and keep Creamy available", async () => {
	assert.equal(journalLabels.size, 70);
	assert.equal(journalLabels.get(mouthfeelId), "Creamy");
	assert.deepEqual(await readShortcuts({ queryRows: async () => [] }), defaultShortcuts);
	const picks = await readShortcuts({
		queryRows: async () =>
			["flavor-retired", "Salted plum", "flavor-peat", "flavor-oak"].map((tag_id) => ({ tag_id })),
	});
	assert.equal(new Set(picks).size, 8);
	assert.deepEqual(picks.slice(0, 3), ["flavor-peat", "flavor-oak", "flavor-vanilla"]);
});

test("An admissible old library near the byte cap cannot be replaced by an oversized Journal backup", async (t) => {
	const db = new DatabaseSync(":memory:");
	t.after(() => db.close());
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	const rows = Array.from({ length: 256 }, (_, i) => ({ ...example, id: String(i), notes: "" }));
	const padding = RESTORE_BYTE_LIMIT - 1 - Buffer.byteLength(serializeSnapshot(rows, date));
	const each = Math.floor(padding / rows.length / 2);
	for (const row of rows) row.notes = "é".repeat(each);
	rows[0]!.notes += "x".repeat(padding - 2 * each * rows.length);
	const original = serializeSnapshot(rows, date);
	assert.equal(Buffer.byteLength(original), RESTORE_BYTE_LIMIT - 1);
	const parsed = validateSnapshotFile(original);
	assert.ok(parsed.ok);
	for (const item of parsed.snapshot.entries) {
		const insert = buildRestoreEntryInsertStatement(item);
		db.prepare(insert.sql).run(...(insert.params as SQLInputValue[]));
	}
	const loaded = await createBackupSnapshotReader(driver(db)).readEntries();
	assert.equal(loaded.length, rows.length);
	assert.throws(() => serializeSnapshot(loaded, date), /restore byte limit/);
});

test("Large restored notes retain escaped punctuation and split Unicode at scan boundaries", () => {
	const c = RESTORE_CHUNK_BYTES;
	const value = "a".repeat(c * 17) + '"\\[{{{{' + "é".repeat(c) + "\nend";
	const payload = serializeSnapshot([{ ...example, ...notes, notes: value }], date);
	const parsed = validateSnapshotFile(payload);
	assert.ok(parsed.ok);
	assert.equal(parsed.snapshot.entries[0]?.notes, value);
	assert.equal(
		validateSnapshotFile(payload.replace("a".repeat(512), "a".repeat(511) + "\n")).ok,
		false,
	);
	const boundary = '"' + "x".repeat(c - 2);
	for (const text of [boundary + '😀"', boundary + '\\"' + '[[[[["']) {
		assert.equal(
			admitRestoreText(text, () => {}),
			true,
		);
		assert.equal(
			admitRestoreText(text + "[[[[[", () => {}),
			false,
		);
	}
});
