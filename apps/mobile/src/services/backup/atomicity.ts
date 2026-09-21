// Story 7.1 (DEV Task 2) — the snapshot-write pipeline (the interruption/
// atomicity probe surface). Replaces the ATDD RED scaffold stub (scaffold-
// correction convention: replaced, never extended).
//
// Contract (test-design-story-7-1 §7.1-UNIT-003; NFR-14 / AC clause (g); the
// story's COMMITTED state-transition table rows T-Q2…T-Q5): ONE pipeline run =
// run-time DB read (injected read seam, never an enqueue-captured payload) →
// serialize → temp file in the granted folder → RENAME into the final snapshot
// name (the atomicity seam — no reader ever sees a partial snapshot) → meta
// bookkeeping (timestamp upsert; the setup path additionally writes the folder
// reference + the configured flag) — all through `StoreRuntime.meta` DIRECTLY,
// never the FIFO `writeQueue`. The timestamp is refreshed ONLY on a real
// committed write. Injected faults at each boundary fail the run into the honest
// failed arm (best-effort temp cleanup, never masking the original error); a
// FATAL fault simulates process death — it rethrows without any cleanup, leaving
// ONLY the temp file, never the snapshot.
//
// DEV correction (recorded): the pipeline reads the record-owned meta flags at
// run time through the OPTIONAL `readRecordMeta` port and hands them to the
// serializer — the envelope's `meta` field is record-owned truth read when the
// job runs (the queue's re-read-at-run discipline extends to it). The optional
// field keeps every committed harness literal valid.

import type {
	BackupClock,
	FileSystemPort,
	MetaBookkeepingPort,
	SnapshotEntryReader,
	SnapshotRecordMeta,
	SnapshotSerializer,
} from "./ports.ts";

/** Final snapshot name inside the granted folder (suggested; binds at DEV). */
export const SNAPSHOT_FINAL_FILE_NAME = "forgetfuldrinker-backup.json";

/** Temp file the pipeline writes before the rename (suggested; binds at DEV). */
export const SNAPSHOT_TEMP_FILE_NAME = "forgetfuldrinker-backup.json.tmp";

/**
 * Device-local meta keys the pipeline owns (key names pinned in the schema.ts
 * ownership-split comment; `META_SEED_ROWS` stays `[]`).
 */
export const BACKUP_META_KEY_FOLDER_REFERENCE = "backup_folder_reference";
export const BACKUP_META_KEY_LAST_TIMESTAMP = "backup_last_timestamp";
export const BACKUP_META_KEY_AUTO_CONFIGURED = "backup_auto_configured";

/**
 * Fault-injection boundaries for the interruption probes, in pipeline order. A
 * boundary named "after-X" fires after step X completed and before the next step
 * began — exactly the crash windows the brief enumerates. The failed step is the
 * step the fault PREVENTS (the next step in pipeline order).
 */
export type SnapshotWriteBoundary =
	| "after-read"
	| "after-serialize"
	| "after-temp-write"
	| "after-rename"
	| "after-bookkeeping-timestamp";

/**
 * Injected fault control. `fatal: true` simulates process death: the fault error
 * propagates and NO cleanup runs (the temp is left behind — never the snapshot).
 */
export type SnapshotWriteFaults = { at: SnapshotWriteBoundary; fatal?: boolean } | null;

/**
 * `folderReference: null` = a plain (timestamp-only) snapshot write; a reference
 * present = the setup path (bookkeeping additionally writes the reference + the
 * configured flag).
 */
export type SnapshotWriteRequest = { folderReference: unknown };

export type SnapshotWriteFailedStep =
	| "read"
	| "serialize"
	| "temp-write"
	| "rename"
	| "bookkeeping";

export type SnapshotWriteResult =
	| { status: "committed"; timestamp: string }
	| { status: "failed"; failedStep: SnapshotWriteFailedStep; cause: string };

export type SnapshotWritePorts = {
	readEntries: SnapshotEntryReader["readEntries"];
	serialize: SnapshotSerializer["serialize"];
	filePort: FileSystemPort;
	meta: MetaBookkeepingPort;
	clock: BackupClock;
	/** Optional run-time record-owned meta reader (DEV correction — see header). */
	readRecordMeta?: () => Promise<SnapshotRecordMeta>;
};

/** Best-effort temp cleanup: a failed cleanup never masks the original failure. */
async function cleanupTemp(filePort: FileSystemPort): Promise<void> {
	try {
		await filePort.delete(SNAPSHOT_TEMP_FILE_NAME);
	} catch {
		// Best-effort by contract (the 3.9 rollback discipline).
	}
}

function faultError(at: SnapshotWriteBoundary): Error {
	return new Error(`injected fault at ${at}`);
}

/** Resolves to the boundary's fault error, or null when no fault fires there. */
function faultAt(boundary: SnapshotWriteBoundary, faults: SnapshotWriteFaults): Error | null {
	if (faults !== null && faults.at === boundary) {
		return faults.fatal === true ? null : faultError(boundary);
	}
	return null;
}

function fatalFault(boundary: SnapshotWriteBoundary, faults: SnapshotWriteFaults): Error | null {
	if (faults !== null && faults.at === boundary && faults.fatal === true) {
		return faultError(boundary);
	}
	return null;
}

export async function runSnapshotWrite(
	ports: SnapshotWritePorts,
	request: SnapshotWriteRequest,
	faults?: SnapshotWriteFaults,
): Promise<SnapshotWriteResult> {
	const injected = faults ?? null;
	// Run-time read — the DB is read WHEN THE JOB RUNS, never at enqueue.
	let entries: readonly unknown[];
	let recordMeta: SnapshotRecordMeta;
	try {
		entries = await ports.readEntries();
		recordMeta = ports.readRecordMeta ? await ports.readRecordMeta() : {};
	} catch (error) {
		return {
			status: "failed",
			failedStep: "read",
			cause: error instanceof Error ? error.message : String(error),
		};
	}
	const fatalRead = fatalFault("after-read", injected);
	if (fatalRead) throw fatalRead;
	const faultAfterRead = faultAt("after-read", injected);
	if (faultAfterRead) {
		return { status: "failed", failedStep: "serialize", cause: faultAfterRead.message };
	}
	// Serialize — deterministic snapshot envelope (7.1-UNIT-005 contract).
	const exportedAt = ports.clock();
	let payload: string;
	try {
		payload = ports.serialize(entries, exportedAt, recordMeta);
	} catch (error) {
		return {
			status: "failed",
			failedStep: "serialize",
			cause: error instanceof Error ? error.message : String(error),
		};
	}
	const fatalSerialize = fatalFault("after-serialize", injected);
	if (fatalSerialize) throw fatalSerialize;
	const faultAfterSerialize = faultAt("after-serialize", injected);
	if (faultAfterSerialize) {
		return { status: "failed", failedStep: "temp-write", cause: faultAfterSerialize.message };
	}
	// Temp write — the torn-write window lives entirely inside the temp name.
	try {
		await ports.filePort.write(SNAPSHOT_TEMP_FILE_NAME, payload);
	} catch (error) {
		await cleanupTemp(ports.filePort);
		return {
			status: "failed",
			failedStep: "temp-write",
			cause: error instanceof Error ? error.message : String(error),
		};
	}
	const fatalTemp = fatalFault("after-temp-write", injected);
	if (fatalTemp) throw fatalTemp;
	const faultAfterTemp = faultAt("after-temp-write", injected);
	if (faultAfterTemp) {
		await cleanupTemp(ports.filePort);
		return { status: "failed", failedStep: "rename", cause: faultAfterTemp.message };
	}
	// RENAME — the atomicity seam: a reader never observes a partial snapshot.
	try {
		await ports.filePort.rename(SNAPSHOT_TEMP_FILE_NAME, SNAPSHOT_FINAL_FILE_NAME);
	} catch (error) {
		await cleanupTemp(ports.filePort);
		return {
			status: "failed",
			failedStep: "rename",
			cause: error instanceof Error ? error.message : String(error),
		};
	}
	const fatalRename = fatalFault("after-rename", injected);
	if (fatalRename) throw fatalRename;
	const faultAfterRename = faultAt("after-rename", injected);
	if (faultAfterRename) {
		return { status: "failed", failedStep: "bookkeeping", cause: faultAfterRename.message };
	}
	// Bookkeeping — timestamp FIRST (A01-5's pinned order), then the setup path's
	// reference + configured flag. Direct PK upserts; NEVER the FIFO writeQueue.
	try {
		await ports.meta.set(BACKUP_META_KEY_LAST_TIMESTAMP, exportedAt);
		const fatalBookkeeping = fatalFault("after-bookkeeping-timestamp", injected);
		if (fatalBookkeeping) throw fatalBookkeeping;
		const faultAfterBookkeeping = faultAt("after-bookkeeping-timestamp", injected);
		if (faultAfterBookkeeping) {
			return { status: "failed", failedStep: "bookkeeping", cause: faultAfterBookkeeping.message };
		}
		if (request.folderReference !== null && request.folderReference !== undefined) {
			await ports.meta.set(
				BACKUP_META_KEY_FOLDER_REFERENCE,
				JSON.stringify(request.folderReference),
			);
			await ports.meta.set(BACKUP_META_KEY_AUTO_CONFIGURED, "1");
		}
	} catch (error) {
		await cleanupTemp(ports.filePort);
		return {
			status: "failed",
			failedStep: "bookkeeping",
			cause: error instanceof Error ? error.message : String(error),
		};
	}
	return { status: "committed", timestamp: exportedAt };
}
