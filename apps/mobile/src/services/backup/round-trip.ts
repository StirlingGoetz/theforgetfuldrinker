// Story 7.1 RED SCAFFOLD — the round-trip proof seam, intentionally NOT implemented.
// Every invocation throws the fail-closed scaffold marker so the binding interleave
// family "round-trip proof" (7.1-UNIT-001 U01-1…U01-6) fails BEHAVIORALLY with
// expected-vs-received assertions — never an import/compile/skip/zero-work RED
// (the 3.8 `draft-payload.ts` scaffold precedent). Story 7.1 DEV Task 2 REPLACES
// this stub, never extends it; names are scaffold-suggested, final at implementation.
//
// Planned contract (test-design-story-7-1 §7.1-UNIT-001; story AC clause (b)):
// the proof writes a probe file into the granted folder, reads the bytes back,
// verifies them, and deletes the probe — each step individually observed before the
// next begins; ANY step failure (write / read-mismatch / read / delete) resolves the
// honest failed arm and the probe temp file is deleted best-effort (never left
// behind). The proof is re-runnable at EVERY acquisition (7.3 consumes it) and
// deterministic: same folder state in, same outcome out.

import { type FileSystemPort, notImplemented } from "./ports.ts";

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

export function runRoundTripProof(_filePort: FileSystemPort): Promise<RoundTripProofResult> {
	notImplemented("runRoundTripProof");
}
