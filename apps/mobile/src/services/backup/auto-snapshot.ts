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
//   - The bookkeeping request is the timestamp-only shape (`folderReference:
//     null`): the setup path (7.1) owns writing the folder reference and the
//     configured flag; the automation re-arms ONLY the engine's committed-write
//     timestamp (T-Q4 — never a second timestamp writer, never the FIFO queue).
//   - FR-43 silence: the enqueue outcome — a failed RESULT or a REJECTED
//     promise — is observed and counted silently on the BACKUP side and NEVER
//     surfaces (no error code, no notification, no announcement); the retry is
//     the NEXT real save's re-entry (R3→R1), never an inline retry.
//
// Purity: engine-core imports only (ports/atomicity/decisions/writer-runtime);
// the ONE production expo-file-system binding stays `platform.ts`, loaded here
// through the deferred-value dynamic-import discipline (the `connection.ts`
// idiom) so plain-node lanes and the render lane never load it from this seam.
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
	/** Silent backup-side counter: failed results + rejected enqueues (FR-43). */
	enqueueFailureCount(): number;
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
	const { meta, readEntries, readRecordMeta, serialize, filePort, clock, onEnqueueFailure } =
		options;
	let enqueueFailures = 0;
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
		const ports: SnapshotWritePorts = {
			readEntries,
			serialize,
			filePort,
			meta,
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
