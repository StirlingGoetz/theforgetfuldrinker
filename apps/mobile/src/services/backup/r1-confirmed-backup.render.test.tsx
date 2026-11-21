import assert from "node:assert/strict";
import { afterEach, describe, test } from "@jest/globals";
import { R1_F, R1_REFERENCE, R1_T, R1_TIMES } from "./r1-atdd-fixtures.ts";
import {
	createRun9Fixture,
	RUN9_C,
	RUN9_EXPECTED,
	RUN9_HASH,
	RUN9_J,
	RUN9_K,
	RUN9_RAW,
	run9Record,
	run9ResetMocks,
} from "./r1-run9.test-helper.ts";

afterEach(run9ResetMocks);

describe("R1 run9 acknowledged last confirmed backup", () => {
	for (const fault of [
		"normal",
		"reject-before",
		"effect-throw-exact",
		"mismatch",
		"unavailable",
		"cut-before",
		"cut-after",
	] as const) {
		test(`R1-R9-N09/C/${fault}`, async () => {
			const f = createRun9Fixture();
			let hits = 0;
			let puts = 0;
			let reads = 0;
			let result: Awaited<ReturnType<typeof f.write>> | null = null;
			try {
				f.observe((e) => {
					if (e.key !== RUN9_C) return;
					if (e.op === "set" && e.stage === "before") {
						hits++;
						puts++;
						assert.deepEqual(
							RUN9_RAW.map((k) => f.values.get(k)),
							[JSON.stringify(R1_REFERENCE), "1", R1_TIMES.B],
							"C comes strictly after all actual raw acknowledgements",
						);
						assert.equal(f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, RUN9_EXPECTED.N);
						if (fault === "reject-before" || fault === "cut-before") {
							if (fault === "cut-before") f.cut();
							throw new Error(`run9 C ${fault}`);
						}
					}
					if (e.op === "set" && e.stage === "after") {
						if (fault === "effect-throw-exact") throw new Error("run9 C primary effect failure");
						if (fault === "cut-after") {
							f.cut();
							throw new Error("run9 C process lost");
						}
					}
					if (e.op === "get" && e.stage === "after" && puts > 0) {
						reads++;
						if (fault === "mismatch") return null;
						if (fault === "unavailable") throw new Error("run9 C read unavailable");
					}
				});
				result = await f.write().catch(() => null);
				assert.equal(hits, 1, "new real write must actually attempt C exactly once");
				assert.equal(puts, 1, "C has no immediate replay");
				const expectedStatus =
					fault === "normal" || fault === "effect-throw-exact" ? "committed" : "failed";
				if (!fault.startsWith("cut")) assert.equal(result?.status, expectedStatus);
				f.reopen();
				const confirmed = f.values.get(RUN9_C) ?? null;
				const before = RUN9_RAW.map((k) => f.values.get(k));
				await (await f.controller()).recover().catch(() => undefined);
				assert.equal(f.values.get(RUN9_C) ?? null, confirmed, "recovery never replays C");
				assert.deepEqual(
					RUN9_RAW.map((k) => f.values.get(k)),
					before,
					"recovery never replays raw success fields",
				);
			} finally {
				run9Record({
					id: `R1-R9-N09/C/${fault}`,
					hits,
					puts,
					reads,
					status: result?.status ?? null,
				});
				await f.destroy();
			}
		});
	}
	test("R1-R9-C03/confirmed-before-cleanup: native C is exact and cold-readable on cleanupPending", async () => {
		const f = createRun9Fixture();
		try {
			f.saf.arm({ op: "delete", name: R1_T, variant: "reject-before" });
			const result = await f.write();
			assert.equal(f.saf.faultHits(), 1);
			assert.deepEqual(result, {
				status: "committed",
				timestamp: R1_TIMES.B,
				cleanupPending: true,
			});
			assert.ok(
				f.values.get(RUN9_C),
				"committed cleanupPending requires a durable confirmed pair before cleanup",
			);
			const c = JSON.parse(f.values.get(RUN9_C)!);
			const j = f.journal();
			assert.deepEqual(
				Object.keys(c).sort(),
				[
					"version",
					"origin",
					"folder",
					"fingerprint",
					"operationId",
					"timestamp",
					"candidate",
					"final",
				].sort(),
			);
			assert.equal(c.version, 1);
			assert.equal(c.origin, "native");
			assert.deepEqual(c.folder, R1_REFERENCE);
			assert.equal(c.fingerprint, RUN9_HASH(R1_REFERENCE.uri));
			assert.equal(c.operationId, j.operationId);
			assert.equal(c.timestamp, R1_TIMES.B);
			assert.equal(c.candidate.sha256, RUN9_HASH(RUN9_EXPECTED.N));
			assert.equal(c.candidate.byteLength, Buffer.byteLength(RUN9_EXPECTED.N));
			assert.equal(c.final.creatorOperationId, j.operationId);
			assert.equal(c.final.uri, j.roles.F?.uri);
			const exact = f.values.get(RUN9_C);
			f.reopen();
			await (await f.controller()).recover();
			assert.equal(f.values.get(RUN9_C), exact);
			assert.equal(f.values.get("backup_last_timestamp"), R1_TIMES.B);
		} finally {
			await f.destroy();
		}
	});

	for (const bad of ["unknown-field", "bad-json", "bad-time", "null"] as const) {
		test(`R1-R9-N14/${bad}/present-invalid-not-absent`, async () => {
			const f = createRun9Fixture();
			try {
				const values = {
					"unknown-field": '{"version":1,"unexpected":true}',
					"bad-json": "{",
					"bad-time": '{"version":1,"origin":"legacy-compatible","timestamp":"tomorrow"}',
					null: "null",
				};
				f.values.set(RUN9_C, values[bad]);
				const before = f.freeze();
				assert.equal((await f.write()).status, "failed");
				assert.deepEqual(
					f.freeze(),
					before,
					"malformed C must stop new native work without repair or raw mutation",
				);
			} finally {
				await f.destroy();
			}
		});
	}
	for (const key of [RUN9_J, RUN9_K, RUN9_C])
		test(`R1-R9-C12/private-never-exported/${key}`, async () => {
			const f = createRun9Fixture();
			try {
				f.values.set(key, "private-synthetic");
				f.values.set("milestone_backup_suggestion_dismissed", "1");
				const record = await f.production.serializer.readRecordOwnedSnapshotMeta(f.meta);
				assert.deepEqual(record, { milestone_backup_suggestion_dismissed: "1" });
				const exported = JSON.parse(
					f.production.serializer.serializeSnapshot([], R1_TIMES.B, record),
				);
				assert.deepEqual(exported.meta, { milestone_backup_suggestion_dismissed: "1" });
				assert.equal(Object.hasOwn(exported.meta, key), false);
			} finally {
				await f.destroy();
			}
		});
});
