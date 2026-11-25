// R3-S01/S06/S08: verified outcome requires resolved COMMIT and matching actual count; retained case identities.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { SnapshotWritePorts, SnapshotWriteRequest, SnapshotWriteResult } from "./atomicity.ts";
import type { SnapshotWriterCore } from "./queue.ts";
import { createSnapshotWriterCore } from "./queue.ts";
import type { FlowHarness, PlannedValidationDecision } from "./restore-flow.test.helpers.ts";
import {
	buildFlowHarness,
	CLOCK,
	ENTRIES,
	eventIndex,
	plannedFlowModule,
	plannedFlowOptions,
	rawWriterPorts,
	snapshotText,
	sqlShapes,
	validSnapshot,
} from "./restore-flow.test.helpers.ts";
import {
	DRAIN_MAX_SENTINELS,
	drainSnapshotWriterForRestore,
	setSnapshotWriterRuntime,
} from "./writer-runtime.ts";

// F019 (H5): the bounded-drain C45-14…16 exhaustion arms + the E7 R2
// canceled/failed-pick seam arms split from restore-flow.test.ts into
// this focused file; the shared harness rides in
// restore-flow.test.helpers.ts (test-support module).

describe("Story 7.5 remediation wave 2: the bounded drain EXHAUSTION terminal leg (7.5-UNIT-002 C45-14…16)", () => {
	// H1/F020 — the choreography's stage waits are observed event latches
	// (the sentinel's/carriers' run-time reads and committed writes), never
	// timers: each await below names exactly the stage the follow-up
	// contender landing depends on.

	/**
	 * The four contended sentinel lifetimes (the exhaustion choreography).
	 * The queue machine's settle order is deterministic (queue.ts: the drain's
	 * await continuation runs BEFORE the settle's finally continuation starts
	 * the queued run), so each re-sentinel COALESCES into the pending
	 * contender's queued slot (T-Q6) — the coalesced sentinel then settles
	 * only after that carrier run completes. Round 1 lands its contender
	 * while the drain's first sentinel holds at the gate; rounds 2–4 land
	 * each contender during the CARRIER run's hold (the carrier carries that
	 * round's coalesced sentinel, so the contender lands during the
	 * sentinel's lifetime either way). Round 4's contender is the SURVIVING
	 * STRAGGLER — still queued when the drain exhausts its bound. The final
	 * release arms no new gate.
	 */
	async function contendEverySentinelLifetime(
		h: FlowHarness,
		landContender: (round: number) => void,
	): Promise<void> {
		// Round 1: the sentinel is provably HELD at its gated temp write.
		await h.untilEvent("writer:hold", 1);
		landContender(1); // C1 → THE queued slot (T-Q6)
		h.releaseWriterGate();
		h.armWriterGate();
		// S1 settles; attempt 2 coalesces into C1; C1 provably reaches its
		// held write (the 2nd observed hold event).
		await h.untilEvent("writer:hold", 2);
		for (let round = 2; round <= 4; round += 1) {
			landContender(round); // C_round → queued during the carrier's hold
			h.releaseWriterGate();
			if (round < 4) h.armWriterGate();
			// The carrier completes; its coalesced sentinel settles CONTENDED; the
			// next carrier provably reaches its held write (hold 3 then 4);
			// round 4's observable is C3's committed write (the arm's own
			// awaits complete the exhausted drain and the straggler's work).
			if (round === 2) {
				await h.untilEvent("writer:hold", 3);
			} else if (round === 3) {
				await h.untilEvent("writer:hold", 4);
			} else {
				await h.untilEvent("writer:write", 4);
			}
		}
	}

	test("7.5-UNIT-002 C45-14 [P0] (7.5 remediation wave 2) the EXHAUSTION terminal leg through the REAL flow: a contender during EACH of the four sentinel lifetimes exhausts the bounded drain — the replace STILL commits (best-effort quiescence), the exhaustion is counted SILENTLY in restoreFailureCount, and the surviving straggler's FIFO-riding DB read never lands inside the replace window", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		h.scriptValidate(validSnapshot());
		h.scriptReadCount(4);
		h.scriptReadCount(2);
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		try {
			// The surviving straggler: its DB read rides the store FIFO exactly
			// as the flow's own sentinel reads do (the 7.2 wave-1 rule) and is
			// HELD on a gate so its placement is observed deterministically —
			// released only after the replace commits.
			let releaseStragglerRead!: () => void;
			const stragglerReadGate = new Promise<void>((resolve) => {
				releaseStragglerRead = resolve;
			});
			const stragglerPorts: SnapshotWritePorts = {
				...rawWriterPorts(h),
				readEntries: async () => {
					await stragglerReadGate;
					return await h.fifo.enqueue(h.readEntriesPort);
				},
			};
			const instance = flow.createRestoreFlow(plannedFlowOptions(h));
			await instance.pickAndValidate();
			const contenderPorts = rawWriterPorts(h);
			let stragglerPromise: Promise<SnapshotWriteResult> | undefined;
			h.armWriterGate();
			const confirmPromise = instance.confirmRestore();
			await contendEverySentinelLifetime(h, (round) => {
				if (round < 4) {
					void core.enqueue(contenderPorts, { folderReference: null });
					return;
				}
				stragglerPromise = core.enqueue(stragglerPorts, { folderReference: null });
			});
			const outcome = await confirmPromise;
			assert.equal(
				outcome.outcome,
				"committed-verified",
				"the exhausted drain proceeds on best-effort quiescence — the replace STILL commits",
			);
			// The drain re-sentineled to exactly its bound: 4 sentinel enqueue
			// calls + the 4 contender calls the test landed (the observational
			// counter counts coalesced callers included).
			assert.equal(
				core.enqueueCount(),
				8,
				"4 drain sentinel enqueue calls + 4 contender calls (the drain re-sentineled to exactly its bound)",
			);
			// Four writer RUNS completed so far: the first sentinel plus the
			// three carrier runs (each carrying its coalesced sentinel). The
			// straggler's gated read has not landed yet (it is released below).
			assert.equal(
				h.events.filter((event) => event === "snapshot-read").length,
				4,
				"four writer runs before the straggler's gated read (the first sentinel + three carriers)",
			);
			assert.equal(
				h.events.filter((event) => event === "writer:write").length,
				4,
				"every completed writer run committed its snapshot write",
			);
			// The exhaustion increment is counted SILENTLY on the backup side
			// (the 7.2 silence family; no rejected settles in this arm).
			assert.equal(
				instance.restoreFailureCount(),
				1,
				"the bounded-drain exhaustion is counted in the flow's silentFailures",
			);
			// The replace still committed: the full guarded transaction shape.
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
				"the ONE replace transaction committed after the exhausted drain",
			);
			// THE EXHAUSTED RESIDUAL: the straggler's FIFO-riding DB read NEVER
			// lands inside the replace window — it is FIFO-serialized (pre- or
			// post-commit truth, never a torn mid-transaction read), and its
			// write lands after the replace (the on-disk backup may be the
			// straggler's pre-restore bytes until the R11 final write
			// re-establishes the fresh snapshot — the recorded residual;
			// unconfigured here, so no final write races it).
			const beginAt = eventIndex(h.events, "sql:BEGIN");
			const commitAt = eventIndex(h.events, "sql:COMMIT");
			assert.ok(beginAt >= 0 && commitAt > beginAt, "control: the replace transaction ran");
			for (let i = beginAt; i <= commitAt; i += 1) {
				assert.notEqual(h.events[i], "snapshot-read", "no DB read lands inside the replace window");
			}
			assert.ok(stragglerPromise, "control: the straggler was enqueued");
			releaseStragglerRead();
			await stragglerPromise;
			const stragglerReadAt = h.events.lastIndexOf("snapshot-read");
			const lastWriteAt = h.events.lastIndexOf("writer:write");
			assert.ok(
				stragglerReadAt > commitAt,
				"the straggler's FIFO-riding read landed AFTER the replace window (serialized, never inside)",
			);
			assert.ok(
				lastWriteAt > commitAt,
				"the straggler's snapshot write ran after the replace (the exhausted residual)",
			);
			// The straggler's run completed: five writer runs total (the first
			// sentinel + three carriers + the straggler) — the exhaustion
			// dropped no writer work.
			assert.equal(
				h.events.filter((event) => event === "snapshot-read").length,
				5,
				"five writer runs total (the first sentinel + three carriers + the straggler)",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-15 [P0] (7.5 remediation wave 2) the drain's OWN outcome at the recorded bound: four contended sentinel lifetimes resolve {attempts:4, exhausted:true} — attempts equals the EXPORTED DRAIN_MAX_SENTINELS constant (the bound VALUE observed at runtime, never a magic test number)", async () => {
		const h = buildFlowHarness();
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		try {
			const drainPorts = rawWriterPorts(h);
			const contenderPorts = rawWriterPorts(h);
			let stragglerPromise: Promise<SnapshotWriteResult> | undefined;
			h.armWriterGate();
			const drainPromise = drainSnapshotWriterForRestore(drainPorts);
			await contendEverySentinelLifetime(h, (round) => {
				if (round < 4) {
					void core.enqueue(contenderPorts, { folderReference: null });
					return;
				}
				stragglerPromise = core.enqueue(rawWriterPorts(h), { folderReference: null });
			});
			const outcome = await drainPromise;
			assert.deepEqual(
				outcome,
				{ attempts: 4, rejectedSettles: 0, exhausted: true },
				"the bounded loop stopped at exactly four attempts with exhaustion reported",
			);
			assert.equal(DRAIN_MAX_SENTINELS, 4, "the recorded bound VALUE");
			assert.equal(
				outcome.attempts,
				DRAIN_MAX_SENTINELS,
				"the loop stopped at exactly the recorded constant",
			);
			assert.equal(
				core.enqueueCount(),
				8,
				"4 drain sentinel enqueue calls + 4 contender calls (the counter counts coalesced callers)",
			);
			assert.ok(stragglerPromise, "control: the straggler was enqueued");
			await stragglerPromise;
			assert.equal(
				h.events.filter((event) => event === "snapshot-read").length,
				5,
				"five writer runs (the first sentinel + three carriers + the straggler) — the exhaustion dropped no writer work",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});

	test("7.5-UNIT-002 C45-16 [P0] (7.5 remediation wave 2) a REJECTED settle DURING contention does not end the loop: the rejection is counted and the settle-and-recheck loop CONTINUES to the uncontended resolution ({attempts:2, rejectedSettles:1, exhausted:false})", async () => {
		const h = buildFlowHarness();
		// The gated scripted double (the C45-4 recording-double precedent — the
		// queue's settle/reject mechanics are the committed T-Q proofs; the
		// assertion target is the DRAIN's loop behavior): attempt 1 is HELD
		// then REJECTED; attempt 2 settles resolved.
		let releaseAttempt1!: () => void;
		const attempt1Gate = new Promise<void>((resolve) => {
			releaseAttempt1 = resolve;
		});
		let calls = 0;
		const core: SnapshotWriterCore = {
			enqueueCount: () => calls,
			enqueue: (ports: SnapshotWritePorts, request: SnapshotWriteRequest) => {
				calls += 1;
				h.writerEnqueues.push({ ports, request: { ...request } });
				if (calls === 1) {
					return attempt1Gate.then(() =>
						Promise.reject(
							new Error("7.5 harness: the snapshot write failed (injected rejection)"),
						),
					);
				}
				const result: SnapshotWriteResult = { status: "committed", timestamp: CLOCK };
				return Promise.resolve(result);
			},
		};
		setSnapshotWriterRuntime(core);
		try {
			const drainPromise = drainSnapshotWriterForRestore(rawWriterPorts(h));
			// H1/F020 — attempt 1's enqueue ran ALREADY: the scripted core's
			// enqueue call is evaluated synchronously inside the drain's first
			// await expression (attempt 1 is HELD and in flight — calls === 1
			// the moment drainPromise exists), so no stage wait exists to await
			// and the old 25 ms sleep is removed.
			// The contender lands DURING the rejected sentinel's lifetime: the
			// count check after the rejected settle must still see contention.
			void core.enqueue(rawWriterPorts(h), { folderReference: null });
			releaseAttempt1(); // attempt 1 settles REJECTED under contention
			const outcome = await drainPromise;
			assert.deepEqual(
				outcome,
				{ attempts: 2, rejectedSettles: 1, exhausted: false },
				"the rejected settle is counted and the loop CONTINUED (the contention re-check ran, then converged uncontended)",
			);
		} finally {
			setSnapshotWriterRuntime(null);
		}
	});
});

// ---------------------------------------------------------------------------
// E7 automation expansion (the story-7.5 automate pass): the R2 transition-
// table row's SEAM face. The planned R2 arms (W45-5/W45-7) prove the PAGE
// face against the armed flow double (the render lane's planned shape); the
// REAL flow adapter's cancel-before-read ordering — a canceled OR failed pick
// lands the silent no-op BEFORE any file read, validation, or {m} store
// consult — was never asserted at any seam. This arm closes it over the
// harness's own invocation events (the pick/file-read counters plus the
// recorded validate/count-read/fifo/SQL/meta events).
// ---------------------------------------------------------------------------
describe("E7 automation expansion: the R2 canceled/failed-pick seam face (R2 row)", () => {
	test("E7-JOURNEY-001 R2 [P2] a canceled/failed pick lands the REAL flow adapter's silent no-op arm BEFORE any file read, validation, or {m} store consult — zero reads, zero consults, zero writes (the R2 row's seam face, never automated before this expansion)", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		const options = plannedFlowOptions(h);
		let pickCalls = 0;
		let fileReads = 0;
		options.pickFile = async () => {
			pickCalls += 1;
			return { canceled: true };
		};
		options.readFile = async (uri: string) => {
			fileReads += 1;
			void uri;
			return snapshotText();
		};
		const instance = flow.createRestoreFlow(options);
		const gate = await instance.pickAndValidate();
		assert.equal(
			gate.outcome,
			"canceled",
			"the canceled pick lands the silent no-op arm (never invalid, never a gate)",
		);
		assert.equal(pickCalls, 1, "the picker seam was invoked exactly once");
		assert.equal(fileReads, 0, "the cancel lands BEFORE any file read (zero reads)");
		assert.equal(
			h.events.includes("validate"),
			false,
			"the canceled pick never validates (zero reads — the R2 ordering)",
		);
		assert.equal(
			h.events.includes("count-read"),
			false,
			"the canceled pick lands BEFORE any {m} store consult (zero consults)",
		);
		assert.equal(
			h.events.filter((event) => event === "fifo:job").length,
			0,
			"zero FIFO enqueues on the canceled arm (zero writes)",
		);
		assert.equal(
			h.statements.length,
			0,
			"zero SQL statements on the canceled arm (the store is untouched)",
		);
		assert.equal(h.metaSets.length, 0, "zero meta writes on the canceled arm");
		assert.equal(h.metaDeletes.length, 0, "zero meta deletes on the canceled arm");
		assert.equal(h.discardCalls(), 0, "the canceled pick never discards the draft");
		assert.equal(
			instance.restoreFailureCount(),
			0,
			"the silent no-op arm carries no silent-failure record",
		);
	});

	// 7.5 remediation wave 1 (the failed-picker funnel, the sec-1/ei-1
	// converged class): a REJECTED pick-seam promise used to escape the
	// resolved-only mapping into pickAndValidate's catch-all → {outcome:
	// "invalid"} → the State D panel + announcement on a FAILED pick where the
	// R2 row binds SILENCE. The mapping now lives at the pick seam (the
	// production binding's own bare catch AND the flow's pick-call guard): a
	// rejecting double lands the SAME silent canceled arm with zero events.
	test("E7-JOURNEY-001 R2 [P2] (7.5 remediation wave 1) a REJECTED pick seam lands the silent canceled arm: the rejecting double's promise never surfaces the invalid family — zero file reads, zero consults, zero writes, zero events", async () => {
		const flow = await plannedFlowModule();
		const h = buildFlowHarness();
		const options = plannedFlowOptions(h);
		let pickCalls = 0;
		let fileReads = 0;
		options.pickFile = async () => {
			pickCalls += 1;
			throw new Error("7.5 harness: the pick seam rejected (injected)");
		};
		options.readFile = async (uri: string) => {
			fileReads += 1;
			void uri;
			return snapshotText();
		};
		const instance = flow.createRestoreFlow(options);
		const gate = await instance.pickAndValidate();
		assert.deepEqual(
			gate,
			{ outcome: "canceled" },
			"the rejected pick seam lands the silent canceled arm (never invalid, never a gate)",
		);
		assert.equal(pickCalls, 1, "the picker seam was invoked exactly once");
		assert.equal(fileReads, 0, "the rejection lands BEFORE any file read");
		assert.equal(
			h.events.includes("validate"),
			false,
			"the rejected pick never validates (zero reads — the R2 ordering)",
		);
		assert.equal(
			h.events.includes("count-read"),
			false,
			"the rejected pick lands BEFORE any {m} store consult",
		);
		assert.equal(
			h.events.filter((event) => event === "fifo:job").length,
			0,
			"zero FIFO enqueues on the rejected-pick arm (zero writes)",
		);
		assert.equal(h.statements.length, 0, "zero SQL statements (the store is untouched)");
		assert.equal(h.metaSets.length, 0, "zero meta writes");
		assert.equal(h.metaDeletes.length, 0, "zero meta deletes");
		assert.equal(h.discardCalls(), 0, "the rejected pick never discards the draft");
		assert.equal(
			instance.restoreFailureCount(),
			0,
			"the silent canceled arm carries no silent-failure record",
		);
	});

	// 7.5 remediation wave 1 (sec-2, the unbounded read/parse class): the flow
	// consumes the REAL validator and binds the read-seam size cap — an
	// oversized file lands the invalid decision BEFORE any parse or store
	// consult (the {m} read never runs), zero writes, never a throw past the
	// catch.
	test("E7-JOURNEY-001 R3 [P2] (7.5 remediation wave 1) an oversized backup file lands the invalid decision BEFORE any parse or store consult — the read-seam size cap + the validator's pre-parse cap agree, zero writes", async () => {
		const flow = await plannedFlowModule();
		const { validateSnapshotFile, RESTORE_MAX_FILE_TEXT_LENGTH } = (await import(
			"./restore-decisions.ts"
		)) as unknown as {
			validateSnapshotFile: (text: string) => PlannedValidationDecision;
			RESTORE_MAX_FILE_TEXT_LENGTH: number;
		};
		const h = buildFlowHarness();
		const options = plannedFlowOptions(h);
		let fileReads = 0;
		options.validate = (text: string) => validateSnapshotFile(text);
		options.readFile = async (uri: string) => {
			fileReads += 1;
			void uri;
			return "x".repeat(RESTORE_MAX_FILE_TEXT_LENGTH + 1);
		};
		const instance = flow.createRestoreFlow(options);
		const gate = await instance.pickAndValidate();
		assert.deepEqual(
			gate,
			{ outcome: "invalid", reasonKey: "settingsRestoreFailureReason" },
			"the oversized file lands the generic invalid decision (never a gate)",
		);
		assert.equal(fileReads, 1, "the file was read exactly once (the capped read seam)");
		assert.equal(
			h.events.includes("count-read"),
			false,
			"the {m} store consult never ran (the cap lands BEFORE it)",
		);
		assert.equal(
			h.events.filter((event) => event === "fifo:job").length,
			0,
			"zero FIFO enqueues on the oversized arm (zero writes)",
		);
		assert.equal(h.statements.length, 0, "zero SQL statements (the store is untouched)");
		assert.equal(h.metaSets.length, 0, "zero meta writes");
		assert.equal(
			instance.restoreFailureCount(),
			0,
			"the invalid arm carries no silent-failure record (zero writes happened)",
		);
	});
});
