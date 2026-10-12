import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC2 A2-schema arm (test-design-story-2-3.md Coverage Plan:
// drizzle schema exports draft (id INTEGER PK, draft_entry JSON, updated_at TEXT)
// + meta (key TEXT PK, value TEXT) spine-ER exact; NEGATIVE arm lives in
// static-corpus.test.ts; meta ownership comment block present).
// L1 schema-object-shape + source greps; imports drizzle-orm (design assumption 2:
// sqlite-core table defs are plain-JS composable and node-safe) — REALIZED
// post-`pnpm install --frozen-lockfile` (drizzle-orm resolves); RED on the missing
// ./schema.ts module at baseline ae77ae4.

import { getTableName } from "drizzle-orm";
import { draft, meta } from "./schema.ts";

// F065 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("schema shape + meta ownership comment (A2-schema)", () => {
	test("A2-schema: exactly two tables exported with spine-ER verbatim names", () => {
		assert.equal(getTableName(draft), "draft", "spine-ER table name: draft");
		assert.equal(getTableName(meta), "meta", "spine-ER table name: meta");
	});

	test("A2-schema: draft columns spine-ER exact (id INTEGER PK singleton, draft_entry JSON, updated_at TEXT)", () => {
		// SQL name + type pins against the spine ER: id INTEGER PK; draft_entry JSON; updated_at TEXT.
		assert.equal(draft.id.name, "id", "draft.id SQL name");
		assert.equal(
			draft.draftEntry.name,
			"draft_entry",
			"draft_entry SQL name (snake_case verbatim)",
		);
		assert.equal(draft.updatedAt.name, "updated_at", "updated_at SQL name (snake_case verbatim)");
		assert.ok(
			draft.id.primary,
			"draft.id is the PRIMARY KEY (singleton id=1 discipline lives at the write helper)",
		);
		assert.equal(draft.id.dataType, "number", "draft.id is INTEGER");
		assert.equal(draft.draftEntry.columnType, "SQLiteTextJson", "draft_entry is a JSON column");
		assert.equal(draft.updatedAt.dataType, "string", "updated_at is TEXT (ISO 8601 UTC)");
	});

	test("A2-schema: meta columns spine-ER exact (key TEXT PK, value TEXT)", () => {
		assert.equal(meta.key.name, "key", "meta.key SQL name");
		assert.equal(meta.value.name, "value", "meta.value SQL name");
		assert.ok(meta.key.primary, "meta.key is the PRIMARY KEY");
		assert.equal(meta.key.dataType, "string", "meta.key is TEXT");
		assert.equal(meta.value.dataType, "string", "meta.value is TEXT");
	});

	test("A2-schema: meta ownership comment block present at the schema source (record-owned vs device-local split visible)", () => {
		const source = readFileSync(join(import.meta.dirname, "schema.ts"), "utf8");
		assert.ok(source.length > 0, "schema.ts haystack non-empty");
		assert.ok(
			source.includes("Record-owned"),
			"schema.ts documents the founder-ruled split: 'Record-owned (travels in backup snapshots)' " +
				"(FR-34 milestone flag; 5.5/7.2 consumers rely on the split being visible here)",
		);
		assert.ok(
			source.includes("Device-local"),
			"schema.ts documents the founder-ruled split: 'Device-local (never travels)' " +
				"(folder ref, last-backup timestamp, taxonomy versions)",
		);
		// Step-7 automation-expansion addendum (explicit reason, never silent):
		// Story 5.5 Task 4/RG-4 pins BOTH consumer key NAMES in this split comment
		// and 7.2/7.5 rely on each key sitting in its OWN ownership class — the
		// pre-existing A2 pin asserted only the two split phrases, so a dropped or
		// class-swapped key name stayed green. The placement pin below binds each
		// key to its class by source order (each name occurs exactly once).
		const recordOwnedAt = source.indexOf("Record-owned");
		const deviceLocalAt = source.indexOf("Device-local");
		const dismissalKeyAt = source.indexOf("milestone_backup_suggestion_dismissed");
		const suppressionKeyAt = source.indexOf("backup_auto_configured");
		// 5.5 REMEDIATION WAVE 1 (testquality finding 5.5.schema-pin-first-occurrence,
		// explicit reason): the placement pin below is sound only while each key
		// name occurs EXACTLY ONCE in the schema source — a duplicate echoed into
		// the wrong ownership half would leave indexOf pointing at the first,
		// correctly-placed occurrence and stay green. Assert the uniqueness premise
		// BEFORE the placement checks.
		assert.equal(
			dismissalKeyAt,
			source.lastIndexOf("milestone_backup_suggestion_dismissed"),
			"the record-owned key name occurs exactly once (a duplicate would weaken the class split 7.2/7.5 compose on)",
		);
		assert.equal(
			suppressionKeyAt,
			source.lastIndexOf("backup_auto_configured"),
			"the device-local key name occurs exactly once (a duplicate would weaken the class split 7.2/7.5 compose on)",
		);
		assert.ok(
			recordOwnedAt !== -1 && deviceLocalAt !== -1,
			"both split halves are present and indexable for the key-name placement pin",
		);
		assert.ok(
			dismissalKeyAt > recordOwnedAt && dismissalKeyAt < deviceLocalAt,
			"the RECORD-OWNED key name milestone_backup_suggestion_dismissed is pinned inside the record-owned half (travels in 7.x backup snapshots)",
		);
		assert.ok(
			suppressionKeyAt > deviceLocalAt,
			"the DEVICE-LOCAL key name backup_auto_configured is pinned inside the device-local half (E7 owns the write; 5.5 reads only)",
		);
	});
	// Field-identifier pin: draft.{id, draftEntry, updatedAt}, meta.{key, value} are
	// pinned contract points (SQL surface + camelCase accessors) so 2.4/3.8/3.9
	// consumers settle on one shape now (checked by tsc; probe accessors are the pin).
});
