// Story 4.5 ATDD freeze — I01 (L3): fresh read on every open/return over real
// migrated `node:sqlite` (the 2.3/3.1/3.9 harness pattern). No schema/migration
// change: the shipped chain runs as-is. SQL evidence selects stored values, SQL
// types and null predicates — component simulations never establish database
// facts, and this suite never asserts presentation (the L2 render suite owns
// the display boundary).
//
// Receipt split recorded in the ATDD checklist: I01's body-reflects-re-read RED
// half is a DISPLAYED-facts assertion and therefore executes at the L2 display
// boundary (the node lane cannot render); the halves below are the brief's
// green-protective lifecycle/read-only census and execute against the shipped
// 2.4 seam at scaffold time.
//
// Fresh-read contract under proof (AC1a; 4.5-INT-001; R45-1): the doorway passes
// the ID and nothing else — the seam re-queries by construction, so a stale
// result set captured earlier can never win and every open/return sees the
// current truth. The test mutates STORED facts directly (the harness is the
// only writer); production stays read-only (census below).

import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
// Story 4.7 scaffold: the contracted edit pre-fill decisions (the deliberately
// wrong RED stub — replaced by production code at implementation, 3.8
// draft-payload precedent).
import { decideFlavorTags, decideSliderValue, decideTextValue } from "./edit-form-decisions.ts";
import { projectEntryDetail } from "./entry-detail-projection.ts";
import { type EntryRow, readEntryRow } from "./entry-read.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";

const FIXT_ID = "fixt-entry-4501";
const FIXT_ID_SECOND = "fixt-entry-4502";
// Story 4.6 I01 fixture ids: a row whose verdict sits outside the locked
// NFR-8 vocabulary, and a row with an unparseable logged_at (FR-22 "corrupt"
// drivers — both are STORED rows the seam returns; the projection is the
// unreadable decision).
const FIXT_ID_CORRUPT_VERDICT = "fixt-entry-corrupt-verdict";
const FIXT_ID_CORRUPT_LOGGED = "fixt-entry-corrupt-logged";
// Automation expansion (4.7-I01 cont.): the brief's planned malformed-optional
// fixture class — a READABLE row whose optionals store malformed shapes the
// LIVE schema can hold (a JSON array with a non-string member; a non-numeric
// slider TEXT). Required fields stay intact; the optionals must resolve
// absent, never fabricate, never block readability.
const FIXT_ID_MALFORMED = "fixt-entry-malformed-optional";

// Story 4.6 I01: the minimal injected projection options for the unreadable
// driver — the L3 boundary proves the null DECISION over stored shapes; the
// full option matrix is U01's (entry-detail-projection.atdd.test.ts).
const PROJECTION_OPTIONS = {
	typeLabels: { scotch: "Scotch" },
	fallbackTemplate: "Untitled {type}",
	loggedTemplate: "Logged {date}",
	originLabelFor: (_type: string, origin: string | null) => origin,
	flavorLabelFor: (tagId: string) => (tagId === "flavor-smoke" ? "Smoke" : null),
} as const;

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

function seedValues(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		id: FIXT_ID,
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		name_override: null,
		origin: "islay",
		flavor_tags: JSON.stringify(["flavor-smoke", "flavor-vanilla"]),
		slider_sweet_dry: 0.25,
		slider_light_full: 0.75,
		slider_smooth_punchy: 0.5,
		verdict: "Loved",
		notes: "Sherry depth with a long peat finish.",
		price_paid: "£85",
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-08T04:00:00.000Z",
		...overrides,
	};
}

function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

function seedEntry(
	db: DatabaseSync,
	overrides: Record<string, unknown> = {},
): Record<string, unknown> {
	const values = seedValues(overrides);
	const columns = ENTRY_COLUMNS.map((column) => `"${column}"`).join(", ");
	const placeholders = ENTRY_COLUMNS.map(() => "?").join(", ");
	db.prepare(`INSERT INTO "entries" (${columns}) VALUES (${placeholders})`).run(
		...(ENTRY_COLUMNS.map((column) => values[column]) as never[]),
	);
	return values;
}

function queryRowsOver(db: DatabaseSync) {
	return async (sql: string, params: readonly unknown[]) =>
		db.prepare(sql).all(...(params as never[])) as Array<Record<string, unknown>>;
}

function recordingQueryOver(
	db: DatabaseSync,
	statements: Array<{ sql: string; params: readonly unknown[] }>,
) {
	const queryRows = queryRowsOver(db);
	return async (sql: string, params: readonly unknown[]) => {
		statements.push({ sql, params });
		return queryRows(sql, params);
	};
}

function dumpEntries(db: DatabaseSync): Array<Record<string, unknown>> {
	return db.prepare(`SELECT * FROM "entries" ORDER BY "id" ASC`).all() as Array<
		Record<string, unknown>
	>;
}

function asEntryRow(row: EntryRow | null): EntryRow {
	assert.notEqual(row, null, "the seeded row reads back through the shipped seam");
	return row!;
}

describe("Story 4.5 entry detail fresh-read data acceptance (I01, real migrated SQLite)", () => {
	test("4.5-I01 [P1] fresh read on every open: seed → read → mutate stored facts (+ a second row) → re-read exposes ONLY current truth; the stale captured result set can never win", async () => {
		const db = openMigratedDb();
		const stored = seedEntry(db);
		const query = { queryRows: queryRowsOver(db) } as never;

		const first = asEntryRow(await readEntryRow(query, FIXT_ID));
		// Baseline guard: the first read reflects the seeded truth.
		assert.equal(first.data.verdict, stored.verdict);
		assert.equal(first.data.name_override, null);

		// Mutate the SAME row's stored facts and write a second row — the next
		// open must see the mutated truth and nothing else.
		db.prepare(
			`UPDATE "entries" SET "name_override" = ?, "verdict" = ?, "slider_sweet_dry" = ?, "notes" = ?, "price_paid" = ?, "flavor_tags" = ? WHERE "id" = ?`,
		).run(
			"Glenfarclas 25",
			"Disliked",
			0.9,
			"Mutated after the first read.",
			"$210",
			JSON.stringify(["flavor-honey"]),
			FIXT_ID,
		);
		seedEntry(db, {
			id: FIXT_ID_SECOND,
			verdict: "Fine",
			distillery: "Springbank",
			expression: null,
			flavor_tags: "[]",
			slider_sweet_dry: null,
			slider_light_full: null,
			slider_smooth_punchy: null,
			notes: null,
			price_paid: null,
		});

		const second = asEntryRow(await readEntryRow(query, FIXT_ID));
		// ONLY current truth: every mutated field equals the mutated stored value.
		assert.equal(second.id, FIXT_ID, "the second row never leaks into the id-addressed read");
		assert.equal(second.data.verdict, "Disliked");
		assert.equal(second.data.name_override, "Glenfarclas 25");
		assert.equal(second.data.slider_sweet_dry, 0.9);
		assert.equal(second.data.notes, "Mutated after the first read.");
		assert.equal(second.data.price_paid, "$210");
		assert.deepEqual(JSON.parse(second.data.flavor_tags as string), ["flavor-honey"]);
		// The stale captured result set (first) can never win: its facts no longer
		// match stored truth, and the fresh read is a distinct result.
		assert.equal(first.data.verdict, "Loved");
		assert.notDeepEqual(second, first);
		// Consecutive re-reads are identical — the seam re-queries by construction
		// (no hidden cache between opens).
		const third = await readEntryRow(query, FIXT_ID);
		assert.deepEqual(third, second);
	});

	test("4.5-I01 [P1] stored values, SQL types and null predicates prove the presence matrix's database side: nullable REAL sliders, JSON-text flavor_tags, verbatim price_paid", async () => {
		const db = openMigratedDb();
		const stored = seedEntry(db);
		seedEntry(db, {
			id: FIXT_ID_SECOND,
			flavor_tags: "[]",
			slider_sweet_dry: null,
			slider_light_full: null,
			slider_smooth_punchy: null,
			notes: null,
			price_paid: null,
		});

		// SQL types selected from the engine itself (never inferred from JS alone).
		const typeOf = (column: string, id: string): string => {
			const row = db
				.prepare(`SELECT typeof("${column}") AS t FROM "entries" WHERE "id" = ?`)
				.get(id) as { t: string } | undefined;
			return row?.t ?? "missing";
		};
		assert.equal(typeOf("slider_sweet_dry", FIXT_ID), "real");
		assert.equal(typeOf("slider_light_full", FIXT_ID), "real");
		assert.equal(typeOf("slider_smooth_punchy", FIXT_ID), "real");
		assert.equal(typeOf("slider_sweet_dry", FIXT_ID_SECOND), "null");
		assert.equal(typeOf("slider_light_full", FIXT_ID_SECOND), "null");
		assert.equal(typeOf("slider_smooth_punchy", FIXT_ID_SECOND), "null");
		assert.equal(typeOf("flavor_tags", FIXT_ID), "text");
		assert.equal(typeOf("price_paid", FIXT_ID), "text");
		assert.equal(typeOf("notes", FIXT_ID), "text");
		assert.equal(typeOf("price_paid", FIXT_ID_SECOND), "null");
		assert.equal(typeOf("notes", FIXT_ID_SECOND), "null");

		// Null predicates: each absent column selects exactly the unanswered row —
		// the database side of the per-slider presence matrix.
		for (const column of [
			"slider_sweet_dry",
			"slider_light_full",
			"slider_smooth_punchy",
			"notes",
			"price_paid",
		]) {
			const nullIds = (
				db.prepare(`SELECT "id" FROM "entries" WHERE "${column}" IS NULL`).all() as Array<{
					id: string;
				}>
			).map((row) => row.id);
			const nonNullIds = (
				db.prepare(`SELECT "id" FROM "entries" WHERE "${column}" IS NOT NULL`).all() as Array<{
					id: string;
				}>
			).map((row) => row.id);
			assert.deepEqual(
				nullIds,
				[FIXT_ID_SECOND],
				`${column} IS NULL selects exactly the unanswered row`,
			);
			assert.deepEqual(
				nonNullIds,
				[FIXT_ID],
				`${column} IS NOT NULL selects exactly the answered row`,
			);
		}

		// Stored values through the shipped seam: REAL numbers, JSON text, verbatim
		// price — and the unanswered row exposes explicit nulls (never undefined,
		// never a midpoint).
		const query = { queryRows: queryRowsOver(db) } as never;
		const answered = asEntryRow(await readEntryRow(query, FIXT_ID));
		assert.equal(typeof answered.data.slider_sweet_dry, "number");
		assert.equal(Number.isFinite(answered.data.slider_sweet_dry), true);
		assert.equal(answered.data.slider_sweet_dry, stored.slider_sweet_dry);
		assert.equal(typeof answered.data.flavor_tags, "string");
		assert.deepEqual(JSON.parse(answered.data.flavor_tags as string), [
			"flavor-smoke",
			"flavor-vanilla",
		]);
		assert.equal(answered.data.price_paid, "£85");
		const unanswered = asEntryRow(await readEntryRow(query, FIXT_ID_SECOND));
		assert.equal(unanswered.data.slider_sweet_dry, null);
		assert.equal(unanswered.data.slider_light_full, null);
		assert.equal(unanswered.data.slider_smooth_punchy, null);
		assert.equal(unanswered.data.notes, null);
		assert.equal(unanswered.data.price_paid, null);
	});

	test("4.5-I01 [P1] read-only census: exactly ONE SELECT per read with the id as its one parameter; no write statement ever executes; the database is unchanged across reads", async () => {
		const db = openMigratedDb();
		seedEntry(db);
		seedEntry(db, { id: FIXT_ID_SECOND, verdict: "Fine" });
		const before = dumpEntries(db);

		const statements: Array<{ sql: string; params: readonly unknown[] }> = [];
		const recording = { queryRows: recordingQueryOver(db, statements) } as never;
		await readEntryRow(recording, FIXT_ID);
		await readEntryRow(recording, FIXT_ID_SECOND);

		assert.equal(
			statements.length,
			2,
			"each open/read issues exactly one statement against the store",
		);
		for (const [index, statement] of statements.entries()) {
			assert.equal(/^SELECT\b/i.test(statement.sql), true, `statement ${index} is a SELECT`);
			assert.equal(
				/\b(INSERT|UPDATE|DELETE|ALTER|DROP|CREATE|REPLACE|VACUUM)\b/i.test(statement.sql),
				false,
				`statement ${index} carries no write keyword — a READ seam never writes`,
			);
			assert.equal(
				statement.sql.includes('"entries"'),
				true,
				`statement ${index} targets the entries table`,
			);
		}
		assert.deepEqual(
			statements.map((statement) => statement.params),
			[[FIXT_ID], [FIXT_ID_SECOND]],
			"each read carries its declared single id parameter",
		);
		assert.deepEqual(dumpEntries(db), before, "reads leave every stored row byte-identical");
	});

	// Story 4.6 I01 — the FR-22 entry-missing/corrupt database side (green
	// guard: the shipped seam + projection already decide these shapes; the
	// full-page error SURFACE is L2's and is never asserted here).
	test("4.6-I01 [P1] entry-missing/corrupt database shapes (the FR-22 database side; the error-surface mapping is L2's): an absent id resolves null; unreadable stored rows (verdict outside the locked vocabulary / unparseable logged_at) project to null; the read stays read-only", async () => {
		const db = openMigratedDb();
		seedEntry(db);
		// The live schema's entries_verdict_check makes a corrupt verdict
		// UNSTOREABLE through the app — the unreadable-verdict path exists for
		// rows that arrive out-of-band (pre-constraint migrations, tampering).
		// The harness is the only writer; it plants the corrupt row with the
		// CHECK pragma explicitly suspended for that one statement and restored
		// immediately (production never writes this table's verdicts).
		db.exec("PRAGMA ignore_check_constraints = ON;");
		seedEntry(db, { id: FIXT_ID_CORRUPT_VERDICT, verdict: "Transcendent" });
		db.exec("PRAGMA ignore_check_constraints = OFF;");
		seedEntry(db, { id: FIXT_ID_CORRUPT_LOGGED, logged_at: "not-a-timestamp" });
		const before = dumpEntries(db);
		const query = { queryRows: queryRowsOver(db) } as never;

		// T2's database side: an id with no row resolves null (never throws,
		// never fabricates a row).
		assert.equal(await readEntryRow(query, "absent-fixt-id"), null);

		// T3's database side: the row EXISTS — the seam returns the stored row;
		// the projection's defensive parse is the unreadable driver (FR-22
		// "corrupt" → the full-page error surface is the page's mapping).
		const corruptVerdict = asEntryRow(await readEntryRow(query, FIXT_ID_CORRUPT_VERDICT));
		assert.equal(projectEntryDetail(corruptVerdict, PROJECTION_OPTIONS), null);
		const corruptLogged = asEntryRow(await readEntryRow(query, FIXT_ID_CORRUPT_LOGGED));
		assert.equal(projectEntryDetail(corruptLogged, PROJECTION_OPTIONS), null);

		// Selectivity control: the readable seeded row still projects (the
		// unreadable arms are selective, never a blanket null).
		const readable = asEntryRow(await readEntryRow(query, FIXT_ID));
		assert.notEqual(projectEntryDetail(readable, PROJECTION_OPTIONS), null);

		// Read-only census: every read left the stored rows byte-identical.
		assert.deepEqual(dumpEntries(db), before);
	});
});

// ---------------------------------------------------------------------------
// Story 4.7 ATDD RED scaffolds — 4.7-I01 (edit pre-fill database side; the
// L3 boundary over the SAME shipped seam). The edit page's pre-fill INPUTS
// derive from these stored shapes through the contracted decision seam
// (`edit-form-decisions.ts` — the 3.8 draft-payload scaffold precedent, a
// deliberately wrong RED stub replaced at implementation). The stored-value /
// SQL-type / null-predicate halves are the green-protective database evidence;
// the decision-seam halves are the behavioral REDs feeding R1/R8. This suite
// never asserts presentation (the L2 render suite owns the display boundary).
// ---------------------------------------------------------------------------

describe("Story 4.7 edit pre-fill database side (4.7-I01 RED scaffolds, real migrated SQLite)", () => {
	test("4.7-I01 [P1] stored values, SQL types and null predicates prove the edit pre-fill's database side: nullable REAL sliders, JSON-text flavor_tags, verbatim optionals, logged time retained — read-only", async () => {
		const db = openMigratedDb();
		const sparse = seedEntry(db, {
			slider_sweet_dry: null,
			slider_light_full: null,
			slider_smooth_punchy: null,
			notes: null,
			price_paid: null,
			origin: null,
			flavor_tags: "[]",
			name_override: null,
			distillery: null,
			expression: null,
		});
		const rich = seedEntry(db, {
			id: FIXT_ID_SECOND,
			name_override: "The Last Pour",
			origin: "islay",
			flavor_tags: JSON.stringify(["flavor-smoke", "retired-oak-1983"]),
			slider_sweet_dry: 0.25,
			slider_light_full: 0.75,
			slider_smooth_punchy: 0,
			notes: "Sherry depth\nwith a long finish.",
			price_paid: "£85",
		});
		const before = dumpEntries(db);
		const query = { queryRows: queryRowsOver(db) } as never;

		// Sparse stored row: every optional column is an explicit SQL NULL — the
		// pre-fill input is "absent", never fabricated (hollow sliders, empty
		// fields). The logged time is retained verbatim (never editable).
		const sparseRow = asEntryRow(await readEntryRow(query, FIXT_ID));
		assert.equal(sparseRow.data.slider_sweet_dry, null);
		assert.equal(sparseRow.data.slider_light_full, null);
		assert.equal(sparseRow.data.slider_smooth_punchy, null);
		assert.equal(sparseRow.data.notes, null);
		assert.equal(sparseRow.data.price_paid, null);
		assert.equal(sparseRow.data.origin, null);
		// flavor_tags is NOT NULL in the live schema: the sparse empty selection
		// stores the empty JSON array (the 4.5 harness's sparse fixture shape).
		assert.equal(sparseRow.data.flavor_tags, "[]");
		assert.equal(sparseRow.data.logged_at, sparse.logged_at);
		// Rich stored row: values round-trip byte-exact through the seam — the
		// stored ZERO slider is a REAL 0 (a value, never unset), flavor_tags is
		// JSON text carrying the held retired id verbatim.
		const richRow = asEntryRow(await readEntryRow(query, FIXT_ID_SECOND));
		assert.equal(richRow.data.slider_smooth_punchy, 0);
		assert.equal(richRow.data.name_override, rich.name_override);
		assert.equal(richRow.data.price_paid, rich.price_paid);
		assert.equal(richRow.data.notes, rich.notes);
		assert.deepEqual(JSON.parse(richRow.data.flavor_tags as string), [
			"flavor-smoke",
			"retired-oak-1983",
		]);
		assert.equal(richRow.data.logged_at, rich.logged_at);
		// SQL type predicates: sliders are nullable REAL (zero stores as 0.0,
		// unset stores as NULL — typeof null === "object" in node:sqlite).
		const typeOf = (column: string, id: string): string =>
			(
				db.prepare(`SELECT typeof("${column}") AS t FROM "entries" WHERE "id" = ?`).get(id) as {
					t: string;
				}
			).t;
		assert.equal(typeOf("slider_smooth_punchy", FIXT_ID_SECOND), "real");
		assert.equal(typeOf("slider_sweet_dry", FIXT_ID), "null");
		// Read-only census: every read left the stored rows byte-identical.
		assert.deepEqual(dumpEntries(db), before);
	});

	test("4.7-I01 [P1] the edit pre-fill decisions over REAL stored rows (T1/T2 database side; RED scaffold arms): stored shapes feed the decision seam — unset-null, cleared-accepted, tolerant flavor parse with held-id verbatim survival; unreadable drivers stay readable at the seam (the unreadable DECISION is the page's)", async () => {
		const db = openMigratedDb();
		// Scaffold-oracle correction (4.7 DEV, the recorded I01 fixture-defect
		// class): the arms assert the RICH stored shape (the render suite's RICH
		// fixture — stored ZERO slider, override name, multiline notes, held
		// retired flavor id) AND the SPARSE stored shape (explicit SQL NULLs),
		// but the scaffold seeded only the harness defaults and read the SAME id
		// for both. Both shapes are seeded explicitly now (the sparse row keeps
		// the harness's sparse shape — flavor_tags NOT NULL stores "[]").
		seedEntry(db, {
			slider_smooth_punchy: 0,
			name_override: "The Last Pour",
			notes: "Sherry depth\nwith a long finish.",
			flavor_tags: JSON.stringify(["flavor-smoke", "retired-oak-1983"]),
		});
		seedEntry(db, {
			id: FIXT_ID_SECOND,
			slider_sweet_dry: null,
			slider_light_full: null,
			slider_smooth_punchy: null,
			notes: null,
			price_paid: null,
			origin: null,
			flavor_tags: "[]",
			name_override: null,
			distillery: null,
			expression: null,
		});
		// The live schema's entries_verdict_check (4.6 I01 harness note): the
		// harness plants the out-of-band corrupt row with the CHECK pragma
		// explicitly suspended for that one statement and restored immediately.
		db.exec("PRAGMA ignore_check_constraints = ON;");
		seedEntry(db, {
			id: FIXT_ID_CORRUPT_VERDICT,
			verdict: "Transcendent",
		});
		db.exec("PRAGMA ignore_check_constraints = OFF;");
		seedEntry(db, { id: FIXT_ID_CORRUPT_LOGGED, logged_at: "not-a-timestamp" });
		const before = dumpEntries(db);
		const query = { queryRows: queryRowsOver(db) } as never;

		// T2's database side: the unreadable drivers read back FINE through the
		// seam (the rows EXIST — the unreadable DECISION is the page's, L2).
		const corruptVerdict = asEntryRow(await readEntryRow(query, FIXT_ID_CORRUPT_VERDICT));
		assert.equal(corruptVerdict.data.verdict, "Transcendent");
		const corruptLogged = asEntryRow(await readEntryRow(query, FIXT_ID_CORRUPT_LOGGED));
		assert.equal(corruptLogged.data.logged_at, "not-a-timestamp");

		// The pre-fill decisions over the real rich row (the RICH fixture's
		// stored shapes): unset-null (the REAL 0 stays a value), cleared-accepted
		// (verbatim optionals), tolerant flavor parse with held-id survival.
		// RED: the scaffold stub fabricates midpoints, inverts cleared values,
		// and drops held ids (the story's named failure modes).
		const richRow = asEntryRow(await readEntryRow(query, FIXT_ID));
		assert.equal(decideSliderValue(richRow.data.slider_smooth_punchy), 0);
		assert.equal(decideSliderValue(richRow.data.slider_sweet_dry), 0.25);
		assert.equal(decideSliderValue(richRow.data.slider_light_full), 0.75);
		assert.equal(decideTextValue(richRow.data.name_override), "The Last Pour");
		assert.equal(decideTextValue(richRow.data.notes), "Sherry depth\nwith a long finish.");
		assert.equal(decideTextValue(richRow.data.price_paid), "£85");
		assert.deepEqual(decideFlavorTags(JSON.parse(richRow.data.flavor_tags as string)), [
			"flavor-smoke",
			"retired-oak-1983",
		]);

		// The sparse row's explicit SQL NULLs resolve ABSENT — never fabricated.
		const sparseRow = asEntryRow(await readEntryRow(query, FIXT_ID_SECOND));
		assert.equal(decideSliderValue(sparseRow.data.slider_sweet_dry), null);
		assert.equal(decideTextValue(sparseRow.data.notes), null);
		assert.equal(decideTextValue(sparseRow.data.price_paid), null);
		assert.deepEqual(decideFlavorTags(JSON.parse(sparseRow.data.flavor_tags as string)), []);

		// Read-only census: every read left the stored rows byte-identical.
		assert.deepEqual(dumpEntries(db), before);
	});

	// Automation expansion (4.7-I01 cont.; the planned malformed-optional
	// fixture class with no executable coverage after the DEV pass).
	test("4.7-I01 [P1] (cont.) malformed-optional stored shapes stay READABLE rows: the seam returns them verbatim (a JSON array with a non-string member, a non-numeric slider TEXT) and the pre-fill decisions resolve absent — never crash, never fabricate, never block readability (read-only)", async () => {
		const db = openMigratedDb();
		// Live-schema-reachable malformed optionals only: the shipped CHECK
		// (entries_flavor_tags_json_array_check) rejects a top-level non-array
		// at write time, so the reachable malformed shape is a stored ARRAY with
		// a non-string member; the REAL slider affinity stores non-numeric TEXT
		// as TEXT (no CHECK).
		seedEntry(db, {
			id: FIXT_ID_MALFORMED,
			flavor_tags: '[1, "flavor-smoke"]',
			slider_sweet_dry: "half",
		});
		const before = dumpEntries(db);
		const query = { queryRows: queryRowsOver(db) } as never;

		// Verbatim seam truth: the malformed optionals are stored TEXT the seam
		// returns untouched; the required drivers stay intact (a malformed
		// optional never blocks readability — the unreadable DECISION keys only
		// on type/verdict/logged_at, the page's).
		const row = asEntryRow(await readEntryRow(query, FIXT_ID_MALFORMED));
		assert.equal(row.data.flavor_tags, '[1, "flavor-smoke"]');
		assert.equal(row.data.slider_sweet_dry, "half");
		assert.equal(row.data.type, "scotch");
		assert.equal(row.data.verdict, "Loved");
		assert.equal(row.data.logged_at, "2026-07-30T23:30:00.000Z");

		// The pre-fill decisions over the real stored shapes are TOLERANT —
		// non-string members drop (the string member survives in stored order),
		// the slider TEXT resolves absent; nothing crashes, nothing fabricates;
		// the intact optionals keep their truth.
		assert.equal(decideSliderValue(row.data.slider_sweet_dry), null);
		assert.deepEqual(decideFlavorTags(JSON.parse(row.data.flavor_tags as string)), [
			"flavor-smoke",
		]);
		assert.equal(decideTextValue(row.data.notes), "Sherry depth with a long peat finish.");
		assert.equal(decideTextValue(row.data.price_paid), "£85");

		// SQL type predicates: the malformed slider shape stores as TEXT — the
		// REAL affinity never silently coerces junk into a fabricated value.
		const typeOf = (column: string, id: string): string =>
			(
				db.prepare(`SELECT typeof("${column}") AS t FROM "entries" WHERE "id" = ?`).get(id) as {
					t: string;
				}
			).t;
		assert.equal(typeOf("slider_sweet_dry", FIXT_ID_MALFORMED), "text");

		// Read-only census: every read left the stored rows byte-identical.
		assert.deepEqual(dumpEntries(db), before);
	});
});
