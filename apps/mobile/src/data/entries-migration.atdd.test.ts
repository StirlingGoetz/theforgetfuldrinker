import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { VERDICTS } from "@forgetfuldrinker/domain";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { applyMigrationChain, planMigrationWork } from "./migrator-bookkeeping.ts";
import * as schema from "./schema.ts";

const DIR = join(import.meta.dirname, "migrations");
const EXPECTED_COLUMNS = [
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
	"nose_flavor_tags",
	"finish_flavor_tags",
	"finish_afterfeel",
	"finish_persistence",
] as const;
const EXPECTED_ENTRY_TABLE_INFO = [
	{ name: "id", type: "TEXT", notnull: 1, pk: 1, default: null },
	{ name: "type", type: "TEXT", notnull: 1, pk: 0, default: null },
	{ name: "distillery", type: "TEXT", notnull: 0, pk: 0, default: null },
	{ name: "expression", type: "TEXT", notnull: 0, pk: 0, default: null },
	{ name: "name_override", type: "TEXT", notnull: 0, pk: 0, default: null },
	{ name: "origin", type: "TEXT", notnull: 0, pk: 0, default: null },
	{ name: "flavor_tags", type: "TEXT", notnull: 1, pk: 0, default: null },
	{ name: "slider_sweet_dry", type: "REAL", notnull: 0, pk: 0, default: null },
	{ name: "slider_light_full", type: "REAL", notnull: 0, pk: 0, default: null },
	{ name: "slider_smooth_punchy", type: "REAL", notnull: 0, pk: 0, default: null },
	{ name: "verdict", type: "TEXT", notnull: 1, pk: 0, default: null },
	{ name: "notes", type: "TEXT", notnull: 0, pk: 0, default: null },
	{ name: "price_paid", type: "TEXT", notnull: 0, pk: 0, default: null },
	{ name: "logged_at", type: "TEXT", notnull: 1, pk: 0, default: null },
	{ name: "activity_at", type: "TEXT", notnull: 1, pk: 0, default: null },
	{ name: "nose_flavor_tags", type: "TEXT", notnull: 0, pk: 0, default: null },
	{ name: "finish_flavor_tags", type: "TEXT", notnull: 0, pk: 0, default: null },
	{ name: "finish_afterfeel", type: "TEXT", notnull: 0, pk: 0, default: null },
	{ name: "finish_persistence", type: "TEXT", notnull: 0, pk: 0, default: null },
] as const;
const ACCESSORS = [
	"id",
	"type",
	"distillery",
	"expression",
	"nameOverride",
	"origin",
	"flavorTags",
	"sliderSweetDry",
	"sliderLightFull",
	"sliderSmoothPunchy",
	"verdict",
	"notes",
	"pricePaid",
	"loggedAt",
	"activityAt",
	"noseFlavorTags",
	"finishFlavorTags",
	"finishAfterfeel",
	"finishPersistence",
] as const;
const EXPECTED_JOURNAL_INDEXES = [0, 1, 2];
const EXPECTED_TABLES = ["draft", "entries", "meta"];
const MIGRATION_ZERO_SHA256 = "d2c715d209639b631d079128c5419f117d00d0c2571c3a2a95cbc04def0024cd";
const STORY_23_SEED = {
	draft: {
		id: 1,
		draftEntry: '{"type":"Scotch","notes":"smoke\\u0000sea"}',
		updatedAt: "2026-08-18T12:34:56.789Z",
	},
	meta: { key: "schema_owner", value: "Story 2.3 ✓" },
} as const;

interface ColumnContract {
	name: string;
	primary?: boolean;
	notNull: boolean;
	columnType: string;
	dataType: string;
}

interface JournalEntry {
	idx: number;
	tag: string;
}

interface Snapshot {
	id: string;
	prevId: string;
	dialect: string;
	tables: Record<string, { columns: Record<string, unknown> }>;
}

interface TableInfoRow {
	cid: number;
	name: string;
	type: string;
	notnull: number;
	dflt_value: unknown;
	pk: number;
}

function entriesTable(): Record<string, ColumnContract> {
	const entries = (schema as Record<string, unknown>).entries;
	assert.ok(entries, "Story 3.1 RED: schema.ts must export entries");
	return entries as Record<string, ColumnContract>;
}

function column(entries: Record<string, ColumnContract>, key: string): ColumnContract {
	const value = entries[key];
	assert.ok(value, `entries.${key} column accessor exists`);
	return value;
}

function journalEntries(): JournalEntry[] {
	return (
		JSON.parse(readFileSync(join(DIR, "meta/_journal.json"), "utf8")) as {
			entries: JournalEntry[];
		}
	).entries;
}

function generatedSql(tag: string): string {
	return readFileSync(join(DIR, `${tag}.sql`), "utf8");
}

function executableSql(sql: string): string {
	return sql.replaceAll("--> statement-breakpoint", "");
}

function normalizedSql(sql: string): string {
	return executableSql(sql).replaceAll(/\s+/g, " ").trim();
}

function tableInfo(db: DatabaseSync, table: string): TableInfoRow[] {
	return db
		.prepare(`PRAGMA table_info(${table})`)
		.all()
		.map((row) => ({ ...row })) as unknown as TableInfoRow[];
}

function normalizedTableInfo(rows: readonly TableInfoRow[]) {
	return rows.map(({ name, type, notnull, pk, dflt_value }) => ({
		name,
		type: type.trim().toUpperCase(),
		notnull,
		pk,
		default: dflt_value ?? null,
	}));
}

function tableNames(db: DatabaseSync): string[] {
	return db
		.prepare(
			"SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
		)
		.all()
		.map((row) => String(row.name));
}

function withDatabase<T>(run: (db: DatabaseSync) => T): T {
	const db = new DatabaseSync(":memory:");
	try {
		return run(db);
	} finally {
		db.close();
	}
}

function applyGenerated(db: DatabaseSync, entries: readonly JournalEntry[]): void {
	for (const entry of entries) db.exec(executableSql(generatedSql(entry.tag)));
}

function preservationRows(db: DatabaseSync) {
	return {
		draft: db
			.prepare(
				"SELECT id, draft_entry, updated_at, hex(CAST(draft_entry AS BLOB)) AS draft_bytes FROM draft ORDER BY id",
			)
			.all()
			.map((row) => ({ ...row })),
		meta: db
			.prepare("SELECT key, value, hex(CAST(value AS BLOB)) AS value_bytes FROM meta ORDER BY key")
			.all()
			.map((row) => ({ ...row })),
	};
}

describe("Story 3.1 entries schema metadata", () => {
	test("3.1-UNIT-002 [P0] entries exposes all 19 columns with exact SQL names and metadata", () => {
		const entries = entriesTable();
		const actual = ACCESSORS.map((key) => entries[key]?.name);
		assert.deepEqual(actual, EXPECTED_COLUMNS);
		assert.equal(column(entries, "id").primary, true);
		for (const key of ["type", "verdict", "loggedAt", "activityAt"])
			assert.equal(column(entries, key).notNull, true, `${key} required`);
		console.info(`[Story 3.1 entries] columns=${actual.length}`);
	});

	test("3.1-UNIT-003 [P0] JSON tags, nullable-real sliders, and nullable/required split are exact", () => {
		const entries = entriesTable();
		assert.equal(column(entries, "flavorTags").columnType, "SQLiteTextJson");
		assert.equal(column(entries, "flavorTags").notNull, true, "flavorTags is a required array");
		assert.deepEqual(VERDICTS, ["Disliked", "Fine", "Liked", "Loved"]);
		for (const key of ["sliderSweetDry", "sliderLightFull", "sliderSmoothPunchy"]) {
			assert.equal(column(entries, key).dataType, "number", `${key} is REAL`);
			assert.equal(column(entries, key).notNull, false, `${key} remains nullable`);
		}
		for (const key of ["distillery", "expression", "nameOverride", "origin", "notes", "pricePaid"])
			assert.equal(column(entries, key).notNull, false, `${key} nullable`);
	});

	test("3.1-UNIT-004 [P1] UUID and timestamp intent is explicit without premature write behavior", () => {
		entriesTable();
		const source = readFileSync(join(import.meta.dirname, "schema.ts"), "utf8");
		assert.match(source, /UUID/i, "local UUID intent documented");
		assert.match(source, /logged_at[\s\S]*immutable/i, "logged_at immutable intent documented");
		assert.match(
			source,
			/activity_at[\s\S]*ordering-only/i,
			"activity_at ordering-only intent documented",
		);
	});

	test("Given the entries schema, display names remain derived rather than stored", () => {
		const source = readFileSync(join(import.meta.dirname, "schema.ts"), "utf8");
		assert.doesNotMatch(source, /display_name/, "no stored display-name column");
	});
});

describe("Story 3.1 generated artifact and runtime-chain parity", () => {
	test("3.1-INT-004 [P0] migration zero bytes are preserved and exactly one later SQL artifact exists", () => {
		const zero = readFileSync(join(DIR, "0000_melodic_songbird.sql"));
		assert.equal(createHash("sha256").update(zero).digest("hex"), MIGRATION_ZERO_SHA256);
		const sqlFiles = readdirSync(DIR)
			.filter((file) => /^\d{4}_.+\.sql$/.test(file))
			.sort();
		assert.equal(
			sqlFiles.length,
			EXPECTED_JOURNAL_INDEXES.length,
			"generated migration count must match the journal manifest",
		);
		assert.equal(sqlFiles[0], "0000_melodic_songbird.sql");
	});

	test("3.1-INT-005 [P0] every journal tag maps in order to generated SQL and a linked snapshot", () => {
		const journal = journalEntries();
		const snapshots = readdirSync(join(DIR, "meta"))
			.filter((file) => /^\d{4}_snapshot\.json$/.test(file))
			.sort();
		assert.ok(journal.length > 1, "journal must append entry index 1");
		assert.equal(journal.length, snapshots.length);
		assert.deepEqual(
			journal.map(({ idx }) => idx),
			EXPECTED_JOURNAL_INDEXES,
		);
		const snapshotEvidence = journal.map((entry) => {
			assert.equal(
				`${entry.tag}.sql`,
				readdirSync(DIR).find((name) => name === `${entry.tag}.sql`),
			);
			const snapshotName = `${String(entry.idx).padStart(4, "0")}_snapshot.json`;
			assert.ok(snapshots.includes(snapshotName), `${entry.tag} snapshot missing`);
			const snapshot = JSON.parse(
				readFileSync(join(DIR, "meta", snapshotName), "utf8"),
			) as Snapshot;
			assert.equal(snapshot.dialect, "sqlite");
			const createdTables = [...generatedSql(entry.tag).matchAll(/CREATE TABLE `([^`]+)`/g)].map(
				(match) => match[1],
			);
			if (entry.idx === 2) {
				const additions = [
					...generatedSql(entry.tag).matchAll(/ALTER TABLE .entries. ADD .([a-z_]+). text CHECK /g),
				].map((match) => match[1]);
				assert.deepEqual(additions, EXPECTED_COLUMNS.slice(15));
			} else assert.ok(createdTables.length > 0, `${entry.tag} must create at least one table`);
			for (const table of createdTables) assert.ok(table && table in snapshot.tables);
			return { entry, snapshot, createdTables };
		});

		assert.equal(
			snapshotEvidence[0]?.snapshot.prevId,
			"00000000-0000-0000-0000-000000000000",
			"root snapshot must have the Drizzle root ancestor",
		);
		const ancestry = snapshotEvidence.slice(1).map(({ snapshot }, index) => ({
			prevId: snapshot.prevId,
			expectedPrevId: snapshotEvidence[index]?.snapshot.id,
		}));
		assert.ok(ancestry.length > 0, "appended snapshots must have ancestry evidence");
		assert.deepEqual(
			ancestry.map(({ prevId }) => prevId),
			ancestry.map(({ expectedPrevId }) => expectedPrevId),
			"every appended snapshot must link to its immediate predecessor",
		);

		for (const [index, { entry, snapshot, createdTables }] of snapshotEvidence.entries()) {
			const previousTables = new Set(
				index === 0 ? [] : Object.keys(snapshotEvidence[index - 1]?.snapshot.tables ?? {}),
			);
			const snapshotAdditions = Object.keys(snapshot.tables)
				.filter((table) => !previousTables.has(table))
				.sort();
			if (index === 2) {
				assert.deepEqual(snapshotAdditions, []);
				assert.deepEqual(Object.keys(snapshot.tables.entries?.columns ?? {}), EXPECTED_COLUMNS);
			} else
				assert.ok(
					snapshotAdditions.length > 0,
					`${entry.tag} snapshot must add at least one table`,
				);
			assert.deepEqual(
				[...createdTables].sort(),
				snapshotAdditions,
				`${entry.tag} generated SQL and snapshot must describe every created table`,
			);
		}
	});

	test("3.1-INT-006 [P0] journal order exactly maps generated SQL to runtime steps and Expo registration", () => {
		const journal = journalEntries();
		const registration = readFileSync(join(DIR, "migrations.js"), "utf8");
		const imports = [...registration.matchAll(/import (m\d{4}) from "\.\/([^";]+)\.sql";/g)].map(
			([, binding, tag]) => ({ binding, tag }),
		);
		const registrationBlock = registration.match(/migrations:\s*{([\s\S]*?)}/)?.[1] ?? "";
		const registeredBindings = [...registrationBlock.matchAll(/\b(m\d{4})\b/g)].map(
			(match) => match[1],
		);
		assert.deepEqual(
			imports,
			journal.map(({ idx, tag }) => ({ binding: `m${String(idx).padStart(4, "0")}`, tag })),
		);
		assert.deepEqual(
			registeredBindings,
			imports.map(({ binding }) => binding),
		);
		assert.equal(
			MIGRATION_CHAIN.length,
			journal.length,
			"runtime chain mirrors every journal entry",
		);
		assert.equal(
			registeredBindings.length,
			journal.length,
			"registration maps every journal entry",
		);
		assert.deepEqual(
			MIGRATION_CHAIN.map(({ id }) => id),
			journal.map(({ idx }) => idx + 1),
		);
		for (const [index, entry] of journal.entries()) {
			assert.equal(
				normalizedSql(MIGRATION_CHAIN[index]?.sql ?? ""),
				normalizedSql(generatedSql(entry.tag)),
			);
		}
		const finalSnapshot = JSON.parse(
			readFileSync(
				join(DIR, "meta", `${String(journal.at(-1)?.idx).padStart(4, "0")}_snapshot.json`),
				"utf8",
			),
		) as Snapshot;
		assert.deepEqual(Object.keys(finalSnapshot.tables.entries?.columns ?? {}), EXPECTED_COLUMNS);
	});
});

describe("Story 3.1 executable migration replay", () => {
	test("3.1-INT-007 [P0] real fresh replay creates draft, meta, and the exact 19-column entries shape", () => {
		const journal = journalEntries();
		const generated = withDatabase((db) => {
			applyGenerated(db, journal);
			const insert = db.prepare(
				"INSERT INTO entries (id, type, flavor_tags, verdict, logged_at, activity_at) VALUES (?, ?, ?, ?, ?, ?)",
			);
			const insertEntry = ({
				id,
				flavorTags = JSON.stringify(["smoke", "fruit"]),
				verdict = VERDICTS[0],
			}: {
				id: string;
				flavorTags?: string | null;
				verdict?: string;
			}) =>
				insert.run(
					id,
					"scotch",
					flavorTags,
					verdict,
					"2026-09-01T00:00:00.000Z",
					"2026-09-01T00:00:00.000Z",
				);
			for (const verdict of VERDICTS) {
				insertEntry({ id: `entry-${verdict}`, verdict });
			}
			const stored = db
				.prepare("SELECT flavor_tags, verdict FROM entries ORDER BY verdict")
				.all()
				.map((row) => ({ flavorTags: JSON.parse(String(row.flavor_tags)), verdict: row.verdict }));
			assert.deepEqual(
				new Set(stored.map(({ verdict }) => verdict)),
				new Set(VERDICTS),
				"all locked verdicts round-trip",
			);
			for (const row of stored) assert.deepEqual(row.flavorTags, ["smoke", "fruit"]);
			for (const [id, flavorTags] of [
				["entry-null-tags", null],
				["entry-invalid-json-tags", "not-json"],
				["entry-json-null-tags", "null"],
				["entry-object-tags", '{"smoke":true}'],
				["entry-scalar-tags", '"smoke"'],
			] as const) {
				assert.throws(
					() => insertEntry({ id, flavorTags }),
					`${id} must violate the SQLite JSON-array contract`,
				);
			}
			assert.throws(() =>
				insertEntry({ id: "entry-illegal-verdict", flavorTags: "[]", verdict: "Indifferent" }),
			);
			return { tables: tableNames(db), columns: tableInfo(db, "entries") };
		});
		const runtime = withDatabase((db) => {
			for (const step of MIGRATION_CHAIN) db.exec(step.sql);
			return { tables: tableNames(db), columns: tableInfo(db, "entries") };
		});
		assert.equal(MIGRATION_CHAIN.length, journal.length, "fresh replay mirrors the journal");
		assert.deepEqual(generated.tables, EXPECTED_TABLES);
		assert.deepEqual(runtime, generated);
		assert.deepEqual(normalizedTableInfo(generated.columns), EXPECTED_ENTRY_TABLE_INFO);
		assert.deepEqual(normalizedTableInfo(runtime.columns), EXPECTED_ENTRY_TABLE_INFO);
		assert.equal(generated.columns.length, EXPECTED_COLUMNS.length);
	});

	test("3.1-INT-008 [P1] real Story 2.3 upgrade preserves seeded row values and bytes before adding entries", () => {
		const journal = journalEntries();
		assert.equal(MIGRATION_CHAIN.length, journal.length, "upgrade migration absent");
		withDatabase((db) => {
			db.exec(executableSql(generatedSql(journal[0]?.tag ?? "")));
			db.prepare("INSERT INTO draft (id, draft_entry, updated_at) VALUES (?, ?, ?)").run(
				STORY_23_SEED.draft.id,
				STORY_23_SEED.draft.draftEntry,
				STORY_23_SEED.draft.updatedAt,
			);
			db.prepare("INSERT INTO meta (key, value) VALUES (?, ?)").run(
				STORY_23_SEED.meta.key,
				STORY_23_SEED.meta.value,
			);
			const before = preservationRows(db);
			assert.deepEqual(before.draft[0], {
				id: STORY_23_SEED.draft.id,
				draft_entry: STORY_23_SEED.draft.draftEntry,
				updated_at: STORY_23_SEED.draft.updatedAt,
				draft_bytes: Buffer.from(STORY_23_SEED.draft.draftEntry).toString("hex").toUpperCase(),
			});
			assert.deepEqual(before.meta[0], {
				key: STORY_23_SEED.meta.key,
				value: STORY_23_SEED.meta.value,
				value_bytes: Buffer.from(STORY_23_SEED.meta.value).toString("hex").toUpperCase(),
			});
			for (const step of journal.slice(1)) db.exec(executableSql(generatedSql(step.tag)));
			assert.deepEqual(preservationRows(db), before);
			assert.deepEqual(
				tableInfo(db, "entries").map(({ name }) => name),
				EXPECTED_COLUMNS,
			);
		});
	});

	test("3.1-INT-009 [P1] OTA reapplication is a no-op and rollback never advances failed-step bookkeeping", () => {
		const journal = journalEntries();
		assert.equal(MIGRATION_CHAIN.length, journal.length, "OTA chain must mirror the journal");
		const step2 = MIGRATION_CHAIN[1];
		assert.ok(step2, "runtime migration step 2 is absent");
		assert.deepEqual(planMigrationWork([1, 2], [1, 2]), { kind: "noop", ordered: [] });
		const applied: number[] = [1];
		const events: string[] = [];
		assert.throws(() =>
			applyMigrationChain({
				steps: [step2],
				driver: {
					begin: () => events.push("begin"),
					run: () => {
						throw new Error("injected migration 2 fault");
					},
					commit: () => events.push("commit"),
					rollback: () => events.push("rollback"),
				},
				readApplied: () => [...applied],
				recordApplied: (id) => applied.push(id),
			}),
		);
		assert.deepEqual(applied, [1]);
		assert.deepEqual(events, ["begin", "rollback"]);
	});
});

describe("Story 3.1 evidence counters", () => {
	test("3.1-INT-010 [P1] discovered file, mode, corpus, and exported-column counters are non-vacuous", async (t) => {
		const files = readdirSync(import.meta.dirname).filter((name) => name.endsWith(".atdd.test.ts"));
		const chipSource = readFileSync(
			join(import.meta.dirname, "../../../../packages/ui-native/src/components/chip-group.tsx"),
			"utf8",
		);
		const modeBlock = chipSource.match(/export const CHIP_GROUP_MODES = \[([\s\S]*?)] as const/);
		const modeSource = modeBlock?.[1];
		assert.ok(modeSource, "public ChipGroup mode inventory is discoverable");
		const modes = [...modeSource.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
		const artifact = JSON.parse(
			readFileSync(join(import.meta.dirname, "../assets/data/origin-options.json"), "utf8"),
		) as { types: Record<string, { options: unknown[] }> };
		const corpora = Object.values(artifact.types).filter(({ options }) => options.length > 0);
		const columns = Object.values(entriesTable()).filter(
			(value) =>
				value && typeof value === "object" && typeof value.name === "string" && "notNull" in value,
		);
		await t.test("discovers the ATDD file corpus", () => {
			assert.ok(files.length > 0);
		});
		await t.test("discovers every public ChipGroup mode", () => {
			assert.ok(modes.length > 0);
		});
		await t.test("discovers non-empty Origin corpora", () => {
			assert.ok(corpora.length > 0);
		});
		await t.test("discovers the exact exported entries columns", () => {
			assert.ok(columns.length > 0);
			assert.equal(columns.length, EXPECTED_COLUMNS.length);
			assert.deepEqual(
				columns.map(({ name }) => name),
				EXPECTED_COLUMNS,
			);
		});
		console.info(
			`[Story 3.1 counters] files=${files.length}; modes=${modes.length}; corpora=${corpora.length}; columns=${columns.length}`,
		);
	});
});
