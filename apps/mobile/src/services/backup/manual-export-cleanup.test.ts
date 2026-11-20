import assert from "node:assert/strict";
import { after, describe, type TestContext, test } from "node:test";
import { SNAPSHOT_FINAL_FILE_NAME } from "./atomicity.ts";
import { createManualExporter, type ExportSheetAction } from "./manual-export.ts";
import {
	deferred,
	exportFixture,
	flushR4,
	R4_EXPORT,
	r4Teardown,
} from "./restore-cache-cleanup.test.helpers.ts";

function fixture(t: TestContext) {
	const f = exportFixture();
	t.after(() => f.destroy());
	return f;
}
function deletes(events: string[]) {
	return events.filter((event) => event.startsWith("delete:"));
}

await describe("R4 attempted export ownership", () => {
	for (const point of ["partial-create", "before-create"] as const) {
		for (const cleanupFails of [false, true]) {
			test(`N07/N08/N10/${point}/cleanup-${cleanupFails}: known attempted cache path only`, async (t) => {
				const f = fixture(t);
				const writeError = new Error("R4-WRITE");
				const deleteError = new Error("R4-DELETE");
				f.options.cacheTemp.write = async (name) => {
					f.events.push(`write:${name}`);
					if (point === "partial-create") f.files.set(R4_EXPORT, "partial bytes");
					throw writeError;
				};
				if (cleanupFails)
					f.options.cacheTemp.delete = async (name) => {
						f.events.push(`delete:${name}`);
						throw deleteError;
					};
				const exporter = createManualExporter(f.options);
				assert.equal(await f.track(exporter.exportNow()), "stay-calm");
				f.foreignIntact();
				assert.equal(f.shares(), 0);
				assert.deepEqual(
					deletes(f.events),
					[`delete:${SNAPSHOT_FINAL_FILE_NAME}`],
					"R4-ATTEMPTED-WRITE-NEEDS-CLEANUP",
				);
				assert.deepEqual(f.failures, cleanupFails ? [writeError, deleteError] : [writeError]);
				assert.equal(exporter.exportFailureCount(), cleanupFails ? 2 : 1);
				assert.equal(f.files.has(R4_EXPORT), point === "partial-create" && cleanupFails);
			});
		}
	}
	for (const point of ["read", "meta", "serialize", "locked"] as const) {
		test(`N09/${point}: pre-write failure/suppression acquires no cleanup authority`, async (t) => {
			const f = fixture(t);
			f.files.set(R4_EXPORT, "other-run sentinel");
			const failure = new Error("R4-PREWRITE");
			if (point === "read")
				f.options.readEntries = async () => {
					throw failure;
				};
			if (point === "meta")
				f.options.readRecordMeta = async () => {
					throw failure;
				};
			if (point === "serialize")
				f.options.serialize = () => {
					throw failure;
				};
			if (point === "locked") f.options.pageLocked = () => true;
			const exporter = createManualExporter(f.options);
			assert.equal(await f.track(exporter.exportNow()), "stay-calm");
			f.foreignIntact();
			assert.deepEqual(f.events, []);
			assert.equal(f.shares(), 0);
			assert.equal(f.files.get(R4_EXPORT), "other-run sentinel");
			assert.equal(exporter.exportFailureCount(), point === "locked" ? 0 : 1);
		});
	}
	for (const action of ["sharedAction", "dismissedAction", "rejected", "unknown"] as const) {
		for (const cleanupFails of [false, true]) {
			test(`N11/N10/${action}/cleanup-${cleanupFails}: sheet settles before exact cleanup`, async (t) => {
				const f = fixture(t);
				const entered = deferred<void>();
				const sheet = deferred<ExportSheetAction>();
				f.releases.push(() => sheet.resolve("dismissedAction"));
				f.options.share = async (uri, options) => {
					assert.equal(uri, R4_EXPORT);
					assert.deepEqual(options, { mimeType: "application/json" });
					f.events.push("share:start");
					entered.resolve();
					try {
						return await sheet.promise;
					} finally {
						f.events.push("share:settled");
					}
				};
				if (cleanupFails)
					f.options.cacheTemp.delete = async (name) => {
						f.events.push(`delete:${name}`);
						throw new Error("R4-DELETE");
					};
				const exporter = createManualExporter(f.options);
				let settled = false;
				const run = f.track(
					exporter.exportNow().then((result) => {
						settled = true;
						return result;
					}),
				);
				await entered.promise;
				await flushR4();
				assert.equal(settled, false);
				assert.deepEqual(deletes(f.events), []);
				assert.equal(f.files.has(R4_EXPORT), true);
				// The duplicate invocation never owns or deletes the active run's file.
				assert.equal(await exporter.exportNow(), "stay-calm");
				assert.deepEqual(deletes(f.events), []);
				if (action === "rejected") sheet.reject(new Error("R4-SHEET"));
				else sheet.resolve(action as ExportSheetAction);
				assert.equal(await run, action === "sharedAction" ? "show-transient" : "stay-calm");
				f.foreignIntact();
				assert.deepEqual(f.events.slice(-2), [
					"share:settled",
					`delete:${SNAPSHOT_FINAL_FILE_NAME}`,
				]);
				assert.equal(
					exporter.exportFailureCount(),
					(action === "sharedAction" ? 0 : 1) + Number(cleanupFails),
				);
				assert.equal(f.files.has(R4_EXPORT), cleanupFails);
			});
		}
	}
});

after(() => {
	assert.equal(r4Teardown.created, r4Teardown.destroyed, "R4-EXPORT-TEARDOWN-FAILED");
	console.log(`R4-EXPORT-TEARDOWN clean fixtures=${r4Teardown.destroyed} pending=0 retained=0`);
});
