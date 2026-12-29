// R3 executable ATDD over the implemented restore contract: record-owned flags
// are replaced by parameterized statements inside the guarded entries/draft FIFO
// transaction BEFORE COMMIT (a flag failure => precommit-unchanged), and the flow
// never calls meta.set/delete. Existing exports only. No device/native claim.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, type TestContext, test } from "node:test";
import { buildRestoreEntryInsertStatement } from "../../data/restore-replace.ts";
import { createSnapshotWriterCore } from "./queue.ts";
import {
	createR3Fixture,
	R3_FLAG,
	R3_NEW_ROWS,
	type R3Fault,
	type R3Fixture,
	type R3FixtureOptions,
	r3Deferred,
	r3DeviceRows,
	r3ExpectedRows,
} from "./restore-outcomes-sqlite.test.helpers.ts";
import { RECORD_OWNED_SNAPSHOT_META_KEYS } from "./serializer.ts";
import {
	DRAIN_MAX_SENTINELS,
	getSnapshotWriterRuntime,
	setSnapshotWriterRuntime,
} from "./writer-runtime.ts";

function fixture(t: TestContext, options: R3FixtureOptions = {}) {
	const f = createR3Fixture(options);
	t.after(() => f.cleanup());
	return f;
}

async function confirm(f: R3Fixture) {
	const gate = await f.flow.pickAndValidate();
	assert.equal(gate.outcome, "gate", "existing admission must reach real consent gate");
	return (await f.flow.confirmRestore()) as { outcome: string; restoredCount?: number };
}

function committed(f: R3Fixture, rows = R3_NEW_ROWS, meta: Readonly<Record<string, string>> = {}) {
	assert.deepEqual(
		JSON.parse(JSON.stringify(f.rows())),
		r3ExpectedRows(rows),
		"every stored entry column is replacement truth",
	);
	const state = JSON.parse(f.state());
	for (const expected of rows) {
		const stored = state[0].find((row: { id: string }) => row.id === expected.id);
		assert.ok(stored);
		for (const [key, value] of Object.entries(expected)) {
			assert.equal(
				stored[`type_${key}`],
				value === null ? "null" : key.startsWith("slider_") ? "real" : "text",
				`SQLite storage type for ${expected.id}.${key}; NULL and stored zero remain distinct`,
			);
		}
	}
	assert.deepEqual(state[1], [], "draft singleton removed in the replacement");
	assert.deepEqual(
		r3DeviceRows(f.state()),
		r3DeviceRows(f.before),
		"all device rows/journal/timestamp unchanged by replacement",
	);
	assert.deepEqual(
		state[2]
			.filter((row: { key: string }) => RECORD_OWNED_SNAPSHOT_META_KEYS.includes(row.key))
			.map((row: { key: string; value: string }) => ({ key: row.key, value: row.value })),
		Object.entries(meta).map(([key, value]) => ({ key, value })),
		"record flags are the exact imported set",
	);
}

function noPostcommit(f: R3Fixture) {
	assert.equal(f.counts().discardCount, 0);
	assert.equal(
		f.counts().proofCount,
		1,
		"only pregate count; no postcommit proof on unknown/unchanged",
	);
	assert.equal(f.writerRequests.length, 1, "only isolated drain; no final snapshot");
	assert.equal(f.trace.filter((row) => row.point === "commit").length <= 1, true);
}

async function rejectionIdentity(f: R3Fixture) {
	let caught: unknown;
	try {
		await f.direct();
	} catch (error) {
		caught = error;
	}
	assert.strictEqual(
		caught,
		f.primaryError,
		"the original injected error survives status/rollback failures unchanged",
	);
}

for (const interrupt of [false, true]) {
	test(
		"Journal v2 restore with populated stages " +
			(interrupt ? "rolls back before commit" : "replaces every observation"),
		async (t) => {
			const rows = R3_NEW_ROWS.map((row) => ({
				...row,
				nose_flavor_tags: ["flavor-vanilla", "Basil"],
				finish_flavor_tags: ["flavor-smoke", "Oily"],
				finish_afterfeel: ["oily" as const],
				finish_persistence: "long" as const,
			}));
			const f = fixture(t, {
				fileBacked: true,
				rows,
				...(interrupt ? { fault: { point: "insert-last" as const, when: "after" as const } } : {}),
			});
			const result = await confirm(f);
			if (interrupt) {
				assert.equal(result.outcome, "precommit-unchanged");
				assert.equal(f.counts().faultFired, 1);
				assert.equal(f.state(), f.before);
				noPostcommit(f);
			} else {
				assert.equal(result.outcome, "committed-verified");
				committed(f, rows);
				assert.equal(f.atCommitState(), f.state());
			}
		},
	);
}

await describe("R3-S01 atomic exact-set replacement / R3-AC3 AC4", () => {
	for (const fileBacked of [false, true]) {
		for (const count of [0, 2]) {
			for (const oldFlag of [null, "1", "stray"]) {
				for (const imported of ["present", "absent"] as const) {
					test(`R3-S01/${fileBacked ? "file" : "memory"}/n${count}/old-${oldFlag ?? "absent"}/new-${imported}`, async (t) => {
						const rows = count === 0 ? [] : R3_NEW_ROWS;
						const recordMeta = imported === "present" ? { [R3_FLAG]: "1" } : {};
						const f = fixture(t, { fileBacked, oldFlag, rows, recordMeta });
						const outcome = await confirm(f);
						assert.equal(
							outcome.outcome,
							"committed-verified",
							"R3-S01: acknowledged COMMIT + matching actual count",
						);
						assert.equal(outcome.restoredCount, count);
						committed(f, rows, recordMeta);
						assert.equal(
							f.atCommitState(),
							f.state(),
							"entries/draft/flags already exact BEFORE COMMIT",
						);
						assert.deepEqual(
							f.metaEvents,
							[],
							"no direct postcommit MetaStore read/set/delete in isolated flow",
						);
						assert.equal(f.counts().nestedEnqueues, 0);
						const sql = f.trace;
						assert.deepEqual(
							sql.map((row) => row.point),
							[
								"begin",
								"entries-delete",
								...(count ? ["insert-first", "insert-last"] : []),
								"draft-delete",
								imported === "present" ? "meta-upsert" : "meta-delete",
								"commit",
							],
						);
						assert.equal(new Set(sql.map((row) => row.owner)).size, 1, "one FIFO owner");
						assert.ok(sql[0]!.owner !== undefined);
						const metaSql = sql.find((row) => row.point.startsWith("meta-"))!;
						assert.equal(metaSql.transactionBefore, true);
						assert.equal(metaSql.sql.includes(R3_FLAG), false, "meta key must be parameterized");
						assert.deepEqual(
							[...metaSql.params].sort(),
							imported === "present" ? ["1", R3_FLAG].sort() : [R3_FLAG],
						);
						if (fileBacked)
							assert.equal(
								await f.reopenState(),
								f.atCommitState(),
								"fresh connection confirms complete replacement",
							);
					});
				}
			}
		}
	}
	test("R3-S01/pure-existing-entry-builder-preserves-input-and-parameters", () => {
		const entry = Object.freeze({
			...R3_NEW_ROWS[0]!,
			flavor_tags: Object.freeze([...R3_NEW_ROWS[0]!.flavor_tags]),
		});
		const before = JSON.stringify(entry);
		const first = buildRestoreEntryInsertStatement(entry);
		assert.deepEqual(first, buildRestoreEntryInsertStatement(entry));
		assert.equal(JSON.stringify(entry), before);
		assert.equal(first.sql.includes(entry.id), false);
		assert.equal(first.params.length, 15);
		assert.equal(first.params[7], 0);
		assert.equal(first.params[8], null);
		assert.equal(first.params[13], entry.logged_at);
		assert.equal(first.params[14], entry.activity_at);
	});
});

const STATEMENT_FAULTS: R3Fault[] = [
	...(
		[
			"entries-delete",
			"insert-first",
			"insert-last",
			"draft-delete",
			"meta-upsert",
			"meta-delete",
		] as const
	).flatMap((point) => (["before", "after"] as const).map((when) => ({ point, when }))),
	{ point: "ready-to-commit", when: "after" },
];

await describe("R3-S02 precommit faults and actual BEGIN state / R3-AC1 AC3 AC4", () => {
	for (const when of ["before", "after"] as const) {
		for (const status of ["native", "missing", "throws"] as const) {
			test(`R3-S02/begin-${when}/status-${status}`, async (t) => {
				const f = fixture(t, { fault: { point: "begin", when }, status });
				const outcome = await confirm(f);
				const expected =
					when === "before" && status !== "native" ? "outcome-unknown" : "precommit-unchanged";
				assert.equal(
					outcome.outcome,
					expected,
					"R3-S02: only affirmative no-start or acknowledged rollback proves unchanged",
				);
				assert.equal(f.counts().faultFired, 1);
				assert.deepEqual(f.statusObservations, status === "native" ? [when === "after"] : []);
				assert.equal(f.counts().statusCalls, status === "missing" ? 0 : 1);
				const rollback = f.trace.filter((row) => row.point === "rollback");
				assert.equal(rollback.length, when === "before" && status === "native" ? 0 : 1);
				assert.equal(
					f.trace.some((row) => row.point === "entries-delete"),
					false,
				);
				assert.equal(f.db.isTransaction, false);
				assert.equal(f.state(), f.before);
				assert.equal(
					f.trace.some((row) => row.point === "commit"),
					false,
				);
				noPostcommit(f);
			});
			test(`R3-S02/original-error/begin-${when}/status-${status}`, async (t) => {
				const f = fixture(t, { fault: { point: "begin", when }, status, rollbackFault: "before" });
				await rejectionIdentity(f);
				assert.equal(f.counts().faultFired, 1);
				assert.equal(f.counts().statusCalls, status === "missing" ? 0 : 1);
				assert.equal(
					f.trace.filter((row) => row.point === "rollback").length,
					when === "before" && status === "native" ? 0 : 1,
				);
			});
		}
	}
	for (const fault of STATEMENT_FAULTS) {
		test(`R3-S02/${fault.point}-${fault.when}`, async (t) => {
			const recordMeta = fault.point === "meta-upsert" ? { [R3_FLAG]: "1" } : {};
			const f = fixture(t, { fileBacked: false, fault, recordMeta, oldFlag: "stray" });
			const outcome = await confirm(f);
			assert.equal(
				outcome.outcome,
				"precommit-unchanged",
				"R3-S02: acknowledged rollback restores ALL prior data",
			);
			assert.equal(f.counts().faultFired, 1, "fault must execute its named SQL boundary");
			assert.equal(
				f.state(),
				f.before,
				"full entries/draft/meta including storage types restore exactly",
			);
			assert.equal(f.db.isTransaction, false);
			assert.equal(f.trace.filter((row) => row.point === "rollback" && row.applied).length, 1);
			assert.equal(
				f.trace.some((row) => row.point === "commit"),
				false,
				"ready-to-commit plant never invokes COMMIT",
			);
			noPostcommit(f);
		});
		test(`R3-S02/original-error/${fault.point}-${fault.when}`, async (t) => {
			const recordMeta = fault.point === "meta-upsert" ? { [R3_FLAG]: "1" } : {};
			const f = fixture(t, { fileBacked: false, fault, recordMeta, oldFlag: "stray" });
			await rejectionIdentity(f);
			assert.equal(f.counts().faultFired, 1);
			assert.equal(f.state(), f.before);
			assert.equal(
				f.trace.some((row) => row.point === "commit"),
				false,
			);
		});
	}
	test("R3-S02/no-start-diagnostic-real-ROLLBACK-rejects-without-active-transaction", (t) => {
		const f = fixture(t, { fileBacked: false });
		assert.equal(f.db.isTransaction, false);
		assert.throws(() => f.db.exec("ROLLBACK"), /no transaction is active/i);
		assert.equal(f.state(), f.before);
		assert.deepEqual(f.trace, [], "test-owned diagnostic is not product rollback acknowledgement");
	});
});

for (const when of ["before", "after"] as const) {
	await describe(`R3-S0${when === "before" ? 3 : 4} COMMIT-${when}-effect / R3-AC1 AC4`, () => {
		const id = when === "before" ? "R3-S03" : "R3-S04";
		test(`${id}/flow-unknown-and-actual-reopened-state`, async (t) => {
			const f = fixture(t, { fault: { point: "commit", when }, recordMeta: { [R3_FLAG]: "1" } });
			const outcome = await confirm(f);
			assert.equal(
				outcome.outcome,
				"outcome-unknown",
				`${id}: throwing COMMIT is unknown regardless of cleanup`,
			);
			assert.equal(f.counts().faultFired, 1);
			assert.equal(f.trace.filter((row) => row.point === "commit").length, 1);
			assert.equal(f.trace.find((row) => row.point === "commit")!.applied, when === "after");
			assert.equal(f.db.isTransaction, false);
			if (when === "before") assert.equal(f.state(), f.before);
			else committed(f, R3_NEW_ROWS, { [R3_FLAG]: "1" });
			const observed = f.state();
			assert.equal(
				await f.reopenState(),
				observed,
				"fresh connection proves actual durable state separately from unknown outcome",
			);
			noPostcommit(f);
		});
		test(`${id}/original-COMMIT-error-not-rollback-error`, async (t) => {
			const f = fixture(t, { fault: { point: "commit", when } });
			await rejectionIdentity(f);
			assert.equal(f.trace.find((row) => row.point === "commit")!.applied, when === "after");
			if (when === "after") assert.equal(f.db.isTransaction, false);
		});
	});
}

await describe("R3-S05 rejected rollback never masks original error / R3-AC1 AC4", () => {
	for (const when of ["before", "after"] as const) {
		test(`R3-S05/flow-rollback-${when}-effect`, async (t) => {
			const f = fixture(t, { fault: { point: "insert-last", when: "after" }, rollbackFault: when });
			const outcome = await confirm(f);
			assert.equal(
				outcome.outcome,
				"outcome-unknown",
				"R3-S05: any failed rollback remains unknown",
			);
			assert.equal(f.counts().rollbackFaultFired, 1);
			assert.equal(f.db.isTransaction, when === "before");
			if (when === "before")
				assert.notEqual(
					f.state(),
					f.before,
					"same connection sees uncommitted partial replacement",
				);
			else
				assert.equal(
					f.state(),
					f.before,
					"effect-then-throw rollback still cannot authorize unchanged",
				);
			noPostcommit(f);
			assert.equal(
				await f.reopenState(),
				f.before,
				"close/reopen discards uncommitted state; not a product rollback proof",
			);
		});
		test(`R3-S05/original-error-rollback-${when}-effect`, async (t) => {
			const f = fixture(t, { fault: { point: "insert-last", when: "after" }, rollbackFault: when });
			await rejectionIdentity(f);
			assert.equal(f.counts().rollbackFaultFired, 1);
			assert.equal(f.trace.filter((row) => row.point === "rollback").length, 1);
		});
	}
});

await describe("R3-S06 actual postcommit proof / R3-AC1 AC2 AC4", () => {
	for (const proof of [
		"throws",
		"larger",
		"smaller",
		"negative",
		"fraction",
		"nan",
		"string",
	] as const) {
		test(`R3-S06/count-${proof}-actual-replacement`, async (t) => {
			const f = fixture(t, { proof });
			const outcome = await confirm(f);
			assert.equal(
				outcome.outcome,
				"committed-unverified",
				"R3-S06: resolved COMMIT cannot become unchanged after proof failure",
			);
			if (proof === "larger" || proof === "smaller")
				assert.equal(outcome.restoredCount, proof === "larger" ? 3 : 1);
			else
				assert.equal(
					Object.hasOwn(outcome, "restoredCount"),
					false,
					"no echo/fabricated/malformed count",
				);
			committed(f);
			assert.equal(f.counts().proofCount, 2, "one pregate + exactly one postcommit proof");
			assert.equal(f.counts().discardCount, 1);
			assert.equal(f.writerRequests.length, 1, "unverified never enqueues final write");
			assert.equal(
				f.trace.some((row) => row.point === "rollback"),
				false,
			);
			const actual = f.state();
			assert.equal(await f.reopenState(), actual);
		});
	}
	for (const count of [0, 2]) {
		test(`R3-S06/matching-n${count}-observed-required-count`, async (t) => {
			const rows = count ? R3_NEW_ROWS : [];
			const f = fixture(t, { rows });
			const outcome = await confirm(f);
			assert.equal(
				outcome.outcome,
				"committed-verified",
				"R3-S06: matching real count, including zero",
			);
			assert.equal(outcome.restoredCount, count);
			committed(f, rows);
		});
	}
});

await describe("R3-S07 postcommit discard / R3-AC1 AC4", () => {
	test("R3-S07/discard-throws-applied-but-unverified-no-replay", async (t) => {
		const f = fixture(t, { discardThrows: true });
		let result: { outcome: string; restoredCount?: number } | undefined;
		let escaped: unknown;
		try {
			result = await confirm(f);
		} catch (error) {
			escaped = error;
		}
		assert.equal(
			result?.outcome,
			"committed-unverified",
			"R3-S07: discard throw after resolved COMMIT is a result, never unchanged/escape",
		);
		assert.equal(escaped, undefined);
		assert.equal(Object.hasOwn(result!, "restoredCount"), false);
		committed(f);
		assert.equal(f.counts().proofCount, 1);
		assert.equal(f.counts().discardCount, 1);
		assert.equal(f.writerRequests.length, 1);
		assert.equal(
			f.trace.some((row) => row.point === "rollback"),
			false,
		);
		const actual = f.state();
		assert.equal(await f.reopenState(), actual);
	});
});

await describe("R3-S08 writer drain/FIFO/final-write compatibility / R3-AC5", () => {
	for (const variant of ["held", "rejected", "coalesced", "exhausted"] as const) {
		test(`R3-S08/drain-${variant}-before-replacement`, async (t) => {
			const f = fixture(t);
			const gate = r3Deferred();
			const entered = r3Deferred();
			f.releases.add(() => gate.resolve());
			let calls = 0;
			const controlled = {
				enqueueCount: () => calls,
				async enqueue() {
					calls++;
					f.events.push("controlled-writer:start");
					entered.resolve();
					await gate.promise;
					if (variant === "coalesced" && calls === 1) calls++;
					if (variant === "exhausted") calls++;
					f.events.push("controlled-writer:settle");
					if (variant === "rejected") throw new Error("R3-DRAIN-REJECTED");
					return {
						status: "failed" as const,
						failedStep: "read" as const,
						cause: "R3-ISOLATED-DRAIN",
					};
				},
			};
			setSnapshotWriterRuntime(controlled);
			await f.flow.pickAndValidate();
			const run = f.joined(f.flow.confirmRestore());
			await entered.promise;
			assert.deepEqual(f.trace, [], "held drain owns the pre-replacement boundary");
			gate.resolve();
			const outcome = await run;
			assert.equal(
				outcome.outcome as string,
				"committed-verified",
				"R3-S08: backup settle quality never changes verified local truth",
			);
			assert.equal(
				calls,
				variant === "exhausted" ? DRAIN_MAX_SENTINELS * 2 : variant === "coalesced" ? 3 : 1,
			);
			assert.equal(
				f.flow.restoreFailureCount(),
				variant === "rejected" || variant === "exhausted" ? 1 : 0,
			);
			assert.ok(
				f.events.indexOf("controlled-writer:settle") < f.events.indexOf("sql:begin:before"),
			);
			committed(f);
		});
	}
	test("R3-S08/real-process-writer-held-and-coalesced-FIFO-no-provider-inside-transaction", async (t) => {
		const f = fixture(t);
		const core = createSnapshotWriterCore();
		setSnapshotWriterRuntime(core);
		const readEntered = r3Deferred();
		const release = r3Deferred();
		f.releases.add(() => release.resolve());
		const observations: boolean[] = [];
		const ports = f.writerPorts();
		const read = ports.readEntries;
		ports.readEntries = async () => {
			readEntered.resolve();
			await release.promise;
			observations.push(f.db.isTransaction);
			return await read();
		};
		const active = f.joined(core.enqueue(ports, { folderReference: null }));
		await readEntered.promise;
		await f.flow.pickAndValidate();
		const restoring = f.joined(f.flow.confirmRestore());
		const coalesced = f.joined(core.enqueue(ports, { folderReference: null }));
		assert.deepEqual(f.trace, []);
		release.resolve();
		const outcome = await restoring;
		await Promise.all([active, coalesced]);
		assert.equal(
			outcome.outcome as string,
			"committed-verified",
			"R3-S08: real shared writer drains before restore",
		);
		assert.ok(core.enqueueCount() >= 3);
		assert.ok(observations.length > 0);
		assert.equal(observations.includes(true), false);
		assert.equal(f.counts().nestedEnqueues, 0);
		assert.equal(getSnapshotWriterRuntime(), core, "same process writer throughout");
	});
	for (const configured of [false, true]) {
		test(`R3-S08/final-write-${configured ? "failed" : "unconfigured"}-retains-verified`, async (t) => {
			const f = fixture(t, { configured });
			const outcome = await confirm(f);
			assert.equal(
				outcome.outcome,
				"committed-verified",
				"R3-S08: final backup failure does not unmake local verification",
			);
			assert.equal(f.writerRequests.length, configured ? 2 : 1);
			assert.ok(
				f.writerRequests.every(
					({ request, transaction, owner }) =>
						JSON.stringify(request) === '{"folderReference":null}' &&
						!transaction &&
						owner === undefined,
				),
			);
			assert.ok(f.events.indexOf("count:2") > f.events.indexOf("sql:commit:after"));
			if (configured)
				assert.ok(f.events.lastIndexOf("writer:enqueue") > f.events.indexOf("count:2"));
		});
	}
	test("R3-S08/queued-reader-cannot-observe-partial-transaction", async (t) => {
		const f = fixture(t, { oldFlag: "stray", recordMeta: { [R3_FLAG]: "1" } });
		const hold = f.hold("commit");
		const replacing = f.joined(f.direct());
		await hold.entered;
		let readLanded = false;
		const read = f.writeQueue.enqueue(async () => {
			readLanded = true;
			return f.state();
		});
		assert.equal(readLanded, false);
		hold.release();
		await replacing;
		const state = await read;
		assert.equal(
			state,
			f.atCommitState(),
			"one FIFO publishes entries/draft/meta as the same generation",
		);
		committed(f, R3_NEW_ROWS, { [R3_FLAG]: "1" });
	});
});

await describe("R3-S09 input authority and cancellation / R3-AC2 AC3", () => {
	for (const [name, recordMeta] of [
		["device-key", { backup_last_timestamp: "1" }],
		["journal-key", { "backup_replacement_journal:foreign": "1" }],
		["extra-key", { foreign_record_flag: "1" }],
		["fixed-zero", { [R3_FLAG]: "0" }],
		["fixed-stray", { [R3_FLAG]: "stray" }],
	] as const) {
		test(`R3-S09/reject-${name}-before-BEGIN`, async (t) => {
			const f = fixture(t);
			await assert.rejects(
				f.direct(recordMeta),
				{ name: "TypeError" },
				"R3-S09: internal input cannot expand fixed meta authority",
			);
			assert.deepEqual(f.trace, []);
			assert.deepEqual(f.metaEvents, []);
			assert.equal(f.state(), f.before);
		});
	}
	test("R3-S09/builder-failure-before-BEGIN-preserves-full-state", async (t) => {
		const poisoned = new Proxy(
			{},
			{
				get() {
					throw new TypeError("R3-BUILDER-INJECTED");
				},
				ownKeys() {
					throw new TypeError("R3-BUILDER-INJECTED");
				},
			},
		);
		const f = fixture(t);
		await assert.rejects(
			f.direct(poisoned as Readonly<Record<string, string>>),
			/R3-BUILDER-INJECTED/,
		);
		assert.deepEqual(f.trace, []);
		assert.equal(f.state(), f.before);
	});
	test("R3-S09/job-start-cancel-emits-zero-SQL", async (t) => {
		const f = fixture(t);
		assert.equal(await f.direct({}, () => true), "cancelled");
		assert.deepEqual(f.trace, []);
		assert.deepEqual(f.metaEvents, []);
		assert.equal(f.state(), f.before);
	});
});

await describe("R3-H01 this suite owns every cleanup path / R3-AC4 AC5", () => {
	for (const variant of ["normal", "assertion-failure", "SIGINT", "SIGTERM"] as const) {
		test(`R3-H01/${variant}-releases-joins-closes-destroys-restores`, async () => {
			const prior = getSnapshotWriterRuntime();
			const f = createR3Fixture({ signalExit: false });
			const hold = f.hold("begin");
			const run = f.joined(f.direct());
			let assertion: unknown;
			try {
				await hold.entered;
				if (variant === "assertion-failure") {
					try {
						assert.fail("R3-INTENTIONAL-ASSERTION-FAILURE");
					} catch (error) {
						assertion = error;
					}
				} else if (variant === "SIGINT" || variant === "SIGTERM") {
					// Actual OS signal to THIS isolated Node test worker, not process.emit.
					process.kill(process.pid, variant);
					assert.equal(await f.interrupted, variant);
				}
			} finally {
				await f.cleanup();
			}
			await run;
			if (variant === "assertion-failure")
				assert.match(String(assertion), /R3-INTENTIONAL-ASSERTION-FAILURE/);
			assert.equal(existsSync(f.dir), false);
			assert.deepEqual(f.cleanupState(), {
				closed: true,
				destroyed: true,
				pending: 0,
				intListener: false,
				termListener: false,
			});
			assert.equal(
				getSnapshotWriterRuntime(),
				prior,
				"writer override restored only after owned jobs settle",
			);
		});
	}
	test("R3-H01/cleanup-rejection-is-named-red-after-attempting-all-resource-destruction", async () => {
		const prior = getSnapshotWriterRuntime();
		const f = createR3Fixture({ cleanupRejects: true });
		await assert.rejects(f.cleanup(), /R3-SQLITE-CLEANUP-FAILED/);
		assert.equal(existsSync(f.dir), false);
		assert.deepEqual(f.cleanupState(), {
			closed: true,
			destroyed: true,
			pending: 0,
			intListener: false,
			termListener: false,
		});
		assert.equal(getSnapshotWriterRuntime(), prior);
	});
});
