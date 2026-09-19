// Story 6.1 ATDD RED scaffold — L1b real migrated SQLite read-truth lane
// (test-design-story-6-1 §6.1-I01; story Task 1; interleave contract).
// persistenceArmRequired: NO — the share flow writes nothing; this lane proves
// DECISION CORRECTNESS over REAL stored shapes (named / unnamed / whitespace-
// identity / unreadable rows seeded through the schema-shaped insert path),
// read back through the PRODUCTION `readEntryRow` seam and decided through the
// PRODUCTION decision module. It is store-reading evidence, never
// persisted-effect evidence for anything the flow writes (it writes nothing).
//
// The share decision module (`share-decisions.ts`) is the DEV-phase seam and
// does not exist yet — every I01 arm REDs on the named missing-module
// assertion (4.2/5.5 loader precedent: the failed dynamic import is CAUGHT per
// test, never a suite-load failure), AFTER the real seed/read machinery has
// run so the RED is never a vacuous zero-work. A committed scaffold counts as
// a freeze receipt only after at least one wrapper execution.
//
// Unreadable-shape induction stays same-runtime and real (the 4.6-I01
// precedent): the live schema's entries_verdict_check makes a corrupt verdict
// UNSTOREABLE through the app, so the harness plants that one row with the
// CHECK pragma explicitly suspended for that one statement and restored
// immediately (production never writes this table's verdicts).

import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { VERDICTS } from "@forgetfuldrinker/domain";
import { readEntryRow } from "./entry-read.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";

type ShareTargetId = "friend" | "ai-find-similar" | "ai-buy";

type TargetAvailability = { available: boolean; reasonKey?: string };

type ShareDecisionsModule = {
	SHARE_TARGET_ORDER: readonly ShareTargetId[];
	isEntryUnnamed: (snapshot: Record<string, unknown>) => boolean;
	decideTargetAvailability: (
		snapshot: Record<string, unknown>,
	) => Record<ShareTargetId, TargetAvailability>;
	projectShareInputs: (
		snapshot: Record<string, unknown>,
		target: ShareTargetId,
	) => Record<string, unknown> | null;
};

const BUY_REASON_CELL_61 = "shareBuyNeedsNameReason";

const FIXT_ID_NAMED_61 = "fixt-entry-share-named";
const FIXT_ID_UNNAMED_61 = "fixt-entry-share-unnamed";
const FIXT_ID_WHITESPACE_61 = "fixt-entry-share-whitespace";
const FIXT_ID_BLANK_TYPE_61 = "fixt-entry-share-blank-type";
const FIXT_ID_CORRUPT_VERDICT_61 = "fixt-entry-share-corrupt-verdict";
const FIXT_ID_CORRUPT_LOGGED_61 = "fixt-entry-share-corrupt-logged";

const ENTRY_COLUMNS_61 = [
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

function seedValues61(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		id: FIXT_ID_NAMED_61,
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		name_override: "The Last Pour",
		origin: "islay",
		flavor_tags: JSON.stringify(["flavor-smoke", "flavor-vanilla"]),
		slider_sweet_dry: 0.25,
		slider_light_full: 0.75,
		slider_smooth_punchy: 0,
		verdict: "Loved",
		notes: "Sherry depth with a long finish.",
		price_paid: "£85",
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-16T00:00:00.000Z",
		...overrides,
	};
}

function openMigratedDb61(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

function seedEntry61(
	db: DatabaseSync,
	overrides: Record<string, unknown> = {},
): Record<string, unknown> {
	const values = seedValues61({ id: FIXT_ID_NAMED_61, ...overrides });
	const columns = ENTRY_COLUMNS_61.map((column) => `"${column}"`).join(", ");
	const placeholders = ENTRY_COLUMNS_61.map(() => "?").join(", ");
	db.prepare(`INSERT INTO "entries" (${columns}) VALUES (${placeholders})`).run(
		...(ENTRY_COLUMNS_61.map((column) => values[column]) as never[]),
	);
	return values;
}

function queryRowsOver61(db: DatabaseSync) {
	return async (sql: string, params: readonly unknown[]) =>
		db.prepare(sql).all(...(params as never[])) as Array<Record<string, unknown>>;
}

function dumpEntries61(db: DatabaseSync): Array<Record<string, unknown>> {
	return db.prepare(`SELECT * FROM "entries" ORDER BY "id" ASC`).all() as Array<
		Record<string, unknown>
	>;
}

/** The 4.7-class readability oracle, computed HERE (never from the module). */
function readableOracle61(data: Record<string, unknown>): boolean {
	if (typeof data.type !== "string" || data.type.trim().length === 0) return false;
	if (typeof data.verdict !== "string" || !(VERDICTS as readonly string[]).includes(data.verdict)) {
		return false;
	}
	if (typeof data.logged_at !== "string") return false;
	return Number.isFinite(new Date(data.logged_at).getTime());
}

async function loadShareDecisionsModule61(): Promise<ShareDecisionsModule | null> {
	try {
		return (await import("./share-decisions.ts")) as ShareDecisionsModule;
	} catch (error) {
		if (error instanceof Error && /Cannot find module|ERR_MODULE_NOT_FOUND/.test(error.message)) {
			return null;
		}
		throw error;
	}
}

async function requireShareDecisionsModule61(caseId: string): Promise<ShareDecisionsModule> {
	const mod = await loadShareDecisionsModule61();
	assert.notEqual(
		mod,
		null,
		`${caseId} RED: the share decision module (share-decisions.ts) is not implemented — the real-shape arms cannot decide through the production seam`,
	);
	assert.equal(typeof mod?.isEntryUnnamed, "function", `${caseId} RED: isEntryUnnamed is absent`);
	assert.equal(
		typeof mod?.decideTargetAvailability,
		"function",
		`${caseId} RED: decideTargetAvailability is absent`,
	);
	return mod as ShareDecisionsModule;
}

describe("share-decisions over real migrated SQLite (6.1-I01)", () => {
	test("6.1-I01 I01-1 [P1] a seeded NAMED row decides named (buy available) through the production read seam", async () => {
		const db = openMigratedDb61();
		seedEntry61(db);
		const query = { queryRows: queryRowsOver61(db) } as never;
		const row = await readEntryRow(query, FIXT_ID_NAMED_61);
		assert.notEqual(row, null, "the seeded named row reads back through the shipped seam");
		const mod = await requireShareDecisionsModule61("6.1-I01-1");
		assert.equal(mod.isEntryUnnamed(row!.data), false, "the named row is named");
		const availability = mod.decideTargetAvailability(row!.data);
		assert.equal(availability["ai-buy"].available, true, "buy is available for the named row");
	});

	test("6.1-I01 I01-2 [P1] a seeded UNNAMED row (all three facts NULL) decides unnamed (buy disabled with the reason) through the production read seam", async () => {
		const db = openMigratedDb61();
		seedEntry61(db, {
			id: FIXT_ID_UNNAMED_61,
			name_override: null,
			distillery: null,
			expression: null,
		});
		const query = { queryRows: queryRowsOver61(db) } as never;
		const row = await readEntryRow(query, FIXT_ID_UNNAMED_61);
		assert.notEqual(row, null, "the seeded unnamed row reads back through the shipped seam");
		const mod = await requireShareDecisionsModule61("6.1-I01-2");
		assert.equal(mod.isEntryUnnamed(row!.data), true, "the all-facts-NULL row is unnamed");
		const availability = mod.decideTargetAvailability(row!.data);
		assert.equal(availability["ai-buy"].available, false, "buy is disabled for the unnamed row");
		assert.equal(
			availability["ai-buy"].reasonKey,
			BUY_REASON_CELL_61,
			"the disabled buy row carries the frozen reason cell reference",
		);
	});

	test("6.1-I01 I01-3 [P1] a seeded WHITESPACE-IDENTITY row decides unnamed — real stored whitespace truth, not only synthetic objects", async () => {
		const db = openMigratedDb61();
		seedEntry61(db, {
			id: FIXT_ID_WHITESPACE_61,
			name_override: "   ",
			distillery: "\t",
			expression: "\n",
		});
		const query = { queryRows: queryRowsOver61(db) } as never;
		const row = await readEntryRow(query, FIXT_ID_WHITESPACE_61);
		assert.notEqual(row, null, "the seeded whitespace row reads back through the shipped seam");
		// Oracle sanity: the STORED bytes really are whitespace (not normalized away).
		assert.equal(row!.data.name_override, "   ");
		assert.equal(row!.data.distillery, "\t");
		const mod = await requireShareDecisionsModule61("6.1-I01-3");
		assert.equal(
			mod.isEntryUnnamed(row!.data),
			true,
			"stored whitespace identity facts are NOT naming facts (trimmed non-blank = present)",
		);
	});

	test("6.1-I01 I01-4 [P1] unreadable stored shapes (blank type / verdict outside the locked vocabulary / unparseable logged_at) reject exactly as the 4.7 read boundary — the page-level funnel is C02-3's evidence", async () => {
		const db = openMigratedDb61();
		// The selectivity control: a readable row seeded in THIS database.
		seedEntry61(db);
		seedEntry61(db, { id: FIXT_ID_BLANK_TYPE_61, type: "" });
		// The live schema's entries_verdict_check makes a corrupt verdict
		// UNSTOREABLE through the app — the harness is the only writer; it
		// plants the corrupt row with the CHECK pragma explicitly suspended for
		// that one statement and restored immediately (4.6-I01 precedent).
		db.exec("PRAGMA ignore_check_constraints = ON;");
		seedEntry61(db, { id: FIXT_ID_CORRUPT_VERDICT_61, verdict: "Transcendent" });
		db.exec("PRAGMA ignore_check_constraints = OFF;");
		seedEntry61(db, { id: FIXT_ID_CORRUPT_LOGGED_61, logged_at: "not-a-timestamp" });
		const query = { queryRows: queryRowsOver61(db) } as never;
		const unreadableIds = [
			FIXT_ID_BLANK_TYPE_61,
			FIXT_ID_CORRUPT_VERDICT_61,
			FIXT_ID_CORRUPT_LOGGED_61,
		];
		let checked = 0;
		for (const id of unreadableIds) {
			const row = await readEntryRow(query, id);
			assert.notEqual(
				row,
				null,
				`the unreadable row ${id} still reads back (the seam is shape-only)`,
			);
			assert.equal(
				readableOracle61(row!.data),
				false,
				`the unreadable stored shape ${id} rejects exactly as the 4.7 read boundary`,
			);
			checked += 1;
		}
		// Selectivity control: the readable seeded row still passes the boundary.
		const readable = await readEntryRow(query, FIXT_ID_NAMED_61);
		assert.notEqual(
			readable,
			null,
			"the readable control row reads back through the shipped seam",
		);
		assert.equal(
			readableOracle61(readable!.data),
			true,
			"the readable control passes the boundary",
		);
		assert.equal(checked, 3, "non-vacuity: all three unreadable shapes exercised");
	});

	test("6.1-I01 I01-5 [P1] read-only store companion: after the full read+decide sequence over the seeded store, the `entries` table is byte-identical (row set and stored values unchanged)", async () => {
		const db = openMigratedDb61();
		seedEntry61(db);
		seedEntry61(db, {
			id: FIXT_ID_UNNAMED_61,
			name_override: null,
			distillery: null,
			expression: null,
		});
		seedEntry61(db, {
			id: FIXT_ID_WHITESPACE_61,
			name_override: "  ",
			distillery: null,
			expression: null,
		});
		const before = dumpEntries61(db);
		const query = { queryRows: queryRowsOver61(db) } as never;
		for (const id of [FIXT_ID_NAMED_61, FIXT_ID_UNNAMED_61, FIXT_ID_WHITESPACE_61]) {
			const row = await readEntryRow(query, id);
			assert.notEqual(row, null);
			const mod = await requireShareDecisionsModule61("6.1-I01-5");
			mod.isEntryUnnamed(row!.data);
			mod.decideTargetAvailability(row!.data);
		}
		assert.deepEqual(
			dumpEntries61(db),
			before,
			"the read+decide sequence leaves every stored row byte-identical (the flow performs no writes)",
		);
	});
});
