// Story 7.1 RED SCAFFOLD — the snapshot-write pipeline seam (the interruption/
// atomicity probe surface), intentionally NOT implemented. Every invocation throws
// the fail-closed scaffold marker so the dispatch-extended family "atomicity/
// interruption" (7.1-UNIT-003 A01-1…A01-5) fails BEHAVIORALLY with expected-vs-
// received assertions — never an import/compile/skip/zero-work RED (the 3.8
// `draft-payload.ts` scaffold precedent). Story 7.1 DEV Task 2 REPLACES this stub,
// never extends it; names are scaffold-suggested, final at implementation.
//
// Planned contract (test-design-story-7-1 §7.1-UNIT-003; NFR-14 / AC clause (g)):
// ONE pipeline run = run-time DB read (injected read seam, never an enqueue-captured
// payload) → serialize → temp file in the granted folder → RENAME into the final
// snapshot name (the atomicity seam — no reader ever sees a partial snapshot) →
// meta bookkeeping (timestamp upsert; the setup path additionally writes the folder
// reference + the configured flag) — all through `StoreRuntime.meta` DIRECTLY, never
// the FIFO `writeQueue`. The timestamp is refreshed ONLY on a real committed write.
// Injected faults at each boundary fail the run into the honest failed arm
// (best-effort temp cleanup, never masking the original error); a FATAL fault
// simulates process death — it rethrows without any cleanup, leaving ONLY the temp
// file, never the snapshot.

import {
	type BackupClock,
	type FileSystemPort,
	type MetaBookkeepingPort,
	notImplemented,
	type SnapshotEntryReader,
	type SnapshotSerializer,
} from "./ports.ts";

/** Final snapshot name inside the granted folder (suggested; binds at DEV). */
export const SNAPSHOT_FINAL_FILE_NAME = "forgetfuldrinker-backup.json";

/** Temp file the pipeline writes before the rename (suggested; binds at DEV). */
export const SNAPSHOT_TEMP_FILE_NAME = "forgetfuldrinker-backup.json.tmp";

/**
 * Device-local meta keys the pipeline owns (story-spec suggested names, pinned in
 * the schema.ts ownership-split comment at DEV; `META_SEED_ROWS` stays `[]`).
 */
export const BACKUP_META_KEY_FOLDER_REFERENCE = "backup_folder_reference";
export const BACKUP_META_KEY_LAST_TIMESTAMP = "backup_last_timestamp";
export const BACKUP_META_KEY_AUTO_CONFIGURED = "backup_auto_configured";

/**
 * Fault-injection boundaries for the interruption probes, in pipeline order. A
 * boundary named "after-X" fires after step X completed and before the next step
 * began — exactly the crash windows the brief enumerates.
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
};

export function runSnapshotWrite(
	_ports: SnapshotWritePorts,
	_request: SnapshotWriteRequest,
	_faults?: SnapshotWriteFaults,
): Promise<SnapshotWriteResult> {
	notImplemented("runSnapshotWrite");
}
