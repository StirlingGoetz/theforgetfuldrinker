import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createDraftRuntime } from "../../data/connection.ts";
import { createEditUpdateRuntime } from "../../data/entry-update.ts";
import { createEntrySaveRuntime } from "../../data/entry-write.ts";
import { createAutoSnapshotEnqueuer } from "./auto-snapshot.ts";
import { createManualExporter } from "./manual-export.ts";
import { R1_F, R1_TIMES, r1Bytes, r1Deferred, r1Entries } from "./r1-atdd-fixtures.ts";
import { createR1Sqlite } from "./r1-sqlite.test-helper.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import { createRestoreFlow } from "./restore-flow.ts";
import { serializeSnapshot } from "./serializer.ts";

describe("R1 current consumers / actual services + migrated SQLite (SAF proved separately)", () => {
	test("R1-CONSUMERS-02/capture-edit-auto / BI-B20-R1 / R1-AC4,AC5: real saves feed one silent automatic writer", {
		timeout: 10000,
	}, async () => {
		const s = createR1Sqlite();
		await s.configure();
		const timers = new Set<ReturnType<typeof setTimeout>>();
		const queued: Promise<unknown>[] = [];
		let next = r1Deferred<void>();
		const original = s.writer.enqueue.bind(s.writer);
		s.writer.enqueue = (ports, request) => {
			const work = original(ports, request);
			queued.push(work);
			next.resolve();
			return work;
		};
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
		const auto = createAutoSnapshotEnqueuer({ ...s.ports, readRecordMeta: async () => ({}) });
		const capture = createEntrySaveRuntime({
			database: s.database,
			writeQueue: s.writeQueue,
			draft,
			uuid: () => "synthetic-r1-capture",
			now: () => new Date(R1_TIMES.A),
			onRealSave: auto.onRealSave,
		});
		const edit = createEditUpdateRuntime({
			database: s.database,
			writeQueue: s.writeQueue,
			now: () => new Date(R1_TIMES.C),
			onRealSave: auto.onRealSave,
		});
		const input = {
			type: "scotch",
			origin: null,
			distillery: "Synthetic",
			expression: null,
			flavorTags: ["flavor-vanilla"],
			sliders: { sweetDry: null, lightFull: null, smoothPunchy: null },
			verdict: "Loved" as const,
		};
		try {
			await capture.saveEntry(input);
			await next.promise;
			await Promise.all(queued);
			assert.equal(capture.realSaveEventCount(), 1);
			assert.equal(auto.enqueueFailureCount(), 0);
			const stored = (await s.ports.readEntries())[0] as ReturnType<typeof r1Entries>[number];
			next = r1Deferred<void>();
			const edited = await edit.saveEdits({
				id: stored.id,
				stored: { ...stored, flavor_tags: JSON.stringify(stored.flavor_tags) },
				loadedName: "Synthetic",
				touched: ["notes"],
				form: {
					name: "Synthetic",
					type: stored.type,
					origin: stored.origin,
					distillery: stored.distillery,
					expression: stored.expression,
					flavorTags: stored.flavor_tags,
					sliders: {
						sweetDry: stored.slider_sweet_dry,
						lightFull: stored.slider_light_full,
						smoothPunchy: stored.slider_smooth_punchy,
					},
					verdict: stored.verdict,
					notes: "synthetic corrected fact",
					pricePaid: stored.price_paid,
				},
			});
			await next.promise;
			await Promise.all(queued);
			assert.equal(edited, "saved");
			assert.equal(edit.realSaveEventCount(), 1);
			const bytes = s.fileBytes.get(R1_F) ?? "";
			const restored = validateSnapshotFile(bytes);
			assert.equal(restored.ok, true);
			if (restored.ok) assert.deepEqual(restored.snapshot.entries, await s.ports.readEntries());
			assert.equal(auto.enqueueFailureCount(), 0);
		} finally {
			for (const timer of timers) clearTimeout(timer);
			await Promise.allSettled(queued);
			await s.destroy();
		}
	});
	for (const configured of [true, false]) {
		for (const backupFailure of [false, true]) {
			test(`R1-CONSUMERS-06/current-restore/configured-${configured}/backup-failure-${backupFailure} / BI-B20-R1 / R1-AC5`, async () => {
				const s = createR1Sqlite();
				const queued: Promise<unknown>[] = [];
				const original = s.writer.enqueue.bind(s.writer);
				s.writer.enqueue = (ports, request) => {
					const work = original(ports, request);
					queued.push(work);
					return work;
				};
				try {
					if (configured) await s.configure();
					s.seed("A");
					if (backupFailure)
						s.ports.filePort.write = async () => {
							throw new Error("synthetic unavailable backup provider");
						};
					const flow = createRestoreFlow({
						pickFile: async () => ({ canceled: false, uri: "content://synthetic/r1-import" }),
						readFile: async () => r1Bytes("B"),
						cleanupPickedCopy: async () => undefined,
						validate: validateSnapshotFile,
						readCurrentCount: () =>
							s.writeQueue.enqueue(async () =>
								Number(s.db.prepare("SELECT COUNT(*) AS n FROM entries").get()?.n),
							),
						readEntries: s.ports.readEntries,
						createFilePort: () => s.ports.filePort,
						writeQueue: s.writeQueue,
						database: s.database,
						meta: s.meta,
						draft: { discardDraft: () => undefined },
						readFolderConfigured: async () => configured,
						clock: () => R1_TIMES.B,
					});
					assert.equal((await flow.pickAndValidate()).outcome, "gate");
					// R3: acknowledged COMMIT plus actual database count proof is
					// committed-verified; backup health does not change that outcome.
					assert.equal((await flow.confirmRestore()).outcome, "committed-verified");
					await Promise.allSettled(queued);
					const migrated = r1Entries("B").map((row) => ({
						...row,
						nose_flavor_tags: null,
						finish_flavor_tags: null,
						finish_afterfeel: null,
						finish_persistence: null,
					}));
					assert.deepEqual(await s.ports.readEntries(), migrated);
					if (configured && !backupFailure)
						assert.equal(
							s.fileBytes.get(R1_F),
							serializeSnapshot(migrated, R1_TIMES.B, JSON.parse(r1Bytes("B")).meta),
						);
					// Existing restore always drains once; unconfigured suppresses
					// only the final post-restore snapshot, preserving that consumer.
					if (!configured) assert.equal(queued.length, 1);
				} finally {
					await Promise.allSettled(queued);
					await s.destroy();
				}
			});
		}
	}
	test("R1-CONSUMERS-07/export-reimport / BI-B20-R1 / R1-AC4,AC5: current export preserves actual stored facts without backup effects", async () => {
		const s = createR1Sqlite();
		const cache = new Map<string, string>();
		try {
			s.seed("C");
			await s.configure();
			await s.meta.set("backup_last_timestamp", R1_TIMES.A);
			let exported = "";
			const before = s.writer.enqueueCount();
			const exporter = createManualExporter({
				...s.ports,
				readRecordMeta: async () => ({}),
				serialize: serializeSnapshot,
				cacheTemp: {
					write: async (name, bytes) => {
						cache.set(name, bytes);
						return "file:///synthetic-r1-owned-export";
					},
					delete: async (name) => {
						cache.delete(name);
					},
				},
				share: async () => {
					exported = [...cache.values()][0] ?? "";
					return "sharedAction";
				},
			});
			await exporter.exportNow();
			const validated = validateSnapshotFile(exported);
			assert.equal(validated.ok, true);
			if (validated.ok) assert.deepEqual(validated.snapshot.entries, await s.ports.readEntries());
			assert.equal(s.writer.enqueueCount(), before);
			assert.equal(s.fileBytes.size, 0);
			assert.equal(await s.meta.get("backup_last_timestamp"), R1_TIMES.A);
			assert.equal(cache.size, 0);
		} finally {
			cache.clear();
			await s.destroy();
		}
	});
});
