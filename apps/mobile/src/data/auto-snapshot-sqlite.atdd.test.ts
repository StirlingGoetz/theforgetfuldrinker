// Story 7.2 ATDD RED scaffold — 7.2-I01 (I01-1…I01-5): the save→snapshot cycle
// over REAL migrated `node:sqlite` (the 4.8-I01/entry-save-sqlite harness
// lineage). SQL evidence selects stored values and row order — never component
// simulation. The planned 7.2 glue modules (`../services/backup/
// auto-backup-decisions.ts` + `../services/backup/auto-snapshot.ts`) do not
// exist yet, so every arm fails BEHAVIORALLY at the planned-module guard with a
// named missing-export reason — never an import crash, skip, or zero-work
// failure. The eligibility sentinel + folder reference ride the REAL MetaStore;
// the snapshot content is read back from a REAL per-test temp folder through the
// REAL dedicated `backup-read.ts` seam and the REAL 7.1 serializer. The
// byte-frozen `CATALOG_SELECT`, `palate-read.ts` and the RQ-4.1 machinery are
// never consumed here (ST1-3 pins that separately). The same-boot discipline
// holds: ONE store runtime composition and THE writer singleton per scenario;
// the only lane reset is `setSnapshotWriterRuntime(null)` between scenarios.

import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { readdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, test } from "node:test";
import { SNAPSHOT_FINAL_FILE_NAME } from "../services/backup/atomicity.ts";
import type { FileSystemPort } from "../services/backup/ports.ts";
import { readRecordOwnedSnapshotMeta, serializeSnapshot } from "../services/backup/serializer.ts";
import { setSnapshotWriterRuntime } from "../services/backup/writer-runtime.ts";
import { createBackupSnapshotReader } from "./backup-read.ts";
import { createDraftRuntime } from "./connection.ts";
import { createEntrySaveRuntime, type EntrySaveInput } from "./entry-write.ts";
import { flavorOptions } from "./flavor-options.ts";
import { createMetaStore } from "./meta.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { createWriteQueue } from "./writer.ts";

const CLOCK = "2026-09-21T12:00:00.000Z";
const SENTINEL_KEY = "backup_auto_configured";
const REFERENCE_KEY = "backup_folder_reference";
const TIMESTAMP_KEY = "backup_last_timestamp";
const MILESTONE_KEY = "milestone_backup_suggestion_dismissed";
const DEVICE_LOCAL_KEYS = [
	"backup_folder_reference",
	"backup_last_timestamp",
	"backup_auto_configured",
	"taxonomy_versions",
	"first_open_done",
] as const;

const REFERENCE = {
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ABackups",
	displayName: "Backups",
};

const DECISIONS_PATH = "../services/backup/auto-backup-decisions.ts";
const ADAPTER_PATH = "../services/backup/auto-snapshot.ts";

type PlannedEnqueuer = {
	onRealSave: () => void;
	enqueueFailureCount: () => number;
};

type PlannedAdapter = {
	createAutoSnapshotEnqueuer: (options: {
		meta: {
			get(key: string): Promise<string | null>;
			set(key: string, value: string): Promise<void>;
		};
		readEntries: () => Promise<readonly unknown[]>;
		readRecordMeta: () => Promise<Record<string, string>>;
		serialize: (
			entries: readonly unknown[],
			exportedAt: string,
			recordMeta?: Record<string, string>,
		) => string;
		filePort: FileSystemPort;
		clock: () => string;
	}) => PlannedEnqueuer;
};

/**
 * The planned-module guard: every arm fails HERE with the named missing-export
 * reason until the DEV leaf lands the glue modules.
 */
async function plannedAdapter(): Promise<PlannedAdapter> {
	const missing: string[] = [];
	let adapter: PlannedAdapter | undefined;
	try {
		adapter = (await import(ADAPTER_PATH)) as unknown as PlannedAdapter;
	} catch {
		missing.push(ADAPTER_PATH);
	}
	try {
		// The eligibility decision module is part of the same glue surface.
		await import(DECISIONS_PATH);
	} catch {
		missing.push(DECISIONS_PATH);
	}
	if (adapter === undefined) {
		assert.fail(
			`Story 7.2 RED (missing export): the planned 7.2 glue module(s) ` +
				`${missing.length > 0 ? missing.join(" + ") : "(present but exports absent)"} ` +
				`do not exist yet — the eligibility gate + enqueue adapter (Story 7.2 DEV ` +
				`Task 3) are the RED surface; the real-store save→snapshot cycle cannot be ` +
				`observed until they land.`,
		);
	}
	return adapter;
}

const starter = flavorOptions.starters[0]!;

function captureInput(overrides: { type?: string } = {}): EntrySaveInput {
	return {
		type: overrides.type ?? "scotch",
		origin: "islay",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		flavorTags: [starter.id],
		sliders: { sweetDry: 0, lightFull: 1, smoothPunchy: 0.5 },
		verdict: "Liked",
	};
}

interface SqliteHarness {
	dir: string;
	db: DatabaseSync;
	meta: ReturnType<typeof createMetaStore>;
	readEntries: () => Promise<readonly unknown[]>;
	reads: () => number;
	readsLog: () => number[];
	holdReads: () => void;
	releaseReads: () => void;
	failWrites: (value: boolean) => void;
	filePort: FileSystemPort;
	fileExists: (name: string) => Promise<boolean>;
	readSnapshot: () => Promise<string>;
	settle: () => Promise<void>;
	setClock: (iso: string) => void;
	seedEligibility: () => Promise<void>;
	captureRuntime: (onRealSave: () => void) => ReturnType<typeof createEntrySaveRuntime>;
	entryIds: () => Array<string>;
	entryCount: () => number;
	cleanup: () => void;
}

function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

function sqliteHarness(): SqliteHarness {
	const db = openMigratedDb();
	const dir = mkdtempSync(join(tmpdir(), "fd-backup-72-sqlite-"));
	const metaStore = createMetaStore({
		exec: async (sql, params) => {
			db.prepare(sql).run(...(params as never[]));
			return undefined;
		},
		queryRows: async (sql, params) => db.prepare(sql).all(...(params as never[])) as unknown[],
	});
	const writeQueue = createWriteQueue();
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) {
				db.exec(sql);
				return undefined;
			}
			db.prepare(sql).run(...(params as never[]));
			return undefined;
		},
	};
	const draft = createDraftRuntime({
		database,
		writeQueue,
		setTimer: () => 1,
		clearTimer: () => undefined,
	});
	const queryRows = async (sql: string, params: readonly unknown[]) =>
		db.prepare(sql).all(...(params as never[])) as Array<Record<string, unknown>>;
	const realReader = createBackupSnapshotReader({ queryRows });

	let reads = 0;
	const readsLog: number[] = [];
	let readGate: Promise<void> | null = null;
	let releaseReads: (() => void) | null = null;
	let failWrites = false;
	let clockIso = "2026-09-21T12:00:00.000Z";
	let uuidSeq = 0;

	const readEntries = async (): Promise<readonly unknown[]> => {
		reads += 1;
		// Scaffold-mechanics correction (recorded, never silent): the run reads
		// its rows and logs the count AT ITS READ INVOCATION (its run time) —
		// the planned [1] / [1, 3] values are only meaningful then; gating
		// BEFORE the read made the held run log nothing and the released run
		// log the release-time state, contradicting the planned arm values.
		const rows = await realReader.readEntries();
		readsLog.push(rows.length);
		if (readGate) await readGate;
		return rows;
	};

	const filePort: FileSystemPort = {
		async write(name, content) {
			if (failWrites) throw new Error("7.2 harness: destination write failure");
			await writeFile(join(dir, name), content, "utf8");
		},
		async read(name) {
			return await readFile(join(dir, name), "utf8");
		},
		async delete(name) {
			await rmSync(join(dir, name), { force: true });
			return;
		},
		async exists(name) {
			return readdir(dir).then((names) => names.includes(name));
		},
		async rename(fromName, toName) {
			await rename(join(dir, fromName), join(dir, toName));
		},
	};

	return {
		dir,
		db,
		meta: metaStore,
		readEntries,
		reads: () => reads,
		readsLog: () => [...readsLog],
		holdReads: () => {
			let release!: () => void;
			const promise = new Promise<void>((resolve) => {
				release = resolve;
			});
			readGate = promise;
			releaseReads = release;
		},
		releaseReads: () => {
			releaseReads?.();
			readGate = null;
			releaseReads = null;
		},
		failWrites: (value: boolean) => {
			failWrites = value;
		},
		filePort,
		fileExists: async (name: string) => (await readdir(dir)).includes(name),
		readSnapshot: async () => await readFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
		settle: async () => {
			// Scaffold-mechanics correction (recorded, never silent): a fixed
			// setImmediate spin grants the event loop no wall time for real-fs
			// threadpool I/O (snapshot write/rename) and sqlite work, so the
			// multi-run chains raced the I/O clock under load. The planned
			// wall-time settle keeps the same intent — every in-flight chain
			// has settled — without racing the I/O clock.
			await new Promise((resolve) => setTimeout(resolve, 250));
		},
		setClock: (iso: string) => {
			clockIso = iso;
		},
		seedEligibility: async () => {
			await metaStore.set(SENTINEL_KEY, "1");
			await metaStore.set(REFERENCE_KEY, JSON.stringify(REFERENCE));
		},
		captureRuntime: (onRealSave: () => void) =>
			createEntrySaveRuntime({
				database,
				writeQueue,
				draft,
				uuid: () => `00000000-0000-4000-8000-${String(uuidSeq++).padStart(12, "0")}`,
				now: () => new Date(clockIso),
				onRealSave,
			} as Parameters<typeof createEntrySaveRuntime>[0]),
		entryIds: () =>
			(db.prepare('SELECT "id" FROM "entries"').all() as Array<{ id: string }>).map(
				(row) => row.id,
			),
		entryCount: () => (db.prepare("SELECT COUNT(*) AS n FROM entries").get() as { n: number }).n,
		cleanup: () => {
			db.close();
			rmSync(dir, { recursive: true, force: true });
		},
	};
}

function enqueuerOver(h: SqliteHarness, adapter: PlannedAdapter): PlannedEnqueuer {
	return adapter.createAutoSnapshotEnqueuer({
		meta: h.meta,
		readEntries: h.readEntries,
		readRecordMeta: () => readRecordOwnedSnapshotMeta(h.meta),
		serialize: serializeSnapshot,
		filePort: h.filePort,
		clock: () => CLOCK,
	});
}

describe("Story 7.2 automatic snapshot over real migrated SQLite (7.2-I01)", () => {
	beforeEach(() => {
		// The ONLY sanctioned lane reset (the same-boot arm's seam swap).
		setSnapshotWriterRuntime(null);
	});

	test("7.2-I01 I01-1 [P0] commit → enqueue → run-time read-back over real rows: the snapshot content equals the real store truth (eligibility via the real MetaStore sentinel + reference) — RED: the glue modules are absent", async () => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		try {
			await h.seedEligibility();
			const enqueuer = enqueuerOver(h, adapter);
			const capture = h.captureRuntime(enqueuer.onRealSave);
			await capture.saveEntry(captureInput({ type: "scotch" }));
			await h.settle();
			assert.equal(
				await h.fileExists(SNAPSHOT_FINAL_FILE_NAME),
				true,
				"Story 7.2 RED: expected the automatic snapshot to be written after the real save, received no file",
			);
			const payload = JSON.parse(await h.readSnapshot()) as {
				entryCount: number;
				entries: Array<Record<string, unknown>>;
			};
			assert.equal(payload.entryCount, h.entryCount(), "entryCount equals the real row count");
			assert.deepEqual(
				payload.entries.map((entry) => entry.id),
				h.entryIds(),
				"the snapshot entries are the real stored rows",
			);
			assert.equal(
				(await h.meta.get(TIMESTAMP_KEY)) !== null,
				true,
				"the committed write refreshed backup_last_timestamp",
			);
		} finally {
			h.cleanup();
		}
	});

	test("7.2-I01 I01-2 [P0] the FR-34 milestone-dismissed flag travels through the automated path over real rows; a stray value is absence, never fabricated — RED: the glue modules are absent", async () => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		try {
			await h.seedEligibility();
			const enqueuer = enqueuerOver(h, adapter);
			const capture = h.captureRuntime(enqueuer.onRealSave);
			await h.meta.set(MILESTONE_KEY, "1");
			await capture.saveEntry(captureInput());
			await h.settle();
			let payload = JSON.parse(await h.readSnapshot()) as {
				meta: Record<string, string>;
			};
			assert.deepEqual(
				payload.meta,
				{ [MILESTONE_KEY]: "1" },
				"the record-owned FR-34 flag travels; record-owned meta ONLY",
			);
			// A stray value is absence — the next snapshot never invents the flag.
			await h.meta.set(MILESTONE_KEY, "2");
			await capture.saveEntry(captureInput({ type: "rum" }));
			await h.settle();
			payload = JSON.parse(await h.readSnapshot()) as { meta: Record<string, string> };
			assert.deepEqual(
				payload.meta,
				{},
				"Story 7.2 RED: a stray sentinel value must be absence in the snapshot meta",
			);
		} finally {
			h.cleanup();
		}
	});

	test("7.2-I01 I01-3 [P0] zero device-local leakage + the seeded real draft singleton excluded — RED: the glue modules are absent", async () => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		try {
			await h.seedEligibility();
			await h.meta.set(MILESTONE_KEY, "1");
			for (const key of DEVICE_LOCAL_KEYS) {
				// Scaffold-mechanics correction (recorded, never silent): the
				// folder-reference row is the ELIGIBILITY input the automated
				// path reads at the event — probing it with the leak value "1"
				// would make this arm contradict G01-4's malformed-reference
				// rule (zero enqueue). The key's device-local EXCLUSION is
				// still asserted below: the payload loop covers all five keys.
				if (key === REFERENCE_KEY) continue;
				await h.meta.set(key, key === TIMESTAMP_KEY ? CLOCK : "1");
			}
			// A real in-flight draft singleton row exists before the save.
			h.db
				.prepare('INSERT INTO "draft" ("id", "draft_entry", "updated_at") VALUES (1, ?, ?)')
				.run('{"type":"bourbon","distillery":"Buffalo Trace"}', CLOCK);
			const enqueuer = enqueuerOver(h, adapter);
			const capture = h.captureRuntime(enqueuer.onRealSave);
			await capture.saveEntry(captureInput());
			await h.settle();
			const payload = JSON.parse(await h.readSnapshot()) as {
				entryCount: number;
				entries: Array<Record<string, unknown>>;
				meta: Record<string, string>;
			};
			for (const key of DEVICE_LOCAL_KEYS) {
				assert.equal(
					key in payload.meta,
					false,
					`Story 7.2 RED: device-local key "${key}" must never travel in the snapshot`,
				);
			}
			assert.deepEqual(Object.keys(payload.meta), [MILESTONE_KEY], "record-owned meta only");
			assert.equal(
				payload.entryCount,
				h.entryCount(),
				"the transient draft row is never serialized (entry count excludes it)",
			);
			assert.equal(
				payload.entries.some((entry) => JSON.stringify(entry).includes("Buffalo Trace")),
				false,
				"no draft content anywhere in the snapshot",
			);
		} finally {
			h.cleanup();
		}
	});

	test("7.2-I01 I01-4 [P0] rapid saves over real rows coalesce to the LATEST state in the final snapshot; a failed write retries at the next save with the catalog byte-intact — RED: the glue modules are absent", async () => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		try {
			await h.seedEligibility();
			const enqueuer = enqueuerOver(h, adapter);
			const capture = h.captureRuntime(enqueuer.onRealSave);
			h.holdReads();
			await capture.saveEntry(captureInput({ type: "scotch" }));
			await h.settle();
			await capture.saveEntry(captureInput({ type: "rum" }));
			await h.settle();
			await capture.saveEntry(captureInput({ type: "rye" }));
			await h.settle();
			assert.deepEqual(
				h.readsLog(),
				[1],
				"one running pipeline; the later saves coalesced behind it",
			);
			h.releaseReads();
			await h.settle();
			assert.deepEqual(h.readsLog(), [1, 3], "exactly one queued follow-up re-read at run time");
			const payload = JSON.parse(await h.readSnapshot()) as { entryCount: number };
			assert.equal(
				payload.entryCount,
				3,
				"Story 7.2 RED: the final snapshot must hold the LATEST real state",
			);
			// Failed destination → the next save re-enters via R1 and commits; the
			// catalog stays byte-intact throughout.
			h.failWrites(true);
			await capture.saveEntry(captureInput({ type: "gin" }));
			await h.settle();
			assert.equal(
				await h.fileExists(SNAPSHOT_FINAL_FILE_NAME),
				true,
				"the previous snapshot survives a failed write",
			);
			assert.equal(
				(await h.meta.get(TIMESTAMP_KEY)) === CLOCK,
				true,
				"the timestamp was NOT refreshed by the failed write",
			);
			const countAfterFailure = h.entryCount();
			h.failWrites(false);
			await capture.saveEntry(captureInput({ type: "vodka" }));
			await h.settle();
			assert.equal(h.entryCount(), countAfterFailure + 1, "the catalog kept growing locally");
			const final = JSON.parse(await h.readSnapshot()) as { entryCount: number };
			assert.equal(
				final.entryCount,
				h.entryCount(),
				"Story 7.2 RED: the retry-at-next-save committed a full snapshot of the current catalog",
			);
		} finally {
			h.cleanup();
		}
	});

	test("7.2-I01 I01-5 [P0] full-not-delta: the locked 7.1 envelope with entryCount = the real row count, exact key order, and entries in the authoritative order (never CATALOG_SELECT) — RED: the glue modules are absent", async () => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		try {
			await h.seedEligibility();
			const enqueuer = enqueuerOver(h, adapter);
			const capture = h.captureRuntime(enqueuer.onRealSave);
			h.setClock("2026-09-01T08:00:00.000Z");
			await capture.saveEntry(captureInput({ type: "scotch" }));
			h.setClock("2026-09-15T09:00:00.000Z");
			await capture.saveEntry(captureInput({ type: "rum" }));
			h.setClock("2026-09-08T10:00:00.000Z");
			await capture.saveEntry(captureInput({ type: "rye" }));
			await h.settle();
			const text = await h.readSnapshot();
			const payload = JSON.parse(text) as Record<string, unknown>;
			assert.deepEqual(
				Object.keys(payload),
				["format", "version", "exportedAt", "entryCount", "entries", "meta"],
				"Story 7.2 RED: the locked envelope with fixed key order",
			);
			assert.equal(payload.format, "forgetfuldrinker-backup");
			assert.equal(payload.version, 1);
			assert.equal(payload.entryCount, 3, "full-not-delta: the real row count");
			const authoritative = h.db
				.prepare(
					'SELECT "id" FROM "entries" ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC',
				)
				.all() as Array<{ id: string }>;
			assert.deepEqual(
				(payload.entries as Array<Record<string, unknown>>).map((entry) => entry.id),
				authoritative.map((row) => row.id),
				"entries ride the dedicated seam's authoritative order (rum → rye → scotch by activity_at DESC)",
			);
		} finally {
			h.cleanup();
		}
	});
});
