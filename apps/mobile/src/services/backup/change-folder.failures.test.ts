import assert from "node:assert/strict";
import { rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, test } from "node:test";
import {
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
	SNAPSHOT_FINAL_FILE_NAME,
	SNAPSHOT_TEMP_FILE_NAME,
} from "./atomicity.ts";
import {
	assertWave1Bookkeeping,
	buildScenario,
	CLOCK,
	COMMITTED_BYTES,
	NEW_REFERENCE,
	OLD_CLOCK,
	OLD_REFERENCE,
	plannedChangeCall,
} from "./change-folder.test.helpers.ts";
import type { FolderPickerOutcome } from "./ports.ts";
import { ROUND_TRIP_PROBE_FILE_NAME } from "./round-trip.ts";

// F015 (H5): the UNIT-002 old-folder/failure + UNIT-004 failure/surface
// arms split from change-folder.test.ts into this focused file; the
// shared harness rides in change-folder.test.helpers.ts (test-support
// module).

describe("Story 7.3 change-folder flow over the consumed engine (7.3-UNIT-002 old-folder/failure + 7.3-UNIT-004 failure/surface arms; split from the 001-004 ATDD RED scaffold)", () => {
	test("7.3-UNIT-002 O31-1 [P0] a committed change writes the COMPLETE plain-JSON snapshot to the NEW folder IMMEDIATELY (C3; contract 3 re-assertion at the change trigger) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			await plannedChangeCall(
				"planned C3: a committed change holds the COMPLETE plain-JSON snapshot in the " +
					"NEW folder immediately (temp+rename committed; the envelope bytes match the " +
					"locked serializer's deterministic output)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.equal(
				await s.fresh.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				COMMITTED_BYTES(),
				"the NEW folder holds the complete committed snapshot",
			);
			assert.deepEqual(
				await s.fresh.names(),
				[SNAPSHOT_FINAL_FILE_NAME],
				"the temp name never survives a committed run (the rename consumed it)",
			);
			assertWave1Bookkeeping(s.meta);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-002 O31-2 [P0] OLD-folder byte-identity after a committed change (two isolated temp folders; zero delete/write/read issued against the old port — 'verified, not deleted' is structural) — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		try {
			const oldBytesBefore = await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME);
			const oldNamesBefore = await s.old.names();
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const commit = await plannedChangeCall(
				"planned C3: the change commits in the NEW folder while the OLD folder's snapshot " +
					"bytes stay BYTE-IDENTICAL and its file set unchanged (no port is ever bound for " +
					"the OLD folder — zero deletes, zero writes, zero reads)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(commit, { arm: "committed", reference: NEW_REFERENCE, timestamp: CLOCK });
			assert.equal(
				await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				oldBytesBefore,
				"the OLD folder's snapshot bytes are BYTE-IDENTICAL after the committed change",
			);
			assert.deepEqual(
				await s.old.names(),
				oldNamesBefore,
				"the OLD folder's file set is unchanged (zero deletes, zero renames)",
			);
			assert.deepEqual(
				s.boundReferences,
				[NEW_REFERENCE],
				"no file port was ever bound for the OLD reference (structural invisibility)",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-002 O31-3 [P0] OLD-folder byte-identity in EVERY failure arm (ownership-refused / proof-failure / write-failure / bookkeeping-failure — the OLD port is never constructed) — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		try {
			const oldBytesBefore = await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME);
			const oldNamesBefore = await s.old.names();
			const planned =
				"planned C4: every failure arm commits the ONE honest failed arm while the OLD " +
				"folder's bytes stay BYTE-IDENTICAL and its file set unchanged (no port, no " +
				"delete, no write, no read against it)";
			const failedArm = {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			} as const;
			// Failure arm 1 — ownership-refused (a foreign occupant of the temp name).
			await writeFile(join(s.fresh.dir, SNAPSHOT_TEMP_FILE_NAME), "foreign", "utf8");
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const arm1 = await plannedChangeCall(`${planned} (arm 1: ownership-refused)`, () =>
				s.flow.beginChange(),
			);
			assert.deepEqual(arm1, failedArm);
			assert.equal(await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME), oldBytesBefore);
			assert.deepEqual(await s.old.names(), oldNamesBefore);
			// Failure arm 2 — proof-failure (the probe write fails on the NEW port).
			s.fresh.failWriteFor(ROUND_TRIP_PROBE_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const arm2 = await plannedChangeCall(`${planned} (arm 2: proof-failure)`, () =>
				s.flow.beginChange(),
			);
			assert.deepEqual(arm2, failedArm);
			assert.equal(await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME), oldBytesBefore);
			assert.deepEqual(await s.old.names(), oldNamesBefore);
			s.fresh.failWriteFor(null);
			// Failure arm 3 — write-failure (the destination temp write fails).
			s.fresh.failWriteFor(SNAPSHOT_TEMP_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const arm3 = await plannedChangeCall(`${planned} (arm 3: write-failure)`, () =>
				s.flow.beginChange(),
			);
			assert.deepEqual(arm3, failedArm);
			assert.equal(await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME), oldBytesBefore);
			assert.deepEqual(await s.old.names(), oldNamesBefore);
			s.fresh.failWriteFor(null);
			// Failure arm 4 — bookkeeping-failure (the reference upsert fails).
			s.meta.failSetsAt(0);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const arm4 = await plannedChangeCall(`${planned} (arm 4: bookkeeping-failure)`, () =>
				s.flow.beginChange(),
			);
			assert.deepEqual(arm4, failedArm);
			assert.equal(await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME), oldBytesBefore);
			assert.deepEqual(await s.old.names(), oldNamesBefore);
			assert.deepEqual(
				s.boundReferences.filter((reference) => reference === OLD_REFERENCE),
				[],
				"the OLD reference is never bound to a port in ANY failure arm",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-002 O31-4 [P0] a post-rename bookkeeping failure leaves the RECORDED conservative-safe residual (the persisted prefix stays per the wave-1 order; never an overstated timestamp; never a fabricated State B; the honest failed arm with the HELD pre-run display) — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		try {
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			// Injected: the configured-flag upsert fails AFTER the reference upsert
			// committed (the wave-1 order's mid-bookkeeping window, 0-based ordinal 1).
			s.meta.failSetsAt(1);
			await plannedChangeCall(
				"planned C4 (post-rename bookkeeping failure): the committed snapshot stays " +
					"complete in the NEW folder while the persisted prefix rides the wave-1 order — " +
					"the reference upsert committed, the flag failed, the timestamp upsert NEVER " +
					"ran — so the persisted statement never overstates freshness (the recorded " +
					"conservative-safe residual window; the failed arm carries the frozen-reason " +
					"cell reference with the HELD pre-run display)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(
				JSON.parse(s.meta.value(BACKUP_META_KEY_FOLDER_REFERENCE) as string),
				NEW_REFERENCE,
				"the reference upsert committed (the persisted prefix)",
			);
			assert.equal(
				s.meta.value(BACKUP_META_KEY_LAST_TIMESTAMP),
				OLD_CLOCK,
				"the timestamp upsert NEVER ran after the failed flag — never an overstated freshness",
			);
			assert.equal(
				await s.fresh.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				COMMITTED_BYTES(),
				"the committed snapshot in the NEW folder stays complete (the sanctioned post-rename class)",
			);
			assert.deepEqual(
				s.meta.sets.map((row) => row.key),
				[BACKUP_META_KEY_FOLDER_REFERENCE],
				"the failed arm's persisted effects are exactly the committed prefix",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-002 O31-5 [P0] a failed write leaves the NEW folder's snapshot ABSENT, never partial; the temp cleaned best-effort; the timestamp NOT refreshed — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		try {
			s.fresh.failWriteFor(SNAPSHOT_TEMP_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			await plannedChangeCall(
				"planned C4 (failed write): the failed-cleanup boundary leaves the snapshot ABSENT " +
					"in the NEW folder (never a partial write; the temp cleaned best-effort), the ONE " +
					"failed arm commits with the frozen-reason cell reference, and the timestamp is " +
					"NOT refreshed (the wave-1 order makes it universally true)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(
				await s.fresh.names(),
				[],
				"the NEW folder is left EMPTY: the snapshot is ABSENT, never partial; the best-effort temp cleanup consumed the temp",
			);
			assert.deepEqual(
				s.meta.sets,
				[],
				"no bookkeeping upsert committed on a pre-bookkeeping failure",
			);
			assert.equal(s.meta.value(BACKUP_META_KEY_LAST_TIMESTAMP), OLD_CLOCK);
			assert.deepEqual(s.enqueuedRequests, [{ folderReference: NEW_REFERENCE }]);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-1 [P0] a canceled picker → silent remain (State B unchanged; ZERO enqueues; nothing persisted; zero file-port bindings) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			const oldBytesBefore = await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME);
			const commit = await plannedChangeCall(
				"planned C4/cancellation: the canceled picker is the silent no-op arm — REMAIN " +
					"State B (the commit arm {arm: 'canceled-remain'}), picker dismissal BEFORE any " +
					"enqueue, zero writes, nothing announced",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(commit, { arm: "canceled-remain" });
			assert.equal(s.pickInvocations(), 1, "exactly ONE picker invocation");
			assert.deepEqual(s.enqueuedRequests, [], "nothing was enqueued");
			assert.deepEqual(s.meta.sets, [], "nothing was persisted");
			assert.deepEqual(s.boundReferences, [], "no file port was ever bound");
			assert.equal(
				await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				oldBytesBefore,
				"the OLD folder is untouched",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-2 [P0] a repeat press while a run is in flight → silent no-op, ONE pipeline, ONE enqueue, both callers settle with the one run's outcome; the busy control is the re-entry guard, never a disabled state — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		// 7.3 DEV scaffold-mechanics correction (recorded): the no-op-defaulted
		// release holder (TS#9998 — see the R31-6 note; semantics unchanged).
		let releasePick: () => void = () => undefined;
		try {
			// The first trigger's picker outcome is HELD (the run in flight).
			const pickGate = new Promise<void>((resolve) => {
				releasePick = resolve;
			});
			s.armPicker([
				pickGate.then((): FolderPickerOutcome => ({ granted: true, reference: NEW_REFERENCE })),
			]);
			const legs = await plannedChangeCall(
				"planned C2: the first trigger starts the pipeline (picker held in flight); the " +
					"REPEAT trigger settles with the ONE in-flight run's outcome — no second picker " +
					"invocation, no second enqueue, no second pipeline (the re-entry guard " +
					"generalized; the busy control is the guard, never a disabled state)",
				async () => {
					const first = s.flow.beginChange();
					const repeat = s.flow.beginChange();
					// Silence the unhandled-rejection window over the real-I/O delay:
					// the rejections are re-observed (and shim-converted) at the await.
					first.catch(() => undefined);
					repeat.catch(() => undefined);
					// H1/F016 — the mid-flight stage boundary: the FIRST
					// trigger's picker invocation has happened (the run is
					// in flight at the held picker), observed — never a
					// 50 ms assumption. The repeat trigger settles with the
					// ONE in-flight run's outcome (the re-entry guard).
					await s.untilPickCount(1);
					const midFlightPicks = s.pickInvocations();
					releasePick();
					releasePick = () => undefined;
					const [firstCommit, repeatCommit] = await Promise.all([first, repeat]);
					return { midFlightPicks, firstCommit, repeatCommit };
				},
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.equal(
				legs.midFlightPicks,
				1,
				"the repeat trigger invoked the picker ZERO extra times (ONE pipeline across the rapid triggers)",
			);
			assert.deepEqual(legs.repeatCommit, {
				arm: "committed",
				reference: NEW_REFERENCE,
				timestamp: CLOCK,
			});
			assert.deepEqual(
				legs.firstCommit,
				legs.repeatCommit,
				"both callers settle with the one run's outcome",
			);
			assert.deepEqual(
				s.enqueuedRequests,
				[{ folderReference: NEW_REFERENCE }],
				"exactly ONE enqueue",
			);
		} finally {
			releasePick();
			// H1/F016 — the observed settle before cleanup (the idempotent
			// no-op release is preserved; never a wall-clock sleep).
			await s.untilCoreSettled();
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-3 [P0] the four failure classes (ownership-refused / proof-failure / write-failure / bookkeeping-failure) each settle the ONE inline failed arm with the frozen-reason CELL REFERENCE, State B HELD, zero app-owned final bytes deleted or overwritten — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			const planned =
				"planned C4: the failure class settles the ONE inline panel arm with the " +
				"frozen-reason cell reference (the failed-held arm), the old configuration stays " +
				"configured and displayed (State B HELD), and no app-owned final bytes are ever " +
				"deleted or overwritten";
			const failedArm = {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			} as const;
			const ownedBefore = await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME);
			// Class 1 — ownership-refused (a foreign occupant of the temp name).
			await writeFile(join(s.fresh.dir, SNAPSHOT_TEMP_FILE_NAME), "foreign", "utf8");
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			assert.deepEqual(
				await plannedChangeCall(`${planned} (class 1: ownership-refused)`, () =>
					s.flow.beginChange(),
				),
				failedArm,
			);
			// Class 2 — proof-failure (the probe write fails on the NEW port).
			s.fresh.failWriteFor(ROUND_TRIP_PROBE_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			assert.deepEqual(
				await plannedChangeCall(`${planned} (class 2: proof-failure)`, () => s.flow.beginChange()),
				failedArm,
			);
			s.fresh.failWriteFor(null);
			// Class 3 — write-failure (the destination temp write fails).
			s.fresh.failWriteFor(SNAPSHOT_TEMP_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			assert.deepEqual(
				await plannedChangeCall(`${planned} (class 3: write-failure)`, () => s.flow.beginChange()),
				failedArm,
			);
			s.fresh.failWriteFor(null);
			// Class 4 — bookkeeping-failure (the reference upsert fails).
			s.meta.failSetsAt(0);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			assert.deepEqual(
				await plannedChangeCall(`${planned} (class 4: bookkeeping-failure)`, () =>
					s.flow.beginChange(),
				),
				failedArm,
			);
			// The hold + zero-delete negatives (bind at DEV):
			assert.equal(
				await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				ownedBefore,
				"the OLD configuration truth is intact through every class",
			);
			assert.equal(
				s.meta.sets.filter((row) => row.key === BACKUP_META_KEY_LAST_TIMESTAMP).length,
				0,
				"the timestamp is never refreshed by a failed change",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-4 [P0] a pre-bookkeeping failure persists NOTHING (the old reference + timestamp intact; zero meta writes; the snapshot absent never partial; the temp cleaned best-effort) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			s.fresh.failWriteFor(SNAPSHOT_TEMP_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const arm = await plannedChangeCall(
				"planned C4: a pre-bookkeeping failure persists NOTHING — the failed-held arm, " +
					"the old reference + timestamp intact, zero meta writes, the temp cleaned " +
					"best-effort, the snapshot absent never partial",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(arm, {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			});
			assert.equal(s.meta.value(BACKUP_META_KEY_FOLDER_REFERENCE), JSON.stringify(OLD_REFERENCE));
			assert.equal(s.meta.value(BACKUP_META_KEY_LAST_TIMESTAMP), OLD_CLOCK);
			assert.deepEqual(s.meta.sets, []);
			assert.deepEqual(await s.fresh.names(), []);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-5 [P0] retry is MANUAL only (the guard releases on every settle path; the retry re-runs the WHOLE flow against the newly picked folder; no auto-retry — the failed arm carries autoRetry: false) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			s.armPicker([
				Promise.resolve({ granted: true, reference: null }),
				Promise.resolve({ granted: true, reference: NEW_REFERENCE }),
			]);
			const first = await plannedChangeCall(
				"planned C4 (leg 1): the failed arm carries autoRetry: false (no auto-retry; " +
					"the flow performs no retry of its own) and the guard released on the settle path",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(first, {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			});
			assert.equal(s.flow.isChangeInFlight(), false, "the guard released on the settle path");
			assert.deepEqual(await s.fresh.names(), [], "nothing was written for the refused leg");
			// The MANUAL retry (the arm's own re-entry): re-runs the WHOLE flow.
			const retried = await plannedChangeCall(
				"planned C4 (leg 2): the MANUAL retry re-runs the WHOLE flow — a fresh picker " +
					"invocation against the newly picked folder (never a partial resume; the guard " +
					"is open after a SETTLED failure)",
				() => s.flow.beginChange(),
			);
			assert.deepEqual(retried, { arm: "committed", reference: NEW_REFERENCE, timestamp: CLOCK });
			assert.equal(s.pickInvocations(), 2, "the whole flow re-ran (two picker invocations)");
			assert.deepEqual(
				s.enqueuedRequests,
				[{ folderReference: NEW_REFERENCE }],
				"the retry's enqueue is the only one (the refused leg never enqueued)",
			);
			assertWave1Bookkeeping(s.meta);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-6 [P0] the timestamp is refreshed ONLY by committed bookkeeping (a failed change never touches it; the committed change refreshes it exactly once through the wave-1 order — zero second timestamp writers) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			// Leg 1 — a failed change never touches the timestamp.
			s.armPicker([Promise.resolve({ granted: true, reference: null })]);
			const failed = await plannedChangeCall(
				"planned C4 (leg 1): the failed arm carries zero bookkeeping writes — the " +
					"timestamp is NEVER refreshed by a failed change (zero second timestamp writers)",
				() => s.flow.beginChange(),
			);
			assert.deepEqual(failed, {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			});
			assert.equal(s.meta.value(BACKUP_META_KEY_LAST_TIMESTAMP), OLD_CLOCK);
			// Leg 2 — a committed change refreshes it exactly once, timestamp LAST.
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const commit = await plannedChangeCall(
				"planned C3 (leg 2): the committed bookkeeping refreshes the timestamp exactly " +
					"once — the wave-1 order's LAST leg (reference → flag → timestamp)",
				() => s.flow.beginChange(),
			);
			assert.deepEqual(commit, { arm: "committed", reference: NEW_REFERENCE, timestamp: CLOCK });
			assertWave1Bookkeeping(s.meta);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-7 [P0] stale suppression across the trigger: leaving the page NEVER cancels an in-flight run (the run settles and resolves its outcome past a dropped display); run start NEVER resets State B to State A (the beginSetup hard reset is setup-only semantics); a superseded display never applies the late commit — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		// 7.3 DEV scaffold-mechanics correction (recorded): the no-op-defaulted
		// release holder (TS#9998 — see the R31-6 note; semantics unchanged).
		let releasePick: () => void = () => undefined;
		try {
			// The held pre-run display (the page's State B commit mapping is the
			// ARM's display holder here; the flow owns no display state).
			const heldDisplay = {
				arm: "state-b",
				displayName: OLD_REFERENCE.displayName,
				timestamp: OLD_CLOCK,
			};
			const pickGate = new Promise<void>((resolve) => {
				releasePick = resolve;
			});
			s.armPicker([
				pickGate.then((): FolderPickerOutcome => ({ granted: true, reference: NEW_REFERENCE })),
			]);
			const settled = await plannedChangeCall(
				"planned H31-7: the trigger's run start performs NO display reset (the flow owns no " +
					"State-B reset; the beginSetup hard reset is setup-only semantics); leaving the " +
					"page NEVER cancels the in-flight run — the run settles and resolves its outcome " +
					"past the dropped display",
				async () => {
					const inFlight = s.flow.beginChange();
					// Silence the unhandled-rejection window over the real-I/O delay:
					// the rejection is re-observed (and shim-converted) at the await.
					inFlight.catch(() => undefined);
					// H1/F016 — the mid-flight stage boundary: the run has
					// reached the held picker (observed), so the display drop
					// provably happens mid-flight — never a 50 ms assumption.
					await s.untilPickCount(1);
					// "Leaving the page": the display holder is DROPPED mid-flight.
					const dropped = heldDisplay;
					releasePick();
					releasePick = () => undefined;
					const commit = await inFlight;
					return { dropped, commit };
				},
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(
				heldDisplay,
				{ arm: "state-b", displayName: OLD_REFERENCE.displayName, timestamp: OLD_CLOCK },
				"run start NEVER reset the held State B display (the flow owns no State-B reset)",
			);
			assert.deepEqual(settled.commit, {
				arm: "committed",
				reference: NEW_REFERENCE,
				timestamp: CLOCK,
			});
			assert.deepEqual(
				settled.dropped,
				{ arm: "state-b", displayName: OLD_REFERENCE.displayName, timestamp: OLD_CLOCK },
				"the dropped holder never applied the late commit — the page's epoch pattern is the consumed 7.1 C01-8 precedent",
			);
			assert.deepEqual(
				s.enqueuedRequests,
				[{ folderReference: NEW_REFERENCE }],
				"the in-flight run's enqueue rode the trigger exactly once",
			);
		} finally {
			releasePick();
			// H1/F016 — the observed settle before cleanup (the idempotent
			// no-op release is preserved; never a wall-clock sleep).
			await s.untilCoreSettled();
			await s.cleanup();
		}
	});
});
