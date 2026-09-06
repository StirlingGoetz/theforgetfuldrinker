import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import * as domainEntry from "@forgetfuldrinker/domain";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";

type DeriveEntryName = (input: Readonly<{ typeLabel: string }>) => string;

test("3.7-I01 [P0] a sparse migrated row derives its visible type-aware fallback on read", () => {
	const db = new DatabaseSync(":memory:");
	try {
		for (const step of MIGRATION_CHAIN) db.exec(step.sql);
		db.prepare(`INSERT INTO entries (
			id, type, flavor_tags, verdict, logged_at, activity_at
		) VALUES (?, ?, ?, ?, ?, ?)`).run(
			"story-3-7-sparse-entry",
			"american_single_malt",
			"[]",
			"Liked",
			"2026-09-06T00:00:00.000Z",
			"2026-09-06T00:00:00.000Z",
		);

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
			.get("story-3-7-sparse-entry");
		assert.ok(row, "the sparse parameter-bound row must persist");
		assert.deepEqual(
			{
				id: row.id,
				type: row.type,
				flavorTags: row.flavor_tags,
				verdict: row.verdict,
				loggedAt: row.logged_at,
				activityAt: row.activity_at,
			},
			{
				id: "story-3-7-sparse-entry",
				type: "american_single_malt",
				flavorTags: "[]",
				verdict: "Liked",
				loggedAt: "2026-09-06T00:00:00.000Z",
				activityAt: "2026-09-06T00:00:00.000Z",
			},
		);
		assert.deepEqual(
			{
				values: [row.distillery, row.expression, row.name_override, row.origin],
				types: [row.distillery_type, row.expression_type, row.name_override_type, row.origin_type],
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

		const columns = db
			.prepare("PRAGMA table_info(entries)")
			.all()
			.map((column) => column.name);
		assert.equal(columns.includes("display_name"), false, "derived display names are not stored");

		const candidate = (domainEntry as unknown as Record<string, unknown>).deriveEntryName;
		assert.equal(
			typeof candidate,
			"function",
			"Story 3.7 requires the public deriveEntryName function after the real sparse-row proof",
		);
		assert.equal(
			(candidate as DeriveEntryName)({ typeLabel: "American Single Malt" }),
			"Untitled American Single Malt",
		);
	} finally {
		db.close();
	}
});
