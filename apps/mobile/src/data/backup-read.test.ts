// Story 7.1 DEV suite — test-design-story-7-1 §7.1-I01 (real migrated SQLite;
// the 4.8-I01 real-store precedent): the dedicated snapshot read seam, the
// setup bookkeeping over the REAL `MetaStore` (direct PK upserts, NEVER the
// FIFO `writeQueue`), the 5.5 suppression-key interplay (E7 owns the write,
// 5.5 reads only), and relaunch honesty from real meta rows. SQL evidence
// selects stored values, SQL types and null predicates — never component
// simulation, never presentation. No schema/migration change: the shipped
// chain runs as-is and `META_SEED_ROWS` stays empty.

import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import {
	BACKUP_META_KEY_AUTO_CONFIGURED,
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
	runSnapshotWrite,
	type SnapshotWritePorts,
} from "../services/backup/atomicity.ts";
import type { FileSystemPort } from "../services/backup/ports.ts";
import { runRoundTripProof } from "../services/backup/round-trip.ts";
import { decideBackupSetupState } from "../services/backup/setup-state.ts";
import { backupFolderReference } from "../test-fixtures/backup-folder-reference.ts";
import { milestoneInput } from "../test-fixtures/milestone-input.ts";
import { createBackupSnapshotReader } from "./backup-read.ts";
import { META_SEED_ROWS } from "./meta.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { decideMilestoneSuggestion, readMilestoneGate } from "./milestone-suggestion.ts";

const CLOCK_VALUE = "2026-09-20T12:00:00.000Z";
const WELL_FORMED_REFERENCE = backupFolderReference();

function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

/** The real MetaStore driver over the migrated node:sqlite connection. */
function metaOver(db: DatabaseSync) {
	return {
		async set(key: string, value: string): Promise<void> {
			db.prepare(
				'INSERT INTO "meta" ("key", "value") VALUES (?, ?) ' +
					'ON CONFLICT("key") DO UPDATE SET "value" = excluded."value"',
			).run(key, value);
		},
		async get(key: string): Promise<string | null> {
			const row = db.prepare('SELECT "value" FROM "meta" WHERE "key" = ?').get(key) as
				| { value: string | null }
				| undefined;
			return row === undefined ? null : row.value;
		},
		// Story 7.5's ADDITIVE MetaStore.delete member — the direct-PK delete
		// over the same connection (the widened seam mirrors the real store).
		async delete(key: string): Promise<void> {
			db.prepare('DELETE FROM "meta" WHERE "key" = ?').run(key);
		},
	};
}

function queryRowsOver(db: DatabaseSync) {
	return {
		async queryRows(sql: string, params: readonly unknown[]): Promise<readonly unknown[]> {
			return db.prepare(sql).all(...(params as never[])) as Array<Record<string, unknown>>;
		},
	};
}

type SeedRow = Partial<Record<string, unknown>> & { id: string };

const BASE_ROW_VALUES: Record<string, unknown> = {
	nose_flavor_tags: null,
	finish_flavor_tags: null,
	finish_afterfeel: null,
	finish_persistence: null,

	type: "scotch",
	distillery: "Ardbeg",
	expression: "Uigeadail",
	name_override: "The Last Pour",
	origin: "islay",
	flavor_tags: JSON.stringify(["flavor-smoke", "flavor-vanilla"]),
	slider_sweet_dry: 0.25,
	slider_light_full: 0.75,
	slider_smooth_punchy: null,
	verdict: "Loved",
	notes: "Sherry depth.",
	price_paid: "£85",
	logged_at: "2026-07-30T23:30:00.000Z",
	activity_at: "2026-09-08T04:00:00.000Z",
};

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

function seedEntry(db: DatabaseSync, values: SeedRow): void {
	const full: Record<string, unknown> = {
		...BASE_ROW_VALUES,
		...values,
	};
	const columns = ENTRY_COLUMNS;
	const placeholders = columns.map(() => "?").join(", ");
	db.prepare(
		`INSERT INTO "entries" (${columns.map((c) => `"${c}"`).join(", ")}) VALUES (${placeholders})`,
	).run(...(columns.map((column) => full[column]) as never[]));
}

/** A real-folder FileSystemPort (the atomicity harness's real-fs lineage). */
async function realFolderPort(): Promise<{ port: FileSystemPort; dir: string }> {
	const dir = await mkdtemp(join(tmpdir(), "fd-backup-i01-"));
	const port: FileSystemPort = {
		async write(name, content) {
			await writeFile(join(dir, name), content, "utf8");
		},
		async read(name) {
			return await readFile(join(dir, name), "utf8");
		},
		async delete(name) {
			await rm(join(dir, name), { force: true });
		},
		async exists(name) {
			const names = await readdir(dir);
			return names.includes(name);
		},
		async rename(fromName, toName) {
			await rename(join(dir, fromName), join(dir, toName));
		},
	};
	return { port, dir };
}

describe("Story 7.1 real-store acceptance (7.1-I01)", () => {
	test("7.1-I01 I01-1 [P0] the dedicated snapshot read seam over seeded rows: authoritative order, full stored truth, house boundary validation", async () => {
		const db = openMigratedDb();
		// Seeded out of authoritative order on purpose: the seam must return
		// activity_at DESC → logged_at DESC → id ASC.
		seedEntry(db, { id: "e-old", activity_at: "2026-09-01T00:00:00.000Z" });
		seedEntry(db, {
			id: "e-newest",
			activity_at: "2026-09-08T04:00:00.000Z",
			slider_sweet_dry: null,
			verdict: "Fine",
		});
		seedEntry(db, {
			id: "e-tie",
			activity_at: "2026-09-08T04:00:00.000Z",
			logged_at: "2026-07-30T10:00:00.000Z",
		});
		const reader = createBackupSnapshotReader(queryRowsOver(db));
		const rows = await reader.readEntries();
		assert.deepEqual(
			rows.map((row) => row.id),
			["e-newest", "e-tie", "e-old"],
			"authoritative order: activity_at DESC, logged_at DESC, id ASC",
		);
		// Full stored truth: nullable sliders/notes/price, flavor JSON, activity_at.
		const newest = rows[0];
		if (!newest) throw new Error("expected a row");
		assert.equal(newest.slider_sweet_dry, null, "stored null slider stays null");
		assert.equal(newest.verdict, "Fine");
		assert.deepEqual(newest.flavor_tags, ["flavor-smoke", "flavor-vanilla"]);
		assert.equal(newest.price_paid, "£85");
		assert.equal(newest.activity_at, "2026-09-08T04:00:00.000Z");
		// Retired/unknown flavor ids ride VERBATIM (stored truth — no resolution).
		seedEntry(db, { id: "e-retired", flavor_tags: JSON.stringify(["flavor-retired-xyz"]) });
		const reread = await reader.readEntries();
		const retired = reread.find((row) => row.id === "e-retired");
		assert.deepEqual(retired?.flavor_tags, ["flavor-retired-xyz"]);
		// Slider stored-truth defense: out-of-range corruption → absent, never thrown.
		seedEntry(db, { id: "e-corrupt", slider_light_full: 7.5 });
		const corruptRead = await createBackupSnapshotReader(queryRowsOver(db)).readEntries();
		const corrupt = corruptRead.find((row) => row.id === "e-corrupt");
		assert.equal(
			corrupt?.slider_light_full,
			null,
			"out-of-range stored slider → absent, never thrown",
		);
		// DEV gap: NON-NUMERIC slider corruption (a string, NaN) normalizes to
		// absent too — the read RESOLVES (never throws, never hands the engine a
		// malformed value) exactly per the stored-truth defense.
		const nonNumeric = createBackupSnapshotReader({
			async queryRows(): Promise<readonly unknown[]> {
				return [
					{
						...BASE_ROW_VALUES,
						id: "e-slider-string",
						slider_sweet_dry: "0.5",
						slider_light_full: Number.NaN,
					},
				];
			},
		});
		const nonNumericRows = await nonNumeric.readEntries();
		const nonNumericRow = nonNumericRows[0];
		assert.equal(nonNumericRow?.slider_sweet_dry, null, "string slider corruption → absent");
		assert.equal(nonNumericRow?.slider_light_full, null, "NaN slider corruption → absent");
		// Malformed rows REJECT the read at the boundary (the 4.1/4.2 convention —
		// schema CHECK-gated in production, so the malformed shapes arrive at the
		// boundary through the injected RowQuery double, never through seeded SQL).
		const malformedCorpus: Array<unknown> = [
			{ ...BASE_ROW_VALUES, id: "e-bad-json", flavor_tags: "not-json" },
			{ ...BASE_ROW_VALUES, id: "e-bad-verdict", verdict: "Mediocre" },
			{ ...BASE_ROW_VALUES, id: "e-bad-type", type: "   " },
			{ ...BASE_ROW_VALUES, id: "e-bad-date", logged_at: "yesterday" },
			// DEV gap: the remaining implemented boundary arms — each REJECTS the read.
			"not-an-object",
			["an", "array"],
			{ ...BASE_ROW_VALUES, id: "" },
			{ ...BASE_ROW_VALUES, id: "e-bad-nullable", distillery: 5 },
			{ ...BASE_ROW_VALUES, id: "e-bad-activity", activity_at: "not-a-date" },
			{ ...BASE_ROW_VALUES, id: "e-bad-tags-type", flavor_tags: 5 },
			{ ...BASE_ROW_VALUES, id: "e-bad-tag-element", flavor_tags: '["flavor-smoke", 5]' },
		];
		for (const [index, row] of malformedCorpus.entries()) {
			const rejecting = createBackupSnapshotReader({
				async queryRows(): Promise<readonly unknown[]> {
					return [row];
				},
			});
			await assert.rejects(
				rejecting.readEntries(),
				TypeError,
				`malformed corpus row ${index} rejects the read`,
			);
		}
		assert.equal(META_SEED_ROWS.length, 0, "meta stays seeded-empty (R-012)");
	});

	test("7.1-I01 I01-2 [P0] setup bookkeeping through the REAL MetaStore: direct PK upserts, NEVER the FIFO writeQueue; all-or-nothing arms over real rows", async () => {
		const db = openMigratedDb();
		const { port, dir } = await realFolderPort();
		const ports: SnapshotWritePorts = {
			readEntries: async () => [{ id: "e-one" }],
			serialize: (entries, exportedAt) => JSON.stringify({ entries, exportedAt }),
			filePort: port,
			meta: metaOver(db),
			clock: () => CLOCK_VALUE,
		};
		try {
			// Order matters: the fault-injected run goes FIRST (clean meta), so the
			// partial-truth assertion reads the failed attempt's own effects.
			// Remediation wave 1: the fault rides the NEW reference→flag boundary
			// (the wave-1 bookkeeping order is reference → flag → timestamp, so the
			// old timestamp-first window this arm used to exercise is structurally
			// gone — the upsert "between reference and flag" is the enumerated
			// crash window now).
			const { port: port2, dir: dir2 } = await realFolderPort();
			try {
				const failed = await runSnapshotWrite(
					{ ...ports, filePort: port2 },
					{ folderReference: WELL_FORMED_REFERENCE },
					{ at: "after-bookkeeping-reference" },
				);
				assert.equal(failed.status, "failed");
				const partialRows = db
					.prepare('SELECT "key", "value" FROM "meta" ORDER BY "key"')
					.all() as Array<{
					key: string;
					value: string;
				}>;
				assert.deepEqual(
					partialRows.map((row) => row.key),
					[BACKUP_META_KEY_FOLDER_REFERENCE],
					"the failed bookkeeping path leaves ONLY the reference row — no flag, no timestamp",
				);
				assert.equal(
					partialRows[0]?.value,
					JSON.stringify(WELL_FORMED_REFERENCE),
					"the reference row carries the attempt's exact persisted shape",
				);
				// The persisted triple over REAL rows derives the honest State A (the
				// reference alone never fabricates State B)…
				assert.deepEqual(
					decideBackupSetupState(
						await metaOver(db).get(BACKUP_META_KEY_FOLDER_REFERENCE),
						await metaOver(db).get(BACKUP_META_KEY_LAST_TIMESTAMP),
					),
					{ arm: "state-a" },
				);
				// …and 5.5's suppression seam reads ONLY the absent flag over those
				// rows: the milestone suggestion stays UNSUPPRESSED (never invented).
				const gateAfterPartial = await readMilestoneGate(metaOver(db));
				assert.equal(gateAfterPartial.ok, true);
				if (!gateAfterPartial.ok) throw new Error("unreachable");
				assert.equal(
					decideMilestoneSuggestion(
						milestoneInput({
							readOk: gateAfterPartial.ok,
							dismissedValue: gateAfterPartial.dismissedValue,
							suppressedValue: gateAfterPartial.suppressedValue,
						}),
					),
					"show",
					"a reference without the configured flag never suppresses the milestone suggestion",
				);
			} finally {
				await rm(dir2, { recursive: true, force: true });
			}
			// The committed setup then writes all three rows (the honest completion).
			const committed = await runSnapshotWrite(ports, { folderReference: WELL_FORMED_REFERENCE });
			assert.deepEqual(committed, { status: "committed", timestamp: CLOCK_VALUE });
			// SQL evidence: the three device-local rows exist with their exact values.
			const rows = db.prepare('SELECT "key", "value" FROM "meta" ORDER BY "key"').all() as Array<{
				key: string;
				value: string;
			}>;
			assert.deepEqual(
				rows.map((row) => row.key),
				[
					BACKUP_META_KEY_AUTO_CONFIGURED,
					BACKUP_META_KEY_FOLDER_REFERENCE,
					BACKUP_META_KEY_LAST_TIMESTAMP,
				],
			);
			const byKey = new Map(rows.map((row) => [row.key, row.value]));
			assert.equal(byKey.get(BACKUP_META_KEY_LAST_TIMESTAMP), CLOCK_VALUE);
			assert.equal(
				byKey.get(BACKUP_META_KEY_FOLDER_REFERENCE),
				JSON.stringify(WELL_FORMED_REFERENCE),
			);
			assert.equal(byKey.get(BACKUP_META_KEY_AUTO_CONFIGURED), "1");
			// The direct-PK-upsert discipline over real rows: a second committed run
			// OVERWRITES the same three rows — never duplicates them.
			const committedAgain = await runSnapshotWrite(ports, {
				folderReference: WELL_FORMED_REFERENCE,
			});
			assert.deepEqual(committedAgain, { status: "committed", timestamp: CLOCK_VALUE });
			const rowCount = db.prepare('SELECT COUNT(*) AS n FROM "meta"').get() as { n: number };
			assert.equal(rowCount.n, 3, "PK upserts overwrite — one row per key, never duplicated");
			// A bookkeeping fault mid-way over REAL rows after a committed run adds
			// nothing: the committed rows stay untouched by the failed attempt.
			// Remediation wave 1: the fault rides the flag→timestamp boundary (the
			// reference + flag are re-upserted with their identical committed
			// values; the timestamp — LAST in the wave-1 order — is never reached).
			const { port: port3, dir: dir3 } = await realFolderPort();
			try {
				const failedAgain = await runSnapshotWrite(
					{ ...ports, filePort: port3 },
					{ folderReference: WELL_FORMED_REFERENCE },
					{ at: "after-bookkeeping-flag" },
				);
				assert.equal(failedAgain.status, "failed");
				const flagAfter = db
					.prepare('SELECT "value" FROM "meta" WHERE "key" = ?')
					.get(BACKUP_META_KEY_AUTO_CONFIGURED) as { value: string } | undefined;
				assert.equal(
					flagAfter === undefined ? null : flagAfter.value,
					"1",
					"the committed flag is untouched — the failed attempt adds nothing",
				);
				const timestampAfter = db
					.prepare('SELECT "value" FROM "meta" WHERE "key" = ?')
					.get(BACKUP_META_KEY_LAST_TIMESTAMP) as { value: string } | undefined;
				assert.equal(
					timestampAfter === undefined ? null : timestampAfter.value,
					CLOCK_VALUE,
					"the committed timestamp is untouched — the wave-1 order never refreshes it on a failed run",
				);
				// The previously-committed State B truth survives the failed attempt
				// intact (self-healing already happened), and 5.5 stays suppressed
				// over those rows (the flag's statement remains true).
				assert.deepEqual(
					decideBackupSetupState(
						await metaOver(db).get(BACKUP_META_KEY_FOLDER_REFERENCE),
						await metaOver(db).get(BACKUP_META_KEY_LAST_TIMESTAMP),
					),
					{ arm: "state-b", reference: WELL_FORMED_REFERENCE, timestamp: CLOCK_VALUE },
				);
				const gateAfterFailed = await readMilestoneGate(metaOver(db));
				assert.equal(gateAfterFailed.ok, true);
				if (!gateAfterFailed.ok) throw new Error("unreachable");
				assert.equal(
					decideMilestoneSuggestion(
						milestoneInput({
							readOk: gateAfterFailed.ok,
							dismissedValue: gateAfterFailed.dismissedValue,
							suppressedValue: gateAfterFailed.suppressedValue,
						}),
					),
					"hidden-suppressed",
				);
			} finally {
				await rm(dir3, { recursive: true, force: true });
			}
		} finally {
			await rm(dir, { recursive: true, force: true });
		}
	});

	test("7.1-I01 I01-3 [P0] the 5.5 interplay: the exact-sentinel backup_auto_configured write flips the milestone suppression arm — a stray value never counts", async () => {
		const db = openMigratedDb();
		const meta = metaOver(db);
		// Before setup: the suppression key is absent → the gate is not suppressed.
		const before = await readMilestoneGate(meta);
		assert.equal(before.ok, true);
		if (!before.ok) throw new Error("unreachable");
		assert.equal(
			decideMilestoneSuggestion(
				milestoneInput({
					readOk: before.ok,
					dismissedValue: before.dismissedValue,
					suppressedValue: before.suppressedValue,
				}),
			),
			"show",
			"unconfigured backup never suppresses the milestone suggestion",
		);
		// The E7-owned write (7.1's setup bookkeeping — the pipeline path here):
		await meta.set(BACKUP_META_KEY_AUTO_CONFIGURED, "1");
		const after = await readMilestoneGate(meta);
		if (!after.ok) throw new Error("unreachable");
		assert.equal(
			decideMilestoneSuggestion(
				milestoneInput({
					readOk: after.ok,
					dismissedValue: after.dismissedValue,
					suppressedValue: after.suppressedValue,
				}),
			),
			"hidden-suppressed",
			"the exact-sentinel write flips the suppression arm exactly once",
		);
		// A stray value is NOT the sentinel — the exact-sentinel counting holds.
		await meta.set(BACKUP_META_KEY_AUTO_CONFIGURED, "0");
		const stray = await readMilestoneGate(meta);
		if (!stray.ok) throw new Error("unreachable");
		assert.equal(
			decideMilestoneSuggestion(
				milestoneInput({
					readOk: stray.ok,
					dismissedValue: stray.dismissedValue,
					suppressedValue: stray.suppressedValue,
				}),
			),
			"show",
			"a stray value never counts as configured (never fabricated)",
		);
	});

	test("7.1-I01 I01-4 [P0] relaunch honesty from real meta rows: State B composes ONLY from the persisted reference + committed timestamp; absent/stray honestly re-opens State A", async () => {
		const db = openMigratedDb();
		const meta = metaOver(db);
		const read = async () =>
			decideBackupSetupState(
				await meta.get(BACKUP_META_KEY_FOLDER_REFERENCE),
				await meta.get(BACKUP_META_KEY_LAST_TIMESTAMP),
			);
		// Honest State A before anything is persisted.
		assert.deepEqual(await read(), { arm: "state-a" });
		// The reference alone (the crash-window class) is STILL honest State A.
		await meta.set(BACKUP_META_KEY_FOLDER_REFERENCE, JSON.stringify(WELL_FORMED_REFERENCE));
		assert.deepEqual(await read(), { arm: "state-a" });
		// Both legs committed → State B with the REAL committed timestamp.
		await meta.set(BACKUP_META_KEY_LAST_TIMESTAMP, CLOCK_VALUE);
		const configured = await read();
		assert.deepEqual(configured, {
			arm: "state-b",
			reference: WELL_FORMED_REFERENCE,
			timestamp: CLOCK_VALUE,
		});
		// A stray/malformed reference never fabricates State B.
		await meta.set(BACKUP_META_KEY_FOLDER_REFERENCE, "not-json");
		assert.deepEqual(await read(), { arm: "state-a" });
		await meta.set(
			BACKUP_META_KEY_FOLDER_REFERENCE,
			JSON.stringify({ platform: "windows-explorer" }),
		);
		assert.deepEqual(await read(), { arm: "state-a" });
		// A malformed timestamp never fabricates State B either.
		await meta.set(BACKUP_META_KEY_FOLDER_REFERENCE, JSON.stringify(WELL_FORMED_REFERENCE));
		await meta.set(BACKUP_META_KEY_LAST_TIMESTAMP, "yesterday");
		assert.deepEqual(await read(), { arm: "state-a" });
		// The round-trip proof is NOT part of the persisted state: State B composes
		// from the rows alone (C02-4's persisted-proof source — the engine proof is
		// re-run at acquisition, never at relaunch).
		const { port, dir } = await realFolderPort();
		try {
			const proof = await runRoundTripProof(port);
			assert.deepEqual(proof, { status: "proven" });
			assert.deepEqual(
				await read(),
				{ arm: "state-a" },
				"a proof run alone never fabricates State B",
			);
		} finally {
			await rm(dir, { recursive: true, force: true });
		}
	});
});
