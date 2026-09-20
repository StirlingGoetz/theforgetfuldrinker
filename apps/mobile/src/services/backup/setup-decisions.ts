// Story 7.1 RED SCAFFOLD — the setup decision module, intentionally NOT implemented.
// Every invocation throws the fail-closed scaffold marker so the binding interleave
// families "permission-persistence" (S01-3/S01-4) and "failure/cancel" (S01-2/S01-5)
// fail BEHAVIORALLY with expected-vs-received assertions — never an import/compile/
// skip/zero-work RED (the 3.8 `draft-payload.ts` scaffold precedent). Story 7.1 DEV
// Task 2 REPLACES this stub, never extends it; names are scaffold-suggested, final
// at implementation (the failed arm's reasonKey rides a frozen-cell REFERENCE, never
// inline copy — NFR-9; the cell itself is DEV Task 6's additive en.ts work, untouched
// by this scaffold).
//
// Planned contract (test-design-story-7-1 §7.1-UNIT-004; story AC clauses (a),(e),(f)):
// pure / copy-free / store-free — consumes ONLY the setup attempt record and returns
// the page arm. The honest all-or-nothing: configured ONLY when permission persisted
// + round-trip proven + first snapshot committed + ALL bookkeeping committed; a
// canceled picker (`granted: false`) is the silent no-op arm; every failure —
// absent/stray persisted reference, refused proof, failed snapshot, failed or absent
// bookkeeping — is the SAME failed arm (frozen reason cell reference, manual retry
// only, button stays live) with NO partial truth attached.

import { notImplemented } from "./ports.ts";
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
 * Module-LOCAL reference to the frozen failure-reason cell (suggested key; TEXT and
 * key bytes bind at DEV Task 6). Never inline copy — the module stays copy-free.
 */
export const SETUP_FAILURE_REASON_KEY = "settingsBackupFailureReason";

export type SetupDecision =
	| { arm: "canceled" }
	| { arm: "configured"; timestamp: string }
	| { arm: "failed"; reasonKey: typeof SETUP_FAILURE_REASON_KEY; autoRetry: false };

export function decideSetupOutcome(_attempt: SetupAttempt): SetupDecision {
	notImplemented("decideSetupOutcome");
}
