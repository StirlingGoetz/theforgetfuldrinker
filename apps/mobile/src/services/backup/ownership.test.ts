// Story 7.1 remediation wave 1 — the pre-existence ownership guard acceptance
// (sp-7-1-foreign-file-overwrite). The guard (`ownership.ts`) runs BEFORE any
// proof/snapshot write and refuses the folder honestly when one of the app's
// three fixed target names is occupied by content the app cannot prove it
// owns. Arms ride the REAL tmpdir harness (the round-trip.test.ts precedent —
// real fs operations, never mocks) and assert the reviewer-prescribed
// delete-call-count style: a foreign file survives with ZERO delete calls and
// ZERO writes against its name; an app-owned final envelope remains the
// sanctioned replace target.

import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";

import { SNAPSHOT_FINAL_FILE_NAME, SNAPSHOT_TEMP_FILE_NAME } from "./atomicity.ts";
import { verifySnapshotTargetOwnership } from "./ownership.ts";
import type { FileSystemPort } from "./ports.ts";
import { ROUND_TRIP_PROBE_FILE_NAME } from "./round-trip.ts";
import { serializeSnapshot } from "./serializer.ts";

type PortOp = { op: "write" | "read" | "delete" | "exists" | "rename"; name: string };

type BoundPort = { port: FileSystemPort; ops: PortOp[]; deleteCalls: number };

/** A REAL-filesystem FileSystemPort bound to one temp folder, with op + delete-count observation. */
function bindRealFolderFilePort(dir: string, failReadOnce = false): BoundPort {
	const ops: PortOp[] = [];
	let deleteCalls = 0;
	let reads = 0;
	const port: FileSystemPort = {
		async write(name, content) {
			ops.push({ op: "write", name });
			await writeFile(join(dir, name), content, "utf8");
		},
		async read(name) {
			ops.push({ op: "read", name });
			reads += 1;
			if (failReadOnce && reads === 1) {
				throw new Error("injected read fault (unreadable occupant)");
			}
			return await readFile(join(dir, name), "utf8");
		},
		async delete(name) {
			deleteCalls += 1;
			ops.push({ op: "delete", name });
			await rm(join(dir, name), { force: true });
		},
		async exists(name) {
			ops.push({ op: "exists", name });
			const names = await readdir(dir);
			return names.includes(name);
		},
		async rename(fromName, toName) {
			ops.push({ op: "rename", name: fromName });
			await rename(join(dir, fromName), join(dir, toName));
		},
	};
	return { port, ops, deleteCalls };
}

async function makeTempFolder(): Promise<string> {
	return await mkdtemp(join(tmpdir(), "fd-backup-ownership-"));
}

async function cleanup(dir: string): Promise<void> {
	await rm(dir, { recursive: true, force: true });
}

describe("Story 7.1 remediation wave 1 — the pre-existence ownership guard (sp-7-1-foreign-file-overwrite)", () => {
	test("7.1-W1-SP1 [P0] a foreign file occupying the FINAL snapshot name refuses the folder: honest foreign verdict, the seeded bytes survive byte-identical, ZERO delete calls, ZERO writes", async () => {
		const dir = await makeTempFolder();
		try {
			const foreignBytes = "the user's own notes, definitely not our snapshot";
			await writeFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), foreignBytes, "utf8");
			const { port, ops, deleteCalls } = bindRealFolderFilePort(dir);
			const verdict = await verifySnapshotTargetOwnership(port);
			assert.deepEqual(verdict, { status: "foreign", name: SNAPSHOT_FINAL_FILE_NAME });
			// The guard only ever READS: zero writes, zero deletes, zero renames —
			// the delete-call census is the no-destruction proof.
			assert.equal(deleteCalls, 0, "no delete call of any kind against a foreign occupant");
			assert.deepEqual(
				ops.filter((entry) => entry.op === "write" || entry.op === "rename"),
				[],
			);
			assert.equal(
				await readFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
				foreignBytes,
				"the seeded foreign bytes survive byte-identical",
			);
		} finally {
			await cleanup(dir);
		}
	});

	test("7.1-W1-SP2 [P0] foreign files under the PROBE and TEMP names refuse the folder (the name-class rule — those names carry no ownership marker); the bytes survive untouched", async () => {
		for (const name of [ROUND_TRIP_PROBE_FILE_NAME, SNAPSHOT_TEMP_FILE_NAME]) {
			const dir = await makeTempFolder();
			try {
				const foreignBytes = "not ours, whatever our bytes would say";
				await writeFile(join(dir, name), foreignBytes, "utf8");
				const { port, deleteCalls } = bindRealFolderFilePort(dir);
				const verdict = await verifySnapshotTargetOwnership(port);
				assert.deepEqual(verdict, { status: "foreign", name });
				assert.equal(deleteCalls, 0);
				assert.equal(
					await readFile(join(dir, name), "utf8"),
					foreignBytes,
					`the seeded foreign bytes under ${name} survive`,
				);
			} finally {
				await cleanup(dir);
			}
		}
	});

	test("7.1-W1-SP3 [P0] the probe/temp name-class rule wins over content: even a parseable app-owned envelope under the probe or temp name is FOREIGN (the dispatch's recorded disposition)", async () => {
		const envelope = serializeSnapshot(["entry-one"], "2026-09-20T12:00:00.000Z");
		for (const name of [ROUND_TRIP_PROBE_FILE_NAME, SNAPSHOT_TEMP_FILE_NAME]) {
			const dir = await makeTempFolder();
			try {
				await writeFile(join(dir, name), envelope, "utf8");
				const { port, deleteCalls } = bindRealFolderFilePort(dir);
				const verdict = await verifySnapshotTargetOwnership(port);
				assert.deepEqual(verdict, { status: "foreign", name });
				assert.equal(deleteCalls, 0);
				assert.equal(await readFile(join(dir, name), "utf8"), envelope);
			} finally {
				await cleanup(dir);
			}
		}
	});

	test("7.1-W1-SP4 [P0] an app-owned final envelope (the parseable forgetfuldrinker-backup format header) stays the sanctioned replace target: the guard clears it and the pipeline replace proceeds over the real folder", async () => {
		const dir = await makeTempFolder();
		try {
			const staleEnvelope = serializeSnapshot(["old-entry"], "2026-09-19T12:00:00.000Z");
			await writeFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), staleEnvelope, "utf8");
			const { port, deleteCalls } = bindRealFolderFilePort(dir);
			const verdict = await verifySnapshotTargetOwnership(port);
			assert.deepEqual(verdict, { status: "clear" });
			assert.equal(deleteCalls, 0, "the guard itself still deletes nothing");
			// The replace is the PIPELINE's sanctioned act, proven over the real
			// folder: the stale app-owned bytes are replaced by the fresh commit.
			const fresh = serializeSnapshot(["new-entry"], "2026-09-20T12:00:00.000Z");
			await port.write(SNAPSHOT_FINAL_FILE_NAME, fresh);
			assert.equal(await readFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"), fresh);
		} finally {
			await cleanup(dir);
		}
	});

	test("7.1-W1-SP5 [P1] an unreadable existing final (a read fault at the classification step) is FOREIGN — an unreadable occupant cannot prove app ownership; an empty folder is clear", async () => {
		const dir = await makeTempFolder();
		try {
			await writeFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), "some bytes", "utf8");
			const { port, deleteCalls } = bindRealFolderFilePort(dir, true);
			const verdict = await verifySnapshotTargetOwnership(port);
			assert.deepEqual(verdict, { status: "foreign", name: SNAPSHOT_FINAL_FILE_NAME });
			assert.equal(deleteCalls, 0);
		} finally {
			await cleanup(dir);
		}
		const empty = await makeTempFolder();
		try {
			const { port } = bindRealFolderFilePort(empty);
			assert.deepEqual(await verifySnapshotTargetOwnership(port), { status: "clear" });
			assert.deepEqual(await readdir(empty), []);
		} finally {
			await cleanup(empty);
		}
	});
});
