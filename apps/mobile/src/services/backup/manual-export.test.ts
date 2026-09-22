// Story 7.4 ATDD RED scaffold — test-design-story-7-4 §L1b/L1c 7.4-UNIT-002
// (C41-1…10) + 7.4-UNIT-003 (E41-1…3): the manual-export composition + handoff
// adapter over injected FIFO/temp/cache/sheet doubles, and the works-unconfigured
// + backup-health independence + zero-telemetry arms (AC2; E7-R05).
//
// The planned production module DOES NOT exist yet (`./manual-export.ts`), so
// every arm below fails BEHAVIORALLY at the planned-module guard with a named
// missing-export reason — never an import crash, skip, or zero-work failure (the
// 7.2 scaffold precedent). The arm bodies encode the FULL planned contract so
// the DEV leaf (story Tasks 2–5) satisfies them by implementing the module;
// scaffold corrections are recorded, never silent. This scaffold task writes NO
// production code (the 7.4 dispatch hard rule). The consumed proven seams —
// `serializeSnapshot`/`isAppOwnedSnapshotText`/`RECORD_OWNED_SNAPSHOT_META_KEYS`,
// `SNAPSHOT_FINAL_FILE_NAME` (imported, never re-declared), the
// `SnapshotFifoQueue` structural shape — are consumed BYTE-GREEN from scaffold
// time; 7.4's red scaffolds never re-pin 7.1/7.2-proven contracts as failing.
//
// Fresh FIFO/temp/sheet doubles PER TEST are correct harness practice for the
// export family (the brief's runtime determination: no cross-mount singleton
// state exists; the only shared runtime is THE store FIFO, injected here as the
// structural shape).

import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { SNAPSHOT_FINAL_FILE_NAME } from "./atomicity.ts";
import type { SnapshotFifoQueue } from "./auto-snapshot.ts";
import {
	isAppOwnedSnapshotText,
	RECORD_OWNED_SNAPSHOT_META_KEYS,
	serializeSnapshot,
} from "./serializer.ts";

// ---------------------------------------------------------------------------
// The planned 7.4 adapter contract (documented here; module/file names are the
// brief's suggestion, final at implementation — behavior is binding).
//
//   manual-export.ts (the composition/handoff adapter — everything injected, no
//   store import; the composition root binds THE StoreRuntime.writeQueue
//   instance and the singletons):
//     createManualExporter(options) → { exportNow(): Promise<ExportOutcome>;
//     exportFailureCount(): number }
//     options: {
//       readEntries: () => Promise<readonly unknown[]>          // the dedicated snapshot entry seam
//       readRecordMeta: () => Promise<Record<string, string>>   // DIRECT record-owned read (never FIFO)
//       serialize: (entries, exportedAt, recordMeta?) => string // the LOCKED 7.1 serializer
//       writeQueue: SnapshotFifoQueue                           // THE store FIFO (structural shape)
//       clock: () => string                                     // ISO 8601 UTC (exportedAt)
//       cacheTemp: { write(name, content): Promise<string>;     // the app-cache seam; write resolves
//                    delete(name): Promise<void> }              // the file URI for the sheet handoff
//       share: (fileUri: string, options: { mimeType: string }) =>
//              Promise<"sharedAction" | "dismissedAction">      // the OS save-sheet port (raw action)
//       pageLocked?: () => boolean                              // the State-E single-operation consult
//       onExportFailure?: (error: unknown) => void              // the silent observer (counted)
//     }
//     ONE tap = ONE run: the entries read is QUEUED on the FIFO (executes only
//     after every open save transaction settles); the meta read stays DIRECT;
//     the bytes are serializeSnapshot of that read (UTC clock); the temp write
//     uses the CONSUMED SNAPSHOT_FINAL_FILE_NAME; the sheet handoff passes ONLY
//     (fileUri, { mimeType: "application/json" }); the temp is cleaned
//     best-effort after the sheet settles (cleanup never masks the outcome);
//     exportNow() NEVER rejects — every non-success outcome resolves the calm
//     "stay-calm" arm and increments the silent counter; a repeat tap while a
//     run is in flight is a silent no-op (the re-entry guard re-opens on every
//     settle path); a pageLocked() consult that returns true is a silent no-op.
// ---------------------------------------------------------------------------

type ExportOutcome = "show-transient" | "stay-calm";

type PlannedCacheTemp = {
	write: (name: string, content: string) => Promise<string>;
	delete: (name: string) => Promise<void>;
};

type PlannedShareAction = "sharedAction" | "dismissedAction";

type PlannedExporterOptions = {
	readEntries: () => Promise<readonly unknown[]>;
	readRecordMeta: () => Promise<Record<string, string>>;
	serialize: (
		entries: readonly unknown[],
		exportedAt: string,
		recordMeta?: Record<string, string>,
	) => string;
	writeQueue: SnapshotFifoQueue;
	clock: () => string;
	cacheTemp: PlannedCacheTemp;
	share: (fileUri: string, options: { mimeType: string }) => Promise<PlannedShareAction>;
	pageLocked?: () => boolean;
	onExportFailure?: (error: unknown) => void;
};

type PlannedExporter = {
	exportNow: () => Promise<ExportOutcome>;
	exportFailureCount: () => number;
};

type PlannedAdapter = {
	createManualExporter: (options: PlannedExporterOptions) => PlannedExporter;
};

const ADAPTER_PATH = "./manual-export.ts";

/**
 * The planned-module guard: every arm fails HERE with the named missing-export
 * reason until the DEV leaf lands the adapter.
 */
async function plannedAdapter(): Promise<PlannedAdapter> {
	let adapter: PlannedAdapter | undefined;
	try {
		adapter = (await import(ADAPTER_PATH)) as unknown as PlannedAdapter;
	} catch {
		adapter = undefined;
	}
	if (adapter === undefined || typeof adapter.createManualExporter !== "function") {
		assert.fail(
			`Story 7.4 RED (missing export): the planned manual-export adapter ` +
				`${ADAPTER_PATH} does not exist yet (or its planned exports are absent) — ` +
				`the composition/handoff adapter (Story 7.4 DEV Task 2) is the RED ` +
				`surface; the FIFO-queued read → locked bytes → cache temp → OS sheet ` +
				`handoff cannot be observed until it lands.`,
		);
	}
	return adapter;
}

// ---------------------------------------------------------------------------
// Harness doubles (fresh per test — the brief's runtime determination).
// ---------------------------------------------------------------------------

const CLOCK = "2026-09-22T12:00:00.000Z";

type EntryRecord = {
	id: string;
	type: string;
	verdict: string;
	logged_at: string;
	activity_at: string;
};

const ENTRIES: readonly EntryRecord[] = [
	{
		id: "00000000-0000-4000-8000-000000000001",
		type: "scotch",
		verdict: "Loved",
		logged_at: "2026-09-21T11:00:00.000Z",
		activity_at: "2026-09-21T11:00:00.000Z",
	},
	{
		id: "00000000-0000-4000-8000-000000000002",
		type: "rum",
		verdict: "Fine",
		logged_at: "2026-09-21T10:00:00.000Z",
		activity_at: "2026-09-21T10:00:00.000Z",
	},
];

/** A REAL sequential FIFO (promise-chained) that records its job dispatches. */
function makeFifo(): { queue: SnapshotFifoQueue; jobs: () => number; ran: () => number } {
	let enqueued = 0;
	let ran = 0;
	let tail: Promise<unknown> = Promise.resolve();
	const queue: SnapshotFifoQueue = {
		enqueue<T>(job: () => Promise<T>): Promise<T> {
			enqueued += 1;
			const run = tail.then(() => {
				ran += 1;
				return job();
			}) as Promise<T>;
			tail = run.then(
				() => undefined,
				() => undefined,
			);
			return run;
		},
	};
	return { queue, jobs: () => enqueued, ran: () => ran };
}

function makeReadEntries(options: { fail?: boolean; gate?: Promise<void> } = {}) {
	const calls: number[] = [];
	let fail = options.fail ?? false;
	let gate = options.gate ?? null;
	return {
		readEntries: async (): Promise<readonly unknown[]> => {
			calls.push(calls.length + 1);
			if (gate) await gate;
			if (fail) throw new Error("7.4 harness: store read failure");
			return ENTRIES;
		},
		calls: () => calls.length,
		setFail: (value: boolean) => {
			fail = value;
		},
		setGate: (promise: Promise<void> | null) => {
			gate = promise;
		},
	};
}

/**
 * The record-owned meta reader double, modeling the serializer's projection
 * class over a FULL device-local meta map: only the RECORD-OWNED keys ride the
 * envelope (the device-local backup keys are excluded — the exclusion class the
 * E41 arms prove from the harness side; the serializer's own exact-"1" sentinel
 * selection stays 7.1-proven and is consumed, never re-derived here).
 */
function makeRecordMeta(full: Record<string, string> = {}) {
	const calls: number[] = [];
	return {
		readRecordMeta: async (): Promise<Record<string, string>> => {
			calls.push(calls.length + 1);
			const projection: Record<string, string> = {};
			for (const key of RECORD_OWNED_SNAPSHOT_META_KEYS) {
				if (typeof full[key] === "string") projection[key] = full[key] as string;
			}
			return projection;
		},
		calls: () => calls.length,
	};
}

function makeCacheTemp(options: { failWrite?: boolean; failDelete?: boolean } = {}) {
	const files = new Map<string, string>();
	const writes: Array<{ name: string; content: string }> = [];
	const deletes: string[] = [];
	let failWrite = options.failWrite ?? false;
	let failDelete = options.failDelete ?? false;
	return {
		cacheTemp: {
			async write(name: string, content: string): Promise<string> {
				writes.push({ name, content });
				if (failWrite) throw new Error("7.4 harness: cache temp write failure");
				files.set(name, content);
				return `file://fd-cache/${name}`;
			},
			async delete(name: string): Promise<void> {
				deletes.push(name);
				if (failDelete) throw new Error("7.4 harness: cache temp cleanup failure");
				files.delete(name);
			},
		},
		writes: () => writes,
		deletes: () => deletes,
		files,
		setFailWrite: (value: boolean) => {
			failWrite = value;
		},
		setFailDelete: (value: boolean) => {
			failDelete = value;
		},
	};
}

function makeShare(outcomes: Array<PlannedShareAction | Error> = ["sharedAction"]) {
	const calls: Array<{ fileUri: string; options: Record<string, unknown> }> = [];
	let index = 0;
	return {
		share: async (fileUri: string, options: { mimeType: string }): Promise<PlannedShareAction> => {
			calls.push({ fileUri, options: { ...options } });
			const next = outcomes[index] ?? "sharedAction";
			index += 1;
			if (next instanceof Error) throw next;
			return next;
		},
		calls: () => calls,
	};
}

type Harness = {
	options: PlannedExporterOptions;
	reads: ReturnType<typeof makeReadEntries>;
	recordMeta: ReturnType<typeof makeRecordMeta>;
	cache: ReturnType<typeof makeCacheTemp>;
	sheet: ReturnType<typeof makeShare>;
	fifo: ReturnType<typeof makeFifo>;
	failures: unknown[];
};

function makeHarness(
	overrides: {
		fullMeta?: Record<string, string>;
		shareOutcomes?: Array<PlannedShareAction | Error>;
		pageLocked?: () => boolean;
	} = {},
): Harness {
	const reads = makeReadEntries();
	const recordMeta = makeRecordMeta(overrides.fullMeta ?? {});
	const cache = makeCacheTemp();
	const sheet = makeShare(overrides.shareOutcomes ?? ["sharedAction"]);
	const fifo = makeFifo();
	const failures: unknown[] = [];
	const options: PlannedExporterOptions = {
		readEntries: reads.readEntries,
		readRecordMeta: recordMeta.readRecordMeta,
		serialize: serializeSnapshot,
		writeQueue: fifo.queue,
		clock: () => CLOCK,
		cacheTemp: cache.cacheTemp,
		share: sheet.share,
		onExportFailure: (error) => {
			failures.push(error);
		},
	};
	if (overrides.pageLocked) options.pageLocked = overrides.pageLocked;
	return { options, reads, recordMeta, cache, sheet, fifo, failures };
}

describe("manual export: composition + handoff adapter (7.4-UNIT-002)", () => {
	test("7.4-UNIT-002 C41-1 [P0] ONE FIFO-queued entries read per tap through the injected SnapshotFifoQueue; the record-owned meta read stays DIRECT (never FIFO; the standing meta-READ rule) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		const h = makeHarness();
		const exporter = adapter.createManualExporter(h.options);
		// PLANNED CONTRACT (binds at DEV):
		const outcome = await exporter.exportNow();
		assert.equal(outcome, "show-transient", "the sharedAction resolution is the confirm arm");
		assert.equal(h.fifo.jobs(), 1, "exactly ONE FIFO job per tap — the queued entries read");
		assert.equal(h.reads.calls(), 1, "the read ran exactly once (inside its FIFO job)");
		assert.equal(h.recordMeta.calls(), 1, "the record-owned meta read ran exactly once");
		assert.equal(
			h.fifo.ran(),
			1,
			"the meta read stayed DIRECT: a second FIFO job for it would have made this 2",
		);
	});

	test("7.4-UNIT-002 C41-2 [P0] the composer-bytes arm: the exported bytes are serializeSnapshot of the SAME read (UTC clock; the LOCKED envelope, fixed key order; isAppOwnedSnapshotText accepts — byte-identical artifact class to every backup write, never a divergent format) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		const h = makeHarness({
			fullMeta: { milestone_backup_suggestion_dismissed: "1", backup_auto_configured: "1" },
		});
		const exporter = adapter.createManualExporter(h.options);
		// PLANNED CONTRACT (binds at DEV):
		await exporter.exportNow();
		assert.equal(h.cache.writes().length, 1, "one cache temp write carries the composed bytes");
		const written = h.cache.writes()[0]?.content ?? "";
		const expected = serializeSnapshot(ENTRIES, CLOCK, {
			milestone_backup_suggestion_dismissed: "1",
		});
		assert.equal(written, expected, "export bytes == serializeSnapshot of the same read");
		assert.equal(
			isAppOwnedSnapshotText(written),
			true,
			"the exported copy is the app-owned locked envelope (byte-recognizable)",
		);
		const parsed = JSON.parse(written) as Record<string, unknown>;
		assert.deepEqual(
			Object.keys(parsed),
			["format", "version", "exportedAt", "entryCount", "entries", "meta"],
			"the LOCKED envelope with fixed key order",
		);
	});

	test("7.4-UNIT-002 C41-3 [P0] the cache temp write rides the CONSUMED SNAPSHOT_FINAL_FILE_NAME (imported, never re-declared) + best-effort cleanup that never masks the outcome (temp absent on success; a cleanup failure never masks) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		const h = makeHarness();
		const exporter = adapter.createManualExporter(h.options);
		// PLANNED CONTRACT (binds at DEV):
		await exporter.exportNow();
		assert.equal(h.cache.writes()[0]?.name, SNAPSHOT_FINAL_FILE_NAME);
		assert.deepEqual(
			h.cache.deletes(),
			[SNAPSHOT_FINAL_FILE_NAME],
			"best-effort cleanup after the sheet settles",
		);
		assert.equal(h.cache.files.size, 0, "the temp is absent on success");
		// The cleanup-failure arm: a delete rejection never masks the outcome and
		// never throws to the caller.
		const h2 = makeHarness();
		h2.cache.setFailDelete(true);
		const exporter2 = adapter.createManualExporter(h2.options);
		const outcome = await exporter2.exportNow();
		assert.equal(outcome, "show-transient", "the cleanup failure never masks the sheet outcome");
		assert.equal(exporter2.exportFailureCount(), 1, "the cleanup failure is counted silently");
		assert.equal(h2.failures.length, 1, "the cleanup failure is observed silently");
	});

	test("7.4-UNIT-002 C41-4 [P0] the sheet handoff invoked EXACTLY once per tap with the file URI + mimeType 'application/json' ONLY (technical routing, not copy — no dialogTitle/subject/extra fields, no invented copy) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		const h = makeHarness();
		const exporter = adapter.createManualExporter(h.options);
		// PLANNED CONTRACT (binds at DEV):
		await exporter.exportNow();
		const calls = h.sheet.calls();
		assert.equal(calls.length, 1, "exactly ONE sheet invocation per tap");
		const call = calls[0];
		assert.equal(typeof call?.fileUri, "string", "the handoff carries the temp file URI");
		assert.deepEqual(
			call?.options,
			{ mimeType: "application/json" },
			"the options object carries EXACTLY the mimeType — no dialogTitle/subject/extra fields",
		);
	});

	test("7.4-UNIT-002 C41-5 [P0] double-tap during composition → ONE composition, ONE sheet invocation (the re-entry guard starts no second run; X2's node arm) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		let release!: () => void;
		const gate = new Promise<void>((resolve) => {
			release = resolve;
		});
		const h = makeHarness();
		h.reads.setGate(gate);
		const exporter = adapter.createManualExporter(h.options);
		// PLANNED CONTRACT (binds at DEV):
		const first = exporter.exportNow();
		const second = exporter.exportNow();
		assert.equal(await second, "stay-calm", "the suppressed repeat tap is the silent no-op");
		release();
		assert.equal(await first, "show-transient");
		assert.equal(h.reads.calls(), 1, "ONE composition across the rapid presses");
		assert.equal(h.sheet.calls().length, 1, "ONE sheet invocation across the rapid presses");
		assert.equal(h.fifo.jobs(), 1, "the guard started no second FIFO read");
	});

	test("7.4-UNIT-002 C41-6 [P0] the State-E-locked page consult: pageLocked() true → zero compositions, zero sheet calls, zero FIFO jobs (X3's Node page-arm helper; the transition table's primary proof stays W41-5) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		const h = makeHarness({ pageLocked: () => true });
		const exporter = adapter.createManualExporter(h.options);
		// PLANNED CONTRACT (binds at DEV):
		const outcome = await exporter.exportNow();
		assert.equal(outcome, "stay-calm", "the locked page's tap is the silent no-op");
		assert.equal(h.reads.calls(), 0, "zero compositions while the page is locked");
		assert.equal(h.sheet.calls().length, 0, "zero sheet calls while the page is locked");
		assert.equal(h.fifo.jobs(), 0, "zero FIFO jobs while the page is locked");
		assert.equal(exporter.exportFailureCount(), 0, "the lock no-op is not a failure");
	});

	test("7.4-UNIT-002 C41-7 [P0] every non-success outcome is SILENT ×6 (sheet dismissed · sheet promise rejected · fail-closed-rejected shape · store-read reject · serialize throw · temp-write failure): zero surface, zero announcements, observed + counted silently, never throws — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		// The six non-success classes (X5), each in its OWN fresh harness.
		const arms: Array<{ name: string; compositionSucceeded: boolean; build: () => Harness }> = [
			{
				name: "sheet dismissed",
				compositionSucceeded: true,
				build: () => makeHarness({ shareOutcomes: ["dismissedAction"] }),
			},
			{
				name: "sheet promise rejected",
				compositionSucceeded: true,
				build: () => makeHarness({ shareOutcomes: [new Error("7.4 harness: sheet rejected")] }),
			},
			{
				name: "fail-closed-rejected resolved shape",
				compositionSucceeded: true,
				build: () => makeHarness({ shareOutcomes: ["settle:unknown-shape" as PlannedShareAction] }),
			},
			{
				name: "store-read reject",
				compositionSucceeded: false,
				build: () => {
					const h = makeHarness();
					h.reads.setFail(true);
					return h;
				},
			},
			{
				name: "serialize throw",
				compositionSucceeded: false,
				build: () => {
					const h = makeHarness();
					h.options.serialize = () => {
						throw new TypeError("7.4 harness: serialize failure");
					};
					return h;
				},
			},
			{
				name: "temp-write failure",
				compositionSucceeded: false,
				build: () => {
					const h = makeHarness();
					h.cache.setFailWrite(true);
					return h;
				},
			},
		];
		// PLANNED CONTRACT (binds at DEV): every arm resolves the calm arm, never
		// rejects; the failure is observed + counted silently (exactly one
		// observer call); the sheet is invoked only where composition succeeded;
		// the FIFO carried exactly the read job and zero bookkeeping jobs.
		for (const arm of arms) {
			const h = arm.build();
			const exporter = adapter.createManualExporter(h.options);
			const outcome = await exporter.exportNow();
			assert.equal(outcome, "stay-calm", `${arm.name}: the calm silent arm`);
			assert.equal(exporter.exportFailureCount(), 1, `${arm.name}: observed + counted silently`);
			assert.equal(h.failures.length, 1, `${arm.name}: the silent observer saw the failure`);
			assert.equal(
				h.sheet.calls().length,
				arm.compositionSucceeded ? 1 : 0,
				`${arm.name}: the sheet handoff happened only where composition succeeded`,
			);
			assert.equal(
				h.fifo.jobs(),
				1,
				`${arm.name}: the FIFO carried exactly the read job — zero bookkeeping jobs`,
			);
		}
	});

	test("7.4-UNIT-002 C41-8 [P0] a re-tap during the transient starts a FRESH export (the guard re-opened on the settle path; X7's node arm; newest explicit action wins) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		const h = makeHarness({ shareOutcomes: ["sharedAction", "dismissedAction"] });
		const exporter = adapter.createManualExporter(h.options);
		// PLANNED CONTRACT (binds at DEV):
		assert.equal(await exporter.exportNow(), "show-transient", "the first run's confirm arm");
		assert.equal(
			await exporter.exportNow(),
			"stay-calm",
			"the fresh run resolves on its OWN sheet outcome",
		);
		assert.equal(h.reads.calls(), 2, "each tap is a fresh composition (manual retries unbounded)");
		assert.equal(h.sheet.calls().length, 2, "each fresh run hands off exactly once");
	});

	test("7.4-UNIT-002 C41-9 [P0] page exit mid-run: the run CONTINUES fire-and-forget (no cancel surface exists; the late outcome reaches only the sheet/counter seams — never a visible commit) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		let releaseShare!: () => void;
		const shareGate = new Promise<void>((resolve) => {
			releaseShare = resolve;
		});
		const h = makeHarness();
		const gatedShare = h.options.share;
		h.options.share = async (fileUri, options) => {
			await shareGate;
			return await gatedShare(fileUri, options);
		};
		const exporter = adapter.createManualExporter(h.options);
		// PLANNED CONTRACT (binds at DEV):
		const run = exporter.exportNow();
		assert.equal(
			typeof (exporter as unknown as Record<string, unknown>).cancel,
			"undefined",
			"the planned surface exposes NO cancel/dispose — the run cannot be stopped (fire-and-forget)",
		);
		releaseShare();
		assert.equal(
			await run,
			"show-transient",
			"the run continued to its own outcome after the 'exit'",
		);
		assert.equal(h.sheet.calls().length, 1, "the in-flight run handed off exactly once");
	});

	test("7.4-UNIT-002 C41-10 [P0] zero persisted effects in every arm: the FIFO carries ONLY the read job (no bookkeeping jobs), no meta write seam exists, the record-owned meta map is never mutated, the only write surface is the cleaned cache temp — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		const h = makeHarness({
			fullMeta: { milestone_backup_suggestion_dismissed: "1", backup_last_timestamp: CLOCK },
		});
		const exporter = adapter.createManualExporter(h.options);
		// PLANNED CONTRACT (binds at DEV):
		await exporter.exportNow();
		assert.equal(h.fifo.jobs(), 1, "exactly ONE FIFO job — the read; ZERO bookkeeping jobs");
		assert.equal(h.cache.writes().length, 1, "the only write surface is the cache temp");
		assert.deepEqual(h.cache.deletes(), [SNAPSHOT_FINAL_FILE_NAME], "the temp is cleaned");
		assert.equal(
			h.recordMeta.calls(),
			1,
			"the record-owned meta was READ once — the adapter holds no meta-write seam at all",
		);
	});
});

describe("manual export: works-unconfigured + backup-health independence + zero telemetry (7.4-UNIT-003)", () => {
	test("7.4-UNIT-003 E41-1 [P0] export with NO folder configured → IDENTICAL composition + handoff (no meta eligibility read, no folder reference, no writer runtime — the decideAutoSnapshotEligibility gate is 7.2's, never consumed) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		// Unconfigured truth: the full device-local meta map holds NO backup keys
		// at all, and the adapter's options hold NO folder/writer seam at all.
		const h = makeHarness({ fullMeta: {} });
		const exporter = adapter.createManualExporter(h.options);
		// PLANNED CONTRACT (binds at DEV):
		const outcome = await exporter.exportNow();
		assert.equal(outcome, "show-transient", "export works identically with no folder configured");
		const expected = serializeSnapshot(ENTRIES, CLOCK, {});
		assert.equal(h.cache.writes()[0]?.content, expected, "identical composition");
		assert.equal(h.sheet.calls().length, 1, "identical handoff");
		assert.equal(
			h.recordMeta.calls(),
			1,
			"exactly ONE record-owned meta read — no eligibility read, no folder-reference read",
		);
		assert.equal(h.fifo.jobs(), 1, "the writer runtime is never touched (one read job only)");
	});

	test("7.4-UNIT-003 E41-2 [P0] identical behavior with backup unconfigured / configured-and-healthy / configured-and-failing (the 7.2 auto path invisible; device-local backup state never reaches the envelope) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		// The three DEVICE-LOCAL backup states (never record-owned): the
		// record-owned projection the serializer consumes is IDENTICAL in every
		// state, so the exported bytes must be byte-identical too.
		const states = [
			{ name: "unconfigured", deviceLocal: {} },
			{
				name: "configured-and-healthy",
				deviceLocal: { backup_auto_configured: "1", backup_last_timestamp: CLOCK },
			},
			{
				name: "configured-and-failing",
				deviceLocal: {
					backup_auto_configured: "1",
					backup_last_timestamp: "2026-09-01T00:00:00.000Z",
				},
			},
		];
		const recordOwned = { milestone_backup_suggestion_dismissed: "1" };
		const bytes: string[] = [];
		// PLANNED CONTRACT (binds at DEV):
		for (const state of states) {
			const h = makeHarness({ fullMeta: { ...recordOwned, ...state.deviceLocal } });
			const exporter = adapter.createManualExporter(h.options);
			const outcome = await exporter.exportNow();
			assert.equal(outcome, "show-transient", `${state.name}: identical behavior`);
			assert.equal(h.sheet.calls().length, 1, `${state.name}: identical handoff`);
			assert.equal(h.fifo.jobs(), 1, `${state.name}: the auto path stays invisible`);
			bytes.push(h.cache.writes()[0]?.content ?? "");
		}
		assert.equal(
			new Set(bytes).size,
			1,
			"the exported bytes are byte-identical across backup health",
		);
	});

	test("7.4-UNIT-003 E41-3 [P1] zero telemetry / no-transmit: nothing app-side records the export or its outcome in ANY arm (the observed meta seam proves zero writes; the static no-analytics negatives ride ST41) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		const h = makeHarness({
			fullMeta: { milestone_backup_suggestion_dismissed: "1", backup_auto_configured: "1" },
		});
		const exporter = adapter.createManualExporter(h.options);
		// PLANNED CONTRACT (binds at DEV): run the full success path — the ONLY
		// observed seams are the injected read/meta/serialize/temp/share doubles;
		// nothing records the export or its outcome anywhere.
		await exporter.exportNow();
		assert.equal(h.cache.deletes().length, 1, "the temp seam's full observed lifecycle");
		assert.equal(h.sheet.calls().length, 1, "the sheet seam's full observed lifecycle");
		assert.equal(
			h.fifo.jobs(),
			1,
			"the FIFO observed exactly the read job — no recording/bookkeeping work of any kind",
		);
		assert.equal(
			h.recordMeta.calls(),
			1,
			"the meta seam was READ once and never written (no record of the export exists)",
		);
	});
});
