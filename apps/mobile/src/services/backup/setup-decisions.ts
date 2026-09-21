// Story 7.1 (DEV Task 2) — the setup decision module. Replaces the ATDD RED
// scaffold stub (scaffold-correction convention: replaced, never extended).
//
// Contract (test-design-story-7-1 §7.1-UNIT-004; story AC clauses (a),(e),(f)):
// pure / copy-free / store-free — consumes ONLY the setup attempt record and
// returns the page arm. The honest all-or-nothing: configured ONLY when
// permission persisted + round-trip proven + first snapshot committed + ALL
// bookkeeping committed; a canceled picker (`granted: false`) is the silent
// no-op arm; every failure — absent/stray persisted reference, refused proof,
// failed snapshot, failed or absent bookkeeping — is the SAME failed arm (frozen
// reason cell reference, manual retry only, button stays live) with NO partial
// truth attached. Structurally malformed attempt records fail closed
// (`TypeError`) — a guessed arm is never invented (S01-6 corpus).

import { isWellFormedFolderReference } from "./ports.ts";
import type { RoundTripProofResult } from "./round-trip.ts";

/**
 * The setup attempt record: what actually happened across the pipeline, in pipeline
 * order. `null` steps were never reached (the attempt ended earlier — honestly).
 * The picker's reference is carried as `unknown`: persisted reality is unvalidated
 * input, and the decision module owns the exact-shape validation (S01-4) — a stray
 * or malformed reference is the failed arm, never a guessed arm. (`BackupFolderReference`
 * in `ports.ts` is the shape a VALIDATED reference has.)
 */
export type SetupAttempt = {
	picker: { granted: false } | { granted: true; reference: unknown };
	proof: RoundTripProofResult | null;
	snapshot: SetupSnapshotStep | null;
	bookkeeping: SetupBookkeepingStep | null;
};

export type SetupSnapshotStep = { committed: true; timestamp: string } | { committed: false };

export type SetupBookkeepingStep = { committed: true } | { committed: false };

/**
 * Module-LOCAL reference to the frozen failure-reason cell (the key is pinned by
 * CPIN-7.1a in `strings/content.test.ts`). Never inline copy — the module stays
 * copy-free.
 */
export const SETUP_FAILURE_REASON_KEY = "settingsBackupFailureReason";

export type SetupDecision =
	| { arm: "canceled" }
	| { arm: "configured"; timestamp: string }
	| { arm: "failed"; reasonKey: typeof SETUP_FAILURE_REASON_KEY; autoRetry: false };

function requireAttemptShape(attempt: SetupAttempt): void {
	if (typeof attempt !== "object" || attempt === null || Array.isArray(attempt)) {
		throw new TypeError("Setup attempt must be an object");
	}
	const record = attempt as unknown as Record<string, unknown>;
	const picker = record.picker;
	if (typeof picker !== "object" || picker === null || Array.isArray(picker)) {
		throw new TypeError("Setup attempt picker must be an object");
	}
	if (typeof (picker as Record<string, unknown>).granted !== "boolean") {
		throw new TypeError("Setup attempt picker.granted must be a boolean");
	}
	const proof = record.proof;
	if (proof !== null) {
		if (typeof proof !== "object" || Array.isArray(proof)) {
			throw new TypeError("Setup attempt proof must be null or an object");
		}
		const status = (proof as Record<string, unknown>).status;
		if (status !== "proven" && status !== "failed") {
			throw new TypeError("Setup attempt proof.status must be proven or failed");
		}
	}
	for (const field of ["snapshot", "bookkeeping"] as const) {
		const step = record[field];
		if (step === null) continue;
		if (typeof step !== "object" || Array.isArray(step)) {
			throw new TypeError(`Setup attempt ${field} must be null or an object`);
		}
		if (typeof (step as Record<string, unknown>).committed !== "boolean") {
			throw new TypeError(`Setup attempt ${field}.committed must be a boolean`);
		}
		if (
			field === "snapshot" &&
			(step as Record<string, unknown>).committed === true &&
			typeof (step as Record<string, unknown>).timestamp !== "string"
		) {
			throw new TypeError("Setup attempt snapshot.timestamp must be a string when committed");
		}
	}
}

export function decideSetupOutcome(attempt: SetupAttempt): SetupDecision {
	requireAttemptShape(attempt);
	// The canceled picker is the silent no-op arm: no reason cell, no retry
	// fields, no configured/timestamp payload (UX-DR8 — never an error, never
	// a message; picker dismissal happens BEFORE any enqueue).
	if (attempt.picker.granted === false) {
		return { arm: "canceled" };
	}
	// The persisted reference is the ONLY State B source (S01-4): a grant that
	// yielded no persisted permission, or a stray/malformed reference shape, is
	// the failed arm — never a guessed arm.
	if (!isWellFormedFolderReference(attempt.picker.reference)) {
		return { arm: "failed", reasonKey: SETUP_FAILURE_REASON_KEY, autoRetry: false };
	}
	// The honest all-or-nothing (S01-1): every remaining leg must have run AND
	// committed — the proof, the first snapshot, and ALL bookkeeping.
	if (attempt.proof === null || attempt.proof.status !== "proven") {
		return { arm: "failed", reasonKey: SETUP_FAILURE_REASON_KEY, autoRetry: false };
	}
	if (attempt.snapshot === null || attempt.snapshot.committed !== true) {
		return { arm: "failed", reasonKey: SETUP_FAILURE_REASON_KEY, autoRetry: false };
	}
	if (attempt.bookkeeping === null || attempt.bookkeeping.committed !== true) {
		return { arm: "failed", reasonKey: SETUP_FAILURE_REASON_KEY, autoRetry: false };
	}
	return { arm: "configured", timestamp: attempt.snapshot.timestamp };
}
