// Story 7.1 (DEV Task 2) — the round-trip proof seam. Replaces the ATDD RED
// scaffold stub (scaffold-correction convention: replaced, never extended).
//
// Contract (test-design-story-7-1 §7.1-UNIT-001; story AC clause (b)): the proof
// writes a probe file into the granted folder, reads the bytes back, verifies
// them, and deletes the probe — each step individually observed before the next
// begins; ANY step failure (write / read-mismatch / read / delete) resolves the
// honest failed arm and the probe file is deleted best-effort (never left
// behind; a failed cleanup never masks the original step failure). The proof is
// re-runnable at EVERY acquisition (7.3 consumes it) and deterministic: same
// folder state in, same outcome out. Pure engine code over the injected
// FileSystemPort — no copy, no store, no IO of its own.

import type { FileSystemPort } from "./ports.ts";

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
