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
