// Story 5.5 ATDD RED scaffold — MANDATORY same-runtime persistence lane
// (test-design-story-5-5 §5.5-UNIT-002; story Task 3; persistenceArmRequired:
// yes). The record-owned dismissal flag lives in the real migrated `meta`
// table, so component-simulation-only evidence is unlawful: every U02 arm
// below proves the persisted-truth chain over real migrated SQLite
// (`MIGRATION_CHAIN`, append-only; no schema/migration change — consumer keys
// are runtime-created, `META_SEED_ROWS` stays `[]`) through the PRODUCTION
// palate chain (`palate-read.ts` → `derivePalate` → `palate-states.ts` — the
// same chain `runRecompute` drives), never component simulation.
//
// The milestone decision module (`milestone-suggestion.ts`) is the DEV-phase
// seam and does not exist yet — every U02 arm REDs on the named
// missing-module assertion (4.2 loader precedent: the failed dynamic import is
// CAUGHT per test, never a suite-load failure; 5.4 shape). A committed
// scaffold counts as a freeze receipt only after at least one wrapper
// execution (standing record convention).
//
// Failure induction stays same-runtime and real: `DROP TABLE meta` makes the
// meta READ reject through the real store (row 7); `PRAGMA query_only = ON`
// makes the meta WRITE reject through the real store while reads still work
// (row 10). Snapshot COMPOSITION is 7.2's obligation — restore travel is
// proven here as restore-shaped meta state only (rows 5/6, both directions).

import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { derivePalate } from "@forgetfuldrinker/domain";
import { milestoneInput } from "../test-fixtures/milestone-input.ts";
import { flavorOptions } from "./flavor-options.ts";
import { createMetaStore } from "./meta.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { readPalateRows } from "./palate-read.ts";
import { decidePalateState } from "./palate-states.ts";

const DISMISSAL_KEY = "milestone_backup_suggestion_dismissed";
const SUPPRESSION_KEY = "backup_auto_configured";
const SENTINEL = "1";

type MilestoneArm =
	| "show"
	| "hidden-dismissed"
	| "hidden-suppressed"
	| "hidden-not-full"
	| "unavailable";

type MilestoneGateRead =
	| { ok: true; dismissedValue: string | null; suppressedValue: string | null }
	| { ok: false };

type MetaStoreShape = {
	get: (key: string) => Promise<string | null>;
	set: (key: string, value: string) => Promise<void>;
	// Story 7.5's ADDITIVE MetaStore.delete member (the widened seam).
	delete: (key: string) => Promise<void>;
};

type MilestoneModule = {
	MILESTONE_DISMISSAL_META_KEY: string;
	BACKUP_SUPPRESSION_META_KEY: string;
	decideMilestoneSuggestion: (input: {
		readOk: boolean;
		palateState: string;
		dismissedValue: string | null;
		suppressedValue: string | null;
	}) => MilestoneArm;
	readMilestoneGate: (meta: MetaStoreShape) => Promise<MilestoneGateRead>;
	recordMilestoneDismissed: (meta: MetaStoreShape) => Promise<void>;
};

async function loadMilestoneModule(): Promise<MilestoneModule | null> {
	try {
		return (await import("./milestone-suggestion.ts")) as MilestoneModule;
	} catch (error) {
		if (error instanceof Error && /Cannot find module|ERR_MODULE_NOT_FOUND/.test(error.message)) {
			return null;
		}
		throw error;
	}
}

async function requireMilestoneModule(caseId: string): Promise<MilestoneModule> {
	const mod = await loadMilestoneModule();
	assert.notEqual(
		mod,
		null,
		`${caseId} RED: the milestone-suggestion module (and its persistence seam consumption) is not implemented`,
	);
	assert.equal(
		typeof mod?.decideMilestoneSuggestion,
		"function",
		`${caseId} RED: decideMilestoneSuggestion is absent`,
	);
	assert.equal(
		typeof mod?.readMilestoneGate,
		"function",
		`${caseId} RED: readMilestoneGate is absent`,
	);
	assert.equal(
		typeof mod?.recordMilestoneDismissed,
		"function",
		`${caseId} RED: recordMilestoneDismissed is absent`,
	);
	return mod as MilestoneModule;
}

function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

/** The real meta store over the real connection, with the write seam observed. */
function metaOver(db: DatabaseSync) {
	const real = createMetaStore({
		exec: async (sql: string, params: readonly unknown[]) => {
			db.prepare(sql).run(...(params as never[]));
		},
		queryRows: async (sql: string, params: readonly unknown[]) =>
			db.prepare(sql).all(...(params as never[])),
	});
	const sets: Array<{ key: string; value: string }> = [];
	const meta: MetaStoreShape = {
		get: (key: string) => real.get(key),
		set: async (key: string, value: string) => {
			sets.push({ key, value });
			await real.set(key, value);
		},
		// Story 7.5's ADDITIVE MetaStore.delete member — routed to the real store.
		delete: async (key: string) => {
			await real.delete(key);
		},
	};
	return { meta, sets };
}

/** Restore-shaped meta rows are composed as stored rows (7.2 owns composition). */
function seedMetaRow(db: DatabaseSync, key: string, value: string): void {
	db.prepare('INSERT INTO "meta" ("key", "value") VALUES (?, ?)').run(key, value);
}

function metaRowCount(db: DatabaseSync): number {
	const row = db.prepare('SELECT COUNT(*) AS n FROM "meta"').get() as { n: number };
	return row.n;
}

function metaValue(db: DatabaseSync, key: string): string | null {
	const row = db.prepare('SELECT "value" FROM "meta" WHERE "key" = ?').get(key) as
		| { value: string }
		| undefined;
	return row === undefined ? null : row.value;
}

/** ≥10 qualifying entries through the schema-shaped insert path (Full View). */
function seedFullViewEntries(db: DatabaseSync, count = 10): void {
	const insert = db.prepare(
		"INSERT INTO entries (id,type,flavor_tags,verdict,logged_at,activity_at,slider_sweet_dry,slider_light_full,slider_smooth_punchy) VALUES (?,?,?,?,?,?,?,?,?)",
	);
	for (let index = 0; index < count; index += 1) {
		insert.run(
			`entry-${index}`,
			"scotch",
			'["flavor-smoke"]',
			"Loved",
			`2026-08-${String((index % 28) + 1).padStart(2, "0")}T00:00:00.000Z`,
			`2026-09-${String((index % 18) + 1).padStart(2, "0")}T00:00:00.000Z`,
			0.2,
			null,
			null,
		);
	}
}

const FAMILY_FOR_TAG = new Map(flavorOptions.options.map((tag) => [tag.id, tag.family]));

/**
 * The PRODUCTION chain `runRecompute` drives: readPalateRows → verbatim row
 * mapping → derivePalate → decidePalateState. Asserts the Full View arm.
 */
async function fullDecisionOver(db: DatabaseSync) {
	const rows = await readPalateRows({
		queryRows: async (sql: string, params: readonly unknown[]) =>
			db.prepare(sql).all(...(params as never[])),
	});
	const entries = rows.map((row) => ({
		flavorTags: row.flavor_tags,
		intensity: {
			sweetDry: row.slider_sweet_dry,
			lightFull: row.slider_light_full,
			smoothPunchy: row.slider_smooth_punchy,
		},
	}));
	const derivation = derivePalate({
		entries,
		familyForTag: (tagId: string) => FAMILY_FOR_TAG.get(tagId),
	});
	const decision = decidePalateState({ stage: "ok", entryCount: rows.length, derivation });
	assert.equal(decision.state, "full", "the seeded store resolves the Full View arm");
	return decision;
}

describe("Story 5.5 milestone one-time flag over real migrated SQLite (active RED)", () => {
	test("5.5-UNIT-002 U02-1 [P0] read-after-write: the dismissal lands as the pinned meta row; an eligibility-only open writes NO meta row at all (rows 1/3 persisted half)", async () => {
		const mod = await requireMilestoneModule("5.5-U02-1");
		assert.equal(mod.MILESTONE_DISMISSAL_META_KEY, DISMISSAL_KEY, "the record-owned key is pinned");
		const db = openMigratedDb();
		try {
			seedFullViewEntries(db);
			await fullDecisionOver(db);
			const { meta, sets } = metaOver(db);
			const gate = await mod.readMilestoneGate(meta);
			assert.ok(gate.ok, "an empty meta reads clean over the real DB");
			assert.equal(
				mod.decideMilestoneSuggestion(
					milestoneInput({
						readOk: gate.ok,
						dismissedValue: gate.ok ? gate.dismissedValue : null,
						suppressedValue: gate.ok ? gate.suppressedValue : null,
					}),
				),
				"show",
				"eligible S0 shows once",
			);
			assert.equal(metaRowCount(db), 0, "an eligibility-only open persists NOTHING (row 3)");
			assert.deepEqual(sets, [], "no write seam traffic on an eligibility-only open");
			await mod.recordMilestoneDismissed(meta);
			assert.equal(
				metaValue(db, DISMISSAL_KEY),
				SENTINEL,
				"read-after-write: the real DB selects the stored dismissal row with the pinned sentinel",
			);
			assert.equal(metaRowCount(db), 1, "exactly one meta row exists");
		} finally {
			db.close();
		}
	});

	test("5.5-UNIT-002 U02-2 [P0] re-open/recompute persistence: a fresh decision read on a re-opened epoch is hidden — show-once survives recompute-on-every-open AND process-fresh module instances (rows 2/9)", async () => {
		const mod = await requireMilestoneModule("5.5-U02-2");
		const db = openMigratedDb();
		try {
			seedFullViewEntries(db);
			const { meta } = metaOver(db);
			await mod.recordMilestoneDismissed(meta);
			// Re-open: the epoch re-reads persisted truth through a FRESH module
			// instance (query-string import = new module record — no module memory).
			// The query-string specifier is a runtime-only node ESM module record the
			// static type surface cannot name (recorded scaffold correction: the DEV
			// typecheck lane exposed the latent TS2307 — runtime behavior unchanged,
			// node resolves the specifier to the same module file fresh per query).
			// @ts-expect-error TS2307: the "?reopened" module-record specifier has no
			// static type declaration — the fresh-instance probe is runtime-only.
			const fresh = (await import("./milestone-suggestion.ts?reopened")) as MilestoneModule;
			const gate = await fresh.readMilestoneGate(meta);
			assert.ok(gate.ok, "the re-opened epoch reads the persisted flag");
			assert.equal(
				fresh.decideMilestoneSuggestion(
					milestoneInput({
						readOk: gate.ok,
						dismissedValue: gate.ok ? gate.dismissedValue : null,
						suppressedValue: gate.ok ? gate.suppressedValue : null,
					}),
				),
				"hidden-dismissed",
				"the persisted dismissal hides the suggestion on every later open — never module memory",
			);
		} finally {
			db.close();
		}
	});

	test("5.5-UNIT-002 U02-3 [P0] restore travel, WITH flag: a restore-shaped snapshot carrying the dismissal suppresses after restore — never re-fires (row 5; founder-ruled 2026-08-05)", async () => {
		const mod = await requireMilestoneModule("5.5-U02-3");
		const db = openMigratedDb();
		try {
			seedFullViewEntries(db);
			seedMetaRow(db, DISMISSAL_KEY, SENTINEL);
			await fullDecisionOver(db);
			const { meta, sets } = metaOver(db);
			const gate = await mod.readMilestoneGate(meta);
			assert.ok(
				gate.ok && gate.dismissedValue === SENTINEL,
				"the restored flag reads as stored truth",
			);
			// 5.5 REMEDIATION WAVE 1 (testquality finding 5.5.readgate-write-observation-gap,
			// explicit reason): the recording seam is observed on the POPULATED-read
			// quadrant too — a read over populated meta attempts no write of either
			// key ("5.5 never writes backup_auto_configured" + row 7 "a read never
			// invents a dismissal").
			assert.deepEqual(
				sets,
				[],
				"the populated-meta gate read stays write-silent (zero sets observed)",
			);
			assert.equal(
				mod.decideMilestoneSuggestion(
					milestoneInput({
						readOk: gate.ok,
						dismissedValue: gate.ok ? gate.dismissedValue : null,
						suppressedValue: gate.ok ? gate.suppressedValue : null,
					}),
				),
				"hidden-dismissed",
				// 5.5 REMEDIATION WAVE 1 (migration finding u02-3-message-overclaims-travel,
				// explicit reason): the message names the restore-shaped META state only —
				// snapshot composition/serialization is 7.2's obligation (the honest
				// scoping the suite header already states).
				"restore-shaped meta state (7.2 composes the snapshot): the persisted dismissal suppresses after restore — the suggestion never re-fires",
			);
		} finally {
			db.close();
		}
	});

	test("5.5-UNIT-002 U02-4 [P0] restore travel, WITHOUT flag: a pre-5.5/fresh snapshot without the flag re-fires once — eligibility recomputed from persisted truth only (row 6)", async () => {
		const mod = await requireMilestoneModule("5.5-U02-4");
		const db = openMigratedDb();
		try {
			seedFullViewEntries(db);
			await fullDecisionOver(db);
			const { meta } = metaOver(db);
			const gate = await mod.readMilestoneGate(meta);
			assert.ok(gate.ok && gate.dismissedValue === null, "no flag row exists in the restored meta");
			assert.equal(
				mod.decideMilestoneSuggestion(
					milestoneInput({
						readOk: gate.ok,
						dismissedValue: gate.ok ? gate.dismissedValue : null,
						suppressedValue: gate.ok ? gate.suppressedValue : null,
					}),
				),
				"show",
				"the other travel direction: without the flag the one-time suggestion may show once again",
			);
		} finally {
			db.close();
		}
	});

	test("5.5-UNIT-002 U02-5 [P0] suppression-wins: `backup_auto_configured`='1' seeded → hidden in S0 AND S1 (row 4)", async () => {
		const mod = await requireMilestoneModule("5.5-U02-5");
		const db = openMigratedDb();
		try {
			seedFullViewEntries(db);
			seedMetaRow(db, SUPPRESSION_KEY, SENTINEL);
			await fullDecisionOver(db);
			const { meta, sets } = metaOver(db);
			const s0 = await mod.readMilestoneGate(meta);
			assert.ok(s0.ok && s0.suppressedValue === SENTINEL, "the device-local suppression key reads");
			// 5.5 REMEDIATION WAVE 1 (testquality finding 5.5.readgate-write-observation-gap,
			// explicit reason): the populated S0 read stays write-silent — no write
			// of either key rides a read (row 7: a read never invents a dismissal).
			assert.deepEqual(
				sets,
				[],
				"the populated S0 gate read stays write-silent (zero sets observed)",
			);
			assert.equal(
				mod.decideMilestoneSuggestion(
					milestoneInput({
						readOk: s0.ok,
						dismissedValue: s0.ok ? s0.dismissedValue : null,
						suppressedValue: s0.ok ? s0.suppressedValue : null,
					}),
				),
				"hidden-suppressed",
				"suppression wins entirely in S0",
			);
			seedMetaRow(db, DISMISSAL_KEY, SENTINEL);
			const s1 = await mod.readMilestoneGate(meta);
			assert.ok(s1.ok, "the S1 re-read succeeds");
			// 5.5 REMEDIATION WAVE 1 (same finding): the S1 re-read over the
			// now-fully-populated meta stays write-silent as well.
			assert.deepEqual(
				sets,
				[],
				"the populated S1 re-read stays write-silent (zero sets observed)",
			);
			assert.equal(
				mod.decideMilestoneSuggestion(
					milestoneInput({
						readOk: s1.ok,
						dismissedValue: s1.ok ? s1.dismissedValue : null,
						suppressedValue: s1.ok ? s1.suppressedValue : null,
					}),
				),
				"hidden-suppressed",
				"suppression still wins entirely in S1",
			);
		} finally {
			db.close();
		}
	});

	test("5.5-UNIT-002 U02-6 [P1] read-failure: a meta read rejection → NO suggestion, NO write, never invents a dismissal (row 7)", async () => {
		const mod = await requireMilestoneModule("5.5-U02-6");
		const db = openMigratedDb();
		try {
			seedFullViewEntries(db);
			const { meta, sets } = metaOver(db);
			db.exec('DROP TABLE "meta"');
			const gate = await mod.readMilestoneGate(meta);
			assert.deepEqual(
				gate,
				{ ok: false },
				"the real-DB read failure maps to the unavailable gate — no invented values",
			);
			assert.equal(
				mod.decideMilestoneSuggestion(
					milestoneInput({
						readOk: gate.ok,
						dismissedValue: gate.ok ? gate.dismissedValue : null,
						suppressedValue: gate.ok ? gate.suppressedValue : null,
					}),
				),
				"unavailable",
				"the safe arm: no suggestion on a failed read",
			);
			assert.deepEqual(sets, [], "a failed read attempts NO write — it never invents a dismissal");
		} finally {
			db.close();
		}
	});

	test("5.5-UNIT-002 U02-7 [P1] write-failure: the dismissal write rejects → flag still absent, the suggestion stays visible, the next open re-shows; retry is user-initiated only (row 10)", async () => {
		const mod = await requireMilestoneModule("5.5-U02-7");
		const db = openMigratedDb();
		try {
			seedFullViewEntries(db);
			const { meta } = metaOver(db);
			const before = await mod.readMilestoneGate(meta);
			assert.ok(before.ok, "the pre-failure read succeeds");
			assert.equal(
				mod.decideMilestoneSuggestion(
					milestoneInput({
						readOk: before.ok,
						dismissedValue: before.ok ? before.dismissedValue : null,
						suppressedValue: before.ok ? before.suppressedValue : null,
					}),
				),
				"show",
				"the suggestion is visible before the failed dismissal",
			);
			db.exec("PRAGMA query_only = ON");
			// Recorded scaffold correction: the DEV typecheck lane exposed the latent
			// TS2345 (an explicit `undefined` error arg is not in assert.rejects'
			// AssertPredicate overloads) — the message-only form pins the identical
			// runtime behavior: the rejection propagates, no swallow, no auto-retry.
			await assert.rejects(
				() => mod.recordMilestoneDismissed(meta),
				"the write failure propagates — no swallow, no auto-retry inside the seam",
			);
			assert.equal(
				metaValue(db, DISMISSAL_KEY),
				null,
				"the failed write leaves the flag ABSENT — persisted truth untouched",
			);
			db.exec("PRAGMA query_only = OFF");
			const after = await mod.readMilestoneGate(meta);
			assert.ok(
				after.ok && after.dismissedValue === null,
				"the next open re-reads: still not dismissed",
			);
			assert.equal(
				mod.decideMilestoneSuggestion(
					milestoneInput({
						readOk: after.ok,
						dismissedValue: after.ok ? after.dismissedValue : null,
						suppressedValue: after.ok ? after.suppressedValue : null,
					}),
				),
				"show",
				"the next open re-shows the suggestion (retry only via further user action)",
			);
		} finally {
			db.close();
		}
	});

	test("5.5-UNIT-002 U02-8 [P1] idempotent double-dismiss: a second dismissal is a no-op — one row, the PK never duplicates, the marker is never re-written", async () => {
		const mod = await requireMilestoneModule("5.5-U02-8");
		const db = openMigratedDb();
		try {
			seedFullViewEntries(db);
			const { meta, sets } = metaOver(db);
			await mod.recordMilestoneDismissed(meta);
			await mod.recordMilestoneDismissed(meta);
			assert.equal(metaRowCount(db), 1, "exactly one meta row after a double dismiss");
			assert.equal(
				metaValue(db, DISMISSAL_KEY),
				SENTINEL,
				"the stored value stays the pinned sentinel",
			);
			assert.deepEqual(
				sets,
				[{ key: DISMISSAL_KEY, value: SENTINEL }],
				"the present marker is never re-written (exactly one set call across both dismissals)",
			);
		} finally {
			db.close();
		}
	});
});
