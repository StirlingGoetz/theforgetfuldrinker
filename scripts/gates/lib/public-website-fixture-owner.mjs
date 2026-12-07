// The supervisor owns scratch BEFORE the worker can copy or scan synchronously.
// Workers never own the only signal handler for state they are still constructing.
import { fork } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SIGNALS = { SIGINT: 130, SIGTERM: 143, SIGHUP: 129 };

// Bounded diagnostics must reach their pipe before worker IPC is closed.
// A closed output pipe is RED, but must never throw past scratch teardown.
let diagnosticFailed = false;
function writeDiagnostic(fd, bytes) {
	try {
		const buffer = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes, "utf8");
		for (let offset = 0; offset < buffer.length; ) {
			const remaining = buffer.length - offset;
			const written = fs.writeSync(fd, buffer, offset, remaining);
			if (!Number.isInteger(written) || written <= 0 || written > remaining) {
				throw new Error("invalid diagnostic write progress");
			}
			offset += written;
		}
	} catch {
		diagnosticFailed = true;
		process.exitCode = 1;
		try {
			const failure = Buffer.from("VIOLATION: public-website: DIAGNOSTIC-WRITE-FAILED\n");
			for (let offset = 0; offset < failure.length; ) {
				const remaining = failure.length - offset;
				const written = fs.writeSync(fd === 2 ? 1 : 2, failure, offset, remaining);
				if (!Number.isInteger(written) || written <= 0 || written > remaining) break;
				offset += written;
			}
		} catch {
			/* Both sinks can be closed; teardown still owns its state. */
		}
	}
}
export function writeLine(line) {
	writeDiagnostic(1, `${line}\n`);
}

export function fixtureWorkerHome() {
	const args = process.argv.slice(-2);
	return process.send && args[0] === "--fixture-worker" ? args[1] : null;
}

// IPC acknowledgements let closed controls interrupt actual ownership boundaries.
// Ordinary CLI runs acknowledge immediately, without a test environment switch.
export function fixtureBoundary(phase) {
	if (!process.send) return Promise.resolve();
	return new Promise((resolve) => {
		const onMessage = (message) => {
			if (message?.type === "fixture-continue") {
				process.off("message", onMessage);
				resolve();
			}
		};
		process.on("message", onMessage);
		process.send({ type: "fixture-boundary", phase });
	});
}

export async function superviseFixtures(workerFile, args) {
	let scratch = null;
	let child = null;
	let interrupted = null;
	let releaseBoundary = null;
	let killTimer = null;
	let code = 1;
	let cleaned = false;
	const stop = (signal) => {
		interrupted ??= signal;
		releaseBoundary?.();
		if (child && child.exitCode === null && child.signalCode === null) {
			child.kill("SIGTERM");
			killTimer ??= setTimeout(() => child.kill("SIGKILL"), 5000);
		}
	};
	const handlers = Object.fromEntries(
		Object.keys(SIGNALS).map((signal) => [signal, () => stop(signal)]),
	);
	for (const [signal, handler] of Object.entries(handlers)) process.on(signal, handler);
	const onMessage = (message) => {
		if (message?.type === "fixture-continue") releaseBoundary?.();
	};
	process.on("message", onMessage);
	const disconnected = () => stop("SIGTERM");
	process.on("disconnect", disconnected);
	const boundary = async (phase) => {
		if (!interrupted && process.send) {
			await new Promise((resolve) => {
				releaseBoundary = resolve;
				process.send({ type: "fixture-boundary", phase });
			});
			releaseBoundary = null;
		}
	};
	try {
		// Keep the creation promise even if interrupted before its path is returned.
		// Settle rejection immediately so a held proving boundary cannot orphan it.
		const creation = fs.promises.mkdtemp(path.join(os.tmpdir(), "public-website-run-")).then(
			(directory) => ({ directory }),
			() => ({ failed: true }),
		);
		await boundary("creating");
		const created = await creation;
		if (created.failed) throw new Error("fixture construction failed");
		scratch = created.directory;
		await boundary("owned");
		if (!interrupted) {
			child = fork(workerFile, [...args, "--fixture-worker", scratch], {
				stdio: ["ignore", "pipe", "pipe", "ipc"],
			});
			child.stdout.on("data", (chunk) => writeDiagnostic(1, chunk));
			child.stderr.on("data", (chunk) => writeDiagnostic(2, chunk));
			child.on("message", (message) => {
				if (message?.type !== "fixture-boundary" || interrupted) return;
				if (process.send) {
					releaseBoundary = () => {
						if (child.connected) child.send({ type: "fixture-continue" });
					};
					process.send(message);
				} else if (child.connected) child.send({ type: "fixture-continue" });
			});
			code = await new Promise((resolve, reject) => {
				child.once("error", reject);
				child.once("close", (exitCode) => resolve(exitCode ?? 1));
			});
		}
	} catch {
		writeLine("VIOLATION: public-website: fixture worker/construction failed");
		code = 1;
	} finally {
		if (killTimer) clearTimeout(killTimer);
		if (scratch !== null) {
			try {
				await fs.promises.rm(scratch, { recursive: true, force: true });
				cleaned = !fs.existsSync(scratch);
			} catch {
				cleaned = false;
			}
			if (!cleaned) {
				writeLine("VIOLATION: public-website: FIXTURE-CLEANUP-FAILED (owned scratch remains)");
				code = 1;
			}
		}
		for (const [signal, handler] of Object.entries(handlers)) process.off(signal, handler);
		process.off("message", onMessage);
		process.off("disconnect", disconnected);
		if (process.connected) process.disconnect();
	}
	writeLine(`fixture-owner: created=${scratch === null ? 0 : 1} cleaned=${cleaned ? 1 : 0}`);
	if (interrupted) writeLine(`VIOLATION: public-website: interrupted ${interrupted}`);
	process.exitCode = interrupted ? SIGNALS[interrupted] : diagnosticFailed ? 1 : code;
}
