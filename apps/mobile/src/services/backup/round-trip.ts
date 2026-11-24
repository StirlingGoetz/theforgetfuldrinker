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

/** Namespaced proofs persist intent and the actual returned identity before any write/delete. */
export async function runSpaceRoundTripProof(
	space: import("./replacement-space.ts").ReplacementSpace,
): Promise<RoundTripProofResult> {
	let step: RoundTripStep = "write";
	try {
		const documents = space.documents;
		const before = await documents.list();
		let probe = await space.startProbe();
		await space.probeBaseline();
		const created = await documents.create(probe.requestedName);
		const resolve = async () => {
			const matches = (await documents.list()).filter(
				(d) => d.name === probe.requestedName || d.uri === created.uri,
			);
			if (
				created.kind !== "file" ||
				created.name !== probe.requestedName ||
				!created.uri ||
				before.some((d) => d.uri === created.uri) ||
				matches.length !== 1 ||
				matches[0]!.uri !== created.uri ||
				matches[0]!.name !== created.name ||
				matches[0]!.kind !== "file"
			)
				throw new Error("backup space proof identity changed");
			return matches[0]!;
		};
		await resolve();
		probe = { ...probe, phase: "created", receipt: created as NonNullable<typeof probe.receipt> };
		await space.put({ ...space.value!, probe });
		await space.probeBaseline();
		if ((await documents.read(await resolve())) !== "")
			throw new Error("backup space proof is not empty");
		await documents.write(await resolve(), ROUND_TRIP_PROBE_BYTES);
		step = "read";
		if ((await documents.read(await resolve())) !== ROUND_TRIP_PROBE_BYTES)
			throw new Error("backup space proof differs");
		probe = { ...probe, phase: "verified" };
		await space.put({ ...space.value!, probe });
		step = "delete";
		probe = { ...probe, phase: "removing" };
		await space.put({ ...space.value!, probe });
		await space.probeBaseline();
		if ((await documents.read(await resolve())) !== ROUND_TRIP_PROBE_BYTES)
			throw new Error("backup space proof changed before removal");
		await documents.remove(await resolve());
		if (
			(await documents.list()).some((d) => d.name === probe.requestedName || d.uri === created.uri)
		)
			throw new Error("backup space proof removal unconfirmed");
		await space.put({ ...space.value!, probe: { ...probe, phase: "removed" } });
		await space.put({ ...space.value!, probe: null });
		return { status: "proven" };
	} catch {
		return {
			status: "failed",
			failedStep: step,
			cause: step === "read" ? "read-failed" : step === "delete" ? "delete-failed" : "write-failed",
		};
	}
}
