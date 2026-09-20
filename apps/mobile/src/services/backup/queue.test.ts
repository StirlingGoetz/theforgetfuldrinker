// Story 7.1 ATDD RED scaffold — test-design-story-7-1 §7.1-UNIT-002 row T-Q3, the
// dispatch-extended family "atomicity/interruption"'s queue half (story Task 1).
// The serialized snapshot-writer queue (`queue.ts`) is a scaffold stub whose every
// invocation throws the deliberate fail-closed marker, so the case below fails
// BEHAVIORALLY with the planned contract assertion and the marker as the received
// value — an import, compile, skip, or zero-work failure is never an acceptable
// RED. Story 7.1 DEV Task 2 replaces the stub, never extends it.
//
// This scaffold pins ONLY state-transition row T-Q3 (the rename atomicity seam) —
// the dispatch's bounded floor. Rows T-Q1/T-Q2/T-Q4–T-Q7 (idle→run, run-time read,
// commit bookkeeping, failed-cleanup, coalescing, queued FIFO) are the DEV leaf's
// planned cases over the same shared spine. The queue is NOT the store's FIFO
// `writeQueue` and meta bookkeeping NEVER rides the FIFO. The file port binds to a
// REAL per-test temp folder (node:fs/promises — real fs operations, never mocks).

import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";

import {
	SNAPSHOT_FINAL_FILE_NAME,
	SNAPSHOT_TEMP_FILE_NAME,
	type SnapshotWritePorts,
} from "./atomicity.ts";
import {
	type BackupFolderReference,
	type FileSystemPort,
	type MetaBookkeepingPort,
	SCAFFOLD_MARKER_PREFIX,
} from "./ports.ts";
import { createSnapshotWriterQueue } from "./queue.ts";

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
				`${caseId} RED: expected the planned queue contract behavior, received the scaffold marker: ${message}`,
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

async function makePorts(): Promise<{
	ports: SnapshotWritePorts;
	dir: string;
	renames: Array<{ from: string; to: string }>;
}> {
	const dir = await mkdtemp(join(tmpdir(), "fd-backup-queue-"));
	const renames: Array<{ from: string; to: string }> = [];
	let run = 0;
	const filePort: FileSystemPort = {
		async write(name, content) {
			await writeFile(join(dir, name), content, "utf8");
		},
		async read(name) {
			return await readFile(join(dir, name), "utf8");
		},
		async delete(name) {
			await rm(join(dir, name), { force: true });
		},
		async exists(name) {
			const names = await readdir(dir);
			return names.includes(name);
		},
		async rename(fromName, toName) {
			renames.push({ from: fromName, to: toName });
			// POSIX rename over an existing target is atomic — the seam the engine must use.
			await rename(join(dir, fromName), join(dir, toName));
		},
	};
	const meta: MetaBookkeepingPort = {
		async set() {
			// T-Q3 asserts the rename seam only; bookkeeping rows are T-Q4's cases.
		},
		async get() {
			return null;
		},
	};
	const ports: SnapshotWritePorts = {
		readEntries: async () => {
			run += 1;
			// The DB is read AT RUN TIME: each run sees the store state at that moment
			// (run 1 one entry, run 2 two entries — the post-enqueue state).
			return run === 1 ? ["entry-one"] : ["entry-one", "entry-two"];
		},
		serialize: (entries, exportedAt) => JSON.stringify({ entries, exportedAt }),
		filePort,
		meta,
		clock: () => CLOCK_VALUE,
	};
	return { ports, dir, renames };
}

describe("Story 7.1 snapshot-writer queue acceptance (7.1-UNIT-002 TQ3-1 ATDD RED scaffold)", () => {
	test("7.1-UNIT-002 TQ3-1 [P0] rename is the atomicity seam: temp → final on success, and the final replaces the previous file atomically — exactly one rename per run, no partial state ever observable", async () => {
		const { ports, dir, renames } = await makePorts();
		try {
			const queue = await plannedCall("7.1-TQ3-1a", async () => createSnapshotWriterQueue(ports));
			// Run 1: temp → final; the final carries run 1's serialization.
			const first = await plannedCall("7.1-TQ3-1b", () =>
				queue.enqueue({ folderReference: WELL_FORMED_REFERENCE }),
			);
			assert.deepEqual(first, { status: "committed", timestamp: CLOCK_VALUE });
			assert.deepEqual(renames, [{ from: SNAPSHOT_TEMP_FILE_NAME, to: SNAPSHOT_FINAL_FILE_NAME }]);
			assert.deepEqual(await readdir(dir), [SNAPSHOT_FINAL_FILE_NAME]);
			assert.equal(
				await readFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
				ports.serialize(["entry-one"], CLOCK_VALUE),
			);
			// Run 2: the final REPLACES the previous file through the rename seam —
			// never a partial write to the final name.
			const second = await plannedCall("7.1-TQ3-1c", () =>
				queue.enqueue({ folderReference: WELL_FORMED_REFERENCE }),
			);
			assert.deepEqual(second, { status: "committed", timestamp: CLOCK_VALUE });
			assert.deepEqual(renames, [
				{ from: SNAPSHOT_TEMP_FILE_NAME, to: SNAPSHOT_FINAL_FILE_NAME },
				{ from: SNAPSHOT_TEMP_FILE_NAME, to: SNAPSHOT_FINAL_FILE_NAME },
			]);
			assert.deepEqual(await readdir(dir), [SNAPSHOT_FINAL_FILE_NAME]);
			assert.equal(
				await readFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
				ports.serialize(["entry-one", "entry-two"], CLOCK_VALUE),
				"the final holds EXACTLY the latest run's serialization — the previous file fully replaced",
			);
		} finally {
			await rm(dir, { recursive: true, force: true });
		}
	});
});
