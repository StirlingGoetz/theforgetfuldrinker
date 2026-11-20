import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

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
						fileURLToPath(new URL("./restore-security-cleanup.test.worker.ts", import.meta.url)),
					],
					{ env, detached: true, stdio: ["ignore", "ignore", "pipe", "ipc"] },
				);
				let stderr = "",
					result:
						| { cleanup: boolean; scratch: string; drains: number; destroyed: number; outcome: string }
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
					assert.equal(result.outcome, failure ? "rejected" : "fulfilled", "R2-CLEANUP-JOINED-OUTCOME");
					assert.equal(
						existsSync(result.scratch),
						false,
						"R2-CLEANUP-EXACT-RESOURCE-GONE",
					);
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
					if (!closed) {
						stop();
						await completion;
					}
					child.removeAllListeners();
					child.stderr?.removeAllListeners();
					rmSync(scratch, { recursive: true, force: true });
				}
			});
		}
});
