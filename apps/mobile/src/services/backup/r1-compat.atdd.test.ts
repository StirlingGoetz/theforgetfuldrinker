import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createDraftRuntime } from "../../data/connection.ts";
import { createEntrySaveRuntime } from "../../data/entry-write.ts";
import { verifySnapshotTargetOwnership } from "./ownership.ts";
import { createSnapshotWriterCore } from "./queue.ts";
import {
	R1_F,
	R1_PROOF,
	R1_REFERENCE,
	R1_TIMES,
	r1Bytes,
	r1Deferred,
	r1Entries,
} from "./r1-atdd-fixtures.ts";
import { createR1Sqlite } from "./r1-sqlite.test-helper.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import { readRecordOwnedSnapshotMeta, serializeSnapshot } from "./serializer.ts";
import {
	DRAIN_MAX_SENTINELS,
	drainSnapshotWriterForRestore,
	setSnapshotWriterRuntime,
} from "./writer-runtime.ts";

describe("R1 format/save/queue/current-drain compatibility", () => {
	test("R1-COMPAT-01 / R1-AC4: exact v1 producer corpus and device-local journal exclusion", async () => {
		for (const generation of ["A", "B", "C"] as const) {
			const bytes = r1Bytes(generation);
			assert.equal(
				bytes,
				serializeSnapshot(r1Entries(generation), R1_TIMES[generation], {
					milestone_backup_suggestion_dismissed: "1",
				}),
			);
			assert.deepEqual(Object.keys(JSON.parse(bytes)), [
				"format",
				"version",
				"exportedAt",
				"entryCount",
				"entries",
				"meta",
			]);
			const validated = validateSnapshotFile(bytes);
			assert.equal(validated.ok, true);
			if (validated.ok) assert.deepEqual(validated.snapshot.entries, r1Entries(generation));
		}
		assert.equal(validateSnapshotFile(serializeSnapshot([], R1_TIMES.A)).ok, true);
		for (const sentinel of [null, "0", "true", "1"] as const) {
			const flags = await readRecordOwnedSnapshotMeta({
				get: async () => sentinel,
				set: async () => undefined,
			});
			assert.deepEqual(
				flags,
				sentinel === "1" ? { milestone_backup_suggestion_dismissed: "1" } : {},
			);
		}
		const key = "backup_replacement_journal:synthetic-fingerprint";
		assert.throws(
			() => serializeSnapshot([], R1_TIMES.A, { [key]: "synthetic-local-only" }),
			/device.local|record|meta|journal/i,
			"miswired journal rows must fail closed at the actual producer",
		);
		const imported = JSON.parse(r1Bytes("A"));
		imported.meta[key] = "synthetic-local-only";
		assert.equal(validateSnapshotFile(JSON.stringify(imported)).ok, false);
	});
	test("R1-COMPAT-02 / R1-AC4: real capture commits once without awaiting held backup observer", async () => {
		const s = createR1Sqlite();
		const hold = r1Deferred<void>();
		const hook = r1Deferred<void>();
		const timers = new Set<ReturnType<typeof setTimeout>>();
		const draft = createDraftRuntime({
			database: s.database,
			writeQueue: s.writeQueue,
			setTimer: (job, delay) => {
				const timer = setTimeout(job, delay);
				timers.add(timer);
				return timer;
			},
			clearTimer: (timer) => {
				clearTimeout(timer as ReturnType<typeof setTimeout>);
				timers.delete(timer as ReturnType<typeof setTimeout>);
			},
		});
		let serial = 0;
		const save = createEntrySaveRuntime({
			database: s.database,
			writeQueue: s.writeQueue,
			draft,
			uuid: () => `synthetic-r1-save-${++serial}`,
			now: () => new Date(R1_TIMES.B),
			onRealSave: () => {
				hook.resolve();
				return hold.promise;
			},
		});
		const input = {
			type: "scotch",
			distillery: "Synthetic",
			expression: null,
			origin: null,
			flavorTags: ["flavor-vanilla"],
			sliders: { sweetDry: null, lightFull: null, smoothPunchy: null },
			verdict: "Loved" as const,
		};
		try {
			await save.saveEntry(input);
			await hook.promise;
			assert.equal(save.realSaveEventCount(), 1);
			assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM entries").get()?.n, 1);
			await save.saveEntry(input, { isCancelled: () => true });
			assert.equal(save.realSaveEventCount(), 1);
		} finally {
			hold.resolve();
			for (const timer of timers) clearTimeout(timer);
			await s.destroy();
		}
	});
	test("R1-COMPAT-03 / BI-B20-R1 / R1-AC4: one running + one coalesced slot, runtime reads", async () => {
		const s = createR1Sqlite();
		const entered = r1Deferred<void>();
		const release = r1Deferred<void>();
		let calls = 0;
		let current = "A" as "A" | "B" | "C";
		const reads: string[] = [];
		const ports = {
			...s.ports,
			readEntries: async () => {
				calls++;
				if (calls === 1) {
					entered.resolve();
					await release.promise;
				}
				reads.push(current);
				return r1Entries(current);
			},
		};
		const core = createSnapshotWriterCore();
		const first = core.enqueue(ports, { folderReference: null });
		const pending: Promise<unknown>[] = [first];
		try {
			await entered.promise;
			const second = core.enqueue(ports, { folderReference: null });
			const third = core.enqueue(ports, { folderReference: null });
			pending.push(second, third);
			current = "C";
			release.resolve();
			await Promise.all(pending);
			assert.equal(calls, 2);
			assert.deepEqual(reads, ["C", "C"]);
			assert.equal(core.enqueueCount(), 3);
		} finally {
			release.resolve();
			await Promise.allSettled(pending);
			await s.destroy();
		}
	});
	test("R1-COMPAT-04 / BI-B01,B06 / R1-AC2,AC5: unknown proof is refused before mutation", async () => {
		const s = createR1Sqlite();
		s.fileBytes.set(R1_PROOF, "synthetic foreign proof");
		try {
			const guard = await verifySnapshotTargetOwnership(s.ports.filePort);
			assert.equal(guard.status, "foreign");
			assert.equal(s.fileBytes.get(R1_PROOF), "synthetic foreign proof");
			assert.equal(await s.meta.get("backup_last_timestamp"), null);
			assert.equal(s.fileBytes.has(R1_F), false);
		} finally {
			await s.destroy();
		}
	});
	test("R1-COMPAT-05 / BI-B20-R1 / R1-AC4: bounded current drain exposes exhaustion", async () => {
		const s = createR1Sqlite();
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		let stragglers = DRAIN_MAX_SENTINELS;
		const pending: Promise<unknown>[] = [];
		const ports = {
			...s.ports,
			readEntries: async () => {
				if (stragglers > 0) {
					stragglers--;
					pending.push(core.enqueue(ports, { folderReference: null }));
				}
				return [];
			},
		};
		try {
			const drained = await drainSnapshotWriterForRestore(ports);
			assert.equal(drained.attempts, DRAIN_MAX_SENTINELS);
			assert.equal(drained.exhausted, true);
			await Promise.allSettled(pending);
			assert.equal(await s.meta.get("backup_folder_reference"), null);
		} finally {
			await Promise.allSettled(pending);
			await s.destroy();
		}
	});
});
