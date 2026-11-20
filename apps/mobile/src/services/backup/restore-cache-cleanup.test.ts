import assert from "node:assert/strict";
import { after, describe, type TestContext, test } from "node:test";
import {
	deferred,
	flushR4,
	R4_COPY,
	R4_DATE,
	R4_TEXT,
	r4Teardown,
	restoreFixture,
} from "./restore-cache-cleanup.test.helpers.ts";
import { RESTORE_GENERIC_REASON_KEY, RESTORE_VERSION_REASON_KEY } from "./restore-decisions.ts";
import { createRestoreFlow, type RestoreFilePick } from "./restore-flow.ts";

function fixture(t: TestContext) {
	const f = restoreFixture();
	t.after(() => f.destroy());
	return f;
}
function deleted(events: string[]) {
	return events.filter((event) => event.startsWith("delete:"));
}
const gate = { outcome: "gate", currentCount: 2, fileCount: 0, backupDate: R4_DATE };

await describe("R4 owned restore cache", () => {
	for (const kind of ["valid", "malformed", "version"] as const) {
		test(`N01/${kind}: exact picked copy cleaned before original result settles`, async (t) => {
			const f = fixture(t);
			if (kind === "malformed") f.files.set(R4_COPY, "not json");
			if (kind === "version") f.files.set(R4_COPY, R4_TEXT.replace('"version":1', '"version":2'));
			const flow = createRestoreFlow(f.options);
			const result = await f.track(flow.pickAndValidate());
			assert.deepEqual(
				result,
				kind === "valid"
					? gate
					: {
							outcome: "invalid",
							reasonKey:
								kind === "version" ? RESTORE_VERSION_REASON_KEY : RESTORE_GENERIC_REASON_KEY,
						},
			);
			f.foreignIntact();
			assert.deepEqual(f.mutations, []);
			assert.equal(flow.restoreFailureCount(), 0);
			assert.deepEqual(deleted(f.events), [`delete:${R4_COPY}`], "R4-RESTORE-CLEANUP-MISSING");
			assert.equal(f.files.has(R4_COPY), false);
		});
	}
	for (const point of ["read", "validation", "admission", "count"] as const) {
		test(`N02/N03/${point}: rejection still cleans once with no record mutation`, async (t) => {
			const f = fixture(t);
			if (point === "read")
				f.options.readFile = async () => {
					throw new Error("R4-READ");
				};
			if (point === "validation")
				f.options.validate = () => {
					throw new Error("R4-VALIDATE");
				};
			if (point === "admission") f.files.set(R4_COPY, "[[[[[[]]]]]]");
			if (point === "count")
				f.options.readCurrentCount = async () => {
					throw new Error("R4-COUNT");
				};
			const flow = createRestoreFlow(f.options);
			assert.deepEqual(await f.track(flow.pickAndValidate()), {
				outcome: "invalid",
				reasonKey: RESTORE_GENERIC_REASON_KEY,
			});
			f.foreignIntact();
			assert.deepEqual(f.mutations, []);
			assert.equal(flow.restoreFailureCount(), 0);
			assert.deepEqual(
				deleted(f.events),
				[`delete:${R4_COPY}`],
				"R4-FAILED-CONSUMPTION-RETAINED-COPY",
			);
		});
	}
	for (const kind of ["canceled", "rejected", "empty", "blank", "missing", "nonstring"] as const) {
		test(`N04/${kind}: no successful usable asset means no ownership`, async (t) => {
			const f = fixture(t);
			f.options.pickFile = async () => {
				if (kind === "rejected") throw new Error("R4-PICKER");
				if (kind === "canceled") return { canceled: true };
				return {
					canceled: false,
					uri:
						kind === "empty"
							? ""
							: kind === "blank"
								? " \t "
								: kind === "nonstring"
									? 17
									: undefined,
				} as unknown as RestoreFilePick;
			};
			const flow = createRestoreFlow(f.options);
			const result = await f.track(flow.pickAndValidate());
			f.foreignIntact();
			assert.deepEqual(f.mutations, []);
			assert.deepEqual(result, { outcome: "canceled" }, "R4-UNUSABLE-URI-NOT-SILENT");
			assert.deepEqual(f.events, []);
			assert.equal(flow.restoreFailureCount(), 0);
		});
	}
	test("N05/N06: independent overlapping re-picks never substitute URI; gate abandonment has no second owner", async (t) => {
		const f = fixture(t);
		const second = "file:///app-cache/DocumentPicker/second.json";
		f.files.set(second, R4_TEXT);
		const firstRead = deferred<string>();
		const firstEntered = deferred<void>();
		f.releases.push(() => firstRead.resolve(R4_TEXT));
		let picks = 0;
		f.options.pickFile = async () =>
			++picks === 1
				? { canceled: false, uri: R4_COPY }
				: picks === 2
					? { canceled: false, uri: second }
					: { canceled: true };
		f.options.readFile = async (uri) => {
			f.events.push(`read:${uri}`);
			if (uri === R4_COPY) {
				firstEntered.resolve();
				return await firstRead.promise;
			}
			return f.files.get(uri)!;
		};
		const flow = createRestoreFlow(f.options);
		const first = f.track(flow.pickAndValidate());
		await firstEntered.promise;
		assert.deepEqual(await f.track(flow.pickAndValidate()), gate);
		firstRead.resolve(R4_TEXT);
		assert.deepEqual(await first, gate);
		assert.deepEqual(await f.track(flow.pickAndValidate()), { outcome: "canceled" });
		f.foreignIntact();
		assert.deepEqual(f.mutations, []);
		assert.deepEqual(
			deleted(f.events),
			[`delete:${second}`, `delete:${R4_COPY}`],
			"R4-INVOCATION-OWNERSHIP",
		);
	});
	test("N06: picked bytes stay identical until consumption; cleanup is awaited", async (t) => {
		const f = fixture(t);
		const cleanup = deferred<void>();
		const attempted: string[] = [];
		f.releases.push(() => cleanup.resolve());
		f.options.cleanupPickedCopy = async (uri) => {
			attempted.push(uri);
			assert.equal(f.files.get(uri), R4_TEXT);
			await cleanup.promise;
			f.files.delete(uri);
		};
		const flow = createRestoreFlow(f.options);
		let settled = false;
		const run = f.track(
			flow.pickAndValidate().then((result) => {
				settled = true;
				return result;
			}),
		);
		await flushR4();
		f.foreignIntact();
		const before = { settled, attempted: [...attempted], bytes: f.files.get(R4_COPY) };
		cleanup.resolve();
		const result = await run;
		assert.deepEqual(result, gate);
		assert.deepEqual(
			before,
			{ settled: false, attempted: [R4_COPY], bytes: R4_TEXT },
			"R4-CLEANUP-MUST-SETTLE-FIRST",
		);
		assert.equal(f.files.has(R4_COPY), false);
	});
	for (const outcome of ["gate", "invalid"] as const) {
		for (const fault of ["throw", "reject", "missing"] as const) {
			test(`N10/${outcome}/${fault}: one silent cleanup failure preserves outcome`, async (t) => {
				const f = fixture(t);
				const attempts: string[] = [];
				if (outcome === "invalid") f.files.set(R4_COPY, "not json");
				const read = f.options.readFile!;
				if (fault === "missing")
					f.options.readFile = async (uri) => {
						const text = await read(uri);
						f.files.delete(uri);
						return text;
					};
				f.options.cleanupPickedCopy = (uri) => {
					attempts.push(uri);
					if (fault === "throw") throw new Error("R4-DELETE");
					return Promise.reject(new Error(fault === "missing" ? "R4-MISSING" : "R4-DELETE"));
				};
				const flow = createRestoreFlow(f.options);
				assert.deepEqual(
					await f.track(flow.pickAndValidate()),
					outcome === "gate" ? gate : { outcome: "invalid", reasonKey: RESTORE_GENERIC_REASON_KEY },
				);
				f.foreignIntact();
				assert.deepEqual(f.mutations, []);
				assert.deepEqual(
					{ attempts, failures: flow.restoreFailureCount() },
					{ attempts: [R4_COPY], failures: 1 },
					"R4-CLEANUP-FAULT-COUNT",
				);
			});
		}
	}
});

after(() => {
	assert.equal(r4Teardown.created, r4Teardown.destroyed, "R4-RESTORE-TEARDOWN-FAILED");
	console.log(`R4-RESTORE-TEARDOWN clean fixtures=${r4Teardown.destroyed} pending=0 retained=0`);
});
