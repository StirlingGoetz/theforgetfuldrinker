// Real-save automation: eligibility reads persisted meta at the event, then
// enqueues into the process-level writer with runtime reads and ports per request.
// Entries reads retain their existing store FIFO job; record-flag reads stay direct.
// Journal and bookkeeping reads/writes use marked FIFO meta wrappers exactly once.
// Failure stays silent and is retried only on the next real save; saves never wait.
// The persisted-reference port exposes bindSnapshot so a job resolves its folder
// once at execution, then uses that immutable grant throughout provider work.
// Native platform resolution remains deferred; no UI, telemetry or store binding
// is loaded statically by this adapter.

import {
	BACKUP_META_KEY_AUTO_CONFIGURED,
	BACKUP_META_KEY_FOLDER_REFERENCE,
	type SnapshotWritePorts,
	type SnapshotWriteResult,
} from "./atomicity.ts";
import { decideAutoSnapshotEligibility } from "./auto-backup-decisions.ts";
import {
	type FileSystemPort,
	isWellFormedFolderReference,
	type MetaBookkeepingPort,
} from "./ports.ts";
import { serializeReplacementMeta } from "./replacement-context.ts";
import { getSnapshotWriterRuntime } from "./writer-runtime.ts";

/** The enqueue adapter the composition roots hand to the real-save hooks. */
export interface AutoSnapshotEnqueuer {
	/** The real-save hook handler: eligibility read AT the event → enqueue. */
	onRealSave(): void;
	/**
	 * Story delete-logged-pour (founder decision A, 2026-11-06): the
	 * record-mutation hook — a committed destructive entry DELETE re-arms the
	 * SAME eligibility-gated timestamp-only enqueue, so the deleted pour
	 * leaves the next snapshot (restore never resurrects it). Identical
	 * silence family: a failure is observed + counted on the BACKUP side and
	 * never surfaced (FR-43); the retry is the next record mutation's
	 * re-entry. NEVER the real-save event — a delete is not a save, and the
	 * exactly-once-per-committed-SAVE contract holds untouched.
	 */
	onRecordMutation(): void;
	/** Silent backup-side counter: failed results + rejected enqueues (FR-43). */
	enqueueFailureCount(): number;
}

/**
 * The store's single-writer FIFO seam shape, declared STRUCTURALLY so the
 * engine core never imports a store module (7.1-STAT-001 ST1-2 purity fence):
 * the composition root binds THE `StoreRuntime.writeQueue` instance from
 * `writer.ts`, and structural typing makes that instance assignable here
 * without an import. The adapter dispatches the snapshot's run-time read and
 * the bookkeeping upserts through that one instance (never a second queue).
 */
export interface SnapshotFifoQueue {
	enqueue<T>(job: () => Promise<T>): Promise<T>;
}

/** The adapter's injected runtime seams (bound by the composition root). */
export interface AutoSnapshotEnqueuerOptions {
	/** The `StoreRuntime.meta` direct-PK seam (eligibility reads + bookkeeping). */
	meta: MetaBookkeepingPort;
	/** The dedicated snapshot entry read seam — consulted AT RUN TIME only. */
	readEntries: () => Promise<readonly unknown[]>;
	/** The run-time record-owned meta reader for the snapshot envelope. */
	readRecordMeta: () => Promise<Record<string, string>>;
	/** The locked 7.1 deterministic serializer. */
	serialize: (
		entries: readonly unknown[],
		exportedAt: string,
		recordMeta?: Record<string, string>,
	) => string;
	/**
	 * THE store runtime's single-writer FIFO queue (the 2.3/3.9/4.8 save seam's
	 * own instance — never a second queue). Remediation wave 1: the queued
	 * snapshot run's DB read and the engine's bookkeeping upserts are dispatched
	 * through it as FIFO jobs, so they never execute inside an open save
	 * transaction on the shared connection (the R2 run-time-truth property).
	 */
	writeQueue: SnapshotFifoQueue;
	/** The folder file port (the persisted-reference binding in production). */
	filePort: FileSystemPort;
	/** The ISO 8601 UTC clock (the engine's exportedAt + bookkeeping value). */
	clock: () => string;
	/** Optional silent observer for every counted backup-side failure. */
	onEnqueueFailure?: (error: unknown) => void;
}

export function createAutoSnapshotEnqueuer(
	options: AutoSnapshotEnqueuerOptions,
): AutoSnapshotEnqueuer {
	const {
		meta,
		readEntries,
		readRecordMeta,
		serialize,
		filePort,
		clock,
		writeQueue,
		onEnqueueFailure,
	} = options;
	let enqueueFailures = 0;
	// Remediation wave 1 — the FIFO serialization seams. The queued snapshot
	// run reads the DB at ITS execution time THROUGH the store's FIFO: the read
	// job dispatches only after every earlier job (any open save transaction's
	// BEGIN→INSERT→COMMIT window included) has settled, so the run can never
	// observe uncommitted rows and a mid-window ROLLBACK can never leak a
	// phantom row into a committed backup. The engine's bookkeeping upserts
	// join the same serialization (the conservative sibling fix): each upsert
	// stays a direct-PK single-statement write, but its DISPATCH is a FIFO job,
	// so a concurrent transaction's rollback can never erase the timestamp.
	// Eligibility reads stay AT THE EVENT and direct: they run post-commit of
	// the save that fired them, and entry-save transactions never touch the
	// backup meta keys, so an event-time read interleaved with a LATER save's
	// transaction observes identical values either way.
	const queuedReadEntries = async (): Promise<readonly unknown[]> =>
		await writeQueue.enqueue(() => readEntries());
	const serializedMeta = serializeReplacementMeta(meta, writeQueue);
	const recordFailure = (failure: unknown): void => {
		enqueueFailures += 1;
		try {
			onEnqueueFailure?.(failure);
		} catch {
			// An observer's own fault never escapes the silent channel.
		}
	};
	const run = async (): Promise<void> => {
		// Eligibility is read AT THE EVENT from persisted truth — folder
		// reference first, then the configured sentinel (a read failure at
		// either key is the honest silent no-enqueue arm, NOT an enqueue
		// failure). Never module memory: every event re-reads.
		let referenceText: string | null;
		try {
			referenceText = await meta.get(BACKUP_META_KEY_FOLDER_REFERENCE);
		} catch {
			return;
		}
		if (referenceText === null) return;
		let autoConfigured: string | null;
		try {
			autoConfigured = await meta.get(BACKUP_META_KEY_AUTO_CONFIGURED);
		} catch {
			return;
		}
		if (!decideAutoSnapshotEligibility({ autoConfigured, folderReferenceText: referenceText })) {
			return;
		}
		// Ports bound PER ENQUEUE from the live runtime; the request is the
		// timestamp-only bookkeeping shape (the setup path owns reference/flag).
		// The read and the meta port are the FIFO-dispatched wrappers above —
		// the run-time read and the bookkeeping upserts serialize against open
		// save transactions (remediation wave 1).
		const ports: SnapshotWritePorts = {
			readEntries: queuedReadEntries,
			serialize,
			filePort,
			meta: serializedMeta,
			clock,
			readRecordMeta,
		};
		try {
			const result: SnapshotWriteResult = await getSnapshotWriterRuntime().enqueue(ports, {
				folderReference: null,
			});
			if (result.status === "failed") recordFailure(result);
		} catch (error) {
			// A rejected enqueue (the fatal process-death shape) is observed and
			// counted silently on the BACKUP side — never the save's error
			// channel, never a user surface (FR-43).
			recordFailure(error);
		}
	};
	return {
		onRealSave(): void {
			// Fire-and-forget both ways: the save path never awaits the enqueue
			// or the snapshot result, and the adapter's own fault never escapes.
			void run().catch(() => undefined);
		},
		onRecordMutation(): void {
			// The delete hook rides the SAME fire-and-forget run: the delete
			// path never awaits the enqueue, and a failure is counted silently
			// (the run()'s own recordFailure + the catch below).
			void run().catch(() => undefined);
		},
		enqueueFailureCount(): number {
			return enqueueFailures;
		},
	};
}

/**
 * The production folder file port: resolves the CURRENT persisted folder
 * reference per operation (the same run-time-truth discipline the entry read
 * rides) and binds the engine's `FileSystemPort` over it. A vanished or
 * malformed persisted reference fails the operation honestly — the pipeline's
 * failed arm, silent, snapshot absent, timestamp untouched (R3).
 */
export function createPersistedReferenceFilePort(meta: MetaBookkeepingPort): FileSystemPort {
	const resolvePort = async (): Promise<FileSystemPort> => {
		const text = await meta.get(BACKUP_META_KEY_FOLDER_REFERENCE);
		let parsed: unknown = null;
		if (typeof text === "string") {
			try {
				parsed = JSON.parse(text) as unknown;
			} catch {
				parsed = null;
			}
		}
		if (!isWellFormedFolderReference(parsed)) {
			throw new Error("auto-snapshot: no well-formed persisted backup folder reference");
		}
		// Deferred value resolution (the connection.ts idiom): platform.ts is
		// the ONE production expo-file-system binding and loads only when a run
		// actually needs the folder — never at module load, never in the
		// plain-node or render lanes.
		const { createFolderFilePort } = await import("./platform.ts");
		return createFolderFilePort(parsed);
	};
	return {
		bindSnapshot: resolvePort,
		async write(name: string, content: string): Promise<void> {
			return await (await resolvePort()).write(name, content);
		},
		async read(name: string): Promise<string> {
			return await (await resolvePort()).read(name);
		},
		async delete(name: string): Promise<void> {
			await (await resolvePort()).delete(name);
		},
		async exists(name: string): Promise<boolean> {
			return await (await resolvePort()).exists(name);
		},
		async rename(fromName: string, toName: string): Promise<void> {
			await (await resolvePort()).rename(fromName, toName);
		},
	};
}
