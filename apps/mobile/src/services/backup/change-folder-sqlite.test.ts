// Story 7.3 ATDD RED scaffold — 7.3-I01 (I31-1…I31-5): the change-folder
// re-point over REAL migrated `node:sqlite` (the 7.1/7.2-I01 harness lineage).
// SQL evidence selects stored values and row order — never component
// simulation. The planned change-folder flow does NOT exist yet — the
// fail-closed `change-folder-flow.ts` NOT-IMPLEMENTED stub (the ports.ts marker
// convention) rejects every planned trigger with the recorded scaffold marker,
// so every arm fails BEHAVIORALLY through the `plannedChangeCall` shim:
// expected planned meta-row effects vs received the named marker — never an
// import crash, skip, or zero-work failure. The eligibility sentinel + folder
// reference + timestamp ride the REAL MetaStore rows; the snapshot content is
// read back from a REAL per-test temp folder. The same-boot discipline holds:
// THE writer singleton per scenario (lazy first access; the only lane reset is
// `setSnapshotWriterRuntime(null)` between scenarios — never a fresh factory).
// The byte-frozen `CATALOG_SELECT`, `palate-read.ts` and the RQ-4.1 machinery
// are never consumed here (ST1-3 pins that separately).

import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { readdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { createBackupSnapshotReader } from "../../data/backup-read.ts";
import { flavorOptions } from "../../data/flavor-options.ts";
import { createMetaStore, META_SEED_ROWS } from "../../data/meta.ts";
import { MIGRATION_CHAIN } from "../../data/migrations/chain.ts";
import { createWriteQueue } from "../../data/writer.ts";
import { backupFolderReference } from "../../test-fixtures/backup-folder-reference.ts";
import {
	BACKUP_META_KEY_AUTO_CONFIGURED,
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
	SNAPSHOT_FINAL_FILE_NAME,
	type SnapshotWriteRequest,
} from "./atomicity.ts";
import { createAutoSnapshotEnqueuer } from "./auto-snapshot.ts";
import { CHANGE_FOLDER_SCAFFOLD_MARKER, createChangeFolderFlow } from "./change-folder-flow.ts";
import type {
	BackupFolderReference,
	FileSystemPort,
	FolderPickerOutcome,
	MetaBookkeepingPort,
} from "./ports.ts";
import {
	createSnapshotWriterCore,
	type SnapshotQueuePorts,
	type SnapshotWriterCore,
} from "./queue.ts";
import { readRecordOwnedSnapshotMeta, serializeSnapshot } from "./serializer.ts";
import { getSnapshotWriterRuntime, setSnapshotWriterRuntime } from "./writer-runtime.ts";

const OLD_CLOCK = "2026-09-20T09:00:00.000Z";
const CLOCK = "2026-09-21T12:00:00.000Z";
const MILESTONE_KEY = "milestone_backup_suggestion_dismissed";
const DEVICE_LOCAL_KEYS = [
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
	BACKUP_META_KEY_AUTO_CONFIGURED,
	"taxonomy_versions",
	"first_open_done",
] as const;

const OLD_REFERENCE: BackupFolderReference = backupFolderReference({
	uri: "content://com.android.externalstorage.documents/tree/primary%3AOldBackups",
	displayName: "OldBackups",
});
const NEW_REFERENCE: BackupFolderReference = backupFolderReference({
	uri: "content://com.android.externalstorage.documents/tree/primary%3ANewBackups",
	displayName: "NewBackups",
});

const upsertMeta = (db: DatabaseSync, key: string, value: string): void => {
	db.prepare(
		`INSERT INTO "meta" ("key", "value") VALUES (?, ?) ON CONFLICT("key") DO UPDATE SET "value" = excluded."value"`,
	).run(key, value);
};

interface SqliteScenario {
	db: DatabaseSync;
	oldDir: string;
	newDir: string;
	meta: MetaBookkeepingPort;
	metaGet: (key: string) => Promise<string | null>;
	queryRows: (sql: string, params: readonly unknown[]) => Promise<Array<Record<string, unknown>>>;
	withDeps: (
		overrides: Partial<Parameters<typeof createChangeFolderFlow>[0]>,
	) => Parameters<typeof createChangeFolderFlow>[0];
	flow: ReturnType<typeof createChangeFolderFlow>;
	/** H1/F014 — the observed writer core's accepted-enqueue-call latch. */
	untilEnqueueCount: (target: number) => Promise<void>;
	/** H1/F014 — resolves when every accepted writer request's promise has
	 *  settled (the committed result resolves only after the bookkeeping
	 *  upserts — the observed boundary replacing wall-clock settles). */
	untilCoreSettled: () => Promise<void>;
	cleanup: () => Promise<void>;
}

/**
 * Builds ONE real-store scenario: the migrated `node:sqlite` connection, the
 * REAL MetaStore driver over it, REAL per-test temp folders (the OLD seeded
 * with the committed snapshot bytes), and the planned change flow over the
 * REAL meta + THE lazy writer instance.
 */
function buildScenario(): SqliteScenario {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	const oldDir = mkdtempSync(join(tmpdir(), "fd-backup-73-sqlite-old-"));
	const newDir = mkdtempSync(join(tmpdir(), "fd-backup-73-sqlite-new-"));
	const metaStore = createMetaStore({
		exec: async (sql, params) => {
			db.prepare(sql).run(...(params as never[]));
			return undefined;
		},
		queryRows: async (sql, params) => db.prepare(sql).all(...(params as never[])) as unknown[],
	});
	// The configured State B truth over the REAL rows + the OLD snapshot bytes.
	// 7.3 DEV scaffold-mechanics correction (recorded): the harness seeds the
	// app-boot device-local keys (`first_open_done` marker + the
	// `taxonomy_versions` runtime-created map) that the REAL booted store
	// always carries — I31-3's census binds EXACTLY the five device-local keys,
	// so the omitted seeds were a harness gap, never a flow-shape correction.
	// The census inspects key existence only; the values mirror the boot
	// composition's writes (first-open marker "1"; an empty version map).
	upsertMeta(db, BACKUP_META_KEY_FOLDER_REFERENCE, JSON.stringify(OLD_REFERENCE));
	upsertMeta(db, BACKUP_META_KEY_LAST_TIMESTAMP, OLD_CLOCK);
	upsertMeta(db, BACKUP_META_KEY_AUTO_CONFIGURED, "1");
	upsertMeta(db, MILESTONE_KEY, "1");
	upsertMeta(db, "first_open_done", "1");
	upsertMeta(db, "taxonomy_versions", "{}");
	writeFileSync(
		join(oldDir, SNAPSHOT_FINAL_FILE_NAME),
		serializeSnapshot([], OLD_CLOCK, { [MILESTONE_KEY]: "1" }),
		"utf8",
	);
	// H1/F014 — the observed writer core: installed as THE process-level writer
	// (the scenario's `writer` dependency delegates into it), so every enqueue
	// call is counted and its run promise tracked — `untilCoreSettled()` is the
	// committed-file+bookkeeping boundary replacing the recorded wall-time
	// settle (real-fs threadpool I/O under load was never the signal).
	const baseRealWriter = createSnapshotWriterCore();
	let enqueueCalls = 0;
	let corePending = 0;
	const enqueueWaiters: Array<{ target: number; resolve: () => void }> = [];
	const coreSettleWaiters: Array<() => void> = [];
	const fireTargetWaiters = (
		waiters: Array<{ target: number; resolve: () => void }>,
		counter: () => number,
	): void => {
		const remaining: Array<{ target: number; resolve: () => void }> = [];
		for (const w of waiters.splice(0)) {
			if (counter() >= w.target) {
				w.resolve();
			} else {
				remaining.push(w);
			}
		}
		for (const w of remaining) waiters.push(w);
	};
	const coreDecrement = (): void => {
		corePending -= 1;
		if (corePending === 0) {
			const ws = coreSettleWaiters.splice(0);
			for (const w of ws) w();
		}
	};
	const observedWriter: SnapshotWriterCore = {
		enqueue(ports: SnapshotQueuePorts, request: SnapshotWriteRequest) {
			enqueueCalls += 1;
			corePending += 1;
			const p = baseRealWriter.enqueue(ports, request);
			p.then(coreDecrement, coreDecrement);
			fireTargetWaiters(enqueueWaiters, () => enqueueCalls);
			return p;
		},
		enqueueCount: () => baseRealWriter.enqueueCount(),
	};
	setSnapshotWriterRuntime(observedWriter);
	const realWriter = getSnapshotWriterRuntime();
	const queryRows = async (sql: string, params: readonly unknown[]) =>
		db.prepare(sql).all(...(params as never[])) as Array<Record<string, unknown>>;
	const meta: MetaBookkeepingPort = metaStore;
	const deps: Parameters<typeof createChangeFolderFlow>[0] = {
		picker: {
			pickFolder: async (): Promise<FolderPickerOutcome> => ({
				granted: true,
				reference: NEW_REFERENCE,
			}),
		},
		buildFilePort: () => newFolderPort(newDir),
		writer: {
			enqueue: async (ports, request) => await realWriter.enqueue(ports, request),
			// The ADDITIVE observational member (the 7.5 drain loop's seam) —
			// forwarded to the same real writer the delegate enqueues into.
			enqueueCount: () => realWriter.enqueueCount(),
		},
		readEntries: createBackupSnapshotReader({ queryRows }).readEntries,
		serialize: serializeSnapshot,
		readRecordMeta: async () => await readRecordOwnedSnapshotMeta(meta),
		meta,
		clock: () => CLOCK,
	};
	const flow = createChangeFolderFlow(deps);
	return {
		db,
		oldDir,
		newDir,
		meta,
		metaGet: (key) => metaStore.get(key),
		queryRows,
		withDeps: (overrides) => ({ ...deps, ...overrides }),
		flow,
		untilEnqueueCount: (target: number) =>
			enqueueCalls >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						enqueueWaiters.push({ target, resolve });
					}),
		untilCoreSettled: () =>
			corePending === 0
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						coreSettleWaiters.push(resolve);
					}),
		cleanup: async () => {
			// The sanctioned lane reset between scenarios (never within one).
			setSnapshotWriterRuntime(null);
			rmSync(oldDir, { recursive: true, force: true });
			rmSync(newDir, { recursive: true, force: true });
		},
	};
}

/** A REAL-folder FileSystemPort (the atomicity harness's real-fs lineage). */
function newFolderPort(dir: string): FileSystemPort {
	return {
		async write(name, content) {
			await writeFile(join(dir, name), content, "utf8");
		},
		async read(name) {
			return await readFile(join(dir, name), "utf8");
		},
		async delete(name) {
			rmSync(join(dir, name), { force: true });
		},
		async exists(name) {
			return (await readdir(dir)).includes(name);
		},
		async rename(fromName, toName) {
			await rename(join(dir, fromName), join(dir, toName));
		},
	};
}

/**
 * The plannedChangeCall shim (the ports.ts marker convention): every arm fails
 * HERE with the named expected-vs-received reason until the DEV leaf replaces
 * the NOT-IMPLEMENTED stub.
 */
async function plannedChangeCall<T>(planned: string, call: () => Promise<T>): Promise<T> {
	try {
		return await call();
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		if (message.startsWith(CHANGE_FOLDER_SCAFFOLD_MARKER)) {
			assert.fail(
				`Story 7.3 RED (expected-vs-received): ${planned} — received the fail-closed ` +
					`NOT-IMPLEMENTED scaffold marker (the planned change-folder flow is the DEV ` +
					`leaf's surface; the real-SQLite meta-row effects cannot be observed until ` +
					`it lands).`,
			);
		}
		throw error;
	}
}

describe("Story 7.3 change-folder re-point over real migrated SQLite (7.3-I01 ATDD RED scaffold)", () => {
	test("7.3-I01 I31-1 [P0] the change re-points backup_folder_reference over real rows (the persisted reference is the ONLY State B source) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = buildScenario();
		try {
			await plannedChangeCall(
				"planned C3 (real rows): the committed change re-points the persisted " +
					"backup_folder_reference row to the NEW reference (the setup bookkeeping " +
					"shape's reference leg; the setup pipeline re-invoked from State B)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			const row = (await s.queryRows('SELECT "value" FROM "meta" WHERE "key" = ?', [
				BACKUP_META_KEY_FOLDER_REFERENCE,
			])) as Array<{ value: string }>;
			assert.equal(row.length, 1, "exactly ONE reference row");
			assert.deepEqual(JSON.parse(row[0]?.value as string), NEW_REFERENCE);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-I01 I31-2 [P0] backup_last_timestamp refreshed on commit ONLY; a failed change leaves it intact — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = buildScenario();
		try {
			// Leg 1 — a FAILED change (the grant yields no persisted permission) never
			// touches the timestamp row: pre-bookkeeping failures persist NOTHING.
			const refusedFlow = createChangeFolderFlow(
				s.withDeps({
					picker: {
						pickFolder: async (): Promise<FolderPickerOutcome> => ({
							granted: true,
							reference: null,
						}),
					},
				}),
			);
			await plannedChangeCall(
				"planned C4 (real rows, leg 1): the failed change persists NOTHING — the " +
					"backup_last_timestamp row stays the committed OLD truth (zero second " +
					"timestamp writers; zero bookkeeping writes)",
				() => refusedFlow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.equal(await s.metaGet(BACKUP_META_KEY_LAST_TIMESTAMP), OLD_CLOCK);
			// Leg 2 — a COMMITTED change refreshes the row exactly once (timestamp LAST).
			await plannedChangeCall(
				"planned C3 (real rows, leg 2): the committed bookkeeping refreshes the " +
					"backup_last_timestamp row exactly once — the committed write's value (the " +
					"wave-1 order's LAST leg)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.equal(await s.metaGet(BACKUP_META_KEY_LAST_TIMESTAMP), CLOCK);
		} finally {
			await s.cleanup();
		}
	});

	test('7.3-I01 I31-3 [P0] backup_auto_configured re-written idempotently as exactly "1" (a stray value never fabricated; the 5.5 suppression interplay stays intact; device-local keys stay device-local) — RED: the fail-closed scaffold rejects the planned trigger', async () => {
		const s = buildScenario();
		try {
			await plannedChangeCall(
				"planned C3 (real rows): the committed bookkeeping re-writes the " +
					'backup_auto_configured row as EXACTLY the "1" sentinel (idempotent over the ' +
					"seeded configured truth; a stray value is never fabricated; the 5.5 suppression " +
					"interplay stays intact)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.equal(await s.metaGet(BACKUP_META_KEY_AUTO_CONFIGURED), "1");
			assert.equal(await s.metaGet(MILESTONE_KEY), "1", "the record-owned 5.5 key rides untouched");
			const rows = (await s.queryRows('SELECT "key" FROM "meta" WHERE "key" IN (?, ?, ?, ?, ?)', [
				...DEVICE_LOCAL_KEYS,
			])) as Array<{ key: string }>;
			assert.deepEqual(
				rows.map((row) => row.key).sort(),
				[...DEVICE_LOCAL_KEYS].sort(),
				"exactly the five device-local keys exist — the change added none and fabricated no stray value",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-I01 I31-4 [P0] the entries table is untouched by the change (no schema/migration change; META_SEED_ROWS stays []; the snapshot content rides the dedicated read seam) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = buildScenario();
		try {
			assert.deepEqual(META_SEED_ROWS, [], "consumed byte-green: META_SEED_ROWS stays []");
			const entriesBefore = (await s.queryRows('SELECT * FROM "entries"', [])) as unknown[];
			const tablesBefore = (await s.queryRows(
				'SELECT "name" FROM "sqlite_master" WHERE "type" = \'table\' ORDER BY "name"',
				[],
			)) as Array<{ name: string }>;
			await plannedChangeCall(
				"planned C3 (real rows): the change never writes the entries table — the entry " +
					"rows stay byte-identical and no schema object is added (no migration change; " +
					"the snapshot content rides the dedicated backup-read seam)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			const entriesAfter = (await s.queryRows('SELECT * FROM "entries"', [])) as unknown[];
			assert.deepEqual(entriesAfter, entriesBefore, "the entries table is untouched by the change");
			const tablesAfter = (await s.queryRows(
				'SELECT "name" FROM "sqlite_master" WHERE "type" = \'table\' ORDER BY "name"',
				[],
			)) as Array<{ name: string }>;
			assert.deepEqual(tablesAfter, tablesBefore, "no schema/migration change");
			const committed = JSON.parse(
				await readFile(join(s.newDir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
			) as { entryCount: number; meta: Record<string, string> };
			assert.equal(
				committed.entryCount,
				0,
				"the committed snapshot's entryCount matches the real empty store truth",
			);
			assert.deepEqual(
				committed.meta,
				{ [MILESTONE_KEY]: "1" },
				"the committed envelope's record-owned meta is the real row truth",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-I01 I31-5 [P0] a real save during the change write: the save transaction and the auto-snapshot enqueue serialize on their OWN seams through THE writer, the change request joins the same machine, the store FIFO carries zero snapshot/change-meta work, and the change path keeps the setup path's direct meta dispatch (the 7.2 FIFO serialization stays the AUTO path's recorded sibling class, never forked) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = buildScenario();
		const autoDir = mkdtempSync(join(tmpdir(), "fd-backup-73-sqlite-auto-"));
		const realQueue = createWriteQueue();
		const fifoJobs: string[] = [];
		const writeQueue = {
			enqueue: async <T>(job: () => Promise<T>): Promise<T> => {
				fifoJobs.push("job");
				return await realQueue.enqueue(job);
			},
		};
		try {
			// The REAL save leg over the REAL rows through the REAL store FIFO.
			const starter = flavorOptions.starters[0] as { id: string };
			const saveJob = writeQueue.enqueue(async () => {
				s.db.exec("BEGIN");
				s.db
					.prepare(
						'INSERT INTO "entries" ("id", "type", "flavor_tags", "verdict", "logged_at", "activity_at") VALUES (?, ?, ?, ?, ?, ?)',
					)
					.run(
						"save-1",
						"scotch",
						JSON.stringify([starter.id]),
						"Loved",
						"2026-09-21T11:00:00.000Z",
						"2026-09-21T11:00:00.000Z",
					);
				s.db.exec("COMMIT");
				return undefined;
			});
			await saveJob;
			// The REAL-save emission's AUTO leg (the consumed 7.2 adapter over the
			// REAL meta + THE writer): eligibility at the event, the timestamp-only
			// bookkeeping shape — the reference row stays the OLD truth.
			const autoEnqueuer = createAutoSnapshotEnqueuer({
				meta: s.meta,
				readEntries: createBackupSnapshotReader({ queryRows: s.queryRows }).readEntries,
				readRecordMeta: async () => await readRecordOwnedSnapshotMeta(s.meta),
				serialize: serializeSnapshot,
				filePort: newFolderPort(autoDir),
				clock: () => CLOCK,
				writeQueue,
			});
			autoEnqueuer.onRealSave();
			// H1/F014 — the AUTO leg's fire-and-forget chain is awaited at its
			// own committed-write boundary instead of wall-clock time: observed
			// enqueue call #1, then full run settle (the committed result
			// resolves only after the timestamp bookkeeping settles).
			await s.untilEnqueueCount(1);
			await s.untilCoreSettled();
			// Consumed byte-green (7.2's proven timestamp-only shape):
			assert.equal(
				await s.metaGet(BACKUP_META_KEY_FOLDER_REFERENCE),
				JSON.stringify(OLD_REFERENCE),
				"the AUTO bookkeeping shape never touches the reference row (timestamp-only)",
			);
			assert.equal(
				await s.metaGet(BACKUP_META_KEY_LAST_TIMESTAMP),
				CLOCK,
				"the AUTO leg refreshed the timestamp (the engine's committed bookkeeping)",
			);
			const censusBeforeChange = fifoJobs.length;
			// THE change leg (RED): the change request joins THE same writer machine.
			await plannedChangeCall(
				"planned C2/C3 (real rows): the change request joins THE same writer machine the " +
					"save transaction and the auto enqueue serialized through; the store FIFO carries " +
					"zero snapshot/change-meta work (the snapshot write rides the snapshot machine; " +
					"the change path keeps the setup path's DIRECT meta dispatch — the recorded 7.2 " +
					"sibling class carried forward, never a story-local FIFO fork); the coalesced " +
					"change run commits the snapshot and re-points the reference row",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			// 7.3 DEV scaffold-mechanics correction (recorded): the planned
			// row-shape comparison rides a projected-field deepEqual — `node:sqlite`
			// rows are null-prototype objects, so a deepEqual against an
			// Object-prototype literal (and the scaffold's original assert.equal on
			// two distinct arrays) can never hold: a mechanical scaffold defect,
			// never a flow-shape correction. The planned semantics are unchanged:
			// the entries table holds exactly the committed save row.
			const savedIds = (
				(await s.queryRows('SELECT "id" FROM "entries"', [])) as Array<{
					id: string;
				}>
			).map((row) => row.id);
			assert.deepEqual(
				savedIds,
				["save-1"],
				"the real save committed through the store FIFO; the change never wrote entries",
			);
			assert.deepEqual(
				fifoJobs.slice(censusBeforeChange),
				[],
				"the change path added ZERO store-FIFO jobs (the snapshot write rides the snapshot machine; the change's meta bookkeeping is the setup path's direct dispatch)",
			);
			assert.equal(
				await s.metaGet(BACKUP_META_KEY_FOLDER_REFERENCE),
				JSON.stringify(NEW_REFERENCE),
			);
			assert.equal(await s.metaGet(BACKUP_META_KEY_LAST_TIMESTAMP), CLOCK);
		} finally {
			// H1/F014 — the resource-removal boundary is the observed writer
			// settle (every accepted request's run promise settled), never a
			// wall-clock sleep: rmSync runs only after the owned chains end.
			await s.untilCoreSettled();
			rmSync(autoDir, { recursive: true, force: true });
			await s.cleanup();
		}
	});
});
