// Story 7.2 (FR-42/FR-43) — the post-save automation glue: the enqueue adapter
// (the 4.8/3.9 real-save emission seams' FIRST consumer) plus the persisted-
// reference file port. Consume, never fork: the adapter enqueues into THE
// process-level snapshot-writer instance from `writer-runtime.ts` with ports
// bound PER ENQUEUE from the live runtime — never a per-save queue factory
// (the T-Q1 one-writer invariant is global; the consumption shape is pinned by
// 7.2-UNIT-002 G01-6 and 7.2-STAT-001 ST1-1).
//
// Contract (the story's R1–R4 mapping rows):
//   - The handler reads eligibility from persisted meta AT THE EVENT (one
//     `meta.get` per key, folder reference first, then the configured
//     sentinel), decides through the pure module, and enqueues ONLY when
//     eligible. Absent/unconfigured/stray/malformed or a meta READ failure
//     resolves to the silent no-enqueue arm — honest State A semantics, never
//     an enqueue failure, never fabricated eligibility, never module memory.
//   - The queued pipeline reads the DB AT ITS OWN RUN TIME through the
//     injected `readEntries` seam (the dedicated backup read seam bound by the
//     composition root) — the adapter carries NO entry payload, NO serialized
//     bytes, and NO folder reference snapshot.
//   - REMEDIATION WAVE 1 (the R2/T-Q7 run-time-truth property, review finding
//     `snapshot-read-interleaves-fifo-transaction`): the queued run's DB read
//     AND the engine's bookkeeping upserts are DISPATCHED THROUGH the store's
//     FIFO `writeQueue` as queued jobs, so they execute only after every
//     earlier job — including an open save transaction's BEGIN→INSERT→COMMIT
//     window — has settled. A snapshot read can never run mid-transaction (a
//     mid-window ROLLBACK can never leak a phantom never-committed row into a
//     committed backup file), and the timestamp upsert can never join an open
//     transaction (a rollback can never erase it). FIFO dispatch = dequeue
//     time = post-commit of any earlier transaction; the job still READS at
//     its own execution time (T-Q7 semantics unchanged — the read is queued,
//     never captured at enqueue). The upserts remain direct-PK single-statement
//     writes on `StoreRuntime.meta`; only their DISPATCH rides the FIFO. The
//     timestamp request is still the timestamp-only shape (`folderReference:
//     null`): the setup path (7.1) owns writing the folder reference and the
//     configured flag; the automation re-arms ONLY the engine's committed-write
//     timestamp (T-Q4 — never a second timestamp writer). The 7.1 setup path's
//     own run-time read keeps its direct dispatch (pre-existing sibling class,
//     recorded out of story scope in the review packet).
//   - FR-43 silence: the enqueue outcome — a failed RESULT or a REJECTED
//     promise — is observed and counted silently on the BACKUP side and NEVER
//     surfaces (no error code, no notification, no announcement); the retry is
//     the NEXT real save's re-entry (R3→R1), never an inline retry.
//
// Purity: engine-core imports only (ports/atomicity/decisions/writer-runtime);
// the store FIFO seam is a STRUCTURAL type declared below (no store import —
// the 7.1-STAT-001 ST1-2 fence holds). The ONE production
// expo-file-system binding stays `platform.ts`, loaded here through the
// deferred-value dynamic-import discipline (the `connection.ts` idiom) so
// plain-node lanes and the render lane never load it from this seam.
// Zero copy, zero telemetry, zero UI.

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
	const serializedMeta: MetaBookkeepingPort = {
		set: (key: string, value: string) => writeQueue.enqueue(() => meta.set(key, value)),
		get: (key: string) => meta.get(key),
	};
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
