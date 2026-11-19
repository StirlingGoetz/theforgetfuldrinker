// Acquisition proof: native ports recover under the process file slot, then
// write/read/delete an exact newly returned probe URI. Existing or ambiguous
// occupants never grant cleanup authority; a crash orphan refuses the next run.
// Generic injected ports retain their original per-step proof/failure vocabulary.
// A cleanup failure never replaces the primary outcome; no provider cancellation
// or native durability is inferred from these host-side seams.

import type { FileSystemPort } from "./ports.ts";
import { SnapshotReplacement } from "./replacement.ts";
import { resolveReplacementContext } from "./replacement-context.ts";
import {
	type DocumentIdentity,
	type SnapshotDocuments,
	withBackupFileLock,
} from "./replacement-types.ts";

/** The probe file the proof writes/reads/deletes inside the granted folder. */
export const ROUND_TRIP_PROBE_FILE_NAME = "forgetfuldrinker-backup-proof.txt";

/** The exact bytes the proof writes and demands back from the read step. */
export const ROUND_TRIP_PROBE_BYTES = "forgetfuldrinker-backup round-trip proof probe";

export type RoundTripStep = "write" | "read" | "delete";

/** Structural failure vocabulary only — never user-facing copy (NFR-9). */
export type RoundTripFailureCause =
	| "write-failed"
	| "read-failed"
	| "content-mismatch"
	| "delete-failed";

export type RoundTripProofResult =
	| { status: "proven" }
	| { status: "failed"; failedStep: RoundTripStep; cause: RoundTripFailureCause };

/** Best-effort probe cleanup: a failed cleanup never masks the original failure. */
async function cleanupProbe(filePort: FileSystemPort): Promise<void> {
	try {
		await filePort.delete(ROUND_TRIP_PROBE_FILE_NAME);
	} catch {
		// Best-effort by contract (the 3.9 rollback discipline).
	}
}

export async function runRoundTripProof(filePort: FileSystemPort): Promise<RoundTripProofResult> {
	if (filePort.snapshotDocuments) {
		return await withBackupFileLock(async () => {
			try {
				const documents = filePort.snapshotDocuments;
				if (!documents) throw new Error("backup document binding unavailable");
				await new SnapshotReplacement(documents, await resolveReplacementContext()).recover();
				return await runDocumentRoundTripProof(documents);
			} catch {
				return { status: "failed", failedStep: "write", cause: "write-failed" };
			}
		});
	}
	// Step 1 — write the probe, observed alone before anything reads it.
	try {
		await filePort.write(ROUND_TRIP_PROBE_FILE_NAME, ROUND_TRIP_PROBE_BYTES);
	} catch {
		await cleanupProbe(filePort);
		return { status: "failed", failedStep: "write", cause: "write-failed" };
	}
	// Step 2 — read the bytes back and demand the exact written payload.
	let read: string;
	try {
		read = await filePort.read(ROUND_TRIP_PROBE_FILE_NAME);
	} catch {
		await cleanupProbe(filePort);
		return { status: "failed", failedStep: "read", cause: "read-failed" };
	}
	if (read !== ROUND_TRIP_PROBE_BYTES) {
		await cleanupProbe(filePort);
		return { status: "failed", failedStep: "read", cause: "content-mismatch" };
	}
	// Step 3 — delete the probe; the folder is left exactly as it was found.
	try {
		await filePort.delete(ROUND_TRIP_PROBE_FILE_NAME);
	} catch {
		await cleanupProbe(filePort);
		return { status: "failed", failedStep: "delete", cause: "delete-failed" };
	}
	return { status: "proven" };
}

/** Native proof has exact returned-URI cleanup authority only; ambiguous creates survive. */
export async function runDocumentRoundTripProof(
	documents: SnapshotDocuments,
): Promise<RoundTripProofResult> {
	let created: DocumentIdentity | null = null;
	let step: RoundTripStep = "write";
	try {
		if ((await documents.list()).some((item) => item.name === ROUND_TRIP_PROBE_FILE_NAME))
			throw new Error("backup proof occupied");
		const returned = await documents.create(ROUND_TRIP_PROBE_FILE_NAME);
		const matches = (await documents.list()).filter(
			(item) => item.name === ROUND_TRIP_PROBE_FILE_NAME,
		);
		if (
			returned.name !== ROUND_TRIP_PROBE_FILE_NAME ||
			returned.kind !== "file" ||
			matches.length !== 1 ||
			matches[0]?.uri !== returned.uri
		)
			throw new Error("backup proof identity ambiguous");
		created = returned;
		await documents.write(created, ROUND_TRIP_PROBE_BYTES);
		step = "read";
		if ((await documents.read(created)) !== ROUND_TRIP_PROBE_BYTES)
			throw new Error("backup proof mismatch");
		step = "delete";
		await documents.remove(created);
		created = null;
		return { status: "proven" };
	} catch {
		return {
			status: "failed",
			failedStep: step,
			cause: step === "read" ? "read-failed" : step === "delete" ? "delete-failed" : "write-failed",
		};
	} finally {
		if (created) {
			try {
				await documents.remove(created);
			} catch {
				/* Exact identity only; never delete by intended name. */
			}
		}
	}
}
