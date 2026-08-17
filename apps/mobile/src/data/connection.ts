// Story 2.3 (AC1/AC2/AC3; test-design contract pin-down §A composition root) —
// THE open seam and the single file permitted to reference expo-sqlite /
// expo-secure-store / expo-crypto statically (§A invariant; static-corpus §A arm
// is the guard). Every access goes through ONE long-lived connection
// (AD-14 — no per-query open/close): the seam is memoized, and the canonical
// key statement (the §D single-site builder) executes IMMEDIATELY after open,
// before any other statement (story §Store design contract).
//
// Import-time discipline for the L1 suites: static references here are
// TYPE-ONLY (erased at runtime); value resolution of the native modules is
// deferred to async call time via dynamic import, so `node --test` can import
// this composition root in plain node. (key.ts's SecureStore/crypto seams use
// the same deferred discipline — call time only.)
//
// Boot init (AC2): runMigrations executes the §F forward-only chain
// (migrator-bookkeeping machinery over the drizzle-kit-generated chain mirror)
// BEFORE any query path is handed out; ANY init failure is mapped to the
// domain public-entry store-read code — fail-closed (R-010; never silent
// re-mint, never a crash) and surfaced to the caller as ok:false for the §G
// Quiet Error boundary. Mounting the boundary at boot is 2.4's
// forward-consumer contract ("Store init at boot"); this module ships the
// machinery + the failure mapping.
//
// Static-corpus §D note: comments here deliberately never restate the two-word
// handshake text — the single emission site lives in pragma-key.ts.

import { ERR_STORE_READ_FAILED } from "@forgetfuldrinker/domain";
import type { SQLiteDatabase } from "expo-sqlite";
import { buildDraftUpsertStatement, createDraftWriteScheduler } from "./draft-writer.ts";
import { ensureStoreKey } from "./key.ts";
import { createMetaStore, META_SEED_ROWS, type MetaStore } from "./meta.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import {
	applyMigrationChain,
	type MigrationDriver,
	type MigrationStep,
} from "./migrator-bookkeeping.ts";
import { buildPragmaKeyStatement } from "./pragma-key.ts";
import { createWriteQueue, type WriteQueue } from "./writer.ts";

/** The single database file (one encrypted file per app lifetime — AD-14). */
export const DATABASE_NAME = "forgetfuldrinker.db";

/** Bookkeeping table (NOT part of the chain): applied chain ids survive OTA delivery. */
const BOOKKEEPING_TABLE = "__store_migrations";

/** Minimal driver contract the open seam keys (the expo driver satisfies it). */
export interface KeyedDriver {
	execAsync(sql: string): Promise<unknown>;
}

/**
 * The pinned composition-root seam: memoized long-lived connection; the
 * canonical key statement is the FIRST statement executed after open.
 */
export function createConnectionStore<T extends KeyedDriver>({
	open,
	keyHex,
}: {
	open: () => Promise<T>;
	keyHex: string;
}): { connection(): Promise<T> } {
	let pending: Promise<T> | null = null;
	return {
		connection(): Promise<T> {
			if (pending === null) {
				pending = open().then(async (driver) => {
					await driver.execAsync(buildPragmaKeyStatement(keyHex));
					return driver;
				});
			}
			return pending;
		},
	};
}

/** Synchronous transactional driver adapter over the expo sync API (§F execution). */
function createSyncMigrationDriver(database: SQLiteDatabase): MigrationDriver & {
	readAppliedIds(): readonly number[];
	recordAppliedId(id: number): void;
} {
	return {
		begin: () => database.execSync("BEGIN"),
		run: (sql: string) => database.execSync(sql),
		commit: () => database.execSync("COMMIT"),
		rollback: () => database.execSync("ROLLBACK"),
		readAppliedIds: () =>
			database
				.getAllSync<{ id: number }>(`SELECT id FROM ${BOOKKEEPING_TABLE} ORDER BY id ASC`)
				.map((row) => row.id),
		recordAppliedId: (id: number) => {
			database.runSync(`INSERT INTO ${BOOKKEEPING_TABLE} (id) VALUES (?)`, [id]);
		},
	};
}

/**
 * Run the §F machinery at boot BEFORE any query: create the bookkeeping table
 * idempotently (never part of the chain itself), read applied ids, plan, and
 * apply per-step-transactionally. Any gap/fault throws (§F); the caller maps it
 * to the fail-closed init path.
 */
function runMigrations(database: SQLiteDatabase): void {
	database.execSync(
		`CREATE TABLE IF NOT EXISTS ${BOOKKEEPING_TABLE} (id INTEGER PRIMARY KEY NOT NULL)`,
	);
	const driver = createSyncMigrationDriver(database);
	const steps: readonly MigrationStep[] = MIGRATION_CHAIN;
	applyMigrationChain({
		steps,
		driver,
		readApplied: () => driver.readAppliedIds(),
		recordApplied: (id) => driver.recordAppliedId(id),
	});
}

/** The typed store seams later stories consume (Task 4 repository seam). */
export interface StoreRuntime {
	/** The long-lived connection (AD-14). */
	database: SQLiteDatabase;
	/** Meta key-value seam (2.5/5.5/7.x key registry composes here). */
	meta: MetaStore;
	/** The single-writer serialization seam (3.9 atomic capture, 7.5 restore lock). */
	writeQueue: WriteQueue;
	/** The 3.8 persistence engine: ≤500 ms trailing-edge draft writes + boundary flush. */
	draft: {
		scheduleWrite(payloadJson: string): void;
		flushWrite(): void;
	};
}

export type StoreInitOutcome =
	| { ok: true; runtime: StoreRuntime }
	| { ok: false; code: typeof ERR_STORE_READ_FAILED };

/**
 * Boot-time store initialization (AC2/AC3). First launch generates the key into
 * SecureStore (§C class-constrained); a present key is reused byte-equal; the
 * iOS-reinstall orphan nuance stamps a fresh file with the stored key
 * (R-010); ANY failure (key channel, open, handshake probe, migration gap or
 * fault) fails CLOSED into ok:false with the domain store-read code — never a
 * silent re-mint, never an unhandled rejection.
 */
// Deferred native resolution at call time (same discipline as key.ts: literal
// specifier require — Metro graph-included, jest-registry mapped, never
// executed by the plain-node L1 suites; the static §A site in THIS file is the
// type-only import above).
declare const require: (specifier: string) => Record<string, unknown>;

export async function initStore(): Promise<StoreInitOutcome> {
	try {
		const keyHex = await ensureStoreKey();
		const { openDatabaseAsync } = require("expo-sqlite") as unknown as {
			openDatabaseAsync(name: string): Promise<SQLiteDatabase>;
		};
		const store = createConnectionStore<SQLiteDatabase>({
			open: () => openDatabaseAsync(DATABASE_NAME),
			keyHex,
		});
		const database = await store.connection();
		// Handshake probe: a key mismatch (e.g. missing-key-over-present-DB path) leaves
		// the file unreadable — detected here, never silently rebuilt (decision table
		// maps the state below).
		database.getAllSync("SELECT name FROM sqlite_master LIMIT 1");
		runMigrations(database);
		const writeQueue = createWriteQueue();
		const meta = createMetaStore({
			exec: (sql, params) => database.runAsync(sql, [...params] as never),
			queryRows: async (sql, params) => database.getAllAsync(sql, [...params] as never),
		});
		for (const seed of META_SEED_ROWS) await meta.set(seed.key, seed.value);
		const scheduler = createDraftWriteScheduler({
			write: (payloadJson) => {
				const { sql, params } = buildDraftUpsertStatement(payloadJson, new Date());
				void writeQueue.enqueue(() => database.runAsync(sql, [...params] as never));
			},
			setTimer: (fn, ms) => setTimeout(fn, ms),
			clearTimer: (id) => {
				clearTimeout(id as Parameters<typeof clearTimeout>[0]);
			},
		});
		return {
			ok: true,
			runtime: {
				database,
				meta,
				writeQueue,
				draft: { scheduleWrite: scheduler.schedule, flushWrite: scheduler.flush },
			},
		};
	} catch {
		// Fail-closed (AC3; R-010): ANY init failure (key channel, open, handshake
		// probe, migration gap or fault) surfaces as ok:false with the domain
		// store-read code — never a crash, never a blank screen, never a silent
		// re-mint of the key over an existing file (§F carries no "rebuild"
		// shape; the §G boundary is the render surface for this path).
		return { ok: false, code: ERR_STORE_READ_FAILED };
	}
}
