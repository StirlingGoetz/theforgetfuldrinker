import assert from "node:assert/strict";
import { afterEach, describe, test } from "@jest/globals";
import { R1_F, R1_REFERENCE } from "./r1-atdd-fixtures.ts";
import {
	createRun9Fixture,
	RUN9_C,
	RUN9_J,
	RUN9_K,
	RUN9_OTHER,
	run9Refusal,
	run9ResetMocks,
} from "./r1-run9.test-helper.ts";
import { R11_EXPECTED, R11_S, R11_TIME_R, r11EntriesR } from "./r1-run11-fixtures.test-helper.ts";

afterEach(run9ResetMocks);

describe("R1 run11 exact original A06 inputs and existing folder-selection action", () => {
	for (const origin of ["genuine-omitted-history", "changed-creator-identical-inputs"] as const) {
		test(`R1-R11-OLD-AB-SAME-EXACT-GRANT-Q-R/${origin}`, async () => {
			const f = createRun9Fixture(true);
			try {
				// EXACT original A06 fixture setup, before this continuation's immutable prestate.
				// This represents an old input, never evidence that either historical origin occurred.
				await f.established();
				f.values.delete(RUN9_K);
				f.values.delete(RUN9_C);
				const old = f.journal();
				old.roles.P!.creatorOperationId = RUN9_OTHER;
				f.values.set(RUN9_J, JSON.stringify(old));
				const before = f.freeze();
				const baselineJ = f.values.get(RUN9_J);
				const baselineK = f.values.get(RUN9_K);
				const expected = Object.freeze({ A: R11_EXPECTED.A, B: R11_EXPECTED.B });
				assert.ok(before.documents.some((d) => d.bytes === expected.A));
				assert.ok(before.documents.some((d) => d.bytes === expected.B));
				await run9Refusal(f);
				assert.deepEqual(f.freeze(), before);
				f.reopen();
				let picks = 0;
				const ports = f.ports("C");
				const flow = f.production.change.createChangeFolderFlow({
					...ports,
					writer: f.production.writer.getSnapshotWriterRuntime(),
					picker: {
						pickFolder: async () => {
							picks++;
							return { granted: true, reference: structuredClone(R1_REFERENCE) };
						},
					},
					buildFilePort: (grant) => {
						assert.deepEqual(grant, R1_REFERENCE);
						return f.production.platform.createFolderFilePort(grant);
					},
					readRecordMeta: ports.readRecordMeta,
				});
				assert.equal(
					(await flow.beginChange()).arm,
					"committed",
					"explicit same exact selected folder must establish actual Q",
				);
				assert.equal(picks, 1);
				assert.equal(f.values.get(RUN9_J), baselineJ);
				assert.equal(f.values.get(RUN9_K), baselineK);
				for (const original of before.documents)
					assert.deepEqual(
						f.saf.documents.get(original.uri),
						original,
						"older originals retain exact URI/name/bytes",
					);
				const s = JSON.parse(f.values.get(R11_S)!);
				assert.equal(s.version, 2);
				assert.ok(s.active);
				const finalName = `forgetfuldrinker-backup.space.${s.active}.json`;
				assert.equal(f.saf.snapshot().find((d) => d.name === finalName)?.bytes, R11_EXPECTED.Q);
				const rPorts = {
					...f.ports("C"),
					clock: () => R11_TIME_R,
					readEntries: async () => r11EntriesR(),
				};
				assert.equal(Object.hasOwn(rPorts, "selectedFolderContinuation"), false);
				assert.equal(
					(
						await f.production.writer
							.getSnapshotWriterRuntime()
							.enqueue(rPorts, { folderReference: null })
					).status,
					"committed",
				);
				f.reopen();
				assert.equal(f.saf.snapshot().find((d) => d.name === finalName)?.bytes, R11_EXPECTED.R);
				for (const original of before.documents)
					assert.deepEqual(f.saf.documents.get(original.uri), original);
				assert.equal(f.values.get(RUN9_J), baselineJ);
				assert.equal(f.values.get(RUN9_K), baselineK);
				assert.equal(
					f.saf.events.some((e) => e.op === "create" && e.name === R1_F),
					true,
					"original real B producer remains exercised",
				);
			} finally {
				await f.destroy();
			}
		});
	}
});

test("R1-R11 developer: selected namespace establishes Q with a complete writer result", async () => {
	const f = createRun9Fixture(true);
	try {
		await f.established();
		f.values.delete(RUN9_K);
		f.values.delete(RUN9_C);
		const old = f.journal();
		old.roles.P!.creatorOperationId = RUN9_OTHER;
		f.values.set(RUN9_J, JSON.stringify(old));
		f.reopen();
		const ports = f.ports("C");
		let observed: unknown;
		const runtime = f.production.writer.getSnapshotWriterRuntime();
		const flow = f.production.change.createChangeFolderFlow({
			...ports,
			writer: {
				enqueueCount: () => runtime.enqueueCount(),
				enqueue: async (p, r) => {
					const result = await runtime.enqueue(p, r);
					observed = result;
					return result;
				},
			},
			picker: {
				pickFolder: async () => ({ granted: true, reference: structuredClone(R1_REFERENCE) }),
			},
			buildFilePort: (reference) => f.production.platform.createFolderFilePort(reference),
		});
		await flow.beginChange();
		assert.deepEqual(observed, { status: "committed", timestamp: "2026-11-19T03:00:00.000Z" });
	} finally {
		await f.destroy();
	}
});

async function oldAmbiguityFixture() {
	const f = createRun9Fixture(true);
	await f.established();
	f.values.delete(RUN9_K);
	f.values.delete(RUN9_C);
	const old = f.journal();
	old.roles.P!.creatorOperationId = RUN9_OTHER;
	f.values.set(RUN9_J, JSON.stringify(old));
	f.reopen();
	return f;
}
async function chooseSameFolder(f: ReturnType<typeof createRun9Fixture>) {
	const ports = f.ports("C");
	return f.production.change
		.createChangeFolderFlow({
			...ports,
			writer: f.production.writer.getSnapshotWriterRuntime(),
			picker: {
				pickFolder: async () => ({ granted: true, reference: structuredClone(R1_REFERENCE) }),
			},
			buildFilePort: (reference) => f.production.platform.createFolderFilePort(reference),
		})
		.beginChange();
}

for (const prefix of ["plan", "pending-K", "next-J", "settled-K"] as const) {
	test(`R1-R11 developer: cold namespace ${prefix} completes metadata only before a fresh write`, async () => {
		const f = await oldAmbiguityFixture();
		try {
			const originals = f.saf.snapshot();
			const j0 = f.values.get(RUN9_J),
				k0 = f.values.get(RUN9_K);
			let hits = 0;
			f.observe((e) => {
				if (e.channel !== "meta" || e.op !== "set" || e.stage !== "after" || hits) return;
				const value = e.value ? JSON.parse(e.value) : null;
				const match =
					prefix === "plan"
						? e.key === R11_S && value.pending !== null
						: prefix === "next-J"
							? e.key?.startsWith("backup_replacement_space_journal:")
							: e.key?.startsWith("backup_replacement_space_authority:") &&
								value.transition.kind === (prefix === "pending-K" ? "initialize" : "checkpoint");
				if (match) {
					hits++;
					f.cut();
					throw new Error(`intentional namespace cut ${prefix}`);
				}
			});
			assert.equal((await chooseSameFolder(f)).arm, "failed-held");
			assert.equal(hits, 1);
			f.reopen();
			const eventStart = f.events.length;
			assert.equal(
				(await f.write("C")).status,
				"failed",
				"cold migration does not fabricate the interrupted write",
			);
			assert.equal(JSON.parse(f.values.get(R11_S)!).pending, null);
			assert.equal(
				f.events
					.slice(eventStart)
					.some((e) => e.channel === "provider" && ["create", "write", "delete"].includes(e.op)),
				false,
			);
			assert.deepEqual(f.saf.snapshot(), originals);
			assert.equal(f.values.get(RUN9_J), j0);
			assert.equal(f.values.get(RUN9_K), k0);
			assert.equal((await f.write("C")).status, "committed");
			for (const d of originals) assert.deepEqual(f.saf.documents.get(d.uri), d);
		} finally {
			await f.destroy();
		}
	});
}

for (const phase of ["intent", "created", "verified"] as const) {
	test(`R1-R11 developer: interrupted ${phase} probe requires a fresh exact selection and remains read-only`, async () => {
		const f = await oldAmbiguityFixture();
		try {
			let hits = 0;
			f.observe((e) => {
				if (
					!hits &&
					e.channel === "meta" &&
					e.key === R11_S &&
					e.op === "set" &&
					e.stage === "after" &&
					e.value &&
					JSON.parse(e.value).probe?.phase === phase
				) {
					hits++;
					f.cut();
					throw new Error(`intentional probe cut ${phase}`);
				}
			});
			assert.equal((await chooseSameFolder(f)).arm, "failed-held");
			assert.equal(hits, 1);
			f.reopen();
			const preserved = f.freeze();
			assert.equal((await f.write("C")).status, "failed");
			assert.deepEqual(f.freeze(), preserved);
			assert.equal((await chooseSameFolder(f)).arm, "committed");
			const s = JSON.parse(f.values.get(R11_S)!);
			assert.notEqual(s.active, "1");
			for (const d of preserved.documents) assert.deepEqual(f.saf.documents.get(d.uri), d);
		} finally {
			await f.destroy();
		}
	});
}

test("R1-R11 developer: duplicate extension keys refuse without repairing private metadata", async () => {
	const f = await oldAmbiguityFixture();
	try {
		assert.equal((await chooseSameFolder(f)).arm, "committed");
		const raw = f.values.get(R11_S)!;
		f.values.set(R11_S, raw.replace('"version":2', '"version":2,"version":2'));
		const before = f.freeze();
		f.reopen();
		assert.equal((await f.write("C")).status, "failed");
		assert.deepEqual(f.freeze(), before);
	} finally {
		await f.destroy();
	}
});

for (const bad of [false, 0, ""]) {
	test(`R1-R12-C01 active pending.oldProbe literal-null/${JSON.stringify(bad)}`, async () => {
		const f = await oldAmbiguityFixture();
		try {
			assert.equal((await chooseSameFolder(f)).arm, "committed");
			const active = JSON.parse(f.values.get(R11_S)!).active;
			f.saf.arm({
				op: "create",
				name: `forgetfuldrinker-backup.space.${active}.tmp.json`,
				variant: "cut-after",
			});
			assert.equal((await f.write("B")).status, "failed");
			assert.equal(f.saf.faultHits(), 1);
			f.reopen();
			let hit = 0;
			f.observe((e) => {
				if (
					!hit &&
					e.channel === "meta" &&
					e.op === "set" &&
					e.stage === "after" &&
					e.key === R11_S &&
					e.value &&
					JSON.parse(e.value).pending !== null
				) {
					hit++;
					f.cut();
					throw new Error("actual active migration plan cut");
				}
			});
			assert.equal((await chooseSameFolder(f)).arm, "failed-held");
			assert.equal(hit, 1);
			f.reopen();
			const s = JSON.parse(f.values.get(R11_S)!);
			assert.equal(s.pending.reason, "valid-lost-create");
			assert.equal(s.pending.oldProbe, null);
			// Assert valid null control before changing only the sentinel.
			const { independentSpace } =
				require("./r1-run11-observation.test-helper.ts") as typeof import("./r1-run11-observation.test-helper.ts");
			independentSpace(JSON.stringify(s));
			s.pending.oldProbe = bad;
			f.values.set(R11_S, JSON.stringify(s));
			const before = f.freeze();
			assert.equal((await f.write("C")).status, "failed");
			assert.deepEqual(
				f.freeze(),
				before,
				"C01: malformed active pending plan remains exact through writer catch",
			);
			assert.throws(
				() => independentSpace(JSON.stringify(s)),
				/SEMANTIC/,
				"C01: independent S/probe oracle rejects falsy non-null sentinel",
			);
		} finally {
			await f.destroy();
		}
	});
}
