import assert from "node:assert/strict";
import { describe, jest, test } from "@jest/globals";
import type { EditStoredRow } from "../../data/edit-form-decisions.ts";
import { createEditUpdateRuntime } from "../../data/entry-update.ts";
import { R1_F, R1_REFERENCE, R1_TIMES, r1Deferred, r1Entries } from "./r1-atdd-fixtures.ts";
import { RUN9_C, RUN9_J, RUN9_K, RUN9_OTHER } from "./r1-run9.test-helper.ts";
import {
	createRun11Fixture,
	R11_EXPECTED,
	R11_L,
	R11_S,
	R11_TIME_R,
	r11EntriesR,
	run12LegacyCausalWitness,
	run12MatrixCausalWitness,
} from "./r1-run11-fixtures.test-helper.ts";
import { createIndependentSpaceAudit, hash } from "./r1-run11-observation.test-helper.ts";
import { createR1Sqlite, journalBytes } from "./r1-sqlite.test-helper.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import { readRecordOwnedSnapshotMeta } from "./serializer.ts";

describe("R1 run11 independent A/B retention via actual interrupted writer", () => {
	const copyBoundaries = [
		{ row: "LP00", member: "A", phase: "intent" },
		{ row: "LP02", member: "A", phase: "created" },
		{ row: "LP05", member: "A", phase: "copied" },
		{ row: "LP06", member: "A", phase: "folded" },
		{ row: "LP00", member: "B", phase: "intent" },
		{ row: "LP02", member: "B", phase: "created" },
		{ row: "LP05", member: "B", phase: "copied" },
		{ row: "LP06", member: "B", phase: "folded" },
		{ row: "LP07", member: "both", phase: "retained" },
		{ row: "DR00", member: "both", phase: "releasing" },
	];
	for (const boundary of copyBoundaries)
		for (const op of ["set", "get"] as const)
			for (const fault of ["before", "after"] as const) {
				test(`R1-R11-RETENTION-ALLOCATION-FAILURES/${boundary.row}/${boundary.member}/${boundary.phase}/${op}/${fault}`, async () => {
					const t = createRun11Fixture();
					try {
						const expected = await t.interruptB();
						t.protectPair(expected);
						t.reopen();
						t.armMetaFault((key, raw, actualOp) => {
							if (key !== R11_L || actualOp !== op || !raw) return false;
							const l = JSON.parse(raw);
							if (boundary.phase === "retained")
								return l.pair?.phase === "retained" && l.copy === null;
							if (boundary.phase === "releasing") return l.release?.phase === "releasing";
							if (boundary.phase === "folded")
								return (
									l.pair?.phase === "collecting" &&
									l.copy === null &&
									l.pair.members[boundary.member === "A" ? 0 : 1].archive !== null
								);
							return l.copy?.member === boundary.member && l.copy?.phase === boundary.phase;
						}, fault);
						const ports = t.f.ports("C");
						const flow = t.f.production.change.createChangeFolderFlow({
							...ports,
							writer: t.f.production.writer.getSnapshotWriterRuntime(),
							picker: {
								pickFolder: async () => ({
									granted: true,
									reference: structuredClone(R1_REFERENCE),
								}),
							},
							buildFilePort: (reference) => {
								assert.deepEqual(reference, R1_REFERENCE);
								return t.f.production.platform.createFolderFilePort(reference);
							},
							readRecordMeta: ports.readRecordMeta,
						});
						const outcome = await flow.beginChange();
						assert.equal(
							t.metaFaultHits(),
							1,
							`${boundary.row}: actual admitted retention boundary must be reached once`,
						);
						t.assertBoth(expected, `${boundary.row}/${fault}`);
						t.assertEveryPrefix();
						if (op === "set" && fault === "after")
							assert.equal(
								outcome.arm,
								"committed",
								"exact readback acknowledges effect-then-throw once",
							);
						else
							assert.equal(
								outcome.arm,
								"failed-held",
								"unacknowledged metadata cannot advance Q success",
							);
						assert.ok(t.audit().audited > 0);
					} finally {
						await t.destroy();
					}
				});
			}
	test("R1-R11-AUTO-AB-HEALTHY-Q: real committed edit, singleton and exact persisted grant; zero new selection", async () => {
		const t = createRun11Fixture();
		const sql = createR1Sqlite();
		const pending: Promise<unknown>[] = [];
		try {
			// Record setup precedes the failure. No document/private authority is edited by this test.
			sql.seed("C");
			sql.db
				.prepare("UPDATE entries SET expression = ? WHERE id = ?")
				.run("Before actual edit", "synthetic-r1-C");
			const stored = sql.db
				.prepare("SELECT * FROM entries WHERE id = ?")
				.get("synthetic-r1-C") as unknown as EditStoredRow;
			const expected = await t.interruptB();
			t.protectPair(expected);
			t.reopen();
			const core = t.f.production.writer.getSnapshotWriterRuntime();
			const enqueue = core.enqueue.bind(core);
			const settled = r1Deferred<unknown>();
			let enqueues = 0;
			const spy = jest.spyOn(core, "enqueue").mockImplementation((ports, request) => {
				enqueues++;
				assert.equal(Object.hasOwn(ports, "selectedFolderContinuation"), false);
				assert.deepEqual(request, { folderReference: null });
				const result = enqueue(ports, request);
				pending.push(result);
				void result.then(settled.resolve, settled.resolve);
				return result;
			});
			const auto = t.f.production.auto.createAutoSnapshotEnqueuer({
				meta: t.f.meta,
				writeQueue: sql.writeQueue,
				readEntries: sql.ports.readEntries,
				readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
				serialize: t.f.production.serializer.serializeSnapshot,
				filePort: t.f.production.auto.createPersistedReferenceFilePort(t.f.meta),
				clock: () => R1_TIMES.C,
			});
			const edit = createEditUpdateRuntime({
				database: sql.database,
				writeQueue: sql.writeQueue,
				now: () => new Date(R1_TIMES.C),
				onRealSave: auto.onRealSave,
			});
			const entry = r1Entries("C")[0]!;
			assert.equal(
				await edit.saveEdits({
					id: entry.id,
					stored,
					touched: ["expression"],
					loadedName: "Synthetic Maker Before actual edit",
					form: {
						verdict: entry.verdict,
						name: "Synthetic Maker Fixture C",
						type: entry.type,
						origin: entry.origin,
						distillery: entry.distillery,
						expression: entry.expression,
						flavorTags: entry.flavor_tags,
						sliders: { sweetDry: 0.25, lightFull: null, smoothPunchy: 0.5 },
						notes: entry.notes,
						pricePaid: entry.price_paid,
					},
				}),
				"saved",
			);
			const result = (await settled.promise) as { status: string };
			assert.equal(edit.realSaveEventCount(), 1);
			assert.equal(enqueues, 1);
			assert.equal(result.status, "committed", JSON.stringify(result));
			assert.equal(auto.enqueueFailureCount(), 0);
			assert.equal(t.f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, journalBytes("C"));
			t.assertBoth(expected, "actual automatic Q");
			t.assertEveryPrefix();
			spy.mockRestore();
		} finally {
			await Promise.allSettled(pending);
			jest.restoreAllMocks();
			await sql.destroy();
			await t.destroy();
		}
	});
	test("R1-R11-NEW-AB-SELECTED-Q / AB-Q-ORDINARY-R: exact same grant, both originals through cold reopen", async () => {
		const t = createRun11Fixture();
		try {
			const expected = await t.interruptB();
			t.protectPair(expected);
			t.reopen();
			let picks = 0;
			const qPorts = t.f.ports("C");
			const flow = t.f.production.change.createChangeFolderFlow({
				...qPorts,
				writer: t.f.production.writer.getSnapshotWriterRuntime(),
				picker: {
					pickFolder: async () => {
						picks++;
						return { granted: true, reference: structuredClone(R1_REFERENCE) };
					},
				},
				buildFilePort: (reference) => {
					assert.deepEqual(reference, R1_REFERENCE);
					return t.f.production.platform.createFolderFilePort(reference);
				},
				readRecordMeta: qPorts.readRecordMeta,
			});
			const q = await flow.beginChange();
			assert.equal(
				q.arm,
				"committed",
				"same-folder Q must actually succeed; refusal is not delivery",
			);
			assert.equal(picks, 1);
			t.assertBoth(expected, "Q");
			t.assertEveryPrefix();
			assert.ok(t.f.values.get(R11_L), "two copied archive receipts must actually be acknowledged");
			const archives = t.f.saf
				.snapshot()
				.filter((doc) => /^forgetfuldrinker-backup\.kept\.[1-9][0-9]*\.json$/.test(doc.name));
			assert.equal(archives.length, 2);
			assert.deepEqual(archives.map((d) => d.bytes).sort(), [expected.A, expected.B].sort());
			assert.equal(t.f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, R11_EXPECTED.Q);
			const archiveWrites = t.f.saf.events.filter(
				(e) => e.op === "write" && /\.kept\./.test(e.name),
			).length;
			const rPorts = {
				...t.f.ports("C"),
				readEntries: async () => r11EntriesR(),
				clock: () => R11_TIME_R,
			};
			assert.equal(Object.hasOwn(rPorts, "selectedFolderContinuation"), false);
			t.nextAttempt();
			const r = await t.f.production.writer
				.getSnapshotWriterRuntime()
				.enqueue(rPorts, { folderReference: null });
			assert.equal(r.status, "committed");
			t.assertBoth(expected, "ordinary R");
			t.assertEveryPrefix();
			assert.equal(
				t.f.saf.events.filter((e) => e.op === "write" && /\.kept\./.test(e.name)).length,
				archiveWrites,
				"ordinary rollover allocates/writes zero archives",
			);
			t.reopen();
			t.assertBoth(expected, "cold reopen");
			assert.equal(t.f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, R11_EXPECTED.R);
			const audit = t.audit();
			assert.ok(audit.producer > 0);
			assert.equal(audit.producer, audit.audited);
		} finally {
			await t.destroy();
		}
	});
	test("R1-R11-R01-CONFLICT-ONLY-RETENTION: healthy A/B/Q/R has zero archive allocation", async () => {
		const t = createRun11Fixture();
		try {
			for (const generation of ["A", "B", "C"] as const)
				assert.equal((await t.f.write(generation)).status, "committed");
			t.nextAttempt();
			const result = await t.f.production.writer
				.getSnapshotWriterRuntime()
				.enqueue(
					{ ...t.f.ports("C"), readEntries: async () => r11EntriesR(), clock: () => R11_TIME_R },
					{ folderReference: null },
				);
			assert.equal(result.status, "committed");
			assert.equal(t.f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, R11_EXPECTED.R);
			assert.equal(
				t.f.saf.events.filter((e) => e.op === "create" && /\.kept\./.test(e.name)).length,
				0,
			);
			assert.ok(t.audit().audited > 0);
		} finally {
			await t.destroy();
		}
	});
	test("R1-R11-READABLE-V1: independent exact A/B/Q/R and private namespace exclusion", async () => {
		const digests = {
			A: "eb7470e7a5db3652f888489716fc3f23fdee2c0f6ec4abac341f8fb17e0e5757",
			B: "73c190f113c20324287b566d5fb1246351b684ba8a6fa9e8bc7a3920add0f76f",
			Q: "018bce32066f5cdd774346a3e20599798c5e70687d12d6621a7e9f337c89a117",
			R: "695a9efbd3df864a369722ec99ce0a4b656a13c8248bfc2ec363a74eb1021b7d",
		};
		for (const key of ["A", "B", "Q", "R"] as const) {
			assert.equal(hash(R11_EXPECTED[key]), digests[key]);
			assert.equal(Buffer.byteLength(R11_EXPECTED[key]), 2115);
			assert.equal(validateSnapshotFile(R11_EXPECTED[key]).ok, true);
			assert.deepEqual(Object.keys(JSON.parse(R11_EXPECTED[key])), [
				"format",
				"version",
				"exportedAt",
				"entryCount",
				"entries",
				"meta",
			]);
		}
		const rows = new Map([
			["milestone_backup_suggestion_dismissed", "1"],
			[R11_L, "private"],
			[`backup_replacement_space:${hash(R1_REFERENCE.uri)}`, "private"],
			["backup_last_confirmed", "private"],
		]);
		assert.deepEqual(
			await readRecordOwnedSnapshotMeta({
				get: async (key) => rows.get(key) ?? null,
				set: async () => {
					throw new Error("read-only");
				},
			}),
			{ milestone_backup_suggestion_dismissed: "1" },
		);
	});
});

test("R1-R11 developer: baseline initial write reports a committed result", async () => {
	const t = createRun11Fixture();
	try {
		const result = await t.f.write("A");
		assert.deepEqual(result, { status: "committed", timestamp: R1_TIMES.A });
	} finally {
		await t.destroy();
	}
});

for (const field of ["pair", "copy", "release"] as const)
	for (const bad of [false, 0, ""]) {
		test(`R1-R12-C01 literal-null ${field}/${JSON.stringify(bad)} writer and recovery preserve exact state`, async () => {
			const t = createRun11Fixture();
			try {
				assert.equal((await t.f.write("A")).status, "committed");
				const l = {
					version: 2,
					folder: R1_REFERENCE,
					fingerprint: hash(R1_REFERENCE.uri),
					revision: 1,
					pair: null,
					copy: null,
					release: null,
					[field]: bad,
				};
				t.plantPrivate(R11_L, JSON.stringify(l));
				const before = t.f.freeze();
				const start = t.f.events.length;
				const result = await t.f.production.writer
					.getSnapshotWriterRuntime()
					.enqueue(t.f.ports("C"), { folderReference: null });
				assert.equal(
					result.status,
					"failed",
					"C01: malformed active L must refuse, including immediate failure handling",
				);
				assert.deepEqual(t.f.freeze(), before, "C01: provider/J/K/L/S/C/raw success bytes changed");
				const controller = await t.f.controller();
				await assert.rejects(controller.recover());
				await controller.recoverFailure();
				assert.deepEqual(
					t.f.freeze(),
					before,
					"C01: recovery/failure repair must retain malformed bytes",
				);
				assert.equal(
					t.f.events
						.slice(start)
						.some((e) => e.op === "set" || ["create", "write", "delete"].includes(e.op)),
					false,
				);
				assert.throws(
					() => t.audit(),
					/SEMANTIC|RECORD|assert|object|keys/i,
					"C01: independent audit must reject malformed literal-null record",
				);
			} finally {
				await t.destroy();
			}
		});
	}

test("R1-R12-C02 one-shot strict inventory cannot inline-repair interrupted baseline A/B", async () => {
	const t = createRun11Fixture();
	try {
		const expected = await t.interruptB();
		t.protectPair(expected);
		t.reopen();
		const before = t.f.freeze();
		t.armStrictFault(() => true);
		const runtime = t.f.production.writer.getSnapshotWriterRuntime();
		const result = await runtime.enqueue(t.f.ports("C"), { folderReference: null });
		assert.equal(t.strictFault()!.hits, 1);
		assert.deepEqual(result, {
			status: "failed",
			failedStep: "read",
			cause: "one-shot-strict-query-uncertain",
		});
		assert.deepEqual(
			t.f.freeze(),
			before,
			"C02: first strict rejection must stop same-entry mutation even when later queries are healthy",
		);
		t.assertBoth(expected, "strict failed entry");
		assert.equal(
			(await runtime.enqueue(t.f.ports("C"), { folderReference: null })).status,
			"committed",
			"C02: separately enqueued entry may retry",
		);
		t.assertBoth(expected, "fresh retry");
		t.assertEveryPrefix();
		assert.ok(t.audit().audited > 0);
	} finally {
		await t.destroy();
	}
});

async function r12ActiveSpace(t: ReturnType<typeof createRun11Fixture>) {
	assert.equal((await t.f.write("A")).status, "committed");
	await t.f.established("B");
	const old = t.f.journal();
	old.roles.P!.creatorOperationId = RUN9_OTHER;
	t.f.values.delete(RUN9_K);
	t.f.values.delete(RUN9_C);
	t.plantPrivate(RUN9_J, JSON.stringify(old));
	t.reopen();
	const result = await t.f.production.writer.getSnapshotWriterRuntime().enqueue(
		{
			...t.f.ports("C"),
			proveFolder: true,
			selectedFolderContinuation: { kind: "selected-folder", reference: R1_REFERENCE },
		},
		{ folderReference: R1_REFERENCE },
	);
	assert.equal(
		result.status,
		"committed",
		"C02/C03: actual selected-grant writer must create active space",
	);
	assert.ok(JSON.parse(t.f.values.get(R11_S)!).active);
}

for (const active of [false, true])
	for (const site of [
		"initial-inventory",
		"after-create",
		"between-text-bytes",
		"before-remove",
	] as const) {
		test(`R1-R12-C02 one-shot secondary/${active ? "active" : "baseline"}/${site}`, async () => {
			const t = createRun11Fixture();
			let restore = () => {};
			try {
				if (active) await r12ActiveSpace(t);
				const expected = await t.interruptB();
				t.protectPair(expected);
				t.reopen();
				const ports = t.f.ports("C");
				const docs = ports.filePort.snapshotDocuments!;
				const uncertain = new Error(`strict-secondary-${site}`);
				const arm = () => {
					if (!t.strictFault()) t.armStrictFault(() => true, uncertain);
				};
				if (site === "initial-inventory") arm();
				else if (site === "between-text-bytes") {
					const proto = t.f.saf.NativeFile.prototype;
					const original = proto.text;
					proto.text = async function () {
						const text = await original.call(this);
						arm();
						return text;
					};
					restore = () => {
						proto.text = original;
					};
				} else {
					const method = site === "after-create" ? "create" : "remove";
					const original = docs[method].bind(docs) as (...args: any[]) => Promise<any>;
					(docs as any)[method] = async (...args: any[]) => {
						if (site === "before-remove") arm();
						const result = await original(...args);
						if (site === "after-create") arm();
						return result;
					};
				}
				const runtime = t.f.production.writer.getSnapshotWriterRuntime();
				const result = await runtime.enqueue(ports, { folderReference: null });
				assert.equal(
					t.strictFault()?.hits,
					1,
					"C02: actual secondary native fault must be reached once",
				);
				assert.equal(result.status, "failed");
				assert.equal(
					result.status === "failed" && result.cause,
					uncertain.message,
					"C02: original strict query error must survive swallowed proof/failure paths",
				);
				assert.deepEqual(
					t.f.freeze(),
					t.strictFault()!.after,
					"C02: no provider/private/raw success mutation after FIRST strict rejection",
				);
				t.assertBoth(expected, `${active}/${site}/failed`);
				restore();
				restore = () => {};
				const retry = await runtime.enqueue(t.f.ports("C"), { folderReference: null });
				assert.equal(
					retry.status,
					"committed",
					"C02: only separately enqueued fresh entry may progress",
				);
				t.assertBoth(expected, `${active}/${site}/retry`);
				t.assertEveryPrefix();
				assert.ok(t.audit().audited > 0);
			} finally {
				restore();
				await t.destroy();
			}
		});
	}

for (const plant of [
	"wrong-write-target",
	"wrong-delete-target",
	"target-raw-corruption",
	"swapped-survivor",
	"wrong-phase-receipts",
	"missing-ACK-history",
	"changed-origin-event-with-ACK",
	"retired-namespace-write",
] as const) {
	test(`R1-R12-C03 truthful unsafe provider mutation/${plant} fails SEMANTIC audit`, async () => {
		const t = createRun11Fixture();
		try {
			await r12ActiveSpace(t);
			assert.ok(t.audit().audited > 0, "C03: preplant actual namespace trace must audit clean");
			const ports = t.f.ports("B"),
				docs = ports.filePort.snapshotDocuments!;
			const method = ["wrong-delete-target", "swapped-survivor", "target-raw-corruption"].includes(
				plant,
			)
				? "remove"
				: "write";
			const original = docs[method].bind(docs) as (...args: any[]) => Promise<any>;
			let hits = 0,
				effects = 0;
			(docs as any)[method] = async (...args: any[]) => {
				if (hits++) return original(...args);
				const prefix = hash(R1_REFERENCE.uri),
					jk = `backup_replacement_space_journal:${prefix}`,
					kk = `backup_replacement_space_authority:${prefix}`;
				const j = JSON.parse(t.f.values.get(jk)!),
					k = JSON.parse(t.f.values.get(kk)!);
				if (plant === "swapped-survivor") {
					[k.transition.targetReceiptId, k.transition.survivorReceiptId] = [
						k.transition.survivorReceiptId,
						k.transition.targetReceiptId,
					];
					await t.f.meta.set(kk, JSON.stringify(k));
				} else if (plant === "wrong-phase-receipts") {
					j.phase = "prepared";
					const raw = JSON.stringify(j);
					k.transition.acceptedJ = raw;
					k.transition.nextJ = raw;
					await t.f.meta.set(jk, raw);
					await t.f.meta.set(kk, JSON.stringify(k));
				} else if (plant === "missing-ACK-history") {
					k.revision++;
					k.transition.fromRevision++;
					// Real persisted change, deliberately WITHOUT a same-key get-return ACK.
					await t.f.meta.set(kk, JSON.stringify(k));
				} else if (plant === "changed-origin-event-with-ACK") {
					const receipt = k.receipts.find((r: any) => r.document.uri === args[0].uri);
					assert.ok(receipt);
					receipt.origin.eventId = RUN9_OTHER;
					await t.f.meta.set(kk, JSON.stringify(k));
					await t.f.meta.get(kk);
				} else if (plant === "retired-namespace-write") {
					const s = JSON.parse(t.f.values.get(R11_S)!);
					s.active = String(Number(s.active) + 1);
					s.revision++;
					await t.f.meta.set(R11_S, JSON.stringify(s));
				}
				let target = args[0];
				if (plant === "wrong-write-target" || plant === "wrong-delete-target") {
					target = Object.values(j.roles).find((r: any) => r !== null && r.uri !== args[0].uri);
					assert.ok(target, "C03: actual distinct unsafe target must exist");
				}
				// Execute actual SDK mutation, through the unmodified producer/capture wrappers.
				// Even malformed authority above is a real MetaStore write, never a forged event.
				if (plant === "target-raw-corruption") {
					// Explicit provider-input corruption, not a forged SDK effect or a positive fixture change.
					t.f.saf.documents.get(target.uri)!.rawBytes = [
						...Buffer.from("external provider raw corruption"),
					];
				}
				const native = new t.f.saf.NativeFile(target.uri);
				if (method === "write") native.write(args[1]);
				else native.delete();
				effects++;
				t.f.saf.setUnavailable(true);
				throw new Error(`actual unsafe provider plant ${plant}`);
			};
			const result = await t.f.production.writer
				.getSnapshotWriterRuntime()
				.enqueue(ports, { folderReference: null });
			assert.equal(result.status, "failed");
			assert.ok(hits >= 1);
			assert.equal(effects, 1, "C03: planted mutation must actually execute");
			const producer = t.capture.ledger(),
				captured = t.capture.captured();
			assert.equal(producer.length, captured.length);
			captured.forEach((event, index) => {
				assert.deepEqual(
					event,
					producer[index]!.raw,
					"C03: producer/capture remain truthfully identical",
				);
			});
			assert.ok(
				captured.some(
					(e) => e.phase === "effect" && e.op === (method === "remove" ? "delete" : "write"),
				),
				"C03: actual unsafe mutation EFFECT must be captured",
			);
			assert.throws(
				() => t.audit(),
				/SEMANTIC:/,
				"C03: faithful producer/capture agreement is insufficient; semantic permission must reject",
			);
		} finally {
			await t.destroy();
		}
	});
}

for (const prefix of ["Q", "release", "R", "cold"] as const)
	for (const member of ["A", "B"] as const)
		for (const damage of ["loss", "corruption"] as const) {
			test(`R1-R12-C03 frozen A/B archive witness/${prefix}/${member}/${damage}`, async () => {
				const t = createRun11Fixture();
				try {
					const expected = await t.interruptB();
					t.protectPair(expected);
					t.reopen();
					const runtime = t.f.production.writer.getSnapshotWriterRuntime();
					if (prefix === "Q" || prefix === "release") {
						t.armMetaFault(
							(key, raw, op) =>
								key === R11_L &&
								op === "get" &&
								!!raw &&
								(prefix === "Q"
									? JSON.parse(raw).pair?.phase === "retained" && JSON.parse(raw).release === null
									: JSON.parse(raw).release !== null),
							"before",
						);
						assert.equal(
							(await runtime.enqueue(t.f.ports("C"), { folderReference: null })).status,
							"failed",
						);
						assert.equal(t.metaFaultHits(), 1, "C03: actual Q/first-release boundary reached");
					} else {
						assert.equal(
							(await runtime.enqueue(t.f.ports("C"), { folderReference: null })).status,
							"committed",
						);
						if (prefix === "R") {
							t.armMetaFault(
								(key, raw, op) =>
									key === R11_L && op === "get" && !!raw && JSON.parse(raw).release !== null,
								"before",
							);
							const rPorts = {
								...t.f.ports("C"),
								readEntries: async () => r11EntriesR(),
								clock: () => R11_TIME_R,
							};
							assert.equal(
								(await runtime.enqueue(rPorts, { folderReference: null })).status,
								"failed",
							);
							assert.equal(t.metaFaultHits(), 1, "C03: actual ordinary R release boundary reached");
						}
					}
					const l = JSON.parse(t.f.values.get(R11_L)!);
					assert.equal(l.pair.phase, "retained");
					const receipt = l.pair.members[member === "A" ? 0 : 1].archive.document;
					assert.equal(
						t.f.saf.snapshot().find((d) => d.uri === receipt.uri)?.bytes,
						expected[member],
						"C03: immutable original member must precede plant",
					);
					assert.ok(t.audit().audited > 0, "C03: original trace before damage audits clean");
					// Truthful backend plant: exact named archive is removed/corrupted by the actual SDK.
					const target = new t.f.saf.NativeFile(receipt.uri);
					if (damage === "loss") target.delete();
					else target.write(`corrupt original ${member}`);
					const witness = () => {
						const actual = t.f.saf.snapshot().find((d) => d.uri === receipt.uri);
						assert.ok(
							actual &&
								actual.bytes === expected[member] &&
								Buffer.from(actual.rawBytes ?? Buffer.from(actual.bytes)).equals(
									Buffer.from(expected[member]),
								),
							`SEMANTIC: frozen ${member} archive witness ${damage}`,
						);
					};
					assert.throws(
						witness,
						/SEMANTIC: frozen/,
						"C03: independent immutable expectation must detect plant",
					);
					const damaged = t.f.freeze();
					if (prefix === "cold") t.reopen();
					assert.equal(
						(
							await t.f.production.writer
								.getSnapshotWriterRuntime()
								.enqueue(t.f.ports("C"), { folderReference: null })
						).status,
						"failed",
						"C03: damaged archive cannot authorize release/success",
					);
					assert.deepEqual(
						t.f.freeze(),
						damaged,
						"C03: provider/private/raw success remains exact after damage refusal",
					);
					assert.throws(
						() => t.audit(),
						/SEMANTIC:/,
						"C03: truthful unsafe archive effect must fail independent semantic audit",
					);
				} finally {
					await t.destroy();
				}
			});
		}

test("R1-R12-C03 truthful copied checkpoint after actual write THROW has no fulfilled-write history", async () => {
	const t = createRun11Fixture();
	try {
		await t.interruptB();
		t.reopen();
		t.armMetaFault(
			(key, raw, op) =>
				key === R11_L && op === "get" && !!raw && JSON.parse(raw).copy?.phase === "created",
			"before",
		);
		assert.equal((await t.f.write("C")).status, "failed");
		assert.equal(t.metaFaultHits(), 1);
		assert.ok(t.audit().audited > 0);
		const l = JSON.parse(t.f.values.get(R11_L)!),
			d = l.copy.archive.document;
		assert.equal(l.copy.phase, "created");
		await t.f.meta.get(R11_L); // A real fresh created ACK precedes this one failed write.
		t.f.saf.arm({ op: "write", name: d.name, variant: "close-then-throw" });
		const file = new t.f.saf.NativeFile(d.uri);
		assert.throws(() => file.write(R11_EXPECTED.A), /R1-native/);
		assert.equal(await file.text(), R11_EXPECTED.A);
		await file.bytes();
		l.copy.phase = "copied";
		l.revision++;
		await t.f.meta.set(R11_L, JSON.stringify(l));
		await t.f.meta.get(R11_L);
		const producer = t.capture.ledger(),
			captured = t.capture.captured();
		captured.forEach((e, i) => {
			assert.deepEqual(e, producer[i]!.raw);
		});
		assert.ok(captured.some((e) => e.op === "write" && e.uri === d.uri && e.phase === "effect"));
		assert.ok(captured.some((e) => e.op === "write" && e.uri === d.uri && e.phase === "throw"));
		assert.throws(
			() => t.audit(),
			/SEMANTIC:.*fulfilled.*history/,
			"C03: complete bytes plus invented copied state never replace actual write return",
		);
		const semantic = createIndependentSpaceAudit();
		assert.throws(
			() => {
				for (const event of captured) semantic(event);
			},
			/SEMANTIC:.*fulfilled.*history/,
			"C03: direct semantic oracle rejects actual write THROW",
		);
	} finally {
		await t.destroy();
	}
});

test("R1-R12-C03 truthful armed removal without exact L release ACK fails semantic audit", async () => {
	const t = createRun11Fixture();
	try {
		await r12ActiveSpace(t);
		await t.interruptB();
		t.reopen();
		t.armMetaFault(
			(key, raw, op) => key === R11_L && op === "get" && !!raw && JSON.parse(raw).release !== null,
			"before",
		);
		assert.equal((await t.f.write("C")).status, "failed");
		assert.equal(t.metaFaultHits(), 1);
		assert.ok(t.audit().audited > 0);
		const l = JSON.parse(t.f.values.get(R11_L)!),
			k = JSON.parse(l.release.armedK),
			prefix = hash(R1_REFERENCE.uri);
		const jk = `backup_replacement_space_journal:${prefix}`,
			kk = `backup_replacement_space_authority:${prefix}`;
		await t.f.meta.set(jk, l.release.retainedJ);
		await t.f.meta.get(jk);
		await t.f.meta.set(kk, l.release.armedK);
		await t.f.meta.get(kk);
		const target = k.receipts.find((r: any) => r.id === k.transition.targetReceiptId).document;
		new t.f.saf.NativeFile(target.uri).delete();
		const producer = t.capture.ledger(),
			captured = t.capture.captured();
		captured.forEach((e, i) => {
			assert.deepEqual(e, producer[i]!.raw);
		});
		assert.ok(
			captured.some((e) => e.op === "delete" && e.uri === target.uri && e.phase === "effect"),
		);
		assert.throws(
			() => t.audit(),
			/SEMANTIC:.*ACK history/,
			"C03: true armed metadata and removal cannot replace missing release acknowledgment",
		);
	} finally {
		await t.destroy();
	}
});

test("R1-R12-C03 truthful copied checkpoint without created ACK remains unauthorized after write THROW", async () => {
	const t = createRun11Fixture();
	try {
		await t.interruptB();
		t.reopen();
		t.armMetaFault(
			(key, raw, op) =>
				key === R11_L && op === "get" && !!raw && JSON.parse(raw).copy?.phase === "created",
			"before",
		);
		assert.equal((await t.f.write("C")).status, "failed");
		assert.equal(t.metaFaultHits(), 1);
		assert.ok(t.audit().audited > 0);
		const l = JSON.parse(t.f.values.get(R11_L)!),
			d = l.copy.archive.document;
		assert.equal(l.copy.phase, "created");
		t.f.saf.arm({ op: "write", name: d.name, variant: "close-then-throw" });
		const file = new t.f.saf.NativeFile(d.uri);
		assert.throws(() => file.write(R11_EXPECTED.A), /R1-native/);
		assert.equal(await file.text(), R11_EXPECTED.A);
		await file.bytes();
		l.copy.phase = "copied";
		l.revision++;
		await t.f.meta.set(R11_L, JSON.stringify(l));
		await t.f.meta.get(R11_L);
		const producer = t.capture.ledger(),
			captured = t.capture.captured();
		captured.forEach((e, i) => {
			assert.deepEqual(e, producer[i]!.raw);
		});
		assert.ok(captured.some((e) => e.op === "write" && e.uri === d.uri && e.phase === "effect"));
		assert.ok(captured.some((e) => e.op === "write" && e.uri === d.uri && e.phase === "throw"));
		assert.throws(
			() => t.audit(),
			/SEMANTIC:.*ACK history/,
			"C03: complete bytes and write THROW cannot replace missing created acknowledgment",
		);
		const semantic = createIndependentSpaceAudit();
		assert.throws(
			() => {
				for (const event of captured) semantic(event);
			},
			/SEMANTIC:.*ACK history/,
			"C03: direct semantic oracle rejects missing created ACK",
		);
	} finally {
		await t.destroy();
	}
});

test("R1-R12-C03 probe remove EFFECT then THROW plus fresh absence has no acknowledged-remove projection", async () => {
	const t = createRun11Fixture();
	try {
		assert.equal((await t.f.write("A")).status, "committed");
		await t.f.established("B");
		const old = t.f.journal();
		old.roles.P!.creatorOperationId = RUN9_OTHER;
		t.f.values.delete(RUN9_K);
		t.f.values.delete(RUN9_C);
		t.plantPrivate(RUN9_J, JSON.stringify(old));
		t.reopen();
		t.f.saf.arm({
			op: "delete",
			name: "forgetfuldrinker-backup.space.1.proof.txt",
			variant: "effect-then-throw",
		});
		const ports = {
			...t.f.ports("C"),
			proveFolder: true,
			selectedFolderContinuation: { kind: "selected-folder" as const, reference: R1_REFERENCE },
		};
		assert.equal(
			(
				await t.f.production.writer
					.getSnapshotWriterRuntime()
					.enqueue(ports, { folderReference: R1_REFERENCE })
			).status,
			"failed",
		);
		assert.equal(t.f.saf.faultHits(), 1);
		const s = JSON.parse(t.f.values.get(R11_S)!);
		assert.equal(s.probe.phase, "removing");
		assert.ok(!t.f.saf.snapshot().some((d) => d.uri === s.probe.receipt.uri));
		assert.ok(
			t.audit().audited > 0,
			"actual attempted removal prefix has no forged return/settlement",
		);
		// A real subsequent healthy enumeration and exact raw S read cannot invent the missing remove return.
		await t.f.ports("C").filePort.snapshotDocuments!.list();
		await t.f.meta.get(R11_S);
		const producer = t.capture.ledger(),
			captured = t.capture.captured();
		captured.forEach((event, index) => {
			assert.deepEqual(event, producer[index]!.raw);
		});
		const removes = captured.filter((e) => e.op === "delete" && e.uri === s.probe.receipt.uri);
		assert.ok(removes.some((e) => e.phase === "effect"));
		assert.ok(removes.some((e) => e.phase === "throw"));
		assert.ok(!removes.some((e) => e.phase === "return"));
		assert.throws(
			() => t.audit(),
			/SEMANTIC:.*post-delete projection/,
			"unknown/throwing remove absence must not receive acknowledged-remove permission",
		);
	} finally {
		await t.destroy();
	}
});

// Causal witnesses are supplemental; the original52 acceptance remains independently RED.
describe("R1 run12 exact original matrix cuts", () => {
	const cases: Array<[number, string, string]> = [
		[5, "R1-B10/create-to-receipt-cut/reject-before/prior-A/ordinary", "create-record-before-J"],
		[6, "R1-B10/create-to-receipt-cut/effect-then-throw/prior-A/ordinary", "ack-after-throw"],
		[7, "R1-B10/create-to-receipt-cut/cut-before/prior-A/ordinary", "create-record-before-J"],
		[
			8,
			"R1-B10/create-to-receipt-cut/reject-before/first-setup/ordinary",
			"create-record-before-J",
		],
		[9, "R1-B10/create-to-receipt-cut/effect-then-throw/first-setup/ordinary", "ack-after-throw"],
		[10, "R1-B10/create-to-receipt-cut/cut-before/first-setup/ordinary", "create-record-before-J"],
		[
			22,
			"R1-B04/create-P/wrong-suffix/applicable-fixture/recovery-fails-then-next-event",
			"wrong-suffix",
		],
		[
			23,
			"R1-B07/create-T/wrong-suffix/applicable-fixture/recovery-fails-then-next-event",
			"wrong-suffix",
		],
		[
			24,
			"R1-B08/write-T/reject-before/first-setup/recovery-fails-then-next-event",
			"diagnostic-K-J",
		],
		[25, "R1-B08/write-T/cut-before/first-setup/recovery-fails-then-next-event", "diagnostic-K-J"],
		[
			26,
			"R1-B08/write-T/partial-then-throw/first-setup/recovery-fails-then-next-event",
			"diagnostic-K-J",
		],
		[27, "R1-B10/create-F/wrong-suffix/prior-A/ordinary", "wrong-suffix"],
		[28, "R1-B10/create-F/wrong-suffix/prior-A/recovery-fails-then-next-event", "wrong-suffix"],
		[29, "R1-B10/create-F/wrong-suffix/first-setup/ordinary", "wrong-suffix"],
		[30, "R1-B10/create-F/wrong-suffix/first-setup/recovery-fails-then-next-event", "wrong-suffix"],
		[31, "R1-B10/create-to-receipt-cut/reject-before/prior-A/ordinary", "create-record-before-J"],
		[
			32,
			"R1-B10/create-to-receipt-cut/reject-before/prior-A/recovery-fails-then-next-event",
			"create-record-before-J",
		],
		[33, "R1-B10/create-to-receipt-cut/cut-before/prior-A/ordinary", "create-record-before-J"],
		[
			34,
			"R1-B10/create-to-receipt-cut/cut-before/prior-A/recovery-fails-then-next-event",
			"create-record-before-J",
		],
		[
			35,
			"R1-B10/create-to-receipt-cut/reject-before/first-setup/ordinary",
			"create-record-before-J",
		],
		[
			36,
			"R1-B10/create-to-receipt-cut/reject-before/first-setup/recovery-fails-then-next-event",
			"create-record-before-J",
		],
		[37, "R1-B10/create-to-receipt-cut/cut-before/first-setup/ordinary", "create-record-before-J"],
		[
			38,
			"R1-B10/create-to-receipt-cut/cut-before/first-setup/recovery-fails-then-next-event",
			"create-record-before-J",
		],
		[39, "R1-B15/create-P/wrong-suffix/prior-A/recovery-fails-then-next-event", "wrong-suffix"],
		[40, "R1-B15/create-P/wrong-suffix/first-setup/recovery-fails-then-next-event", "wrong-suffix"],
		[41, "R1-B15/create-T/wrong-suffix/prior-A/recovery-fails-then-next-event", "wrong-suffix"],
		[
			42,
			"R1-B15/write-T/reject-before/first-setup/recovery-fails-then-next-event",
			"diagnostic-K-J",
		],
		[43, "R1-B15/write-T/cut-before/first-setup/recovery-fails-then-next-event", "diagnostic-K-J"],
		[
			44,
			"R1-B15/write-T/partial-then-throw/first-setup/recovery-fails-then-next-event",
			"diagnostic-K-J",
		],
		[45, "R1-B15/create-F/wrong-suffix/prior-A/ordinary", "wrong-suffix"],
		[46, "R1-B15/create-F/wrong-suffix/prior-A/recovery-fails-then-next-event", "wrong-suffix"],
		[47, "R1-B15/create-F/wrong-suffix/first-setup/ordinary", "wrong-suffix"],
		[48, "R1-B15/create-F/wrong-suffix/first-setup/recovery-fails-then-next-event", "wrong-suffix"],
		[49, "R1-B17/repair-create-F/wrong-suffix/prior-A/ordinary", "wrong-suffix"],
		[
			50,
			"R1-B17/repair-create-F/wrong-suffix/prior-A/recovery-fails-then-next-event",
			"wrong-suffix",
		],
		[51, "R1-B17/repair-create-F/wrong-suffix/first-setup/ordinary", "wrong-suffix"],
		[
			52,
			"R1-B17/repair-create-F/wrong-suffix/first-setup/recovery-fails-then-next-event",
			"wrong-suffix",
		],
	];
	for (const [index, rowId, mechanism] of cases)
		test(`R1-R12-MATRIX-CAUSE/${index}/${rowId}`, async () => {
			await run12MatrixCausalWitness(index, rowId, mechanism);
		});
});

describe("R1 run12 exact original repair and review cuts", () => {
	const cases: Array<[number, string, string, string]> = [
		[11, "repair-promoting", "first-setup", "effect-then-throw"],
		[12, "repair-promoting", "prior-A", "effect-then-throw"],
		[13, "same-delete", "protecting", "same"],
		[14, "empty-pending", "prepared", "cut"],
		[15, "empty-pending", "staging", "cut"],
		[16, "empty-pending", "prepared", "put-after"],
		[17, "empty-pending", "prepared", "read-throw"],
		[18, "empty-pending", "prepared", "read-mismatch"],
		[19, "empty-pending", "staging", "put-after"],
		[20, "empty-pending", "staging", "read-throw"],
		[21, "empty-pending", "staging", "read-mismatch"],
	];
	for (const [index, mechanism, phase, fault] of cases)
		test(`R1-R12-LEGACY-CAUSE/${index}/${mechanism}/${phase}/${fault}`, async () => {
			await run12LegacyCausalWitness(index, mechanism, phase, fault);
		});
});
