// Story 7.1 ATDD RED scaffold — test-design-story-7-1 §7.1-UNIT-004, the BINDING
// interleave families "permission-persistence" (S01-3/S01-4) and "failure/cancel"
// (S01-2/S01-5) (story Task 1). The setup decision seam (`setup-decisions.ts`) is a
// scaffold stub whose every invocation throws the deliberate fail-closed marker, so
// each case below fails BEHAVIORALLY with the planned contract assertion and the
// marker as the received value — an import, compile, skip, or zero-work failure is
// never an acceptable RED. Story 7.1 DEV Task 2 replaces the stub, never extends it.
//
// The module is pure / copy-free / store-free: these arms feed plain attempt
// records and assert plain decision arms — no store, no RN, no IO, no device
// (S01-1's full all-or-nothing matrix and S01-6's malformed-input corpus are the
// DEV leaf's planned cases, not this scaffold's dispatch floor).

import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { type BackupFolderReference, SCAFFOLD_MARKER_PREFIX } from "./ports.ts";
import {
	decideSetupOutcome,
	SETUP_FAILURE_REASON_KEY,
	type SetupAttempt,
	type SetupBookkeepingStep,
	type SetupDecision,
	type SetupSnapshotStep,
} from "./setup-decisions.ts";

/**
 * Converts the scaffold marker into the case's expected-vs-received failure line
 * (the planned contract assertion with the marker as the received value). Any
 * non-marker error is real behavior and propagates untouched.
 */
function plannedCall<T>(caseId: string, call: () => T): T {
	try {
		return call();
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		if (message.includes(SCAFFOLD_MARKER_PREFIX)) {
			assert.fail(
				`${caseId} RED: expected the planned setup-decision arm, received the scaffold marker: ${message}`,
			);
		}
		throw error;
	}
}

const WELL_FORMED_REFERENCE: BackupFolderReference = {
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ABackups",
	displayName: "Backups",
};

const COMMITTED_TIMESTAMP = "2026-09-20T12:00:00.000Z";

const PROVEN = { status: "proven" } as const;

const grantedNoPersistence = {
	granted: true,
	reference: null,
} as const;

const grantedWellFormed = {
	granted: true,
	reference: WELL_FORMED_REFERENCE,
} as const;

function attemptWith(
	picker: SetupAttempt["picker"],
	overrides: Partial<Pick<SetupAttempt, "proof" | "snapshot" | "bookkeeping">> = {},
): SetupAttempt {
	return { picker, proof: null, snapshot: null, bookkeeping: null, ...overrides };
}

const FAILED_ARM: SetupDecision = {
	arm: "failed",
	reasonKey: SETUP_FAILURE_REASON_KEY,
	autoRetry: false,
};

describe("Story 7.1 setup decision arms acceptance (7.1-UNIT-004 ATDD RED scaffold)", () => {
	test("7.1-UNIT-004 S01-2 [P0] the canceled arm: {granted: false} → canceled, NOTHING enqueued, no error/message decision, no state change (UX-DR8)", () => {
		const decision = plannedCall("7.1-S01-2", () =>
			decideSetupOutcome(attemptWith({ granted: false })),
		);
		// The canceled arm is EXACTLY the no-op: no reason cell, no retry fields, no
		// configured/timestamp payload — a picker dismissal before ANY enqueue has
		// nothing to apply (the structural no-state-change pin at decision level).
		assert.deepEqual<SetupDecision>(decision, { arm: "canceled" });
		assert.equal(
			"reasonKey" in decision,
			false,
			"a canceled picker never carries the failure reason (UX-DR8: never an error, never a message)",
		);
	});

	test("7.1-UNIT-004 S01-3 [P0] refused/absent-persisted permission → the failed arm: the frozen reason cell reference, button live (manual retry only, NO auto-retry)", () => {
		// (a) The grant never yielded a persisted permission (reference absent).
		const absentPersisted = plannedCall("7.1-S01-3a", () =>
			decideSetupOutcome(attemptWith(grantedNoPersistence)),
		);
		assert.deepEqual<SetupDecision>(absentPersisted, FAILED_ARM);
		// (b) The OS refuses the write during the proof — failure at that step lands
		// on the SAME failed arm (failure at ANY step is one surface, NFR-9).
		const refusedProof = plannedCall("7.1-S01-3b", () =>
			decideSetupOutcome(
				attemptWith(grantedWellFormed, {
					proof: { status: "failed", failedStep: "write", cause: "write-failed" },
				}),
			),
		);
		assert.deepEqual<SetupDecision>(refusedProof, FAILED_ARM);
		// The reason is a frozen-cell REFERENCE (the suggested key), never inline copy.
		const failedArm = absentPersisted as Extract<SetupDecision, { arm: "failed" }>;
		assert.equal(failedArm.reasonKey, "settingsBackupFailureReason");
		assert.equal(failedArm.autoRetry, false, "manual retry only — NO auto-retry");
	});

	test("7.1-UNIT-004 S01-4 [P0] the permission-persistence reference decision: a granted picker WITHOUT persistence (absent/stray reference) → the failed arm; the persisted reference is the ONLY State B source", () => {
		// Absent persistence (reference null) is the failed arm…
		const absent = plannedCall("7.1-S01-4a", () =>
			decideSetupOutcome(attemptWith(grantedNoPersistence)),
		);
		assert.deepEqual<SetupDecision>(absent, FAILED_ARM);
		// …and so is EVERY stray/malformed reference shape (exact-shape validation —
		// never a guessed arm; the persisted reference is the ONLY State B source).
		const strayReferences: unknown[] = [
			{ platform: "windows-explorer", uri: "C:\\Backups", displayName: "Backups" },
			{ platform: "android-saf", uri: "", displayName: "Backups" },
			{ platform: "android-saf", uri: "content://tree/primary%3ABackups" },
			{ platform: "android-saf", displayName: "Backups" },
			{ uri: "content://tree/primary%3ABackups", displayName: "Backups" },
			"content://tree/primary%3ABackups",
			42,
			null,
		];
		strayReferences.forEach((stray, index) => {
			const decision = plannedCall(`7.1-S01-4b[${index}]`, () =>
				decideSetupOutcome(attemptWith({ granted: true, reference: stray })),
			);
			assert.deepEqual<SetupDecision>(decision, FAILED_ARM);
		});
		// Positive control: a WELL-FORMED persisted reference with every later step
		// committed is the ONLY thing that reaches the configured arm (State B).
		const configured = plannedCall("7.1-S01-4c", () =>
			decideSetupOutcome(
				attemptWith(grantedWellFormed, {
					proof: PROVEN,
					snapshot: { committed: true, timestamp: COMMITTED_TIMESTAMP },
					bookkeeping: { committed: true },
				}),
			),
		);
		assert.deepEqual<SetupDecision>(configured, {
			arm: "configured",
			timestamp: COMMITTED_TIMESTAMP,
		});
	});

	test("7.1-UNIT-004 S01-5 [P0] meta-bookkeeping failure at any step → the failed arm with NO partial truth (no configured flag, no timestamp carried on failure)", () => {
		// (a) Bookkeeping ran and failed after the snapshot committed.
		const failedBookkeeping = plannedCall("7.1-S01-5a", () =>
			decideSetupOutcome(
				attemptWith(grantedWellFormed, {
					proof: PROVEN,
					snapshot: { committed: true, timestamp: COMMITTED_TIMESTAMP },
					bookkeeping: { committed: false },
				}),
			),
		);
		assert.deepEqual<SetupDecision>(failedBookkeeping, FAILED_ARM);
		// (b) Bookkeeping never ran (the attempt ended before it — honestly absent).
		const absentBookkeeping = plannedCall("7.1-S01-5b", () =>
			decideSetupOutcome(
				attemptWith(grantedWellFormed, {
					proof: PROVEN,
					snapshot: { committed: true, timestamp: COMMITTED_TIMESTAMP },
					bookkeeping: null,
				}),
			),
		);
		assert.deepEqual<SetupDecision>(absentBookkeeping, FAILED_ARM);
		// No partial truth: the failed arm NEVER carries the snapshot's timestamp as
		// configured truth — a committed snapshot without committed bookkeeping
		// honestly re-opens State A (the crash-window class).
		assert.equal("timestamp" in failedBookkeeping, false);
		assert.equal("timestamp" in absentBookkeeping, false);
	});

	// Story 7.1 DEV extension (test-design-story-7-1 §7.1-UNIT-004 S01-1/S01-6 —
	// the DEV leaf's planned cases, authored with DEV Tasks 2–4): the honest
	// all-or-nothing matrix and the malformed-input fail-closed corpus over the
	// SAME pure module (no store, no RN, no IO, no copy).

	describe("Story 7.1 setup decision all-or-nothing + fail-closed acceptance (7.1-UNIT-004 DEV)", () => {
		test("7.1-UNIT-004 S01-1 [P0] the honest all-or-nothing matrix: configured ONLY when permission persisted + round-trip proven + first snapshot committed + ALL bookkeeping committed", () => {
			const committedSnapshot: SetupSnapshotStep = {
				committed: true,
				timestamp: COMMITTED_TIMESTAMP,
			};
			const committedBookkeeping: SetupBookkeepingStep = { committed: true };
			// The single configured arm: every leg present AND committed.
			const configured = decideSetupOutcome(
				attemptWith(grantedWellFormed, {
					proof: PROVEN,
					snapshot: committedSnapshot,
					bookkeeping: committedBookkeeping,
				}),
			);
			assert.deepEqual<SetupDecision>(configured, {
				arm: "configured",
				timestamp: COMMITTED_TIMESTAMP,
			});
			// EVERY one-leg-missing/failed combination lands on the SAME failed arm —
			// the honest all-or-nothing has no partial-credit arms.
			const oneLegDown: Array<[string, SetupAttempt]> = [
				[
					"proof absent",
					attemptWith(grantedWellFormed, {
						snapshot: committedSnapshot,
						bookkeeping: committedBookkeeping,
					}),
				],
				[
					"proof failed",
					attemptWith(grantedWellFormed, {
						proof: { status: "failed", failedStep: "read", cause: "read-failed" },
						snapshot: committedSnapshot,
						bookkeeping: committedBookkeeping,
					}),
				],
				[
					"snapshot absent",
					attemptWith(grantedWellFormed, { proof: PROVEN, bookkeeping: committedBookkeeping }),
				],
				[
					"snapshot failed",
					attemptWith(grantedWellFormed, {
						proof: PROVEN,
						snapshot: { committed: false },
						bookkeeping: committedBookkeeping,
					}),
				],
				[
					"bookkeeping absent",
					attemptWith(grantedWellFormed, { proof: PROVEN, snapshot: committedSnapshot }),
				],
				[
					"bookkeeping failed",
					attemptWith(grantedWellFormed, {
						proof: PROVEN,
						snapshot: committedSnapshot,
						bookkeeping: { committed: false },
					}),
				],
			];
			for (const [label, attempt] of oneLegDown) {
				const decision = decideSetupOutcome(attempt);
				assert.deepEqual<SetupDecision>(
					decision,
					FAILED_ARM,
					`the ${label} leg must fail the whole setup (all-or-nothing)`,
				);
				assert.equal(
					"timestamp" in decision,
					false,
					`the ${label} leg never carries configured truth`,
				);
			}
		});

		test("7.1-UNIT-004 S01-6 [P0] decision purity + the malformed-input fail-closed corpus: structurally invalid attempt records raise TypeError — a guessed arm is never invented", () => {
			// Purity: the decision consumes ONLY the attempt record (no seams, no IO,
			// no copy) — the reason rides the frozen-cell REFERENCE.
			assert.equal(SETUP_FAILURE_REASON_KEY, "settingsBackupFailureReason");
			// The malformed-input corpus: every structurally invalid record fails
			// closed with TypeError.
			const malformed: Array<[string, unknown]> = [
				["non-object attempt", null],
				["array attempt", []],
				["string attempt", "granted"],
				["picker missing", { proof: null, snapshot: null, bookkeeping: null }],
				[
					"picker non-object",
					{ picker: "granted", proof: null, snapshot: null, bookkeeping: null },
				],
				[
					"granted non-boolean",
					{ picker: { granted: "yes" }, proof: null, snapshot: null, bookkeeping: null },
				],
				[
					"proof non-object",
					{ picker: grantedWellFormed, proof: "proven", snapshot: null, bookkeeping: null },
				],
				[
					"proof unknown status",
					{
						picker: grantedWellFormed,
						proof: { status: "maybe" },
						snapshot: null,
						bookkeeping: null,
					},
				],
				[
					"snapshot non-object",
					{ picker: grantedWellFormed, proof: PROVEN, snapshot: 7, bookkeeping: null },
				],
				[
					"snapshot committed non-boolean",
					{
						picker: grantedWellFormed,
						proof: PROVEN,
						snapshot: { committed: "yes" },
						bookkeeping: null,
					},
				],
				[
					"snapshot committed without timestamp",
					{
						picker: grantedWellFormed,
						proof: PROVEN,
						snapshot: { committed: true },
						bookkeeping: null,
					},
				],
				[
					"bookkeeping non-object",
					{ picker: grantedWellFormed, proof: PROVEN, snapshot: null, bookkeeping: [] },
				],
				[
					"bookkeeping committed non-boolean",
					{
						picker: grantedWellFormed,
						proof: PROVEN,
						snapshot: null,
						bookkeeping: { committed: 1 },
					},
				],
			];
			for (const [label, attempt] of malformed) {
				assert.throws(
					() => decideSetupOutcome(attempt as SetupAttempt),
					TypeError,
					`the ${label} record must fail closed`,
				);
			}
			// The WELL-FORMED arms never throw for merely UNSET legs (null legs are the
			// honest "never reached" record, not malformed input).
			assert.deepEqual<SetupDecision>(
				decideSetupOutcome(attemptWith(grantedWellFormed)),
				FAILED_ARM,
			);
			assert.deepEqual<SetupDecision>(decideSetupOutcome(attemptWith({ granted: false })), {
				arm: "canceled",
			});
		});
	});
});
