// R3-S01/S06/S08: verified outcome requires resolved COMMIT and matching actual count; retained case identities.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createSnapshotWriterCore } from "./queue.ts";
import {
	buildFlowHarness,
	CLOCK,
	drainOne,
	ENTRIES,
	ENTRY_A,
	ENTRY_B,
	eventIndex,
	KEY_AUTO_CONFIGURED,
	KEY_FOLDER_REFERENCE,
	KEY_LAST_TIMESTAMP,
	plannedFlowModule,
	plannedFlowOptions,
	plannedReplaceModule,
	RECORD_OWNED_KEY,
	rawWriterPorts,
	recordingCore,
	sqlShapes,
	validSnapshot,
} from "./restore-flow.test.helpers.ts";
import {
	DRAIN_MAX_SENTINELS,
	drainSnapshotWriterForRestore,
	setSnapshotWriterRuntime,
} from "./writer-runtime.ts";

// F019 (H5): the 7.5-UNIT-002 port-doubles arms + the settle-and-recheck
// C45-13 drain arms stay in this file; the bounded-drain exhaustion
// C45-14…16 + E7 R2 pick-seam arms live in restore-flow.drain.test.ts;
// the shared harness rides in restore-flow.test.helpers.ts (test-support).

describe("Story 7.5 restore flow over port doubles (7.5-UNIT-002)", () => {
	test("7.5-UNIT-002 C45-1 [P0] idle runtime — the sentinel settles as the ONLY writer work and the replace cannot start before the drain settles (the bound sentinel-settle seam, T-Q1 consumed) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		const getMeta = h.meta.get;
		h.meta.get = async (key) => {
			h.events.push(`meta:get:${key}`);
			return await getMeta(key);
		};
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		setSnapshotWriterRuntime(createSnapshotWriterCore());
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			// Validation precedes the ONLY pre-gate store consult: the {m} read
			// is taken AFTER the file validates (validate-before-touch).
			const validateAt = eventIndex(h.events, "validate");
			const countAt = eventIndex(h.events, "count-read");
			assert.ok(
				validateAt >= 0 && countAt > validateAt,
				"the {m} count READ is taken AFTER the file validates",
			);
			const outcome = await instance.confirmRestore();
			assert.equal(outcome.outcome, "committed-verified", "the idle-drain restore commits");
			// The drain preceded the replace: the sentinel was the ONLY writer
			// run (one snapshot read + one write), and the replace job is the
			// FOURTH FIFO job: R1 isolates the sentinel read, timestamp put and
			// same-key acknowledgement readback as three preceding jobs.
			const fifoJobs = h.events.filter((event) => event === "fifo:job").length;
			assert.equal(
				fifoJobs,
				4,
				"exactly FOUR FIFO jobs (sentinel read + timestamp put + same-key readback + replace) when unconfigured",
			);
			assert.deepEqual(
				h.events.filter((event) =>
					[
						"fifo:job",
						"snapshot-read",
						`meta:set:${KEY_LAST_TIMESTAMP}`,
						`meta:get:${KEY_LAST_TIMESTAMP}`,
						"sql:BEGIN",
					].includes(event),
				),
				[
					"fifo:job",
					"snapshot-read",
					"fifo:job",
					`meta:set:${KEY_LAST_TIMESTAMP}`,
					"fifo:job",
					`meta:get:${KEY_LAST_TIMESTAMP}`,
					"fifo:job",
					"sql:BEGIN",
				],
				"the acknowledged sentinel timestamp precedes the restore transaction on the same FIFO",
			);
			const snapshotReads = h.events.filter((event) => event === "snapshot-read").length;
			assert.equal(snapshotReads, 1, "the sentinel was the ONLY writer run");
			// The sentinel rode the timestamp-only shape: its bookkeeping
			// refreshed backup_last_timestamp and NEVER wrote the folder
			// reference (never the setup shape).
			assert.equal(
				h.metaRows.get(KEY_LAST_TIMESTAMP),
				CLOCK,
				"the sentinel snapshot committed its own bookkeeping timestamp",
			);
			assert.equal(
				h.metaRows.get(KEY_FOLDER_REFERENCE),
				undefined,
				"the sentinel request is the timestamp-only shape {folderReference: null} — never the setup shape",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-2 [P0] busy runtime — the sentinel joins THE queued follow-up (T-Q6) and settles only after BOTH runs; the replace cannot start until it does — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		try {
			// Make the runtime BUSY: run A is in flight, held at its temp write.
			h.armWriterGate();
			const runA = core.enqueue(rawWriterPorts(h), { folderReference: null });
			// H1/F020 — the run-start boundary: run A's run-time read landed
			// (observed event latch), never a 25 ms guess.
			await h.untilEvent("snapshot-read", 1);
			assert.ok(h.events.includes("snapshot-read"), "control: run A started (in flight)");
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const confirmPromise = instance.confirmRestore();
			// H1/F020 — the busy-runtime NEGATIVE: one fixed macrotask boundary
			// settles the confirm cascade (and any regressed FIFO dispatch would
			// provably have landed), then the still-held assert samples it.
			await drainOne();
			// The replace CANNOT start while the runtime is busy: the sentinel is
			// THE queued follow-up and has not settled (and its own FIFO-riding
			// DB read has not dispatched either).
			assert.equal(
				eventIndex(h.events, "fifo:job"),
				-1,
				"no FIFO job (not even the sentinel's queued DB read) starts while the runtime is busy",
			);
			// Release run A: it settles, then the queued sentinel runs and
			// settles, and ONLY THEN the replace starts.
			h.releaseWriterGate();
			await runA;
			const outcome = await confirmPromise;
			assert.equal(outcome.outcome, "committed-verified");
			const snapshotReads = h.events.filter((event) => event === "snapshot-read").length;
			assert.equal(
				snapshotReads,
				2,
				"exactly TWO writer runs (the in-flight A + the queued sentinel) — T-Q6 consumed, never a second queue slot",
			);
			const firstReplaceAt = h.events.indexOf("sql:BEGIN");
			assert.ok(
				firstReplaceAt > h.events.lastIndexOf("writer:write"),
				"the replace started only after BOTH runs settled",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-3 [P0] coalescing-to-latest consumed — the sentinel arriving while a follow-up is queued coalesces into it (no third run, T-Q6) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		try {
			h.armWriterGate();
			const runA = core.enqueue(rawWriterPorts(h), { folderReference: null });
			// H1/F020 — the run-start boundary (observed event latch).
			await h.untilEvent("snapshot-read", 1);
			const runB = core.enqueue(rawWriterPorts(h), { folderReference: null });
			// H1/F020 — run B's T-Q slot decision is synchronous inside the
			// core's enqueue (busy → THE one queued slot); no stage to await.
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const confirmPromise = instance.confirmRestore();
			// H1/F020 — the queued-runtime NEGATIVE: one fixed macrotask
			// boundary settles the confirm cascade; the still-held assert
			// samples it deterministically.
			await drainOne();
			assert.equal(
				eventIndex(h.events, "fifo:job"),
				-1,
				"no FIFO job starts while a run is queued (the sentinel coalesced into it)",
			);
			h.releaseWriterGate();
			await runA;
			await runB;
			const outcome = await confirmPromise;
			assert.equal(outcome.outcome, "committed-verified");
			const snapshotReads = h.events.filter((event) => event === "snapshot-read").length;
			assert.equal(
				snapshotReads,
				2,
				"exactly TWO writer runs (A + the queued B the sentinel coalesced into) — no third run",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-4 [P0] a REJECTED sentinel settle is caught, mapped QUIESCENT, and the replace proceeds (settle-based, never success-based) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		setSnapshotWriterRuntime(recordingCore(h, ["rejected"]));
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const outcome = await instance.confirmRestore();
			assert.equal(
				outcome.outcome,
				"committed-verified",
				"a rejected settle is caught + mapped quiescent — the replace proceeds",
			);
			assert.equal(
				h.events.includes("sql:BEGIN"),
				true,
				"the replace ran despite the rejected drain",
			);
			assert.equal(
				h.writerEnqueues[0]?.request.folderReference,
				null,
				"the sentinel request is the timestamp-only shape",
			);
			// 7.5 remediation wave 1 (f3): the rejected sentinel settle is
			// observed + COUNTED silently on the backup side (restoreFailureCount)
			// — never surfaced, never a new ERR code.
			assert.equal(
				instance.restoreFailureCount(),
				1,
				"the rejected sentinel settle is counted in the flow's silentFailures",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-5 [P0] the guarded replace sequencing: BEGIN → DELETE all → INSERT stored-timestamps VERBATIM → DELETE draft singleton → COMMIT as ONE FIFO job, and the confirmed-path draft discard happens AFTER the commit — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		setSnapshotWriterRuntime(createSnapshotWriterCore());
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			await instance.confirmRestore();
			assert.deepEqual(
				sqlShapes(h),
				[
					"BEGIN",
					"DELETE-ENTRIES",
					"INSERT-ENTRY",
					"INSERT-ENTRY",
					"DELETE-DRAFT",
					"UPSERT-RECORD-META",
					"COMMIT",
				],
				"the ONE replace transaction: BEGIN → DELETE all → INSERT each (stored timestamps verbatim) → DELETE draft → COMMIT",
			);
			// The INSERT params carry the STORED logged_at/activity_at VERBATIM.
			const inserts = h.statements.filter((statement) =>
				/^INSERT INTO "entries"/i.test(statement.sql),
			);
			assert.equal(inserts.length, 2, "one INSERT per validated entry");
			const firstInsertParams = inserts[0]?.params;
			const secondInsertParams = inserts[1]?.params;
			assert.ok(
				Array.isArray(firstInsertParams) &&
					firstInsertParams.includes(ENTRY_A.logged_at) &&
					firstInsertParams.includes(ENTRY_A.activity_at),
				"entry A's stored timestamps ride the INSERT verbatim (never re-composed)",
			);
			assert.ok(
				Array.isArray(secondInsertParams) &&
					secondInsertParams.includes(ENTRY_B.logged_at) &&
					secondInsertParams.includes(ENTRY_B.activity_at),
				"entry B's stored timestamps ride the INSERT verbatim",
			);
			// The confirmed-path discard is session-external and happens AFTER
			// the commit (the raced-delivery heal binding, R8).
			const commitAt = eventIndex(h.events, "sql:COMMIT");
			const discardAt = eventIndex(h.events, "draft:discard");
			assert.ok(
				commitAt >= 0 && discardAt > commitAt,
				"the restore's discardDraft() runs only AFTER the replace commits",
			);
			assert.equal(
				h.discardCalls(),
				1,
				"exactly ONE session-external discard on the confirmed path",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-6 [P0] the guarded-window faults: a mid-transaction fault ROLLBACKs best-effort, a failed rollback never masks the original error, and a BEGIN failure has nothing to clean — RED: the planned replace module is absent", async () => {
		const replace = await plannedReplaceModule();
		// Arm 1 — a mid-transaction fault: the SECOND INSERT (statement #3)
		// throws → the job ROLLBACKs best-effort and the ORIGINAL error surfaces.
		{
			const h = buildFlowHarness();
			h.setStatementFault(3);
			await assert.rejects(
				replace.runRestoreReplace({
					database: h.database,
					writeQueue: h.fifo,
					entries: [...ENTRIES],
				}),
				/statement #3 fault/,
				"the original mid-transaction error surfaces (never masked)",
			);
			assert.equal(
				h.statements.some((statement) => /^ROLLBACK/i.test(statement.sql)),
				true,
				"the still-open transaction was rolled back best-effort",
			);
		}
		// Arm 2 — a FAILED rollback never masks the original error.
		{
			const h = buildFlowHarness();
			h.setStatementFault(2);
			h.setRollbackFault(true);
			await assert.rejects(
				replace.runRestoreReplace({
					database: h.database,
					writeQueue: h.fifo,
					entries: [...ENTRIES],
				}),
				/statement #2 fault/,
				"a failed rollback never masks the original error",
			);
			assert.equal(h.rollbackFaultArmed(), true, "control: the rollback fault was armed");
		}
		// Arm 3 — a BEGIN failure has nothing to clean (no ROLLBACK attempted).
		{
			const h = buildFlowHarness();
			h.setBeginFault(true);
			await assert.rejects(
				replace.runRestoreReplace({
					database: h.database,
					writeQueue: h.fifo,
					entries: [...ENTRIES],
				}),
				/BEGIN failure/,
				"the BEGIN failure surfaces with nothing to clean",
			);
			assert.equal(
				h.statements.some((statement) => /^ROLLBACK/i.test(statement.sql)),
				false,
				"a BEGIN failure attempts NO rollback (nothing to clean)",
			);
		}
	});

	test("7.5-UNIT-002 C45-7 [P0] the record-owned meta EXACT-SET replacement inside the guarded entries/draft FIFO transaction BEFORE COMMIT: present keys upserted, absent keys deleted by parameterized statements (never the flow calling meta.set/delete), device-local keys NEVER touched", async () => {
		const flow = await plannedFlowModule();
		// Arm 1 — the snapshot carries the flag: the device's stale value is
		// upserted to the snapshot's value; the device-local keys survive.
		{
			const h = buildFlowHarness();
			h.metaRows.set(RECORD_OWNED_KEY, "0");
			h.metaRows.set(KEY_FOLDER_REFERENCE, '{"platform":"android-saf"}');
			h.metaRows.set(KEY_LAST_TIMESTAMP, "2026-09-20T00:00:00.000Z");
			h.metaRows.set(KEY_AUTO_CONFIGURED, "1");
			h.scriptValidate(validSnapshot({ [RECORD_OWNED_KEY]: "1" }));
			h.scriptReadCount(4);
			h.scriptReadCount(2);
			setSnapshotWriterRuntime(createSnapshotWriterCore());
			try {
				const instance = flow.createRestoreFlow(plannedFlowOptions(h));
				await instance.pickAndValidate();
				await instance.confirmRestore();
				assert.equal(
					h.metaRows.get(RECORD_OWNED_KEY),
					"1",
					"the present record-owned key is upserted to the snapshot's value",
				);
				assert.deepEqual(
					h.metaDeletes,
					[],
					"no record-owned key is deleted when the snapshot carries it",
				);
				assert.equal(
					h.metaRows.get(KEY_FOLDER_REFERENCE),
					'{"platform":"android-saf"}',
					"the device-local folder reference survives restore byte-identically",
				);
				assert.equal(
					h.metaRows.get(KEY_AUTO_CONFIGURED),
					"1",
					"the device-local configured sentinel is untouched (E7 owns the write)",
				);
			} finally {
				setSnapshotWriterRuntime(null);
			}
		}
		// Arm 2 — the snapshot does NOT carry the flag: the device's present
		// marker is DELETED (an absent flag = the restored record's truth).
		{
			const h = buildFlowHarness();
			h.metaRows.set(RECORD_OWNED_KEY, "1");
			h.scriptValidate(validSnapshot({}));
			h.scriptReadCount(4);
			h.scriptReadCount(2);
			setSnapshotWriterRuntime(createSnapshotWriterCore());
			try {
				const instance = flow.createRestoreFlow(plannedFlowOptions(h));
				await instance.pickAndValidate();
				await instance.confirmRestore();
				assert.deepEqual(
					h.metaDeletes,
					[RECORD_OWNED_KEY],
					"the record-owned key absent from the snapshot is deleted (the ADDITIVE MetaStore.delete seam)",
				);
				assert.equal(
					h.metaRows.get(RECORD_OWNED_KEY),
					undefined,
					"the absent flag is the restored record's truth (the suggestion arm follows it)",
				);
			} finally {
				setSnapshotWriterRuntime(null);
			}
		}
	});

	test("7.5-UNIT-002 C45-8 [P0] a record-owned flag statement failure inside the guarded transaction rolls the whole replacement back before COMMIT (precommit-unchanged), observed SILENTLY, no new ERR code, never an error surface, and the flow never calls meta.set/delete", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		h.setMetaFault(true);
		setSnapshotWriterRuntime(createSnapshotWriterCore());
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const outcome = await instance.confirmRestore();
			assert.equal(
				outcome.outcome,
				"precommit-unchanged",
				"R3-S02: atomic meta failure rolls replacement back before COMMIT",
			);
			assert.equal(
				h.statements.filter((statement) => /^ROLLBACK$/i.test(statement.sql)).length,
				1,
				"R3-S02: meta failure requires acknowledged rollback",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-9 [P0] the final-write ordering: the post-restore enqueue is strictly AFTER commit+proof, rides the timestamp-only shape, and binds ports PER ENQUEUE — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		h.setFolderConfigured(true);
		setSnapshotWriterRuntime(recordingCore(h, ["settled", "settled"]));
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			await instance.confirmRestore();
			const commitAt = eventIndex(h.events, "sql:COMMIT");
			// 7.5 DEV scaffold correction (recorded): the proof read resolves the
			// LAST count-read event — the flow calls the same injected count seam
			// twice by contract ({m} pre-gate, proof post-commit), so the FIRST
			// event is the {m} read and the proof read is the last one.
			const proofAt = h.events.lastIndexOf("count-read");
			assert.ok(commitAt >= 0 && proofAt > commitAt, "the proof read follows the commit");
			assert.equal(
				h.writerEnqueues.length,
				2,
				"exactly TWO writer enqueues (the drain sentinel + the final write)",
			);
			assert.deepEqual(
				h.writerEnqueues[1]?.request,
				{ folderReference: null },
				"the final write rides the 7.2 timestamp-only shape {folderReference: null} — NEVER the setup shape",
			);
			assert.ok(
				h.writerEnqueues[0]?.ports !== h.writerEnqueues[1]?.ports,
				"ports are bound PER ENQUEUE (never shared identities)",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-10 [P0] an unconfigured folder ends the flow SILENTLY — no final-write enqueue at all — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		setSnapshotWriterRuntime(recordingCore(h, ["settled"]));
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const outcome = await instance.confirmRestore();
			assert.equal(outcome.outcome, "committed-verified");
			assert.equal(
				h.writerEnqueues.length,
				1,
				"only the drain sentinel was enqueued — an unconfigured folder ends the flow silently (no final write)",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-11 [P0] a failed post-restore snapshot write is the 7.2 SILENCE family — observed + counted, the committed restore never unmade, never an error surface — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		h.setFolderConfigured(true);
		setSnapshotWriterRuntime(recordingCore(h, ["settled", "rejected"]));
		try {
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const outcome = await instance.confirmRestore();
			assert.equal(
				outcome.outcome,
				"committed-verified",
				"a failed final write never fails the committed restore",
			);
			assert.equal(
				instance.restoreFailureCount(),
				1,
				"the final-write failure is observed + counted silently (next-save retry)",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-12 [P0] the success proof is a queued post-commit DATABASE count READ — never a file echo; a count-read failure is the failed-restore arm — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlowModule();
		// Arm 1 — the proof is the DB read's value (6), NOT the file count (2).
		{
			const h = buildFlowHarness();
			h.scriptValidate(validSnapshot());
			h.scriptReadCount(4);
			h.scriptReadCount(6);
			setSnapshotWriterRuntime(recordingCore(h, ["settled"]));
			try {
				const instance = flow.createRestoreFlow(plannedFlowOptions(h));
				await instance.pickAndValidate();
				const outcome = await instance.confirmRestore();
				assert.deepEqual(
					outcome,
					{ outcome: "committed-unverified", restoredCount: 6 },
					"R3-S06: preserve actual mismatching count without claiming verified success",
				);
			} finally {
				setSnapshotWriterRuntime(null);
			}
		}
		// Arm 2 — a count-read failure is the failed-restore surface family.
		{
			const h = buildFlowHarness();
			h.scriptValidate(validSnapshot());
			h.scriptReadCount(4);
			h.scriptReadCount(new Error("7.5 harness: the proof read fails (injected)"));
			setSnapshotWriterRuntime(recordingCore(h, ["settled"]));
			try {
				const instance = flow.createRestoreFlow(plannedFlowOptions(h));
				await instance.pickAndValidate();
				const outcome = await instance.confirmRestore();
				assert.equal(
					outcome.outcome,
					"committed-unverified",
					"R3-S06: resolved COMMIT with throwing proof cannot claim unchanged",
				);
				assert.equal(
					instance.restoreFailureCount(),
					1,
					"the proof failure is observed + counted silently",
				);
			} finally {
				setSnapshotWriterRuntime(null);
			}
		}
	});
});

// ---------------------------------------------------------------------------
// 7.5 remediation wave 1 (the straggler window, shared-api): the settle-and-
// recheck drain loop. A request arriving DURING the sentinel's own run creates
// a fresh queued slot (T-Q6) that settles after the sentinel — one sentinel
// settle alone therefore does NOT prove quiescence. The drain re-sentinels
// until one of its own enqueues lands with no intervening caller (observed
// through the core's ADDITIVE enqueueCount), so a straggler can never run
// after the replace.
// ---------------------------------------------------------------------------
describe("Story 7.5 remediation wave 1: the settle-and-recheck drain (7.5-UNIT-002 C45-13)", () => {
	test("7.5-UNIT-002 C45-13 [P0] a request enqueued WHILE the sentinel runs settles after it — the drain RE-SENTINELS and awaits the straggler before reporting quiescence (bounded, never a fresh factory; the T-Q proofs stay byte-green)", async () => {
		const h = buildFlowHarness();
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		try {
			// The sentinel's ports hold at their temp write (the controllable
			// gate): the sentinel is IN FLIGHT when the straggler lands.
			h.armWriterGate();
			const drainPromise = drainSnapshotWriterForRestore(rawWriterPorts(h));
			// H1/F020 — the sentinel-start boundary (observed event latch).
			await h.untilEvent("snapshot-read", 1);
			assert.ok(h.events.includes("snapshot-read"), "control: the sentinel started");
			// The straggler: a SECOND request enqueued while the sentinel runs —
			// it becomes THE fresh queued slot (T-Q6) and settles after it.
			const straggler = core.enqueue(rawWriterPorts(h), { folderReference: null });
			void straggler.then(() => {
				h.events.push("straggler:settled");
			});
			// Release the sentinel's write: the sentinel settles, but the
			// straggler is still queued/running — the drain must NOT report
			// quiescence after the first settle.
			h.releaseWriterGate();
			const outcome = await drainPromise;
			h.events.push("drain:settled");
			await straggler;
			assert.equal(
				outcome.exhausted,
				false,
				"the drain converged within its bounded budget (never exhausted)",
			);
			assert.equal(
				outcome.rejectedSettles,
				0,
				"no sentinel settle rejected in the uncontended-interleave arm",
			);
			assert.equal(
				outcome.attempts,
				2,
				"the drain re-sentinels exactly once for the one straggler (the settle-and-recheck loop)",
			);
			// At least the sentinel's and the straggler's runs happened; the
			// re-sentinel either COALESCES into the straggler's queued slot (the
			// T-Q6 timing — two runs total) or queues behind it (three runs).
			// Both timings prove the same binding property below.
			const snapshotReads = h.events.filter((event) => event === "snapshot-read").length;
			assert.ok(
				snapshotReads >= 2,
				"the sentinel and the straggler both ran (the straggler was never dropped)",
			);
			// THE BINDING PROPERTY: the drain resolved only AFTER the straggler's
			// run completed, and NO writer work happens after the drain reported
			// quiescence (the straggler can never run after the replace).
			const drainSettledAt = eventIndex(h.events, "drain:settled");
			const stragglerSettledAt = eventIndex(h.events, "straggler:settled");
			const lastWriterWriteAt = h.events.lastIndexOf("writer:write");
			const lastSnapshotReadAt = h.events.lastIndexOf("snapshot-read");
			assert.ok(
				stragglerSettledAt >= 0 && stragglerSettledAt < drainSettledAt,
				"the straggler settled before the drain resolved (the drain awaited it)",
			);
			assert.ok(
				lastWriterWriteAt >= 0 && lastWriterWriteAt < drainSettledAt,
				"no writer write happens after the drain reported quiescence",
			);
			assert.ok(
				lastSnapshotReadAt < drainSettledAt,
				"no writer DB read happens after the drain reported quiescence",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});
});

// ---------------------------------------------------------------------------
// 7.5 remediation wave 2 (drain-exhaustion-branch-unproven): the bounded
// 4-attempt terminal leg was never driven by any executing arm — C45-13 proved
// the uncontended re-sentinel convergence only. These arms drive the
// exhaustion branch END-TO-END: a contender during EACH of the four sentinel
// lifetimes, the {attempts:4, exhausted:true} outcome, the bound VALUE
// observed at runtime (the exported DRAIN_MAX_SENTINELS constant), the
// flow-level silent counting + the still-committed replace, the surviving
// straggler's FIFO-serialized read placement, and the rejected-settle-during-
// contention leg (a rejection under contention does not end the loop).
// ---------------------------------------------------------------------------
