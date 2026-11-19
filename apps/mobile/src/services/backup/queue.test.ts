// Story 7.1 ATDD RED scaffold — test-design-story-7-1 §7.1-UNIT-002 row T-Q3, the
// dispatch-extended family "atomicity/interruption"'s queue half (story Task 1).
// The serialized snapshot-writer queue (`queue.ts`) is a scaffold stub whose every
// invocation throws the deliberate fail-closed marker, so the case below fails
// BEHAVIORALLY with the planned contract assertion and the marker as the received
// value — an import, compile, skip, or zero-work failure is never an acceptable
// RED. Story 7.1 DEV Task 2 replaces the stub, never extends it.
//
// This scaffold pins ONLY state-transition row T-Q3 (the rename atomicity seam) —
// the dispatch's bounded floor. Rows T-Q1/T-Q2/T-Q4–T-Q7 (idle→run, run-time read,
// commit bookkeeping, failed-cleanup, coalescing, queued FIFO) are the DEV leaf's
// planned cases over the same shared spine. The queue is NOT the store's FIFO
// `writeQueue` and meta bookkeeping NEVER rides the FIFO. The file port binds to a
// REAL per-test temp folder (node:fs/promises — real fs operations, never mocks).

import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";

import { backupFolderReference } from "../../test-fixtures/backup-folder-reference.ts";
import {
	SNAPSHOT_FINAL_FILE_NAME,
	SNAPSHOT_TEMP_FILE_NAME,
	type SnapshotWritePorts,
} from "./atomicity.ts";
import {
	type BackupFolderReference,
	type FileSystemPort,
	type MetaBookkeepingPort,
	SCAFFOLD_MARKER_PREFIX,
} from "./ports.ts";
import { createSnapshotWriterQueue } from "./queue.ts";
import { getSnapshotWriterRuntime, setSnapshotWriterRuntime } from "./writer-runtime.ts";

/**
 * Converts the scaffold marker into the case's expected-vs-received failure line
 * (the planned contract assertion with the marker as the received value). Any
 * non-marker error is real behavior and propagates untouched.
 */
async function plannedCall<T>(caseId: string, call: () => Promise<T> | T): Promise<T> {
	try {
		return await call();
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		if (message.includes(SCAFFOLD_MARKER_PREFIX)) {
			assert.fail(
				`${caseId} RED: expected the planned queue contract behavior, received the scaffold marker: ${message}`,
			);
		}
		throw error;
	}
}

const WELL_FORMED_REFERENCE: BackupFolderReference = backupFolderReference();

const CLOCK_VALUE = "2026-09-20T12:00:00.000Z";

async function makePorts(): Promise<{
	ports: SnapshotWritePorts;
	dir: string;
	renames: Array<{ from: string; to: string }>;
}> {
	const dir = await mkdtemp(join(tmpdir(), "fd-backup-queue-"));
	const renames: Array<{ from: string; to: string }> = [];
	let run = 0;
	const filePort: FileSystemPort = {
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
			renames.push({ from: fromName, to: toName });
			// POSIX rename over an existing target is atomic — the seam the engine must use.
			await rename(join(dir, fromName), join(dir, toName));
		},
	};
	// R1 acknowledgement reads the same key after every put, including legacy ports.
	const metaRows = new Map<string, string>();
	const meta: MetaBookkeepingPort = {
		async set(key, value) {
			metaRows.set(key, value);
		},
		async get(key) {
			return metaRows.get(key) ?? null;
		},
	};
	const ports: SnapshotWritePorts = {
		readEntries: async () => {
			run += 1;
			// The DB is read AT RUN TIME: each run sees the store state at that moment
			// (run 1 one entry, run 2 two entries — the post-enqueue state).
			return run === 1 ? ["entry-one"] : ["entry-one", "entry-two"];
		},
		serialize: (entries, exportedAt) => JSON.stringify({ entries, exportedAt }),
		filePort,
		meta,
		clock: () => CLOCK_VALUE,
	};
	return { ports, dir, renames };
}

describe("Story 7.1 snapshot-writer queue acceptance (7.1-UNIT-002 TQ3-1 ATDD RED scaffold)", () => {
	test("7.1-UNIT-002 TQ3-1 [P0] rename is the atomicity seam: temp → final on success, and the final replaces the previous file atomically — exactly one rename per run, no partial state ever observable", async () => {
		const { ports, dir, renames } = await makePorts();
		try {
			const queue = await plannedCall("7.1-TQ3-1a", async () => createSnapshotWriterQueue(ports));
			// Run 1: temp → final; the final carries run 1's serialization.
			const first = await plannedCall("7.1-TQ3-1b", () =>
				queue.enqueue({ folderReference: WELL_FORMED_REFERENCE }),
			);
			assert.deepEqual(first, { status: "committed", timestamp: CLOCK_VALUE });
			assert.deepEqual(renames, [{ from: SNAPSHOT_TEMP_FILE_NAME, to: SNAPSHOT_FINAL_FILE_NAME }]);
			assert.deepEqual(await readdir(dir), [SNAPSHOT_FINAL_FILE_NAME]);
			assert.equal(
				await readFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
				ports.serialize(["entry-one"], CLOCK_VALUE),
			);
			// Run 2: the final REPLACES the previous file through the rename seam —
			// never a partial write to the final name.
			const second = await plannedCall("7.1-TQ3-1c", () =>
				queue.enqueue({ folderReference: WELL_FORMED_REFERENCE }),
			);
			assert.deepEqual(second, { status: "committed", timestamp: CLOCK_VALUE });
			assert.deepEqual(renames, [
				{ from: SNAPSHOT_TEMP_FILE_NAME, to: SNAPSHOT_FINAL_FILE_NAME },
				{ from: SNAPSHOT_TEMP_FILE_NAME, to: SNAPSHOT_FINAL_FILE_NAME },
			]);
			assert.deepEqual(await readdir(dir), [SNAPSHOT_FINAL_FILE_NAME]);
			assert.equal(
				await readFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
				ports.serialize(["entry-one", "entry-two"], CLOCK_VALUE),
				"the final holds EXACTLY the latest run's serialization — the previous file fully replaced",
			);
		} finally {
			await rm(dir, { recursive: true, force: true });
		}
	});
});

// Story 7.1 DEV extension (test-design-story-7-1 §7.1-UNIT-002 rows T-Q1, T-Q2,
// T-Q4–T-Q7 — the DEV leaf's planned cases over the SAME shared spine; the
// queue is NOT the store's FIFO `writeQueue` and meta bookkeeping NEVER rides
// the FIFO). Gates ride deferred port steps so every interleaving is
// deterministic; the corpus mutates BETWEEN enqueue and run to prove the
// run-time-read discipline (never a payload captured at enqueue).

import { serializeSnapshot } from "./serializer.ts";

type Deferred = { promise: Promise<void>; release: () => void };

function makeDeferred(): Deferred {
	let release!: () => void;
	const promise = new Promise<void>((res) => {
		release = res;
	});
	return { promise, release };
}

type GatedHarness = {
	ports: SnapshotWritePorts;
	dir: string;
	metaSets: Array<{ key: string; value: string }>;
	metaCalls: string[];
	writes: Array<{ name: string; content: string }>;
	readEntriesCalls: number;
	/** H1/F018 — resolves once `target` run-time reads have been ENTERED (the
	 *  read boundary latch; the count assert that follows is the stage pin). */
	untilReadCalls: (target: number) => Promise<void>;
	/** H1/F018 — resolves once `target` temp writes have been ENTERED (the
	 *  write boundary latch — fired BEFORE the write gate/fault, so a held
	 *  run's mid-write window is provably reached). */
	untilWrites: (target: number) => Promise<void>;
	readGate: Deferred | null;
	writeGate: Deferred | null;
	writeFault: Error | null;
	deleteFaultOnce: Error | null;
	renameFaultOnce: Error | null;
	clockFaultOnce: Error | null;
	renames: Array<{ from: string; to: string }>;
	setCorpus: (entries: string[]) => void;
	releaseRead: () => void;
	releaseWrite: () => void;
};

async function makeGatedHarness(): Promise<GatedHarness> {
	const dir = await mkdtemp(join(tmpdir(), "fd-backup-queue-dev-"));
	let corpus: string[] = ["entry-one"];
	let run = 0;
	// H1/F018 — stage-boundary latches: event-driven waiters fired at the
	// harness's own read/write entry points (never a timer).
	const readWaiters: Array<{ target: number; resolve: () => void }> = [];
	const writeWaiters: Array<{ target: number; resolve: () => void }> = [];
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
	const h: GatedHarness = {
		dir,
		metaSets: [],
		metaCalls: [],
		writes: [],
		readEntriesCalls: 0,
		untilReadCalls: (target: number) =>
			h.readEntriesCalls >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						readWaiters.push({ target, resolve });
					}),
		untilWrites: (target: number) =>
			h.writes.length >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						writeWaiters.push({ target, resolve });
					}),
		readGate: null,
		writeGate: null,
		writeFault: null,
		deleteFaultOnce: null,
		renameFaultOnce: null,
		clockFaultOnce: null,
		renames: [],
		setCorpus(entries) {
			corpus = entries;
		},
		releaseRead() {
			h.readGate?.release();
		},
		releaseWrite() {
			h.writeGate?.release();
		},
		ports: null as unknown as SnapshotWritePorts,
	};
	const filePort: FileSystemPort = {
		async write(name, content) {
			h.writes.push({ name, content });
			// H1/F018: the write-boundary stage signal — fired BEFORE the
			// fault/gate so the held mid-write window is provably reached.
			fireTargetWaiters(writeWaiters, () => h.writes.length);
			if (h.writeFault) {
				// Torn-write simulation: partial bytes land, THEN the fault.
				await writeFile(join(dir, name), content.slice(0, 4), "utf8");
				throw h.writeFault;
			}
			if (h.writeGate) {
				// The gate stays REACHABLE after consumption (a resolved promise awaits
				// instantly), so releaseWrite() can never miss it.
				await h.writeGate.promise;
			}
			await writeFile(join(dir, name), content, "utf8");
		},
		async read(name) {
			return await readFile(join(dir, name), "utf8");
		},
		async delete(name) {
			if (h.deleteFaultOnce) {
				const fault = h.deleteFaultOnce;
				h.deleteFaultOnce = null;
				throw fault;
			}
			await rm(join(dir, name), { force: true });
		},
		async exists(name) {
			const names = await readdir(dir);
			return names.includes(name);
		},
		async rename(fromName, toName) {
			if (h.renameFaultOnce) {
				const fault = h.renameFaultOnce;
				h.renameFaultOnce = null;
				throw fault;
			}
			h.renames.push({ from: fromName, to: toName });
			await rename(join(dir, fromName), join(dir, toName));
		},
	};
	const metaRows = new Map<string, string>();
	const meta: MetaBookkeepingPort = {
		async set(key, value) {
			h.metaSets.push({ key, value });
			h.metaCalls.push(`set:${key}`);
			metaRows.set(key, value);
		},
		async get(key) {
			h.metaCalls.push(`get:${key}`);
			return metaRows.get(key) ?? null;
		},
	};
	h.ports = {
		readEntries: async () => {
			h.readEntriesCalls += 1;
			// H1/F018: the read-boundary stage signal.
			fireTargetWaiters(readWaiters, () => h.readEntriesCalls);
			if (h.readGate) {
				// The gate stays REACHABLE after consumption (see the write gate).
				await h.readGate.promise;
			}
			return [...corpus];
		},
		serialize: (entries, exportedAt) => JSON.stringify({ entries, exportedAt }),
		filePort,
		meta,
		clock: () => {
			if (h.clockFaultOnce) {
				// The clock seam sits OUTSIDE every pipeline try/catch, so a throwing
				// clock is the injected fatal process-death shape THROUGH the queue
				// (every other port failure resolves to a failed result, never throws).
				const fault = h.clockFaultOnce;
				h.clockFaultOnce = null;
				throw fault;
			}
			run += 1;
			return `2026-09-20T12:0${run}:00.000Z`;
		},
	};
	return h;
}

/**
 * H1/F018 — ONE fixed macrotask boundary: Node drains the ENTIRE microtask
 * queue before any setImmediate callback runs, so every microtask cascade
 * born before this await (an enqueue's slot decision and a potential start
 * of a regressed second run) is provably complete when it resolves. Used
 * ONLY for the negative mid-flight sits where the correct world fires NO
 * observable event (T-Q coalescing negatives); every positive stage is a
 * gated port entry LATCH above, never a timer.
 */
const drainOne = (): Promise<void> => new Promise<void>((resolve) => setImmediate(resolve));

const REQUEST = { folderReference: WELL_FORMED_REFERENCE };

describe("Story 7.1 snapshot-writer queue acceptance (7.1-UNIT-002 DEV rows)", () => {
	test("7.1-UNIT-002 TQ1-1 [P0] idle → run on the first request; only ONE run may exist (the second request queues, never runs concurrently)", async () => {
		const h = await makeGatedHarness();
		h.writeGate = makeDeferred();
		try {
			const queue = createSnapshotWriterQueue(h.ports);
			const first = queue.enqueue(REQUEST);
			// H1/F018 — the read boundary: the first request's run has entered
			// the read seam (observed, never a timer).
			await h.untilReadCalls(1);
			// The first request STARTED the run (the run-time read happened).
			assert.equal(h.readEntriesCalls, 1, "idle → run on the first request");
			// A second request while the writer runs NEVER starts a second run.
			const second = queue.enqueue(REQUEST);
			// H1/F018 — the coalescing NEGATIVE: one fixed macrotask boundary
			// proves the whole enqueue cascade (and any regressed concurrent
			// run's read) has settled — the still-1 assert below cannot race.
			await drainOne();
			assert.equal(h.readEntriesCalls, 1, "only one run may exist — the request queued");
			h.releaseWrite();
			const committedFirst = await first;
			assert.deepEqual(committedFirst, {
				status: "committed",
				timestamp: "2026-09-20T12:01:00.000Z",
			});
			const committedSecond = await second;
			assert.deepEqual(committedSecond, {
				status: "committed",
				timestamp: "2026-09-20T12:02:00.000Z",
			});
			assert.equal(h.readEntriesCalls, 2, "the queued follow-up ran after the first completed");
		} finally {
			await rm(h.dir, { recursive: true, force: true });
		}
	});

	test("7.1-UNIT-002 TQ2-1 [P0] the DB is read AT RUN TIME (never a payload captured at enqueue) → serialized → temp file in the granted folder; meta untouched during the temp write", async () => {
		const h = await makeGatedHarness();
		h.readGate = makeDeferred();
		h.writeGate = makeDeferred();
		try {
			const queue = createSnapshotWriterQueue(h.ports);
			const pending = queue.enqueue(REQUEST);
			// H1/F018 — the read boundary (held at the read gate).
			await h.untilReadCalls(1);
			assert.equal(h.readEntriesCalls, 1, "the run consults the read seam when it RUNS");
			// The store state CHANGES after enqueue; the run must see the LATEST.
			h.setCorpus(["fresh-post-enqueue-entry"]);
			h.releaseRead();
			// H1/F018 — the write boundary: the run has entered the temp write
			// (held at the write gate) — the payload/meta asserts observe a
			// provably mid-write window.
			await h.untilWrites(1);
			// The temp write holds (gated): the serialized payload is observable and
			// meta is UNTOUCHED during the temp-write window.
			assert.equal(h.writes.length, 1);
			assert.equal(h.writes[0]?.name, SNAPSHOT_TEMP_FILE_NAME);
			assert.ok(
				h.writes[0]?.content.includes("fresh-post-enqueue-entry"),
				"the serialization used the RUN-TIME read — never an enqueue-captured payload",
			);
			assert.deepEqual(h.metaSets, [], "meta is untouched during the temp write");
			h.releaseWrite();
			const outcome = await pending;
			assert.deepEqual(outcome, { status: "committed", timestamp: "2026-09-20T12:01:00.000Z" });
			const final = await readFile(join(h.dir, SNAPSHOT_FINAL_FILE_NAME), "utf8");
			assert.ok(final.includes("fresh-post-enqueue-entry"));
		} finally {
			await rm(h.dir, { recursive: true, force: true });
		}
	});

	test("7.1-UNIT-002 TQ2-2 [P0] the serialized JSON is the 7.1-UNIT-005 envelope contract", async () => {
		const h = await makeGatedHarness();
		h.ports = { ...h.ports, serialize: serializeSnapshot };
		try {
			const queue = createSnapshotWriterQueue(h.ports);
			const outcome = await queue.enqueue(REQUEST);
			assert.deepEqual(outcome, { status: "committed", timestamp: "2026-09-20T12:01:00.000Z" });
			const payload = JSON.parse(
				await readFile(join(h.dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
			) as Record<string, unknown>;
			assert.deepEqual(Object.keys(payload), [
				"format",
				"version",
				"exportedAt",
				"entryCount",
				"entries",
				"meta",
			]);
			assert.equal(payload.format, "forgetfuldrinker-backup");
			assert.equal(payload.version, 1);
			assert.equal(payload.exportedAt, "2026-09-20T12:01:00.000Z");
			assert.equal(payload.entryCount, 1);
			assert.deepEqual(payload.entries, ["entry-one"]);
			assert.deepEqual(payload.meta, {});
		} finally {
			await rm(h.dir, { recursive: true, force: true });
		}
	});

	test("7.1-UNIT-002 TQ4-1 [P0] committed → meta upserts ride the injected StoreRuntime.meta port DIRECTLY (never the FIFO writeQueue); the timestamp is refreshed ONLY on a real committed write", async () => {
		const h = await makeGatedHarness();
		h.writeGate = makeDeferred();
		try {
			const queue = createSnapshotWriterQueue(h.ports);
			const pending = queue.enqueue(REQUEST);
			// H1/F018 — the write boundary: the run is provably mid-write (held
			// at the gate) when the zero-meta assert observes the window.
			await h.untilWrites(1);
			// Before the commit: ZERO meta writes (a length check — deepEqual against
			// the empty literal narrows the array type for the later reads).
			assert.equal(h.metaSets.length, 0);
			h.releaseWrite();
			const outcome = await pending;
			assert.equal(outcome.status, "committed");
			// The setup path's bookkeeping rows, in the REMEDIATION WAVE 1 pipeline
			// order (re-pinned with the recorded tradeoff — the timestamp LAST so
			// the reference+timestamp-without-flag State B window is structurally
			// impossible): folder reference, then the configured flag, then the
			// timestamp.
			assert.deepEqual(
				h.metaSets.map((row) => row.key),
				["backup_folder_reference", "backup_auto_configured", "backup_last_timestamp"],
			);
			assert.equal(h.metaSets[1]?.value, "1");
			assert.equal(h.metaSets[2]?.value, "2026-09-20T12:01:00.000Z");
			// AD-R1-TIME-1: one same-key readback acknowledges each put before
			// the next field; timestamp remains last. The legacy port is injected raw.
			assert.deepEqual(h.metaCalls, [
				"set:backup_folder_reference",
				"get:backup_folder_reference",
				"set:backup_auto_configured",
				"get:backup_auto_configured",
				"set:backup_last_timestamp",
				"get:backup_last_timestamp",
			]);
			// The timestamp value is the COMMITTED run's clock value — never invented.
			assert.deepEqual(h.renames, [
				{ from: SNAPSHOT_TEMP_FILE_NAME, to: SNAPSHOT_FINAL_FILE_NAME },
			]);
		} finally {
			await rm(h.dir, { recursive: true, force: true });
		}
	});

	test("7.1-UNIT-002 TQ5-1 [P0] failure at the temp-write boundary (the row-5 pre-commit windows these arms cover — remediation wave 1 title tightened to the actual arms; the post-rename bookkeeping windows ride the recorded crash-window exception) → failed-cleanup: temp deleted best-effort (a failed cleanup never masks the original error), snapshot ABSENT (never partial), timestamp NOT refreshed, NO configured flag on the setup path", async () => {
		// (a) The temp write fails after a torn partial payload: best-effort
		// cleanup removes the temp; the previous snapshot survives; no meta writes.
		const h = await makeGatedHarness();
		h.writeFault = new Error("injected write fault (torn partial payload)");
		try {
			// Seed the previous snapshot directly.
			await writeFile(join(h.dir, SNAPSHOT_FINAL_FILE_NAME), "previous-snapshot", "utf8");
			const queue = createSnapshotWriterQueue(h.ports);
			const outcome = await queue.enqueue(REQUEST);
			assert.deepEqual(outcome, {
				status: "failed",
				failedStep: "temp-write",
				cause: "injected write fault (torn partial payload)",
			});
			assert.deepEqual(await readdir(h.dir), [SNAPSHOT_FINAL_FILE_NAME]);
			assert.equal(
				await readFile(join(h.dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
				"previous-snapshot",
			);
			assert.deepEqual(h.metaSets, [], "no timestamp refresh, no configured flag on failure");
		} finally {
			await rm(h.dir, { recursive: true, force: true });
		}
		// (b) The CLEANUP itself fails: the original error is never masked.
		const h2 = await makeGatedHarness();
		h2.writeFault = new Error("injected write fault");
		h2.deleteFaultOnce = new Error("injected cleanup fault");
		try {
			const queue = createSnapshotWriterQueue(h2.ports);
			const outcome = await queue.enqueue(REQUEST);
			assert.deepEqual(outcome, {
				status: "failed",
				failedStep: "temp-write",
				cause: "injected write fault",
			});
			assert.deepEqual(h2.metaSets, []);
		} finally {
			await rm(h2.dir, { recursive: true, force: true });
		}
	});

	test("7.1-UNIT-002 TQ6-1 [P0] busy → exactly ONE queued follow-up; a request arriving while one is already queued COALESCES into it (dropped — the queued job reads latest); the ≤1 bound asserted", async () => {
		const h = await makeGatedHarness();
		h.writeGate = makeDeferred();
		try {
			const queue = createSnapshotWriterQueue(h.ports);
			const first = queue.enqueue(REQUEST);
			// H1/F018 — the read boundary: run 1 is provably in flight.
			await h.untilReadCalls(1);
			const second = queue.enqueue(REQUEST); // → the ONE queued follow-up
			const third = queue.enqueue(REQUEST); // → COALESCES into the queued slot
			h.setCorpus(["latest-post-enqueue-entry"]);
			h.releaseWrite();
			const committedFirst = await first;
			assert.deepEqual(committedFirst, {
				status: "committed",
				timestamp: "2026-09-20T12:01:00.000Z",
			});
			const committedSecond = await second;
			const committedThird = await third;
			// Both waiting callers settle with the QUEUED run's outcome.
			assert.deepEqual(committedSecond, {
				status: "committed",
				timestamp: "2026-09-20T12:02:00.000Z",
			});
			assert.deepEqual(committedThird, committedSecond);
			// ≤1 bound: exactly TWO runs total (the coalesced request caused NO run).
			assert.equal(h.readEntriesCalls, 2);
			assert.equal(h.renames.length, 2);
			// The queued job read the LATEST store state at ITS run time.
			const final = await readFile(join(h.dir, SNAPSHOT_FINAL_FILE_NAME), "utf8");
			assert.ok(
				final.includes("latest-post-enqueue-entry"),
				"the queued run serialized the post-enqueue store state",
			);
		} finally {
			await rm(h.dir, { recursive: true, force: true });
		}
	});

	test("7.1-UNIT-002 TQ7-1 [P0] the queued job runs FIFO after completion (committed OR failed-cleanup) and RE-READS the DB at run time (post-enqueue store state reflected)", async () => {
		const h = await makeGatedHarness();
		h.writeGate = makeDeferred();
		h.renameFaultOnce = new Error("injected rename fault");
		try {
			const queue = createSnapshotWriterQueue(h.ports);
			const first = queue.enqueue(REQUEST);
			// H1/F018 — the read boundary: run 1 is provably in flight.
			await h.untilReadCalls(1);
			const second = queue.enqueue(REQUEST);
			h.setCorpus(["post-enqueue-state-entry"]);
			h.releaseWrite();
			// Run 1 lands on failed-cleanup at the rename (the fault fires once).
			const failedFirst = await first;
			assert.deepEqual(failedFirst, {
				status: "failed",
				failedStep: "rename",
				cause: "injected rename fault",
			});
			// The queued follow-up ran FIFO and RE-READ the store at ITS run time.
			const committedSecond = await second;
			assert.deepEqual(committedSecond, {
				status: "committed",
				timestamp: "2026-09-20T12:02:00.000Z",
			});
			assert.equal(h.readEntriesCalls, 2);
			const final = await readFile(join(h.dir, SNAPSHOT_FINAL_FILE_NAME), "utf8");
			assert.ok(
				final.includes("post-enqueue-state-entry"),
				"the queued run serialized the post-enqueue store state",
			);
			assert.deepEqual(
				h.metaSets.map((row) => row.key),
				["backup_folder_reference", "backup_auto_configured", "backup_last_timestamp"],
				"only the COMMITTED queued run refreshed the bookkeeping (the failed run refreshed nothing); wave-1 order: reference, flag, timestamp",
			);
		} finally {
			await rm(h.dir, { recursive: true, force: true });
		}
	});

	test("Story 7.1 DEV gap: a pipeline THROW (the fatal process-death shape) rejects EVERY waiting caller with the ORIGINAL error — the queued caller AND the coalesced caller (the rejecter fan-out) — and the queue still advances so the follow-up is never stranded", async () => {
		const h = await makeGatedHarness();
		h.writeGate = makeDeferred();
		const pending: Promise<unknown>[] = [];
		try {
			const queue = createSnapshotWriterQueue(h.ports);
			const first = queue.enqueue(REQUEST);
			pending.push(first);
			// H1/F018 — the read boundary: run 1 is provably in flight.
			await h.untilReadCalls(1);
			await h.untilWrites(1);
			const second = queue.enqueue(REQUEST); // → the ONE queued follow-up
			const third = queue.enqueue(REQUEST); // → COALESCES into the queued slot
			pending.push(second, third);
			// Arm the fatal shape BEFORE the queued run starts: run 1's clock already
			// fired (run 1 is gated at the temp write), so the fault lands on the
			// queued run's clock call — a THROW, not a failed result.
			h.clockFaultOnce = new Error("injected fatal clock fault");
			// Attach rejection observers BEFORE releasing the gate: the queued run's
			// throw must be observed by this test, never surface as an unhandled
			// rejection while microtasks drain.
			const observedFirst = first.then(
				(value) => ({ ok: true as const, value }),
				(error) => ({ ok: false as const, error }),
			);
			const observedSecond = second.then(
				(value) => ({ ok: true as const, value }),
				(error) => ({ ok: false as const, error }),
			);
			const observedThird = third.then(
				(value) => ({ ok: true as const, value }),
				(error) => ({ ok: false as const, error }),
			);
			h.releaseWrite();
			const firstOutcome = await observedFirst;
			assert.deepEqual(firstOutcome, {
				ok: true,
				value: { status: "committed", timestamp: "2026-09-20T12:01:00.000Z" },
			});
			// The queued run threw: BOTH waiting callers reject with the ORIGINAL
			// error — the queued slot's caller AND the coalesced caller (the rejecter
			// fan-out; a resolved failure would never reach this branch).
			const secondOutcome = await observedSecond;
			assert.equal(secondOutcome.ok, false, "the queued run's caller rejects");
			assert.ok(
				secondOutcome.ok === false &&
					secondOutcome.error instanceof Error &&
					secondOutcome.error.message === "injected fatal clock fault",
				"the queued caller rejects with the ORIGINAL thrown error",
			);
			const thirdOutcome = await observedThird;
			assert.equal(thirdOutcome.ok, false, "the COALESCED caller rejects");
			assert.ok(
				thirdOutcome.ok === false &&
					thirdOutcome.error instanceof Error &&
					thirdOutcome.error.message === "injected fatal clock fault",
				"the coalesced caller rejects with the SAME original error",
			);
			// The queue advanced past the throw (never stranded): the next request
			// RUNS and commits normally.
			const fourth = queue.enqueue(REQUEST);
			pending.push(fourth);
			const committedFourth = await fourth;
			assert.deepEqual(committedFourth, {
				status: "committed",
				timestamp: "2026-09-20T12:02:00.000Z",
			});
			// Exactly THREE runs total: run 1 (committed), the thrown queued run, and
			// the post-throw run — the coalesced request never caused its own run.
			assert.equal(h.readEntriesCalls, 3);
			assert.deepEqual(h.renames.length, 2);
		} finally {
			h.releaseRead();
			h.releaseWrite();
			await Promise.allSettled(pending);
			await rm(h.dir, { recursive: true, force: true });
		}
	});
});

describe("Story 7.1 remediation wave 1 — the process-level snapshot-writer runtime (queue-singleton-concurrency: the findings' two-instance probe becomes the global-singleton proof)", () => {
	test("7.1-W1-RQ1 [P0] getSnapshotWriterRuntime() is THE one process-level writer: repeated access returns the same instance, and two setup flows enqueuing into it can never run two pipelines concurrently — the second flow waits for the first's pipeline to fully settle before its own ops begin (global T-Q1)", async () => {
		setSnapshotWriterRuntime(null); // the test-lane reset seam (setStoreRuntime precedent)
		try {
			const first = getSnapshotWriterRuntime();
			const second = getSnapshotWriterRuntime();
			assert.equal(first, second, "the runtime accessor returns THE one instance");
			assert.notEqual(first, undefined);

			const dir = await mkdtemp(join(tmpdir(), "fd-backup-runtime-"));
			const ops: Array<{ flow: string; op: string }> = [];
			const metaSets: Array<{ flow: string; key: string }> = [];
			const metaRows = new Map<string, string>();
			const makeFlowPorts = (flow: string): SnapshotWritePorts => {
				const filePort: FileSystemPort = {
					async write(name, content) {
						ops.push({ flow, op: `write:${name}` });
						await writeFile(join(dir, name), content, "utf8");
					},
					async read(name) {
						ops.push({ flow, op: `read:${name}` });
						return await readFile(join(dir, name), "utf8");
					},
					async delete(name) {
						ops.push({ flow, op: `delete:${name}` });
						await rm(join(dir, name), { force: true });
					},
					async exists(name) {
						ops.push({ flow, op: `exists:${name}` });
						const names = await readdir(dir);
						return names.includes(name);
					},
					async rename(fromName, toName) {
						ops.push({ flow, op: `rename:${fromName}->${toName}` });
						await rename(join(dir, fromName), join(dir, toName));
					},
				};
				return {
					readEntries: async () => {
						ops.push({ flow, op: "read-entries" });
						return [`entry-${flow.toLowerCase()}`];
					},
					serialize: (entries, exportedAt) => JSON.stringify({ entries, exportedAt }),
					filePort,
					meta: {
						async set(key, value) {
							metaSets.push({ flow, key });
							metaRows.set(key, value);
						},
						async get(key) {
							return metaRows.get(key) ?? null;
						},
					},
					clock: () => CLOCK_VALUE,
				};
			};
			try {
				const runtime = getSnapshotWriterRuntime();
				// Flow A's pipeline is held mid-run at its temp write (the staggered
				// gate from the findings' two-instance probe — now proving the
				// singleton PREVENTS the interleave instead of demonstrating it).
				const gateA = makeDeferred();
				// H1/F018 — flow A's local write-boundary latch: the mid-pipeline
				// stage is observed at the gated write ENTRY, never by a timer.
				let signalAReachedWrite: () => void = () => undefined;
				const aReachedWrite = new Promise<void>((resolve) => {
					signalAReachedWrite = resolve;
				});
				const portsA = makeFlowPorts("A");
				const gatedWrite = portsA.filePort.write;
				portsA.filePort.write = async (name, content) => {
					signalAReachedWrite();
					await gateA.promise; // stays reachable after release (the DEV-harness rule)
					await gatedWrite(name, content);
				};
				const flowA = runtime.enqueue(portsA, { folderReference: WELL_FORMED_REFERENCE });
				await aReachedWrite;
				// Flow B — a SECOND beginSetup flow with its OWN ports (its own picked
				// folder binding, exactly the re-entry shape) — lands while A is
				// mid-pipeline. The shared runtime must NOT start a second pipeline.
				const flowB = runtime.enqueue(makeFlowPorts("B"), {
					folderReference: WELL_FORMED_REFERENCE,
				});
				// H1/F018 — the singleton NEGATIVE: one fixed macrotask boundary
				// proves flow B's enqueue cascade (and any regressed concurrent
				// pipeline's first op) has settled — the zero-B-ops assert cannot
				// race. Correct world: no observable event fires, by design.
				await drainOne();
				assert.deepEqual(
					ops.filter((entry) => entry.flow === "B"),
					[],
					"flow B wrote nothing while flow A's pipeline is in flight — one pipeline, globally",
				);
				// Release A; both flows settle FIFO (B rides the queued follow-up).
				gateA.release();
				const committedA = await flowA;
				const committedB = await flowB;
				assert.equal(committedA.status, "committed");
				assert.equal(committedB.status, "committed");
				// The op-log proves NO interleaving ever happened: every A op precedes
				// every B op (the two-instance interleave from the findings is
				// structurally impossible through the shared runtime).
				const flowOf = ops.map((entry) => entry.flow);
				const firstB = flowOf.indexOf("B");
				assert.ok(firstB >= 0, "flow B eventually ran (the queued follow-up)");
				assert.equal(
					flowOf.slice(0, firstB).includes("B"),
					false,
					"zero B ops before A's pipeline fully settled",
				);
				assert.equal(
					flowOf.slice(firstB).includes("A"),
					false,
					"zero A ops once B's pipeline began",
				);
				// The final file is a COMPLETE committed serialization (never torn).
				const finalText = await readFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), "utf8");
				assert.deepEqual(JSON.parse(finalText), {
					entries: ["entry-b"],
					exportedAt: CLOCK_VALUE,
				});
			} finally {
				await rm(dir, { recursive: true, force: true });
			}
		} finally {
			setSnapshotWriterRuntime(null); // never leak the test instance across suites
		}
	});
});
