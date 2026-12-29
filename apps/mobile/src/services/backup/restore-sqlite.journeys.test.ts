// R3-S01/S06/S08: verified outcome requires resolved COMMIT and matching actual count; retained case identities.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { BACKUP_META_KEY_FOLDER_REFERENCE, BACKUP_META_KEY_LAST_TIMESTAMP } from "./atomicity.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import {
	buildScenario,
	CLOCK,
	PRE_RESTORE,
	plannedFlow,
	plannedFlowOptions,
	RECORD_OWNED_KEY,
	restoredEntry,
	STORED_REFERENCE_JSON,
} from "./restore-sqlite.test.helpers.ts";
import { serializeSnapshot } from "./serializer.ts";
import { setSnapshotWriterRuntime } from "./writer-runtime.ts";

// F021 (H5): the wave-1 I45-9 (SQLite) + composed E7-JOURNEY-001
// restore-hop arms split from restore-sqlite.test.ts into this focused
// file; the shared harness rides in restore-sqlite.test.helpers.ts
// (test-support module).

describe("Story 7.5 remediation wave 1 over real SQLite (7.5-I01 I45-9)", () => {
	test("7.5-I01 I45-9 [P0] a file whose entry carries a NULL verdict is REJECTED at validation — end-to-end over the REAL validator + REAL store: the invalid decision with ZERO writes and gate-authorization never reached (confirmRestore fails closed)", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			const fingerprintBefore = await s.storeFingerprint();
			// The REAL file bytes: the locked serializer's envelope with one entry
			// whose verdict is null (exactly the class that used to pass the gate
			// and then fail the NOT NULL INSERT wholesale).
			const nullVerdictEntry = {
				...restoredEntry("null-verdict-1", "2026-08-01T10:00:00.000Z"),
				verdict: null,
			};
			const uri = s.writeSnapshotFile(
				serializeSnapshot([nullVerdictEntry], "2026-09-10T09:00:00.000Z", {}),
			);
			const options = plannedFlowOptions(s, {
				validate: [],
				readCounts: [],
				folderConfigured: false,
			});
			// The REAL validate-before-touch seam (never a scripted decision).
			options.validate = (text: string) => validateSnapshotFile(text);
			options.pickFile = async () => ({ canceled: false, uri });
			const instance = flow.createRestoreFlow(options);
			const gate = await instance.pickAndValidate();
			assert.equal(
				gate.outcome,
				"invalid",
				"the null-verdict file lands the INVALID decision (never gate-authorized)",
			);
			assert.equal(
				gate.reasonKey,
				"settingsRestoreFailureReason",
				"the generic invalid arm (the null verdict is a malformed stored shape)",
			);
			assert.equal(
				await s.storeFingerprint(),
				fingerprintBefore,
				"ZERO writes — the store is byte-identical after the invalid arm",
			);
			// Gate-authorization was never reached: the confirm path fails closed
			// (no held snapshot → TypeError), and the store stays byte-identical.
			await assert.rejects(
				() => instance.confirmRestore(),
				(error: unknown) => error instanceof TypeError,
				"confirmRestore fails closed — the gate never authorized the null-verdict file",
			);
			assert.equal(
				await s.storeFingerprint(),
				fingerprintBefore,
				"the failed-closed confirm wrote nothing (the pre-restore record is untouched)",
			);
		} finally {
			s.cleanup();
		}
	});
});

describe("E7 automation expansion: the composed E7-JOURNEY-001 restore hop", () => {
	test("E7-JOURNEY-001 restore hop [P2] the composed journey across the REAL seams: the real serializer's snapshot bytes → the real validate decision → the real FIFO-queued {m} read composes the gate ({m}/{n}/{date} against committed truth) → the drain sentinel → the ONE replace transaction → the draft discard → the record-owned meta exact-set → the real queued proof read → the final post-restore snapshot", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			await s.metaStore.set(BACKUP_META_KEY_FOLDER_REFERENCE, STORED_REFERENCE_JSON);
			s.draft.scheduleWrite('{"type":"gin"}');
			await s.drainDraft();
			assert.ok(s.draftRow() !== null, "control: the pending draft tail landed pre-restore");
			const exportedAt = "2026-09-10T09:00:00.000Z";
			const restored = [
				restoredEntry("restored-1", "2026-08-01T10:00:00.000Z"),
				restoredEntry("restored-2", "2026-08-02T10:00:00.000Z"),
				restoredEntry("restored-3", "2026-08-03T10:00:00.000Z"),
			];
			// The picked file is the REAL serializer's own bytes over the restored
			// rows + the traveling FR-34 flag (the same envelope 7.1 serializes).
			s.writeSnapshotFile(serializeSnapshot(restored, exportedAt, { [RECORD_OWNED_KEY]: "1" }));
			const options = plannedFlowOptions(s, {
				validate: [],
				readCounts: [],
				folderConfigured: true,
			});
			// The REAL validate seam (the Zod envelope decision — never scripted
			// on the composed hop) and the REAL FIFO-queued count read (the
			// composition root's bound shape; the flow calls the seam TWICE —
			// {m} pre-gate and the proof post-commit, the recorded C45-9 two-call
			// contract — so both reads are committed truth at their call times).
			options.validate = (text: string) => validateSnapshotFile(text);
			options.readCurrentCount = async () => await s.writeQueue.enqueue(async () => s.countRows());
			const instance = flow.createRestoreFlow(options);
			const gate = (await instance.pickAndValidate()) as unknown as {
				outcome: string;
				currentCount?: number;
				fileCount?: number;
				backupDate?: string;
			};
			assert.equal(
				gate.outcome,
				"gate",
				"the real serializer's bytes validate through the real decision to the gate",
			);
			assert.equal(
				gate.currentCount,
				2,
				"{m} is the REAL committed pre-restore count through the REAL queued read",
			);
			assert.equal(gate.fileCount, 3, "{n} is the file count composed from the validated envelope");
			assert.equal(gate.backupDate, exportedAt, "{date} is the snapshot's exportedAt verbatim");
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "committed-verified", "the confirmed composed restore commits");
			const restoredCount = run.restoredCount;
			assert.equal(
				restoredCount,
				s.countRows(),
				"the success proof is the REAL post-restore DATABASE count (a real queued read, never a file echo)",
			);
			assert.equal(restoredCount, 3, "the composed proof equals the restored rows");
			assert.deepEqual(
				s.entryIds(),
				["restored-1", "restored-2", "restored-3"],
				"replace-NEVER-merge holds through the composed chain",
			);
			// The stored timestamps rode VERBATIM through the composed replace.
			const stored = (await s.queryRows(
				'SELECT "id", "logged_at", "activity_at" FROM "entries" ORDER BY "id"',
				[],
			)) as Array<{ id: unknown; logged_at: unknown; activity_at: unknown }>;
			for (const row of stored) {
				const source = restored.find((entry) => entry.id === String(row.id));
				assert.ok(source !== undefined, `the restored row ${String(row.id)} is present`);
				assert.equal(String(row.logged_at), source.logged_at, "logged_at rode verbatim");
				assert.equal(String(row.activity_at), source.activity_at, "activity_at rode verbatim");
			}
			assert.equal(
				s.draftRow(),
				null,
				"the pending draft tail is cleared (in-transaction DELETE + post-commit discard through the composed chain)",
			);
			// The writer's two composed runs (sentinel + final) settle: the exact-
			// set meta truth is the flag traveled, the device-local reference
			// byte-untouched, and the timestamp the ENGINE's committed-write
			// bookkeeping (never a restore-written value).
			// H1/F022 — the runs' settle is the observed core boundary, and the
			// FIFO drains, before the meta truth is read.
			await s.untilCoreSettled();
			await s.queueIdle();
			assert.deepEqual(
				await s.allMetaRows(),
				[
					{ key: BACKUP_META_KEY_FOLDER_REFERENCE, value: STORED_REFERENCE_JSON },
					{ key: BACKUP_META_KEY_LAST_TIMESTAMP, value: CLOCK },
					{ key: RECORD_OWNED_KEY, value: "1" },
				],
				"the meta state is exactly the composed truth (flag traveled, reference untouched, engine-owned timestamp)",
			);
			// The FINAL snapshot is the post-restore truth through the REAL writer.
			const bytes = s.finalSnapshotBytes();
			assert.ok(bytes !== null, "the composed chain wrote the final post-restore snapshot");
			const payload = JSON.parse(bytes) as {
				format: string;
				version: number;
				entryCount: number;
				entries: Array<{ id: string }>;
				meta: Record<string, string>;
			};
			assert.equal(
				payload.format,
				"forgetfuldrinker-backup-v2",
				"the final snapshot is the locked envelope",
			);
			assert.equal(payload.version, 2, "the refreshed snapshot uses the fenced journal format");
			assert.equal(payload.entryCount, 3, "the final snapshot carries the post-restore count");
			assert.deepEqual(
				payload.entries.map((entry) => entry.id),
				["restored-3", "restored-2", "restored-1"],
				"the final snapshot carries the restored rows in the read seam's authoritative order (activity_at DESC)",
			);
			assert.equal(
				payload.meta[RECORD_OWNED_KEY],
				"1",
				"the traveling FR-34 flag rides the final snapshot's record-owned meta",
			);
			assert.equal(
				instance.restoreFailureCount(),
				0,
				"the composed happy journey is silently clean",
			);
		} finally {
			setSnapshotWriterRuntime(null);
			s.cleanup();
		}
	});
});
