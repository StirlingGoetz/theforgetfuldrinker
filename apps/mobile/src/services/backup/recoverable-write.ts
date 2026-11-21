import {
	BACKUP_META_KEY_AUTO_CONFIGURED,
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
	type SnapshotWriteBoundary,
	type SnapshotWriteFaults,
	type SnapshotWritePorts,
	type SnapshotWriteRequest,
	type SnapshotWriteResult,
} from "./atomicity.ts";
import { putBackupBookkeeping } from "./bookkeeping.ts";
import {
	acknowledgePrivate,
	freezeConfirmedBaseline,
	parseConfirmedBackup,
} from "./confirmed-backup.ts";
import { SnapshotReplacement } from "./replacement.ts";
import { resolveReplacementContext } from "./replacement-context.ts";
import { BACKUP_LAST_CONFIRMED, type ConfirmedBackup } from "./replacement-types.ts";
import { runDocumentRoundTripProof } from "./round-trip.ts";

/** Called only inside the process-wide file slot. SQL jobs never hold this slot's provider work. */
export async function runRecoverableSnapshotWrite(
	ports: SnapshotWritePorts,
	request: SnapshotWriteRequest,
	faults?: SnapshotWriteFaults,
): Promise<SnapshotWriteResult> {
	const documents = ports.filePort.snapshotDocuments;
	if (!documents) throw new Error("backup replacement requires document identities");
	const context = await resolveReplacementContext(ports);
	const replacement = new SnapshotReplacement(documents, context);
	let clockFailed = false;
	let step: "read" | "serialize" | "temp-write" | "rename" | "bookkeeping" | "proof" = "read";
	const boundary = (at: SnapshotWriteBoundary) => {
		if (faults?.at === at) throw new Error(`injected fault at ${at}`);
	};
	try {
		// The acknowledged FIFO journal read is also the acquisition barrier before
		// existing direct record-flag reads; it never holds SQL open during provider I/O.
		// Classify the current authority before allowing a baseline mutation. Recovery
		// itself never confirms a result; the baseline is only for this NEW request.
		await replacement.inspect();
		await freezeConfirmedBaseline(context.meta, context.crypto);
		await replacement.recover();
		if (ports.proveFolder) {
			step = "proof";
			const proof = await runDocumentRoundTripProof(documents);
			if (proof.status !== "proven") throw new Error(`backup folder proof ${proof.cause}`);
		}
		step = "read";
		const entries = await ports.readEntries();
		const recordMeta = ports.readRecordMeta ? await ports.readRecordMeta() : {};
		step = "serialize";
		boundary("after-read");
		let timestamp: string;
		try {
			timestamp = ports.clock();
		} catch (error) {
			clockFailed = true;
			throw error;
		}
		const payload = ports.serialize(entries, timestamp, recordMeta);
		if (JSON.parse(payload).exportedAt !== timestamp)
			throw new Error("backup snapshot timestamp does not match execution");
		step = "temp-write";
		boundary("after-serialize");
		await replacement.replace(payload, (at) => {
			step = at === "after-temp-write" ? "rename" : "bookkeeping";
			boundary(at);
		});
		step = "bookkeeping";
		const put = (key: string, value: string) => putBackupBookkeeping(context.meta, key, value);
		if (request.folderReference !== null && request.folderReference !== undefined) {
			await put(BACKUP_META_KEY_FOLDER_REFERENCE, JSON.stringify(documents.reference));
			boundary("after-bookkeeping-reference");
			await put(BACKUP_META_KEY_AUTO_CONFIGURED, "1");
			boundary("after-bookkeeping-flag");
		}
		await put(BACKUP_META_KEY_LAST_TIMESTAMP, timestamp);
		const established = replacement.journal;
		if (!established?.roles.F) throw new Error("backup confirmation lacks established final");
		const confirmed: ConfirmedBackup = {
			version: 1,
			origin: "native",
			folder: { ...documents.reference },
			fingerprint: established.fingerprint,
			operationId: established.operationId,
			timestamp,
			candidate: established.candidate,
			final: established.roles.F,
		};
		const confirmedRaw = JSON.stringify(confirmed);
		parseConfirmedBackup(confirmedRaw);
		await acknowledgePrivate(context.meta, BACKUP_LAST_CONFIRMED, confirmedRaw);
		try {
			await replacement.finish();
		} catch {
			return { status: "committed", timestamp, cleanupPending: true };
		}
		return { status: "committed", timestamp };
	} catch (error) {
		if (clockFailed || faults?.fatal) throw error;
		await replacement.recoverFailure();
		return {
			status: "failed",
			failedStep: step,
			cause: error instanceof Error ? error.message : String(error),
		};
	}
}
