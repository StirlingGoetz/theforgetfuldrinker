// R3-S01/S06/S08: verified outcome requires resolved COMMIT and matching actual count; retained case identities.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { MetaStore } from "../../data/meta.ts";
import { META_SEED_ROWS } from "../../data/meta.ts";
import type { SnapshotWriteRequest } from "./atomicity.ts";
import {
	BACKUP_META_KEY_AUTO_CONFIGURED,
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
} from "./atomicity.ts";
import { createSnapshotWriterCore } from "./queue.ts";
import type { PlannedValidationDecision } from "./restore-sqlite.test.helpers.ts";
import {
	buildScenario,
	CLOCK,
	drainOne,
	PRE_RESTORE,
	plannedFlow,
	plannedFlowOptions,
	plannedReplace,
	RECORD_OWNED_KEY,
	restoredEntry,
	STORED_REFERENCE_JSON,
	snapshotTextFor,
	validatedSnapshot,
} from "./restore-sqlite.test.helpers.ts";
import { setSnapshotWriterRuntime } from "./writer-runtime.ts";

// F021 (H5): the 7.5-I01 real-migrated-SQLite arms stay in this file;
// the wave-1 I45-9 + E7-JOURNEY-001 arms live in
// restore-sqlite.journeys.test.ts; the shared harness rides in
// restore-sqlite.test.helpers.ts (test-support module).

async function heldSaveTransaction(s: ReturnType<typeof buildScenario>): Promise<void> {
	await s.database.runAsync("BEGIN", []);
	try {
		await s.database.runAsync(
			'INSERT INTO "entries" ("id", "type", "flavor_tags", "verdict", "logged_at", "activity_at") VALUES (?, ?, ?, ?, ?, ?)',
			["uncommitted", "rum", "[]", "Loved", CLOCK, CLOCK],
		);
		await s.database.runAsync("COMMIT", []);
	} catch (error) {
		try {
			s.db.exec("ROLLBACK");
		} catch {
			// best-effort rollback never masks the original error
		}
		throw error;
	}
}

describe("Story 7.5 restore over real migrated SQLite (7.5-I01)", () => {
	test("7.5-I01 I45-1 [P0] the full restore over the REAL migrated store: a valid snapshot validates, gates, and replaces as ONE transaction — the post-restore DATABASE count equals the restored rows and replace-NEVER-merge holds — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			const restored = [
				restoredEntry("restored-1", "2026-08-01T10:00:00.000Z"),
				restoredEntry("restored-2", "2026-08-02T10:00:00.000Z"),
				restoredEntry("restored-3", "2026-08-03T10:00:00.000Z"),
			];
			s.writeSnapshotFile(snapshotTextFor(restored));
			const instance = flow.createRestoreFlow(
				plannedFlowOptions(s, {
					validate: [
						{
							ok: true,
							snapshot: validatedSnapshot(restored, { entryCount: 3 }),
						},
					],
					readCounts: [2, 3],
					folderConfigured: false,
				}),
			);
			const gate = await instance.pickAndValidate();
			assert.equal(gate.outcome, "gate", "a valid file reaches the confirmation gate");
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "committed-verified", "the confirmed restore commits");
			assert.equal(
				run.restoredCount,
				3,
				"the success proof is the post-restore DATABASE count (never a file echo)",
			);
			assert.equal(s.countRows(), 3, "the post-restore count equals the restored rows (real)");
			assert.deepEqual(
				s.entryIds(),
				["restored-1", "restored-2", "restored-3"],
				"replace-NEVER-merge: the pre-restore rows are gone, the restored rows are the whole table",
			);
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-2 [P0] the injected mid-transaction failure ROLLBACKs over real SQLite: the pre-restore catalog INTACT, the draft row PRESERVED, zero meta changes, the store byte-identical (the discard belongs to the CONFIRMED record only) — RED: the planned replace module is absent", async () => {
		const replace = await plannedReplace();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			s.draft.scheduleWrite('{"type":"gin"}');
			await s.drainDraft();
			assert.ok(s.draftRow() !== null, "control: the draft row landed pre-restore");
			const fingerprintBefore = await s.storeFingerprint();
			// The replace fails at COMMIT (the injected gate): BEGIN → DELETE all →
			// INSERTs → DELETE draft → COMMIT(fails) → best-effort ROLLBACK.
			s.holdCommit();
			const entries = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
			const run = replace.runRestoreReplace({
				database: s.database,
				writeQueue: s.writeQueue,
				entries,
			});
			let settled = false;
			run
				.then(() => {
					settled = true;
				})
				.catch(() => {
					settled = true;
				});
			// H1/F022 — the held-replace boundary: the replace's COMMIT entered
			// the armed gate (observed), so 'settled' below is a mid-transaction
			// sample, never a wall-clock guess.
			await s.untilCommitHold(1);
			assert.equal(settled, false, "the replace is held mid-transaction (the COMMIT gate)");
			s.releaseCommit(true);
			await assert.rejects(run, /COMMIT failure/, "the injected failure surfaces to the caller");
			assert.deepEqual(
				s.entryIds(),
				["pre-1", "pre-2"],
				"rollback restores the pre-restore catalog INTACT",
			);
			assert.ok(s.draftRow() !== null, "the draft row is PRESERVED by the rollback");
			assert.equal(
				await s.storeFingerprint(),
				fingerprintBefore,
				"the store is byte-identical after the rollback (entries + draft + meta)",
			);
			assert.deepEqual(META_SEED_ROWS, [], "consumed byte-green: META_SEED_ROWS stays []");
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-3 [P0] the restored entries keep their STORED logged_at/activity_at VERBATIM from the backup file (never re-composed, never re-stamped) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			const restored = [
				restoredEntry("restored-1", "2020-01-15T08:30:00.000Z"),
				restoredEntry("restored-2", "2021-06-20T23:59:59.000Z"),
			];
			s.writeSnapshotFile(snapshotTextFor(restored));
			const instance = flow.createRestoreFlow(
				plannedFlowOptions(s, {
					validate: [
						{
							ok: true,
							snapshot: validatedSnapshot(restored, { entryCount: 2 }),
						},
					],
					readCounts: [2, 2],
					folderConfigured: false,
				}),
			);
			await instance.pickAndValidate();
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "committed-verified", "the confirmed restore commits");
			for (const entry of restored) {
				const row = s.db
					.prepare('SELECT "logged_at", "activity_at" FROM "entries" WHERE "id" = ?')
					.get(String(entry.id)) as { logged_at: string; activity_at: string } | undefined;
				assert.ok(row !== undefined, `the restored row ${String(entry.id)} exists`);
				assert.equal(
					row.logged_at,
					entry.logged_at,
					"the stored logged_at is the backup file's value VERBATIM",
				);
				assert.equal(
					row.activity_at,
					entry.activity_at,
					"the stored activity_at is the backup file's value VERBATIM",
				);
			}
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-4 [P0] drain-before-replace over the REAL writer: in-flight + queued snapshot work settles BEFORE the replace starts, and a snapshot dispatched mid-replace reads POST-restore truth through the FIFO (no phantom, the 7.2 C01-6/I01-6 class) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			const core = createSnapshotWriterCore();
			setSnapshotWriterRuntime(core);
			try {
				// Part A — the writer is BUSY: an in-flight run held at its file write,
				// then a queued follow-up. The restore's sentinel must settle only
				// after BOTH, and the replace cannot start before that.
				let releaseInFlight!: () => void;
				const inFlightGate = new Promise<void>((resolve) => {
					releaseInFlight = resolve;
				});
				const busyPorts = s.realWriterPorts();
				// H1/F022 — the busy-run boundary: a local write-ENTRY latch fires
				// the moment the in-flight run reaches its gated write (never a
				// wall-clock guess).
				let signalBusyWrite: () => void = () => undefined;
				const busyWriteReached = new Promise<void>((resolve) => {
					signalBusyWrite = resolve;
				});
				const busyPortsFaulted = {
					...busyPorts,
					filePort: {
						...busyPorts.filePort,
						write: async (name: string, content: string) => {
							signalBusyWrite();
							await inFlightGate;
							await busyPorts.filePort.write(name, content);
						},
					},
				};
				const inFlight = core.enqueue(busyPortsFaulted as never, {
					folderReference: null,
				} satisfies SnapshotWriteRequest);
				await busyWriteReached;
				const restored = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s.writeSnapshotFile(snapshotTextFor(restored));
				const instance = flow.createRestoreFlow(
					plannedFlowOptions(s, {
						validate: [
							{
								ok: true,
								snapshot: validatedSnapshot(restored, { entryCount: 1 }),
							},
						],
						readCounts: [2, 1],
						folderConfigured: false,
					}),
				);
				await instance.pickAndValidate();
				const confirm = instance.confirmRestore();
				// H1/F022 — the busy-writer NEGATIVE: one fixed macrotask boundary
				// settles the confirm cascade; a regressed early replace would
				// provably change the row count inside it. The correct world
				// records no event here by design.
				await drainOne();
				assert.equal(
					s.countRows(),
					2,
					"the replace has NOT started while the writer is busy (drain-before-replace)",
				);
				releaseInFlight();
				const sentinelOutcome = await inFlight;
				assert.equal(sentinelOutcome.status, "committed", "the in-flight run settled");
				const run = await confirm;
				assert.equal(run.outcome, "committed-verified", "the replace ran after the drain settled");
				assert.equal(s.countRows(), 1, "the replace committed after the drain (real)");

				// Part B — a snapshot dispatched MID-replace reads POST-restore truth:
				// hold the replace's COMMIT, enqueue a snapshot (its FIFO read queues
				// BEHIND the open transaction), release, and assert the snapshot bytes
				// carry the restored truth — no phantom row.
				s.holdCommit();
				const restored2 = [restoredEntry("restored-2", "2026-08-02T10:00:00.000Z")];
				const midReplace = flow.createRestoreFlow(
					plannedFlowOptions(s, {
						validate: [
							{
								ok: true,
								snapshot: validatedSnapshot(restored2, { entryCount: 1 }),
							},
						],
						readCounts: [1, 1],
						folderConfigured: false,
					}),
				);
				await midReplace.pickAndValidate();
				const midRun = midReplace.confirmRestore();
				// H1/F022 — the replace reached its armed COMMIT gate (observed;
				// the enqueue below then provably lands mid-window).
				await s.untilCommitHold(1);
				const observer = core.enqueue(s.realWriterPorts() as never, {
					folderReference: null,
				} satisfies SnapshotWriteRequest);
				// H1/F022 — the parked-read NEGATIVE: one fixed macrotask boundary
				// settles the observer's enqueue cascade; the still-held count
				// assert below cannot race a regressed direct read.
				await drainOne();
				assert.equal(
					s.countRows(),
					1,
					"control: the mid-replace observer has not read yet (its FIFO read queues behind the open transaction)",
				);
				s.releaseCommit(false);
				const midOutcome = await midRun;
				assert.equal(midOutcome.outcome, "committed-verified", "the mid-window replace commits");
				const observed = await observer;
				assert.equal(
					observed.status,
					"committed",
					"the mid-replace snapshot run settled AFTER the replace",
				);
				const bytes = s.finalSnapshotBytes();
				assert.ok(bytes !== null, "the mid-replace snapshot wrote real bytes");
				const payload = JSON.parse(bytes) as {
					entryCount: number;
					entries: Array<Record<string, unknown>>;
				};
				assert.equal(
					payload.entryCount,
					1,
					"the snapshot serialized the POST-restore committed truth",
				);
				assert.equal(
					payload.entries.some((entry) => entry.id === "restored-2"),
					true,
					"the restored row is in the post-replace snapshot (no phantom pre-restore state)",
				);
			} finally {
				setSnapshotWriterRuntime(null);
			}
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-5 [P0] the FR-34 flag interplay over the REAL MetaStore: a present-flag snapshot UPSERTS it, an absent-flag snapshot DELETES it (the suggestion arm follows the restored truth), device-local keys stay byte-identical, and an injected in-transaction flag-statement failure rolls the complete prior entries/draft/meta state back before COMMIT (precommit-unchanged)", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			// Case (i): the snapshot carries the dismissed flag; the device's stale
			// value is replaced with the snapshot's truth.
			await s.seedEntries(PRE_RESTORE);
			await s.metaStore.set(RECORD_OWNED_KEY, "0");
			await s.metaStore.set(BACKUP_META_KEY_FOLDER_REFERENCE, STORED_REFERENCE_JSON);
			await s.metaStore.set(BACKUP_META_KEY_LAST_TIMESTAMP, "2026-09-20T12:00:00.000Z");
			await s.metaStore.set(BACKUP_META_KEY_AUTO_CONFIGURED, "1");
			const restored = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
			s.writeSnapshotFile(snapshotTextFor(restored, { [RECORD_OWNED_KEY]: "1" }));
			const instance = flow.createRestoreFlow(
				plannedFlowOptions(s, {
					validate: [
						{
							ok: true,
							snapshot: validatedSnapshot(restored, {
								entryCount: 1,
								recordMeta: { [RECORD_OWNED_KEY]: "1" },
							}),
						},
					],
					readCounts: [2, 1],
					folderConfigured: false,
				}),
			);
			await instance.pickAndValidate();
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "committed-verified", "the confirmed restore commits");
			assert.equal(
				await s.metaStore.get(RECORD_OWNED_KEY),
				"1",
				"the present-flag snapshot UPSERTED the record-owned flag (the suggestion never re-fires after restore)",
			);
			// Case (ii): a fresh scenario — the snapshot has NO flag; the device's
			// present flag is DELETED (an absent flag = the restored record's truth).
			const s2 = buildScenario();
			try {
				await s2.seedEntries(PRE_RESTORE);
				await s2.metaStore.set(RECORD_OWNED_KEY, "1");
				const restored2 = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s2.writeSnapshotFile(snapshotTextFor(restored2, {}));
				const instance2 = flow.createRestoreFlow(
					plannedFlowOptions(s2, {
						validate: [
							{
								ok: true,
								snapshot: validatedSnapshot(restored2, { entryCount: 1 }),
							},
						],
						readCounts: [2, 1],
						folderConfigured: false,
					}),
				);
				await instance2.pickAndValidate();
				const run2 = await instance2.confirmRestore();
				assert.equal(run2.outcome, "committed-verified", "the confirmed restore commits");
				assert.equal(
					await s2.metaStore.get(RECORD_OWNED_KEY),
					null,
					"the absent-flag snapshot DELETED the record-owned flag (the restored truth un-dismisses the suggestion)",
				);
				assert.equal(
					await s2.metaStore.get(BACKUP_META_KEY_FOLDER_REFERENCE),
					null,
					"the device-local folder reference is never fabricated by restore (untouched means untouched)",
				);
			} finally {
				s2.cleanup();
			}
			// R3-S02/S05 repin: inject the flag fault inside the raw transaction,
			// then prove the complete prior entries/draft/meta state was restored.
			const s3 = buildScenario();
			try {
				await s3.seedEntries(PRE_RESTORE);
				s3.draft.scheduleWrite('{"notes":"retained rollback draft"}');
				await s3.drainDraft();
				assert.ok(s3.draftRow() !== null, "control: the rollback draft is stored");
				await s3.metaStore.set(RECORD_OWNED_KEY, "0");
				await s3.metaStore.set(BACKUP_META_KEY_LAST_TIMESTAMP, "2026-09-20T12:00:00.000Z");
				const restored3 = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s3.writeSnapshotFile(snapshotTextFor(restored3, { [RECORD_OWNED_KEY]: "1" }));
				const options = plannedFlowOptions(s3, {
					validate: [
						{
							ok: true,
							snapshot: validatedSnapshot(restored3, {
								entryCount: 1,
								recordMeta: { [RECORD_OWNED_KEY]: "1" },
							}),
						},
					],
					readCounts: [2, 1],
					folderConfigured: false,
				});
				const before = await s3.storeFingerprint();
				let afterDrain: string | undefined;
				const replaceSql: string[] = [];
				const failingDatabase = {
					...options.database,
					runAsync: async (sql: string, params: readonly unknown[]) => {
						// R3: the drain sentinel commits a real backup at CLOCK before
						// replacement starts. Capture its exact state outside BEGIN.
						if (/^BEGIN$/i.test(sql)) afterDrain = await s3.storeFingerprint();
						replaceSql.push(sql);
						if (/\bmeta\b/i.test(sql)) {
							assert.notEqual(params[0], BACKUP_META_KEY_LAST_TIMESTAMP);
							assert.ok(!sql.includes(BACKUP_META_KEY_LAST_TIMESTAMP));
						}
						if (/^INSERT INTO "meta"/i.test(sql) && params[0] === RECORD_OWNED_KEY) {
							throw new Error("7.5 harness: the meta write failed (injected)");
						}
						return await options.database.runAsync(sql, params);
					},
				};
				const instance3 = flow.createRestoreFlow({ ...options, database: failingDatabase });
				await instance3.pickAndValidate();
				const run3 = await instance3.confirmRestore();
				assert.equal(
					run3.outcome,
					"precommit-unchanged",
					"R3-S02: atomic flag failure rolls entries/draft/meta back before COMMIT",
				);
				assert.equal(
					await s3.storeFingerprint(),
					afterDrain,
					"R3-S02: rollback preserves exact after-drain entries, draft and fixed record-owned meta",
				);
				// The sole pre-drain difference is the sentinel's device-local time;
				// never grant REPLACE permission to write that bookkeeping key.
				const expectedAfterDrain = JSON.parse(before);
				for (const row of expectedAfterDrain.meta) {
					if (row.key === BACKUP_META_KEY_LAST_TIMESTAMP) row.value = CLOCK;
				}
				assert.equal(afterDrain, JSON.stringify(expectedAfterDrain));
				assert.equal(await s3.metaStore.get(BACKUP_META_KEY_LAST_TIMESTAMP), CLOCK);
				assert.equal(await s3.metaStore.get(RECORD_OWNED_KEY), "0");
				assert.ok(s3.draftRow() !== null, "the exact prior draft survives flag rollback");
				assert.deepEqual(
					replaceSql.filter((sql) => /^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)),
					["BEGIN", "ROLLBACK"],
				);
				assert.equal(s3.countRows(), PRE_RESTORE.length, "the original catalog remains intact");
			} finally {
				s3.cleanup();
			}
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-6 [P0] the draft arms over the REAL 3.8/3.9 machinery: pre-replace pending lands-then-clears; a raced delivery behind the commit is HEALED by the restore's post-commit discardDraft; a stale session's scheduleWrite is a zero-row no-op; a fresh mount re-arms; the FAILED arm preserves the row AND the pending tail — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			const restored = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];

			// Arm (a) — lands-then-clears: a delivered draft lands pre-replace and
			// the confirmed restore clears it (the in-transaction DELETE + the
			// session-external discard).
			s.writeSnapshotFile(snapshotTextFor(restored));
			s.draft.scheduleWrite('{"type":"gin"}');
			await s.drainDraft();
			assert.ok(s.draftRow() !== null, "control: the draft landed");
			const instance = flow.createRestoreFlow(
				plannedFlowOptions(s, {
					validate: [
						{
							ok: true,
							snapshot: validatedSnapshot(restored, { entryCount: 1 }),
						},
					],
					readCounts: [2, 1],
					folderConfigured: false,
				}),
			);
			await instance.pickAndValidate();
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "committed-verified", "the confirmed restore commits");
			assert.equal(s.draftRow(), null, "the draft singleton is cleared by the confirmed restore");

			// Arm (b) — the raced-delivery heal: a delivery racing BEHIND the replace
			// commit would resurrect the cleared row (the blind upsert); the restore's
			// post-commit discardDraft DELETE lands after it and the row stays cleared.
			const s2 = buildScenario();
			try {
				await s2.seedEntries(PRE_RESTORE);
				const restored2 = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s2.writeSnapshotFile(snapshotTextFor(restored2));
				const options = plannedFlowOptions(s2, {
					validate: [
						{
							ok: true,
							snapshot: validatedSnapshot(restored2, { entryCount: 1 }),
						},
					],
					readCounts: [2, 1],
					folderConfigured: false,
				});
				const instance2 = flow.createRestoreFlow(options);
				await instance2.pickAndValidate();
				// Hold the replace's COMMIT, then deliver a draft write MID-WINDOW:
				// its upsert job queues BEHIND the replace job on the FIFO.
				s2.holdCommit();
				const confirm2 = instance2.confirmRestore();
				// H1/F022 — the held-replace boundary: the COMMIT gate entry is
				// observed, so the drafted write below provably queues BEHIND the
				// open transaction (mid-window, never a wall-clock guess).
				await s2.untilCommitHold(1);
				s2.draft.scheduleWrite('{"type":"mead"}');
				await s2.drainDraft();
				s2.releaseCommit(false);
				const run2 = await confirm2;
				assert.equal(run2.outcome, "committed-verified", "the replace commits");
				// The raced upsert landed after the commit (it would resurrect); the
				// post-commit discardDraft's idempotent DELETE clears it again.
				await s2.drainDraft();
				assert.equal(
					s2.draftRow(),
					null,
					"the raced delivery is HEALED — the row stays cleared (the blind upsert never resurrects)",
				);

				// Arm (c) — the stale-session no-op: after the restore discard, a
				// co-mounted stale session's scheduleWrite is a ZERO-ROW no-op.
				s2.draft.scheduleWrite('{"type":"retry"}');
				await s2.drainDraft();
				assert.equal(
					s2.draftRow(),
					null,
					"a stale session's post-restore scheduleWrite is a zero-row no-op (the session-external suppression)",
				);

				// Arm (d) — the fresh-mount re-arm: beginDraftSession re-arms and the
				// next persistence is a NEW draft, not a resurrection.
				s2.draft.beginDraftSession();
				s2.draft.scheduleWrite('{"type":"fresh"}');
				await s2.drainDraft();
				assert.equal(
					s2.draftRow(),
					'{"type":"fresh"}',
					"a fresh capture mount re-arms persistence (a NEW draft, never a resurrection)",
				);
			} finally {
				s2.cleanup();
			}

			// Arm (e) — the FAILED arm preserves the row AND the pending tail: the
			// rollback restores the deleted row and the discard never armed.
			const s3 = buildScenario();
			try {
				await s3.seedEntries(PRE_RESTORE);
				const restored3 = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s3.writeSnapshotFile(snapshotTextFor(restored3));
				const options = plannedFlowOptions(s3, {
					validate: [
						{
							ok: true,
							snapshot: validatedSnapshot(restored3, { entryCount: 1 }),
						},
					],
					readCounts: [2, 1],
					folderConfigured: false,
				});
				const instance3 = flow.createRestoreFlow(options);
				await instance3.pickAndValidate();
				s3.draft.scheduleWrite('{"type":"pending"}');
				await s3.drainDraft();
				assert.ok(s3.draftRow() !== null, "control: the draft row exists pre-replace");
				s3.holdCommit();
				const confirm3 = instance3.confirmRestore();
				// H1/F022 — the held-replace boundary before the failed release.
				await s3.untilCommitHold(1);
				s3.releaseCommit(true);
				const run3 = await confirm3;
				assert.equal(
					run3.outcome,
					"outcome-unknown",
					"R3-S03: a throwing COMMIT remains unknown even when rollback restores the draft",
				);
				assert.ok(
					s3.draftRow() !== null,
					"the FAILED arm preserves the draft row (the discard belongs to the CONFIRMED record only)",
				);
				// The pending tail still lands after the failed restore (persistence
				// was never suppressed on the failed path).
				s3.draft.scheduleWrite('{"type":"pending-2"}');
				await s3.drainDraft();
				assert.equal(
					s3.draftRow(),
					'{"type":"pending-2"}',
					"the pending tail lands after the failed restore (the suppression never armed)",
				);
			} finally {
				s3.cleanup();
			}
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-7 [P0] EVERY invalid arm leaves the store BYTE-IDENTICAL over real SQLite, and the {m} queued read never observes an uncommitted save (the gate count is COMMITTED truth) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			s.draft.scheduleWrite('{"type":"gin"}');
			await s.drainDraft();
			const fingerprintBefore = await s.storeFingerprint();
			const invalidArms: Array<[string, PlannedValidationDecision, string]> = [
				[
					"parse-failure",
					{ ok: false, reasonKey: "settingsRestoreFailureReason" },
					"the parse-failure arm",
				],
				[
					"version-mismatch",
					{ ok: false, reasonKey: "settingsRestoreFailureVersionReason" },
					"the version-mismatch arm",
				],
				[
					"count-mismatch",
					{ ok: false, reasonKey: "settingsRestoreFailureReason" },
					"the count-mismatch arm",
				],
				[
					"duplicate-ids",
					{ ok: false, reasonKey: "settingsRestoreFailureReason" },
					"the duplicate-ids arm",
				],
			];
			for (const [name, decision, label] of invalidArms) {
				const instance = flow.createRestoreFlow(
					plannedFlowOptions(s, {
						validate: [decision],
						readCounts: [],
						folderConfigured: false,
					}),
				);
				const gate = await instance.pickAndValidate();
				assert.equal(gate.outcome, "invalid", `${label} lands the invalid decision`);
				assert.equal(
					await s.storeFingerprint(),
					fingerprintBefore,
					`${label} leaves the store byte-identical (zero writes — the E7-R01 catastrophic class)`,
				);
				void name;
			}
			// The {m} queued-read isolation: hold a save between INSERT and COMMIT,
			// run the pre-gate read mid-window — it must read the COMMITTED count
			// (2), never the uncommitted row (3). 7.5 DEV scaffold correction
			// (recorded): the scaffolded arm AWAITED the held save job, deadlocking
			// the choreography (the held job's promise never settles before the
			// release). The save job is now observed un-awaited; the pre-gate read
			// (FIFO-queued behind the open transaction) is awaited AFTER the
			// release — it then reads the COMMITTED truth, which the gate
			// composition now asserts directly (currentCount === 2 — the
			// strengthening the arm's own comment describes).
			s.holdCommit();
			const heldSave = s.writeQueue.enqueue(() => heldSaveTransaction(s));
			// H1/F022 — the held-save boundary: the save's COMMIT entered the
			// armed gate (BEGIN+INSERT executed; the row is uncommitted).
			await s.untilCommitHold(1);
			const midOptions = plannedFlowOptions(s, {
				validate: [
					{
						ok: true,
						snapshot: validatedSnapshot(
							[restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")],
							{},
						),
					},
				],
				readCounts: [],
				folderConfigured: false,
			});
			// 7.5 DEV scaffold correction (recorded, continued): the mid-window
			// {m} read must be the REAL FIFO-queued count read — a scripted value
			// could never observe committed truth, which is the property this arm
			// exists to prove. The override binds the same queued-read shape the
			// composition root binds.
			midOptions.readCurrentCount = async () =>
				await s.writeQueue.enqueue(async () => s.countRows());
			const midInstance = flow.createRestoreFlow(midOptions);
			const enqueuesBefore = s.queueEnqueueCount();
			const midGatePromise = midInstance.pickAndValidate();
			// H1/F022 — the mid-window staged-read boundary: the gate read's
			// FIFO job has been accepted by the observed queue (it pools behind
			// the open transaction), observed — never a wall-clock guess.
			await s.untilQueueEnqueues(enqueuesBefore + 1);
			assert.equal(
				s.countRows(),
				3,
				"control: the uncommitted row IS visible on the shared connection mid-transaction",
			);
			s.releaseCommit(true);
			// H1/F022 — the release-side chains are the awaited promises below
			// (the held save's rejection and the gate read's resolution); the
			// redundant wall-clock settle is removed.
			await heldSave.catch(() => undefined);
			const midGate = await midGatePromise;
			assert.equal(midGate.outcome, "gate", "the valid file still reaches the gate mid-window");
			assert.equal(
				(midGate as { currentCount?: number }).currentCount,
				2,
				"the queued gate read observed only COMMITTED truth (2), never the uncommitted row (3)",
			);
			assert.equal(
				s.countRows(),
				2,
				"the save ROLLBACKed (the queued gate read observed only COMMITTED truth)",
			);
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-8 [P0] the post-restore FINAL snapshot content matches the restored truth over the REAL writer, and a failed final write leaves the store + record intact (the 7.2 silence family) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			await s.metaStore.set(BACKUP_META_KEY_FOLDER_REFERENCE, STORED_REFERENCE_JSON);
			const restored = [
				restoredEntry("restored-1", "2026-08-01T10:00:00.000Z"),
				restoredEntry("restored-2", "2026-08-02T10:00:00.000Z"),
			];
			s.writeSnapshotFile(snapshotTextFor(restored));
			const instance = flow.createRestoreFlow(
				plannedFlowOptions(s, {
					validate: [
						{
							ok: true,
							snapshot: validatedSnapshot(restored, { entryCount: 2 }),
						},
					],
					readCounts: [2, 2],
					folderConfigured: true,
				}),
			);
			await instance.pickAndValidate();
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "committed-verified", "the confirmed restore commits");
			// H1/F022 — the post-restore final write's boundary: the observed
			// writer core settles (the file rename + bookkeeping committed)
			// and the FIFO drains, before the bytes are read.
			await s.untilCoreSettled();
			await s.queueIdle();
			const bytes = s.finalSnapshotBytes();
			assert.ok(bytes !== null, "the post-restore final snapshot wrote real bytes");
			const payload = JSON.parse(bytes) as {
				entryCount: number;
				entries: Array<Record<string, unknown>>;
			};
			assert.equal(
				payload.entryCount,
				2,
				"the final snapshot content matches the restored truth (the DB count)",
			);
			assert.deepEqual(
				payload.entries.map((entry) => entry.id),
				// 7.5 DEV scaffold correction (recorded): the scaffolded expectation
				// listed the restored ids in file order, but the snapshot rides the
				// dedicated read seam's AUTHORITATIVE sequence (activity_at DESC,
				// logged_at DESC, id ASC — restored-2's later timestamp sorts
				// first). The strengthened pin asserts the authoritative order.
				["restored-2", "restored-1"],
				"the final snapshot carries the restored rows in the read seam's authoritative order, never the pre-restore catalog",
			);
			// The failed-final-write arm: the store + record stay intact, the failure
			// is observed + counted silently (the 7.2 silence family, next-save retry).
			const s2 = buildScenario();
			try {
				await s2.seedEntries(PRE_RESTORE);
				await s2.metaStore.set(BACKUP_META_KEY_FOLDER_REFERENCE, STORED_REFERENCE_JSON);
				const restored2 = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s2.writeSnapshotFile(snapshotTextFor(restored2));
				const options = plannedFlowOptions(s2, {
					validate: [
						{
							ok: true,
							snapshot: validatedSnapshot(restored2, { entryCount: 1 }),
						},
					],
					readCounts: [2, 1],
					folderConfigured: true,
				});
				const instance2 = flow.createRestoreFlow(options);
				// Inject the final-write fault at the REAL writer's file port: the
				// restore's drain sentinel settles first (its own write fails —
				// settle-based quiescence proceeds), then the FINAL write fails (the
				// 7.2 silence family). 7.5 DEV scaffold correction (recorded): the
				// shared file port's fault counter is now settable — TWO faults arm
				// BOTH writer runs (the sentinel's and the final write's).
				s2.failFilePortWrites(2);
				setSnapshotWriterRuntime(createSnapshotWriterCore());
				try {
					await instance2.pickAndValidate();
					const run2 = await instance2.confirmRestore();
					assert.equal(
						run2.outcome,
						"committed-verified",
						"the restore commits regardless of the final write",
					);
					assert.equal(
						instance2.restoreFailureCount(),
						1,
						"the failed final write is observed + counted silently",
					);
					// 7.5 DEV scaffold correction (recorded): the pre-restore
					// fingerprint comparison was unsatisfiable as scaffolded — the
					// confirmed restore legitimately REPLACES the catalog, so the
					// store fingerprint changes with the restore itself. The intact
					// property is asserted against the restored truth: the restored
					// rows survive, the device-local keys are untouched, and NO
					// partial bookkeeping landed from the failed writes (the engine
					// refreshes the timestamp ONLY on a committed write — both failed
					// writes left it absent).
					assert.deepEqual(
						s2.entryIds(),
						["restored-1"],
						"the restored record survives the failed final write (never unmade)",
					);
					assert.equal(
						await s2.metaStore.get(BACKUP_META_KEY_LAST_TIMESTAMP),
						null,
						"the failed writes left NO partial bookkeeping (the timestamp is refreshed ONLY on a committed write)",
					);
					assert.equal(
						await s2.metaStore.get(BACKUP_META_KEY_FOLDER_REFERENCE),
						STORED_REFERENCE_JSON,
						"the device-local folder reference is untouched by the failed write",
					);
				} finally {
					setSnapshotWriterRuntime(null);
				}
			} finally {
				s2.cleanup();
			}
		} finally {
			s.cleanup();
		}
	});
});

// ---------------------------------------------------------------------------
// E7 automation expansion (the story-7.5 automate pass): the E7-JOURNEY-001
// restore hop — the COMPOSED journey across the landed seams (validate → gate
// decision → drain → replace → draft discard → meta exact-set → proof →
// final-write). The planned I45 arms prove the pieces piecewise; NO arm
// composed the chain through the REAL validate seam (the real Zod envelope
// decision over the REAL serializer's own bytes) with the REAL FIFO-queued
// count read for BOTH the {m} gate input and the post-commit proof, and a
// CONFIGURED folder so the final write rides the same composed chain. This
// suite owns that composed hop (the epic's P2 journey face; the deep
// per-stage orderings stay pinned by the planned C45/I45 arms — never
// re-pinned here).
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// 7.5 remediation wave 1 (migration-data verdict-null): the end-to-end class
// arm. The entry verdict used to admit .nullable() while entries.verdict is a
// NOT NULL column — a gate-authorized file carrying a null verdict then failed
// the replace INSERT wholesale. The validator now owns the strictness: null is
// NOT a valid stored verdict, the file lands the INVALID decision with ZERO
// writes, and gate-authorization is never reached (confirmRestore fails
// closed).
// ---------------------------------------------------------------------------
