import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "node:test";
import { createDraftRuntime } from "../../data/connection.ts";
import { createEntrySaveRuntime } from "../../data/entry-write.ts";
import { verifySnapshotTargetOwnership } from "./ownership.ts";
import { createSnapshotWriterCore } from "./queue.ts";
import {
	R1_F,
	R1_P,
	R1_PROOF,
	R1_REFERENCE,
	R1_TIMES,
	r1Bytes,
	r1Deferred,
	r1Entries,
} from "./r1-atdd-fixtures.ts";
import { createR1Sqlite } from "./r1-sqlite.test-helper.ts";
import { runRecoverableSnapshotWrite } from "./recoverable-write.ts";
import { SnapshotReplacement } from "./replacement.ts";
import { resolveReplacementContext } from "./replacement-context.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import { readRecordOwnedSnapshotMeta, serializeSnapshot } from "./serializer.ts";
import {
	DRAIN_MAX_SENTINELS,
	drainSnapshotWriterForRestore,
	getSnapshotWriterRuntime,
	observeSnapshotWriterSettlement,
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

type R1Sqlite = ReturnType<typeof createR1Sqlite>;
const AUTHORITY_JOURNAL_KEY = `backup_replacement_journal:${createHash("sha256").update(R1_REFERENCE.uri).digest("hex")}`;

async function seedAuthorityLineage(s: R1Sqlite): Promise<void> {
	s.seed("A");
	assert.equal(
		(await runRecoverableSnapshotWrite(s.ports, { folderReference: R1_REFERENCE })).status,
		"committed",
	);
	s.seed("B");
	assert.equal(
		(await runRecoverableSnapshotWrite(s.ports, { folderReference: R1_REFERENCE })).status,
		"committed",
	);
	assert.equal(s.fileBytes.has(R1_F), true);
	assert.equal(s.fileBytes.has(R1_P), true);
}

async function authoritySnapshot(s: R1Sqlite) {
	const documents = s.ports.filePort.snapshotDocuments;
	assert.ok(documents);
	return {
		documents: (await documents.list()).map((document) => ({
			...document,
		})),
		bytes: [...s.fileBytes],
		metadata: s.db.prepare("SELECT key, value FROM meta ORDER BY key").all(),
	};
}

describe("R1-AUTH wrong-but-complete retained content refuses without recovery writes", () => {
	for (const wrong of ["F", "P", "both"] as const) {
		for (const path of ["direct", "pipeline"] as const) {
			test(`R1-AUTH/wrong-${wrong}/${path}: raw J, identities and both documents survive`, async () => {
				const s = createR1Sqlite();
				try {
					await seedAuthorityLineage(s);
					if (wrong === "F" || wrong === "both") s.fileBytes.set(R1_F, r1Bytes("C"));
					if (wrong === "P" || wrong === "both") s.fileBytes.set(R1_P, r1Bytes("C"));
					const before = await authoritySnapshot(s);
					assert.equal(
						await s.meta
							.get(AUTHORITY_JOURNAL_KEY)
							.then((raw) => (raw === null ? null : JSON.parse(raw).phase)),
						"completed",
						"the counterfactual starts from valid completed authority",
					);
					if (path === "direct") {
						const documents = s.ports.filePort.snapshotDocuments;
						assert.ok(documents);
						const replacement = new SnapshotReplacement(
							documents,
							await resolveReplacementContext(s.ports),
						);
						await assert.rejects(replacement.recover(), /ownership or recovery is ambiguous/);
						await replacement.recoverFailure();
					} else {
						const result = await runRecoverableSnapshotWrite(s.ports, {
							folderReference: R1_REFERENCE,
						});
						assert.equal(result.status, "failed");
						if (result.status === "failed")
							assert.match(result.cause, /ownership or recovery is ambiguous/);
					}
					assert.deepEqual(
						await authoritySnapshot(s),
						before,
						"authority/content refusal must not rewrite raw J, delete a retained generation or change an identity",
					);
				} finally {
					await s.destroy();
				}
			});
		}
	}

	test("R1-AUTH/positive-interruption: an ordinary provider failure remains recoverable", async () => {
		const s = createR1Sqlite();
		const documents = s.ports.filePort.snapshotDocuments;
		assert.ok(documents);
		const read = documents.read;
		try {
			await seedAuthorityLineage(s);
			documents.read = async () => {
				throw new Error("R1-AUTH injected provider read failure");
			};
			const interrupted = await runRecoverableSnapshotWrite(s.ports, {
				folderReference: R1_REFERENCE,
			});
			assert.equal(interrupted.status, "failed");
			assert.equal(
				await s.meta
					.get(AUTHORITY_JOURNAL_KEY)
					.then((raw) => (raw === null ? null : JSON.parse(raw).phase)),
				"needs-recovery",
			);
			documents.read = read;
			assert.equal(
				(await runRecoverableSnapshotWrite(s.ports, { folderReference: R1_REFERENCE })).status,
				"committed",
				"a genuinely recoverable operation failure still permits the next healthy replacement",
			);
		} finally {
			documents.read = read;
			await s.destroy();
		}
	});
});

describe("R1-REMOUNT existing writer settlement observation", () => {
	test("R1-REMOUNT-OBSERVE: lazy subscription observes one settlement and exact unsubscribe, with no new writer work", async () => {
		const s = createR1Sqlite();
		const pending: Promise<unknown>[] = [];
		let observations = 0;
		setSnapshotWriterRuntime(null);
		try {
			// Register before the first writer exists: the future lazy core must
			// inherit the live mount rather than losing the first settlement.
			const unsubscribe = observeSnapshotWriterSettlement(() => {
				observations++;
			});
			const core = getSnapshotWriterRuntime();
			assert.equal(typeof core.observeSettlement, "function");
			const accepted = core.enqueueCount();
			pending.push(core.enqueue(s.ports, { folderReference: null }));
			await pending.at(-1);
			assert.equal(observations, 1);
			assert.equal(core.enqueueCount(), accepted + 1);
			unsubscribe();
			pending.push(core.enqueue(s.ports, { folderReference: null }));
			await pending.at(-1);
			assert.equal(observations, 1, "a dead mount's removed listener is never called");
		} finally {
			setSnapshotWriterRuntime(null);
			await Promise.allSettled(pending);
			await s.destroy();
		}
	});
});
