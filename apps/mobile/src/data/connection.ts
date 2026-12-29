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
// Step-8 remediation notes (story Change Log 1.3): the init key path flows
// through openWithKeyLifecycle — the pinned L1 decision table drives the REAL
// production path (persist-after-probe; F-7-1), and the draft seam ships with
// a composition-root-owned failure channel (every write rejection observed +
// counted; F-7-3). The handshake probe's scope sentence below is narrowed to
// its true page-1 semantics (F-7-6).
//
// Static-corpus §D note: comments here deliberately never restate the two-word
// handshake text — the single emission site lives in pragma-key.ts. (§A
// extended-arm discipline: comments likewise never restate the quoted
// require()/import() native-module call forms.)

import { ERR_STORE_READ_FAILED } from "@forgetfuldrinker/domain";
import type { SQLiteDatabase } from "expo-sqlite";
import {
	buildDraftDeleteStatement,
	buildDraftUpsertStatement,
	type ClearTimer,
	createDraftWriteScheduler,
	type SetTimer,
} from "./draft-writer.ts";
import {
	type DatabaseFileState,
	type KeyLifecycleDecision,
	mintCandidateKey,
	persistStoreKey,
	planKeyLifecycle,
	readStoredKey,
	type StoredKey,
} from "./key.ts";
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

/** The minimal driver surface the draft seam writes through (meta-seam idiom: params cast at the border). */
export interface DraftWriteDriver {
	runAsync(sql: string, params: never): Promise<unknown>;
}

/**
 * The 3.8 persistence engine: ≤500 ms trailing-edge draft writes + boundary
 * flush — WITH the composition-root-owned failure channel (F-7-3
 * remediation): every write rejection is observed (never an unhandled
 * rejection, observer registered or not) and counted, so a silent write loss
 * is structurally impossible and detectable.
 */
export interface DraftRuntime {
	/** Coalesce a draft-payload change into the trailing-edge window (§E). */
	scheduleWrite(payloadJson: string): void;
	/** Boundary flush: write any pending payload immediately (no-op when idle). */
	flushWrite(): void;
	/**
	 * The 3.8 discard seam: cancel any pending (not yet delivered) payload,
	 * enqueue the singleton delete AFTER everything already delivered (FIFO —
	 * upsert-then-delete ⇒ cleared; a cancelled pending write never lands at
	 * all), then suppress further scheduling and boundary flushes so a pending
	 * or in-flight write can never resurrect a cleared row (AD-4). Same
	 * failure channel parity as every draft write: the delete's rejection is
	 * observed + counted, never user-visible. The suppression is scoped to the
	 * discarding session: it holds until the next draft session begins
	 * (beginDraftSession), so persistence works for every session after a
	 * Discard within one boot.
	 */
	discardDraft(): void;
	/**
	 * Mark the start of a draft session (the screen calls it once per mount):
	 * re-arms scheduling and boundary flushes after a previous session's
	 * Discard. The discard seam's own guarantees (deliver-or-cancel + FIFO
	 * delete-after-delivered) are unaffected — a new session's writes can
	 * never resurrect the cleared row ahead of its own delete.
	 */
	beginDraftSession(): void;
	/**
	 * Story 3.9 save support (AD-4; additive beside discardDraft): deliver-or-cancel
	 * any pending debounced payload — CANCELLED, not delivered, because the save
	 * transaction's own singleton DELETE clears the row (a cancelled pending write
	 * can never resurrect it) — and reset the delivered-payload tracking with it,
	 * then suppress further scheduling and boundary flushes for the saving session
	 * (same session-scoped semantics as discardDraft: beginDraftSession re-arms at
	 * the next mount). The draft DELETE itself belongs to the save transaction,
	 * NEVER this call. The returned recovery callback belongs only to this
	 * attempt. Discard and a newer session invalidate it.
	 */
	suppressForSave(): (() => void) | undefined;
	/** Register (or clear, via null) the consumer's write-failure observer. */
	setWriteErrorObserver(observer: ((error: unknown) => void) | null): void;
	/** Total observed write rejections (silence is detectable, never vacuous). */
	writeErrorCount(): number;
}

/** The typed store seams later stories consume (Task 4 repository seam). */
export interface StoreRuntime {
	/** The long-lived connection (AD-14). */
	database: SQLiteDatabase;
	/** Meta key-value seam (2.5/5.5/7.x key registry composes here). */
	meta: MetaStore;
	/** The single-writer serialization seam (3.9 atomic capture, 7.5 restore lock). */
	writeQueue: WriteQueue;
	/** The 3.8 persistence engine: ≤500 ms trailing-edge draft writes + boundary flush + failure channel. */
	draft: DraftRuntime;
}

export type StoreInitOutcome =
	| { ok: true; runtime: StoreRuntime }
	| { ok: false; code: typeof ERR_STORE_READ_FAILED };

/**
 * The key-lifecycle composition (F-7-1 remediation — the pinned L1 decision
 * table drives the REAL production path; key-lifecycle-wiring.test.ts pins the
 * coincidence). Every native half is injected, so the L1 suites prove the
 * exact ordering the boot init executes:
 *   1. read the stored key (a read persists NOTHING);
 *   2. missing ⇒ mint a CANDIDATE in memory (still nothing persisted);
 *   3. open keyed + page-1 probe — the file-state oracle, page-1/key-validity
 *      scope ONLY (F-7-6 honesty): it proves the offered key opens page 1 (the
 *      SQLCipher header HMAC). Deep-page corruption beyond the schema page is
 *      NOT detected here by design — it surfaces at query time through the
 *      consumer seams (4.4's surface per the forward-consumer table), outside
 *      this init mapping. Buckets: probe failure ⇒ the file is unreadable
 *      under the offered key ("corrupted" — covers BOTH pinned unreadable
 *      rows, missing-key-over-present and true corruption; both fail-closed,
 *      so the bucket never misclassifies); probe pass with no stored key ⇒ a
 *      fresh/0-byte file ("absent"); probe pass with a stored key ⇒ the stored
 *      key opens the file — the table's reuse and fresh-stamp rows coincide
 *      operationally (offer the stored key; a 0-byte file is stamped by the
 *      keyed open itself), so "present" is the honest bucket.
 *   4. generate-first-launch persists the candidate AFTER the probe and BEFORE
 *      any write statement — if the persist faults, the file is still 0-byte,
 *      so the next boot replays first-launch cleanly (a present DB NEVER gets
 *      a junk key persisted over it — the pre-fix defect);
 *   5. fail-closed throws into the init-failure mapping, nothing persisted.
 */
export async function openWithKeyLifecycle<DB>({
	readStoredKey: read,
	mintCandidateKey: mint,
	persistStoreKey: persist,
	open,
	probe,
}: {
	readStoredKey: () => Promise<StoredKey>;
	mintCandidateKey: () => Promise<string>;
	persistStoreKey: (keyHex: string) => Promise<void>;
	open: (keyHex: string) => Promise<DB>;
	probe: (database: DB) => void;
}): Promise<{ database: DB; keyHex: string; decision: KeyLifecycleDecision }> {
	const storedKey = await read();
	const candidate = storedKey === null ? await mint() : null;
	const keyHex = storedKey ?? (candidate as string);
	const database = await open(keyHex);
	let databaseFile: DatabaseFileState;
	try {
		probe(database);
		databaseFile = storedKey === null ? "absent" : "present";
	} catch {
		databaseFile = "corrupted";
	}
	const decision = planKeyLifecycle({ storedKey, databaseFile });
	if (decision.kind === "fail-closed-store-unreadable") {
		throw new Error(
			"store unreadable under the offered key — fail-closed (AC3); the candidate, if any, is discarded unpersisted",
		);
	}
	if (decision.kind === "generate-first-launch") {
		await persist(keyHex);
	}
	return { database, keyHex, decision };
}

/**
 * Build the draft runtime over the single-writer seam (F-7-3 remediation):
 * the trailing-edge scheduler's deliveries serialize through the write queue,
 * and EVERY rejection is observed by the composition root (counted; forwarded
 * to the consumer's observer when one is registered) — never a void-discarded
 * promise, never an unhandled rejection, and an observer's own fault never
 * escapes the channel.
 */
export function createDraftRuntime({
	database,
	writeQueue,
	setTimer,
	clearTimer,
}: {
	database: DraftWriteDriver;
	writeQueue: WriteQueue;
	setTimer: SetTimer;
	clearTimer: ClearTimer;
}): DraftRuntime {
	let observer: ((error: unknown) => void) | null = null;
	let writeErrors = 0;
	let discarded = false;
	let saving: symbol | null = null;
	const reportWriteFailure = (error: unknown): void => {
		writeErrors += 1;
		try {
			observer?.(error);
		} catch {
			// An observer's own fault never escapes the failure channel; the
			// rejection above is already observed + counted.
		}
	};
	const runStatement = (statement: { sql: string; params: readonly unknown[] }): void => {
		writeQueue
			.enqueue(() => database.runAsync(statement.sql, [...statement.params] as never))
			.catch(reportWriteFailure);
	};
	const scheduler = createDraftWriteScheduler({
		write: (payloadJson) => {
			runStatement(buildDraftUpsertStatement(payloadJson, new Date()));
		},
		setTimer,
		clearTimer,
	});
	return {
		scheduleWrite(payloadJson) {
			if (discarded) return;
			scheduler.schedule(payloadJson);
		},
		flushWrite() {
			if (discarded) return;
			scheduler.flush();
		},
		discardDraft() {
			saving = null;
			// The explicit Discard ALWAYS delivers its singleton delete, even when
			// a save attempt armed the session suppression first (the save's own
			// DELETE belongs to a transaction that this Discard cancels/supersedes
			// — the delete is idempotent, so a repeat discard stays harmless).
			discarded = true;
			// Deliver-or-cancel: the pending (undelivered) payload is CANCELLED so
			// it can never land after the delete; anything already delivered is
			// ahead of the delete in the FIFO, so upsert-then-delete still clears.
			scheduler.discard();
			runStatement(buildDraftDeleteStatement());
		},
		beginDraftSession() {
			saving = null;
			// Session-scoped suppression (CR-3.8-01 remediation): the flag holds
			// only until the next draft session begins — persistence works for
			// every session after a Discard within one boot.
			discarded = false;
		},
		suppressForSave() {
			// Story 3.9: deliver-or-cancel + save-session suppression — the
			// transaction's own DELETE clears the row; nothing may deliver after it.
			if (discarded) return;
			discarded = true;
			const attempt = Symbol();
			saving = attempt;
			const interrupted = scheduler.discard();
			return () => {
				if (saving !== attempt) return;
				saving = null;
				discarded = false;
				// The transaction rolled back. Restore only work it cancelled,
				// even if the capture screen has already unmounted.
				if (interrupted !== null) {
					scheduler.schedule(interrupted);
					scheduler.flush();
				}
			};
		},
		setWriteErrorObserver(next) {
			observer = next;
		},
		writeErrorCount() {
			return writeErrors;
		},
	};
}

/**
 * Boot-time store initialization (AC2/AC3). The key path flows through
 * openWithKeyLifecycle (the pinned decision table: first launch persists the
 * candidate only after the fresh-file probe; a present key is reused
 * byte-equal; the iOS-reinstall orphan nuance stamps the fresh file with the
 * stored key — R-010); ANY failure (key channel, open, handshake probe,
 * migration gap or fault) fails CLOSED into ok:false with the domain
 * store-read code — never a silent re-mint, never an unhandled rejection.
 */
// Deferred native resolution at call time (same discipline as key.ts: literal
// specifier require — Metro graph-included, jest-registry mapped, never
// executed by the plain-node L1 suites; the static §A site in THIS file is the
// type-only import above).
declare const require: (specifier: string) => Record<string, unknown>;

export async function initStore(): Promise<StoreInitOutcome> {
	try {
		const { openDatabaseAsync } = require("expo-sqlite") as unknown as {
			openDatabaseAsync(name: string): Promise<SQLiteDatabase>;
		};
		const { database } = await openWithKeyLifecycle<SQLiteDatabase>({
			readStoredKey,
			mintCandidateKey,
			persistStoreKey,
			open: (keyHex) =>
				createConnectionStore<SQLiteDatabase>({
					open: () => openDatabaseAsync(DATABASE_NAME),
					keyHex,
				}).connection(),
			probe: (opened) => {
				// Page-1 handshake probe (scope per openWithKeyLifecycle's contract).
				opened.getAllSync("SELECT name FROM sqlite_master LIMIT 1");
			},
		});
		runMigrations(database);
		const writeQueue = createWriteQueue();
		const meta = createMetaStore({
			exec: (sql, params) => database.runAsync(sql, [...params] as never),
			queryRows: async (sql, params) => database.getAllAsync(sql, [...params] as never),
		});
		for (const seed of META_SEED_ROWS) await meta.set(seed.key, seed.value);
		const draft = createDraftRuntime({
			database,
			writeQueue,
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
				draft,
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
