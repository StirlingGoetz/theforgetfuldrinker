import assert from "node:assert/strict";
import { afterEach, describe, test } from "@jest/globals";
import { R1_F, R1_P, R1_REFERENCE, R1_T, R1_TIMES } from "./r1-atdd-fixtures.ts";
import {
	assertRun9NoMutations,
	assertRun9Survivor,
	createRun9Fixture,
	RUN9_C,
	RUN9_EXPECTED,
	RUN9_J,
	RUN9_K,
	RUN9_OTHER,
	RUN9_RAW,
	run9Refusal,
	run9ResetMocks,
} from "./r1-run9.test-helper.ts";

afterEach(run9ResetMocks);

describe("R1 run9 old-record ambiguity and unambiguous compatibility", () => {
	for (const origin of ["genuine-omitted-history", "changed-creator-identical-inputs"] as const) {
		test(`R1-R9-A06/${origin}/both-copies-preserved-unsuccessful`, async () => {
			const f = createRun9Fixture(true);
			try {
				await f.established();
				f.values.delete(RUN9_K);
				f.values.delete(RUN9_C);
				const j = f.journal();
				j.roles.P!.creatorOperationId = RUN9_OTHER;
				f.values.set(RUN9_J, JSON.stringify(j));
				const expected = f.freeze();
				assertRun9Survivor(f, RUN9_EXPECTED.G0, "old ambiguity before recovery");
				assertRun9Survivor(f, RUN9_EXPECTED.N, "old ambiguity before recovery");
				await run9Refusal(f);
				assert.deepEqual(f.freeze(), expected);
				assert.equal(f.values.has(RUN9_K), false);
			} finally {
				await f.destroy();
			}
		});
	}
	for (const prior of [false, true])
		test(`R1-R9-A08/old-completed/${prior ? "G0-N" : "first"}`, async () => {
			const f = createRun9Fixture(prior);
			try {
				assert.equal((await f.write()).status, "committed");
				f.values.delete(RUN9_K);
				f.values.delete(RUN9_C);
				const before = RUN9_RAW.map((k) => f.values.get(k));
				f.reopen();
				await (await f.controller()).recover();
				assertRun9Survivor(f, RUN9_EXPECTED.N, "old valid completed");
				assert.deepEqual(
					RUN9_RAW.map((k) => f.values.get(k)),
					before,
				);
				assert.equal(f.values.has(RUN9_C), false);
				assert.equal((await f.write("C")).status, "committed");
				assertRun9Survivor(f, RUN9_EXPECTED.Q, "new real Q after old completed");
			} finally {
				await f.destroy();
			}
		});
	test("R1-R9-A09/no-J-K-legacy-F/G0-N-Q", async () => {
		const f = createRun9Fixture(true);
		try {
			const before = f.freeze();
			const at = f.events.length;
			await (await f.controller()).recover();
			assertRun9NoMutations(f, before, at);
			assert.equal((await f.write("B")).status, "committed");
			f.reopen();
			assert.equal((await f.write("C")).status, "committed");
			assertRun9Survivor(f, RUN9_EXPECTED.Q, "legacy to native Q");
		} finally {
			await f.destroy();
		}
	});
	for (const orphan of ["P", "T", "equal-duplicates"] as const)
		test(`R1-R9-A10/${orphan}/read-only-originals`, async () => {
			const f = createRun9Fixture();
			try {
				const names = orphan === "equal-duplicates" ? [R1_P, R1_T] : [orphan === "P" ? R1_P : R1_T];
				const originals = names.map((name) => f.saf.seed({ name, bytes: RUN9_EXPECTED.G0 }));
				const before = RUN9_RAW.map((k) => f.values.get(k));
				await (await f.controller()).recover();
				for (const original of originals)
					assert.deepEqual(
						f.saf.documents.get(original.uri),
						original,
						"orphan never acquires deletion ownership",
					);
				assert.equal(f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, RUN9_EXPECTED.G0);
				assert.deepEqual(
					RUN9_RAW.map((k) => f.values.get(k)),
					before,
				);
				assert.equal(f.values.has(RUN9_C), false);
			} finally {
				await f.destroy();
			}
		});
	for (const occupant of [
		"zero",
		"arbitrary",
		"suffix",
		"directory",
		"duplicate",
		"proof",
	] as const) {
		test(`R1-R9-A11/${occupant}/full-list-zero-only`, async () => {
			const f = createRun9Fixture();
			try {
				f.saf.arm({ op: "create", name: R1_T, variant: "reject-before" });
				f.saf.onPrimitiveFailure(() => f.cut());
				assert.equal((await f.write()).status, "failed");
				f.reopen();
				f.saf.onPrimitiveFailure(null);
				const inventory = {
					zero: [],
					arbitrary: [{ name: "foreign-owner.txt", bytes: "owner" }],
					suffix: [{ name: `${R1_T}.json`, bytes: "" }],
					directory: [{ name: R1_F, bytes: "", kind: "directory" as const }],
					duplicate: [
						{ name: R1_F, bytes: "one" },
						{ name: R1_F, bytes: "two" },
					],
					proof: [{ name: "forgetfuldrinker-backup-proof.txt", bytes: "foreign" }],
				};
				for (const doc of inventory[occupant]) f.saf.seed(doc);
				const before = f.freeze();
				const at = f.events.length;
				const recovered = await (await f.controller()).recover().then(
					() => true,
					() => false,
				);
				assert.equal(recovered, occupant === "zero");
				assertRun9NoMutations(f, before, at);
				assert.equal((await f.write("C")).status, occupant === "zero" ? "committed" : "failed");
			} finally {
				await f.destroy();
			}
		});
	}
	for (const plant of ["delete", "corrupt"] as const)
		for (const boundary of ["recovery-failed", "recovery-success", "next-real-Q"] as const) {
			test(`R1-R9-AD-R6-2/real-${plant}/${boundary}/independent-survivor-oracle`, async () => {
				const f = createRun9Fixture(true);
				try {
					await f.established();
					f.reopen();
					if (boundary === "recovery-failed")
						f.saf.arm({ op: "read", name: R1_F, variant: "reject-before" });
					await (await f.controller()).recover().catch(() => undefined);
					if (boundary === "next-real-Q") {
						f.reopen();
						await f.write("C");
					}
					const expected = boundary === "next-real-Q" ? RUN9_EXPECTED.N : RUN9_EXPECTED.G0;
					assertRun9Survivor(f, expected, "before real negative control");
					for (const doc of f.saf.snapshot().filter((d) => d.bytes === expected)) {
						if (plant === "delete") f.saf.documents.delete(doc.uri);
						else f.saf.documents.get(doc.uri)!.bytes = "corrupted real fixture bytes";
					}
					assert.throws(
						() => assertRun9Survivor(f, expected, "after real negative control"),
						/exact generation must survive/,
					);
				} finally {
					await f.destroy();
				}
			});
		}
});

import { RUN9_HASH, run9Record } from "./r1-run9.test-helper.ts";

describe("R1 run9 N06/N08 future carry retains actual independent origins", () => {
	for (const ownedG0 of [false, true])
		for (const tamper of [false, true])
			test(`R1-R9-N06/${ownedG0 ? "owned-G0" : "legacy-G0"}/interrupted-protection/${tamper ? "paired-tamper" : "cold-handoff"}`, async () => {
				const f = createRun9Fixture(!ownedG0);
				let reached = 0;
				try {
					if (ownedG0) assert.equal((await f.write("A")).status, "committed");
					f.saf.arm({ op: "write", name: R1_P, variant: "partial-then-throw" });
					f.saf.onWriteFailure(() => f.cut());
					assert.equal((await f.write("B")).status, "failed");
					assert.equal(f.saf.faultHits(), 1);
					assertRun9Survivor(f, RUN9_EXPECTED.G0, "fixed G0 before interrupted future carry");
					assert.ok(
						f.values.get(RUN9_K),
						"future P origin must come from actual create before the fault",
					);
					reached++;
					const before = JSON.parse(f.values.get(RUN9_K)!);
					const oldOrigin = structuredClone(before.receipts);
					if (tamper) {
						const j = f.journal();
						j.roles.P!.creatorOperationId = RUN9_OTHER;
						f.values.set(RUN9_J, JSON.stringify(j));
						f.reopen();
						await run9Refusal(f);
					} else {
						const raw = RUN9_RAW.map((key) => f.values.get(key));
						const confirmed = f.values.get(RUN9_C);
						f.reopen();
						await (await f.controller()).recover();
						assert.deepEqual(
							RUN9_RAW.map((key) => f.values.get(key)),
							raw,
						);
						assert.equal(f.values.get(RUN9_C), confirmed);
						assert.equal((await f.write("C")).status, "committed");
						const after = JSON.parse(f.values.get(RUN9_K)!);
						const records = Array.isArray(after.receipts)
							? after.receipts
							: Object.values(after.receipts);
						const originals = Array.isArray(oldOrigin) ? oldOrigin : Object.values(oldOrigin);
						for (const carried of records) {
							const prior = originals.find((r: { id: string }) => r.id === carried.id);
							if (prior)
								assert.deepEqual(
									carried,
									prior,
									"surviving receipt origin remains immutable through rollover",
								);
						}
						assertRun9Survivor(f, RUN9_EXPECTED.Q, "actual new Q after independent carry");
					}
				} finally {
					run9Record({ entered: true, site: "future-P-origin", reached, fired: reached });
					await f.destroy();
				}
			});
	test("R1-R9-N08/lost-K-late-carry/never-regenerated-from-J", async () => {
		const f = createRun9Fixture();
		try {
			await f.write("A");
			await f.established("B");
			assert.ok(f.values.get(RUN9_K), "loss control requires a genuine originally persisted K");
			f.values.delete(RUN9_K);
			const j = f.journal();
			j.roles.P!.creatorOperationId = RUN9_OTHER;
			f.values.set(RUN9_J, JSON.stringify(j));
			f.reopen();
			await run9Refusal(f);
			assert.equal(f.values.has(RUN9_K), false);
		} finally {
			await f.destroy();
		}
	});
});

describe("R1 run9 N11 equality corroborates events without minting history", () => {
	test("R1-R9-N11/equal-bytes-native/legitimate-new-origin", async () => {
		const f = createRun9Fixture();
		try {
			assert.equal((await f.write("A")).status, "committed");
			const firstJ = f.journal();
			const firstK = f.values.get(RUN9_K);
			assert.ok(firstK, "equal bytes positive requires actual first native origin");
			f.reopen();
			assert.equal((await f.write("A")).status, "committed");
			const nextJ = f.journal();
			assert.notEqual(firstJ.operationId, nextJ.operationId);
			assert.deepEqual(firstJ.candidate, nextJ.candidate);
			assert.equal(nextJ.roles.F!.creatorOperationId, nextJ.operationId);
			assert.notEqual(nextJ.roles.F!.uri, nextJ.roles.P!.uri);
			assertRun9Survivor(f, RUN9_EXPECTED.G0, "equal-byte genuine write");
		} finally {
			await f.destroy();
		}
	});
	test("R1-R9-N11/acknowledged-URI-reuse-positive/distinct-create-event-and-receipt", async () => {
		const f = createRun9Fixture();
		let reused = 0;
		try {
			assert.equal((await f.write("A")).status, "committed");
			const first = f.journal().roles.F!;
			const proto = f.saf.NativeDirectory.prototype;
			const create = proto.createFile;
			proto.createFile = function (name, mime) {
				const handle = create.call(this, name, mime);
				if (name === R1_F) {
					assert.equal(
						f.saf.documents.has(first.uri),
						false,
						"provider may reuse only after exact absence",
					);
					const doc = f.saf.documents.get(handle.uri)!;
					f.saf.documents.delete(handle.uri);
					doc.uri = first.uri;
					f.saf.documents.set(doc.uri, doc);
					reused++;
					return new f.saf.NativeFile(first.uri);
				}
				return handle;
			};
			assert.equal((await f.write("B")).status, "committed");
			assert.equal(reused, 1, "actual returned native create handle reuses the removed URI");
			assert.equal(f.journal().roles.F!.uri, first.uri);
			assert.notEqual(f.journal().roles.F!.creatorOperationId, first.creatorOperationId);
			assertRun9Survivor(f, RUN9_EXPECTED.N, "reused URI new F");
			assertRun9Survivor(
				f,
				RUN9_EXPECTED.G0,
				"independent P survives despite historical URI reuse",
			);
			assert.ok(f.values.get(RUN9_K), "reuse authority requires independent persisted events");
			const k = JSON.parse(f.values.get(RUN9_K)!);
			const receipts = (
				Array.isArray(k.receipts) ? k.receipts : Object.values(k.receipts)
			) as Array<{
				id: string;
				document: { uri: string };
				origin: { kind: string; creatorOperationId?: string };
			}>;
			const sameUri = receipts.filter((r) => r.document.uri === first.uri);
			assert.ok(
				sameUri.length >= 2,
				"historical source and actual new create both remain referenced",
			);
			assert.equal(new Set(sameUri.map((r) => r.id)).size, sameUri.length);
			assert.ok(sameUri.some((r) => r.origin.creatorOperationId === f.journal().operationId));
		} finally {
			run9Record({
				entered: true,
				site: "provider-returned-reused-URI",
				authorityReached: f.values.has(RUN9_K),
				documents: f.saf.snapshot(),
				journal: f.values.get(RUN9_J),
				reached: reused,
				fired: reused,
			});
			await f.destroy();
		}
	});
	test("R1-R9-N11/live-URI-alias-negative/not-two-independent-copies", async () => {
		const f = createRun9Fixture(true);
		try {
			await f.established();
			const j = f.journal();
			j.roles.P!.uri = j.roles.F!.uri;
			j.roles.P!.sha256 = RUN9_HASH(RUN9_EXPECTED.N);
			f.values.set(RUN9_J, JSON.stringify(j));
			f.reopen();
			await run9Refusal(f);
		} finally {
			await f.destroy();
		}
	});
});
