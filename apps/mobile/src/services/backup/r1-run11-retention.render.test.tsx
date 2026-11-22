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
} from "./r1-run11-fixtures.test-helper.ts";
import { hash } from "./r1-run11-observation.test-helper.ts";
import { createR1Sqlite } from "./r1-sqlite.test-helper.ts";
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
			assert.equal(t.f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, R11_EXPECTED.Q);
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
	const result = await t.f.production.writer
		.getSnapshotWriterRuntime()
		.enqueue(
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
