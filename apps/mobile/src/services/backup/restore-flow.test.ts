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

type PlannedEntry = {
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

type PlannedSnapshot = {
	exportedAt: string;
	entryCount: number;
	entries: readonly PlannedEntry[];
	recordMeta: Readonly<Record<string, string>>;
};

type PlannedValidationDecision =
	| { ok: true; snapshot: PlannedSnapshot }
	| { ok: false; reasonKey: string };

// 7.5 remediation wave 1 (tq-45-stale-planned-gate-type): the planned gate
// decision is re-based onto the REAL pickAndValidate outcome union (the stale
// {ok}/{reasonKey} scaffold shape never matched the landed seam) — the call
// sites consume the typed union directly, no cast.
type PlannedGateDecision =
	| { outcome: "canceled" }
	| { outcome: "invalid"; reasonKey: string }
	| { outcome: "gate"; currentCount: number; fileCount: number; backupDate: string };

type PlannedRunOutcome = { outcome: "succeeded"; restoredCount: number } | { outcome: "failed" };

type PlannedFlowOptions = {
	pickFile: () => Promise<{ canceled: true } | { canceled: false; uri: string }>;
	readFile: (uri: string) => Promise<string>;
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

type PlannedRestoreFlow = {
	pickAndValidate: () => Promise<PlannedGateDecision>;
	confirmRestore: () => Promise<PlannedRunOutcome>;
	restoreFailureCount: () => number;
};

type PlannedFlowModule = {
	createRestoreFlow: (options: PlannedFlowOptions) => PlannedRestoreFlow;
};

type PlannedReplaceOptions = {
	database: { runAsync: (sql: string, params: readonly unknown[]) => Promise<unknown> };
	writeQueue: { enqueue<T>(job: () => Promise<T>): Promise<T> };
	entries: readonly PlannedEntry[];
	isCancelled?: () => boolean;
};

type PlannedReplaceModule = {
	runRestoreReplace: (options: PlannedReplaceOptions) => Promise<"committed" | "cancelled">;
};

const FLOW_PATH = "./restore-flow.ts";
const REPLACE_PATH = "../../data/restore-replace.ts";

/** The planned-module guard for the orchestration adapter (the shared RED surface). */
async function plannedFlowModule(): Promise<PlannedFlowModule> {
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
async function plannedReplaceModule(): Promise<PlannedReplaceModule> {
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

const CLOCK = "2026-09-22T12:00:00.000Z";
const BACKUP_DATE = "2026-09-01T09:00:00.000Z";

const ENTRY_A: PlannedEntry = {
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

const ENTRY_B: PlannedEntry = {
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

const ENTRIES = [ENTRY_A, ENTRY_B] as const;

const RECORD_OWNED_KEY = "milestone_backup_suggestion_dismissed";
const KEY_FOLDER_REFERENCE = "backup_folder_reference";
const KEY_LAST_TIMESTAMP = "backup_last_timestamp";
const KEY_AUTO_CONFIGURED = "backup_auto_configured";

type RecordedStatement = { sql: string; params: unknown[] };

/**
 * The flow harness: controllable doubles for EVERY injected port plus an
 * event log that pins the validate → {m} read → drain → replace → discard →
 * meta → proof → final-write ordering.
 */
function buildFlowHarness() {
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

type FlowHarness = ReturnType<typeof buildFlowHarness>;

function nextScripted<T>(queue: Array<T | Error>): T {
	const next = queue.shift();
	if (next instanceof Error) throw next;
	if (next === undefined) throw new Error("7.5 harness: the scripted queue is empty");
	return next;
}

function plannedFlowOptions(h: FlowHarness): PlannedFlowOptions {
	return {
		pickFile: async () => ({ canceled: false, uri: "file:///backup.json" }),
		readFile: async () => snapshotText(),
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
function rawWriterPorts(h: FlowHarness): SnapshotWritePorts {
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
function recordingCore(h: FlowHarness, script: Array<"settled" | "rejected">): SnapshotWriterCore {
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
const drainOne = (): Promise<void> => new Promise<void>((resolve) => setImmediate(resolve));

function eventIndex(events: string[], name: string): number {
	return events.indexOf(name);
}

function sqlShapes(h: FlowHarness): string[] {
	return h.statements.map((statement) => {
		if (/^BEGIN/i.test(statement.sql)) return "BEGIN";
		if (/^COMMIT/i.test(statement.sql)) return "COMMIT";
		if (/^ROLLBACK/i.test(statement.sql)) return "ROLLBACK";
		if (/^DELETE FROM "entries"/i.test(statement.sql)) return "DELETE-ENTRIES";
		if (/^INSERT INTO "entries"/i.test(statement.sql)) return "INSERT-ENTRY";
		if (/^DELETE FROM "draft"/i.test(statement.sql)) return "DELETE-DRAFT";
		return `OTHER:${statement.sql}`;
	});
}

function validSnapshot(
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

function snapshotText(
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

describe("Story 7.5 restore flow over port doubles (7.5-UNIT-002)", () => {
	test("7.5-UNIT-002 C45-1 [P0] idle runtime — the sentinel settles as the ONLY writer work and the replace cannot start before the drain settles (the bound sentinel-settle seam, T-Q1 consumed) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		setSnapshotWriterRuntime(createSnapshotWriterCore());
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			// Validation precedes the ONLY pre-gate store consult: the {m} read
			// is taken AFTER the file validates (validate-before-touch).
			const validateAt = eventIndex(h.events, "validate");
			const countAt = eventIndex(h.events, "count-read");
			assert.ok(
				validateAt >= 0 && countAt > validateAt,
				"the {m} count READ is taken AFTER the file validates",
			);
			const outcome = await instance.confirmRestore();
			assert.equal(outcome.outcome, "succeeded", "the idle-drain restore commits");
			// The drain preceded the replace: the sentinel was the ONLY writer
			// run (one snapshot read + one write), and the replace job is the
			// SECOND FIFO job (the first is the sentinel's FIFO-riding DB read).
			const fifoJobs = h.events.filter((event) => event === "fifo:job").length;
			assert.equal(
				fifoJobs,
				2,
				"exactly TWO FIFO jobs (the sentinel's queued DB read + the replace) when unconfigured",
			);
			const snapshotReads = h.events.filter((event) => event === "snapshot-read").length;
			assert.equal(snapshotReads, 1, "the sentinel was the ONLY writer run");
			// The sentinel rode the timestamp-only shape: its bookkeeping
			// refreshed backup_last_timestamp and NEVER wrote the folder
			// reference (never the setup shape).
			assert.equal(
				h.metaRows.get(KEY_LAST_TIMESTAMP),
				CLOCK,
				"the sentinel snapshot committed its own bookkeeping timestamp",
			);
			assert.equal(
				h.metaRows.get(KEY_FOLDER_REFERENCE),
				undefined,
				"the sentinel request is the timestamp-only shape {folderReference: null} — never the setup shape",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-2 [P0] busy runtime — the sentinel joins THE queued follow-up (T-Q6) and settles only after BOTH runs; the replace cannot start until it does — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		try {
			// Make the runtime BUSY: run A is in flight, held at its temp write.
			h.armWriterGate();
			const runA = core.enqueue(rawWriterPorts(h), { folderReference: null });
			// H1/F020 — the run-start boundary: run A's run-time read landed
			// (observed event latch), never a 25 ms guess.
			await h.untilEvent("snapshot-read", 1);
			assert.ok(h.events.includes("snapshot-read"), "control: run A started (in flight)");
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const confirmPromise = instance.confirmRestore();
			// H1/F020 — the busy-runtime NEGATIVE: one fixed macrotask boundary
			// settles the confirm cascade (and any regressed FIFO dispatch would
			// provably have landed), then the still-held assert samples it.
			await drainOne();
			// The replace CANNOT start while the runtime is busy: the sentinel is
			// THE queued follow-up and has not settled (and its own FIFO-riding
			// DB read has not dispatched either).
			assert.equal(
				eventIndex(h.events, "fifo:job"),
				-1,
				"no FIFO job (not even the sentinel's queued DB read) starts while the runtime is busy",
			);
			// Release run A: it settles, then the queued sentinel runs and
			// settles, and ONLY THEN the replace starts.
			h.releaseWriterGate();
			await runA;
			const outcome = await confirmPromise;
			assert.equal(outcome.outcome, "succeeded");
			const snapshotReads = h.events.filter((event) => event === "snapshot-read").length;
			assert.equal(
				snapshotReads,
				2,
				"exactly TWO writer runs (the in-flight A + the queued sentinel) — T-Q6 consumed, never a second queue slot",
			);
			const firstReplaceAt = h.events.indexOf("sql:BEGIN");
			assert.ok(
				firstReplaceAt > h.events.lastIndexOf("writer:write"),
				"the replace started only after BOTH runs settled",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-3 [P0] coalescing-to-latest consumed — the sentinel arriving while a follow-up is queued coalesces into it (no third run, T-Q6) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		try {
			h.armWriterGate();
			const runA = core.enqueue(rawWriterPorts(h), { folderReference: null });
			// H1/F020 — the run-start boundary (observed event latch).
			await h.untilEvent("snapshot-read", 1);
			const runB = core.enqueue(rawWriterPorts(h), { folderReference: null });
			// H1/F020 — run B's T-Q slot decision is synchronous inside the
			// core's enqueue (busy → THE one queued slot); no stage to await.
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const confirmPromise = instance.confirmRestore();
			// H1/F020 — the queued-runtime NEGATIVE: one fixed macrotask
			// boundary settles the confirm cascade; the still-held assert
			// samples it deterministically.
			await drainOne();
			assert.equal(
				eventIndex(h.events, "fifo:job"),
				-1,
				"no FIFO job starts while a run is queued (the sentinel coalesced into it)",
			);
			h.releaseWriterGate();
			await runA;
			await runB;
			const outcome = await confirmPromise;
			assert.equal(outcome.outcome, "succeeded");
			const snapshotReads = h.events.filter((event) => event === "snapshot-read").length;
			assert.equal(
				snapshotReads,
				2,
				"exactly TWO writer runs (A + the queued B the sentinel coalesced into) — no third run",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-4 [P0] a REJECTED sentinel settle is caught, mapped QUIESCENT, and the replace proceeds (settle-based, never success-based) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		setSnapshotWriterRuntime(recordingCore(h, ["rejected"]));
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const outcome = await instance.confirmRestore();
			assert.equal(
				outcome.outcome,
				"succeeded",
				"a rejected settle is caught + mapped quiescent — the replace proceeds",
			);
			assert.equal(
				h.events.includes("sql:BEGIN"),
				true,
				"the replace ran despite the rejected drain",
			);
			assert.equal(
				h.writerEnqueues[0]?.request.folderReference,
				null,
				"the sentinel request is the timestamp-only shape",
			);
			// 7.5 remediation wave 1 (f3): the rejected sentinel settle is
			// observed + COUNTED silently on the backup side (restoreFailureCount)
			// — never surfaced, never a new ERR code.
			assert.equal(
				instance.restoreFailureCount(),
				1,
				"the rejected sentinel settle is counted in the flow's silentFailures",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-5 [P0] the guarded replace sequencing: BEGIN → DELETE all → INSERT stored-timestamps VERBATIM → DELETE draft singleton → COMMIT as ONE FIFO job, and the confirmed-path draft discard happens AFTER the commit — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		setSnapshotWriterRuntime(createSnapshotWriterCore());
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			await instance.confirmRestore();
			assert.deepEqual(
				sqlShapes(h),
				["BEGIN", "DELETE-ENTRIES", "INSERT-ENTRY", "INSERT-ENTRY", "DELETE-DRAFT", "COMMIT"],
				"the ONE replace transaction: BEGIN → DELETE all → INSERT each (stored timestamps verbatim) → DELETE draft → COMMIT",
			);
			// The INSERT params carry the STORED logged_at/activity_at VERBATIM.
			const inserts = h.statements.filter((statement) =>
				/^INSERT INTO "entries"/i.test(statement.sql),
			);
			assert.equal(inserts.length, 2, "one INSERT per validated entry");
			const firstInsertParams = inserts[0]?.params;
			const secondInsertParams = inserts[1]?.params;
			assert.ok(
				Array.isArray(firstInsertParams) &&
					firstInsertParams.includes(ENTRY_A.logged_at) &&
					firstInsertParams.includes(ENTRY_A.activity_at),
				"entry A's stored timestamps ride the INSERT verbatim (never re-composed)",
			);
			assert.ok(
				Array.isArray(secondInsertParams) &&
					secondInsertParams.includes(ENTRY_B.logged_at) &&
					secondInsertParams.includes(ENTRY_B.activity_at),
				"entry B's stored timestamps ride the INSERT verbatim",
			);
			// The confirmed-path discard is session-external and happens AFTER
			// the commit (the raced-delivery heal binding, R8).
			const commitAt = eventIndex(h.events, "sql:COMMIT");
			const discardAt = eventIndex(h.events, "draft:discard");
			assert.ok(
				commitAt >= 0 && discardAt > commitAt,
				"the restore's discardDraft() runs only AFTER the replace commits",
			);
			assert.equal(
				h.discardCalls(),
				1,
				"exactly ONE session-external discard on the confirmed path",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-6 [P0] the guarded-window faults: a mid-transaction fault ROLLBACKs best-effort, a failed rollback never masks the original error, and a BEGIN failure has nothing to clean — RED: the planned replace module is absent", async () => {
		const replace = await plannedReplaceModule();
		// Arm 1 — a mid-transaction fault: the SECOND INSERT (statement #3)
		// throws → the job ROLLBACKs best-effort and the ORIGINAL error surfaces.
		{
			const h = buildFlowHarness();
			h.setStatementFault(3);
			await assert.rejects(
				replace.runRestoreReplace({
					database: h.database,
					writeQueue: h.fifo,
					entries: [...ENTRIES],
				}),
				/statement #3 fault/,
				"the original mid-transaction error surfaces (never masked)",
			);
			assert.equal(
				h.statements.some((statement) => /^ROLLBACK/i.test(statement.sql)),
				true,
				"the still-open transaction was rolled back best-effort",
			);
		}
		// Arm 2 — a FAILED rollback never masks the original error.
		{
			const h = buildFlowHarness();
			h.setStatementFault(2);
			h.setRollbackFault(true);
			await assert.rejects(
				replace.runRestoreReplace({
					database: h.database,
					writeQueue: h.fifo,
					entries: [...ENTRIES],
				}),
				/statement #2 fault/,
				"a failed rollback never masks the original error",
			);
			assert.equal(h.rollbackFaultArmed(), true, "control: the rollback fault was armed");
		}
		// Arm 3 — a BEGIN failure has nothing to clean (no ROLLBACK attempted).
		{
			const h = buildFlowHarness();
			h.setBeginFault(true);
			await assert.rejects(
				replace.runRestoreReplace({
					database: h.database,
					writeQueue: h.fifo,
					entries: [...ENTRIES],
				}),
				/BEGIN failure/,
				"the BEGIN failure surfaces with nothing to clean",
			);
			assert.equal(
				h.statements.some((statement) => /^ROLLBACK/i.test(statement.sql)),
				false,
				"a BEGIN failure attempts NO rollback (nothing to clean)",
			);
		}
	});

	test("7.5-UNIT-002 C45-7 [P0] the record-owned meta EXACT-SET replacement after the commit: present keys upserted, absent keys deleted (the ADDITIVE MetaStore.delete seam), device-local keys NEVER touched — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		// Arm 1 — the snapshot carries the flag: the device's stale value is
		// upserted to the snapshot's value; the device-local keys survive.
		{
			const h = buildFlowHarness();
			h.metaRows.set(RECORD_OWNED_KEY, "0");
			h.metaRows.set(KEY_FOLDER_REFERENCE, '{"platform":"android-saf"}');
			h.metaRows.set(KEY_LAST_TIMESTAMP, "2026-09-20T00:00:00.000Z");
			h.metaRows.set(KEY_AUTO_CONFIGURED, "1");
			h.scriptValidate(validSnapshot({ [RECORD_OWNED_KEY]: "1" }));
			h.scriptReadCount(4);
			h.scriptReadCount(2);
			setSnapshotWriterRuntime(createSnapshotWriterCore());
			try {
				const instance = flow.createRestoreFlow(plannedFlowOptions(h));
				await instance.pickAndValidate();
				await instance.confirmRestore();
				assert.equal(
					h.metaRows.get(RECORD_OWNED_KEY),
					"1",
					"the present record-owned key is upserted to the snapshot's value",
				);
				assert.deepEqual(
					h.metaDeletes,
					[],
					"no record-owned key is deleted when the snapshot carries it",
				);
				assert.equal(
					h.metaRows.get(KEY_FOLDER_REFERENCE),
					'{"platform":"android-saf"}',
					"the device-local folder reference survives restore byte-identically",
				);
				assert.equal(
					h.metaRows.get(KEY_AUTO_CONFIGURED),
					"1",
					"the device-local configured sentinel is untouched (E7 owns the write)",
				);
			} finally {
				setSnapshotWriterRuntime(null);
			}
		}
		// Arm 2 — the snapshot does NOT carry the flag: the device's present
		// marker is DELETED (an absent flag = the restored record's truth).
		{
			const h = buildFlowHarness();
			h.metaRows.set(RECORD_OWNED_KEY, "1");
			h.scriptValidate(validSnapshot({}));
			h.scriptReadCount(4);
			h.scriptReadCount(2);
			setSnapshotWriterRuntime(createSnapshotWriterCore());
			try {
				const instance = flow.createRestoreFlow(plannedFlowOptions(h));
				await instance.pickAndValidate();
				await instance.confirmRestore();
				assert.deepEqual(
					h.metaDeletes,
					[RECORD_OWNED_KEY],
					"the record-owned key absent from the snapshot is deleted (the ADDITIVE MetaStore.delete seam)",
				);
				assert.equal(
					h.metaRows.get(RECORD_OWNED_KEY),
					undefined,
					"the absent flag is the restored record's truth (the suggestion arm follows it)",
				);
			} finally {
				setSnapshotWriterRuntime(null);
			}
		}
	});

	test("7.5-UNIT-002 C45-8 [P0] a meta-write failure is observed + counted SILENTLY — the restore stays committed, no new ERR code, never an error surface — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		h.setMetaFault(true);
		setSnapshotWriterRuntime(createSnapshotWriterCore());
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const outcome = await instance.confirmRestore();
			assert.equal(
				outcome.outcome,
				"succeeded",
				"a meta-write failure never fails the committed restore",
			);
			assert.equal(
				instance.restoreFailureCount(),
				1,
				"the meta failure is observed + counted silently (the 7.2 counter precedent)",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-9 [P0] the final-write ordering: the post-restore enqueue is strictly AFTER commit+proof, rides the timestamp-only shape, and binds ports PER ENQUEUE — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		h.setFolderConfigured(true);
		setSnapshotWriterRuntime(recordingCore(h, ["settled", "settled"]));
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			await instance.confirmRestore();
			const commitAt = eventIndex(h.events, "sql:COMMIT");
			// 7.5 DEV scaffold correction (recorded): the proof read resolves the
			// LAST count-read event — the flow calls the same injected count seam
			// twice by contract ({m} pre-gate, proof post-commit), so the FIRST
			// event is the {m} read and the proof read is the last one.
			const proofAt = h.events.lastIndexOf("count-read");
			assert.ok(commitAt >= 0 && proofAt > commitAt, "the proof read follows the commit");
			assert.equal(
				h.writerEnqueues.length,
				2,
				"exactly TWO writer enqueues (the drain sentinel + the final write)",
			);
			assert.deepEqual(
				h.writerEnqueues[1]?.request,
				{ folderReference: null },
				"the final write rides the 7.2 timestamp-only shape {folderReference: null} — NEVER the setup shape",
			);
			assert.ok(
				h.writerEnqueues[0]?.ports !== h.writerEnqueues[1]?.ports,
				"ports are bound PER ENQUEUE (never shared identities)",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-10 [P0] an unconfigured folder ends the flow SILENTLY — no final-write enqueue at all — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		setSnapshotWriterRuntime(recordingCore(h, ["settled"]));
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const outcome = await instance.confirmRestore();
			assert.equal(outcome.outcome, "succeeded");
			assert.equal(
				h.writerEnqueues.length,
				1,
				"only the drain sentinel was enqueued — an unconfigured folder ends the flow silently (no final write)",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-11 [P0] a failed post-restore snapshot write is the 7.2 SILENCE family — observed + counted, the committed restore never unmade, never an error surface — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		h.setFolderConfigured(true);
		setSnapshotWriterRuntime(recordingCore(h, ["settled", "rejected"]));
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const outcome = await instance.confirmRestore();
			assert.equal(
				outcome.outcome,
				"succeeded",
				"a failed final write never fails the committed restore",
			);
			assert.equal(
				instance.restoreFailureCount(),
				1,
				"the final-write failure is observed + counted silently (next-save retry)",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-12 [P0] the success proof is a queued post-commit DATABASE count READ — never a file echo; a count-read failure is the failed-restore arm — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		// Arm 1 — the proof is the DB read's value (6), NOT the file count (2).
		{
			const h = buildFlowHarness();
			h.scriptValidate(validSnapshot());
			h.scriptReadCount(4);
			h.scriptReadCount(6);
			setSnapshotWriterRuntime(recordingCore(h, ["settled"]));
			try {
				const instance = flow.createRestoreFlow(plannedFlowOptions(h));
				await instance.pickAndValidate();
				const outcome = await instance.confirmRestore();
				assert.deepEqual(
					outcome,
					{ outcome: "succeeded", restoredCount: 6 },
					"the success proof is the post-restore DATABASE count (never the file's entryCount echo)",
				);
			} finally {
				setSnapshotWriterRuntime(null);
			}
		}
		// Arm 2 — a count-read failure is the failed-restore surface family.
		{
			const h = buildFlowHarness();
			h.scriptValidate(validSnapshot());
			h.scriptReadCount(4);
			h.scriptReadCount(new Error("7.5 harness: the proof read fails (injected)"));
			setSnapshotWriterRuntime(recordingCore(h, ["settled"]));
			try {
				const instance = flow.createRestoreFlow(plannedFlowOptions(h));
				await instance.pickAndValidate();
				const outcome = await instance.confirmRestore();
				assert.equal(
					outcome.outcome,
					"failed",
					"the proof cannot be claimed without the database reading it — a count-read failure is the failed-restore arm",
				);
				assert.equal(
					instance.restoreFailureCount(),
					1,
					"the proof failure is observed + counted silently",
				);
			} finally {
				setSnapshotWriterRuntime(null);
			}
		}
	});
});

// ---------------------------------------------------------------------------
// 7.5 remediation wave 1 (the straggler window, shared-api): the settle-and-
// recheck drain loop. A request arriving DURING the sentinel's own run creates
// a fresh queued slot (T-Q6) that settles after the sentinel — one sentinel
// settle alone therefore does NOT prove quiescence. The drain re-sentinels
// until one of its own enqueues lands with no intervening caller (observed
// through the core's ADDITIVE enqueueCount), so a straggler can never run
// after the replace.
// ---------------------------------------------------------------------------
describe("Story 7.5 remediation wave 1: the settle-and-recheck drain (7.5-UNIT-002 C45-13)", () => {
	test("7.5-UNIT-002 C45-13 [P0] a request enqueued WHILE the sentinel runs settles after it — the drain RE-SENTINELS and awaits the straggler before reporting quiescence (bounded, never a fresh factory; the T-Q proofs stay byte-green)", async () => {
		const h = buildFlowHarness();
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		try {
			// The sentinel's ports hold at their temp write (the controllable
			// gate): the sentinel is IN FLIGHT when the straggler lands.
			h.armWriterGate();
			const drainPromise = drainSnapshotWriterForRestore(rawWriterPorts(h));
			// H1/F020 — the sentinel-start boundary (observed event latch).
			await h.untilEvent("snapshot-read", 1);
			assert.ok(h.events.includes("snapshot-read"), "control: the sentinel started");
			// The straggler: a SECOND request enqueued while the sentinel runs —
			// it becomes THE fresh queued slot (T-Q6) and settles after it.
			const straggler = core.enqueue(rawWriterPorts(h), { folderReference: null });
			void straggler.then(() => {
				h.events.push("straggler:settled");
			});
			// Release the sentinel's write: the sentinel settles, but the
			// straggler is still queued/running — the drain must NOT report
			// quiescence after the first settle.
			h.releaseWriterGate();
			const outcome = await drainPromise;
			h.events.push("drain:settled");
			await straggler;
			assert.equal(
				outcome.exhausted,
				false,
				"the drain converged within its bounded budget (never exhausted)",
			);
			assert.equal(
				outcome.rejectedSettles,
				0,
				"no sentinel settle rejected in the uncontended-interleave arm",
			);
			assert.equal(
				outcome.attempts,
				2,
				"the drain re-sentinels exactly once for the one straggler (the settle-and-recheck loop)",
			);
			// At least the sentinel's and the straggler's runs happened; the
			// re-sentinel either COALESCES into the straggler's queued slot (the
			// T-Q6 timing — two runs total) or queues behind it (three runs).
			// Both timings prove the same binding property below.
			const snapshotReads = h.events.filter((event) => event === "snapshot-read").length;
			assert.ok(
				snapshotReads >= 2,
				"the sentinel and the straggler both ran (the straggler was never dropped)",
			);
			// THE BINDING PROPERTY: the drain resolved only AFTER the straggler's
			// run completed, and NO writer work happens after the drain reported
			// quiescence (the straggler can never run after the replace).
			const drainSettledAt = eventIndex(h.events, "drain:settled");
			const stragglerSettledAt = eventIndex(h.events, "straggler:settled");
			const lastWriterWriteAt = h.events.lastIndexOf("writer:write");
			const lastSnapshotReadAt = h.events.lastIndexOf("snapshot-read");
			assert.ok(
				stragglerSettledAt >= 0 && stragglerSettledAt < drainSettledAt,
				"the straggler settled before the drain resolved (the drain awaited it)",
			);
			assert.ok(
				lastWriterWriteAt >= 0 && lastWriterWriteAt < drainSettledAt,
				"no writer write happens after the drain reported quiescence",
			);
			assert.ok(
				lastSnapshotReadAt < drainSettledAt,
				"no writer DB read happens after the drain reported quiescence",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});
});

// ---------------------------------------------------------------------------
// 7.5 remediation wave 2 (drain-exhaustion-branch-unproven): the bounded
// 4-attempt terminal leg was never driven by any executing arm — C45-13 proved
// the uncontended re-sentinel convergence only. These arms drive the
// exhaustion branch END-TO-END: a contender during EACH of the four sentinel
// lifetimes, the {attempts:4, exhausted:true} outcome, the bound VALUE
// observed at runtime (the exported DRAIN_MAX_SENTINELS constant), the
// flow-level silent counting + the still-committed replace, the surviving
// straggler's FIFO-serialized read placement, and the rejected-settle-during-
// contention leg (a rejection under contention does not end the loop).
// ---------------------------------------------------------------------------
describe("Story 7.5 remediation wave 2: the bounded drain EXHAUSTION terminal leg (7.5-UNIT-002 C45-14…16)", () => {
	// H1/F020 — the choreography's stage waits are observed event latches
	// (the sentinel's/carriers' run-time reads and committed writes), never
	// timers: each await below names exactly the stage the follow-up
	// contender landing depends on.

	/**
	 * The four contended sentinel lifetimes (the exhaustion choreography).
	 * The queue machine's settle order is deterministic (queue.ts: the drain's
	 * await continuation runs BEFORE the settle's finally continuation starts
	 * the queued run), so each re-sentinel COALESCES into the pending
	 * contender's queued slot (T-Q6) — the coalesced sentinel then settles
	 * only after that carrier run completes. Round 1 lands its contender
	 * while the drain's first sentinel holds at the gate; rounds 2–4 land
	 * each contender during the CARRIER run's hold (the carrier carries that
	 * round's coalesced sentinel, so the contender lands during the
	 * sentinel's lifetime either way). Round 4's contender is the SURVIVING
	 * STRAGGLER — still queued when the drain exhausts its bound. The final
	 * release arms no new gate.
	 */
	async function contendEverySentinelLifetime(
		h: FlowHarness,
		landContender: (round: number) => void,
	): Promise<void> {
		// Round 1: the sentinel is provably HELD at its gated temp write.
		await h.untilEvent("writer:hold", 1);
		landContender(1); // C1 → THE queued slot (T-Q6)
		h.releaseWriterGate();
		h.armWriterGate();
		// S1 settles; attempt 2 coalesces into C1; C1 provably reaches its
		// held write (the 2nd observed hold event).
		await h.untilEvent("writer:hold", 2);
		for (let round = 2; round <= 4; round += 1) {
			landContender(round); // C_round → queued during the carrier's hold
			h.releaseWriterGate();
			if (round < 4) h.armWriterGate();
			// The carrier completes; its coalesced sentinel settles CONTENDED; the
			// next carrier provably reaches its held write (hold 3 then 4);
			// round 4's observable is C3's committed write (the arm's own
			// awaits complete the exhausted drain and the straggler's work).
			if (round === 2) {
				await h.untilEvent("writer:hold", 3);
			} else if (round === 3) {
				await h.untilEvent("writer:hold", 4);
			} else {
				await h.untilEvent("writer:write", 4);
			}
		}
	}

	test("7.5-UNIT-002 C45-14 [P0] (7.5 remediation wave 2) the EXHAUSTION terminal leg through the REAL flow: a contender during EACH of the four sentinel lifetimes exhausts the bounded drain — the replace STILL commits (best-effort quiescence), the exhaustion is counted SILENTLY in restoreFailureCount, and the surviving straggler's FIFO-riding DB read never lands inside the replace window", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		try {
			// The surviving straggler: its DB read rides the store FIFO exactly
			// as the flow's own sentinel reads do (the 7.2 wave-1 rule) and is
			// HELD on a gate so its placement is observed deterministically —
			// released only after the replace commits.
			let releaseStragglerRead!: () => void;
			const stragglerReadGate = new Promise<void>((resolve) => {
				releaseStragglerRead = resolve;
			});
			const stragglerPorts: SnapshotWritePorts = {
				...rawWriterPorts(h),
				readEntries: async () => {
					await stragglerReadGate;
					return await h.fifo.enqueue(h.readEntriesPort);
				},
			};
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const contenderPorts = rawWriterPorts(h);
			let stragglerPromise: Promise<SnapshotWriteResult> | undefined;
			h.armWriterGate();
			const confirmPromise = instance.confirmRestore();
			await contendEverySentinelLifetime(h, (round) => {
				if (round < 4) {
					void core.enqueue(contenderPorts, { folderReference: null });
					return;
				}
				stragglerPromise = core.enqueue(stragglerPorts, { folderReference: null });
			});
			const outcome = await confirmPromise;
			assert.equal(
				outcome.outcome,
				"succeeded",
				"the exhausted drain proceeds on best-effort quiescence — the replace STILL commits",
			);
			// The drain re-sentineled to exactly its bound: 4 sentinel enqueue
			// calls + the 4 contender calls the test landed (the observational
			// counter counts coalesced callers included).
			assert.equal(
				core.enqueueCount(),
				8,
				"4 drain sentinel enqueue calls + 4 contender calls (the drain re-sentineled to exactly its bound)",
			);
			// Four writer RUNS completed so far: the first sentinel plus the
			// three carrier runs (each carrying its coalesced sentinel). The
			// straggler's gated read has not landed yet (it is released below).
			assert.equal(
				h.events.filter((event) => event === "snapshot-read").length,
				4,
				"four writer runs before the straggler's gated read (the first sentinel + three carriers)",
			);
			assert.equal(
				h.events.filter((event) => event === "writer:write").length,
				4,
				"every completed writer run committed its snapshot write",
			);
			// The exhaustion increment is counted SILENTLY on the backup side
			// (the 7.2 silence family; no rejected settles in this arm).
			assert.equal(
				instance.restoreFailureCount(),
				1,
				"the bounded-drain exhaustion is counted in the flow's silentFailures",
			);
			// The replace still committed: the full guarded transaction shape.
			assert.deepEqual(
				sqlShapes(h),
				["BEGIN", "DELETE-ENTRIES", "INSERT-ENTRY", "INSERT-ENTRY", "DELETE-DRAFT", "COMMIT"],
				"the ONE replace transaction committed after the exhausted drain",
			);
			// THE EXHAUSTED RESIDUAL: the straggler's FIFO-riding DB read NEVER
			// lands inside the replace window — it is FIFO-serialized (pre- or
			// post-commit truth, never a torn mid-transaction read), and its
			// write lands after the replace (the on-disk backup may be the
			// straggler's pre-restore bytes until the R11 final write
			// re-establishes the fresh snapshot — the recorded residual;
			// unconfigured here, so no final write races it).
			const beginAt = eventIndex(h.events, "sql:BEGIN");
			const commitAt = eventIndex(h.events, "sql:COMMIT");
			assert.ok(beginAt >= 0 && commitAt > beginAt, "control: the replace transaction ran");
			for (let i = beginAt; i <= commitAt; i += 1) {
				assert.notEqual(h.events[i], "snapshot-read", "no DB read lands inside the replace window");
			}
			assert.ok(stragglerPromise, "control: the straggler was enqueued");
			releaseStragglerRead();
			await stragglerPromise;
			const stragglerReadAt = h.events.lastIndexOf("snapshot-read");
			const lastWriteAt = h.events.lastIndexOf("writer:write");
			assert.ok(
				stragglerReadAt > commitAt,
				"the straggler's FIFO-riding read landed AFTER the replace window (serialized, never inside)",
			);
			assert.ok(
				lastWriteAt > commitAt,
				"the straggler's snapshot write ran after the replace (the exhausted residual)",
			);
			// The straggler's run completed: five writer runs total (the first
			// sentinel + three carriers + the straggler) — the exhaustion
			// dropped no writer work.
			assert.equal(
				h.events.filter((event) => event === "snapshot-read").length,
				5,
				"five writer runs total (the first sentinel + three carriers + the straggler)",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-15 [P0] (7.5 remediation wave 2) the drain's OWN outcome at the recorded bound: four contended sentinel lifetimes resolve {attempts:4, exhausted:true} — attempts equals the EXPORTED DRAIN_MAX_SENTINELS constant (the bound VALUE observed at runtime, never a magic test number)", async () => {
		const h = buildFlowHarness();
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		try {
			const drainPorts = rawWriterPorts(h);
			const contenderPorts = rawWriterPorts(h);
			let stragglerPromise: Promise<SnapshotWriteResult> | undefined;
			h.armWriterGate();
			const drainPromise = drainSnapshotWriterForRestore(drainPorts);
			await contendEverySentinelLifetime(h, (round) => {
				if (round < 4) {
					void core.enqueue(contenderPorts, { folderReference: null });
					return;
				}
				stragglerPromise = core.enqueue(rawWriterPorts(h), { folderReference: null });
			});
			const outcome = await drainPromise;
			assert.deepEqual(
				outcome,
				{ attempts: 4, rejectedSettles: 0, exhausted: true },
				"the bounded loop stopped at exactly four attempts with exhaustion reported",
			);
			assert.equal(DRAIN_MAX_SENTINELS, 4, "the recorded bound VALUE");
			assert.equal(
				outcome.attempts,
				DRAIN_MAX_SENTINELS,
				"the loop stopped at exactly the recorded constant",
			);
			assert.equal(
				core.enqueueCount(),
				8,
				"4 drain sentinel enqueue calls + 4 contender calls (the counter counts coalesced callers)",
			);
			assert.ok(stragglerPromise, "control: the straggler was enqueued");
			await stragglerPromise;
			assert.equal(
				h.events.filter((event) => event === "snapshot-read").length,
				5,
				"five writer runs (the first sentinel + three carriers + the straggler) — the exhaustion dropped no writer work",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-16 [P0] (7.5 remediation wave 2) a REJECTED settle DURING contention does not end the loop: the rejection is counted and the settle-and-recheck loop CONTINUES to the uncontended resolution ({attempts:2, rejectedSettles:1, exhausted:false})", async () => {
		const h = buildFlowHarness();
		// The gated scripted double (the C45-4 recording-double precedent — the
		// queue's settle/reject mechanics are the committed T-Q proofs; the
		// assertion target is the DRAIN's loop behavior): attempt 1 is HELD
		// then REJECTED; attempt 2 settles resolved.
		let releaseAttempt1!: () => void;
		const attempt1Gate = new Promise<void>((resolve) => {
			releaseAttempt1 = resolve;
		});
		let calls = 0;
		const core: SnapshotWriterCore = {
			enqueueCount: () => calls,
			enqueue: (ports: SnapshotWritePorts, request: SnapshotWriteRequest) => {
				calls += 1;
				h.writerEnqueues.push({ ports, request: { ...request } });
				if (calls === 1) {
					return attempt1Gate.then(() =>
						Promise.reject(
							new Error("7.5 harness: the snapshot write failed (injected rejection)"),
						),
					);
				}
				const result: SnapshotWriteResult = { status: "committed", timestamp: CLOCK };
				return Promise.resolve(result);
			},
		};
		setSnapshotWriterRuntime(core);
		try {
			const drainPromise = drainSnapshotWriterForRestore(rawWriterPorts(h));
			// H1/F020 — attempt 1's enqueue ran ALREADY: the scripted core's
			// enqueue call is evaluated synchronously inside the drain's first
			// await expression (attempt 1 is HELD and in flight — calls === 1
			// the moment drainPromise exists), so no stage wait exists to await
			// and the old 25 ms sleep is removed.
			// The contender lands DURING the rejected sentinel's lifetime: the
			// count check after the rejected settle must still see contention.
			void core.enqueue(rawWriterPorts(h), { folderReference: null });
			releaseAttempt1(); // attempt 1 settles REJECTED under contention
			const outcome = await drainPromise;
			assert.deepEqual(
				outcome,
				{ attempts: 2, rejectedSettles: 1, exhausted: false },
				"the rejected settle is counted and the loop CONTINUED (the contention re-check ran, then converged uncontended)",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});
});

// ---------------------------------------------------------------------------
// E7 automation expansion (the story-7.5 automate pass): the R2 transition-
// table row's SEAM face. The planned R2 arms (W45-5/W45-7) prove the PAGE
// face against the armed flow double (the render lane's planned shape); the
// REAL flow adapter's cancel-before-read ordering — a canceled OR failed pick
// lands the silent no-op BEFORE any file read, validation, or {m} store
// consult — was never asserted at any seam. This arm closes it over the
// harness's own invocation events (the pick/file-read counters plus the
// recorded validate/count-read/fifo/SQL/meta events).
// ---------------------------------------------------------------------------
describe("E7 automation expansion: the R2 canceled/failed-pick seam face (R2 row)", () => {
	test("E7-JOURNEY-001 R2 [P2] a canceled/failed pick lands the REAL flow adapter's silent no-op arm BEFORE any file read, validation, or {m} store consult — zero reads, zero consults, zero writes (the R2 row's seam face, never automated before this expansion)", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		const options = plannedFlowOptions(h);
		let pickCalls = 0;
		let fileReads = 0;
		options.pickFile = async () => {
			pickCalls += 1;
			return { canceled: true };
		};
		options.readFile = async (uri: string) => {
			fileReads += 1;
			void uri;
			return snapshotText();
		};
		const instance = flow.createRestoreFlow(options);
		const gate = await instance.pickAndValidate();
		assert.equal(
			gate.outcome,
			"canceled",
			"the canceled pick lands the silent no-op arm (never invalid, never a gate)",
		);
		assert.equal(pickCalls, 1, "the picker seam was invoked exactly once");
		assert.equal(fileReads, 0, "the cancel lands BEFORE any file read (zero reads)");
		assert.equal(
			h.events.includes("validate"),
			false,
			"the canceled pick never validates (zero reads — the R2 ordering)",
		);
		assert.equal(
			h.events.includes("count-read"),
			false,
			"the canceled pick lands BEFORE any {m} store consult (zero consults)",
		);
		assert.equal(
			h.events.filter((event) => event === "fifo:job").length,
			0,
			"zero FIFO enqueues on the canceled arm (zero writes)",
		);
		assert.equal(
			h.statements.length,
			0,
			"zero SQL statements on the canceled arm (the store is untouched)",
		);
		assert.equal(h.metaSets.length, 0, "zero meta writes on the canceled arm");
		assert.equal(h.metaDeletes.length, 0, "zero meta deletes on the canceled arm");
		assert.equal(h.discardCalls(), 0, "the canceled pick never discards the draft");
		assert.equal(
			instance.restoreFailureCount(),
			0,
			"the silent no-op arm carries no silent-failure record",
		);
	});

	// 7.5 remediation wave 1 (the failed-picker funnel, the sec-1/ei-1
	// converged class): a REJECTED pick-seam promise used to escape the
	// resolved-only mapping into pickAndValidate's catch-all → {outcome:
	// "invalid"} → the State D panel + announcement on a FAILED pick where the
	// R2 row binds SILENCE. The mapping now lives at the pick seam (the
	// production binding's own bare catch AND the flow's pick-call guard): a
	// rejecting double lands the SAME silent canceled arm with zero events.
	test("E7-JOURNEY-001 R2 [P2] (7.5 remediation wave 1) a REJECTED pick seam lands the silent canceled arm: the rejecting double's promise never surfaces the invalid family — zero file reads, zero consults, zero writes, zero events", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		const options = plannedFlowOptions(h);
		let pickCalls = 0;
		let fileReads = 0;
		options.pickFile = async () => {
			pickCalls += 1;
			throw new Error("7.5 harness: the pick seam rejected (injected)");
		};
		options.readFile = async (uri: string) => {
			fileReads += 1;
			void uri;
			return snapshotText();
		};
		const instance = flow.createRestoreFlow(options);
		const gate = await instance.pickAndValidate();
		assert.deepEqual(
			gate,
			{ outcome: "canceled" },
			"the rejected pick seam lands the silent canceled arm (never invalid, never a gate)",
		);
		assert.equal(pickCalls, 1, "the picker seam was invoked exactly once");
		assert.equal(fileReads, 0, "the rejection lands BEFORE any file read");
		assert.equal(
			h.events.includes("validate"),
			false,
			"the rejected pick never validates (zero reads — the R2 ordering)",
		);
		assert.equal(
			h.events.includes("count-read"),
			false,
			"the rejected pick lands BEFORE any {m} store consult",
		);
		assert.equal(
			h.events.filter((event) => event === "fifo:job").length,
			0,
			"zero FIFO enqueues on the rejected-pick arm (zero writes)",
		);
		assert.equal(h.statements.length, 0, "zero SQL statements (the store is untouched)");
		assert.equal(h.metaSets.length, 0, "zero meta writes");
		assert.equal(h.metaDeletes.length, 0, "zero meta deletes");
		assert.equal(h.discardCalls(), 0, "the rejected pick never discards the draft");
		assert.equal(
			instance.restoreFailureCount(),
			0,
			"the silent canceled arm carries no silent-failure record",
		);
	});

	// 7.5 remediation wave 1 (sec-2, the unbounded read/parse class): the flow
	// consumes the REAL validator and binds the read-seam size cap — an
	// oversized file lands the invalid decision BEFORE any parse or store
	// consult (the {m} read never runs), zero writes, never a throw past the
	// catch.
	test("E7-JOURNEY-001 R3 [P2] (7.5 remediation wave 1) an oversized backup file lands the invalid decision BEFORE any parse or store consult — the read-seam size cap + the validator's pre-parse cap agree, zero writes", async () => {
		const flow = await plannedFlowModule();
		const { validateSnapshotFile, RESTORE_MAX_FILE_TEXT_LENGTH } = (await import(
			"./restore-decisions.ts"
		)) as unknown as {
			validateSnapshotFile: (text: string) => PlannedValidationDecision;
			RESTORE_MAX_FILE_TEXT_LENGTH: number;
		};
		const h = buildFlowHarness();
		const options = plannedFlowOptions(h);
		let fileReads = 0;
		options.validate = (text: string) => validateSnapshotFile(text);
		options.readFile = async (uri: string) => {
			fileReads += 1;
			void uri;
			return "x".repeat(RESTORE_MAX_FILE_TEXT_LENGTH + 1);
		};
		const instance = flow.createRestoreFlow(options);
		const gate = await instance.pickAndValidate();
		assert.deepEqual(
			gate,
			{ outcome: "invalid", reasonKey: "settingsRestoreFailureReason" },
			"the oversized file lands the generic invalid decision (never a gate)",
		);
		assert.equal(fileReads, 1, "the file was read exactly once (the capped read seam)");
		assert.equal(
			h.events.includes("count-read"),
			false,
			"the {m} store consult never ran (the cap lands BEFORE it)",
		);
		assert.equal(
			h.events.filter((event) => event === "fifo:job").length,
			0,
			"zero FIFO enqueues on the oversized arm (zero writes)",
		);
		assert.equal(h.statements.length, 0, "zero SQL statements (the store is untouched)");
		assert.equal(h.metaSets.length, 0, "zero meta writes");
		assert.equal(
			instance.restoreFailureCount(),
			0,
			"the invalid arm carries no silent-failure record (zero writes happened)",
		);
	});
});
