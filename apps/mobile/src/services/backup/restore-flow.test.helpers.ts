// Story 7.5 ATDD RED scaffold — test-design-story-7-5 §L1b 7.5-UNIT-002
// (C45-1…C45-12): the drain-before-replace quiescence consume-arms on the
// CONSUMED T-Q1…T-Q7 spine, the guarded ONE-transaction replace sequencing,
// the record-owned meta exact-set replacement, and the final-write ordering.
//
// The planned production modules DO NOT exist yet — every arm fails
// BEHAVIORALLY at the planned-module guard (the 7.2/7.4 scaffold precedent),
// never an import crash, skip, or zero-work failure. The arm bodies encode the
// FULL planned contract so the DEV leaf satisfies them by implementing the
// modules; scaffold corrections are recorded, never silent. This scaffold task
// writes NO production code (the 7.5 dispatch hard rule): the guards are the
// only seams.
//
// Runtime determination (the brief §Runtime): THE process-level writer
// instance is load-bearing — the drain arms inject through the SANCTIONED
// `setSnapshotWriterRuntime(core | null)` seam and the flow consumes
// `getSnapshotWriterRuntime()` (never a fresh factory, never a second writer
// path). C45-1…C45-3 ride the REAL `createSnapshotWriterCore` machine over
// controlled port doubles (T-Q1/T-Q6 consumed, never re-derived); C45-4 and
// the final-write arms ride a settle-scripted recording double where the
// assertion target is the FLOW's catch/mapping behavior, not the queue's
// (the queue's settle/reject semantics are the committed T-Q proofs).

// ---------------------------------------------------------------------------
// The planned 7.5 flow contract (documented here; module/file names are the
// brief's suggestion, final at implementation — behavior is binding).
//
// services/backup/restore-flow.ts — the restore orchestration adapter
// (everything injected, NO store import; the composition root binds THE
// singletons):
//   createRestoreFlow(options) => {
//     pickAndValidate(): the picker → the file read → the consumed
//       validateSnapshotFile (./restore-decisions.ts) → the {m} count READ (a
//       FIFO queued read, taken AFTER the file validates — the ONLY store
//       consult in the whole pre-gate flow) → the gate decision.
//     confirmRestore(): DRAIN FIRST — enqueue ONE sentinel snapshot request
//       into THE getSnapshotWriterRuntime() instance with ports bound PER
//       ENQUEUE (the 7.2 timestamp-only shape {folderReference: null}; the
//       sentinel's DB read rides the store FIFO per the 7.2 wave-1 rule) and
//       AWAIT its settle — a REJECTED settle is caught and mapped QUIESCENT —
//       then the ONE guarded FIFO replace transaction
//       (data/restore-replace.ts) → the session-external draft discard AFTER
//       the commit (DraftRuntime.discardDraft()) → the record-owned meta
//       exact-set replacement AFTER the commit (direct PK upserts/deletes
//       OUTSIDE any transaction; a meta-write failure is observed + counted
//       SILENTLY and never unmakes the committed restore) → the success
//       proof = a queued post-commit DATABASE count READ (never a file echo;
//       a count-read failure is the failed-restore arm) → the post-restore
//       snapshot enqueued as the FINAL write (strictly AFTER commit+proof,
//       the timestamp-only shape, ports bound PER ENQUEUE) when a folder is
//       configured; unconfigured → the silent end (no enqueue); a failed
//       final write = the 7.2 silence family (observed + counted, next-save
//       retry, never an error surface).
//     restoreFailureCount(): the silent-failure counter (meta writes, proof
//       reads, final writes — never user-visible, nothing persisted).
//   }
//
// data/restore-replace.ts — the ONE guarded FIFO replace transaction (the
// entry-update.ts guarded-window discipline reused, never the draft coupling):
//   runRestoreReplace({ database, writeQueue, entries, isCancelled? }):
//   BEGIN → DELETE all entries → INSERT each validated entry with its STORED
//   `logged_at`/`activity_at` VERBATIM (never re-composed) → DELETE the draft
//   singleton row → COMMIT, all inside ONE FIFO job; best-effort ROLLBACK on
//   any later-phase failure (a failed rollback never masks the original
//   error); a BEGIN failure has nothing to clean.
// ---------------------------------------------------------------------------
//
// F019 (H5) SHARED-HARNESS CONTRACT: this module carries the suite file's
// shared harness (planned-shape types, fixture entries/snapshots, planned
// module loaders, recording doubles) so the story arms can live in
// focused *.test.ts files. The `.test.helpers.ts` dot-joined suffix
// (a) is OUTSIDE every lane's discovery glob and (b) falls under the
// `.test.`-substring exclusion of the collating censuses — TEST-SUPPORT
// code, never a swept source.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { SnapshotWritePorts, SnapshotWriteRequest, SnapshotWriteResult } from "./atomicity.ts";
import type { FileSystemPort } from "./ports.ts";
import { createSnapshotWriterCore, type SnapshotWriterCore } from "./queue.ts";
import { serializeSnapshot } from "./serializer.ts";
import {
	DRAIN_MAX_SENTINELS,
	drainSnapshotWriterForRestore,
	setSnapshotWriterRuntime,
} from "./writer-runtime.ts";

export type PlannedEntry = {
	id: string;
	type: string;
	distillery: string | null;
	expression: string | null;
	name_override: string | null;
	origin: string | null;
	flavor_tags: readonly string[];
	slider_sweet_dry: number | null;
	slider_light_full: number | null;
	slider_smooth_punchy: number | null;
	verdict: string | null;
	notes: string | null;
	price_paid: string | null;
	logged_at: string;
	activity_at: string;
};

export type PlannedSnapshot = {
	exportedAt: string;
	entryCount: number;
	entries: readonly PlannedEntry[];
	recordMeta: Readonly<Record<string, string>>;
};

export type PlannedValidationDecision =
	| { ok: true; snapshot: PlannedSnapshot }
	| { ok: false; reasonKey: string };

// 7.5 remediation wave 1 (tq-45-stale-planned-gate-type): the planned gate
// decision is re-based onto the REAL pickAndValidate outcome union (the stale
// {ok}/{reasonKey} scaffold shape never matched the landed seam) — the call
// sites consume the typed union directly, no cast.
export type PlannedGateDecision =
	| { outcome: "canceled" }
	| { outcome: "invalid"; reasonKey: string }
	| { outcome: "gate"; currentCount: number; fileCount: number; backupDate: string };

export type PlannedRunOutcome =
	| { outcome: "committed-verified"; restoredCount: number }
	| { outcome: "committed-unverified"; restoredCount?: number }
	| { outcome: "precommit-unchanged" | "outcome-unknown" | "canceled" };

export type PlannedFlowOptions = {
	pickFile: () => Promise<{ canceled: true } | { canceled: false; uri: string }>;
	readFile: (uri: string) => Promise<string>;
	cleanupPickedCopy: (uri: string) => Promise<void>;
	validate: (text: string, observation?: unknown) => PlannedValidationDecision;
	readCurrentCount: () => Promise<number>;
	readEntries: () => Promise<readonly unknown[]>;
	createFilePort: () => FileSystemPort;
	writeQueue: { enqueue<T>(job: () => Promise<T>): Promise<T> };
	database: { runAsync: (sql: string, params: readonly unknown[]) => Promise<unknown> };
	meta: {
		get: (key: string) => Promise<string | null>;
		set: (key: string, value: string) => Promise<void>;
		delete: (key: string) => Promise<void>;
	};
	draft: { discardDraft: () => void };
	readFolderConfigured: () => Promise<boolean>;
	clock: () => string;
};

export type PlannedRestoreFlow = {
	pickAndValidate: () => Promise<PlannedGateDecision>;
	confirmRestore: () => Promise<PlannedRunOutcome>;
	restoreFailureCount: () => number;
};

export type PlannedFlowModule = {
	createRestoreFlow: (options: PlannedFlowOptions) => PlannedRestoreFlow;
};

export type PlannedReplaceOptions = {
	database: { runAsync: (sql: string, params: readonly unknown[]) => Promise<unknown> };
	writeQueue: { enqueue<T>(job: () => Promise<T>): Promise<T> };
	entries: readonly PlannedEntry[];
	isCancelled?: () => boolean;
};

export type PlannedReplaceModule = {
	runRestoreReplace: (options: PlannedReplaceOptions) => Promise<"committed" | "cancelled">;
};

export const FLOW_PATH = "./restore-flow.ts";
export const REPLACE_PATH = "../../data/restore-replace.ts";

/** The planned-module guard for the orchestration adapter (the shared RED surface). */
export async function plannedFlowModule(): Promise<PlannedFlowModule> {
	let mod: PlannedFlowModule | undefined;
	try {
		mod = (await import(FLOW_PATH)) as unknown as PlannedFlowModule;
	} catch {
		mod = undefined;
	}
	if (mod === undefined || typeof mod.createRestoreFlow !== "function") {
		assert.fail(
			`Story 7.5 RED (missing export): the planned restore flow module ` +
				`${FLOW_PATH} does not exist yet (or its planned exports are absent) — ` +
				`the drain/replace/meta/proof/final-write sequencing arms (Story 7.5 DEV ` +
				`Tasks 3–5) are the RED surface; the sentinel-settle quiescence contract ` +
				`cannot be observed until it lands.`,
		);
	}
	return mod;
}

/** The planned-module guard for the guarded replace transaction. */
export async function plannedReplaceModule(): Promise<PlannedReplaceModule> {
	let mod: PlannedReplaceModule | undefined;
	try {
		mod = (await import(REPLACE_PATH)) as unknown as PlannedReplaceModule;
	} catch {
		mod = undefined;
	}
	if (mod === undefined || typeof mod.runRestoreReplace !== "function") {
		assert.fail(
			`Story 7.5 RED (missing export): the planned restore-replace transaction ` +
				`${REPLACE_PATH} does not exist yet (or its planned exports are absent) — ` +
				`the guarded-window rollback arms (Story 7.5 DEV Task 4) are the RED ` +
				`surface; the one-transaction replace contract cannot be observed until ` +
				`it lands.`,
		);
	}
	return mod;
}

export const CLOCK = "2026-09-22T12:00:00.000Z";
export const BACKUP_DATE = "2026-09-01T09:00:00.000Z";

export const ENTRY_A: PlannedEntry = {
	id: "restore-1",
	type: "scotch",
	distillery: "Glen Example",
	expression: "12",
	name_override: null,
	origin: "speyside",
	flavor_tags: ["vanilla"],
	slider_sweet_dry: 0.25,
	slider_light_full: null,
	slider_smooth_punchy: 0.5,
	verdict: "Loved",
	notes: null,
	price_paid: null,
	logged_at: "2026-08-01T10:00:00.000Z",
	activity_at: "2026-08-01T10:00:00.000Z",
};

export const ENTRY_B: PlannedEntry = {
	id: "restore-2",
	type: "rum",
	distillery: null,
	expression: null,
	name_override: "My rum",
	origin: null,
	flavor_tags: [],
	slider_sweet_dry: null,
	slider_light_full: 0.75,
	slider_smooth_punchy: null,
	// 7.5 remediation wave 1 (rt-corpus hygiene): the verdict is NEVER null —
	// the stored column is NOT NULL, so the flow fixture models what the app's
	// own serializer can produce (a locked-vocabulary verdict).
	verdict: "Liked",
	notes: "note",
	price_paid: "$40",
	logged_at: "2026-08-02T10:00:00.000Z",
	activity_at: "2026-08-02T10:00:00.000Z",
};

export const ENTRIES = [ENTRY_A, ENTRY_B] as const;

export const RECORD_OWNED_KEY = "milestone_backup_suggestion_dismissed";
export const KEY_FOLDER_REFERENCE = "backup_folder_reference";
export const KEY_LAST_TIMESTAMP = "backup_last_timestamp";
export const KEY_AUTO_CONFIGURED = "backup_auto_configured";

export type RecordedStatement = { sql: string; params: unknown[] };

/**
 * The flow harness: controllable doubles for EVERY injected port plus an
 * event log that pins the validate → {m} read → drain → replace → discard →
 * meta → proof → final-write ordering.
 */
export function buildFlowHarness() {
	const events: string[] = [];
	const statements: RecordedStatement[] = [];
	const validateOutcomes: Array<PlannedValidationDecision | Error> = [];
	const readCounts: Array<number | Error> = [];
	const metaRows = new Map<string, string>();
	const metaSets: Array<{ key: string; value: string }> = [];
	const metaDeletes: string[] = [];
	const writerEnqueues: Array<{ ports: SnapshotWritePorts; request: SnapshotWriteRequest }> = [];
	let failStatementIndex: number | null = null;
	let failBegin = false;
	let failCommit = false;
	let failRollback = false;
	let failMetaSet = false;
	let folderConfigured = false;
	let writerGate: { promise: Promise<void>; release: () => void } | null = null;
	let discardCalls = 0;
	// R3-S01/S02: the recording driver models the atomic flag transaction;
	// real migrated SQLite remains the decisive full-state oracle.
	let transactionMeta: Map<string, string> | null = null;
	// H1/F020 — the event-boundary LATCHES: waiters resolved when named event
	// counts reach their targets (event-driven, never a timer).
	const eventWaiters: Array<{ name: string; target: number; resolve: () => void }> = [];
	const fireEventWaiters = (): void => {
		const remaining: Array<{ name: string; target: number; resolve: () => void }> = [];
		for (const w of eventWaiters.splice(0)) {
			if (events.filter((event) => event === w.name).length >= w.target) {
				w.resolve();
			} else {
				remaining.push(w);
			}
		}
		for (const w of remaining) eventWaiters.push(w);
	};
	const pushEvent = (name: string): void => {
		events.push(name);
		fireEventWaiters();
	};

	const fifo = {
		enqueue: async <T>(job: () => Promise<T>): Promise<T> => {
			events.push("fifo:job");
			return await job();
		},
	};

	const database = {
		async isInTransactionAsync(): Promise<boolean> {
			return transactionMeta !== null;
		},
		async runAsync(sql: string, params: readonly unknown[]): Promise<unknown> {
			if (/^BEGIN$/i.test(sql) && failBegin) {
				events.push("sql:BEGIN-FAILED");
				throw new Error("7.5 harness: BEGIN failure (injected)");
			}
			if (/^COMMIT$/i.test(sql) && failCommit) {
				events.push("sql:COMMIT-FAILED");
				throw new Error("7.5 harness: COMMIT failure (injected)");
			}
			const index = statements.length;
			statements.push({ sql, params: [...params] });
			events.push(`sql:${sql.split(" ")[0] ?? sql}`);
			if (/^ROLLBACK$/i.test(sql) && failRollback) {
				throw new Error("7.5 harness: ROLLBACK failure (injected)");
			}
			if (failStatementIndex !== null && index >= failStatementIndex) {
				throw new Error(`7.5 harness: statement #${index} fault (injected)`);
			}
			if (/^BEGIN$/i.test(sql)) transactionMeta = new Map(metaRows);
			if (/^COMMIT$/i.test(sql)) transactionMeta = null;
			if (/^ROLLBACK$/i.test(sql) && transactionMeta !== null) {
				metaRows.clear();
				for (const [key, value] of transactionMeta) metaRows.set(key, value);
				transactionMeta = null;
			}
			if (/^(INSERT INTO|DELETE FROM) "meta"/i.test(sql)) {
				if (failMetaSet) throw new Error("7.5 harness: meta write failure (injected)");
				const key = params[0] as string;
				if (/^INSERT/i.test(sql)) {
					const value = params[1] as string;
					metaRows.set(key, value);
					metaSets.push({ key, value });
					events.push(`meta:set:${key}`);
				} else {
					metaRows.delete(key);
					metaDeletes.push(key);
					events.push(`meta:delete:${key}`);
				}
			}
			return undefined;
		},
	};

	const meta = {
		get: async (key: string) => metaRows.get(key) ?? null,
		set: async (key: string, value: string) => {
			if (failMetaSet) {
				throw new Error("7.5 harness: meta write failure (injected)");
			}
			metaSets.push({ key, value });
			metaRows.set(key, value);
			events.push(`meta:set:${key}`);
		},
		delete: async (key: string) => {
			metaDeletes.push(key);
			metaRows.delete(key);
			events.push(`meta:delete:${key}`);
		},
	};

	const draft = {
		discardDraft: () => {
			discardCalls += 1;
			events.push("draft:discard");
		},
	};

	const readEntriesPort = async (): Promise<readonly unknown[]> => {
		pushEvent("snapshot-read");
		return [];
	};

	const createFilePort = (): FileSystemPort => ({
		write: async () => {
			// H1/F020 — the write-ENTRY marker: fired the moment the write
			// call is entered, BEFORE the gate await, so a held run's parked
			// stage is observable (never a timer).
			pushEvent("writer:hold");
			if (writerGate) await writerGate.promise;
			pushEvent("writer:write");
		},
		read: async () => "",
		delete: async () => undefined,
		exists: async () => false,
		rename: async () => undefined,
	});

	return {
		events,
		statements,
		validateOutcomes,
		readCounts,
		metaRows,
		metaSets,
		metaDeletes,
		writerEnqueues,
		fifo,
		database,
		meta,
		draft,
		readEntriesPort,
		createFilePort,
		setStatementFault: (index: number | null) => {
			failStatementIndex = index;
		},
		setBeginFault: (on: boolean) => {
			failBegin = on;
		},
		setCommitFault: (on: boolean) => {
			failCommit = on;
		},
		setRollbackFault: (on: boolean) => {
			failRollback = on;
		},
		setMetaFault: (on: boolean) => {
			failMetaSet = on;
		},
		setFolderConfigured: (on: boolean) => {
			folderConfigured = on;
		},
		folderConfigured: () => folderConfigured,
		armWriterGate: () => {
			let release!: () => void;
			const promise = new Promise<void>((resolve) => {
				release = resolve;
			});
			writerGate = { promise, release };
		},
		// 7.5 DEV scaffold correction (recorded): the current gate's promise is
		// observable so the runs' temp writes can HOLD on it (the choreography
		// the arms' comments describe).
		writerGatePending: (): Promise<void> | null => writerGate?.promise ?? null,
		untilEvent: (name: string, target: number) =>
			events.filter((event) => event === name).length >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						eventWaiters.push({ name, target, resolve });
					}),
		recordEvent: (name: string): void => {
			pushEvent(name);
		},
		releaseWriterGate: () => {
			const held = writerGate;
			writerGate = null;
			held?.release();
		},
		discardCalls: () => discardCalls,
		rollbackFaultArmed: () => failRollback,
		scriptValidate: (outcome: PlannedValidationDecision | Error) => {
			validateOutcomes.push(outcome);
		},
		scriptReadCount: (value: number | Error) => {
			readCounts.push(value);
		},
	};
}

export type FlowHarness = ReturnType<typeof buildFlowHarness>;

export function nextScripted<T>(queue: Array<T | Error>): T {
	const next = queue.shift();
	if (next instanceof Error) throw next;
	if (next === undefined) throw new Error("7.5 harness: the scripted queue is empty");
	return next;
}

export function plannedFlowOptions(h: FlowHarness): PlannedFlowOptions {
	return {
		pickFile: async () => ({ canceled: false, uri: "file:///backup.json" }),
		readFile: async () => snapshotText(),
		cleanupPickedCopy: async () => undefined,
		// 7.5 DEV scaffold correction (recorded): the validate double now records
		// its own event so the C45-1 ordering assertion observes the flow's
		// validate→{m}-read order (the other harness doubles record theirs; the
		// assertion strength is unchanged).
		validate: () => {
			h.events.push("validate");
			return nextScripted(h.validateOutcomes) as PlannedValidationDecision;
		},
		// 7.5 DEV scaffold correction (recorded): the count-read double records
		// its own event so BOTH ordering assertions observe the reads (C45-1 the
		// {m} read after validation; C45-9 the proof read after the commit — the
		// proof read resolves the LAST count-read event, since the flow calls the
		// same injected seam twice by contract).
		readCurrentCount: async () => {
			const value = nextScripted(h.readCounts) as number;
			h.events.push("count-read");
			return value;
		},
		readEntries: h.readEntriesPort,
		createFilePort: h.createFilePort,
		writeQueue: h.fifo,
		database: h.database,
		meta: h.meta,
		draft: h.draft,
		readFolderConfigured: async () => h.folderConfigured(),
		clock: () => CLOCK,
	};
}

/**
 * A REAL writer core over controlled port doubles for the arms' OWN busy/queued
 * runs (the sentinel the FLOW enqueues rides the flow's per-enqueue ports).
 * 7.5 DEV scaffold correction (recorded): the run's temp write now HOLDS on the
 * armed writer gate — the arms' own comments choreograph "run A is in flight,
 * held at its temp write" and "Release run A: it settles"; the scaffolded
 * double armed a fresh gate and returned, letting the run settle early (the
 * core went idle and the sentinel started before the busy assertions ran).
 * The gate is armed by the test (armWriterGate) and released once; the
 * assertion strength is unchanged.
 */
export function rawWriterPorts(h: FlowHarness): SnapshotWritePorts {
	return {
		readEntries: async () => {
			h.recordEvent("snapshot-read");
			return [];
		},
		serialize: (entries, exportedAt, recordMeta) =>
			serializeSnapshot(entries, exportedAt, recordMeta),
		filePort: {
			write: async () => {
				// H1/F020 — the write-ENTRY marker (see createFilePort).
				h.recordEvent("writer:hold");
				if (h.writerGatePending()) await h.writerGatePending();
				h.recordEvent("writer:write");
			},
			read: async () => "",
			delete: async () => undefined,
			exists: async () => false,
			rename: async () => undefined,
		},
		meta: {
			set: async (key, value) => {
				h.metaRows.set(key, value);
				h.events.push(`meta:set:${key}`);
			},
			get: async (key) => h.metaRows.get(key) ?? null,
		},
		clock: () => CLOCK,
	};
}

/** A settle-scripted recording core double (the FLOW-behavior assertion target).
 * 7.5 remediation wave 1: the double carries the core's ADDITIVE observational
 * `enqueueCount()` (the settle-and-recheck drain loop observes it; the scripted
 * settles are uncontended, so the count is the script's consumption index). */
export function recordingCore(
	h: FlowHarness,
	script: Array<"settled" | "rejected">,
): SnapshotWriterCore {
	let index = 0;
	return {
		enqueueCount: () => index,
		enqueue: (ports: SnapshotWritePorts, request: SnapshotWriteRequest) => {
			const mode = script[index] ?? "settled";
			index += 1;
			h.writerEnqueues.push({ ports, request: { ...request } });
			h.events.push(mode === "rejected" ? "writer:rejected" : "writer:settled");
			const result: SnapshotWriteResult = { status: "committed", timestamp: CLOCK };
			return mode === "rejected"
				? Promise.reject(new Error("7.5 harness: the snapshot write failed (injected)"))
				: Promise.resolve(result);
		},
	};
}

/**
 * H1/F020 — ONE fixed macrotask boundary (Node drains the entire microtask
 * queue before any setImmediate callback): used ONLY by the T-Q coalescing
 * NEGATIVE sits where the correct world fires NO observable event, so a
 * regressed concurrent dispatch provably lands (and REDs the still-held
 * assert) before the sample. Never a timer.
 */
export const drainOne = (): Promise<void> => new Promise<void>((resolve) => setImmediate(resolve));

export function eventIndex(events: string[], name: string): number {
	return events.indexOf(name);
}

export function sqlShapes(h: FlowHarness): string[] {
	return h.statements.map((statement) => {
		if (/^BEGIN/i.test(statement.sql)) return "BEGIN";
		if (/^COMMIT/i.test(statement.sql)) return "COMMIT";
		if (/^ROLLBACK/i.test(statement.sql)) return "ROLLBACK";
		if (/^DELETE FROM "entries"/i.test(statement.sql)) return "DELETE-ENTRIES";
		if (/^INSERT INTO "entries"/i.test(statement.sql)) return "INSERT-ENTRY";
		if (/^DELETE FROM "draft"/i.test(statement.sql)) return "DELETE-DRAFT";
		if (/^INSERT INTO "meta"/i.test(statement.sql)) return "UPSERT-RECORD-META";
		if (/^DELETE FROM "meta"/i.test(statement.sql)) return "DELETE-RECORD-META";
		return `OTHER:${statement.sql}`;
	});
}

export function validSnapshot(
	recordMeta: Readonly<Record<string, string>> = { [RECORD_OWNED_KEY]: "1" },
): {
	ok: true;
	snapshot: PlannedSnapshot;
} {
	return {
		ok: true,
		snapshot: {
			exportedAt: BACKUP_DATE,
			entryCount: ENTRIES.length,
			entries: [...ENTRIES],
			recordMeta: { ...recordMeta },
		},
	};
}

export function snapshotText(
	recordMeta: Readonly<Record<string, string>> = { [RECORD_OWNED_KEY]: "1" },
): string {
	return JSON.stringify({
		format: "forgetfuldrinker-backup",
		version: 1,
		exportedAt: BACKUP_DATE,
		entryCount: ENTRIES.length,
		entries: [...ENTRIES],
		meta: { ...recordMeta },
	});
}
