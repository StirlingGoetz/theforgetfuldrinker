// Story 7.4 (FR-46; FR-49; AD-5) — the manual export's composition/handoff adapter.
// ONE mechanism: compose the SAME locked snapshot bytes the engine writes, hand the
// file to the OS save sheet, stay silent about every non-success outcome.
//
// Consumed, never re-declared (the 7.4 binding decisions):
//   - the bytes: the injected `serialize` IS `serializeSnapshot` (the locked 7.1
//     envelope; the composition root binds it) — never a second serializer;
//   - the entries read: injected `readEntries` is `createBackupSnapshotReader(...).readEntries`
//     (the dedicated snapshot seam) and is QUEUED on the store's FIFO `writeQueue`
//     (the `SnapshotFifoQueue` structural shape — the 7.2 `queuedReadEntries`
//     pattern) so the read executes only after every open save transaction settles
//     and can never observe uncommitted rows (the R2 run-time-truth property);
//   - the meta read: injected `readRecordMeta` is `readRecordOwnedSnapshotMeta` and
//     stays DIRECT (never FIFO — the standing meta-read rule: no save transaction
//     ever writes the meta table);
//   - the file name: the CONSUMED `SNAPSHOT_FINAL_FILE_NAME` (imported from
//     ./atomicity.ts) names the app-cache temp the OS sheet receives; the OS owns
//     the final name/location the user chooses;
//   - the outcome: the injected `share` port (the deferred expo-sharing binding)
//     resolves a sheet action or rejects; every resolution passes through
//     resolveExportOutcome (fail-closed) and every rejection maps onto
//     EXPORT_REJECTION_OUTCOME — the SAME calm arm (UX-DR8; the FR-43 silence
//     family). NO ERR code exists for the export path: the OS owns failure.
//
// Export persists NOTHING: no meta row (`backup_last_timestamp` is refreshed ONLY
// by the engine's committed backup-write bookkeeping — an export is NOT a backup
// write), no entries write, no folder touch, no writer-runtime enqueue (export
// never enters the snapshot-writer runtime). The only write surface is the cache
// temp, cleaned best-effort after the sheet settles — a cleanup failure never
// masks the outcome.
//
// Everything is injected (no store import — the composition root binds THE
// `StoreRuntime.writeQueue` instance and the singletons, the 7.2 adapter
// precedent). `exportNow()` NEVER rejects: every outcome resolves the decision
// value; failures are observed + counted silently on the export side
// (the 7.2 `enqueueFailureCount` precedent). A repeat tap while a run is in
// flight is a silent no-op (the re-entry guard re-opens on every settle path);
// a page locked by the single-operation rule (the State-E consult) is also a
// silent no-op that starts nothing.
//
// The single production expo-sharing binding lives HERE as a deferred dynamic
// import (the connection.ts/platform.ts idiom): the plain-Node and render lanes
// never load expo; only the device runtime resolves the module, at call time.

import { SNAPSHOT_FINAL_FILE_NAME } from "./atomicity.ts";
import type { SnapshotFifoQueue } from "./auto-snapshot.ts";
import {
	EXPORT_REJECTION_OUTCOME,
	type ExportOutcome,
	resolveExportOutcome,
} from "./export-decisions.ts";

/** The sheet-level action the OS save-sheet port reports (the declared domain). */
export type ExportSheetAction = "sharedAction" | "dismissedAction";

/** The app-cache temp seam (write returns the URI handed to the OS sheet). */
export interface ExportCacheTemp {
	write: (name: string, content: string) => Promise<string>;
	delete: (name: string) => Promise<void>;
}

/** The adapter's injected runtime seams (bound by the composition root). */
export interface ManualExporterOptions {
	/** The dedicated snapshot entry read seam — dispatched THROUGH the FIFO. */
	readEntries: () => Promise<readonly unknown[]>;
	/** The record-owned meta reader — consulted DIRECTLY (never FIFO). */
	readRecordMeta: () => Promise<Record<string, string>>;
	/** The locked 7.1 deterministic serializer (`serializeSnapshot`). */
	serialize: (
		entries: readonly unknown[],
		exportedAt: string,
		recordMeta?: Record<string, string>,
	) => string;
	/** THE store runtime's single-writer FIFO queue (never a second queue). */
	writeQueue: SnapshotFifoQueue;
	/** The ISO 8601 UTC clock (the exportedAt of the exported copy). */
	clock: () => string;
	/** The app-cache temp seam (write returns the file URI for the handoff). */
	cacheTemp: ExportCacheTemp;
	/** The OS save-sheet port (the deferred expo-sharing binding in production). */
	share: (fileUri: string, options: { mimeType: string }) => Promise<ExportSheetAction>;
	/** The page's State-E single-operation consult (optional). */
	pageLocked?: () => boolean;
	/** Optional silent observer for every counted export-side failure. */
	onExportFailure?: (error: unknown) => void;
}

export interface ManualExporter {
	/** ONE tap = ONE run; resolves the outcome, never rejects. */
	exportNow: () => Promise<ExportOutcome>;
	/** Silent export-side counter: every non-success outcome + cleanup failure. */
	exportFailureCount: () => number;
}

/** The only mimeType the handoff carries (technical routing, never copy). */
const EXPORT_MIME_TYPE = "application/json";

/**
 * The production OS save-sheet port: the ONE deferred expo-sharing binding.
 * Loaded at call time so the Node/render lanes never import expo. The sheet
 * call passes ONLY the file URI + the mimeType — no dialogTitle, no subject,
 * no extra fields, no invented copy. A resolved sheet promise maps to the
 * sheet-level shared resolution (the OS owns what the user actually chose);
 * a rejection propagates to the adapter's calm arm.
 */
export async function shareSnapshotFileViaOS(fileUri: string): Promise<ExportSheetAction> {
	const Sharing = await import("expo-sharing");
	await Sharing.shareAsync(fileUri, { mimeType: EXPORT_MIME_TYPE });
	return "sharedAction";
}

/**
 * The production cache-temp seam: the app cache directory via the DEFERRED
 * dynamic import of expo-file-system (the connection.ts/platform.ts idiom —
 * the plain-Node and render lanes never load expo; the platform.ts static
 * binding stays the census-pinned single static import). The temp lives in
 * `Paths.cache` under the CONSUMED snapshot file name; `write` deletes a stale
 * same-name temp first (a crashed earlier run never blocks the next export)
 * and returns the file URI the OS sheet receives; `delete` is idempotent-absent
 * so the best-effort cleanup never manufactures failures. The app cache
 * directory is NOT an ownership surface (the name-class rule is the backup
 * folder's).
 */
export function createAppCacheTemp(): ExportCacheTemp {
	let modulePromise: Promise<typeof import("expo-file-system")> | null = null;
	const loadModule = (): Promise<typeof import("expo-file-system")> => {
		modulePromise ??= import("expo-file-system");
		return modulePromise;
	};
	return {
		async write(name: string, content: string): Promise<string> {
			const { Paths, File } = await loadModule();
			const file = new File(Paths.cache, name);
			if (file.exists) {
				file.delete();
			}
			file.write(content);
			return file.uri;
		},
		async delete(name: string): Promise<void> {
			const { Paths, File } = await loadModule();
			const file = new File(Paths.cache, name);
			if (file.exists) {
				file.delete();
			}
		},
	};
}

export function createManualExporter(options: ManualExporterOptions): ManualExporter {
	const {
		readEntries,
		readRecordMeta,
		serialize,
		writeQueue,
		clock,
		cacheTemp,
		share,
		pageLocked,
		onExportFailure,
	} = options;
	let running = false;
	let failures = 0;

	const recordFailure = (failure: unknown): void => {
		failures += 1;
		try {
			onExportFailure?.(failure);
		} catch {
			// An observer's own fault never escapes the silent channel.
		}
	};

	const run = async (): Promise<ExportOutcome> => {
		let tempAttempted = false;
		try {
			// The run-time entries read rides THE FIFO: it dispatches only after
			// every earlier job (any open save transaction) settles, so it can
			// never observe uncommitted rows. The meta read stays DIRECT.
			const entries = await writeQueue.enqueue(() => readEntries());
			const recordMeta = await readRecordMeta();
			const bytes = serialize(entries, clock(), recordMeta);
			tempAttempted = true;
			const fileUri = await cacheTemp.write(SNAPSHOT_FINAL_FILE_NAME, bytes);
			const sheetAction = await share(fileUri, { mimeType: EXPORT_MIME_TYPE });
			// Fail-closed outcome boundary: an unknown resolved shape throws
			// TypeError here and lands the SAME calm arm as a rejection.
			const outcome = resolveExportOutcome(sheetAction);
			if (outcome === "show-transient") return outcome;
			// X5: EVERY non-success outcome is observed + counted silently on the
			// export side — a dismissed sheet is never an error surface, but it is
			// still a non-completed export from the app's side (the in-memory
			// counter only; nothing persisted, nothing announced).
			recordFailure(new Error(`export sheet outcome: ${String(sheetAction)}`));
			return outcome;
		} catch (error) {
			recordFailure(error);
			return EXPORT_REJECTION_OUTCOME;
		} finally {
			// Clean attempted writes, after any sheet settles — never masks the
			// outcome (a cleanup failure is observed + counted, never rethrown).
			if (tempAttempted) {
				try {
					await cacheTemp.delete(SNAPSHOT_FINAL_FILE_NAME);
				} catch (cleanupError) {
					recordFailure(cleanupError);
				}
			}
		}
	};

	return {
		exportNow: (): Promise<ExportOutcome> => {
			// The State-E single-operation consult: a locked page starts nothing.
			if (pageLocked?.()) return Promise.resolve(EXPORT_REJECTION_OUTCOME);
			// The re-entry guard: a repeat tap while a run is in flight is a
			// silent no-op (not a failure); the guard re-opens on every settle.
			if (running) return Promise.resolve(EXPORT_REJECTION_OUTCOME);
			running = true;
			return run().finally(() => {
				running = false;
			});
		},
		exportFailureCount: (): number => failures,
	};
}
