// Story 7.1 ATDD RED scaffold — test-design-story-7-1 §7.1-UNIT-003, the
// dispatch-extended family "atomicity/interruption" (AC 2; story Task 1). The
// snapshot-write pipeline seam (`atomicity.ts`) is a scaffold stub whose every
// invocation throws the deliberate fail-closed marker, so each case below fails
// BEHAVIORALLY with the planned contract assertion and the marker as the received
// value — an import, compile, skip, or zero-work failure is never an acceptable
// RED. Story 7.1 DEV Task 2 replaces the stub, never extends it.
//
// The interruption probes inject faults at each pipeline boundary through the
// planned fault-control seam (`SnapshotWriteFaults`): temp+rename through the port
// only, the previous snapshot survives failure, the timestamp is refreshed ONLY on
// a committed write, and the crash-window class (rename done, bookkeeping lost)
// lands on exact-shape honesty — never partial truth. The file port binds to a REAL
// per-test temp folder (node:fs/promises — real fs operations, never mocks).

import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";
import { decideMilestoneSuggestion } from "../../data/milestone-suggestion.ts";
import {
	BACKUP_META_KEY_AUTO_CONFIGURED,
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
	runSnapshotWrite,
	SNAPSHOT_FINAL_FILE_NAME,
	SNAPSHOT_TEMP_FILE_NAME,
	type SnapshotWritePorts,
	type SnapshotWriteResult,
} from "./atomicity.ts";
import {
	type BackupFolderReference,
	type FileSystemPort,
	type MetaBookkeepingPort,
	SCAFFOLD_MARKER_PREFIX,
} from "./ports.ts";
import { decideBackupSetupState } from "./setup-state.ts";

/**
 * Converts the scaffold marker into the case's expected-vs-received failure line
 * (the planned contract assertion with the marker as the received value). Any
 * non-marker error is real behavior and propagates untouched.
 */
async function plannedCall<T>(caseId: string, call: () => Promise<T> | T): Promise<T> {
	try {
		return await call();
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		if (message.includes(SCAFFOLD_MARKER_PREFIX)) {
			assert.fail(
				`${caseId} RED: expected the planned pipeline contract behavior, received the scaffold marker: ${message}`,
			);
		}
		throw error;
	}
}

const WELL_FORMED_REFERENCE: BackupFolderReference = {
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ABackups",
	displayName: "Backups",
};

const CLOCK_VALUE = "2026-09-20T12:00:00.000Z";

type MetaRow = { key: string; value: string };

type PortOp = { op: "write" | "read" | "delete" | "exists" | "rename"; name: string; to?: string };

type Harness = {
	ports: SnapshotWritePorts;
	dir: string;
	fileCalls: PortOp[];
	metaSets: MetaRow[];
	readEntriesCalls: number;
};

async function makeHarness(corpus: readonly unknown[] = ["entry-one"]): Promise<Harness> {
	const dir = await mkdtemp(join(tmpdir(), "fd-backup-atomicity-"));
	const fileCalls: PortOp[] = [];
	const metaSets: MetaRow[] = [];
	let readEntriesCalls = 0;
	const filePort: FileSystemPort = {
		async write(name, content) {
			fileCalls.push({ op: "write", name });
			await writeFile(join(dir, name), content, "utf8");
		},
		async read(name) {
			fileCalls.push({ op: "read", name });
			return await readFile(join(dir, name), "utf8");
		},
		async delete(name) {
			fileCalls.push({ op: "delete", name });
			await rm(join(dir, name), { force: true });
		},
		async exists(name) {
			fileCalls.push({ op: "exists", name });
			const names = await readdir(dir);
			return names.includes(name);
		},
		async rename(fromName, toName) {
			fileCalls.push({ op: "rename", name: fromName, to: toName });
			// POSIX rename over an existing target is atomic — the seam the engine must use.
			await rename(join(dir, fromName), join(dir, toName));
		},
	};
	const meta: MetaBookkeepingPort = {
		async set(key, value) {
			metaSets.push({ key, value });
		},
		async get(key) {
			for (let i = metaSets.length - 1; i >= 0; i -= 1) {
				const row = metaSets[i];
				if (row?.key === key) {
					return row.value;
				}
			}
			return null;
		},
	};
	const ports: SnapshotWritePorts = {
		readEntries: async () => {
			readEntriesCalls += 1;
			return corpus;
		},
		serialize: (entries, exportedAt) => JSON.stringify({ entries, exportedAt }),
		filePort,
		meta,
		clock: () => CLOCK_VALUE,
	};
	// 7.1 DEV scaffold correction (recorded): the returned `readEntriesCalls` was
	// a stale by-value snapshot (the closure mutated its local, the property
	// stayed 0), so A01-3's live-counter assertion could never observe the
	// run-time read. The getter preserves the assertion bytes exactly.
	return {
		ports,
		dir,
		fileCalls,
		metaSets,
		get readEntriesCalls() {
			return readEntriesCalls;
		},
	};
}

/** The setup-path request: the bookkeeping writes reference + flag + timestamp. */
function setupRequest(): { folderReference: unknown } {
	return { folderReference: WELL_FORMED_REFERENCE };
}

function faultError(at: string): Error {
	return new Error(`injected fault at ${at}`);
}

async function cleanup(dir: string): Promise<void> {
	await rm(dir, { recursive: true, force: true });
}

async function listNames(dir: string): Promise<string[]> {
	return await readdir(dir);
}

describe("Story 7.1 atomicity/interruption acceptance (7.1-UNIT-003 ATDD RED scaffold)", () => {
	test("7.1-UNIT-003 A01-1 [P0] injected fail between temp-write and rename → NO final file, temp cleaned, the previous snapshot in place, timestamp NOT refreshed", async () => {
		const harness = await makeHarness();
		try {
			// Seed the previous snapshot directly on the real folder.
			await writeFile(join(harness.dir, SNAPSHOT_FINAL_FILE_NAME), "previous-snapshot", "utf8");
			const faults = { at: "after-temp-write" as const };
			const outcome = await plannedCall("7.1-A01-1", () =>
				runSnapshotWrite(harness.ports, setupRequest(), faults),
			);
			assert.deepEqual<SnapshotWriteResult>(outcome, {
				status: "failed",
				failedStep: "rename",
				cause: faultError(faults.at).message,
			});
			// The temp was written and then cleaned; the rename never ran.
			assert.deepEqual(
				harness.fileCalls.map((call) => call.op),
				["write", "delete"],
			);
			// The previous snapshot survives untouched; no temp remains; no partial file.
			assert.deepEqual(await listNames(harness.dir), [SNAPSHOT_FINAL_FILE_NAME]);
			assert.equal(
				await readFile(join(harness.dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
				"previous-snapshot",
			);
			// Timestamp NOT refreshed — zero meta writes on the failure path.
			assert.deepEqual(harness.metaSets, []);
		} finally {
			await cleanup(harness.dir);
		}
	});

	test("7.1-UNIT-003 A01-2 [P0] the process-death shape (fatal fault — no cleanup runs) leaves ONLY the temp — never the snapshot", async () => {
		const harness = await makeHarness();
		try {
			let caught: unknown;
			try {
				await plannedCall("7.1-A01-2", () =>
					runSnapshotWrite(harness.ports, setupRequest(), {
						at: "after-temp-write",
						fatal: true,
					}),
				);
			} catch (error) {
				caught = error;
			}
			assert.ok(
				caught instanceof Error,
				"the fatal fault rethrows (the process-death shape) — never swallowed into a result",
			);
			assert.equal(
				(caught as Error).message,
				faultError("after-temp-write").message,
				"the ORIGINAL fault error propagates — cleanup never masks it",
			);
			// No cleanup ran: the temp remains on disk, and the final never appeared.
			assert.deepEqual(await listNames(harness.dir), [SNAPSHOT_TEMP_FILE_NAME]);
			assert.deepEqual(
				harness.fileCalls.map((call) => call.op),
				["write"],
			);
			assert.deepEqual(harness.metaSets, []);
		} finally {
			await cleanup(harness.dir);
		}
	});

	test("7.1-UNIT-003 A01-3 [P0] fail between the run-time read and the temp-write → no temp, no final, no meta effects", async () => {
		const harness = await makeHarness();
		try {
			const faults = { at: "after-read" as const };
			const outcome = await plannedCall("7.1-A01-3", () =>
				runSnapshotWrite(harness.ports, setupRequest(), faults),
			);
			assert.deepEqual<SnapshotWriteResult>(outcome, {
				status: "failed",
				failedStep: "serialize",
				cause: faultError(faults.at).message,
			});
			// The run-time read happened; nothing was ever written to the folder.
			assert.equal(harness.readEntriesCalls, 1);
			assert.deepEqual(await listNames(harness.dir), []);
			assert.deepEqual(harness.metaSets, []);
		} finally {
			await cleanup(harness.dir);
		}
	});

	test("7.1-UNIT-003 A01-4 [P0] fail between rename and bookkeeping → the final snapshot in place but timestamp NOT refreshed / configured flag NOT written (the honest State A re-open)", async () => {
		const harness = await makeHarness();
		try {
			const faults = { at: "after-rename" as const };
			const outcome = await plannedCall("7.1-A01-4", () =>
				runSnapshotWrite(harness.ports, setupRequest(), faults),
			);
			assert.deepEqual<SnapshotWriteResult>(outcome, {
				status: "failed",
				failedStep: "bookkeeping",
				cause: faultError(faults.at).message,
			});
			// The rename committed the NEW snapshot — the file is real…
			assert.deepEqual(await listNames(harness.dir), [SNAPSHOT_FINAL_FILE_NAME]);
			assert.equal(
				await readFile(join(harness.dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
				harness.ports.serialize(["entry-one"], CLOCK_VALUE),
			);
			// …but the bookkeeping never landed: no timestamp, no reference, no flag —
			// exact-shape honesty re-opens State A (the crash-window class).
			assert.deepEqual(harness.metaSets, []);
		} finally {
			await cleanup(harness.dir);
		}
	});

	test("7.1-UNIT-003 A01-5 [P0] bookkeeping fail mid-way (reference written, flag pending — remediation wave 1 order) → exact-shape honesty, never partial truth; State A honestly re-opens; 5.5 stays UNSUPPRESSED", async () => {
		const harness = await makeHarness();
		try {
			const faults = { at: "after-bookkeeping-reference" as const };
			const outcome = await plannedCall("7.1-A01-5", () =>
				runSnapshotWrite(harness.ports, setupRequest(), faults),
			);
			assert.deepEqual<SnapshotWriteResult>(outcome, {
				status: "failed",
				failedStep: "bookkeeping",
				cause: faultError(faults.at).message,
			});
			// Exactly ONE meta write landed (the reference), and it carries the
			// attempt's reference — the configured flag and the timestamp are
			// ABSENT (the wave-1 order: reference → flag → timestamp, so a
			// mid-bookkeeping failure can never leave the old timestamp-first
			// window's reference+timestamp-without-flag State B lie).
			assert.deepEqual(
				harness.metaSets.map((row) => row.key),
				[BACKUP_META_KEY_FOLDER_REFERENCE],
			);
			assert.equal(harness.metaSets[0]?.value, JSON.stringify(WELL_FORMED_REFERENCE));
			assert.equal(
				harness.metaSets.some((row) => row.key === BACKUP_META_KEY_AUTO_CONFIGURED),
				false,
			);
			assert.equal(
				harness.metaSets.some((row) => row.key === BACKUP_META_KEY_LAST_TIMESTAMP),
				false,
			);
			// The rename already committed the snapshot file before the bookkeeping ran.
			assert.deepEqual(await listNames(harness.dir), [SNAPSHOT_FINAL_FILE_NAME]);
			// The persisted shape over these rows is honest State A (the reference
			// alone never fabricates State B)…
			assert.deepEqual(
				decideBackupSetupState(
					await harness.ports.meta.get(BACKUP_META_KEY_FOLDER_REFERENCE),
					await harness.ports.meta.get(BACKUP_META_KEY_LAST_TIMESTAMP),
				),
				{ arm: "state-a" },
			);
			// …and 5.5's suppression seam reads ONLY the absent flag: the milestone
			// suggestion stays in its show arm (the setup did not complete — no
			// suppression may be invented, and none was written).
			assert.equal(
				decideMilestoneSuggestion({
					readOk: true,
					palateState: "full",
					dismissedValue: null,
					suppressedValue: await harness.ports.meta.get(BACKUP_META_KEY_AUTO_CONFIGURED),
				}),
				"show",
			);
		} finally {
			await cleanup(harness.dir);
		}
	});

	test("7.1-UNIT-003 A01-6 [P0] bookkeeping fail between the flag and the timestamp (the wave-1 worst residual window) → honest State A with a live retry, and the 5.5 suppression the flag arms is the TRUE statement (the snapshot itself already committed)", async () => {
		const harness = await makeHarness();
		try {
			const faults = { at: "after-bookkeeping-flag" as const };
			const outcome = await plannedCall("7.1-A01-6", () =>
				runSnapshotWrite(harness.ports, setupRequest(), faults),
			);
			assert.deepEqual<SnapshotWriteResult>(outcome, {
				status: "failed",
				failedStep: "bookkeeping",
				cause: faultError(faults.at).message,
			});
			// Reference + flag landed; the timestamp (LAST in the wave-1 order) is
			// ABSENT — "timestamp NOT refreshed on failure" now holds for every
			// failed run, matching state-transition row 5's letter exactly.
			assert.deepEqual(
				harness.metaSets.map((row) => row.key),
				[BACKUP_META_KEY_FOLDER_REFERENCE, BACKUP_META_KEY_AUTO_CONFIGURED],
			);
			assert.equal(harness.metaSets[0]?.value, JSON.stringify(WELL_FORMED_REFERENCE));
			assert.equal(harness.metaSets[1]?.value, "1");
			assert.deepEqual(await listNames(harness.dir), [SNAPSHOT_FINAL_FILE_NAME]);
			// The persisted shape over these rows is STILL honest State A (the
			// timestamp is required for State B) with the live retry button — the
			// conservative-safe direction: nothing visible lies.
			assert.deepEqual(
				decideBackupSetupState(
					await harness.ports.meta.get(BACKUP_META_KEY_FOLDER_REFERENCE),
					await harness.ports.meta.get(BACKUP_META_KEY_LAST_TIMESTAMP),
				),
				{ arm: "state-a" },
			);
			// 5.5's suppression reads the EXACT sentinel the run wrote: armed. The
			// flag's statement is TRUE here (picker granted + proof proven +
			// snapshot committed) — a suppressed one-time suggestion for a user
			// who genuinely just configured backup is the benign failure
			// direction, and a retry (or 7.2's automation) heals the timestamp.
			assert.equal(
				decideMilestoneSuggestion({
					readOk: true,
					palateState: "full",
					dismissedValue: null,
					suppressedValue: await harness.ports.meta.get(BACKUP_META_KEY_AUTO_CONFIGURED),
				}),
				"hidden-suppressed",
			);
		} finally {
			await cleanup(harness.dir);
		}
	});

	test("7.1-UNIT-003 A01-7 [P0] the death shape at the NEW bookkeeping boundaries (fatal, no cleanup — the absorbed-boundary advisory fixed while restructuring the block): a fatal fault at after-bookkeeping-reference/flag RETHROWS the original error, and the state is exactly the death shape (the writes that landed stay, nothing else runs)", async () => {
		for (const { at, expectedKeys } of [
			{ at: "after-bookkeeping-reference", expectedKeys: [BACKUP_META_KEY_FOLDER_REFERENCE] },
			{
				at: "after-bookkeeping-flag",
				expectedKeys: [BACKUP_META_KEY_FOLDER_REFERENCE, BACKUP_META_KEY_AUTO_CONFIGURED],
			},
		] as const) {
			const harness = await makeHarness();
			try {
				let caught: unknown;
				try {
					await plannedCall(`7.1-A01-7-${at}`, () =>
						runSnapshotWrite(harness.ports, setupRequest(), { at, fatal: true }),
					);
				} catch (error) {
					caught = error;
				}
				assert.ok(
					caught instanceof Error,
					`the fatal fault at ${at} rethrows (the process-death shape) — never absorbed into a failed result`,
				);
				assert.equal(
					(caught as Error).message,
					faultError(at).message,
					"the ORIGINAL fault error propagates — cleanup never masks it",
				);
				// The death shape: the snapshot file is in place; the bookkeeping
				// writes that landed before the fault stay; no cleanup ran.
				assert.deepEqual(await listNames(harness.dir), [SNAPSHOT_FINAL_FILE_NAME]);
				const landed = harness.metaSets.map((row) => row.key);
				assert.deepEqual(landed, expectedKeys);
			} finally {
				await cleanup(harness.dir);
			}
		}
	});

	test("Story 7.1 DEV gap: the pipeline's first two catch arms — a REJECTING read seam (the production shape: a malformed stored row rejects the dedicated read) and a THROWING serializer — land the honest failed arm with ZERO file/meta side effects", async () => {
		// (a) readEntries rejects → failedStep "read"; no temp, no final, no meta.
		const h1 = await makeHarness();
		try {
			const ports: SnapshotWritePorts = {
				...h1.ports,
				readEntries: async () => {
					throw new Error("injected read rejection");
				},
			};
			const outcome = await plannedCall("7.1-gap-read-rejection", () =>
				runSnapshotWrite(ports, setupRequest()),
			);
			assert.deepEqual<SnapshotWriteResult>(outcome, {
				status: "failed",
				failedStep: "read",
				cause: "injected read rejection",
			});
			assert.deepEqual(h1.fileCalls, [], "no file operation of any kind on a read failure");
			assert.deepEqual(await listNames(h1.dir), [], "no temp, no final");
			assert.deepEqual(h1.metaSets, [], "no meta effect on a read failure");
		} finally {
			await cleanup(h1.dir);
		}
		// (b) serialize throws → failedStep "serialize"; no file write, no meta.
		const h2 = await makeHarness();
		try {
			const ports: SnapshotWritePorts = {
				...h2.ports,
				serialize: () => {
					throw new Error("injected serialize fault");
				},
			};
			const outcome = await plannedCall("7.1-gap-serialize-throw", () =>
				runSnapshotWrite(ports, setupRequest()),
			);
			assert.deepEqual<SnapshotWriteResult>(outcome, {
				status: "failed",
				failedStep: "serialize",
				cause: "injected serialize fault",
			});
			assert.deepEqual(h2.fileCalls, [], "no file operation of any kind on a serialize failure");
			assert.deepEqual(await listNames(h2.dir), [], "no temp, no final");
			assert.deepEqual(h2.metaSets, [], "no meta effect on a serialize failure");
		} finally {
			await cleanup(h2.dir);
		}
	});
});
