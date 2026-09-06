import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { deriveEntryName, type EntryNameInput } from "@forgetfuldrinker/domain";
import { strings } from "../strings/en.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";

const SPARSE_ENTRY_ID = "story-3-7-sparse-entry";

function withMigratedDatabase(run: (db: DatabaseSync) => void): void {
	const db = new DatabaseSync(":memory:");
	try {
		for (const step of MIGRATION_CHAIN) db.exec(step.sql);
		run(db);
	} finally {
		db.close();
	}
}

function insertSparseEntry(db: DatabaseSync): void {
	db.prepare(`INSERT INTO entries (
		id, type, flavor_tags, verdict, logged_at, activity_at
	) VALUES (?, ?, ?, ?, ?, ?)`).run(
		SPARSE_ENTRY_ID,
		"american_single_malt",
		"[]",
		"Liked",
		"2026-09-06T00:00:00.000Z",
		"2026-09-06T00:00:00.000Z",
	);
}

describe("Story 3.7 derived entry naming across the migrated mobile data boundary", () => {
	test("3.7-I01 [P0] migrated schema stores no derived display-name column", () => {
		withMigratedDatabase((db) => {
			const columns = db
				.prepare("PRAGMA table_info(entries)")
				.all()
				.map((column) => column.name);
			assert.equal(columns.includes("display_name"), false, "derived display names are not stored");
		});
	});

	test("3.7-I02 [P0] sparse parameter-bound Entry round-trips with SQL NULL identity facts", () => {
		withMigratedDatabase((db) => {
			insertSparseEntry(db);
			const row = db
				.prepare(`SELECT id, type, flavor_tags, verdict, logged_at, activity_at,
				distillery, expression, name_override, origin,
				typeof(distillery) AS distillery_type,
				typeof(expression) AS expression_type,
				typeof(name_override) AS name_override_type,
				typeof(origin) AS origin_type,
				distillery IS NULL AS distillery_is_null,
				expression IS NULL AS expression_is_null,
				name_override IS NULL AS name_override_is_null,
				origin IS NULL AS origin_is_null
			FROM entries WHERE id = ?`)
				.get(SPARSE_ENTRY_ID);
			assert.ok(row, "the sparse parameter-bound row must persist");
			assert.deepEqual(
				[row.id, row.type, row.flavor_tags, row.verdict, row.logged_at, row.activity_at],
				[
					SPARSE_ENTRY_ID,
					"american_single_malt",
					"[]",
					"Liked",
					"2026-09-06T00:00:00.000Z",
					"2026-09-06T00:00:00.000Z",
				],
			);
			assert.deepEqual(
				{
					values: [row.distillery, row.expression, row.name_override, row.origin],
					types: [
						row.distillery_type,
						row.expression_type,
						row.name_override_type,
						row.origin_type,
					],
					isNull: [
						row.distillery_is_null,
						row.expression_is_null,
						row.name_override_is_null,
						row.origin_is_null,
					],
				},
				{
					values: [null, null, null, null],
					types: ["null", "null", "null", "null"],
					isNull: [1, 1, 1, 1],
				},
			);
		});
	});

	test("3.7-I03 [P0] public helper derives caller-localized fallback from selected row", () => {
		withMigratedDatabase((db) => {
			insertSparseEntry(db);
			const row = db
				.prepare("SELECT type, name_override, distillery, expression FROM entries WHERE id = ?")
				.get(SPARSE_ENTRY_ID) as
				| {
						type: string;
						name_override: string | null;
						distillery: string | null;
						expression: string | null;
				  }
				| undefined;
			assert.ok(row);
			assert.equal(row.type, "american_single_malt", "storage retains the wire key");
			assert.deepEqual(
				[row.name_override, row.distillery, row.expression],
				[null, null, null],
				"the derivation input comes directly from the selected sparse SQL row",
			);
			const input: EntryNameInput = {
				typeLabel: "American Single Malt",
				fallbackTemplate: strings.entryNameFallback,
				nameOverride: row.name_override,
				distillery: row.distillery,
				expression: row.expression,
			};
			assert.equal(deriveEntryName(input), "Untitled American Single Malt");
		});
	});

	test("3.7-I04 [P0] public helper honors reordered non-English caller interpolation", () => {
		const input: EntryNameInput = {
			typeLabel: "Whisky escocés",
			fallbackTemplate: "{type} — sin título",
		};
		assert.equal(deriveEntryName(input), "Whisky escocés — sin título");
	});
});
