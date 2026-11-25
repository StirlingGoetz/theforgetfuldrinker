import assert from "node:assert/strict";
import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

async function cleanupChildScratch(
	child: ChildProcess,
	completion: Promise<unknown>,
	isClosed: () => boolean,
	stop: () => void,
	scratch: string,
) {
	let reapFailure: unknown;
	let removalFailure: unknown;
	try {
		if (!isClosed()) {
			stop();
			await completion;
		}
	} catch (error) {
		reapFailure = error;
	} finally {
		child.removeAllListeners();
		child.stderr?.removeAllListeners();
		try {
			rmSync(scratch, { recursive: true, force: true });
		} catch (error) {
			removalFailure = error;
		}
	}
	if (removalFailure !== undefined) {
		throw new AggregateError(
			reapFailure === undefined ? [removalFailure] : [reapFailure, removalFailure],
			"R2-CLEANUP-SCRATCH-REMOVAL-FAILED",
			{ cause: reapFailure ?? removalFailure },
		);
	}
	if (reapFailure !== undefined) throw reapFailure;
}

await describe("R2 SQLite cleanup interruption ownership", { concurrency: false }, () => {
	for (const order of ["signal-first", "normal-first"])
		for (const failure of [false, true]) {
			test(`R2-CLEANUP joined ${order} failure=${failure}`, async () => {
				const scratch = mkdtempSync(join(tmpdir(), "r2-cleanup-race-"));
				const env: NodeJS.ProcessEnv = {
					...process.env,
					TMPDIR: scratch,
					R2_CLEANUP_ORDER: order,
					R2_CLEANUP_FAIL: failure ? "1" : "0",
				};
				delete env.NODE_TEST_CONTEXT;
				delete env.NODE_CHANNEL_FD;
				delete env.NODE_CHANNEL_SERIALIZATION_MODE;
				const child = spawn(
					process.execPath,
					[
						"--experimental-strip-types",
						fileURLToPath(
							new URL("./restore-security-cleanup.test.worker.ts", import.meta.url).href,
						),
					],
					{ env, detached: true, stdio: ["ignore", "ignore", "pipe", "ipc"] },
				);
				let stderr = "",
					result:
						| {
								cleanup: boolean;
								scratch: string;
								drains: number;
								destroyed: number;
								outcome: string;
						  }
						| undefined,
					readyScratch: string | undefined,
					closed = false,
					signaled = false;
				let timedOut = false;
				const stop = () => {
					if (child.pid)
						try {
							process.kill(-child.pid, "SIGKILL");
						} catch (e) {
							if ((e as NodeJS.ErrnoException).code !== "ESRCH") throw e;
						}
				};
				const interrupted = () => stop();
				process.once("SIGTERM", interrupted);
				process.once("SIGINT", interrupted);
				const deadline = setTimeout(() => {
					timedOut = true;
					stop();
				}, 15000);
				child.stderr?.on("data", (chunk: Buffer) => {
					stderr = (stderr + chunk.toString()).slice(-8192);
				});
				const completion = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>(
					(resolve, reject) => {
						child.once("error", reject);
						child.once("close", (code, signal) => {
							closed = true;
							resolve({ code, signal });
						});
					},
				);
				child.on(
					"message",
					(message: {
						type?: string;
						cleanup: boolean;
						scratch: string;
						drains: number;
						destroyed: number;
						outcome: string;
					}) => {
						if (message.type === "ready" && !signaled && child.pid) {
							readyScratch = message.scratch;
							process.kill(child.pid, 0);
							signaled = true;
							process.kill(child.pid, "SIGTERM");
						}
						if (message.type === "result") result = message;
					},
				);
				try {
					const exit = await completion;
					assert.equal(timedOut, false, "R2-CLEANUP-NATURAL-COMPLETION");
					assert.equal(signaled, true, "R2-CLEANUP-LIVE-CHILD-SIGTERM-SENT");
					assert.equal(exit.signal, null, "R2-CLEANUP-SIGNAL-HANDLED");
					assert.equal(exit.code, failure ? 1 : 130, "R2-CLEANUP-NAMED-RED-EXIT");
					assert.equal(result?.cleanup, true, "R2-CLEANUP-MISSING-RESULT");
					assert.ok(result, "R2-CLEANUP-RESULT-REQUIRED");
					assert.equal(dirname(result.scratch), scratch, "R2-CLEANUP-OWNED-SCRATCH-PARENT");
					assert.equal(result.scratch, readyScratch, "R2-CLEANUP-SAME-EXACT-SCRATCH");
					assert.equal(result.drains, 1, "R2-CLEANUP-JOINED-ONE-DRAIN");
					assert.equal(result.destroyed, 1, "R2-CLEANUP-JOINED-ONE-DESTROY");
					assert.equal(
						result.outcome,
						failure ? "rejected" : "fulfilled",
						"R2-CLEANUP-JOINED-OUTCOME",
					);
					assert.equal(existsSync(result.scratch), false, "R2-CLEANUP-EXACT-RESOURCE-GONE");
					assert.deepEqual(readdirSync(scratch), [], "R2-CLEANUP-NO-LEFTOVERS");
					if (failure) assert.match(stderr, /R2-SQLITE-CLEANUP-FAILED/, "R2-CLEANUP-FAILURE-NAMED");
					const pid = child.pid;
					if (pid)
						assert.throws(
							() => process.kill(-pid, 0),
							{ code: "ESRCH" },
							"R2-CLEANUP-PROCESS-GROUP-GONE",
						);
				} finally {
					clearTimeout(deadline);
					process.off("SIGTERM", interrupted);
					process.off("SIGINT", interrupted);
					await cleanupChildScratch(child, completion, () => closed, stop, scratch);
				}
			});
		}

	test("R2-CLEANUP spawn error before close preserves failure and removes exact scratch", async () => {
		const scratch = mkdtempSync(join(tmpdir(), "r2-cleanup-spawn-error-"));
		const child = spawn(join(scratch, "missing-executable"), [], {
			detached: true,
			stdio: ["ignore", "ignore", "pipe"],
		});
		let closed = false,
			closedAtReap: boolean | undefined,
			spawnFailure: Error | undefined,
			stopCalls = 0;
		const completion = new Promise<void>((resolve, reject) => {
			child.once("error", reject);
			child.once("close", () => {
				closed = true;
				resolve();
			});
		});
		const cleanup = new Promise<void>((resolve, reject) => {
			// Enter synchronously on the real spawn error, before close can hide the rejected reaping path.
			child.once("error", (error) => {
				spawnFailure = error;
				cleanupChildScratch(
					child,
					completion,
					() => {
						closedAtReap = closed;
						return closed;
					},
					() => {
						stopCalls++;
					},
					scratch,
				).then(resolve, reject);
			});
		});
		try {
			await assert.rejects(
				cleanup,
				(error: unknown) =>
					error === spawnFailure && (error as NodeJS.ErrnoException).code === "ENOENT",
				"R2-CLEANUP-SPAWN-ERROR-ORIGINAL-FAILURE",
			);
			assert.equal(child.pid, undefined, "R2-CLEANUP-SPAWN-ERROR-NO-PROCESS");
			assert.equal(closedAtReap, false, "R2-CLEANUP-SPAWN-ERROR-BEFORE-CLOSE");
			assert.equal(stopCalls, 1, "R2-CLEANUP-SPAWN-ERROR-REAP-ATTEMPTED");
			assert.equal(existsSync(scratch), false, "R2-CLEANUP-SPAWN-ERROR-EXACT-SCRATCH-GONE");
			assert.deepEqual(child.eventNames(), [], "R2-CLEANUP-SPAWN-ERROR-LISTENERS-REMOVED");
			assert.deepEqual(child.stderr?.eventNames(), [], "R2-CLEANUP-SPAWN-ERROR-STDERR-DETACHED");
		} finally {
			child.removeAllListeners();
			child.stderr?.removeAllListeners();
			rmSync(scratch, { recursive: true, force: true });
		}
	});
});
