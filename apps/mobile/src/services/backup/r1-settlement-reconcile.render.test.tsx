import assert from "node:assert/strict";
import { afterEach, describe, test } from "@jest/globals";
import {
	type Run9Case,
	run9Map,
	run9PrimitiveCase,
	run9RecoveryCleanupCase,
	run9ResetMocks,
} from "./r1-run9.test-helper.ts";

afterEach(run9ResetMocks);
const map = run9Map();
describe("R1 run9 R00-R10 verified unconfirmed duplicate cleanup cuts", () => {
	for (const c of map.revision3.cleanupCases as Run9Case[])
		test(c.id, async () => {
			await run9RecoveryCleanupCase(c);
		});
});
describe("R1 run9 real recovery/repair/handoff primitive cuts", () => {
	for (const c of map.revision3.primitiveCases as Run9Case[])
		test(c.id, async () => {
			await run9PrimitiveCase(c);
		});
	test("R1-R9/revision4-primitiveCases40-42/pre-effect-absence-binding", () => {
		for (const index of [40, 42]) {
			const c = map.revision3.primitiveCases[index];
			assert.equal(c.site, "repair/create-F");
			assert.equal(c.providerMutationByThisPrimitive, false);
			assert.match(c.providerProjection, /F absent/);
			assert.doesNotMatch(c.providerProjection, /empty unowned/);
		}
	});
});

import { run9BranchControl, run9PositiveControl } from "./r1-run9.test-helper.ts";

describe("R1 run9 original B03 positive recovery controls", () => {
	for (const c of map.revision3.positiveControls)
		test(c.id, async () => {
			await run9PositiveControl(c);
		});
});
describe("R1 run9 B03 refusal and branch controls", () => {
	for (const c of map.revision3.refusalAndBranchControls)
		test(c.id, async () => {
			await run9BranchControl(c);
		});
});

import { run9MutationPlant } from "./r1-run9.test-helper.ts";

describe("R1 run9 B03 real negative controls", () => {
	for (const c of map.revision3.mutationPlants)
		test(c.id, async () => {
			await run9MutationPlant(c);
		});
});

test("R1-R9/exact-619-new-planned-IDs/no-drop-rename-or-skip", () => {
	const ids = [
		...map.revision3.cleanupCases,
		...map.revision3.primitiveCases,
		...map.revision3.positiveControls,
		...map.revision3.refusalAndBranchControls,
		...map.revision3.mutationPlants,
	].map((c) => c.id);
	assert.equal(ids.length, 619);
	assert.equal(new Set(ids).size, 619);
});

import { R1_REFERENCE, R1_T, R1_TIMES, r1Deferred } from "./r1-atdd-fixtures.ts";
import {
	assertRun9Survivor,
	createRun9Fixture,
	RUN9_C,
	RUN9_EXPECTED,
	RUN9_HASH,
	RUN9_RAW,
	run9Record,
} from "./r1-run9.test-helper.ts";

describe("R1 run9 N13 actual execution identity", () => {
	test("R1-R9-N13/raw-reference-swap/actual-auto-folder-X-not-raw-Y", async () => {
		const f = createRun9Fixture();
		const entered = r1Deferred<void>();
		const released = r1Deferred<void>();
		const enqueued = r1Deferred<void>();
		const pending: Promise<unknown>[] = [];
		let reached = 0;
		try {
			f.values.set(RUN9_RAW[0]!, JSON.stringify(R1_REFERENCE));
			f.values.set(RUN9_RAW[1]!, "1");
			const core = f.production.writer.getSnapshotWriterRuntime();
			const enqueue = core.enqueue.bind(core);
			core.enqueue = (ports, request) => {
				const job = enqueue(ports, request);
				pending.push(job);
				enqueued.resolve();
				return job;
			};
			f.saf.setReadGate({ name: R1_T, entered, released });
			const auto = f.production.auto.createAutoSnapshotEnqueuer({
				...f.ports(),
				writeQueue: { enqueue: async (job) => await job() },
				filePort: f.production.auto.createPersistedReferenceFilePort(f.meta),
			});
			auto.onRealSave();
			await enqueued.promise;
			await Promise.race([entered.promise, pending[0]]);
			assert.ok(
				f.saf.events.some((e) => e.name === R1_T && e.op === "read"),
				"actual auto writer must reach bound-folder T",
			);
			reached++;
			const changed = {
				...R1_REFERENCE,
				uri: `${R1_REFERENCE.uri}/changed`,
				displayName: "ChangedRaw",
			};
			f.values.set(RUN9_RAW[0]!, JSON.stringify(changed));
			released.resolve();
			await pending[0];
			assert.equal(auto.enqueueFailureCount(), 0);
			assertRun9Survivor(f, RUN9_EXPECTED.N, "actual auto new bytes in bound X");
			assert.ok(f.values.get(RUN9_C), "actual native auto must persist C");
			const c = JSON.parse(f.values.get(RUN9_C)!);
			assert.deepEqual(c.folder, R1_REFERENCE);
			assert.equal(c.fingerprint, RUN9_HASH(R1_REFERENCE.uri));
			assert.equal(c.timestamp, R1_TIMES.B);
			assert.equal(
				f.values.get(RUN9_RAW[0]!),
				JSON.stringify(changed),
				"auto does not restore externally changed raw reference",
			);
		} finally {
			released.resolve();
			await Promise.allSettled(pending);
			run9Record({
				entered: true,
				site: "actual-bound-auto-raw-reference-swap",
				reached,
				fired: reached,
			});
			await f.destroy();
		}
	});
	test("R1-R9-N13/grant-mismatch/coalesced-unexecuted-grant-never-confirmed", async () => {
		const f = createRun9Fixture();
		const entered = r1Deferred<void>();
		const released = r1Deferred<void>();
		const pending: Promise<unknown>[] = [];
		let reached = 0;
		try {
			const core = f.production.writer.getSnapshotWriterRuntime();
			f.saf.setReadGate({ name: R1_T, entered, released });
			const first = core.enqueue(f.ports("A"), { folderReference: R1_REFERENCE });
			pending.push(first);
			await Promise.race([entered.promise, first]);
			reached++;
			// A second folder choice is a real, separately granted tree — never a
			// synthetic child path of the first grant.
			const actual = {
				...R1_REFERENCE,
				uri: `${R1_REFERENCE.uri}-actual`,
				displayName: "ActualFollowup",
			};
			const never = {
				...R1_REFERENCE,
				uri: `${R1_REFERENCE.uri}-unexecuted`,
				displayName: "Unexecuted",
			};
			const next = core.enqueue(
				{ ...f.ports(), filePort: f.production.platform.createFolderFilePort(actual) },
				{ folderReference: actual },
			);
			const other = core.enqueue(
				{ ...f.ports("C"), filePort: f.production.platform.createFolderFilePort(never) },
				{ folderReference: never },
			);
			pending.push(next, other);
			released.resolve();
			assert.equal((await first).status, "committed");
			assert.equal((await next).status, "committed");
			assert.equal((await other).status, "failed");
			assert.ok(f.values.get(RUN9_C), "executed followup requires its durable confirmation");
			assert.deepEqual(JSON.parse(f.values.get(RUN9_C)!).folder, actual);
			assert.equal(
				f.saf.snapshot().some((d) => d.uri.startsWith(`${never.uri}/document/`)),
				false,
			);
		} finally {
			released.resolve();
			await Promise.allSettled(pending);
			run9Record({
				entered: true,
				site: "actual-coalesced-distinct-grant",
				reached,
				fired: reached,
			});
			await f.destroy();
		}
	});
	test("R1-R9-N13/store-swap/durable-pair-survives-core-reset-without-cross-store-witness", async () => {
		// Build the second raw store first: the fixture's module isolate must not be
		// reset after the shared production context is loaded, or the dynamic strict
		// transport would resolve the other fixture's mock instead of its own.
		const other = createRun9Fixture();
		const f = createRun9Fixture();
		let reached = 0;
		try {
			// Both writes use this SAME loaded production context. A second cold
			// module alone cannot expose a process-memory witness leaking stores.
			const shared = f.production;
			const firstWrite = await f.write();
			if (firstWrite.status !== "committed")
				assert.fail(`shared-store first write must commit: ${JSON.stringify(firstWrite)}`);
			const confirmed = f.values.get(RUN9_C);
			assert.ok(confirmed, "only actual writer-persisted C is evidence");
			assert.equal(await other.meta.get(RUN9_C), null, "new raw store has no durable confirmation");
			const actual = {
				...R1_REFERENCE,
				uri: `${R1_REFERENCE.uri}-other-store`,
				displayName: "OtherStore",
			};
			reached++;
			const result = await shared.atomicity.runSnapshotWrite(
				{
					...f.ports("C"),
					meta: other.meta,
					writeQueue: other.ports().writeQueue,
					filePort: shared.platform.createFolderFilePort(actual),
				},
				{ folderReference: actual },
			);
			assert.equal(result.status, "committed");
			assert.equal(
				f.values.get(RUN9_C),
				confirmed,
				"same-module second store cannot rewrite the first store's C",
			);
			const second = other.values.get(RUN9_C);
			assert.ok(second, "a cached first-store witness cannot replace the second durable C write");
			const c = JSON.parse(second);
			assert.deepEqual(c.folder, actual);
			assert.equal(c.fingerprint, RUN9_HASH(actual.uri));
			assert.equal(c.timestamp, R1_TIMES.C);
			const j = JSON.parse(
				other.values.get(`backup_replacement_journal:${RUN9_HASH(actual.uri)}`)!,
			);
			assert.equal(c.operationId, j.operationId);
			assert.equal(c.final.creatorOperationId, j.operationId);
			assert.equal(f.saf.snapshot().find((d) => d.uri === c.final.uri)?.bytes, RUN9_EXPECTED.Q);
			f.reopen();
			assert.equal(f.values.get(RUN9_C), confirmed, "core reset keeps first store's durable pair");
			assert.equal(
				await other.meta.get(RUN9_C),
				second,
				"core reset keeps second store's durable pair",
			);
		} finally {
			run9Record({
				entered: true,
				site: "same-module-store-confirmation",
				reached,
				sameProductionModule: true,
				secondStoreConfirmed: other.values.has(RUN9_C),
			});
			await f.destroy();
			await other.destroy();
		}
	});
});
