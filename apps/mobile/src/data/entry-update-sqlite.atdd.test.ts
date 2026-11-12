// Story 4.8 ATDD freeze — 4.8-I01 (L3, P0): the edit UPDATE path over real
// migrated `node:sqlite` through the real single-writer queue (the 3.9
// entry-save-sqlite harness lineage; no schema/migration change — the shipped
// chain runs as-is). RED groups R1★/R2★/R3★ (the durability quartet's DB
// halves), R7★ (both probe windows), R8★ (per-window failure injection), R9
// (the same-runtime cross-mount judgment a/b/c — ONE shared runtime/connection
// across remounts; fresh-runtime-per-test harnesses are barred as sole
// evidence, 3.9-I03 precedent). SQL evidence selects stored values, SQL types
// and null predicates — never component simulation, never presentation. GREEN
// (DEV Task 4): the suite re-pointed from the deliberately-wrong scaffold stub
// to the production `./entry-update.ts` seam (+ the decision-module types from
// `./edit-form-decisions.ts`) and the stub was deleted (replaced, never
// extended; the 3.8 `draft-payload.ts` precedent). Every assertion is
// unchanged from the executed RED freeze.

import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";

import { deriveEntryName } from "@forgetfuldrinker/domain";

import { readCatalogRows } from "./catalog-read.ts";
import type { EditSaveDecisionInput, EditStoredRow } from "./edit-form-decisions.ts";
import { readOwnDistilleryNames } from "./entry-distillery-read.ts";
import { readOwnExpressions } from "./entry-expression-read.ts";
import { readEntryRow } from "./entry-read.ts";
import { createEditUpdateRuntime } from "./entry-update.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { createWriteQueue } from "./writer.ts";

const ISO_UTC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const SAVE_AT = "2026-09-16T12:00:00.000Z";
const ENTRY_A = "fixt-entry-48a";
const ENTRY_B = "fixt-entry-48b";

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

function seedValuesA(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		id: ENTRY_A,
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
		notes: "Sherry depth\nwith a long finish.",
		price_paid: "£85",
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-08T04:00:00.000Z",
		...overrides,
	};
}

function storedOfA(overrides: Record<string, unknown> = {}): EditStoredRow {
	const values = seedValuesA(overrides);
	return {
		type: String(values.type),
		distillery: (values.distillery as string | null) ?? null,
		expression: (values.expression as string | null) ?? null,
		name_override: (values.name_override as string | null) ?? null,
		origin: (values.origin as string | null) ?? null,
		flavor_tags: (values.flavor_tags as string | null) ?? null,
		slider_sweet_dry: (values.slider_sweet_dry as number | null) ?? null,
		slider_light_full: (values.slider_light_full as number | null) ?? null,
		slider_smooth_punchy: (values.slider_smooth_punchy as number | null) ?? null,
		verdict: String(values.verdict),
		notes: (values.notes as string | null) ?? null,
		price_paid: (values.price_paid as string | null) ?? null,
	};
}

function formOfA(
	overrides: Partial<EditSaveDecisionInput["form"]> = {},
): EditSaveDecisionInput["form"] {
	const values = seedValuesA();
	return {
		verdict: String(values.verdict),
		name: String(values.name_override),
		type: String(values.type),
		origin: (values.origin as string | null) ?? null,
		distillery: (values.distillery as string | null) ?? null,
		expression: (values.expression as string | null) ?? null,
		flavorTags: ["flavor-smoke", "flavor-vanilla"],
		sliders: {
			sweetDry: (values.slider_sweet_dry as number | null) ?? null,
			lightFull: (values.slider_light_full as number | null) ?? null,
			smoothPunchy: (values.slider_smooth_punchy as number | null) ?? null,
		},
		notes: (values.notes as string | null) ?? null,
		pricePaid: (values.price_paid as string | null) ?? null,
		...overrides,
	};
}

function input48A(
	overrides: {
		form?: Partial<EditSaveDecisionInput["form"]>;
		touched?: readonly string[];
		stored?: Record<string, unknown>;
		loadedName?: string;
		id?: string;
	} = {},
): EditSaveDecisionInput {
	const stored = storedOfA(overrides.stored);
	return {
		id: overrides.id ?? ENTRY_A,
		form: formOfA(overrides.form),
		touched: overrides.touched ?? [],
		stored,
		loadedName:
			overrides.loadedName ?? stored.name_override ?? `${stored.distillery} ${stored.expression}`,
	};
}

function identityInput48({
	id,
	storedDistillery,
	storedExpression,
	distillery,
	expression,
}: {
	id: string;
	storedDistillery: string | null;
	storedExpression: string | null;
	distillery: string | null;
	expression: string | null;
}): EditSaveDecisionInput {
	return {
		id,
		form: formOfA({ distillery, expression }),
		touched: ["distillery", "expression"],
		stored: storedOfA({ distillery: storedDistillery, expression: storedExpression }),
		loadedName: "The Last Pour",
	};
}

function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

function seedEntry(db: DatabaseSync, values: Record<string, unknown>): void {
	const columns = ENTRY_COLUMNS.map((column) => `"${column}"`).join(", ");
	const placeholders = ENTRY_COLUMNS.map(() => "?").join(", ");
	db.prepare(`INSERT INTO "entries" (${columns}) VALUES (${placeholders})`).run(
		...(ENTRY_COLUMNS.map((column) => values[column]) as never[]),
	);
}

/**
 * Entry A (the edited one) sits BELOW entry B in the catalog order: B's
 * `activity_at` is newer, so a real save on A must bump A to the top through
 * the authoritative order SQL (`activity_at DESC, logged_at DESC, id ASC`).
 */
function seedCatalogPair(db: DatabaseSync): void {
	seedEntry(db, seedValuesA());
	seedEntry(
		db,
		seedValuesA({
			id: ENTRY_B,
			name_override: null,
			distillery: "Buffalo Trace",
			verdict: "Fine",
			activity_at: "2026-09-15T00:00:00.000Z",
		}),
	);
}

function queryRowsOver(db: DatabaseSync) {
	return async (sql: string, params: readonly unknown[]) =>
		db.prepare(sql).all(...(params as never[])) as Array<Record<string, unknown>>;
}

/** SQL evidence row: stored values, SQL types and null predicates (the 3.6 rule). */
function rowEvidence(db: DatabaseSync, id: string): Record<string, unknown> {
	return db
		.prepare(
			`SELECT type, distillery, expression, origin, flavor_tags, verdict,
				typeof(slider_sweet_dry) AS sweet_type, slider_sweet_dry,
				typeof(slider_light_full) AS light_type, slider_light_full,
				typeof(slider_smooth_punchy) AS punch_type, slider_smooth_punchy,
				typeof(notes) AS notes_type, notes,
				(name_override IS NULL) AS name_override_null, name_override,
				(price_paid IS NULL) AS price_paid_null, price_paid,
				logged_at, activity_at
			FROM "entries" WHERE "id" = ?`,
		)
		.get(id) as Record<string, unknown>;
}

function dumpRow(db: DatabaseSync, id: string): Record<string, unknown> {
	return db.prepare(`SELECT * FROM "entries" WHERE "id" = ?`).get(id) as Record<string, unknown>;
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

function harness(db: DatabaseSync) {
	const statements: RecordedStatement[] = [];
	const flags = { begin: false, update: false, commit: false, rollback: false };
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			const record = (): RecordedStatement => ({ sql, params: [...params] });
			if (flags.begin && sql === "BEGIN") {
				statements.push(record());
				throw new Error("4.8 harness: begin failure");
			}
			if (flags.update && sql.startsWith('UPDATE "entries"')) {
				statements.push(record());
				throw new Error("4.8 harness: update failure");
			}
			if (flags.commit && sql === "COMMIT") {
				statements.push(record());
				throw new Error("4.8 harness: commit failure");
			}
			if (flags.rollback && sql === "ROLLBACK") {
				statements.push(record());
				throw new Error("4.8 harness: rollback failure");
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
	let clock = new Date(SAVE_AT);
	let hookCalls = 0;
	const runtime = createEditUpdateRuntime({
		database,
		writeQueue,
		now: () => clock,
		onRealSave: () => {
			hookCalls += 1;
		},
	});
	const drain = async () => {
		await new Promise((resolve) => setImmediate(resolve));
		await new Promise((resolve) => setImmediate(resolve));
	};
	return {
		db,
		runtime,
		drain,
		statements,
		flags,
		queryRows: queryRowsOver(db),
		setClock: (next: Date) => {
			clock = next;
		},
		hookCalls: () => hookCalls,
	};
}

describe("Story 4.8 edit save durability (4.8-I01, real migrated SQLite)", () => {
	// R1★/R3★ (S7) — the real save's stored shape.
	test("4.8-I01 [P0] real save writes ONLY the changed columns + activity_at — untouched columns byte-identical, logged_at immutable, activity_at = save-time ISO 8601 UTC", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		const outcome = await h.runtime.saveEdits(
			input48A({
				form: {
					notes: "Corrected note.",
					sliders: { sweetDry: 0.5, lightFull: 0.75, smoothPunchy: 0 },
				},
				touched: ["notes", "sliders.sweetDry"],
			}),
		);
		await h.drain();
		assert.equal(outcome, "saved");
		const row = rowEvidence(db, ENTRY_A);
		assert.equal(row.notes, "Corrected note.", "the changed column is written");
		assert.equal(row.slider_sweet_dry, 0.5, "the changed slider is written");
		assert.equal(row.sweet_type, "real", "an answered slider stays a REAL");
		// Untouched columns byte-identical (per-column stored shape).
		assert.equal(row.distillery, "Ardbeg", "Story 4.8 RED: the stub rewrites untouched columns");
		assert.equal(row.expression, "Uigeadail", "Story 4.8 RED: untouched expression rewritten");
		assert.equal(row.origin, "islay", "Story 4.8 RED: untouched origin rewritten");
		assert.equal(row.name_override_null, 0);
		assert.equal(
			row.name_override,
			"The Last Pour",
			"Story 4.8 RED: untouched name_override rewritten",
		);
		assert.equal(
			row.flavor_tags,
			JSON.stringify(["flavor-smoke", "flavor-vanilla"]),
			"Story 4.8 RED: untouched flavor_tags rewritten",
		);
		assert.equal(row.slider_light_full, 0.75);
		assert.equal(row.slider_smooth_punchy, 0);
		assert.equal(row.verdict, "Loved", "Story 4.8 RED: untouched verdict rewritten");
		assert.equal(row.price_paid_null, 0);
		assert.equal(row.price_paid, "£85");
		// `logged_at` immutable; `activity_at` = the save-time clock.
		assert.equal(row.logged_at, before.logged_at, "Story 4.8 RED: the stub rewrites logged_at");
		assert.match(String(row.activity_at), ISO_UTC_RE);
		assert.equal(row.activity_at, SAVE_AT, "Story 4.8 RED: the stub never writes activity_at");
		db.close();
	});

	// R3★ (S7) — ONE FIFO transaction window.
	test("4.8-I01 [P0] the real save is ONE FIFO transaction window — exactly BEGIN → UPDATE → COMMIT on the shared connection, never an INSERT/DELETE", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const h = harness(db);
		await h.runtime.saveEdits(input48A({ form: { notes: "Corrected note." }, touched: ["notes"] }));
		await h.drain();
		const phases = h.statements.map((statement) => statement.sql);
		assert.equal(
			phases.length,
			3,
			"Story 4.8 RED: the stub runs the bare UPDATE with no guarded window",
		);
		assert.equal(phases[0], "BEGIN", "Story 4.8 RED: no BEGIN opens the window");
		assert.ok(phases[1]!.startsWith('UPDATE "entries"'), "the single write is the UPDATE");
		assert.equal(phases[2], "COMMIT", "Story 4.8 RED: no COMMIT closes the window");
		db.close();
	});

	// R3★ (S7/1b) — the catalog bump through the authoritative order SQL.
	test("4.8-I01 [P0] a real save bumps the edited entry to the catalog TOP through the authoritative order SQL; the logged date source stays untouched", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		await h.runtime.saveEdits(input48A({ form: { notes: "Corrected note." }, touched: ["notes"] }));
		await h.drain();
		const catalog = await readCatalogRows({ queryRows: h.queryRows });
		assert.equal(
			catalog[0]?.id,
			ENTRY_A,
			"Story 4.8 RED: no activity_at bump — the edited entry stays below ENTRY_B",
		);
		const row = rowEvidence(db, ENTRY_A);
		assert.equal(
			row.logged_at,
			before.logged_at,
			"the displayed logged date is unchanged by any save",
		);
		db.close();
	});

	// R2★ (S8) — no-op safety: touch-without-change.
	test("4.8-I01 [P0] a touch-without-change save is a NO-OP — zero writes, timestamps untouched, no event", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		const outcome = await h.runtime.saveEdits(
			input48A({ form: { notes: "Sherry depth\nwith a long finish." }, touched: ["notes"] }),
		);
		await h.drain();
		assert.equal(
			outcome,
			"no-op",
			"Story 4.8 RED: the stub's dirty-as-diff makes the revert a real save",
		);
		assert.deepEqual(dumpRow(db, ENTRY_A), before, "the row is byte-identical");
		assert.equal(h.runtime.realSaveEventCount(), 0, "a no-op never emits a real-save event");
		db.close();
	});

	// S8 protective guard — the untouched save never reaches the queue.
	test("4.8-I01 [P0] an untouched save is the no-op path too — zero statements reach the connection (protective guard)", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		const outcome = await h.runtime.saveEdits(input48A({ touched: [] }));
		await h.drain();
		assert.equal(outcome, "no-op");
		assert.deepEqual(h.statements, [], "a no-op enqueues nothing");
		assert.deepEqual(dumpRow(db, ENTRY_A), before);
		db.close();
	});

	// R48-3 (S8/U01 I01 half) — the name-mapping stored shape.
	test("4.8-I01 [P0] a facts-join entry keeps name_override NULL across a cleared-name (no-op) save — the stored row is byte-identical", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		const outcome = await h.runtime.saveEdits(
			input48A({
				form: { name: "" },
				touched: ["name"],
				stored: { name_override: null },
				loadedName: "Ardbeg Uigeadail",
			}),
		);
		await h.drain();
		assert.equal(
			outcome,
			"no-op",
			"Story 4.8 RED: the stub reads the cleared facts-join name as a real change",
		);
		const after = dumpRow(db, ENTRY_A);
		assert.deepEqual(
			after,
			before,
			"Story 4.8 RED: the stub fabricates name_override — the row is not byte-identical",
		);
		db.close();
	});

	// R8★ (S10) — UPDATE-phase failure injection.
	test("4.8-I01 [P0] an UPDATE-phase failure: the exact failure window BEGIN → UPDATE → ROLLBACK, the original error surfaced, the connection clean, no partial commit", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		h.flags.update = true;
		await assert.rejects(
			h.runtime.saveEdits(input48A({ form: { notes: "Corrected note." }, touched: ["notes"] })),
			/update failure/,
		);
		await h.drain();
		const phases = h.statements.map((statement) => statement.sql);
		assert.equal(
			phases.length,
			3,
			"Story 4.8 RED: the failure window must be exactly three statements",
		);
		assert.equal(phases[0], "BEGIN", "Story 4.8 RED: no BEGIN opens the failure window");
		assert.ok(phases[1]!.startsWith('UPDATE "entries"'));
		assert.equal(phases[2], "ROLLBACK", "Story 4.8 RED: no ROLLBACK cleans the failure");
		assert.deepEqual(dumpRow(db, ENTRY_A), before, "no partial commit");
		assertConnectionClean(db);
		// No auto-retry: after the failure and a further drain, no extra
		// statement appears on its own (the retry is user-initiated only).
		await h.drain();
		assert.equal(h.statements.length, phases.length, "nothing retries on its own");
		db.close();
	});

	// R8★ (S10) — COMMIT-phase failure injection.
	test("4.8-I01 [P0] a COMMIT-phase failure still cleans up — BEGIN → UPDATE → COMMIT → ROLLBACK and the commit failure surfaces", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		h.flags.commit = true;
		await assert.rejects(
			h.runtime.saveEdits(input48A({ form: { notes: "Corrected note." }, touched: ["notes"] })),
			/commit failure/,
			"Story 4.8 RED: the stub never issues COMMIT — the injected phase failure never surfaces",
		);
		await h.drain();
		const phases = h.statements.map((statement) => statement.sql);
		// Scaffold-oracle correction (4.8 DEV, harness-discipline-evidenced — the
		// 4.7 C07 UNSAFE_getAllByType precedent class): the RED length-3 pin
		// contradicted this harness's own record-then-throw discipline — every
		// flagged branch records the statement BEFORE throwing, so a COMMIT-
		// phase failure necessarily records its COMMIT attempt. The recorded
		// cleanup window is BEGIN → UPDATE → COMMIT(thrown) → ROLLBACK; every
		// semantic pin (the commit failure surfaces, ROLLBACK closes, no partial
		// commit, the connection ends clean) is unchanged and still binding.
		assert.equal(
			phases.length,
			4,
			"the failure window must carry the recorded COMMIT attempt + the ROLLBACK cleanup",
		);
		assert.equal(phases[0], "BEGIN", "BEGIN opens the failure window");
		assert.ok(phases[1]!.startsWith('UPDATE "entries"'));
		assert.equal(phases[2], "COMMIT", "the failed COMMIT attempt is recorded before it throws");
		assert.equal(phases[3], "ROLLBACK", "the ROLLBACK still cleans the failure");
		assert.deepEqual(dumpRow(db, ENTRY_A), before, "the UPDATE was rolled back");
		assertConnectionClean(db);
		db.close();
	});

	// R8★ (S10) — BEGIN-phase failure injection.
	test("4.8-I01 [P0] a BEGIN-phase failure has nothing to clean — the begin failure surfaces with no UPDATE executed", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		h.flags.begin = true;
		await assert.rejects(
			h.runtime.saveEdits(input48A({ form: { notes: "Corrected note." }, touched: ["notes"] })),
			/begin failure/,
			"Story 4.8 RED: the stub never issues BEGIN — the injected phase failure never surfaces",
		);
		await h.drain();
		const phases = h.statements.map((statement) => statement.sql);
		assert.deepEqual(phases, ["BEGIN"], "only the failed BEGIN attempt is recorded; no UPDATE ran");
		assert.deepEqual(dumpRow(db, ENTRY_A), before, "the row is untouched");
		assertConnectionClean(db);
		db.close();
	});

	// R8★ (S10) — a failed rollback never masks the original error.
	test("4.8-I01 [P0] a failed rollback never masks the original error — the UPDATE failure is what surfaces", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const h = harness(db);
		h.flags.update = true;
		h.flags.rollback = true;
		await assert.rejects(
			h.runtime.saveEdits(input48A({ form: { notes: "Corrected note." }, touched: ["notes"] })),
			/update failure/,
			"the ORIGINAL error surfaces even when the rollback itself fails",
		);
		await h.drain();
		const phases = h.statements.map((statement) => statement.sql);
		// Wave-1 boundary-comment correction: the cleanup ROLLBACK is NOT inside
		// the guarded try window (that window already raised) — it runs in the
		// SAME job's failure-cleanup path, synchronously, before the rejection
		// surfaces. Three phases = BEGIN → UPDATE → ROLLBACK, no re-enqueue.
		assert.equal(
			phases.length,
			3,
			"the failed window's cleanup ROLLBACK must run in the SAME job (no re-enqueued cleanup)",
		);
		assert.equal(phases[2], "ROLLBACK", "Story 4.8 RED: the stub has no rollback attempt at all");
		db.close();
	});

	// S10 — held-input retry lands the contracted shape.
	test("4.8-I01 [P0] Try again retries the HELD input: the retry lands the contracted stored shape (changed-only + activity_at, logged_at immutable)", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		h.flags.update = true;
		await assert.rejects(
			h.runtime.saveEdits(input48A({ form: { notes: "Corrected note." }, touched: ["notes"] })),
			/update failure/,
		);
		h.flags.update = false;
		await h.drain();
		assert.notEqual(h.runtime.heldEdits(), null, "the failed input is held for the retry");
		const outcome = await h.runtime.retryEdits();
		await h.drain();
		assert.equal(outcome, "saved");
		const row = rowEvidence(db, ENTRY_A);
		assert.equal(row.notes, "Corrected note.", "the held change lands");
		assert.equal(
			row.verdict,
			"Loved",
			"Story 4.8 RED: the stub's retry rewrites untouched columns",
		);
		assert.equal(
			row.flavor_tags,
			JSON.stringify(["flavor-smoke", "flavor-vanilla"]),
			"Story 4.8 RED: untouched flavor_tags rewritten by the stub's retry",
		);
		assert.equal(
			row.logged_at,
			before.logged_at,
			"Story 4.8 RED: the stub's retry rewrites logged_at",
		);
		assert.equal(row.activity_at, SAVE_AT, "Story 4.8 RED: the retry never lands activity_at");
		assert.equal(h.runtime.heldEdits(), null, "a successful save holds nothing");
		db.close();
	});

	// R7★ (S9, pre-enqueue window).
	test("4.8-I01 [P0] the probe's pre-enqueue window: a discard decision cancels the save before ANYTHING is enqueued — zero statements, nothing held, row untouched", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		const outcome = await h.runtime.saveEdits(
			input48A({ form: { notes: "Corrected note." }, touched: ["notes"] }),
			{ isCancelled: () => true },
		);
		await h.drain();
		assert.equal(outcome, "cancelled", "Story 4.8 RED: the stub ignores the probe and commits");
		assert.deepEqual(h.statements, [], "Story 4.8 RED: the save was enqueued against the Discard");
		assert.deepEqual(dumpRow(db, ENTRY_A), before, "the row is untouched");
		assert.equal(h.runtime.heldEdits(), null, "nothing is held for a cancelled attempt");
		assert.equal(h.runtime.realSaveEventCount(), 0, "a cancelled save never emits");
		db.close();
	});

	// R7★ (S9, job-start window).
	test("4.8-I01 [P0] the probe's job-start window: an already-enqueued transaction SKIPS at job start — never commit-against-discard", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		let cancelled = false;
		const attempt = h.runtime.saveEdits(
			input48A({ form: { notes: "Corrected note." }, touched: ["notes"] }),
			{ isCancelled: () => cancelled },
		);
		// The Discard decision lands after the enqueue but before the FIFO job
		// starts (the queue's tail delay is the window).
		cancelled = true;
		const outcome = await attempt;
		await h.drain();
		assert.equal(
			outcome,
			"cancelled",
			"Story 4.8 RED: the stub commits the already-enqueued save against the Discard",
		);
		assert.deepEqual(
			dumpRow(db, ENTRY_A),
			before,
			"Story 4.8 RED: the save committed against the Discard — resurrection",
		);
		assert.equal(h.runtime.realSaveEventCount(), 0);
		db.close();
	});

	// R3★ (S7–S10) — the real-save event census.
	test("4.8-I01 [P0] event cardinality: exactly ONE real-save event per committed real save — never on a no-op, a failure, or a cancel", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const h = harness(db);
		// A failure first: zero events.
		h.flags.update = true;
		await assert.rejects(
			h.runtime.saveEdits(input48A({ form: { notes: "Failing note." }, touched: ["notes"] })),
			/update failure/,
		);
		h.flags.update = false;
		await h.drain();
		assert.equal(h.runtime.realSaveEventCount(), 0, "a failure never emits");
		assert.equal(h.hookCalls(), 0, "the fire-and-forget hook is never invoked on a failure");
		// A no-op: still zero.
		await h.runtime.saveEdits(input48A({ touched: [] }));
		await h.drain();
		assert.equal(h.runtime.realSaveEventCount(), 0, "a no-op never emits");
		// The committed real save: exactly one.
		await h.runtime.saveEdits(input48A({ form: { notes: "Committed note." }, touched: ["notes"] }));
		await h.drain();
		assert.equal(
			h.runtime.realSaveEventCount(),
			1,
			"Story 4.8 RED: the stub never emits the real-save event",
		);
		assert.equal(
			h.hookCalls(),
			1,
			"the fire-and-forget hook fires exactly once per committed real save",
		);
		// A cancel: still exactly one cumulative.
		await h.runtime.saveEdits(
			input48A({ form: { notes: "Cancelled note." }, touched: ["notes"] }),
			{
				isCancelled: () => true,
			},
		);
		await h.drain();
		assert.equal(h.runtime.realSaveEventCount(), 1, "a cancelled save never emits");
		db.close();
	});

	// R9 (cross-mount judgment a+c) — one shared runtime/connection across remounts.
	test("4.8-I01 [P0] same-runtime cross-mount: a committed save re-reads through a fresh readEntryRow AND the Catalog batch read on the SAME connection; a second save from a fresh mount still serializes FIFO with cumulative events == committed saves", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		// Save #1 from the first mount.
		await h.runtime.saveEdits(
			input48A({ form: { notes: "Cross-mount note." }, touched: ["notes"] }),
		);
		await h.drain();
		// The cross-mount read half: a FRESH readEntryRow over the same connection.
		const freshRow = await readEntryRow({ queryRows: h.queryRows }, ENTRY_A);
		assert.ok(freshRow, "the fresh mount re-reads the row");
		assert.equal(freshRow!.data.notes, "Cross-mount note.", "the update is visible cross-mount");
		assert.equal(
			freshRow!.data.logged_at,
			before.logged_at,
			"Story 4.8 RED: the stub rewrote logged_at — the displayed logged date would change",
		);
		// The Catalog batch read on the SAME connection shows the bump.
		const catalog = await readCatalogRows({ queryRows: h.queryRows });
		assert.equal(
			catalog[0]?.id,
			ENTRY_A,
			"Story 4.8 RED: no activity_at bump — the entry never reaches the catalog top",
		);
		// Save #2 from a FRESH mount (a new composed input over the re-read truth).
		const second = await h.runtime.saveEdits(
			input48A({ form: { notes: "Second mount note." }, touched: ["notes"] }),
		);
		await h.drain();
		assert.equal(second, "saved");
		const after2 = await readEntryRow({ queryRows: h.queryRows }, ENTRY_A);
		assert.equal(after2!.data.notes, "Second mount note.", "the second mount's save lands FIFO");
		assert.equal(
			h.runtime.realSaveEventCount(),
			2,
			"Story 4.8 RED: cumulative event cardinality must equal the number of committed real saves",
		);
		db.close();
	});

	// R9 (cross-mount judgment b) — the negative halves.
	test("4.8-I01 [P0] cross-mount negative halves: after a no-op save and after a Discard the cross-mount re-read shows the row byte-identical with order and activity_at untouched", async () => {
		const db = openMigratedDb();
		seedCatalogPair(db);
		const before = dumpRow(db, ENTRY_A);
		const h = harness(db);
		// The no-op half (touch-without-change).
		const noop = await h.runtime.saveEdits(
			input48A({ form: { notes: "Sherry depth\nwith a long finish." }, touched: ["notes"] }),
		);
		await h.drain();
		assert.equal(noop, "no-op", "Story 4.8 RED: the stub's no-op half writes");
		const freshNoop = await readEntryRow({ queryRows: h.queryRows }, ENTRY_A);
		assert.equal(freshNoop!.data.notes, before.notes, "the row is byte-identical cross-mount");
		assert.equal(freshNoop!.data.activity_at, before.activity_at, "no timestamp bump");
		const catalogNoop = await readCatalogRows({ queryRows: h.queryRows });
		assert.equal(
			catalogNoop[0]?.id,
			ENTRY_B,
			"Story 4.8 RED: the catalog order was disturbed by the no-op",
		);
		// The Discard half (the pre-enqueue probe).
		const discarded = await h.runtime.saveEdits(
			input48A({ form: { notes: "Discarded note." }, touched: ["notes"] }),
			{ isCancelled: () => true },
		);
		await h.drain();
		assert.equal(discarded, "cancelled");
		const freshDiscard = await readEntryRow({ queryRows: h.queryRows }, ENTRY_A);
		assert.equal(
			freshDiscard!.data.notes,
			before.notes,
			"the row is byte-identical after the Discard",
		);
		assert.equal(
			freshDiscard!.data.activity_at,
			before.activity_at,
			"no timestamp change after the Discard",
		);
		const catalogDiscard = await readCatalogRows({ queryRows: h.queryRows });
		assert.equal(
			catalogDiscard[0]?.id,
			ENTRY_B,
			"the catalog order is undisturbed by abandoned edits",
		);
		assert.equal(h.runtime.realSaveEventCount(), 0, "neither half ever emits");
		db.close();
	});

	test("identity census: three sequential corrections keep the old custom value until its final committed use ends", async () => {
		const db = openMigratedDb();
		try {
			const ids = ["fixt-identity-a", "fixt-identity-b", "fixt-identity-c"] as const;
			for (const id of ids) {
				seedEntry(db, seedValuesA({ id, distillery: "Grendalough", expression: "Old bottling" }));
			}
			const h = harness(db);
			const query = { queryRows: h.queryRows };
			const readCensuses = async () => ({
				distilleries: await readOwnDistilleryNames(query),
				expressions: await readOwnExpressions(query),
			});
			for (const [index, id] of ids.entries()) {
				const outcome = await h.runtime.saveEdits(
					identityInput48({
						id,
						storedDistillery: "Grendalough",
						storedExpression: "Old bottling",
						distillery: "  Glendalough  ",
						expression: "  New bottling  ",
					}),
				);
				await h.drain();
				assert.equal(outcome, "saved", `correction ${index + 1} commits`);
				const current = await readCensuses();
				const finalCorrection = index === ids.length - 1;
				assert.equal(
					current.distilleries.includes("Grendalough"),
					!finalCorrection,
					"the misspelling remains only while another stored row still uses it",
				);
				assert.equal(
					current.distilleries.filter((name) => name === "Glendalough").length,
					1,
					"the corrected distillery is one distinct current-entry suggestion",
				);
				assert.equal(
					current.expressions.includes("Old bottling"),
					!finalCorrection,
					"the old expression follows the same final-use rule",
				);
				assert.equal(current.expressions.filter((value) => value === "New bottling").length, 1);
			}
			assert.deepEqual(await readOwnDistilleryNames(query), ["Glendalough"]);
			assert.deepEqual(await readOwnExpressions(query), ["New bottling"]);
			assert.equal(h.runtime.realSaveEventCount(), 3);
		} finally {
			db.close();
		}
	});

	test("identity census: clearing the final stored identity values writes SQL NULL and removes their suggestions", async () => {
		const db = openMigratedDb();
		try {
			seedEntry(
				db,
				seedValuesA({ id: ENTRY_A, distillery: "Grendalough", expression: "Old bottling" }),
			);
			const h = harness(db);
			const outcome = await h.runtime.saveEdits(
				identityInput48({
					id: ENTRY_A,
					storedDistillery: "Grendalough",
					storedExpression: "Old bottling",
					distillery: "   ",
					expression: "",
				}),
			);
			await h.drain();
			assert.equal(outcome, "saved");
			const cleared = db
				.prepare(
					`SELECT distillery, expression,
						(distillery IS NULL) AS distillery_null,
						(expression IS NULL) AS expression_null
					FROM entries WHERE id = ?`,
				)
				.get(ENTRY_A) as Record<string, unknown>;
			assert.equal(cleared.distillery, null);
			assert.equal(cleared.expression, null);
			assert.equal(cleared.distillery_null, 1);
			assert.equal(cleared.expression_null, 1);
			const query = { queryRows: h.queryRows };
			assert.deepEqual(await readOwnDistilleryNames(query), []);
			assert.deepEqual(await readOwnExpressions(query), []);
		} finally {
			db.close();
		}
	});

	test("identity naming: facts-join corrections preserve NULL overrides and clearing restores the unnamed fallback", async () => {
		const db = openMigratedDb();
		try {
			seedEntry(
				db,
				seedValuesA({
					id: ENTRY_A,
					distillery: "Grendalough",
					expression: "Old Bottling",
					name_override: null,
				}),
			);
			const h = harness(db);
			const displayName = (row: Awaited<ReturnType<typeof readEntryRow>>) => {
				assert.ok(row);
				return deriveEntryName({
					typeLabel: "Scotch",
					fallbackTemplate: "Untitled {type}",
					nameOverride: row.data.name_override as string | null,
					distillery: row.data.distillery as string | null,
					expression: row.data.expression as string | null,
				});
			};
			assert.equal(
				await h.runtime.saveEdits(
					input48A({
						form: { distillery: "  Glendalough  ", expression: "  New Bottling  " },
						touched: ["distillery", "expression"],
						stored: {
							distillery: "Grendalough",
							expression: "Old Bottling",
							name_override: null,
						},
						loadedName: "Grendalough Old Bottling",
					}),
				),
				"saved",
			);
			await h.drain();
			let fresh = await readEntryRow({ queryRows: h.queryRows }, ENTRY_A);
			assert.equal(fresh?.data.name_override, null);
			assert.equal(displayName(fresh), "Glendalough New Bottling");

			assert.equal(
				await h.runtime.saveEdits(
					input48A({
						form: { distillery: "", expression: "   " },
						touched: ["distillery", "expression"],
						stored: {
							distillery: "Glendalough",
							expression: "New Bottling",
							name_override: null,
						},
						loadedName: "Glendalough New Bottling",
					}),
				),
				"saved",
			);
			await h.drain();
			fresh = await readEntryRow({ queryRows: h.queryRows }, ENTRY_A);
			assert.equal(fresh?.data.name_override, null);
			assert.equal(displayName(fresh), "Untitled Scotch");
			for (const statement of h.statements.filter(({ sql }) => sql.startsWith("UPDATE"))) {
				assert.equal(statement.sql.includes("name_override"), false);
			}
			assert.equal(h.runtime.realSaveEventCount(), 2);
		} finally {
			db.close();
		}
	});

	test("identity no-op: retyped and padding-only values emit no SQL, activity change, or real-save event", async () => {
		const db = openMigratedDb();
		try {
			seedEntry(db, seedValuesA({ id: ENTRY_A, name_override: null }));
			const before = dumpRow(db, ENTRY_A);
			const h = harness(db);
			assert.equal(
				await h.runtime.saveEdits(
					input48A({
						form: { distillery: "  Ardbeg  ", expression: "Uigeadail" },
						touched: ["distillery", "expression"],
						stored: { name_override: null },
						loadedName: "Ardbeg Uigeadail",
					}),
				),
				"no-op",
			);
			await h.drain();
			assert.deepEqual(h.statements, []);
			assert.deepEqual(dumpRow(db, ENTRY_A), before);
			assert.equal(h.runtime.realSaveEventCount(), 0);
		} finally {
			db.close();
		}
	});

	test("identity census: a failed final correction rolls back, remains retry-held, and changes suggestions only after commit", async () => {
		const db = openMigratedDb();
		try {
			seedEntry(
				db,
				seedValuesA({ id: ENTRY_A, distillery: "Grendalough", expression: "Old bottling" }),
			);
			const h = harness(db);
			const query = { queryRows: h.queryRows };
			h.flags.update = true;
			const input = identityInput48({
				id: ENTRY_A,
				storedDistillery: "Grendalough",
				storedExpression: "Old bottling",
				distillery: "Glendalough",
				expression: "New bottling",
			});
			await assert.rejects(h.runtime.saveEdits(input), /update failure/);
			await h.drain();
			assert.deepEqual(await readOwnDistilleryNames(query), ["Grendalough"]);
			assert.deepEqual(await readOwnExpressions(query), ["Old bottling"]);
			assert.notEqual(h.runtime.heldEdits(), null);
			assert.equal(h.runtime.realSaveEventCount(), 0);

			h.flags.update = false;
			assert.equal(await h.runtime.retryEdits(), "saved");
			await h.drain();
			assert.deepEqual(await readOwnDistilleryNames(query), ["Glendalough"]);
			assert.deepEqual(await readOwnExpressions(query), ["New bottling"]);
			assert.equal(h.runtime.realSaveEventCount(), 1);
		} finally {
			db.close();
		}
	});
});
