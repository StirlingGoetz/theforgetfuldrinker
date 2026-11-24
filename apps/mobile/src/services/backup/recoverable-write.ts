import { StrictInventoryError } from "./android-strict-tree.ts";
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
import { ReplacementSpace } from "./replacement-space.ts";
import { BACKUP_LAST_CONFIRMED, type ConfirmedBackup } from "./replacement-types.ts";
import { runDocumentRoundTripProof, runSpaceRoundTripProof } from "./round-trip.ts";

/** Called only inside the process-wide file slot. SQL jobs never hold this slot's provider work. */
export async function runRecoverableSnapshotWrite(
	ports: SnapshotWritePorts,
	request: SnapshotWriteRequest,
	faults?: SnapshotWriteFaults,
): Promise<SnapshotWriteResult> {
	const sourceDocuments = ports.filePort.snapshotDocuments;
	if (!sourceDocuments) throw new Error("backup replacement requires document identities");
	const sourceContext = await resolveReplacementContext(ports);
	// Scope uncertainty to this actual entry, including strict lookups inside read/write/remove.
	// Internal failure handlers may catch an exception, but cannot cross this effect barrier.
	let strictFailure: StrictInventoryError | null = null;
	let independentDiagnostic = false;
	const check = () => {
		if (strictFailure !== null) throw strictFailure;
	};
	const call = async <T>(action: () => Promise<T>): Promise<T> => {
		check();
		try {
			return await action();
		} catch (error) {
			if (error instanceof StrictInventoryError) strictFailure ??= error;
			throw strictFailure ?? error;
		}
	};
	const documents: typeof sourceDocuments = {
		reference: sourceDocuments.reference,
		list: () => call(() => sourceDocuments.list()),
		create: (name) => call(() => sourceDocuments.create(name)),
		read: (document) => call(() => sourceDocuments.read(document)),
		write: (document, text) => call(() => sourceDocuments.write(document, text)),
		remove: (document) => call(() => sourceDocuments.remove(document)),
	};
	const context = {
		...sourceContext,
		meta: {
			get: (key: string) => sourceContext.meta.get(key),
			set: (key: string, value: string) => {
				if (!independentDiagnostic) check();
				return sourceContext.meta.set(key, value);
			},
		},
	};
	let replacement: SnapshotReplacement | null = null;
	const space = new ReplacementSpace(
		documents,
		context,
		await context.crypto.sha256(documents.reference.uri),
	);
	let clockFailed = false;
	let repairAllowed = true;
	let step: "read" | "serialize" | "temp-write" | "rename" | "bookkeeping" | "proof" = "read";
	const boundary = (at: SnapshotWriteBoundary) => {
		if (faults?.at === at) throw new Error(`injected fault at ${at}`);
	};
	try {
		await space.inspect(ports, request);
		if (space.resumedPending)
			return {
				status: "failed",
				failedStep: "read",
				cause: "backup namespace activation settled; a fresh write is required",
			};
		let payload: string | undefined,
			timestamp = "";
		const capture = async () => {
			step = "read";
			const entries = await ports.readEntries();
			const recordMeta = ports.readRecordMeta ? await ports.readRecordMeta() : {};
			step = "serialize";
			boundary("after-read");
			try {
				timestamp = ports.clock();
			} catch (error) {
				clockFailed = true;
				throw error;
			}
			const text = ports.serialize(entries, timestamp, recordMeta);
			if (JSON.parse(text).exportedAt !== timestamp)
				throw new Error("backup snapshot timestamp does not match execution");
			return text;
		};
		if (space.needsActivation) {
			await freezeConfirmedBaseline(context.meta, context.crypto);
			payload = await capture();
			boundary("after-serialize");
			await space.activate(payload);
		}
		replacement = new SnapshotReplacement(documents, context, space.active);
		await replacement.inspect();
		await freezeConfirmedBaseline(context.meta, context.crypto);
		await replacement.recover();
		if (ports.proveFolder) {
			step = "proof";
			repairAllowed = space.active === null;
			const proof =
				space.active === null
					? await runDocumentRoundTripProof(documents)
					: await runSpaceRoundTripProof(space);
			if (proof.status !== "proven") throw new Error(`backup folder proof ${proof.cause}`);
			repairAllowed = true;
		}
		const capturedBeforeActivation = payload !== undefined;
		if (payload === undefined) payload = await capture();
		step = "temp-write";
		if (!capturedBeforeActivation) boundary("after-serialize");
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
			version: space.active === null ? 1 : 2,
			...(space.active === null ? {} : { spaceId: space.active }),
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
		const primary = strictFailure ?? error;
		if (repairAllowed && strictFailure === null)
			await replacement?.recoverFailure(async (checkpoint) => {
				// Only SnapshotReplacement's independently revalidated, acknowledged-T diagnostic
				// path can enter here. No provider calls can cross the strict-error barrier.
				independentDiagnostic = true;
				try {
					await checkpoint();
				} finally {
					independentDiagnostic = false;
				}
			});
		return {
			status: "failed",
			failedStep: step,
			cause: primary instanceof Error ? primary.message : String(primary),
		};
	}
}
