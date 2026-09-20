// Story 7.1 ATDD RED scaffold — test-design-story-7-1 §7.1-UNIT-001, the BINDING
// interleave family "round-trip proof" (story Task 1). The round-trip proof seam
// (`round-trip.ts`) is a scaffold stub whose every invocation throws the deliberate
// fail-closed marker, so each case below fails BEHAVIORALLY: the planned contract
// assertion fires with the scaffold marker as the received value — an import,
// compile, skip, or zero-work failure is never an acceptable RED. Story 7.1 DEV
// Task 2 replaces the stub, never extends it (the 3.8 `draft-payload.ts` precedent;
// committed-but-never-executed is never carried — each family below executes ≥1
// time through the truncated wrapper and is observed FAILING before implementation).
//
// The file-port double binds to a REAL per-test temp folder (node:fs/promises over
// os.tmpdir — real write/read/delete/rename operations, never mocks), so the proof
// family is host-provable from scaffold time with exact per-test cleanup and no
// SAF claim. Any step failure leaves the probe temp deleted (best-effort cleanup).

import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";

import { type FileSystemPort, SCAFFOLD_MARKER_PREFIX } from "./ports.ts";
import {
	ROUND_TRIP_PROBE_BYTES,
	ROUND_TRIP_PROBE_FILE_NAME,
	type RoundTripProofResult,
	runRoundTripProof,
} from "./round-trip.ts";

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
				`${caseId} RED: expected the planned round-trip contract behavior, received the scaffold marker: ${message}`,
			);
		}
		throw error;
	}
}

type PortFaults = {
	/** Write a torn partial payload, THEN throw (the torn-write simulation). */
	failWriteAfterPartial?: boolean;
	/** Resolve the read with bytes that differ from what was written. */
	corruptRead?: boolean;
	/** Throw on the first read call. */
	failRead?: boolean;
	/** Throw on the first delete call; later deletes succeed (cleanup still possible). */
	failDeleteOnce?: boolean;
};

type PortOp = {
	op: "write" | "read" | "delete" | "exists" | "rename";
	name: string;
	to?: string;
	bytes?: string;
};

type BoundPort = { port: FileSystemPort; calls: PortOp[]; deleteCalls: number };

/** A REAL-filesystem FileSystemPort bound to one temp folder, with fault controls. */
function bindRealFolderFilePort(dir: string, faults: PortFaults = {}): BoundPort {
	const calls: PortOp[] = [];
	let deleteCalls = 0;
	const port: FileSystemPort = {
		async write(name, content) {
			calls.push({ op: "write", name, bytes: content });
			if (faults.failWriteAfterPartial) {
				// Torn-write simulation: the partial bytes land on disk before the fault.
				await writeFile(join(dir, name), content.slice(0, Math.max(1, content.length - 8)), "utf8");
				throw new Error("injected write fault (torn partial payload)");
			}
			await writeFile(join(dir, name), content, "utf8");
		},
		async read(name) {
			if (faults.failRead) {
				calls.push({ op: "read", name });
				throw new Error("injected read fault");
			}
			const content = await readFile(join(dir, name), "utf8");
			calls.push({ op: "read", name, bytes: content });
			if (faults.corruptRead) {
				return `${content}CORRUPTED`;
			}
			return content;
		},
		async delete(name) {
			deleteCalls += 1;
			if (faults.failDeleteOnce && deleteCalls === 1) {
				calls.push({ op: "delete", name });
				throw new Error("injected delete fault");
			}
			calls.push({ op: "delete", name });
			await rm(join(dir, name), { force: true });
		},
		async exists(name) {
			calls.push({ op: "exists", name });
			try {
				const names = await readdir(dir);
				return names.includes(name);
			} catch {
				return false;
			}
		},
		async rename(fromName, toName) {
			calls.push({ op: "rename", name: fromName, to: toName });
			// POSIX rename over an existing target is atomic — the seam the engine must use.
			await rename(join(dir, fromName), join(dir, toName));
		},
	};
	return { port, calls, deleteCalls };
}

async function makeTempFolder(): Promise<string> {
	return await mkdtemp(join(tmpdir(), "fd-backup-roundtrip-"));
}

describe("Story 7.1 round-trip proof acceptance (7.1-UNIT-001 ATDD RED scaffold)", () => {
	test("7.1-UNIT-001 U01-1 [P0] write → read → delete over a REAL temp-folder file port, each step individually observed before the next; the happy path resolves the proven outcome", async () => {
		const dir = await makeTempFolder();
		try {
			const { port, calls } = bindRealFolderFilePort(dir);
			const outcome = await plannedCall("7.1-U01-1", () => runRoundTripProof(port));
			assert.deepEqual<RoundTripProofResult>(outcome, { status: "proven" });
			// Each step individually observed, in pipeline order, before the next began.
			assert.deepEqual(
				calls.map((call) => call.op),
				["write", "read", "delete"],
			);
			assert.equal(calls[0]?.name, ROUND_TRIP_PROBE_FILE_NAME);
			assert.equal(calls[0]?.bytes, ROUND_TRIP_PROBE_BYTES);
			assert.equal(
				calls[1]?.bytes,
				ROUND_TRIP_PROBE_BYTES,
				"the read step observes the exact bytes the write step wrote",
			);
			assert.equal(calls[2]?.name, ROUND_TRIP_PROBE_FILE_NAME);
			// The probe file is gone from the real folder after the proof.
			assert.deepEqual(await readdir(dir), []);
		} finally {
			await rm(dir, { recursive: true, force: true });
		}
	});

	test("7.1-UNIT-001 U01-2 [P0] write failure (torn partial payload) → the honest failed arm and the temp deleted", async () => {
		const dir = await makeTempFolder();
		try {
			const { port, calls } = bindRealFolderFilePort(dir, { failWriteAfterPartial: true });
			const outcome = await plannedCall("7.1-U01-2", () => runRoundTripProof(port));
			assert.deepEqual<RoundTripProofResult>(outcome, {
				status: "failed",
				failedStep: "write",
				cause: "write-failed",
			});
			// No read ever ran after the failed write; the only further op is cleanup.
			assert.deepEqual(
				calls.map((call) => call.op),
				["write", "delete"],
			);
			// The torn partial payload never survives: the temp is deleted best-effort.
			assert.deepEqual(await readdir(dir), []);
		} finally {
			await rm(dir, { recursive: true, force: true });
		}
	});

	test("7.1-UNIT-001 U01-3 [P0] read bytes mismatch → the failed arm and the temp deleted", async () => {
		const dir = await makeTempFolder();
		try {
			const { port, calls } = bindRealFolderFilePort(dir, { corruptRead: true });
			const outcome = await plannedCall("7.1-U01-3", () => runRoundTripProof(port));
			assert.deepEqual<RoundTripProofResult>(outcome, {
				status: "failed",
				failedStep: "read",
				cause: "content-mismatch",
			});
			assert.deepEqual(
				calls.map((call) => call.op),
				["write", "read", "delete"],
			);
			assert.deepEqual(await readdir(dir), []);
		} finally {
			await rm(dir, { recursive: true, force: true });
		}
	});

	test("7.1-UNIT-001 U01-4 [P0] read failure → the failed arm and the temp deleted", async () => {
		const dir = await makeTempFolder();
		try {
			const { port, calls } = bindRealFolderFilePort(dir, { failRead: true });
			const outcome = await plannedCall("7.1-U01-4", () => runRoundTripProof(port));
			assert.deepEqual<RoundTripProofResult>(outcome, {
				status: "failed",
				failedStep: "read",
				cause: "read-failed",
			});
			assert.deepEqual(
				calls.map((call) => call.op),
				["write", "read", "delete"],
			);
			assert.deepEqual(await readdir(dir), []);
		} finally {
			await rm(dir, { recursive: true, force: true });
		}
	});

	test("7.1-UNIT-001 U01-5 [P0] delete failure → the failed arm and the temp STILL deleted (best-effort cleanup never abandons the probe)", async () => {
		const dir = await makeTempFolder();
		try {
			const { port, calls } = bindRealFolderFilePort(dir, { failDeleteOnce: true });
			const outcome = await plannedCall("7.1-U01-5", () => runRoundTripProof(port));
			assert.deepEqual<RoundTripProofResult>(outcome, {
				status: "failed",
				failedStep: "delete",
				cause: "delete-failed",
			});
			// The failed-step delete is followed by the best-effort cleanup delete.
			assert.deepEqual(
				calls.map((call) => call.op),
				["write", "read", "delete", "delete"],
			);
			assert.deepEqual(await readdir(dir), []);
		} finally {
			await rm(dir, { recursive: true, force: true });
		}
	});

	test("7.1-UNIT-001 U01-6 [P1] decision purity: re-runnable and deterministic over fresh real fixtures; the failure vocabulary is structural (no user-facing copy anywhere)", async () => {
		const firstDir = await makeTempFolder();
		const secondDir = await makeTempFolder();
		try {
			const first = await plannedCall("7.1-U01-6a", () =>
				runRoundTripProof(bindRealFolderFilePort(firstDir).port),
			);
			const second = await plannedCall("7.1-U01-6a", () =>
				runRoundTripProof(bindRealFolderFilePort(secondDir).port),
			);
			assert.deepEqual(
				first,
				second,
				"same folder state in, same outcome out — re-runnable at every acquisition (7.3 consumes it)",
			);
			assert.deepEqual<RoundTripProofResult>(first, { status: "proven" });
			// The failure arm carries ONLY the structural cause token — no free-text
			// reason field exists anywhere in the result shape (NFR-9 adjacency).
			const corrupted = await plannedCall("7.1-U01-6b", () =>
				runRoundTripProof(bindRealFolderFilePort(secondDir, { corruptRead: true }).port),
			);
			assert.deepEqual(Object.keys(corrupted).sort(), ["cause", "failedStep", "status"]);
			assert.equal(
				(corrupted as Extract<RoundTripProofResult, { status: "failed" }>).cause,
				"content-mismatch",
			);
		} finally {
			await rm(firstDir, { recursive: true, force: true });
			await rm(secondDir, { recursive: true, force: true });
		}
	});
});
